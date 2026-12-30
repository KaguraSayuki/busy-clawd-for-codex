import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Engine,demoAt,demoScenes,idle} from '../src/engine'
import * as cloud from '../src/cloud'
import * as original from '../src/clawd'
import {chinese} from '../src/zh'
import {isGreeting} from '../vendor/busy-clawd/hooks/clicks'
import {CLAY} from '../vendor/busy-clawd/hooks/pixels'

const art=original as unknown as typeof cloud
test('native Clawd draws the supplied silhouette and responds to clicks',()=>{
  const e=new Engine(art.NOBODY,{},false,art)
  const parts=e.draw()
  assert.equal(CLAY,'#d97757')
  assert.deepEqual(parts,original.frame('idle',0,0))
  assert.equal(parts.filter(([,y,w,h,c])=>y===43&&w===2&&h===5&&c===CLAY).length,4)
  assert.ok(parts.some(([,y,w,h,c])=>y===28&&w===24&&h===16&&c===CLAY))
  e.click(35,37)
  assert.ok(isGreeting(e.live as unknown as Parameters<typeof isGreeting>[0]))
  assert.ok(new Engine(undefined,{},false).draw().every(p=>p[4]!==CLAY))
})
test('Clawd handles Codex work and helper transitions without clipping',()=>{
  for(const still of [false,true]) {
    const e=new Engine(art.NOBODY,{},false,art)
    e.still=still
    const scenes=[...demoScenes.map((_,i)=>demoAt(i)),{...idle,act:'team' as const,born:5,helpers:[1,2,3,4,5]},idle]
    for(const state of scenes) {
      e.update(state)
      for(let i=0;i<125;i++){
        e.advance()
        for(const [x,y,w,h,c] of e.draw()){
          assert.ok([x,y,w,h].every(Number.isFinite))
          assert.ok(w>0&&h>0&&y>=0&&y+h<=48)
          assert.match(c,/^#[0-9a-f]{6}$/i)
        }
      }
      assert.equal(e.room,state.helpers.length)
      if(state.act!=='done')assert.equal(e.live.scene,state.act)
    }
  }
})
test('Clawd wardrobe layers, crews and motion labels load in Chinese',()=>{
  for(const [slot,items] of Object.entries(original.WARDROBE)){
    for (const [key,item] of Object.entries(items)){
      assert.notEqual(item.name,chinese(item.name))
      assert.ok(original.frame('idle',0,0,undefined,undefined,0,undefined,false,{outfit:{[slot]:key}}).length)
    }
  }
  assert.equal(Object.keys(original.CREWS).length,23)
  for(const team of Object.values(original.CREWS))assert.notEqual(team.name,chinese(team.name))
  for(const kind of [art.ARRIVE,art.COMPUTER,art.CHEER,art.SILLY,art.IDLE,art.MESSAGE,art.LETTER,art.SPENT]){
    for(const turn of kind.turns)assert.notEqual(turn.name,chinese(turn.name))
  }
})
