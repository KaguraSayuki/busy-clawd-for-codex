import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrange, compose, locate, type Picture, type Viewport } from '../src/stage'
import { Engine, idle } from '../src/engine'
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
