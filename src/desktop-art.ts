import { isAtComputer } from '../vendor/busy-clawd/hooks/scenes'
import { LEFT, HELPER_WIDTH, paint, joints, type Part } from '../vendor/busy-clawd/hooks/pixels'
import { dress, sew } from '../vendor/busy-clawd/hooks/wardrobe'
import { drawEncounter } from './guest-art'
import { drawCommand } from './command-art'
import { drawPress } from './press-art'
import { gesturePicture } from './gesture-art'
import type { Engine } from './engine'
import { costume, haloFrame } from './halo'
import type { Picture } from './stage'

// Keep the ordinary animation running under a reaction. Native assistants
// have independent seats painted after the main desk's motion is resolved.
export function clawdPicture(engine: Engine, unread = false, halo = true, planted = false): Picture {
  const {live, room, steps, still} = engine
  const parts = engine.draw(undefined,true,planted)
  const sleeping = live.doing.act === 'sleep'
  const show = halo && live.doing.persistent === true
  const ring = show ? haloFrame(steps, still, sleeping) : undefined
  // The legacy pose can outlast the stamp while the engine changes seats.
  // Keep the finished booklet visible until the underlying scene catches up.
  const hold = live.scene === 'compact' && live.doing.isCompacted
  const clip = engine.reactions.frame(steps,still) ??
    (hold ? {kind:'summary' as const,mini:false,time:3.48} : undefined)
  const gesture=engine.gestures.frame(steps,still,live.chosen,show)
  const encounter=engine.encounters.frame(steps,still,!!clip || live.isLookingUp || !!live.doing.question)
  if (!encounter && gesture && !live.isLookingUp && (!clip || (gesture.phase==='fall' && clip.kind==='fold')) &&
      (show || (gesture.kind!=='run' && gesture.kind!=='pillow')) &&
      (engine.limit || !['deal','fire','handin','nest'].includes(gesture.kind))) {
    return {...gesturePicture(engine,gesture,show,parts),unread}
  }
  if ((!clip && !encounter) || live.isLookingUp) {
    const pose = isAtComputer(live.scene) ? 'desk/'+live.computer : engine.resting ?? live.scene
    return {parts, room, pose, unread, sleeping, resting:engine.resting, haloFrame:ring}
  }

  const base = room * HELPER_WIDTH
  const pieces = parts.filter(([x,,w])=>x+w<=base)
  const command = !!clip && clip.kind !== 'fold' && clip.kind !== 'summary'
  const before = {...paint}
  try {
    Object.assign(paint,{parts:[],origin:0,drop:0,into:1,isBlinking:false,fit:undefined,window:undefined})
    dress(live.outfit)
    if (encounter) drawEncounter(encounter.kind,encounter.time,encounter.provider)
    else if (clip) {
      if (clip.kind === 'fold' || clip.kind === 'summary') drawPress(clip.time,clip.kind === 'summary')
      else drawCommand(clip.time,clip.kind,show,clip.mini)
    }
    sew()
    for (const part of paint.parts) {
      const [x,y,w,h,color]=part
      const shifted:Part=[base+LEFT+x,y,w,h,color]
      const joint=joints.get(part)
      if (joint) joints.set(shifted,joint)
      if (costume.has(part)) costume.add(shifted)
      pieces.push(shifted)
    }
  } finally {
    Object.assign(paint,before)
  }
  return {parts:pieces, room, unread, visiting:encounter?.kind==='peek'?encounter.guest:undefined, pose:encounter?.kind ?? (command ? clip!.kind : 'press'), resting:'terminal', reaction:true,
    drawnHalo:command && show, haloFrame:command ? undefined : ring}
}
