import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Assistant } from '../src/crew'
import { drawMini, hatColor, MiniMotion } from '../src/mini-art'
import { actions, gestures, type Gesture } from '../src/gestures'
import { CLAY, paint } from '../vendor/busy-clawd/hooks/pixels'
import { asleep, violet } from '../src/halo'
import type { Member } from '../src/types'
import type { Participant } from '../src/rotation'
import type { MiniFrame } from '../src/mini-props'
import type { Chosen } from '../src/art/repertoire'

const base:Member={act:'think',id:2,state:'active',round:1,at:0,helpers:[],task:null,born:2,computer:1}
function player(options:Partial<Member>={},choices:Chosen={}){
  const actor=new Assistant()
  const p:Participant={member:{...base,...options},look:1}
  const update=(step:number,props:Partial<Member>,hidden=false)=>{
    p.member={...base,...options,...props}
    actor.update(p.member,step,choices,hidden)
  }
  const frame=(step:number,still=false,halo=true)=>actor.frame(p,step,step*1000/30,still,choices,halo && !!p.member.persistent)
  update(0,{})
  return {actor,p,update,frame}
}

test('every eligible gesture has a distinct helper pose and a matching individual signal',()=>{
  const signals:Record<Exclude<Gesture,'candy'>,[Partial<Member>,Partial<Member>?,number?]>={
    bell:[{question:true}],book:[{act:'read',focus:'book'}],lens:[{act:'read',focus:'lens'}],
    drawer:[{act:'read',focus:'drawer'}],photo:[{act:'read',focus:'photo'}],
    globe:[{act:'web',focus:'globe'}],cursor:[{act:'web',focus:'cursor'}],
    tailor:[{act:'code',focus:'tailor'}],note:[{act:'reply',focus:'note'}],bind:[{act:'reply',focus:'bind'}],
    mcp:[{act:'command',mcp:{id:1,state:'running',count:2}}],
    toaster:[{shell:'running'}],repair:[{act:'stuck'}],stack:[{stack:2}],
    deal:[{act:'team',helpers:[3,4]}],handin:[{helpers:[3]},{helpers:[],finished:[3]}],
    nest:[{},{helpers:[3]}],inbox:[{mail:[{id:1,way:'in'},{id:2,way:'in'}]}],
    watch:[{waiting:true}],fire:[{helpers:[3]},{helpers:[],cut:[{id:3,how:'failed'}]}],
    run:[{persistent:true},undefined,370],
    fan:[{persistent:true,act:'command'},undefined,1400],
    pillow:[{act:'sleep',persistent:true,timer:{from:0,until:30000}}],
    sand:[{act:'sleep',persistent:true,timer:{from:0,until:120000}},undefined,120],
    alarm:[{act:'sleep',persistent:true,timer:{from:0,until:120000}},{act:'think',timer:undefined,wake:1}],
  }
  assert.deepEqual(Object.keys(signals).sort(),actions.filter(k=>k!=='candy').sort())
  const poses=new Set<string>()
  for(const [kind,[start,next,step]] of Object.entries(signals)){
    const demo=player(start)
    if(next)demo.update(2,next)
    const f=demo.frame(step??4)
    assert.equal(f.kind,kind)
    const scene=drawMini({id:2,look:{},halo:true,sleep:false,still:false},{...f,time:gestures[kind as Gesture].pose})
    assert.ok(scene.tools.length,kind)
    poses.add(JSON.stringify(scene.tools))
  }
  assert.equal(poses.size,25)
})

test('the tool and mode belong to this helper. Continuous tools, unknown commands and timers stay local',()=>{
  const a=player({plan:true,persistent:true})
  const b=player({act:'command',task:'command'})
  assert.equal(a.frame(1).kind,'blueprint')
  assert.equal(b.frame(1).kind,'terminal')
  a.update(35,{act:'read',task:'read',focus:'book'})
  for(let s=35;s<140;s++)assert.equal(a.frame(s).kind,'book')
  assert.equal(b.frame(140).kind,'terminal')
  a.update(140,{act:'think'})
  const back=a.frame(140)
  assert.equal(back.kind,'blueprint')
  assert.ok(back.time>1 && back.time<1.2)
  b.update(141,{act:'compact'})
  assert.equal(b.frame(141).kind,'fold')
  assert.equal(a.frame(141).kind,'blueprint')
  b.update(145,{act:'compact',isCompacted:true})
  assert.equal(b.frame(145).kind,'summary')
  const sleep=player({act:'sleep',persistent:true,timer:{from:0,until:90000}})
  assert.equal(sleep.frame(30).kind,'pillow')
  assert.equal(sleep.frame(120).kind,'sand')
  assert.equal(sleep.frame(120).progress,4000/90000)
  const ordinary=player({act:'sleep',timer:{from:0,until:90000}})
  assert.equal(ordinary.frame(120).kind,'nap')
  assert.equal(ordinary.frame(1400).kind,'nap')
})

test('rapid tool changes follow the member, unclassified commands and delivered plans never revive stale props',()=>{
  const a=player({plan:true})
  assert.equal(a.frame(0).kind,'blueprint')
  a.update(5,{act:'read',focus:'book'})
  assert.equal(a.frame(5).kind,'book')
  a.update(6,{act:'read',focus:'lens'})
  assert.equal(a.frame(6).kind,'lens')
  a.update(7,{act:'command'})
  assert.equal(a.frame(7).kind,'terminal')
  a.update(8,{act:'think'})
  assert.equal(a.frame(8).kind,'blueprint')
  a.p.offered=true
  assert.equal(a.frame(9).kind,'terminal')
  const runner=player({persistent:true})
  assert.equal(runner.frame(375).kind,'run')
  assert.equal(runner.frame(376,false,false).kind,'terminal')
})

test('no stale tool, queued reaction or agent-wide failure on re-entry. Ongoing calls resume',()=>{
  const a=player()
  a.frame(1)
  a.update(15,{act:'command',reactions:[{id:1,kind:'oops',mini:false}]},true)
  a.update(22,{act:'read',focus:'drawer'},true)
  a.update(53,{act:'command',mcp:{id:1,state:'running',count:4}},true)
  assert.equal(a.frame(190).kind,'mcp')
  a.update(191,{act:'read',focus:'lens'},true)
  assert.equal(a.frame(390).kind,'lens')
  a.update(400,{act:'command'},true)
  assert.equal(a.frame(720).kind,'terminal')
  a.update(721,{act:'command',reactions:[{kind:'oops',id:2,mini:true}]})
  assert.equal(a.frame(721).kind,'oops')
  assert.equal(a.p.outcome,undefined)
  const off=player({act:'read',focus:'book'},{'desk/book':false})
  assert.equal(off.frame(2).kind,'terminal')
  assert.equal(off.frame(300).kind,'terminal')
})

test('clicks reach only the current occupant, and still frames do not animate the wave',()=>{
  const a=player(),b=player()
  a.actor.wave(2)
  assert.equal(a.frame(3).kind,'wave')
  assert.equal(a.frame(3,true).kind,'terminal')
  assert.equal(b.frame(3).kind,'terminal')
  assert.equal(a.frame(42).kind,'terminal')
})

test('all props fit 38×48 with original outfit, costume isolation, flat rings and no leaking paint state',()=>{
  const before={...paint}
  const styles:MiniFrame['kind'][]=['blueprint','scroll','fold','summary','oops','fixed','shield','wave','terminal','nap','quiet',
    ...actions.filter(k=>k!=='candy')]
  for(const kind of styles)for(let i=0;i<120;i+=3){
    const sleep=kind==='pillow'||kind==='sand'||kind==='nap'
    const scene=drawMini({id:5,look:{hat:'santa',clothes:'suit',accessory:'wings'},halo:true,sleep,still:false},
      {kind,time:i/30,progress:i/120,link:i<60?'running':'failed',count:4})
    for(const [x,y,w,h,c] of [...scene.body,...scene.tools]){
      assert.ok(x>=0 && x+w<=38 && y>=0 && y+h<=48 && w>0 && h>0,kind+' '+[x,y,w,h])
      assert.match(c,/^#[0-9a-f]{6}$/i)
    }
    assert.ok(scene.body.some(([,,w,,c])=>w===12 && c===CLAY),kind)
    assert.ok([...scene.body,...scene.tools].some(p=>p[4]===(sleep?asleep:violet)),kind)
    assert.ok(!scene.body.some(p=>p[4]===hatColor(5)))
  }
  assert.deepEqual(paint,before)
})

test('only props drop on a tool change. Occupants do not overlap during a swap',()=>{
  const m=new MiniMotion()
  const a={},b={}
  const frame=(id:number,kind:MiniFrame['kind'])=>drawMini({id,look:{},halo:true,sleep:false,still:false},{kind,time:1})
  const book=frame(1,'book'),lens=frame(1,'lens'),photo=frame(2,'photo')
  m.frame(a,'book',book,0,false)
  for(let i=1;i<15;i++){
    const parts=m.frame(a,'lens',lens,i,false)
    assert.equal(parts.filter(([,,w,,c])=>w===12 && c===CLAY).length,1)
  }
  for(let i=15;i<30;i++){
    const parts=m.frame(b,'photo',photo,i,false)
    assert.ok(parts.filter(([,,w,,c])=>w===12 && c===CLAY).length<=1)
    assert.ok(parts.every(([,,w,h])=>w>0&&h>0))
  }
})
