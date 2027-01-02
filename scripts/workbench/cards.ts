// Render only the desk gallery. Share the offline player's synthetic
// timeline and keep the live renderer and installed pets untouched.
import {mkdirSync} from 'node:fs'
import {actions} from '../../src/gestures'
import {writeCard} from '../action-guide'
import {sampleVisit,visits,visitNames} from './visitors'
import {duration,sample} from './scenes'

mkdirSync('docs/actions',{recursive:true})
for(const kind of visitNames){
  const shots=Array.from({length:Math.round(visits[kind].duration*20)},(_,i)=>
    sampleVisit(kind,Math.round(i*1.5),false).parts)
  await writeCard('actions/visit-'+kind,[...shots,...Array(5).fill(shots.at(-1))],50)
}
if(!process.argv.includes('--visitors-only'))for(const kind of actions){
  const halo=['mcp','run','pillow','sand','alarm','fan'].includes(kind)
  const shots=Array.from({length:Math.round(duration(kind)*20)},(_,i)=>
    sample(kind,Math.round(i*1.5),halo).parts)
  // Let the last pose register before the next loop, especially the short bite.
  const hold=kind==='candy'?12:6
  await writeCard('actions/desk-'+kind,[...shots,...Array(hold).fill(shots.at(-1))],50)
}
