import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Encounters} from '../src/encounters'
import {idle} from '../src/engine'
import {sampleVisit,visitNames,visits} from '../scripts/workbench/visitors'

test('all six handoff clips fit the desktop canvas and keep only the correct halo throughout',()=>{
  for(const scene of visitNames)for(const halo of [true,false]){
    const frames=Math.round(30*visits[scene].duration)
    for(let i=0;i<frames;i++){
      const {parts,width}=sampleVisit(scene,i,halo)
      const label=scene+' '+i
      assert.ok(parts.length && parts.every(([x,y,w,h])=>x>=0 && y>=0 && x+w<=width && y+h<=64),label)
      assert.equal(parts.some(p=>p[4]==='#bd97ed'),halo && scene!=='nap',label)
      if(scene==='nap')assert.ok(!parts.some(p=>p[4]==='#a5a5a5'),label)
    }
  }
})

test('final gestures wait for the error beat, support reduced motion, and never replay on sync',()=>{
  const player=new Encounters()
  const state={...idle,encounters:[{id:7,kind:'rescue' as const}]}
  player.update(state,true)
  assert.equal(player.frame(0,false,true),undefined)
  assert.equal(player.frame(119,false,true),undefined)
  const sample=player.frame(120,true,false)
  assert.equal(sample?.kind,'rescue')
  assert.deepEqual(player.frame(156,true,false),sample)
  player.update(state,true)
  assert.equal(player.frame(177,false,false),undefined)
  player.update(state,true)
  assert.equal(player.frame(181,false,false),undefined)
})

test('higher-priority prompts and disabling visits clear the queue without resurrecting old guests',()=>{
  const player=new Encounters()
  const state={...idle,encounters:[{id:11,kind:'peek' as const}]}
  player.update(state,true)
  assert.equal(player.frame(0,false,false)?.kind,'peek')
  player.update({...state,question:true},true)
  assert.equal(player.frame(1,false,false),undefined)
  player.update(state,true)
  assert.equal(player.frame(2,false,false),undefined)
  state.encounters[0].id++
  player.update(state,false)
  player.update(state,true)
  assert.equal(player.frame(3,false,false),undefined)
})
