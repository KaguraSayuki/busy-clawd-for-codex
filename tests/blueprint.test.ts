import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'
import { Engine, idle } from '../src/engine'
import { Gestures, gestures, gestureChoices, actions, type GestureFrame } from '../src/gestures'
import { gesturePicture } from '../src/gesture-art'
import { clawdPicture } from '../src/desktop-art'
import { DeskMotion } from '../src/desktop-motion'
import { compose } from '../src/stage'
import type { Doing } from '../src/types'
import { CLAY, LEFT, HELPER_WIDTH, joints } from '../vendor/busy-clawd/hooks/pixels'

const draft:Doing={...idle,act:'ponder',round:7,plan:true,persistent:true}
const done:Doing={...idle,act:'done',round:7,focus:'bind',persistent:true}
const engine=()=>new Engine(clawd.NOBODY,{},false,clawd as unknown as typeof cloud)
const pose=(g:Gestures,step:number)=>g.frame(step,false,{},true)
const length=Math.ceil(gestures.scroll.duration*30)

test('the pen pauses for real work and resumes the same drawing, even on a long Persistent turn',()=>{
  const g=new Gestures()
  g.update(draft,0,{})
  assert.equal(pose(g,0)?.kind,'blueprint')
  assert.equal(pose(g,30)?.time,1)
  g.update({...draft,act:'read',focus:'book'},31,{})
  assert.equal(pose(g,31)?.kind,'book')
  assert.equal(pose(g,150),undefined)
  g.update({...draft,act:'think'},151,{})
  assert.equal(pose(g,151)?.time,31/30)
  assert.equal(pose(g,1600)?.kind,'blueprint')
  g.update({...draft,act:'think',stack:3},1601,{})
  assert.equal(pose(g,1601)?.kind,'blueprint')
  g.update({...draft,round:8},1602,{})
  assert.equal(pose(g,1602)?.time,0)
  g.update({...idle,act:'think',round:9},1603,{})
  assert.equal(pose(g,1603),undefined)
})

test('a rapid succession of tools cannot postpone a return to the live blueprint',()=>{
  const g=new Gestures()
  g.update(draft,0,{})
  pose(g,0)
  g.update({...draft,act:'read',focus:'drawer'},15,{})
  assert.equal(pose(g,15)?.kind,'drawer')
  g.update({...draft,act:'web',focus:'globe'},18,{})
  assert.equal(pose(g,18)?.kind,'globe')
  g.update(draft,20,{})
  assert.equal(pose(g,20)?.kind,'blueprint')
  assert.equal(pose(g,20)?.time,.5)
  assert.equal(pose(g,79)?.kind,'blueprint')
})

test('questions, tools, waiting, errors, sleep and compaction retain priority over the blueprint',()=>{
  const cases:[Partial<Doing>,GestureFrame['kind']?][]=[
    [{act:'web',focus:'globe'},'globe'],[{act:'code',focus:'tailor'},'tailor'],
    [{act:'command'}],[{act:'reply',focus:'note'},'note'],[{question:true},'bell'],
    [{waiting:true},'watch'],[{mcp:{id:1,count:1,state:'running'}},'mcp'],
    [{shell:'running'},'toaster'],[{act:'stuck'},'repair'],[{act:'compact'}],
    [{act:'sleep',timer:{from:0,until:60000}},'pillow']
  ]
  for(const [extra,wanted] of cases){
    const g=new Gestures()
    g.update(draft,0,{})
    pose(g,0)
    g.update({...draft,...extra},10,{})
    assert.equal(pose(g,10)?.kind,wanted)
    assert.notEqual(pose(g,130)?.kind,'blueprint')
  }
  const e=engine()
  e.update(draft)
  e.update({...draft,act:'command',reactions:[{id:1,kind:'oops',mini:false}]})
  assert.equal(clawdPicture(e).pose,'oops')
  e.update({...draft,act:'compact'})
  assert.equal(clawdPicture(e).pose,'press')
})

test('one formal event rolls the sheet once, whether it precedes done or arrives with it',()=>{
  for(const state of [
    {...draft,act:'reply',focus:'bind'} as Doing, done,
    {...done,act:'team',helpers:[1]} as Doing
  ]){
    const g=new Gestures()
    g.update(draft,0,{})
    g.update({...state,planDelivered:42},12,{})
    assert.equal(pose(g,12)?.kind,'scroll')
    g.update(done,13,{})
    assert.equal(pose(g,13)?.time,1/30)
    for(let i=14;i<12+length;i++){
      g.update({...done,planDelivered:42},i,{})
      assert.equal(pose(g,i)?.time,(i-12)/30)
      assert.ok(g.binding(i,{}))
    }
    assert.equal(pose(g,12+length),undefined)
    assert.equal(g.binding(12+length,{}),false)
    g.update({...done,planDelivered:42},120,{})
    assert.equal(pose(g,120),undefined)
    g.update({...draft,round:8,planDelivered:42},121,{})
    assert.equal(pose(g,121)?.kind,'blueprint')
    g.update({...done,round:8,planDelivered:43},122,{})
    assert.equal(pose(g,122)?.kind,'scroll')
  }
})

test('a tool can delay a real delivery only inside its original round',()=>{
  for(const next of [done,{...done,round:8},{...done,act:'pause'} as Doing]){
    const g=new Gestures()
    g.update(draft,0,{})
    g.update({...draft,act:'reply',planDelivered:2,shell:'running'},5,{})
    assert.equal(pose(g,5)?.kind,'toaster')
    g.update(next,9,{})
    assert.equal(pose(g,9)?.kind==='scroll',next===done)
  }
})

test('ordinary writing, helper deliveries, tools and cancelled turns cannot fabricate a scroll',()=>{
  const g=new Gestures()
  g.update({...idle,act:'command',round:7},0,{})
  assert.equal(pose(g,0),undefined)
  g.update({...idle,act:'think',round:7,helpers:[1],
    crew:[{...idle,act:'reply',state:'active',id:1,round:9,at:0,plan:true,planDelivered:8}]},1,{})
  assert.equal(pose(g,1),undefined)
  g.update(done,2,{})
  assert.equal(pose(g,2)?.kind,'bind')
  g.update({...draft,round:8},3,{})
  g.update({...done,round:8,focus:undefined},4,{})
  assert.equal(pose(g,4),undefined)
  for(const act of ['pause','lost','spent','idle'] as const){
    const cut=new Gestures()
    cut.update(draft,0,{})
    cut.update({...draft,act:'reply',planDelivered:9},1,{})
    cut.update({...idle,act,round:7,planDelivered:9},2,{})
    assert.equal(pose(cut,2),undefined)
    cut.update({...done,planDelivered:9},3,{})
    assert.notEqual(pose(cut,3)?.kind,'scroll')
  }
})

test('Plan variants follow the existing writing preferences, stay still and do not replay on reveal',()=>{
  const e=engine()
  e.still=true
  for(const [id,state,kind] of [
    ['note',draft,'blueprint'],['bind',{...done,planDelivered:5},'scroll']
  ] as const){
    const turn=gestureChoices.turns.find(t=>t.id===id)!
    assert.ok(turn.name.includes(gestures[kind].name))
    e.update(state)
    const pic=clawdPicture(e)
    assert.equal(pic.pose,kind)
    for(let j=0;j<42;j++)e.advance()
    assert.deepEqual(clawdPicture(e).parts,pic.parts)
    assert.equal(clawdPicture(e,false,false).haloFrame,undefined)
    const muted=clawd.toggle(gestureChoices,turn,{})
    assert.equal(e.gestures.frame(e.steps,true,muted,true),undefined)
    assert.equal(e.gestures.frame(e.steps,true,{'desk/*':false},true),undefined)
  }
  e.gestures.clear()
  e.update({...done,planDelivered:5})
  assert.equal(pose(e.gestures,e.steps),undefined)
})

test('the ink follows the tip, the next row feeds up, and only the rolled paper gets a seal',()=>{
  const e=engine()
  const sheet=(time:number)=>gesturePicture(e,{kind:'blueprint',time},true).parts
  for(const [t,x,y] of [[0,51,21],[.71,61,24],[1,61,28],[1.83,65,30],[2.4,57,36],[3.6,61,21],[4.6,51,28]]){
    const pic=sheet(t)
    const tip=pic.findLast(([,,w,h,c])=>w===2 && h===2 && c==='#e1f9ff')!
    assert.deepEqual(tip.slice(0,2),[LEFT+x-1,y-1])
    assert.ok(pic.some(([u,v,w,h,c])=>(c==='#73dbb1'||c==='#e1f9ff') && u<=LEFT+x && v<=y &&
      u+w>=LEFT+x && v+h>=y && u!==tip[0]))
  }
  const seal=(time:number)=>gesturePicture(e,{kind:'scroll',time},false).parts.some(p=>p[4]==='#f4645f')
  assert.equal(seal(.7),false)
  assert.equal(seal(gestures.scroll.pose),true)
})

test('both animations keep the short jointed arms, helper slots, halo and desk footprint in every frame',()=>{
  const e=engine()
  e.update({...draft,helpers:[1]})
  for(let i=0;i<90;i++)e.advance()
  assert.equal(e.room,1)
  const helpers=e.draw(undefined,true).filter(([x,,w])=>x+w<=HELPER_WIDTH)
  assert.ok(helpers.length)
  const vp={width:310,height:96,gap:110,zoom:1.5}
  let layout
  for(const kind of ['blueprint','scroll'] as const){
    for(let i=0;i<gestures[kind].duration*30;i++){
      e.steps=i
      const pic=gesturePicture(e,{kind,time:i/30},true,helpers)
      assert.deepEqual(pic.parts.slice(0,helpers.length),helpers)
      const main=pic.parts.slice(helpers.length)
      const body=main.find(r=>joints.get(r)==='body' && r[4]===CLAY)!
      const arms=main.filter(r=>['left','right'].includes(joints.get(r)??'') && r[4]===CLAY)
      assert.deepEqual(arms.map(([x,,w,h])=>[x-body[0],w,h]),[[-4,5,4],[23,5,4]])
      assert.ok(arms.every(([,y,,h])=>y<body[1]+body[3] && y+h>body[1]))
      const view=compose([pic],vp)
      layout??=view.layout
      assert.deepEqual(view.layout,layout)
      assert.equal(view.halos,1)
      for(const [x,y,w,h] of [...view.parts,...view.hits]){
        assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=vp.width+.001 && y+h<=vp.height+.001)
        assert.ok(x+w<=100.001 || x>=209.999)
      }
    }
  }
})

test('the live sheet winds in place at any pen position before the first completion jump',()=>{
  for(const at of [0,32,76,95,153,211]){
    const e=engine(),motion=new DeskMotion()
    e.update(draft)
    clawdPicture(e)
    for(let i=0;i<at;i++)e.advance()
    const before=motion.frame(clawdPicture(e),e.steps)
    e.advance()
    e.update({...done,planDelivered:41})
    const start=motion.frame(clawdPicture(e),e.steps)
    assert.deepEqual(start.parts,before.parts)
    for(let i=0;i<length;i++){
      const pic=clawdPicture(e)
      assert.ok(pic.reaction)
      if(i===61)assert.ok(pic.parts.some(p=>p[4]==='#f4645f'))
      e.advance()
    }
    assert.equal(clawdPicture(e).reaction,undefined)
    assert.equal(e.live.scene,'done')
    assert.ok(e.live.since<=1)
  }
})

test('transitions to and from the other desk gestures retain a single body and halo',()=>{
  const e=engine(),vp={width:736,height:96,gap:176,zoom:1.5}
  const shot=(kind:GestureFrame['kind'])=>gesturePicture(e,{kind,time:gestures[kind].pose},true)
  for(const kind of ['blueprint','scroll'] as const)for(const other of [...actions,'blueprint','scroll'] as const){
    if(kind===other)continue
    for(const [from,to] of [[shot(kind),shot(other)],[shot(other),shot(kind)]]){
      const motion=new DeskMotion()
      motion.frame(from,0)
      for(let i=1;i<=16;i++){
        const pic=motion.frame(to,i)
        assert.equal(pic.parts.filter(p=>joints.get(p)==='body'&&p[2]===24&&p[4]===CLAY).length,1)
        assert.equal(compose([pic],vp).halos,1)
      }
    }
  }
})
