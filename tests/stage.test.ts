import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrange, compose, locate, type Picture, type Viewport } from '../src/stage'
import { Engine, idle } from '../src/engine'
import { haloFrame } from '../src/halo'
import * as art from '../src/clawd'
import type * as cloud from '../src/cloud'

const viewport = {width:736,height:96,gap:180,zoom:2}
const driver = art as unknown as typeof cloud
function desk(room:number,unread=false):Picture {
  const e=new Engine(art.NOBODY,{},false,driver)
  e.update(unread?idle:{...idle,act:'command',task:'command',computer:1,
    helpers:Array.from({length:room},(_,i)=>i+1),born:room})
  for(let i=0;i<84;i++)e.advance()
  return {room:e.room,parts:e.draw(undefined,true),unread}
}

function verify(pictures:Picture[],v:Viewport) {
  const {places,scale,y}=arrange(pictures,v)
  const epsilon=1e-7
  assert.ok(scale>0 && scale<=v.zoom && y>=-epsilon)
  assert.equal(places.length,pictures.reduce((n,p)=>n+1+p.room,0))
  let end=0
  for(const place of [...places].sort((a,b)=>a.x-b.x)){
    assert.ok(place.x>=end-epsilon,'overlap')
    end=place.x+place.units*scale
    assert.ok(end<=v.width+epsilon)
    if(v.gap)assert.ok(end<=(v.width-v.gap)/2+epsilon || place.x>=(v.width+v.gap)/2-epsilon)
  }
}

test('one floating ribbon per marked Clawd, preserving desk positions, hits and the progress gap',()=>{
  const group=[desk(3),desk(1)]
  for (const zoom of [1,1.5,2,3,4]) {
    const v={...viewport,zoom,height:64*zoom}
    const plain=compose(group,v)
    const marked=[{...group[0],haloFrame:0},group[1]]
    const ring=compose(marked,v)
    const slot=ring.layout.places.find(p=>!p.helper && p.desk===0)!
    assert.equal(plain.halos,0)
    assert.equal(ring.halos,1)
    assert.deepEqual(ring.hits,plain.hits)
    assert.deepEqual(ring.layout,plain.layout)
    const purple=ring.parts.filter(p=>p[4]==='#8457c5')
    assert.ok(purple.length>0)
    assert.ok(purple.every(([x,y,w])=>x>=slot.x && x+w<=slot.x+slot.units*ring.layout.scale+1e-7 && y>=0))
    const left=(v.width-v.gap)/2
    assert.ok(ring.parts.every(([x,,w])=>x+w<=left+1e-7 || x>=v.width-left-1e-7))
    assert.equal(compose(group.map(p=>({...p,haloFrame:0})),v).halos,2)
  }
  assert.equal(haloFrame(120,false),haloFrame(0,false))
  assert.equal(haloFrame(0,true),haloFrame(24,true))
  const render=(steps:number)=>compose([{...group[0],haloFrame:haloFrame(steps,false)}],viewport).parts
  assert.notDeepEqual(render(0),render(30))
  assert.deepEqual(render(0),render(120))
})

test('the halo clears hats, bubbles and the unread dot and waits for the body during arrivals',()=>{
  const v={width:736,height:96,gap:192,zoom:1.5}
  assert.equal(compose([{parts:[],room:0,haloFrame:0}],v).halos,0)
  for (const hat of [undefined,...Object.keys(art.WARDROBE.hat)]) {
    for (const scene of ['idle','think','command'] as const) {
      const parts=art.frame(scene,22,1,undefined,undefined,0,undefined,false,{outfit:{hat}})
      const picture={room:0,parts,unread:scene==='idle'}
      const baseline=compose([picture],v)
      for (const frame of [15,45]) {
        const dressed=compose([{...picture,haloFrame:frame}],v)
        assert.equal(dressed.halos,1)
        assert.deepEqual(dressed.layout,baseline.layout)
        const halo=dressed.parts.slice(baseline.parts.length)
        assert.ok(halo.length && halo.every(([,y])=>y>=0))
        const bottom=Math.max(...halo.map(([,y,,h])=>y+h))
        for (const [x,y,w,h] of dressed.parts.slice(0,baseline.parts.length)) {
          if (y>=bottom) continue
          assert.ok(halo.every(([a,b,c,d])=>a+c<=x || a>=x+w || b+d<=y || b>=y+h),
            [hat,scene,frame,x,y,w,h].join(' '))
        }
      }
    }
  }
})

test('only timed sleep uses a gray halo, including the glow, while other desks stay violet',()=>{
  const v={...viewport,height:128}
  const original=desk(0,true)
  const base=compose([original],v).parts.length
  for (let frame=0;frame<60;frame++) {
    const awake={...original,haloFrame:frame}
    const nap={...awake,sleeping:true}
    const active=compose([awake],v)
    const asleep=compose([nap],v)
    assert.deepEqual(active.layout,asleep.layout)
    assert.deepEqual(active.hits,asleep.hits)
    const rings=asleep.parts.slice(base)
    assert.ok(rings.length>0 && rings.every(p=>/^#([0-9a-f]{2})\1\1(?:[0-9a-f]{2})?$/.test(p[4])))
    const pair=compose([awake,nap],v)
    assert.equal(pair.halos,2)
    const purple=pair.parts.filter(p=>p[4]==='#8457c5')
    const gray=pair.parts.filter(p=>p[4]==='#686868')
    assert.ok(gray.length && gray.every(([x])=>x<v.width/2))
    assert.ok(purple.length && purple.every(([x])=>x>v.width/2))
    assert.deepEqual(compose([awake],v).parts,active.parts)
  }
  assert.equal(haloFrame(180,false,true),haloFrame(0,false,true))
  assert.equal(haloFrame(35,true,true),haloFrame(0,true,true))
})

test('a Persistent nap has closed eyes, floating Zs and a halo, waves on tap and wakes on work',()=>{
  const e=new Engine(art.NOBODY,{},false,driver)
  const advance=(n:number)=>{for(let i=0;i<n;i++){e.advance();e.draw(undefined,true)}}
  e.update({...idle,act:'sleep',persistent:true})
  advance(200)
  assert.equal(e.live.scene,'sleep')
  const parts=e.draw(undefined,true)
  assert.ok(parts.some(([x,y,,,c])=>x>=54 && y<24 && c==='#9aa8a0'))
  const sleeping=compose([{room:0,parts,haloFrame:0,sleeping:true}],viewport)
  assert.equal(sleeping.halos,1)
  assert.ok(sleeping.parts.some(p=>p[4]==='#686868'))
  e.click(35,37,true)
  advance(1)
  assert.equal(e.live.scene,'idle')
  advance(130)
  assert.equal(e.live.scene,'sleep')
  e.update({...idle,act:'command',task:'command',persistent:true})
  advance(120)
  assert.equal(e.live.scene,'command')
})

test('736pt Persistent with three helpers keeps 2×, with two left and one right at both requested sizes',()=>{
  const group=[desk(3)]
  for(const gap of [180,192]){
    for (const zoom of [1.5,2]){
      const v={...viewport,zoom,gap,height:48*zoom}
      const {layout,parts,hits}=compose(group,v)
      const left=(v.width-gap)/2, right=v.width-left
      assert.equal(layout.scale,zoom)
      assert.equal(layout.places.filter(p=>p.helper&&p.side==='left').length,2)
      assert.equal(layout.places.filter(p=>p.helper&&p.side==='right').length,1)
      assert.equal(hits.length,4)
      assert.ok(parts.every(([x,,w])=>x+w<=left || x>=right))
      assert.ok(hits.every(([x,,w])=>x+w<=left || x>=right))
      assert.ok(hits.every(([,y,,h])=>y+h===v.height))
      assert.equal(locate(layout,v.width/2,v.height-20),undefined)
      for(const s of layout.places){
        const at=locate(layout,s.x+12*zoom,v.height-10*zoom)
        assert.deepEqual(at,{desk:0,x:s.start+12,y:38})
      }
      verify(group,v)
    }
  }
})

test('squeeze margins before scaling, use the whole width without a center control and recover on resize',()=>{
  const group=[desk(0),desk(0),desk(0)]
  const width=group.length*88*2
  const v={...viewport,width,gap:0}
  assert.equal(arrange(group,v).scale,2)
  assert.ok(arrange(group,{...v,width:width-1}).scale<2)
  assert.ok(arrange(group,{...v,gap:180}).scale<2)
  assert.equal(arrange(group, {...v,width:736}).scale,2)
  // A further 48pt can be reclaimed by moving the last helper across.
  assert.equal(arrange([desk(3)],{...viewport,width:636}).scale,2)
  assert.ok(arrange([desk(3)],{...viewport,width:635}).scale<2)
  assert.equal(arrange([desk(3)],viewport).scale,2)
})

test('independent desks, unread dots and taps stay in their own columns',()=>{
  const group=[desk(2),desk(1),desk(0,true)]
  const {layout,parts,hits}=compose(group,viewport)
  assert.equal(hits.length,6)
  assert.equal(parts.filter(p=>p[4]==='#ff4d52').length,2)
  assert.equal(layout.places.filter(s=>!s.helper).length,3)
  for(const s of layout.places){
    const at=locate(layout,s.x+15*layout.scale,viewport.height-4*layout.scale)
    assert.equal(at?.desk,s.desk)
    assert.ok(Math.abs(at!.x-s.start-15)<1e-6)
  }
  assert.equal(compose(group.slice(0,2),viewport).parts.some(p=>p[4]==='#ff4d52'),false)
})

test('narrow, wide, short and crowded layouts preserve each seat and leave the center clear',()=>{
  const fixed=[desk(0),desk(5),desk(0,true),desk(3)]
  for(const width of [180,308,512,736,1024]){
    for(const zoom of [1,1.5,2,3,4]){
      for(const gap of [0,46,Math.min(width-16,212)]){
        for(const n of [1,2,3,4,8,16,48]){
          verify(Array.from({length:n},(_,i)=>fixed[i%4]),{width,height:Math.min(130,48*zoom),zoom,gap})
        }
      }
    }
  }
})
