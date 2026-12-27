import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Engine, idle, demoAt, demoScenes } from '../src/engine'
import { rows } from '../src/terminal'
import { columnsFor } from '../src/art/cells'
import { CREWS } from '../src/art/crews'
import { frame } from '../src/art/scenes'
import { THERE_IS } from '../src/art/wardrobe'
import { IDLES } from '../src/art/idles'
import { isGreeting } from '../src/art/clicks'
import { NO_PLANS, stepped, timetableFrom, wearsAt, DAYS } from '../src/art/schedule'

test('the demo runs through all work scenes, messaging, helpers, and wrap-up',()=>{
  for (const still of [true,false]){
    const engine=new Engine(undefined,{'message/call':false},false)
    engine.still=still
    let flew=false
    for(let i=0;i<demoScenes.length;i++){
      engine.update(demoAt(i))
      for(let j=0;j<115;j++){
        engine.advance()
        flew ||= engine.live.planes.length>0
        for(const [x,y,w,h,color] of engine.draw()){
          assert.ok([x,y,w,h].every(Number.isFinite))
          assert.ok(w>0&&h>0&&y>=0&&y+h<=48)
          assert.match(color,/^#[0-9a-f]{6}$/i)
        }
      }
      if(demoScenes[i]!=='done')assert.equal(engine.live.scene,demoScenes[i])
      assert.equal(engine.room,i===5?3:0)
    }
    if(!still)assert.ok(flew)
  }
})

test('all outfits and idle poses produce valid frames',()=>{
  for(const [slot,items] of Object.entries(THERE_IS)){
    for(const key of items){
      const outfit={[slot]:key}
      const parts=frame('idle',0,0,undefined,undefined,0,undefined,false,{outfit})
      assert.ok(parts.length>15)
    }
  }
  IDLES.forEach(({lasts},which)=>{
    for(let i=0;i<lasts;i+=2){
      const parts=frame('idle',i,0,undefined,undefined,0,{which,t:i,free:0})
      assert.ok(parts.every(([x,y,w,h])=>[x,y,w,h].every(Number.isFinite)))
    }
  })
})

test('clicks respond and helper caps preserve terminal line widths',()=>{
  const engine=new Engine(CREWS.space,{},false)
  engine.click(35,37)
  assert.ok(isGreeting(engine.live))
  engine.update({...idle,act:'team',helpers:[1,2,3,4,5,6],born:6})
  for(const limit of [5,1,0,3]){
    engine.limit=limit
    for(let j=0;j<85;j++)engine.advance()
    assert.equal(engine.room,limit)
    for(const style of ['blocks','quarters'] as const){
      const lines=rows(engine,style,true)
      assert.equal(lines.length,6)
      assert.ok(lines.every(line=>Array.from(line).length===columnsFor(limit)&&!line.includes('\x1b')))
    }
  }
})

test('overnight crew changes start and stop on local time',()=>{
  const entry={id:'1',everyone:CREWS.space,days:DAYS.every,from:44,to:12,isOn:true}
  const table=timetableFrom(stepped(NO_PLANS,{is:'put',entry}))
  const at=(hour:number)=>wearsAt(table,new Date(2026,3,13,hour).getTime()).everyone
  assert.equal(at(21),undefined)
  assert.equal(at(23)?.him.hat,CREWS.space.him.hat)
  assert.equal(at(4)?.him.hat,CREWS.space.him.hat)
  assert.equal(at(6),undefined)
})

test('helpers keep their laptops visible while sliding into a vacated seat',()=>{
  const engine=new Engine(undefined,{},false)
  const team={...idle,act:'command' as const,task:'command' as const,computer:2,born:3}
  engine.update({...team,helpers:[1,2,3]})
  for(let n=0;n<90;n++)engine.advance()
  engine.update({...team,helpers:[2,3]})
  const path:number[]=[]
  for(let n=0;n<100;n++){
    engine.advance()
    const last=engine.live.helpers.find(h=>h.id===3)!
    assert.ok(!last.isHidden && last.place<=engine.room-1,'left helper was clipped')
    const edge=Math.min(...engine.draw().map(([x])=>x))-engine.width
    path.push(edge)
  }
  assert.equal(engine.room,2)
  assert.equal(path.at(-1)!-path[0],38)
  assert.ok(path.every((x,i)=>!i||Math.abs(x-path[i-1])<5),'a laptop teleported')
})
