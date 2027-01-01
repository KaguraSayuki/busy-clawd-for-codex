import { put, half, ease, paint, CLAY, INK, PAPER, PALE, GRAY, GOLD } from '../../vendor/busy-clawd/hooks/pixels'
import { him as drawCrab } from '../../vendor/busy-clawd/hooks/idles'
import { ribbon, asleep, violet, costume } from '../halo'

export {ease,paint,CLAY,INK,PAPER,PALE,GRAY,GOLD,asleep,violet}
export function him(pose:Parameters<typeof drawCrab>[0]) {
  const start=paint.parts.length
  // Original five-by-four stubs throughout. Bring props to his hands.
  drawCrab(pose)
  // Legs and raised arms precede the body in him(). They never lift a hat.
  let head=false
  for(let i=start;i<paint.parts.length;i++){
    const part=paint.parts[i]
    if(part[2]===24 && part[4]===CLAY)head=true
    if(head)costume.add(part)
  }
}
export const ink='#14272b',pine='#395953',mint='#73dbb1',cream='#fff3c9',rust='#be6541',
  red='#f4645f',blue='#70b8f6',sky='#a7def4',plum='#795693',lilac='#d9bbff',teal='#237764'
export const {PI,sin,cos,round,abs}=Math
export const unit=(n:number)=>Math.min(1,Math.max(0,n))
export const p=(t:number,a:number,b:number)=>unit((t-a)/(b-a))
export const bump=(t:number,a:number,b:number)=>sin(PI*p(t,a,b))
export const hold=(t:number,a:number,b:number,c:number,d:number)=>ease(t,a,b)*(1-ease(t,c,d))
export const arc=(u:number)=>4*u*(1-u)
export const mix=(x:number,y:number,u:number)=>x+(y-x)*u

// Round both edges rather than the width, including on a moving half pixel.
export function box(x:number,y:number,w:number,h:number,c:string) {
  const l=half(x), top=half(y)
  put(l,top,half(x+w)-l,half(y+h)-top,c)
}
export function panel(x:number,y:number,w:number,h:number,c:string,r=1) {
  box(x+r,y,w-2*r,h,c)
  box(x,y+r,w,h-2*r,c)
}
export function line(x:number,y:number,u:number,v:number,c:string,w=1.5) {
  const n=Math.max(1,Math.ceil(Math.max(abs(u-x),abs(v-y))))
  for(let i=0;i<=n;i++)box(mix(x,u,i/n)-w/2,mix(y,v,i/n)-w/2,w,w,c)
}
export function disc(x:number,y:number,r:number,c:string) {
  for(let i=-r;i<r;i++){
    const a=Math.sqrt(r*r-(i+.5)**2)
    box(x-a,y+i,2*a,1,c)
  }
}
export function glint(x:number,y:number,v:number,c=GOLD) {
  if (v<.12)return
  box(x-3*v,y-.5,6*v,1,c)
  box(x-.5,y-3*v,1,6*v,c)
  if (v>.74) box(x-1,y-1,2,2,cream)
}
export function burst(x:number,y:number,u:number,c=GOLD) {
  if(u<=0||u>=1)return
  for(let i=0;i<7;i++){
    const a=i*2*PI/7+.6, l=4+10*(1-(1-u)**3)
    glint(x+l*cos(a),y+l*sin(a)+6*u*u,sin(PI*u)*(i%2?.6:1),i%2?cream:c)
  }
}
// Inverse-map a small, flat, labelled grid. Run-length spans keep rotating
// props solid at intermediate angles, without antialiasing or canvas paths.
export function sprite(x:number,y:number,rows:string[],colors:Record<string,string>,angle=0,k=1) {
  const a=cos(angle),b=sin(angle), w=rows[0].length,h=rows.length
  const rx=Math.ceil((abs(a)*w+abs(b)*h)*k/2),ry=Math.ceil((abs(b)*w+abs(a)*h)*k/2)
  for(let j=-ry;j<ry;j++){
    let run='',start=-rx
    for(let i=-rx;i<=rx;i++){
      const v=Math.floor((a*(j+.5)-b*(i+.5))/k+h/2)
      const u=Math.floor((b*(j+.5)+a*(i+.5))/k+w/2)
      const key=i===rx ? '' : rows[v]?.[u]??''
      if(key===run)continue
      if(colors[run])box(x+start,y+j,i-start,1,colors[run])
      run=key
      start=i
    }
  }
}
export function screen(x=44,y=10,w=34,h=28,face=ink){
  box(x+w/2-3,y+h,6,48-y-h,GRAY)
  box(x+w/2-10,45,20,3,PALE)
  box(x,y,w,h,GRAY)
  box(x+2,y+2,w-4,h-5,face)
  box(x+w-6,y+h-2,3,1,mint)
}
export function rows(x:number,y:number,n:number,w:number,accent=blue) {
  for(let i=0;i<n;i++){
    const end=w-(3*i%7)
    box(x,y+3*i,end,1.5,i%3===0?accent:GRAY)
  }
}
export function card(x:number,y:number,w=15,h=12,accent=teal){
  box(x,y,w,h,PALE)
  box(x,y,w-1,h-1,PAPER)
  rows(x+2,y+2,Math.max(1,Math.floor((h-3)/3)),w-4,accent)
}
export function letter(x:number,y:number,c:string){
  box(x,y,15,10,c)
  box(x+1,y+1,13,8,PAPER)
  line(x+1,y+1,x+7,y+5,c,1.5)
  line(x+7,y+5,x+14,y+1,c,1.5)
  box(x+6,y+4,3,3,c)
}
export function mini(x:number,y:number,hat=GOLD,blink=false,stride=0) {
  box(x-6,y-9,12,8,CLAY)
  box(x-8,y-5,16,2,CLAY)
  for(let i=0;i<4;i++) box(x+[-5,-3,2,4][i],y-1,1,3-(i%2?Math.max(0,stride):Math.max(0,-stride)),CLAY)
  for(const dx of [-4,3])box(x+dx,y-6,blink?2:1,blink?1:2,INK)
  box(x-5,y-10,10,1.5,hat);box(x-3,y-12.5,6,3,hat)
}
export function loop(x:number,y:number,w=1,h=1,c=violet) {
  for(const bit of ribbon)box(x+bit.x*w,y+(bit.y+5)*h,bit.w*w,h,c)
}
export function zed(x:number,y:number,k=1) {
  for(let i=0;i<5;i++)box(x+(4-i)*k,y+i*k,k,k,GRAY)
  box(x,y,5*k,k,PALE)
  box(x,y+4*k,5*k,k,PALE)
}
