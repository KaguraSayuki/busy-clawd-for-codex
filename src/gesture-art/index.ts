import { LEFT, HELPER_WIDTH, paint, within } from '../../vendor/busy-clawd/hooks/pixels'
import { dress, sew } from '../../vendor/busy-clawd/hooks/wardrobe'
import type { Engine } from '../engine'
import type { GestureFrame } from '../gestures'
import type { Picture } from '../stage'
import { haloFrame } from '../halo'
import * as reading from './reading'
import * as work from './work'
import * as crew from './crew'
import * as timers from './timers'
import { cable } from './cable'
import { blueprint, scroll } from './blueprint'

function draw({kind,time:t,count,phase,progress,link,draftAt}:GestureFrame, halo:boolean) {
  switch(kind){
    case 'book': case 'lens': case 'drawer': case 'photo': case 'globe': case 'cursor':
      return reading[kind](t)
    case 'bell': case 'tailor': case 'note': case 'bind': return work[kind](t)
    case 'blueprint': return blueprint(t)
    case 'scroll': return scroll(t,draftAt)
    case 'mcp': return cable(t,link??'running',count??1)
    case 'toaster': return work.toaster(t,phase==='ready')
    case 'repair': return work.repair(t,phase==='fixed')
    case 'stack': return work.stack(t,count??3,phase==='fall')
    case 'candy': return work.candy(t,halo)
    case 'handin': case 'nest': case 'watch': case 'fire': return crew[kind](t)
    case 'deal': return crew.deal(t,count??3)
    case 'inbox': return crew.inbox(t,count??3)
    case 'alarm': case 'fan': case 'run': case 'pillow': return timers[kind](t)
    case 'sand': return timers.sand(t,progress??.5)
  }
}

/** Shared by the live desk and the offline flipbook. Keep the original
 * wardrobe, mini slots and click targets while the big crab handles a prop. */
export function gesturePicture(engine:Engine,clip:GestureFrame,show:boolean,parts:Picture['parts']=[]):Picture{
  const {room,live,steps,still}=engine
  const base=room*HELPER_WIDTH
  const pieces=parts.filter(([x,,w])=>x+w<=base)
  const before={...paint}
  const ringInUse=clip.kind==='run'||clip.kind==='pillow'
  const sleeping=clip.kind==='pillow'||clip.kind==='sand'
  try {
    Object.assign(paint,{parts:[],origin:0,drop:0,into:1,isBlinking:false,fit:undefined,window:undefined,
      wider:0,turned:0,lean:0,dip:0,shrug:0,raised:[0,0],isCoarse:false,isCoarsest:false,sunk:undefined,isAside:false})
    if(clip.kind==='deal'){
      for(let i=0;i<room;i++){
        paint.origin=(room-i-1)*HELPER_WIDTH
        within(0,0,HELPER_WIDTH,48,()=>crew.catchCard(clip.time,clip.count??3,i))
      }
    }
    paint.origin=base+LEFT
    dress(live.outfit)
    within(-4,0,84,48,()=>{draw(clip,show);sew()})
    pieces.push(...paint.parts)
  } finally {Object.assign(paint,before)}
  // Winding a sheet already on the desk is one continuous pose. A new
  // sheet after a tool still uses the ordinary desktop prop transition.
  const pose=clip.kind==='scroll' && clip.draftAt!==undefined?'blueprint':clip.kind
  return {parts:pieces,room,pose,reaction:true,resting:clip.kind==='candy'?'idle':'terminal',
    drawnHalo:ringInUse,sleeping,haloFrame:show&&!ringInUse?haloFrame(steps,still,sleeping):undefined}
}
