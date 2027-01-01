import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Engine, idle } from '../src/engine'
import { clawdPicture } from '../src/desktop-art'
import { compose } from '../src/stage'
import { Reactions } from '../src/reactions'
import { GREEN } from '../vendor/busy-clawd/hooks/pixels'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'
import type { Doing, Reaction } from '../src/types'

const driver=clawd as unknown as typeof cloud
const command:Doing={...idle,act:'command',task:'command',computer:2,persistent:true}
const screen={width:736,height:96,zoom:1.5,gap:176}
const result=(kind:Reaction['kind'],id=1,mini=false)=>({...command,reactions:[{id,kind,mini}]})
const engine=()=>new Engine(clawd.NOBODY,{},false,driver)

test('a burst plays one impact, a deflection and the recovery exactly once on the correct desk',()=>{
  const player=new Reactions()
  const events=[result('oops',1),result('shield',2),result('fixed',3)]
  for(let i=0;i<370;i++){
    player.update({...command,reactions:events.flatMap(e=>e.reactions!)},i)
    const clip=player.frame(i,false)
    assert.equal(clip?.kind,['oops','shield','fixed'][Math.floor(i/120)])
  }
  player.update(result('oops',4),380)
  player.update({...command,act:'pause'},400)
  assert.equal(player.frame(401,false),undefined)
  player.update(result('oops',5),410)
  player.update({...command,computer:3},413)
  assert.equal(player.frame(420,false),undefined)
})

test('the new desktop gestures fit the full 16 rows of headroom, stay flat and do not repack the neighbors',()=>{
  const other=engine()
  other.update(command)
  for(let i=0;i<80;i++)other.advance()
  const neighbor=clawdPicture(other)
  for(const mini of [false,true])for(const kind of ['oops','shield','fixed'] as const){
    const actor=engine()
    actor.update({...result(kind,1,mini),helpers:[1,2,3],born:3})
    const layouts=new Set<string>()
    const red=new Set<number>()
    for(let i=0;i<120;i++){
      const picture=clawdPicture(actor)
      assert.ok(picture.reaction)
      const {layout,parts,halos,hits}=compose([picture,neighbor],screen)
      assert.equal(halos,2)
      if(i>72)layouts.add(JSON.stringify(layout.places))
      const left=(screen.width-screen.gap)/2
      assert.ok(parts.every(([x,y,w,h])=>y>=0 && y+h<=screen.height+.001 && w>0 && h>0 &&
        (x+w<=left+.001 || x>=screen.width-left-.001)))
      assert.ok(hits.every(([x,,w])=>x+w<=left+.001 || x>=screen.width-left-.001))
      if(i>=35 && i<=48){
        const rows=picture.parts.filter(p=>p[4]==='#f65b53' && p[2]>=4)
        if(rows.length)red.add(Math.max(...rows.map(p=>p[2])))
      }
      assert.ok(picture.parts.some(p=>p[4]==='#bd97ed'))
      actor.advance()
    }
    assert.equal(layouts.size,1)
    if(kind!=='fixed')assert.ok(red.size>=3,'the silhouette must rotate in flight')
    assert.equal(clawdPicture(actor).reaction,undefined)
  }
})

test('the folding press loops without claiming success, stamps once and yields to normal work',()=>{
  const actor=engine()
  const folding:Doing={...command,act:'compact',isCompacted:false}
  actor.update(folding)
  for(let i=0;i<350;i++){
    const picture=clawdPicture(actor)
    assert.ok(picture.reaction)
    assert.ok(!picture.parts.some(p=>p[4]===GREEN))
    actor.advance()
  }
  const done={...folding,isCompacted:true,reactions:result('summary').reactions}
  actor.update(done)
  let stamped=false
  for(let i=0;i<121;i++){
    actor.update(done)
    const picture=clawdPicture(actor)
    if(picture.reaction && picture.parts.some(p=>p[4]===GREEN))stamped=true
    actor.advance()
  }
  assert.ok(stamped)
  assert.equal(actor.live.scene,'compact')
  assert.ok(clawdPicture(actor).parts.some(p=>p[4]===GREEN),'hold the stamped booklet instead of replaying the old jump')
  actor.update({...command,act:'think'})
  for(let i=0;i<75;i++)actor.advance()
  assert.equal(clawdPicture(actor).reaction,undefined)
  actor.update(folding)
  actor.update({...command,act:'lost'})
  assert.equal(clawdPicture(actor).reaction,undefined)
})

test('reduced motion and the halo switch apply to the press and the flying cross',()=>{
  for(const state of [result('oops'),result('fixed'),result('shield'),{...command,act:'compact' as const}]){
    const actor=engine()
    actor.still=true
    actor.update(state)
    const original=clawdPicture(actor,false,false)
    assert.ok(!original.parts.some(p=>p[4]==='#bd97ed'))
    assert.equal(compose([original],screen).halos,0)
    for(let i=0;i<45;i++)actor.advance()
    assert.deepEqual(clawdPicture(actor,false,false).parts,original.parts)
    assert.equal(compose([clawdPicture(actor)],screen).halos,1)
  }
})
