import { HEIGHT, HELPER_WIDTH, WIDTH, type Part } from './art/pixels'
import { haloLayer } from './halo'
import type { Team } from './team-layout'

/** All coordinates outside the source artwork are in local panel points. */
export type Viewport = {width:number; height:number; gap:number; zoom:number}
export type Picture = {pose?:string; visiting?:number; span?:number; parts:readonly Part[]; room:number; team?:Team; unread?:boolean; reaction?:boolean; drawnHalo?:boolean; haloFrame?:number; sleeping?:boolean; resting?:'idle'|'sleep'|'terminal'}
type Slot = {desk:number; helper:number; start:number; units:number}
export type Place = Slot & {x:number; side:'left'|'right'; drop?:number}
export type Layout = {places:Place[]; scale:number; y:number}

// The 96px desk reserves space on both sides for effects and for a monitor
// that isn't there when standing. Only reclaim pixels that are actually blank.
function main(picture:Picture, desk:number):Slot {
  const base = picture.room * HELPER_WIDTH
  if (picture.span!==undefined) return {desk,helper:0,start:base+8,units:picture.span}
  // Keep the standing and sleeping seats at their normal widths. Coffee,
  // fluttering wings or a rising Z must not push another desk sideways.
  if (picture.resting) return {desk,helper:0,start:base+8,units:picture.resting==='idle' ? 48 : WIDTH-8}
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

export function arrange(pictures:Picture[], {width,height,gap,zoom}:Viewport, previous?:Layout):Layout {
  const mains = pictures.map(main)
  const managed=pictures.some(p=>p.team)
  const minis = pictures.flatMap(({room,team},desk)=>Array.from({length:team?.slots.length??room},(_,i)=>({
    desk, helper:i+1, start:(room-i-1)*HELPER_WIDTH, units:team?.widths?.[i]??HELPER_WIDTH
  })))
  const cap = Math.min(zoom,height/HEIGHT)
  const lane = gap ? (width-gap)/2 : width
  // A small return-to-bottom button needs a clear hit area, not the
  // timer's two-sided arrangement. Keep the same seats as at the bottom
  // whenever the row fits to its right, including all the helpers.
  // Choose sides using the destination pose once. Interpolating widths
  // must never run the balancing vote again halfway through a change.
  const target=mains.map(s=>pictures[s.desk].span===undefined ? s :
    {...s,units:pictures[s.desk].resting==='idle'?48:WIDTH-8})
  const splitRow=gap>0 && (gap>80 || (total(target)+total(minis))*cap>lane ||
    !!previous?.places.some(s=>s.side==='left'))
  let left:Slot[]=[], right:Slot[]=[...mains,...minis]
  if(managed){
    left=[]
    right=[]
    // Owners face in from the two outer edges. Borrowed seats are filled
    // from the control outward, leaving all earlier helpers in place.
    for(const m of mains){
      const team=pictures[m.desk].team!
      const row=team.side==='right'?right:left
      row.push(m,...minis.filter(s=>s.desk===m.desk && s.helper<=team.near))
    }
    for(const s of [...minis].reverse()){
      const team=pictures[s.desk].team!
      if(s.helper>team.near)(team.side==='right'?left:right).push(s)
    }
  }else if(splitRow && mains.length){
    const plan=split(target,minis,lane,cap)
    // Prefer the existing seats whenever they still give the best zoom.
    // The caller passes history only for an unchanged cast and viewport.
    if(previous){
      const rows={left:[] as Slot[],right:[] as Slot[]}
      const slots=[...target,...minis]
      for(const s of previous.places){
        const next=slots.find(a=>a.desk===s.desk && a.helper===s.helper)
        if(next)rows[s.side].push(next)
      }
      const fit=(l:Slot[],r:Slot[])=>Math.min(cap,lane/Math.max(total(l),total(r)))
      if(rows.left.length+rows.right.length===slots.length &&
          fit(rows.left,rows.right)>=fit(plan.left,plan.right)){
        plan.left=rows.left
        plan.right=rows.right
      }
    }
    const actual=(s:Slot)=>s.helper?s:mains[s.desk]
    left=plan.left.map(actual)
    right=plan.right.map(actual)
  }
  const scale = Math.min(cap,lane/Math.max(1,total(left),total(right)))
  const places:Place[] = []
  const inset = Math.min(22,width*0.045)
  let end = width - Math.min(inset,Math.max(0,lane-total(right)*scale))
  let remaining = total(right.filter(s=>s.helper))
  for (const s of right) {
    if (splitRow && s.helper && (!managed || pictures[s.desk].team!.side==='left')) {
      end = width-lane+remaining*scale
    }
    if(s.helper)remaining-=s.units
    end -= s.units*scale
    places.push({...s,x:end,side:'right'})
  }
  // Main desks face in from the outer edges. Helpers flank the control
  // even at smaller zoom levels where there is space between the groups.
  let x = Math.max(0,lane-total(left)*scale)
  if (left[0]?.helper === 0) x = Math.min(inset,x)
  remaining = total(left.filter(s=>s.helper))
  for (const s of left) {
    if (s.helper && (!managed || pictures[s.desk].team!.side==='right')) {
      x = lane-remaining*scale
    }
    if(s.helper)remaining-=s.units
    places.push({...s,x,side:'left'})
    x += s.units*scale
  }
  // Let standing actors reach into unoccupied margins for props. Expand
  // only the clip/hit regions after packing, keeping each foot in place.
  if (pictures.some(p=>p.resting==='idle')) {
    const ordered=[...places].sort((a,b)=>a.x-b.x)
    for (const [i,seat] of ordered.entries()) {
      if (seat.helper || pictures[seat.desk].resting!=='idle') continue
      const prev=ordered[i-1], next=ordered[i+1]
      const minX=prev?.side===seat.side ? prev.x+prev.units*scale : seat.side==='right' ? width-lane : 0
      const maxX=next?.side===seat.side ? next.x : seat.side==='left' ? lane : width
      const extra=Math.max(0,Math.min(8,(seat.x-minX)/scale))
      seat.x-=extra*scale
      seat.start-=extra
      seat.units=Math.min(WIDTH-8+extra,(maxX-seat.x)/scale)
    }
  }
  return {places,scale,y:height-HEIGHT*scale}
}

/** Reuse the original art and its click coordinates. Clip traveling effects
 * at slot boundaries, leaving the progress control entirely transparent. */
export function compose(pictures:Picture[], viewport:Viewport, layout=arrange(pictures,viewport)) {
  const {scale,y} = layout
  const parts:Part[] = []
  const hits:number[][] = []
  let halos=0
  for (const slot of layout.places) {
    const {start,units,x,desk,helper,drop=0} = slot
    const picture = pictures[desk]
    let l=Infinity, t=Infinity, r=-Infinity, b=-Infinity
    if (!helper && picture.drawnHalo) halos++
    const layer = !helper && picture.haloFrame!==undefined ? haloLayer(picture.parts,start,-y/scale) : undefined
    const paint = ([left,top,w,h,color]:Part, interactive=true)=>{
      const a = Math.max(start,left), z = Math.min(start+units,left+w)
      if (z <= a) return
      const px = x+(a-start)*scale, py = y+top*scale+drop
      const pw = (z-a)*scale, ph = Math.min(h*scale,viewport.height-py)
      if(ph<=0)return
      parts.push([px,py,pw,ph,color])
      if (!interactive) return
      l=Math.min(l,px); t=Math.min(t,py); r=Math.max(r,px+pw); b=Math.max(b,py+ph)
    }
    // Props move in front of the headpiece, without changing its height.
    if (picture.reaction && layer && picture.haloFrame!==undefined) {
      layer.draw(picture.haloFrame,!!picture.sleeping,p=>paint(p,false))
      halos++
    }
    const mini=helper ? picture.team?.slots[helper-1] : undefined
    if (mini) {
      const origin=(picture.room-helper)*HELPER_WIDTH
      for(const [px,py,w,h,c] of mini)paint([origin+px,py,w,h,c])
    } else for (const part of picture.parts) {
      const projected=layer?.project(part) ?? part
      // A lifted thought, like its halo, should let clicks reach the text.
      // Sparks, flying symbols and the springing ribbon must not capture
      // clicks in the conversation. Keep a stable target around the crab.
      paint(projected,projected===part && (!picture.reaction || !!helper))
    }
    if(!helper && picture.team?.monitor){
      for(const [px,py,w,h,c] of picture.team.monitor)paint([picture.room*HELPER_WIDTH+px,py,w,h,c])
    }
    if (!helper && picture.reaction) {
      const origin=picture.room*HELPER_WIDTH+36
      l=Math.max(x,x+(origin-start-16)*scale)
      r=Math.min(x+units*scale,x+(origin-start+16)*scale)
      t=y+24*scale+drop; b=y+HEIGHT*scale
    }
    if (!helper && picture.unread) {
      const dot = picture.room*HELPER_WIDTH+(picture.haloFrame===undefined ? 48 : 50)
      paint([dot+1,18,4,6,'#ff4d52'])
      paint([dot,19,6,4,'#ff4d52'])
      paint([dot+1,19,2,1,'#ffaaa1'])
    }
    if (r>l && b>t) hits.push([l,t,r-l,b-t])
    if (!picture.reaction && layer && picture.haloFrame!==undefined) {
      layer.draw(picture.haloFrame,!!picture.sleeping,p=>paint(p,false))
      halos++
    }
  }
  return {parts,hits,layout,halos}
}

export function locate(layout:Layout, x:number, y:number) {
  const slot = layout.places.find(s=>x>=s.x && x<s.x+s.units*layout.scale)
  if (!slot || y<layout.y+(slot.drop??0) || y>=layout.y+HEIGHT*layout.scale) return
  const local=(x-slot.x)/layout.scale
  // Keep the inverse mapping in the logical 38-unit helper space.
  const unit=slot.helper && slot.units>HELPER_WIDTH ? HELPER_WIDTH/slot.units : 1
  return {desk:slot.desk, x:slot.start+local*unit, y:(y-layout.y-(slot.drop??0))/layout.scale}
}
