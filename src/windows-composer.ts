import type {Viewport} from './stage'

// Match native/Composer.swift. All geometry after the UIA boundary is in
// device-independent points relative to the current Codex window, y down.
export const zoomLevels = [1, 1.5, 2, 3, 4] as const
export type Preferences = {zoom:number; precise:boolean; sidePanel:boolean; stacked:boolean}
export function preferences(raw?:Partial<Preferences>):Preferences {
  return {
    zoom:zoomLevels.find(value=>value===raw?.zoom) ?? 2,
    precise:raw?.precise!==false, sidePanel:raw?.sidePanel===true, stacked:raw?.stacked===true
  }
}
export type Rect = {x:number; y:number; width:number; height:number}
export type Target = Rect & {handle:string; pid:number; scale:number}
type Pixels = [number,number,number,number]
export type Sample = {
  window:Pixels; field:Pixels; groups:Pixels[]
  near:{role:'group'|'button'|'image'|'text'; rect:Pixels}[]
}
type Size = Pick<Rect,'width'|'height'>
type Composer = {box:Rect; card?:Rect; trailing?:number; gap?:number; wrapped?:boolean}
const right = (r:Rect)=>r.x+r.width
const bottom = (r:Rect)=>r.y+r.height
const mid = (r:Rect)=>r.x+r.width/2
const aligned = (a:Rect,b:Rect,tolerance=3)=>
  Math.abs(a.x-b.x)<=tolerance && Math.abs(right(a)-right(b))<=tolerance
const inside = (r:Rect,b:Rect)=>r.x>=b.x-2 && r.y>=b.y-2 && right(r)<=right(b)+2 && bottom(r)<=bottom(b)+2
const sameBox = (a:Rect,b:Rect)=>a.x===b.x && a.y===b.y && a.width===b.width && a.height===b.height

export function estimate(w:Size,p:Preferences,question:boolean):Composer {
  const left=w.width>920 ? 260 : 0
  const inset=p.sidePanel && w.width>900 ? (w.width-left)/2+24 : 0
  const column=w.width-left-inset
  const width=Math.min(736,Math.max(1,column-36))
  const height=(p.stacked || p.sidePanel) && !question ? 98 : 44
  return {box:{x:left+(column-width)/2,y:w.height-16-height,width,height}}
}

function valid(r:Rect,w:Size){
  const inset=w.height-bottom(r)
  return inset>=4 && inset<=48 && r.y>=35 && r.height>=34 && r.height<=Math.max(150,w.height*.72)
    && r.width>=180 && r.width<w.width-8 && mid(r)<w.width*.73 && inside(r,{...w,x:0,y:0})
}

// Read the tightest column enclosing the editor, including previews above it.
// Chromium exposes an identically wide second group with a 32 pt status row.
export function measure(s:Sample,scale:number,question:boolean,previous?:Rect):Composer|undefined {
  const [x0,y0,width,height]=s.window
  const w={width:width/scale,height:height/scale}
  const dip=([x,y,width,height]:Pixels):Rect=>({x:(x-x0)/scale,y:(y-y0)/scale,width:width/scale,height:height/scale})
  const field=dip(s.field)
  if(field.y<35 || field.height<8 || mid(field)>=w.width*.73 || bottom(field)>w.height+2 ||
      w.height-bottom(field)>155 || field.x<0 || right(field)>w.width+2)return
  const groups=s.groups.map(dip).filter(r=>valid(r,w) && inside(field,r) && bottom(r)-bottom(field)<=120)
  const near=s.near.map(n=>({...dip(n.rect),role:n.role}))
  let box:Rect|undefined, wrapped=false
  for(const r of groups){
    if(!box){box=r;continue}
    if(!aligned(box,r) || Math.abs(bottom(r)-bottom(box))>2)continue
    const header=box.y-r.y
    if(header>=30 && header<=40){wrapped=true;continue}
    if(header>=54 && question)continue
    // A thumbnail strip is part of the input, the timer above the strip isn't.
    if(header>2 && !wrapped)box=r
  }
  if(!box){
    // Some providers flatten the unnamed groups around an accessible edit.
    const stacked=w.height-bottom(field)>48 || field.height>32
    const top=Math.min(field.y-(stacked?15:Math.max(0,(44-field.height)/2)),w.height-(stacked?114:60))
    if(previous && Math.abs(previous.x-field.x)<68 && right(field)<=right(previous)+2){
      box={...previous,y:top,height:w.height-16-top}
    }else if(field.width>=110){
      const x=Math.max(8,field.x-(stacked?12:40))
      box={x,y:top,width:Math.min(w.width-8,right(field)+(stacked?12:112))-x,height:w.height-16-top}
    }
    if(!box || !valid(box,w))return
  }else{
    // If only the wrapper survived, allow for any complete 122+8 pt preview rows.
    const extra=field.y-box.y-15
    if(!wrapped && extra>0 && Math.abs(extra-Math.round(extra/130)*130-32)<=3 && box.height>=74 &&
        field.x-box.x>=6 && field.x-box.x<=22){
      box={...box,y:box.y+32,height:box.height-32}
      wrapped=true
    }
  }
  for(const r of near){
    const inset=r.x-box.x
    if(r.role==='text' || inset<6 || inset>20 || r.height<62 || r.height>180 ||
        Math.abs(r.width-r.height)>8 || Math.abs(bottom(r)-box.y)>12)continue
    const y=r.y-inset
    const outer:Rect={...box,y,height:bottom(box)-y}
    if(valid(outer,w))box=outer
  }
  // Only controls belonging to the footer are returned by ComposerProbe.
  // Never move the feet onto an unrelated transcript block.
  const form:Composer={box,wrapped}
  let gap=0
  for(const r of near){
    const above=box.y-bottom(r)
    if(r.y<30 || above< -2 || above>28)continue
    const delta=Math.abs(mid(r)-mid(box))
    if((r.role==='button'||r.role==='group') && delta<=12 && r.height>=22 && r.height<=48 &&
        r.width>=20 && r.width<=Math.max(260,box.width*.55) && above>=2){
      gap=Math.max(gap,Math.ceil(r.width+2*delta+16))
    }
    if(above>18 || !aligned(box,r,16) || r.role!=='group')continue
    if(question && r.height>=54 && r.height<w.height*.66 &&
        (!form.card || Math.abs(above-8)<Math.abs(box.y-bottom(form.card)-8)))form.card=r
    if(r.height>=22 && r.height<54 && near.some(b=>b.role==='button' && inside(b,r) &&
        b.width>=12 && b.width<=96 && b.height>=12 && b.height<=44 &&
        right(r)-mid(b)>=6 && right(r)-mid(b)<=100 && Math.abs(b.y+b.height/2-r.y-r.height/2)<=6)){
      form.trailing=Math.min(form.trailing??Infinity,r.y)
    }
  }
  form.gap=gap || (wrapped?undefined:0)
  return form
}

export function layout(w:Rect,form:Composer,zoom:number,question:boolean){
  const card=form.card ?? (question && w.height>310 ? {...form.box,y:form.box.y-161,height:153}:undefined)
  const edge=card ?? form.box
  const baseline=Math.round(w.y+(card ? edge.y : Math.min(edge.y,form.trailing??Infinity)))
  const x=Math.round(w.x+Math.max(0,edge.x))
  const width=Math.round(w.x+Math.min(w.width,right(edge)))-x
  const height=Math.floor(Math.min(64*zoom,baseline-w.y-6))
  if(width<140 || height<30)return
  const gap=card ? 0 : Math.min(width-16,form.gap ?? Math.min(192,width-64))
  const viewport:Viewport={width,height,gap,zoom}
  return {bounds:{x,y:baseline-height,width,height},viewport}
}

// Reject late UIA replies after focus, DPI or size changes. When the same
// window just moves, the relative anchor can travel with it immediately.
export class Attachment {
  private target?:Target
  private measured?:Composer
  private question=false
  private started=0
  private lastSuccess=0
  private clearSamples=0
  generation=0

  follow(target:Target|undefined,question:boolean,now:number){
    const old=this.target
    if(!target || !old || target.handle!==old.handle || target.pid!==old.pid ||
        target.width!==old.width || target.height!==old.height || target.scale!==old.scale){
      if(old || target)this.generation++
      this.measured=undefined
      this.started=now
      this.clearSamples=0
    }else if(old.x!==target.x || old.y!==target.y)this.generation++
    if(this.question!==question){
      this.generation++
      if(this.measured)delete this.measured.card
    }
    this.target=target
    this.question=question
  }

  accept(generation:number,sample:Sample|null,now:number){
    const target=this.target
    if(!target || !sample || generation!==this.generation)return
    const [x,y,w,h]=sample.window
    if(Math.abs(x-target.x)>2 || Math.abs(y-target.y)>2 || Math.abs(w-target.width)>2 || Math.abs(h-target.height)>2)return
    const previous=this.measured
    const next=measure(sample,target.scale,this.question,previous?.box)
    if(!next)return
    if(previous && sameBox(previous.box,next.box) && previous.gap){
      if(next.gap===undefined){next.gap=previous.gap;this.clearSamples=0}
      else if(next.gap===0 && ++this.clearSamples<3)next.gap=previous.gap
      else this.clearSamples=0
    }else this.clearSamples=0
    this.measured=next
    this.lastSuccess=now
  }

  scene(w:Rect,p:Preferences,now:number){
    if(p.precise && !this.measured && now-this.started<300)return
    const form=p.precise && this.measured || estimate(w,p,this.question)
    const scene=layout(w,form,p.zoom,this.question)
    if(!scene)return
    const placement=p.precise && this.measured ? (now-this.lastSuccess>650?'holding':'measured') : 'estimated'
    // Electron rounds DIP origins and extents independently. At 125/150% this
    // can leave a one-pixel gap. Keep the measured edges in physical pixels.
    const t=this.target
    if(!t || placement==='estimated')return {...scene,placement}
    const edge=form.card ?? form.box
    const top=form.card ? edge.y : this.question && w.height>310 ? edge.y-161 : Math.min(edge.y,form.trailing??Infinity)
    const height=Math.round(scene.bounds.height*t.scale)
    const pixels={x:t.x+Math.round(edge.x*t.scale),y:t.y+Math.round(top*t.scale)-height,
      width:Math.round(edge.width*t.scale),height}
    return {...scene,placement,pixels}
  }
}
