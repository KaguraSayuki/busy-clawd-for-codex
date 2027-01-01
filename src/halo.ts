import type { Part } from './art/pixels'
import { CLAY, thoughtPieces } from '../vendor/busy-clawd/hooks/pixels'

// A single opaque ink at any scale. Use the same silhouette on the desk
// and when a flying cross squashes the ribbon over the Escape key.
export const violet = '#bd97ed', asleep = '#a5a5a5'
// Two small strokes on the far branch stop a pixel short of the crossing.
const loop=[
  '...####..........####...',
  '..######........######..',
  '.##...####....####...##.',
  '##......###...##......##',
  '##........###.........##',
  '##.........###........##',
  '##......##...###......##',
  '.##...####....####...##.',
  '..######........######..',
  '...####..........####...'
]
export const ribbon = loop.flatMap((row,y) =>
  Array.from(row.matchAll(/#+/g),m => ({x:m.index!-12,y:y-10,w:m[0].length})))

// Only the actual head and its costume may move a gesture's halo. Loose
// props cross its line of sight several times in a single toss.
export const costume = new WeakSet<Part>()
const FRAMES = 60
export function haloFrame(steps:number, still:boolean, sleeping=false) {
  return still ? 0 : Math.floor(steps/(sleeping ? 3 : 2))%FRAMES
}

// The unscaled scene has 16 extra rows above it. Keep the ribbon on the
// hat/head, then fit the thought (including its tail and dots) above it.
// The rise and fall of the bubble must never influence the ribbon's anchor.
export function haloLayer(parts:readonly Part[], start:number, top:number) {
  const body = parts.findLast(([x,,w,,color])=>x>=start && w===24 && color===CLAY)
  if (!body) return
  const anchored=costume.has(body)
  const center = body[0]+12
  let above = body[1], thoughtHeight = 18
  for (const part of parts) {
    if (anchored && !costume.has(part)) continue
    const [x,y,w] = part
    const thought = thoughtPieces.get(part)
    if (thought) thoughtHeight=Math.max(thoughtHeight,thought.head-2-y)
    else if (x<center+12 && x+w>center-12) above=Math.min(above,y)
  }
  // Keep a little space for a thought even under a low window edge.
  // This scale depends only on available headroom, even before a thought.
  const size = Math.min(1,(above-top)/26)
  if (size<0.5) return
  const ceiling = above-16*size
  const bubbleSize = Math.min(1,(ceiling-top)/thoughtHeight)
  return {
    project(part:Part):Part {
      const thought=thoughtPieces.get(part)
      if (!thought) return part
      const [x,y,w,h,c]=part
      // The tail ends two rows above the original head. Above the bottom
      // of the bubble, moving dots track it exactly. Gradually release them
      // as they approach the hands, so the gesture stays connected.
      const {head,moving}=thought
      const lift=(row:number)=>moving ? Math.min(1,Math.max(0,(head-row)/10)) : 1
      const projectY=(row:number)=>row+(ceiling+(row-head+2)*bubbleSize-row)*lift(row)
      const ratio=1+(bubbleSize-1)*lift(y)
      const py=projectY(y)
      const height=moving && w===1 && h>3 ? projectY(y+h)-py : h*ratio
      return [center+(x-center)*ratio,py,w*ratio,height,c]
    },
    draw(frame:number, sleeping:boolean, paint:(p:Part)=>void) {
      const bottom = above - (4 + 0.5 * Math.sin(frame*2*Math.PI/FRAMES))*size
      for (const {x,y,w} of ribbon) {
        paint([center+x*size,bottom+y*size,w*size,size,sleeping ? asleep : violet])
      }
    }
  }
}
