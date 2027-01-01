import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Engine, idle } from '../src/engine'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'
import { clawdPicture } from '../src/desktop-art'
import { DeskMotion } from '../src/desktop-motion'
import { RowMotion } from '../src/row-motion'
import { compose, locate, type Picture } from '../src/stage'
import { gesturePicture } from '../src/gesture-art'
import { gestures, actions, type Gesture } from '../src/gestures'
import { joints, HELPER_WIDTH } from '../vendor/busy-clawd/hooks/pixels'
import type { Doing } from '../src/types'

const vp={width:736,height:96,gap:184,zoom:1.5}
const engine=()=>new Engine(clawd.NOBODY,{'idle/*':false,'silly/*':false},false,clawd as unknown as typeof cloud)
const main=(p:Picture)=>p.parts.find(part=>part[0]>=p.room*HELPER_WIDTH &&
  joints.get(part)==='body')!
const work:Doing={...idle,act:'command',task:'command',persistent:true,computer:1}
const actor=engine()
const clip=(kind:Gesture,time=gestures[kind].pose)=>gesturePicture(actor,{kind,time},true)

test('standing, all five computers and actions share a continuous visible body and one halo',()=>{
  for(let computer=0;computer<5;computer++){
    const e=engine(),motion=new DeskMotion()
    let last:number[]|undefined
    const play=(d:Doing,n:number)=>{
      e.update({...d,computer})
      for(let i=0;i<n;i++){
        e.advance()
        const p=motion.frame(clawdPicture(e,false,true,true),e.steps)
        const scene=compose([p],vp)
        const head=scene.parts.findLast(([,,w,,c])=>w===24*vp.zoom && c==='#d97757')
        assert.ok(head,'body '+computer+' at '+e.steps)
        assert.equal(scene.halos,1,'halo '+computer+' at '+e.steps)
        if(last){
          assert.ok(Math.abs(head[0]-last[0])<8,'horizontal cut '+computer+' at '+e.steps)
          assert.ok(Math.abs(head[1]-last[1])<7,'vertical cut '+computer+' at '+e.steps)
        }
        last=[head[0],head[1]]
      }
    }
    play(work,90)
    play({...work,act:'read',task:'read',focus:'lens'},100)
    play({...work,act:'read',task:'read',focus:'book'},85)
    play({...work,act:'web',task:'web',focus:'cursor'},120)
    play({...work,act:'code',task:'code',focus:'tailor'},105)
    play({...work,act:'think',task:null},100)
    play({...work,act:'done',task:null},110)
    play({...idle,persistent:true},40)
  }
})

test('all ordered gesture pairs retain one solid body, opaque pixels and one ribbon',()=>{
  for(const a of actions)for(const b of actions){
    if(a===b)continue
    const motion=new DeskMotion()
    motion.frame(clip(a),0)
    for(let f=1;f<=16;f++){
      const p=motion.frame(clip(b,f/30),f)
      const s=compose([p],vp)
      assert.equal(s.halos,1,a+' to '+b)
      assert.equal(p.parts.filter(r=>joints.get(r)==='body' && r[2]===24 && r[4]==='#d97757').length,1)
      assert.ok(s.parts.every(([x,y,w,h,c])=>x>=(vp.width+vp.gap)/2-.001 &&
        x+w<=vp.width+.001 && y>=-.001 && y+h<=vp.height+.001 && w>0 && h>0 && c.length===7),a+' to '+b)
    }
  }
})

test('interrupting a move takes the visible pose, with no backlog after an invisible or still frame',()=>{
  const m=new DeskMotion()
  const e=engine()
  e.update(work)
  for(let j=0;j<80;j++)e.advance()
  m.frame(clawdPicture(e),0)
  let shown
  for(let j=1;j<=4;j++)shown=m.frame(clip('lens',j/30),j)
  const last=main(shown!)
  const current=main(m.frame(clip('pillow',.5),5))
  assert.ok(Math.abs(current[0]-last[0])<=1 && Math.abs(current[1]-last[1])<=1)
  const instant=clip('book')
  assert.equal(m.frame(instant,6,true).parts,instant.parts)
  assert.equal(m.frame(instant,7).parts,instant.parts)
  const gap=clip('photo')
  assert.equal(m.frame(gap,100).parts,gap.parts)
  const read=m.frame(clip('candy',.03),101)
  assert.ok(read.parts.some(([,,,,color])=>color==='#ff4d52'))
})

test('a three-desk switch cannot move a neighbor to the other side when both fit',()=>{
  const keys=[{},{},{}], row=new RowMotion(), m=new DeskMotion()
  const active=clip('cursor')
  const group=[m.frame(active,0),active,active]
  const sides=row.frame(group,keys,vp).places.map(s=>s.side)
  for(let i=1;i<36;i++){
    const frame=[m.frame(clip('candy'),i),active,active]
    const layout=row.frame(frame,keys,vp)
    assert.deepEqual(layout.places.map(s=>s.side),sides)
    assert.equal(layout.scale,1.5)
  }
})

test('crowded seat changes keep click targets on their own side, scale and baseline',()=>{
  const people=Array.from({length:5},()=>({}))
  const a=clip('cursor')
  const b=clip('candy')
  for(const width of [310,736])for(const gap of [0,48,184]){
    const v={...vp,width,gap}
    const row=new RowMotion()
    for(const [count,helpers,n] of [[1,0,4],[3,5,38],[3,0,8],[5,2,12],[4,3,38],[2,5,35],[1,0,40]]){
      const keys=people.slice(0,count)
      const crew=keys.map((_,i):Picture=>i ? (i%2 ? a : b) :
        {...a,room:helpers,parts:a.parts.map(([x,y,w,h,c])=>[x+helpers*HELPER_WIDTH,y,w,h,c])})
      for(let j=0;j<n;j++){
        const plan=row.frame(crew,keys,v)
        const scene=compose(crew,v,plan)
        const inside=([x,y,w,h]:readonly [number,number,number,number,...unknown[]])=>
          x>=-.001 && x+w<=width+.001 && y>=-.001 && y+h<=v.height+.001 &&
          (!gap || x+w<=(width-gap)/2+.001 || x>=(width+gap)/2-.001)
        assert.ok(scene.parts.every(inside))
        assert.ok(scene.hits.every(h=>inside(h as [number,number,number,number])))
        if(gap)assert.equal(locate(plan,width/2,v.height-3),undefined)
        let edge=0
        for(const slot of [...plan.places].sort((a,b)=>a.x-b.x)){
          assert.ok(slot.x>=edge-.001,'overlapping seats')
          edge=slot.x+slot.units*plan.scale
        }
      }
    }
    assert.ok(!row.moving)
    const settled=row.frame([a],people.slice(0,1),v,true)
    assert.deepEqual(settled,compose([a],v).layout)
  }
})
