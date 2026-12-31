import type { Part } from './art/pixels'
import { CLAY } from '../vendor/busy-clawd/hooks/pixels'

// A sideways figure eight, with a half-turn of the ribbon across one lap.
// Work on the same half-pixel grid as Clawd's helpers. Only the highlight
// changes along the strip, so the two crossing edges never flicker.
const TAU = 2 * Math.PI
const FRAMES = 60
const active = {
  crossing:'#64429b', inner:'#ab78ff66', middle:'#a56eff32', outer:'#ac75fa16',
  rim:'#8457c5', shadow:'#b28afb', edge:'#efdaff', face:'#d2acff',
  fold:'#e6b4f9', back:'#c290f1', glint:'#fffaff', light:'#ffe1fd'
}
// Neutral gray all the way out to the soft edge. The quieter glint still
// follows the half-twist, even when a sleeping Clawd waves at a click.
const resting:typeof active = {
  crossing:'#535353', inner:'#b0b0b047', middle:'#ababab21', outer:'#ababab10',
  rim:'#686868', shadow:'#909090', edge:'#cccccc', face:'#acacac',
  fold:'#b6b6b6', back:'#979797', glint:'#e2e2e2', light:'#c9c9c9'
}
type Pixel = {x:number; y:number; phase:number; edge:number; ink:keyof typeof active}
let pixels:Pixel[] | undefined
const awakeFrames:Part[][] = [], sleepFrames:Part[][] = []

function ribbon() {
  const map = new Map<number,Pixel>()
  // Trace the far half first. A narrow dark edge under the near half keeps
  // both strands legible even at 1×.
  for (let i=0;i<256;i++) {
    const phase = (i/256 + 0.25) % 1
    const t = TAU*phase
    const cx = 10.5*Math.sin(t), cy = 3.25*Math.sin(2*t)
    const radius = 0.55 + 0.9*Math.abs(Math.cos(t/2-0.32))
    for (let y=Math.floor(cy*2)-6;y<=cy*2+6;y++) {
      for (let x=Math.floor(cx*2)-6;x<=cx*2+6;x++) {
        const dx = (x+0.5)/2-cx, dy = (y+0.5)/2-cy
        const edge = Math.hypot(dx,dy)-radius
        if (edge>1.6) continue
        const key = y*64+x, prev = map.get(key)
        const over = prev && Math.abs(prev.phase-phase)>0.3 && Math.abs(prev.phase-phase)<0.7
        if (prev && (over ? edge>0.48 : edge>=prev.edge)) continue
        const facing = dy*10.5*Math.cos(t)-dx*6.5*Math.cos(2*t)
        const ink = edge>0
          ? over ? 'crossing' : edge<0.6 ? 'inner' : edge<1.1 ? 'middle' : 'outer'
          : facing>0 ? (edge>-0.55 ? 'rim' : 'shadow')
          : Math.cos(t)>0 ? (edge>-0.55 ? 'edge' : 'face')
          : (edge>-0.55 ? 'fold' : 'back')
        map.set(key,{x:x/2,y:y/2,phase,edge,ink})
      }
    }
  }
  return [...map.values()].sort((a,b)=>a.y-b.y || a.x-b.x)
}

function sprite(frame:number, sleeping:boolean):Part[] {
  const frames=sleeping ? sleepFrames : awakeFrames
  if (frames[frame]) return frames[frame]
  const palette=sleeping ? resting : active
  const parts:Part[] = []
  for (const {x,y,phase,edge,ink} of pixels ??= ribbon()) {
    const distance = Math.abs(frame/FRAMES-phase)
    const arc = Math.min(distance,1-distance)
    // Preserve the lower rim through the glint, including on a light desktop.
    const color = palette[edge>0 || ink==='rim' ? ink : arc<0.023 ? 'glint' : arc<0.05 ? 'light' : ink]
    const last = parts.at(-1)
    if (last && last[1]===y && last[0]+last[2]===x && last[4]===color) {
      parts[parts.length-1] = [last[0],y,last[2]+0.5,0.5,color]
    } else parts.push([x,y,0.5,0.5,color])
  }
  return frames[frame] = parts
}

export function haloFrame(steps:number, still:boolean, sleeping=false) {
  return still ? 9 : Math.floor(steps/(sleeping ? 3 : 2))%FRAMES
}

export function halo(parts:readonly Part[], start:number, top:number, frame:number, paint:(p:Part)=>void, sleeping=false) {
  // Match the body the original renderer uses for waving. Helpers are 12px.
  const body = parts.findLast(([x,,w,,color])=>x>=start && w===24 && color===CLAY)
  if (!body) return false
  const center = body[0]+12
  let above = body[1]
  for (const [x,y,w] of parts) {
    if (x<center+12 && x+w>center-12) above=Math.min(above,y)
  }
  // Follow hats and thought bubbles. If the window is unusually short,
  // compress only the halo, leaving the original body and its hits intact.
  const size = Math.min(1,(above-top)/16)
  if (size<0.5) return false
  const lift = 8.5 + Math.round(1.5*Math.sin(TAU*frame/FRAMES))/2
  for (const [x,y,w,h,c] of sprite(frame,sleeping)) {
    paint([center+x*size,above+(y-lift)*size,w*size,h*size,c])
  }
  return true
}
