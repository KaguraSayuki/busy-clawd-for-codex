import type { Look } from './types'
import { miniLegs, ownHat, worn } from '../vendor/busy-clawd/hooks/minis'
import { BLUE, GREEN, RED, MINT, paint, within, type Part } from '../vendor/busy-clawd/hooks/pixels'
import { box, sin, abs, round, INK, CLAY, GOLD, PALE, asleep, violet } from './gesture-art/props'
import { loop, passenger, prop, type MiniFrame } from './mini-props'

const hats=[GOLD,GREEN,BLUE,RED,'#ee8fb4',MINT,'#a89af0',PALE]
export const hatColor=(id:number)=>hats[id%hats.length]
export type Mini={id:number; look:Look; halo:boolean; sleep:boolean; nested?:number; leader?:number; still:boolean}
export type Drawing={body:Part[]; tools:Part[]}

// A separate scratch surface keeps clothing interchangeable with the
// original minis without changing the main, the next helper or hit tests.
export function drawMini(actor:Mini,frame:MiniFrame):Drawing{
  const old={...paint}
  const color=hatColor(actor.id)
  const {kind,time:t}=frame
  const tap=actor.still?0:round(sin(t*13+actor.id))
  const doze=actor.sleep && kind!=='wave'
  const giving=kind==='handin' || kind==='scroll'
  const running=kind==='run'
  const blink=!actor.still && (t+actor.id*.24)%3.4<.12
  const wave=kind==='wave'
  const top=doze?39:37+(tap>0 && !giving && !wave?1:0)
  const tools:Part[]=[]
  const body:Part[]=[]
  try{
    Object.assign(paint,{parts:tools,origin:0,drop:0,into:1,window:undefined,fit:undefined,
      isCoarse:false,isCoarsest:false,wider:0,turned:0,lean:0,dip:0,shrug:0,isAside:false})
    within(0,0,38,48,()=>{
      prop(frame,actor.nested!==undefined && kind==='nest'?hatColor(actor.nested):color)
      if(actor.nested!==undefined && kind==='terminal')passenger(26,32,hatColor(actor.nested))
    })
    paint.parts=body
    within(0,0,38,48,()=>{
      const on=worn(actor.look)
      miniLegs(2,running?tap+1:0)
      const raised=wave ? 5+tap : giving || kind==='alarm'?3:0
      const left=top+4-raised,right=top+(doze?4:3)-tap
      box(1,left,3,2,CLAY)
      if(raised>1)box(2,left+1,2,raised,CLAY)
      box(14,right,3,2,CLAY)
      on?.arm(2,left,false)
      on?.arm(15,right,true)
      on?.side(2,left+2,top+5,false)
      on?.side(15,right+2,top+5,true)
      box(3,top,12,46-top,CLAY)
      if(on)on.body(3,top,46)
      else ownHat(3,top,color)
      on?.face(6,top+2)
      for(const x of [6,13]){
        if(blink || doze || kind==='oops' && abs(t-1.18)<.18)box(x-1,top+3,2,1,INK)
        else if(wave || giving && t>1.3){
          box(x-1,top+3,3,1,INK);box(x,top+2,1,1,INK)
        }else box(x,top+2,1,2,INK)
      }
      // A subordinate wears a tiny tab in the lead assistant's hat colour.
      if(actor.leader!==undefined)box(4,44,3,1.5,hatColor(actor.leader))
      if(actor.halo && !running && kind!=='pillow'){
        const high=Math.min(top-3,...body.map(a=>a[1]))
        loop(9,high-4-(actor.still?0:round(.65*sin(t*3))),actor.sleep?asleep:violet)
      }
    })
  } finally {Object.assign(paint,old)}
  return {body,tools}
}

const ease=(t:number)=>t*t*(3-2*t)
function lower(parts:Part[],distance:number):Part[]{
  if(distance<=0)return parts
  const dy=round(32*ease(Math.min(1,distance)))
  const out:Part[]=[]
  for(const [x,y,w,h,c] of parts){
    if(y+dy<48)out.push([x,y+dy,w,Math.min(h,48-y-dy),c])
  }
  return out
}

// Change a prop behind the composer without moving the person. A handoff
// lowers the whole old actor before the new one rises in exactly that seat.
export class MiniMotion {
  private last?:{key:object;kind:string;art:Drawing}
  private from?:{art:Drawing;step:number;swap:boolean}
  frame(key:object,kind:string,art:Drawing,step:number,instant:boolean){
    const old=this.last
    if(instant || !old)this.from=undefined
    else if(old.key!==key || old.kind!==kind)this.from={art:old.art,step,swap:old.key!==key}
    let shown=art
    if(this.from){
      const {art:prev,step:start,swap}=this.from
      const u=(step-start)/(swap?6:4)
      if(u>=2)this.from=undefined
      else{
        const near=u<1?prev:art
        const drop=u<1?u:2-u
        shown={body:swap?lower(near.body,drop):art.body,tools:lower(near.tools,drop)}
      }
    }
    this.last={key,kind,art:shown}
    return [...shown.body,...shown.tools]
  }
}
