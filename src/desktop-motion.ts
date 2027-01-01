import { CLAY, GRAY, HEIGHT, HELPER_WIDTH, WIDTH, half, joints, thoughtPieces, type Part, type Joint } from '../vendor/busy-clawd/hooks/pixels'
import { asleep, costume, ribbon, violet } from './halo'
import type { Picture } from './stage'

const ease=(u:number)=>u*u*(3-2*u)
const at=(a:number,b:number,t:number)=>half(a+(b-a)*t)
const base=(p:Picture)=>p.room*HELPER_WIDTH
type Layers = {
  body:Part[]; eyes:Part[]; left:Part[]; right:Part[]; feet:Part[]
  back:Part[]; front:Part[]; ring:Part[]
}

// Work in the main's own coordinates. Helpers may have joined or left
// since the previous frame and continue animating independently.
function layers(p:Picture):Layers {
  const out:Layers={body:[],eyes:[],left:[],right:[],feet:[],back:[],front:[],ring:[]}
  for(const part of p.parts){
    const [x,,w,,ink]=part
    if(x+w<=base(p))continue
    const role=joints.get(part)
    if(role)out[role].push(part)
    else if(p.drawnHalo && (ink===violet || ink===asleep))out.ring.push(part)
    else (out.body.length ? out.front : out.back).push(part)
  }
  return out
}

function join(old:Picture, next:Picture, t:number):Picture {
  const a=layers(old), b=layers(next)
  const start=a.body[0], end=b.body[0]
  if(!start || !end || start[2]!==24 || end[2]!==24)return next
  const origin=base(next), shift=origin-base(old)
  const parts=next.parts.filter(([x,,w])=>x+w<=origin)
  const x=at(start[0]+shift,end[0],t), y=at(start[1],end[1],t)
  const bottom=at(start[1]+start[3],end[1]+end[3],t)
  const first=t<.5
  const near=first?a:b, head=first?start:end
  function add(role:Joint,p:Part){
    if(p[2]<=0 || p[3]<=0)return
    joints.set(p,role)
    if(role==='body')costume.add(p)
    parts.push(p)
  }
  // During a screen-to-screen change, move the bezel and stand as a
  // unit. Only the content inside the glass is replaced line by line.
  const display=(s:Layers,offset:number)=>s.back.find(([x,,w,h,c])=>
    x-offset>=50 && c===GRAY && w>=26 && h>=24 && h<HEIGHT)
  const left=display(a,base(old)),right=display(b,origin)
  const monitor=left && right ? {
    x:at(left[0]+shift,right[0],t),y:at(left[1],right[1],t),
    w:at(left[2],right[2],t),h:at(left[3],right[3],t)
  } : undefined
  const line=half(HEIGHT*(1-t))
  function props(group:'back'|'front'){
    for(const side of [a,b]){
      const leaving=side===a
      const screen=leaving?left:right
      const offset=leaving?shift:0
      // Loose props slide behind the composer. The previous and next
      // objects exchange places while the arms are passing through rest.
      const drop=leaving ? Math.min(1,t*1.6) : next.pose==='candy' ? 0 : Math.min(1,(1-t)*1.6)
      for(const p of side[group]){
        const [px,py,w,h,ink]=p
        if(group==='back' && monitor && screen && px>=screen[0] && px+w<=screen[0]+screen[2]){
          const [sx,sy,sw,sh]=screen
          const mapX=(n:number)=>half(monitor.x+(n-sx)*monitor.w/sw)
          const mapY=(n:number)=>n<=sy+sh ? half(monitor.y+(n-sy)*monitor.h/sh)
            : at(monitor.y+monitor.h,HEIGHT,(n-sy-sh)/(HEIGHT-sy-sh))
          const top=Math.max(mapY(py),leaving?0:line)
          const low=Math.min(mapY(py+h),leaving?line:HEIGHT)
          if(low>top && mapX(px+w)>mapX(px))parts.push([mapX(px),top,mapX(px+w)-mapX(px),low-top,ink])
          continue
        }
        const thought=thoughtPieces.get(p)
        if(thought){
          const k=leaving?1-t:t
          const head=y+thought.head-side.body[0][1]
          const placed:Part=[x+12+(px-side.body[0][0]-12)*k,head+(py-thought.head)*k,w*k,h*k,ink]
          thoughtPieces.set(placed,{...thought,head})
          parts.push(placed)
          continue
        }
        const top=py+half(HEIGHT*drop)
        if(top<HEIGHT)parts.push([px+offset,top,w,Math.min(h,HEIGHT-top),ink])
      }
    }
  }
  props('back')
  // The feet retract behind a laptop. Keep the original spacing when
  // leaning or skidding, and the four toes planted on their own baseline.
  for(let i=0;i<Math.max(a.feet.length,b.feet.length);i++){
    const l=a.feet[i],r=b.feet[i],f=l??r
    const fx=at(l?l[0]+shift:start[0]+shift+r[0]-end[0],r?r[0]:end[0]+l[0]-start[0],t)
    const top=at(l?.[1]??start[1]+start[3]-1,r?.[1]??end[1]+end[3]-1,t)
    add('feet',[fx,top,f[2],Math.min(HEIGHT-top,at(l?.[3]??0,r?.[3]??0,t)),f[4]])
  }
  for(const side of ['left','right'] as const){
    const l=a[side][0], r=b[side][0]
    if(!l && !r)continue
    const limb=l&&r ? near[side] : l?a[side]:b[side]
    const [px,py]=limb[0]
    const tucked=side==='left'?0:19
    const dx=x+at(l?l[0]-start[0]:tucked,r?r[0]-end[0]:tucked,t)-px
    const dy=y+at(l?l[1]-start[1]:8,r?r[1]-end[1]:8,t)-py
    for(const [u,v,w,h,ink] of limb)add(side,[u+dx,v+dy,w,h,ink])
  }
  add('body',[x,y,24,bottom-y,CLAY])
  for(const [u,v,w,h,ink] of near.body.slice(1)){
    add('body',[x+u-head[0],y+v-head[1],w,h,ink])
  }
  for(const [i,[u,v,w,h,ink]] of near.eyes.entries()){
    const l=a.eyes[i],r=b.eyes[i]
    if(a.eyes.length===b.eyes.length && l[2]===r[2] && l[3]===r[3]){
      add('eyes',[x+at(l[0]-start[0],r[0]-end[0],t),y+at(l[1]-start[1],r[1]-end[1],t),w,h,ink])
    }else add('eyes',[x+u-head[0],y+v-head[1],w,h,ink])
  }
  props('front')
  // A pillow, treadmill or bouncing Escape key carries the same single
  // ribbon. Bring it back to the head before giving normal bobbing control.
  const carrying=!!(a.ring.length || b.ring.length) && (next.drawnHalo || next.haloFrame!==undefined)
  if(carrying){
    const ring=(layer:Layers)=>{
      const h=layer.body[0]
      if(!layer.ring.length)return [h[0]+12,h[1]-4,1,1]
      const left=Math.min(...layer.ring.map(p=>p[0])), right=Math.max(...layer.ring.map(p=>p[0]+p[2]))
      const top=Math.min(...layer.ring.map(p=>p[1])), bottom=Math.max(...layer.ring.map(p=>p[1]+p[3]))
      return [(left+right)/2,bottom,(right-left)/24,(bottom-top)/10]
    }
    const l=ring(a),r=ring(b)
    const cx=at(l[0]+shift,r[0],t),cy=at(l[1],r[1],t)
    const sx=l[2]+(r[2]-l[2])*t,sy=l[3]+(r[3]-l[3])*t
    for(const bit of ribbon)parts.push([cx+bit.x*sx,cy+bit.y*sy,bit.w*sx,sy,next.sleeping?asleep:violet])
  }
  return {...next,parts,reaction:true,drawnHalo:carrying,haloFrame:carrying?undefined:next.haloFrame}
}

// One per seat, bounded to the current frame and one departure pose.
// An interruption starts from what was actually visible, never a queued clip.
export class DeskMotion {
  private shown?:Picture
  private change?:{from:Picture;start:number;length:number}
  private last=-1
  frame(raw:Picture,step:number,instant=false):Picture {
    const compact=raw.resting==='idle'||raw.pose==='done'||raw.pose==='ponder'
    const span=compact ? 48 : WIDTH-8
    const next={...raw,span,resting:compact?'idle' as const:raw.resting}
    const old=this.shown
    if(instant || !old || step!==this.last+1){
      this.change=undefined
    }else if(old.pose!==next.pose){
      // The read animation begins exactly at the existing unread dot.
      const length=next.pose==='candy' && old.pose==='idle' ? 1 : old.span===span ? 10 : 16
      this.change={from:old,start:step-1,length}
    }
    this.last=step
    const change=this.change
    if(!change || step-change.start>=change.length){
      this.change=undefined
      return this.shown=next
    }
    const t=ease((step-change.start)/change.length)
    const frame=join(change.from,next,t)
    return this.shown={...frame,span:at(change.from.span!,span,t)}
  }
}
