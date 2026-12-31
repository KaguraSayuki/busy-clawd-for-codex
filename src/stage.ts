import { HEIGHT, HELPER_WIDTH, WIDTH, type Part } from './art/pixels'
import { halo } from './halo'

/** All coordinates outside the source artwork are in local panel points. */
export type Viewport = {width:number; height:number; gap:number; zoom:number}
export type Picture = {parts:readonly Part[]; room:number; unread?:boolean; haloFrame?:number; sleeping?:boolean}
type Slot = {desk:number; helper:number; start:number; units:number}
export type Place = Slot & {x:number; side:'left'|'right'}
export type Layout = {places:Place[]; scale:number; y:number}

// The 96px desk reserves space on both sides for effects and for a monitor
// that isn't there when standing. Only reclaim pixels that are actually blank.
function main(picture:Picture, desk:number):Slot {
  const base = picture.room * HELPER_WIDTH
  let first = WIDTH, last = 0
  for (const [x,,w] of picture.parts) {
    if (x+w <= base) continue
    first = Math.min(first,x-base)
    last = Math.max(last,x+w-base)
  }
  const left = first >= 8 ? 8 : 0
  const right = last <= 56 ? 56 : last <= 68 ? 68 : WIDTH
  return {desk,helper:0,start:base+left,units:right-left}
}

const total = (slots:Slot[]) => slots.reduce((n,s)=>n+s.units,0)

// Keep the first main at the right edge. Search reachable desk widths (many
// desks have identical widths), then distribute the equal-size helpers. The
// requested zoom wins over a prettier split, even if just one side is tight.
function split(mains:Slot[], minis:Slot[], lane:number, zoom:number) {
  const widths = new Map<number,number[]>([[mains[0].units,[0]]])
  for (let i=1;i<mains.length;i++) {
    for (const [width,indices] of [...widths]) {
      const sum = width + mains[i].units
      if (!widths.has(sum)) widths.set(sum,[...indices,i])
    }
  }
  const full = total(mains) + total(minis)
  let best = -1, cost = Infinity, right:number[] = [], count = 0
  for (const [width,indices] of widths) {
    for (let n=0;n<=minis.length;n++) {
      const used = width + n * HELPER_WIDTH
      const scale = Math.min(zoom,lane / Math.max(used,full-used))
      const imbalance = Math.abs(minis.length-2*n)*HELPER_WIDTH +
        Math.abs(mains.length-2*indices.length)*WIDTH + Math.abs(full-2*used)/full
      if (scale > best || (scale === best && imbalance < cost)) {
        best = scale
        cost = imbalance
        right = indices
        count = n
      }
    }
  }
  const chosen = new Set(right)
  // When possible keep assistants near their own main. The remaining ones
  // fill the opposite side instead of consuming the center control.
  const order = [...minis].sort((a,b)=>Number(chosen.has(b.desk))-Number(chosen.has(a.desk)))
  return {
    right:[...mains.filter(s=>chosen.has(s.desk)),...order.slice(0,count)],
    left:[...mains.filter(s=>!chosen.has(s.desk)),...order.slice(count)]
  }
}

export function arrange(pictures:Picture[], {width,height,gap,zoom}:Viewport):Layout {
  const mains = pictures.map(main)
  const minis = pictures.flatMap(({room},desk)=>Array.from({length:room},(_,i)=>({
    desk, helper:i+1, start:(room-i-1)*HELPER_WIDTH, units:HELPER_WIDTH
  })))
  const cap = Math.min(zoom,height/HEIGHT)
  const lane = gap ? (width-gap)/2 : width
  const {left,right} = gap && mains.length ? split(mains,minis,lane,cap) : {left:[], right:[...mains,...minis]}
  const scale = Math.min(cap,lane/Math.max(1,total(left),total(right)))
  const places:Place[] = []
  const inset = Math.min(22,width*0.045)
  let end = width - Math.min(inset,Math.max(0,lane-total(right)*scale))
  let remaining = right.filter(s=>s.helper).length
  for (const s of right) {
    if (gap && s.helper) {
      end = width-lane+remaining*HELPER_WIDTH*scale
      remaining--
    }
    end -= s.units*scale
    places.push({...s,x:end,side:'right'})
  }
  // Main desks face in from the outer edges. Helpers flank the control
  // even at smaller zoom levels where there is space between the groups.
  let x = Math.max(0,lane-total(left)*scale)
  if (left[0]?.helper === 0) x = Math.min(inset,x)
  remaining = left.filter(s=>s.helper).length
  for (const s of left) {
    if (s.helper) {
      x = lane-remaining*HELPER_WIDTH*scale
      remaining--
    }
    places.push({...s,x,side:'left'})
    x += s.units*scale
  }
  return {places,scale,y:height-HEIGHT*scale}
}

/** Reuse the original art and its click coordinates. Clip traveling effects
 * at slot boundaries, leaving the progress control entirely transparent. */
export function compose(pictures:Picture[], viewport:Viewport) {
  const layout = arrange(pictures,viewport)
  const {scale,y} = layout
  const parts:Part[] = []
  const hits:number[][] = []
  let halos=0
  for (const slot of layout.places) {
    const {start,units,x,desk,helper} = slot
    const picture = pictures[desk]
    let l=Infinity, t=Infinity, r=-Infinity, b=-Infinity
    const paint = ([left,top,w,h,color]:Part)=>{
      const a = Math.max(start,left), z = Math.min(start+units,left+w)
      if (z <= a) return
      const px = x+(a-start)*scale, py = y+top*scale
      const pw = (z-a)*scale, ph = h*scale
      parts.push([px,py,pw,ph,color])
      l=Math.min(l,px); t=Math.min(t,py); r=Math.max(r,px+pw); b=Math.max(b,py+ph)
    }
    picture.parts.forEach(paint)
    if (!helper && picture.unread) {
      const dot = picture.room*HELPER_WIDTH+(picture.haloFrame===undefined ? 48 : 50)
      paint([dot+1,18,4,6,'#ff4d52'])
      paint([dot,19,6,4,'#ff4d52'])
      paint([dot+1,19,2,1,'#ffaaa1'])
    }
    if (r>l && b>t) hits.push([l,t,r-l,b-t])
    // Paint decorative pixels only after finalizing the clickable bounds.
    if (!helper && picture.haloFrame!==undefined &&
        halo(picture.parts,start,-y/scale,picture.haloFrame,paint,picture.sleeping)) halos++
  }
  return {parts,hits,layout,halos}
}

export function locate(layout:Layout, x:number, y:number) {
  const slot = layout.places.find(s=>x>=s.x && x<s.x+s.units*layout.scale)
  if (!slot || y<layout.y || y>=layout.y+HEIGHT*layout.scale) return
  return {desk:slot.desk, x:slot.start+(x-slot.x)/layout.scale, y:(y-layout.y)/layout.scale}
}
