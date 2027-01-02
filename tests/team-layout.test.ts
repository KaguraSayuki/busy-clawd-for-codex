import { CLAY } from '../vendor/busy-clawd/hooks/pixels'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Activity, Member } from '../src/types'
import { Engine, idle } from '../src/engine'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'
import { clawdPicture } from '../src/desktop-art'
import { Crew, drawn, teamOf, withTeams } from '../src/crew'
import { compose, locate, type Viewport, type Picture } from '../src/stage'
import { RowMotion } from '../src/row-motion'
import { planTeams } from '../src/team-layout'
import { monitor } from '../src/team-monitor'
import { Rotation, resultFrame } from '../src/rotation'
import { hatColor } from '../src/mini-art'

const view={width:737,height:96,gap:180,zoom:1.5}
const member=(id:number,more:Partial<Member>={}):Member=>({...idle,act:'think',id,round:1,state:'active',at:10,...more})
function batch(n:number,base=1){
  return Array.from({length:n},(_,i)=>member(base+i))
}
const work=(crew:Member[]):Activity=>({...idle,act:'team',helpers:crew.filter(m=>m.state==='active').map(m=>m.id),crew,born:crew.length})
function desk(crew:Member[],computer=0){
  const e=new Engine(clawd.NOBODY,{},false,clawd as unknown as typeof cloud)
  e.separateCrew=true
  const d={...work(crew),computer,persistent:true}
  teamOf(e).update(d,0,{})
  e.update(d)
  for(let i=0;i<125;i++)e.advance()
  return e
}
function show(actors:Engine[],time=0,v=view,limit=Infinity){
  const pictures=withTeams(actors.map(e=>clawdPicture(e,false,true,true)),actors,v,limit,true,time)
  return {...compose(pictures,v),pictures}
}
function verify({parts,hits,layout}:ReturnType<typeof compose>,v:Viewport){
  const sorted=[...layout.places].sort((a,b)=>a.x-b.x)
  for(const [i,s] of sorted.entries()){
    const prev=sorted[i-1]
    if(prev)assert.ok(prev.x+prev.units*layout.scale<=s.x+.0001,'no overlapping seats')
  }
  for(const [x,y,w,h] of [...parts,...hits]){
    assert.ok(x>=-.0001 && x+w<=v.width+.0001 && y+h<=v.height+.0001)
    if(v.gap)assert.ok(x+w<=(v.width-v.gap)/2+.0001 || x>=(v.width+v.gap)/2-.0001,'clear timer')
  }
  if(v.gap)assert.equal(locate(layout,v.width/2,v.height-4),undefined)
}

test('737 pt at 1.5×: two follow the main, third spills left, six wait at desks before +4',()=>{
  let first:number[]|undefined
  for(const n of [1,2,3,6,7,10]){
    const e=desk(batch(n))
    const scene=show([e])
    verify(scene,view)
    const {places,scale}=scene.layout
    const right=places.filter(s=>s.side==='right')
    assert.equal(scale,1.5)
    assert.equal(right.length,Math.min(n,2)+1)
    const xs=right.map(s=>s.x)
    if(n===2)first=xs
    if(first)assert.deepEqual(xs,first)
    for(let i=1;i<right.length;i++)assert.equal(right[i].x+38*scale,right[i-1].x)
    assert.equal(places.length,Math.min(n,6)+1)
    assert.equal(drawn(scene.pictures[0]),places.length-1)
    assert.equal(teamOf(e).rotation.pending,Math.max(0,n-6))
    assert.equal(!!scene.pictures[0].team?.monitor,n>6)
    const third=places.find(s=>s.helper===3)
    if(third)assert.equal(third.x+38*scale,278.5)
  }
})

test('four owners each have their own live screen. Making room moves actors back once, hats intact',()=>{
  const es=Array.from({length:4},(_,i)=>desk(batch(2,2*i+1),i))
  const first=show(es)
  verify(first,view)
  assert.equal(first.layout.scale,1.5)
  assert.equal(first.layout.places.length,4)
  for(const [i,p] of first.pictures.entries()){
    assert.equal(drawn(p),1)
    assert.equal(p.team!.slots.length,0)
    assert.ok(p.team!.monitor!.some(part=>part[4]===hatColor(2*i+1)))
    assert.equal(teamOf(es[i]).rotation.pending,1)
  }
  // At the tick the previous person has just begun to lower. Check both
  // sides of the twelve-frame handoff, not just the new logical roster.
  const leaving=show(es,6000)
  for(const [i,p] of leaving.pictures.entries())
    assert.ok(p.team!.monitor!.some(part=>part[4]===hatColor(2*i+1)))
  for(const e of es)for(let i=0;i<12;i++)e.advance()
  const next=show(es,6400)
  for(const [i,p] of next.pictures.entries()){
    assert.ok(p.team!.monitor!.some(part=>part[4]===hatColor(2*i+2)))
  }
  const wide={...view,width:1250}
  const big=show(es,6430,wide)
  verify(big,wide)
  for(const [i,p] of big.pictures.entries()){
    assert.equal(p.team!.monitor,undefined)
    assert.equal(p.team!.slots.length,2)
    assert.deepEqual(teamOf(es[i]).rotation.visible.map(p=>p.member.id),[2*i+2,2*i+1])
  }
})

test('the in-screen fallback stays above the blueprint as props move through the scene',()=>{
  const small=([[0,36,24,12,'#112233']] as const)
  const shot=(y:number)=>monitor({room:0,pose:'blueprint',parts:[[58,y,35,20,'#123456']]},small,1,16)!
  assert.deepEqual(shot(6),shot(29))
  for(const [x,y,w,h] of shot(6)){
    assert.ok(x>=8 && x+w<=96)
    assert.ok(y>=-16 && y+h<6)
  }
})

test('auto sizing preserves the five manual ceilings and hide option without affecting cloud art',()=>{
  for(let n=0;n<=5;n++){
    const actor=desk(batch(8))
    const s=show([actor],0,view,n)
    assert.equal(drawn(s.pictures[0]),n)
    assert.equal(s.layout.places.length,n+1)
    verify(s,view)
  }
  const e=new Engine()
  e.update(work(batch(8)))
  for(let i=0;i<100;i++)e.advance()
  assert.equal(e.room,5)
})

test('gaps, narrow panes, multi-desk ratios and helper demand do not change the scale reserved for mains',()=>{
  const actor=desk(batch(10))
  const plain=clawdPicture(actor)
  for(const width of [267,406,570,736,737,1050]){
    for(const gap of [0,50,180])for(const zoom of [1,1.5,2,3,4])for(const n of [1,2,3,4,7]){
      const v={width,gap,zoom,height:64*zoom}
      const mains:Picture[]=Array.from({length:n},()=>({...plain,room:0,span:88}))
      const demand=mains.map(()=>10)
      const plans=planTeams(mains,demand,v)
      const pictures=mains.map((p,i)=>({...p,team:{...plans[i],
        slots:Array.from({length:plans[i].near+plans[i].away},()=>[[0,30,38,18,'#123456'] as const])}}))
      const scene=compose(pictures,v)
      verify(scene,v)
      const max=gap?(width-gap)/2/Math.ceil(n/2)/88:width/n/88
      assert.ok(Math.abs(scene.layout.scale-Math.min(zoom,max))<1e-6)
    }
  }
})

test('helper turnover and desk count changes never walk through the centre control',()=>{
  const es=Array.from({length:4},(_,i)=>desk(batch(9,10*i+1),i))
  const motion=new RowMotion()
  let now=0
  for(const n of [1,3,2,4,2,1]){
    const actors=es.slice(0,n)
    for(let i=0;i<40;i++){
      const {pictures}=show(actors,now+=50)
      const layout=motion.frame(pictures,actors,view)
      verify(compose(pictures,view,layout),view)
    }
  }
})

const ids=(q:Rotation,now:number,n=6)=>q.frame(n,now).map(p=>p.member.id)
test('one change every six seconds, everyone gets a turn, no unnecessary swaps when seats fit',()=>{
  const q=new Rotation()
  q.update(work(batch(8)),{})
  assert.deepEqual(ids(q,0),[1,2,3,4,5,6])
  assert.deepEqual(ids(q,5999),[1,2,3,4,5,6])
  assert.deepEqual(ids(q,6000),[7,2,3,4,5,6])
  assert.deepEqual(ids(q,12000),[7,8,3,4,5,6])
  assert.deepEqual(ids(q,18000),[7,8,1,4,5,6])
  const all=ids(q,24000,8)
  assert.equal(new Set(all).size,8)
  assert.deepEqual(ids(q,99999,8),all)
})

test('two short terminal pulses survive expiry, play in timestamp order, and vacate only their own slot',()=>{
  const q=new Rotation()
  q.update(work(batch(9)),{})
  const before=ids(q,0)
  const pulse=work([...batch(7),member(8,{state:'finished',at:2200}),member(9,{state:'failed',at:2000})])
  q.update(pulse,{})
  q.update(pulse,{})
  q.update(work(batch(7)),{})
  assert.deepEqual(ids(q,5000),before)
  assert.deepEqual(ids(q,6000),[9,2,3,4,5,6])
  assert.equal(q.visible[0].outcome,'fire')
  assert.equal(q.visible[0].look,3)
  assert.equal(resultFrame(q.visible[0],8400,false)?.kind,'fire')
  assert.deepEqual(ids(q,9100),[8,2,3,4,5,6])
  assert.equal(q.visible[0].outcome,'handin')
  assert.equal(q.visible[0].look,2)
  assert.deepEqual(ids(q,11900),[7,2,3,4,5,6])
  q.update(pulse,{})
  assert.equal(q.count,7)
  assert.equal(q.hasResults,false)
})

test('an assistant can roll up its plan and close in the same or separate polls without handing in twice',()=>{
  for(const together of [true,false]){
    const q=new Rotation()
    q.update(work(batch(2)),{})
    ids(q,0,1)
    q.update(work([member(1),member(2,{planDelivered:1,state:together?'finished':'active'})]),{})
    if(!together)q.update(work([member(1),member(2,{state:'finished'})]),{})
    q.update(work([member(1)]),{})
    assert.deepEqual(ids(q,6000,1),[2])
    assert.equal(q.visible[0].outcome,'scroll')
    assert.deepEqual(ids(q,9000,1),[1])
    assert.equal(q.hasResults,false)
  }
})

test('a new assignment for the same assistant never overwrites a queued outcome or duplicates its body',()=>{
  const q=new Rotation()
  q.update(work(batch(2)),{})
  ids(q,0,1)
  q.update(work([member(1),member(2,{state:'failed'})]),{})
  q.update(work([member(1),member(2,{round:2})]),{})
  assert.deepEqual(ids(q,6000,1),[2])
  assert.equal(q.visible[0].outcome,'fire')
  assert.equal(q.visible[0].member.round,1)
  assert.deepEqual(ids(q,9000,2),[2,1])
  assert.equal(q.visible[0].outcome,'fire')
  assert.deepEqual(new Set(ids(q,9200,2)),new Set([1,2]))
  assert.equal(q.visible.find(p=>p.member.id===2)?.member.round,2)
})

test('cancellation, stale records, missing polls and a hidden host do not announce success or failure',()=>{
  const c=new Crew()
  c.update(work(batch(4)),0,{})
  c.rotation.frame(2,0)
  c.update(work([member(3,{state:'stopped'}),member(4,{reactions:[{kind:'oops',id:1,mini:false}]})]),1,{})
  assert.deepEqual(ids(c.rotation,100,2),[4])
  assert.equal(c.rotation.hasResults,false)
  c.update(work([member(4,{state:'finished'})]),2,{},true)
  assert.equal(c.rotation.count,0)
  c.update(work([member(4,{state:'finished'})]),3,{})
  assert.equal(c.rotation.count,0)
})

const visitor=(id:number)=>({provider:'dsh' as const,id:1_000_000+id,act:'command' as const})
function host(n:number,agents=0){
  const e=desk([])
  const d={...work(batch(agents)),guests:Array.from({length:n},(_,i)=>visitor(i))}
  teamOf(e).update(d,e.steps,{})
  e.update(d)
  return e
}

test('external work occupies the first adjacent 5/8 desk, fitting down before shrinking a main',()=>{
  const e=host(1,1)
  for(let i=0;i<95;i++){e.advance();show([e],i*33)}
  const scene=show([e],3500)
  verify(scene,view)
  const places=scene.layout.places
  assert.deepEqual(places.map(p=>p.units),[88,55,38])
  assert.equal(scene.layout.scale,1.5)
  assert.ok(scene.pictures[0].team?.slots[0].some(p=>p[4]==='#659fff'))
  for(const [i,p] of places.entries()){
    if(!p.helper)continue
    for(const fraction of [.02,.51,.98]){
      const hit=locate(scene.layout,p.x+fraction*p.units*1.5,view.height-3)
      assert.equal(Math.ceil(-hit!.x/38),i)
    }
  }
  const zoomed={...view,zoom:2,height:128}
  const compact=show([e],3800,zoomed)
  verify(compact,zoomed)
  assert.equal(compact.layout.scale,2)
  assert.ok(compact.layout.places[1].units<55 && compact.layout.places[1].units>=38)
})

test('guests and helpers share the cap, rotation, monitor and both sides of a timer at every zoom',()=>{
  const engines=[host(4,4),host(2,3),host(1),host(3,2)]
  let at=0
  for(const zoom of [1,1.5,2])for(const width of [310,494,570,737,1024,1440])for(const gap of [0,48,180]){
    const v={width,height:128,gap,zoom}
    for(const mains of [1,2,4]){
      const cast=engines.slice(0,mains)
      for(const e of cast)e.advance()
      const scene=show(cast,at+=6100,v,4)
      verify(scene,v)
      assert.equal(scene.pictures.length,mains)
      for(const p of scene.pictures){
        assert.ok(drawn(p)>0 && drawn(p)<=4)
        if(!p.team?.slots.length)assert.ok(p.team?.monitor?.length)
      }
      assert.equal(show(cast,at,v,0).pictures.some(p=>p.team),false)
    }
  }
})

test('one guest is borrowed during peek and returns to the same desk',()=>{
  const e=host(1)
  const v=visitor(0)
  e.update({...idle,act:'think',guests:[v],encounters:[{kind:'peek',id:10,provider:'dsh',guest:v.id}]})
  for(let i=0;i<135;i++){
    e.advance()
    const scene=show([e],i*33)
    const guest=scene.pictures[0].team!.slots[0]
    if(i===40) {
      assert.equal(scene.pictures[0].pose,'peek')
      assert.equal(guest.some(p=>p[4]===CLAY),false)
    }
    if(i===134)assert.ok(guest.some(p=>p[4]===CLAY))
  }
})
