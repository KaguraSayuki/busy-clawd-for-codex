import { paint, r, half, ease, CLAY, PAPER, PALE, GOLD, HAND, INK, eyes } from '../vendor/busy-clawd/hooks/pixels'
import {him} from '../vendor/busy-clawd/hooks/idles'
import {computerAt} from '../vendor/busy-clawd/hooks/scenes'
import {leftOn} from '../vendor/busy-clawd/hooks/cases'
import { ribbon, violet } from './halo'
export type Scene='oops'|'shield'|'fixed'
const PI=Math.PI, mix=(a:number,b:number,p:number)=>a+(b-a)*p
const red='#f65b53', crimson='#9e303c', blush='#ffadaa', lemon='#ffcc69', ivory='#fff0bc', moss='#527269', sage='#91a79c', haze='#b6c8bd', aqua='#60db9d', emerald='#238455', sea='#72cfee', graphite='#0e1012'
const spr=(t:number,a:number,b:number)=>t<=a||t>=b?0:Math.sin(PI*(t-a)/(b-a))
const arc=(u:number)=>4*u*(1-u)
const unit=(v:number)=>Math.max(0,Math.min(1,v))
const at=(t:number,a:number,b:number)=>unit((t-a)/(b-a))
const windowOf=(t:number,a:number,b:number,c:number,d:number)=>ease(t,a,b)*(1-ease(t,c,d))
const easeOut=(v:number)=>1-(1-v)**3
const xr=half
function box(x:number,y:number,w:number,h:number,c:string) {
  const a=xr(x), b=xr(y), z=xr(x+w), last=Math.min(48,xr(y+h))
  if(z>a&&last>b)paint.parts.push([a,b,z-a,last-b,c])
}
function twinkle(x:number,y:number,p:number,c:string) {
  if(p<.15)return
  const l=xr(3*p)
  box(x-l,y-.5,2*l,1,c);box(x-.5,y-l,1,2*l,c)
  if(p>.78)box(x-1,y-1,2,2,ivory)
}
function pixelLine(x:number,y:number,u:number,v:number,weight:number,ink:string){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))))
  for(let i=0;i<=n;i++)box(mix(x,u,i/n)-weight/2,mix(y,v,i/n)-weight/2,weight,weight,ink)
}
function tick(x:number,y:number,scale:number,progress=1,c=aqua){
  const k=scale,w=Math.max(1,2.5*k)
  const a=unit(progress*3),b=unit((progress-1/3)*1.5)
  pixelLine(x-6*k,y,x+(-6+4*a)*k,y+4*k*a,w,c)
  if(b>0)pixelLine(x-2*k,y+4*k,x+(-2+8*b)*k,y+(4-9*b)*k,w,c)
}
function starTrail(x:number,y:number,t:number,lot:number,speed=1) {
  for(let j=0;j<lot;j++){
    const u=(t-.025*(j%3)) / ((.34+.06*(j%4))*speed)
    if(u<=0||u>=1)continue
    const a=j*2*PI/lot-.4
    const l=3+(8+j%4*1.4)*easeOut(u)
    const X=x+l*Math.cos(a),Y=y+l*Math.sin(a)+6*u*u-1
    if((X<37 && Y>22) || Y>45)continue
    if(j%3===1)twinkle(X,Y,Math.sin(u*PI),j%2?lemon:ivory)
    else {
      const w=xr(2.25*(1-u))
      if(w>0)box(X-w/2,Y-w/2,w,w,j%2?red:lemon)
    }
  }
}
function line(x:number,y:number,words:number[],color:string,limit=30){
  for(let w of words){if(limit<=0)break;box(x,y,Math.min(w,limit),2,color);x+=w+1;limit-=w+1}
}
function terminal(x:number,y:number,w:number,h:number,t:number,scene:Scene){
  const success=scene==='fixed'
  const show=t>=(success?.64:flash) && t<3.58
  const reveal=success?windowOf(t,.61,.76,3.31,3.6):1-ease(t,3.31,3.6)
  const shine=spr(t,.66,.96)
  const step=Math.floor(t*8)
  r(x,y,w,h,graphite)
  const cursor=(v:number)=>{r(x+2,v,1,1,aqua);r(x+3,v+1,1,1,aqua);r(x+2,v+2,1,1,aqua)}
  const top=y+2
  cursor(top)
  line(x+6,top,[5,7,3,4],PAPER)
  line(x+2,top+4,[3,9,4,6],sage)
  line(x+2,top+8,[5,5,2,8],success ? '#b25353' : GOLD)
  line(x+2,top+12,[8,4,7,2],moss)
  cursor(top+16)
  line(x+6,top+16,[4,9,5],PAPER,Math.min(20,5+3*step))
  if(t<(success?.6:flash) && step%3!==2)r(x+6+Math.min(21,6+3*step),top+15,2,3,aqua)
  if(t>(success?.59:flash))line(x+2,top+20,success?[6,8,4]:[3,12,6],success?aqua:red,26*ease(t,.59,.83))
  if(!show)return
  // Keep the active, dimmed command visible at the margins.
  const edges=Math.round(reveal*11)
  if(edges)box(x,y+h/2-edges,w,edges*2,success?'#132820':'#311d23')
  if(reveal<.12)return
  const c=x+16, v=y+13
  for(const side of [-1,1]){
    const l=c+side*12
    box(l-1,v-5,2,10,success?'#22684d':'#7b313d')
    box(l-(side>0?2:0),v-6,2,1,success?emerald:crimson)
    box(l-(side>0?2:0),v+5,2,1,success?emerald:crimson)
  }
  if(success){
    tick(c,v,reveal*(.87+.26*shine),ease(t,.64,.87),aqua)
  } else if(t>1.17) {
    // It leaves an empty space, then the failing command and its last line.
    const unfold=unit((t-1.17)/.3)
    line(c-8,v-3,[3,5,4],haze,16*unfold)
    line(c-8,v+1,[5,7],red,16*unfold)
    if(unfold>=1 && t<3.2)box(c-8,v+5,3,1,blush)
  }
}
function prop(t:number,scene:Scene,mini:boolean){
  if(mini){
    leftOn({what:'command',t:t*10,drop:0,how:scene==='fixed'?'completed':'running',
      over:scene==='fixed'&&t>=.72?(t-.72)*10:undefined})
    if(scene!=='fixed' && t>=flash){
      r(64,24,19,15,'#311d23')
      if(t>=1.16){
        line(66,28,[5,8],haze,15)
        line(66,32,[7,5],red,15)
      }
    }
    return
  }
  const desk=computerAt(2).desk
  desk.behind((x,y,w,h)=>terminal(x,y,w,h,t,scene))
  desk.keys()
  if(t<(scene==='fixed'?.6:flash)){
    box(Math.floor(t*10)%2?7:36,42,5,2,lemon)
  }
  if(t>=(scene==='fixed'?.65:flash))box(77,32,2,1,scene==='fixed'?aqua:red)
}
function alarm(cx:number,head:number,t:number,persistent:boolean){
  const dt=t-1.37
  const p=windowOf(dt,0,.1,.88,1.02)
  if(p<.15 || (dt>.36 && dt<.48))return
  const x=cx,y=Math.max(-15.5,head-(persistent?18:3)-10*p-1.5*spr(dt,0,.24))
  box(x-1.5,y,3,6*p,lemon);box(x-1.5,y,1,3*p,ivory)
  box(x-1.5,y+8*p,3,2*p,lemon)
  if(dt<.32){
    const b=dt*10
    box(x-6-b,y+2-b/2,2,2,lemon);box(x+4+b,y+2-b/2,2,2,lemon)
  }
}
function sweat(x:number,y:number,t:number) {
  if(t<0||t>=.82)return
  const k=windowOf(t,0,.16,.61,.8)
  const top=y+t*t*8
  box(x+1,top,1,5*k,sea)
  box(x,top+2*k,3,4*k,sea)
  box(x+1,top+3*k,1,2*k,'#d6f6ff')
}
function dizzy(x:number,y:number){
  for(const dx of [-6,6]){
    for(let i=-2;i<=2;i++) {
      box(x+dx+i-1,y+i-1,2,2,INK)
      box(x+dx+i-1,y-i-1,2,2,INK)
    }
  }
}
function cap(x:number,y:number){
  // A spare Escape key. Its top is a simple 3 x 5 pixel label.
  box(x-13,y+2,26,10,'#55695f')
  box(x-12,y+1,24,9,PALE)
  box(x-11,y,22,8,PAPER)
  box(x-10,y+1,20,1,'#fffefa')
  const letters=['11101110111','10001000100','11101110100','10000010100','11101110111']
  for(const [j,row] of letters.entries()){
    for(const [i,bit] of [...row].entries())if(bit==='1')box(x-8+1.5*i,y+1.5+j,1.5,1,graphite)
  }
}
// A single painted cross passes between the glass, the air and the keyboard.
// Center, projected radius and spin are continuous across takeoff and contact.
const flash=1, release=1.12, contact=1.64, squashEnd=1.72, leave=1.82, floorAt=2.34
function hit(t:number){
  if(t<contact)return 0
  if(t<squashEnd)return 1-(1-at(t,contact,squashEnd))**2
  if(t<=leave)return 1
  if(t<1.98)return 1-easeOut(at(t,leave,1.98))
  return 0
}
function path(t:number,mini:boolean,shield:boolean){
  const sx=mini?73:64,sy=mini?31:19
  const xt=shield?29:25,yt=(mini?28:22)-(shield?11:0)
  const size=mini?3.3:6.5
  const x1=sx,y1=sy
  const R=mini?7.8:9
  if(t<flash)return
  if(t<release)return {x:sx,y:sy,r:size,scale:1,a:0}
  if(t<contact) {
    const u=at(t,release,contact)
    const x=mix(x1,xt,u)
    const y=mix(y1,yt-(R*.72+2.8),u)-arc(u)*(shield?(mini?16:11.5):(mini?21:18))
    const r=mix(size,R,easeOut(u))+1.3*arc(u)
    return {x,y,r,a:-PI*u,scale:1+.10*ease(u,.68,1)}
  }
  if(t<=leave){
    const flat=hit(t)
    const r=R+flat*.5
    const scale=1.1-.34*flat
    return {x:xt,y:yt+(shield?6:10)*flat-(r*.71+2.3)*scale,r,a:-PI,scale}
  }
  if(t>=floorAt){
    if(shield || t>=2.69)return
    const u=at(t,floorAt,2.69)
    return {x:3-u*3,y:(mini?45:39)-arc(u)*5+3*u*u,r:3.5*(1-ease(u,.4,1)),a:-PI*2-PI*.5*u,scale:1-.24*spr(u,0,.32)}
  }
  const u=at(t,leave,floorAt)
  const endY=shield?sy:(mini?45:39)
  const endX=shield?sx:3
  const kick=(R+.5)*.71+1.4
  return {x:mix(xt,endX,shield?u:1-Math.pow(1-u,1.38)),
    y:mix(yt+(shield?6:10)-.76*kick,endY,u)-arc(u)*(shield?14:24.5)-3.4*spr(u,0,.46),
    r:mix(R+.5,shield?2:3.5,ease(u,.02,.92)),
    a:-PI+(shield?1:-1)*PI*u,scale:mix(.76,1,ease(u,0,.21))}
}
// A single flat ink for each symbol. No diffuse halo, thickness or highlight.
function token(s:ReturnType<typeof path>) {
  if(!s||s.r<.42)return
  // Rotate the two flat strokes together in the screen plane. Quantize
  // the silhouette only after rotation, keeping its entire face one ink.
  const {x,y,r,a,scale}=s
  const ca=Math.cos(a+PI/4),sa=Math.sin(a+PI/4)
  const extent=Math.ceil(r*1.3+1)
  const width=Math.max(.60,r*.245)
  const step=r<5?.5:1
  const cx=half(x),cy=half(y)
  for(let row=-extent;row<extent;row+=step){
    const dy=(row+step/2)/scale
    let from:number|undefined
    for(let col=-extent;col<=extent;col+=step){
      const dx=col+step/2
      const u=Math.abs(dx*ca+dy*sa),v=Math.abs(-dx*sa+dy*ca)
      const filled=Math.min(u,v)<=width && Math.max(u,v)<=r
      if(filled && from===undefined)from=col
      else if(!filled && from!==undefined){
        box(cx+from,cy+row,col-from,step,red)
        from=undefined
      }
    }
  }
}
// Include hats without letting the terminal, sparks or key move the anchor.
function headTop(first:number,head:number) {
  let top=head
  for(let i=first;i<paint.parts.length;i++){
    const [x,y,w]=paint.parts[i]
    if(x<36 && x+w>12)top=Math.min(top,y)
  }
  return top
}

function flatRing(x:number,head:number,t:number,shield=false,crash=false){
  const press=crash?windowOf(t,1.48,1.63,1.84,2.05):0
  const spring=crash?spr(t,1.92,2.22):0
  const centre=half(x+(shield?-1:1)*2*spring)
  const h=half(10-8*press), bottom=half(head-4+3.5*press-2*spring)
  if(h<4) {
    box(centre-10,bottom-h,20,h,violet)
    return
  }
  for(const {x,y,w} of ribbon)box(centre+x,bottom+y*h/10,w,h/10,violet)
}

function streaks(t:number,mini:boolean,shield:boolean){
  const u=at(t,release,contact)
  if(u<=0||u>=1)return
  const P=path(t,mini,shield)!,Q=path(t-.058,mini,shield)!
  for(let i=0;i<3;i++){
    const j=i-1,xx=mix(4,1,u),yy=mix(-1,3,u)
    const k=spr(u,.02,1)
    const shift=j*4
    const x=Q.x+xx+shift,y=Q.y+yy-shift*.2
    if(k>.28)pixelLine(P.x+shift,P.y+2,x,y,i===1?2:1,i===1?red:lemon)
  }
  const emit=t-release
  if(emit>.02&&emit<.26){
    const X=mini?73:64,Y=mini?31:19
    const z=at(emit,.02,.26)
    for(let i=0;i<6;i++){
      const a=.13+i*.8
      const d=(mini?4:6)+3*z
      pixelLine(X+Math.cos(a)*d,Y+Math.sin(a)*d,
        X+Math.cos(a)*(d+4*(1-z)),Y+Math.sin(a)*(d+4*(1-z)),1, i%2?red:lemon)
    }
  }
}
// A quick ring of impact lines and two low-moving puffs at the feet.
function slamFX(t:number,mini:boolean,shield:boolean,front=false){
  const floor=mini?48:42
  const cx=shield?29:25,cy=floor-(shield?23:12)
  if(t<contact || t>2.28)return
  const delta=t-contact
  if(front){
    for(const side of [-1,1]){
      const u=at(delta,.04,.5)
      const l=24+side*(13+8*easeOut(u))
      if(u>0&&u<1){
        const a=(1-u)*2.8
        box(l-1.5*a,floor-a,3*a,a,PALE)
        box(l-a,floor-1.55*a,1.8*a,.9*a,PAPER)
        box(l+side*3,floor-2.6*a,1.4,1.4,PALE)
      }
    }
    return
  }
  const speed=easeOut(at(delta,.01,.34))
  if(delta<.26)for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const a=.04+i*.45
      const d=5+speed*8
      const length=(i===1?13:10)*(1-.62*speed)
      const x=cx+side*Math.cos(a)*d,y=cy-Math.sin(a)*d
      pixelLine(x,y,x+side*Math.cos(a)*length,y-Math.sin(a)*length,(i===1?3:2)*(1-ease(delta,.15,.26)),i===1?ivory:lemon)
    }
  }
  for(let i=0;i<10;i++){
    const u=at(delta,.04+i%2*.035,.42+.045*(i%5))
    if(!u||u>=1) continue
    const a=-.4+(i%5)*.38,side=i%2?-1:1
    const d=10+(7+i%3*2)*easeOut(u)
    const xx=cx+side*Math.cos(a)*d,yy=cy-Math.sin(a)*d-5*arc(u)+9*u*u
    if(xx<1||yy>floor-2)continue
    if(i%3===0)twinkle(xx,yy,Math.sin(PI*u),lemon)
    else box(xx-.8,yy-1,Math.max(.5,2-2*u),Math.max(.5,2.5-2*u),i%2?ivory:lemon)
  }
}

function reactToMiss(t:number,persistent:boolean,mini:boolean,shield:boolean){
  const ground=mini?48:42, H=ground-20
  const press=hit(t), spring=spr(t,leave+.015,2.1), settle=spr(t,2.1,2.26)
  const alarmed=t>1.87 && t<2.82
  const jolt=alarmed && t>2.07 ? Math.round(Math.sin((t-2.07)*PI*13)*unit((2.72-t)/.43)):0
  const shelter=shield?windowOf(t,1.06,1.36,2.51,2.86):0
  const push=shield?6:10
  const delta=Math.round(push*press-3*spring+1.5*settle)
  const cx=24+jolt,top=H+delta
  const claws=alarmed?windowOf(t,1.87,1.98,2.15,2.4)*6:0
  const keys=!mini && t<flash?Math.floor(t*10)%2:-1
  const pre=t>1.11 && t<1.63
  const looking=t>1.94 && t<2.67
  const peeking=shield? t>2.2&&t<3.22 :t>2.97&&t<3.4
  const eyesClosed=(t>.69&&t<.77) || (t>1.575 && t<1.87) ||
                    (shield?t>1.24&&t<=2.2:t>=2.82&&t<=2.97)
  const look=eyesClosed?'shut':peeking?'peek':alarmed?'none':'open'
  const lookX=pre? Math.round(mix(2,0,at(t,1.19,1.55))):shield&&looking?0:2
  const lookY=pre?-2:0
  slamFX(t,mini,shield)
  const first=paint.parts.length
  paint.drop=ground-48
  const squish=delta
  const both=shelter*9+claws*(1-shelter)+Math.max(0,squish-7)
  him({look:'none',lean:jolt,squash:squish,left:both+(keys===0?-2:0),right:both+(keys===1?-2:0)})
  paint.drop=0
  const crown=headTop(first,top)
  if(press){
    const extra=Math.round(3*press)
    box(cx-12-extra,top,24+2*extra,ground-top-4+Math.round(press*2),CLAY)
    box(cx-16-extra,top+Math.min(6,4*press+3),4+extra,3,CLAY)
    box(cx+12,top+Math.min(6,4*press+3),4+extra,3,CLAY)
  }
  if(!shield&&alarmed)dizzy(cx,top+6)
  else {
    const normal=look==='none'?'shut':look
    const eyeY=top+4-3*press+lookY
    eyes(cx-8+(press?0:lookX),eyeY,normal,14)
  }
  const y=mix(ground-12,top-13,shelter)
  if(shelter>.01){
    const grip=y+mix(1,9,shelter)
    for(const x of [cx-15,cx+12]){
      box(x,Math.min(grip,top+6),3,Math.abs(grip-(top+6))+1,CLAY)
      box(x-.5,grip,4,3,HAND)
    }
    cap(cx,y+9*(1-Math.min(1,shelter*3)))
    if(!mini && shelter<.28)computerAt(2).desk.keys()
  }
  if(persistent)flatRing(cx,shield?Math.min(y,crown):crown,t,shield,true)
  if(!shield)alarm(cx,crown,t-.66,persistent)
  sweat(cx-15,top-1,t-(shield?2.31:2.765))
  streaks(t,mini,shield)
  const tokenStart=paint.parts.length
  const trajectory=path(t,mini,shield)
  token(trajectory)
  // Measure the rotated silhouette so the X lands flush on the shell or key.
  if(trajectory && t>=1.5 && t<=2.06){
    const underside=Math.max(...paint.parts.slice(tokenStart).map(p=>p[1]+p[3]))
    const gap=(shield?y:crown)-underside
    const lift=t>=contact && t<=leave?gap:Math.min(gap,0)
    if(lift!==0)for(let j=tokenStart;j<paint.parts.length;j++){
      const [x,v,w,h,c]=paint.parts[j]
      paint.parts[j]=[x,v+half(lift),w,h,c]
    }
  }
  slamFX(t,mini,shield,true)
  if(!shield&&t>2.32&&t<2.57){
    const u=at(t,2.32,2.57)
    box(6+4*u,ground-3+u,3*(1-u),1,lemon)
    box(-.5-2*u,ground-3-4*u,1,2*(1-u),ivory)
  }
  if(shield&&t>2.31&&t<2.72)starTrail(mini?71:64,mini?31:19,t-2.31,6,.7)
}

function celebrate(t:number,persistent:boolean,mini:boolean){
  const fg=mini?0:6
  const keys=!mini&&t<.59?Math.floor(t*10)%2:-1
  const squash=Math.round(2*spr(t,1,1.25)+2*spr(t,1.69,1.94))
  const up=Math.round(6*spr(t,1.25,1.69)+2*spr(t,2.05,2.35))
  const clap=windowOf(t,1.13,1.3,2.36,2.69)*6
  const happy=t>1.2&&t<2.62
  const blink=(t>.72&&t<.82)||(t>2.65&&t<2.78)
  const top=28-fg+squash-up
  const first=paint.parts.length
  paint.drop=-fg-up
  him({look:happy?'happy':blink?'shut':'open',squash,ex:happy?0:2,
    left:keys===0?-2:clap,right:keys===1?-2:clap})
  paint.drop=0
  if(persistent)flatRing(24,headTop(first,top),t)
  if(t>.89&&t<1.3) {
    const p=at(t,.89,1.3)
    for(let i=2;i>=0;i--){
      const u=Math.max(0,p-i*.095)
      const X=mix(mini?73:64,37,u),Y=mix(mini?31:19,top+3,u)-11*arc(u)
      if(i)box(X-1,Y-1,2,2,i===2?emerald:aqua)
      else twinkle(X,Y,1.4,lemon)
    }
  }
  for(let k=0;k<14;k++){
    const u=at(t,1.24+k%4*.035,1.95+k%4*.125)
    if(u===0||u===1)continue
    const side=k%2===0?1:-1
    const xx=24+side*(11+(5+k%5*1.3)*easeOut(u))
    const yy=22+5*(k%3)-arc(u)*(13+k%4*3)+u*u*9+(mini?6:0)
    const color=[lemon,aqua,'#cda8ff',ivory][k%4]
    if(k%3===1)twinkle(xx,yy,Math.sin(u*PI)*.87,color)
    else box(xx-1,yy-1,Math.max(.5,2-u),Math.max(.5,3-2*u),color)
  }
  for(let j=0;j<4;j++){
    const k=t-1.46-j*.16
    if(k>0&&k<.55)twinkle([40,8,35,11][j],top-3-8*k,Math.sin(k*PI/.55),j%2?lemon:aqua)
  }
  if(t>1.65&&t<1.96){
    const u=at(t,1.65,1.96)
    for(const side of [-1,1])box(22+side*(11+5*u),40-fg+6-2*u,5*(1-u),2*(1-u),PALE)
  }
}

export function drawCommand(t:number,scene:Scene,persistent:boolean,mini:boolean) {
  prop(t,scene,mini)
  if(scene==='fixed')celebrate(t,persistent,mini)
  else reactToMiss(t,persistent,mini,scene==='shield')
}
