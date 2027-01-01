import assert from 'node:assert/strict'
import {test} from 'node:test'
import { Engine, idle } from '../src/engine'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'
import { actions, gestures, Gestures, type Gesture, type GestureFrame } from '../src/gestures'
import { gesturePicture } from '../src/gesture-art'
import { clawdPicture } from '../src/desktop-art'
import { compose } from '../src/stage'
import { asleep, violet } from '../src/halo'
import type { Doing } from '../src/types'

const driver=clawd as unknown as typeof cloud
const desk=()=>new Engine(clawd.NOBODY,{},false,driver)
const busy:Doing={...idle,act:'think',computer:1,persistent:true}
const work=(extra:Partial<Doing>={}):Doing=>({...busy,...extra})
const create=()=>{const g=new Gestures();g.update(busy,0,{});return g}
const frame=(g:Gestures,step=1,halo=true)=>g.frame(step,false,{},halo)
const viewport={width:736,height:96,gap:176,zoom:1.5}

test('26 different desktop gestures all have a production trigger',()=>{
  const shown=new Set<string>()
  const see=(kind:Gesture,d:Partial<Doing>,before:Partial<Doing>={},step=1)=>{
    const g=new Gestures()
    g.update(work(before),0,{})
    g.update(work(d),1,{})
    assert.equal(frame(g,step)?.kind,kind)
    shown.add(kind)
  }
  for(const focus of ['lens','book','photo','drawer','globe','cursor','tailor','note','bind'] as const)
    see(focus,{focus,act:focus==='bind'?'done':'read'})
  see('bell',{question:true})
  see('mcp',{mcp:{state:'running',id:1,count:1}})
  see('toaster',{shell:'running'})
  see('repair',{act:'stuck'})
  see('stack',{stack:3})
  see('deal',{helpers:[1,2,3]})
  see('handin',{finished:[1]},{helpers:[1]})
  see('nest',{helpers:[1],tiny:[{id:2,of:1}]},{helpers:[1]})
  see('inbox',{mail:[{id:1,way:'in'},{id:2,way:'in'}]})
  see('watch',{waiting:true})
  see('fire',{cut:[{id:1,how:'failed'}]},{helpers:[1]})
  see('run',{},{},365)
  const timer={from:Date.now(),until:Date.now()+80000}
  see('pillow',{act:'sleep',timer})
  see('sand',{act:'sleep',timer},{},100)
  see('alarm',{wake:1},{act:'sleep',timer})
  see('fan',{act:'command'},{act:'command'},1351)
  const g=create()
  g.read(0)
  assert.equal(frame(g)?.kind,'candy')
  assert.equal(frame(g,24),undefined)
  shown.add('candy')
  assert.equal(shown.size,26)
  assert.deepEqual(shown,new Set(actions))
})

test('MCP waits indefinitely without repeating the plug, ends once and can be muted',()=>{
  const g=create()
  const pending=work({mcp:{state:'running',count:1,id:1}})
  g.update(pending,1,{})
  assert.equal(frame(g,1)?.link,'running')
  g.update(work({mcp:{state:'running',count:3,id:2}}),71,{})
  const hub=frame(g,361)!
  assert.equal(hub.kind,'mcp')
  assert.equal(hub.count,3)
  assert.equal(hub.time,12)
  const done=work({mcp:{state:'completed',count:3,id:3}})
  g.update(done,362,{})
  assert.equal(frame(g,362)?.link,'completed')
  for(let s=363;s<=430;s++)g.update(done,s,{})
  assert.equal(frame(g,430),undefined)
  const endOnly=work({mcp:{state:'failed',count:1,id:4}})
  g.update(endOnly,450,{})
  assert.equal(frame(g,450)?.link,'failed')
  g.update(work({mcp:{state:'failed',count:3,id:5}}),451,{})
  assert.equal(frame(g,451)?.time,1/30)
  assert.equal(frame(g,451)?.count,3)
  assert.equal(g.frame(451,true,{},true)?.time,.6)
  assert.equal(g.frame(451,false,{'desk/mcp':false},true),undefined)
  g.update(work({act:'compact'}),452,{})
  assert.equal(frame(g,452),undefined)
  const fast=create()
  fast.update(pending,1,{})
  fast.update(done,6,{})
  assert.equal(frame(fast,6)?.link,'running')
  assert.equal(frame(fast,29)?.link,'completed')
  fast.update(work({act:'done',focus:'bind'}),30,{})
  assert.equal(frame(fast,31)?.kind,'bind')
})

test('the MCP screen, ports and spring-loaded plug use separate running, return and fault poses',()=>{
  const e=desk()
  const pic=(time:number,link:'running'|'completed'|'failed',count=1)=>
    gesturePicture(e,{kind:'mcp',time,count,link},true).parts
  const contains=(t:number,link:'running'|'completed'|'failed',ink:string)=>
    pic(t,link).some(p=>p[4]===ink)
  assert.ok(contains(1,'running','#49dfec'))
  assert.ok(!contains(1,'running','#6ff394'))
  assert.ok(contains(.8,'completed','#6ff394'))
  assert.ok(contains(.58,'failed','#ff575e'))
  assert.ok(!contains(.58,'failed','#6ff394'))
  const ports=(n:number)=>pic(1,'running',n).filter(([,y,w,,ink])=>y===40 && w===4 && ink==='#c9d6ce').length
  assert.deepEqual([1,2,3,4,5].map(ports),[1,2,3,4,4])
  const pin=(t:number)=>pic(t,'failed').filter(([x,y,,,c])=>c==='#f2bd4b' && x<70 && y>19)
  const before=pin(.24), hits=pin(.58), landed=pin(1.4)
  assert.ok(before[0][0]-hits[0][0]>6)
  assert.ok(landed[0][1]-hits[0][1]>10)
})

test('silent updates never replay an impact or manufacture an outcome',()=>{
  const g=create()
  g.update(work({question:true}),1,{})
  for(let s=2;s<76;s++)g.update(work({question:true}),s,{})
  assert.equal(frame(g,76),undefined)
  g.update(work({helpers:[1]}),80,{})
  g.update(work({cut:[{id:1,how:'stopped'}]}),81,{})
  assert.equal(frame(g,81),undefined)
  g.update(work({shell:'running'}),90,{})
  g.update(work({shell:'failed'}),92,{})
  assert.equal(frame(g,93),undefined)
  g.update(work({shell:'running'}),100,{})
  g.update(work({shell:'completed'}),102,{})
  assert.equal(frame(g,103)?.phase,'ready')
  g.update(work({shell:'completed'}),105,{})
  assert.equal(frame(g,181),undefined)
  g.update(work({act:'stuck'}),185,{})
  g.update(busy,186,{})
  assert.notEqual(frame(g,186)?.phase,'fixed')
  g.update(work({recovered:1}),188,{})
  assert.equal(frame(g,188)?.phase,'fixed')
  g.update(work({act:'pause'}),189,{})
  assert.equal(frame(g,189),undefined)
})

test('new triggers are scoped to one seat, respect switches and honor reduced motion',()=>{
  const a=desk(), b=desk()
  a.live.chosen={'desk/book':false}
  a.update(work({act:'read',focus:'book'}))
  assert.equal(clawdPicture(a).reaction,undefined)
  b.still=true
  b.update(work({act:'read',focus:'photo'}))
  const pic=clawdPicture(b)
  assert.equal(pic.reaction,true)
  for(let i=0;i<45;i++)b.advance()
  assert.deepEqual(clawdPicture(b).parts,pic.parts)
  assert.equal(clawdPicture(a).reaction,undefined)
  assert.equal(compose([clawdPicture(b,false,false)],viewport).halos,0)
  const timer={from:Date.now(),until:Date.now()+32000}
  a.update(work({act:'sleep',timer}))
  assert.equal(clawdPicture(a,false,false).reaction,undefined)
  assert.equal(clawdPicture(a).drawnHalo,true)
  assert.ok(!frame(create(),370,false))
  const plain=desk()
  plain.update(work({act:'read',focus:'lens',persistent:false}))
  assert.equal(compose([clawdPicture(plain)],viewport).halos,0)
})

test('all frames fit the desk, props leave the halo on the head and clicks never cover the center',()=>{
  const e=desk()
  const neighbor=desk()
  neighbor.update(work({act:'command'}))
  for(let s=0;s<60;s++)neighbor.advance()
  const second=clawdPicture(neighbor)
  const samples=[...actions.map(kind=>({kind})),{kind:'toaster',phase:'ready'},{kind:'repair',phase:'fixed'},
    {kind:'mcp',link:'completed',count:4},{kind:'mcp',link:'failed',count:3}] as GestureFrame[]
  for (const clip of samples){
    const kind=clip.kind
    let positions='',distinct=0,previous=''
    for(let step=0;step<gestures[kind].duration*30;step++){
      e.steps=step
      const pic=gesturePicture(e,{...clip,time:step/30,progress:step/108},true)
      assert.ok(pic.parts.length>5)
      // The original short arms stay attached, even while leaning or
      // turning a prop. Lying down tucks the right one under the body.
      const body=pic.parts.findLast(([, ,w,,c])=>w===24 && c==='#d97757')!
      const arms=pic.parts.filter(([, ,w,h,c])=>w===5 && h===4 && c==='#d97757')
      assert.equal(arms.length,2,kind)
      assert.equal(arms[0][0],body[0]-4,kind)
      assert.ok(Math.abs(arms[1][0]-body[0]-23)<=(kind==='pillow'?2:0),kind)
      const stamp=JSON.stringify(pic.parts)
      if(stamp!==previous)distinct++
      previous=stamp
      const {parts,hits,halos,layout}=compose([pic,second],viewport)
      assert.equal(halos,2,kind)
      const left=(viewport.width-viewport.gap)/2
      const inside=([x,y,w,h]:readonly [number,number,number,number,...unknown[]])=>
        x>=0 && y>=0 && w>0 && h>0 && x+w<=viewport.width+.001 && y+h<=viewport.height+.001 &&
        (x+w<=left+.001 || x>=viewport.width-left-.001)
      assert.ok(parts.every(inside),kind+' '+step)
      assert.ok(hits.every(h=>inside(h as [number,number,number,number])),kind)
      const placed=JSON.stringify(layout.places)
      if(positions)assert.equal(placed,positions,kind)
      positions=placed
      if(kind!=='run'&&kind!=='pillow'){
        const top=parts.find(part=>part[4]===(pic.sleeping ? asleep:violet))![1]
        assert.ok(Math.abs((top-layout.y)/layout.scale-(body[1]-14))<.6,kind+' anchor')
      }
    }
    assert.ok(distinct>=8,kind+' should animate')
  }
})

test('a real error or compact event beats ordinary gestures, including close-together records',()=>{
  const e=desk()
  e.update(work({act:'read',focus:'photo'}))
  e.update(work({act:'command',reactions:[{kind:'oops',id:2,mini:false}]}))
  assert.equal(clawdPicture(e).drawnHalo,true)
  assert.equal(e.reactions.frame(e.steps,false)?.kind,'oops')
  e.update(work({act:'think',stack:3}))
  e.update(work({act:'compact'}))
  assert.equal(frame(e.gestures,0)?.phase,'fall')
  e.update(work({act:'compact',stack:3}))
  assert.equal(frame(e.gestures,1)?.phase,'fall')
  assert.equal(e.reactions.frame(e.steps,false)?.kind,'fold')
  for(let i=0;i<20;i++)e.advance()
  assert.equal(frame(e.gestures,e.steps),undefined)
  e.update(work({act:'compact',isCompacted:true}))
  assert.equal(e.reactions.frame(e.steps,false)?.kind,'summary')
})

test('a rigid magnifier turns with the hand and the pointer never leaves its display',()=>{
  const e=desk()
  for(let step=0;step<gestures.lens.duration*30;step++){
    const {parts}=gesturePicture(e,{kind:'lens',time:step/30},true)
    const pin=parts.find(([, ,w,h,c])=>c==='#f2bd4b'&&w===2&&h===2)!
    const rim=parts.filter(([, , ,h,c])=>c==='#395953'&&h===1)
    const [x,y,w]=rim[0]
    const length=Math.hypot(x+w/2-(pin[0]+1),y+rim.length/2-(pin[1]+1))
    assert.ok(Math.abs(length-13.5)<.4,'lens pivot at '+step)
  }
  for(let step=0;step<gestures.cursor.duration*30;step++){
    const {parts}=gesturePicture(e,{kind:'cursor',time:step/30},true)
    const pointer=parts.filter(([x,, , ,c])=>x>=53 && ['#70b8f6','#f4f1ea','#1f1e1d'].includes(c))
      .filter(([,y])=>y<38)
    assert.ok(pointer.some(p=>p[4]==='#70b8f6') && pointer.some(p=>p[4]==='#f4f1ea'))
    assert.ok(pointer.every(([x,y,w,h])=>x>=55 && x+w<=90 && y>=6 && y+h<=35),'cursor at '+step)
  }
})

test('a wait is not replayed after its result, a pile appears once per level and the sleeping crab keeps breathing',()=>{
  const g=create()
  g.update(work({focus:'photo',act:'read'}),1,{})
  g.update(work({act:'team',waiting:true}),2,{})
  g.update(busy,3,{})
  assert.equal(frame(g,101),undefined)
  g.update(work({stack:2}),102,{})
  assert.equal(frame(g,103)?.kind,'stack')
  // Keep the unrelated Persistent treadmill off during the long gap.
  assert.equal(frame(g,710,false),undefined)
  g.update(work({stack:3}),711,{})
  assert.equal(frame(g,712,false)?.count,3)
  const timer={from:Date.now(),until:Date.now()+30000}
  g.update(work({act:'sleep',timer}),713,{})
  assert.equal(frame(g,907)?.kind,'pillow')
  assert.ok(frame(g,930)!.time>frame(g,907)!.time)
})

test('delivering a report does not swallow the first frames of the completion jump',()=>{
  const e=desk()
  e.update(work({task:'command'}))
  for(let i=0;i<90;i++)e.advance()
  e.update(work({act:'done',task:'command',focus:'bind'}))
  assert.equal(clawdPicture(e).reaction,true)
  let start
  for(let i=0;i<135;i++){
    e.advance()
    if(!clawdPicture(e).reaction && e.live.scene==='done'){
      start=e.live.since
      break
    }
  }
  assert.ok(start!==undefined && start<=1)
})
