import { paint, r, put, half, within, ease, PALE, GREEN } from '../vendor/busy-clawd/hooks/pixels'
import {him} from '../vendor/busy-clawd/hooks/idles'

const face='#b8d8c6', mint='#80d5b4', light='#e2f1dd', edge='#72968a', base='#55776e', dark='#294641', well='#172d2f'
const page='#fff8e6', shade='#dfdaca', fold='#adafa5', ruled='#899a91', teal='#478274'
const purple='#ad87e9', lilac='#dfc5ff', iris='#78549c', sun='#ffc75d', glow='#ffedaa', ember='#cf7842', red='#e67356'
const q=half
function box(x:number,y:number,w:number,h:number,ink:string) {
  put(q(x),q(y),q(x+w)-q(x),q(y+h)-q(y),ink)
}
function bump(t:number,a:number,b:number){return t<=a || t>=b ? 0 : Math.sin(Math.PI*(t-a)/(b-a))}
function sparkle(x:number,y:number,v:number,ink:string) {
  if (v<.15) return
  const n=q(3*v)
  box(x-n,y-.5,n*2,1,ink); box(x-.5,y-n,1,n*2,ink)
  if(v>.65)box(x-1,y-1,2,2,glow)
}
function bolt(x:number,y:number){
  r(x,y,2,2,base); r(x,y,1,1,light)
}
// The same long message stays on the sheet as each pair of panels folds.
function paper(flat:number, rise:number, bound=0) {
  const h=31-25*flat
  const left=47, right=72, y0=36-h
  const accent=iris
  const inks=[accent,ruled,red,ruled,teal,ruled]
  const lineEnds=[13,16,11,14,15,9]
  const pleat=q(flat*3*(1-bound))
  const row=h/6
  const through=rise*31
  within(41,0,77,36,()=>{
    for (let i=0;i<6;i++) {
      const y=y0+i*row+through
      const odd=i%2!==0
      const shift=odd ? pleat : -pleat
      const l=left+shift, w=right-left
      const ink=odd ? '#fbf4e3' : page
      if (i>0 && pleat>0)box(left,y-.5,w,1,shade)
      box(l,y,w,row,ink)
      box(l+w-1,y,1,row,shade)
      if (flat>.05) {
        box(l+1,y+row-Math.min(1,row/2),w-1,Math.min(1,row/2),flat>.53 ? fold : shade)
        if (odd) {
          box(l-2*pleat,y,2*pleat,row*.5,fold)
          box(l+1,y,w-2,row*.28,shade)
        } else if (i>0)box(l+w,y,2*pleat,row*.5,fold)
      }
      if(row>=1.95) {
        const high=q(Math.min(2,row*.38))
        const yy=q(y+row*.36)
        const n=lineEnds[i]!
        box(l+3,yy,n,high,inks[i]!)
        if (i===0 || i===2 || i===5)box(l+n+4.5,yy, i===5 ? 6 : 4,high,shade)
      }
    }
  })
}
function machine(head:number,press:number,t:number,lights:number){
  // A stationary toothed pillar and a traveling press shoe.
  r(74,3,5,34,base); r(74,3,2,34,face); r(76,3,1,33,edge)
  r(73,2,7,4,edge); r(74,1,5,2,face)
  for(let i=0;i<7;i++) r(76,7+i*4,2,2,dark)
  const y=q(head)
  box(43,y-4,36,4,edge)
  box(43,y-4,33,2,face)
  box(44,y-4,28,1,light)
  box(45,y-1,28,1,base)
  box(73,y-4,7,6,base)
  box(73,y-4,5,5,face)
  box(75,y-2,2,2,dark)
  box(46,y-2,26,2,press>.8 ? sun : '#ebaa54')
  // The base has a black slit that swallows one little summary at a time.
  r(42,37,38,9,base)
  r(44,36,34,12,base)
  r(43,36,36,10,edge)
  r(43,36,34,8,face)
  r(42,36,36,2,light)
  r(45,36,29,2,well)
  r(42,44,37,2,base)
  r(45,46,5,2,dark);r(72,46,5,2,dark)
  r(52,39,14,4,dark)
  for(let i=0;i<3;i++)r(54+4*i,40,2,2,lights===2?mint:lights===1?sun:Math.floor(t*4.8)%3===i ? lilac:base)
  r(70,40,4,2,base)
  bolt(75,40)
}
function lever(x:number,y:number) {
  // A stepped connecting rod from the small red handle to the pivot.
  for (let i=0;i<=8;i++) {
    const u=i/8
    const px=x+(46-x)*u, py=y+(41-y)*u
    box(px-1,py-1,2,3,dark)
    box(px-1,py-1,2,1.5,PALE)
  }
  r(44,39,5,5,base)
  r(45,40,3,3,dark)
  r(45,40,2,2,light)
  box(x-3,y-2,6,4,ember)
  box(x-2,y-3,4,6,ember)
  box(x-2,y-2,4,4,sun)
  box(x-1,y-2,2,1,glow)
}
function booklet(t:number,finish:boolean) {
  const open=ease(t,1.51,2.23)
  const tuck=ease(t,3.56,4.06)
  const w=q(24-7*open), h=q(6+12*open)
  const x=q(59.5-w/2), y=q(36-h-open*3-2*bump(t,1.77,2.37)-bump(t,2.63,3.48)+tuck*23)
  const seal=ease(t,1.25,1.51)
  within(x,0,x+q(w*seal),36,()=>{
    box(x,y,w,h,iris)
    box(x,y,w-1,h-1,purple)
    box(x+2,y+1,w-3,h-3,shade)
    box(x+2,y+1,w-4,h-4,page)
    box(x+1,y+1,1,h-2,lilac)
    if(open>.4) {
      box(x+w-6,y,3,5,red)
      box(x+w-5,y+4,1,1,page)
    }
    if (open>.64) {
      const checked=finish ? ease(t,2.31,2.57) : 0
      const mid=q(y+7.5)
      if (checked<1) {
        box(x+4,mid-2,5*ease(t,1.93,2.06),1.5,iris)
        box(x+4,mid+1,8*ease(t,2.01,2.13),1.5,ruled)
        box(x+4,mid+4,6*ease(t,2.08,2.22),1.5,ruled)
      }
      if (checked>0) {
        box(x+3,mid-3,w-6,10,page)
        for(let i=0;i<7*checked;i++){
          box(x+4+1.25*i,mid+1+(i<2?i:4-i)*1.25,2,2,GREEN)
        }
      }
    }
  })
  if (t>2.05) {
    const a=finish ? 2.31 : 2.06
    sparkle(46,17,bump(t,a,a+.44),sun); sparkle(71,11,bump(t,a+.11,a+.64),finish ? mint : lilac)
    sparkle(71,27,bump(t,a+.32,a+.7),glow)
  }
}
export function drawPress(time:number,finish:boolean){
  const t=time%5
  const drive=ease(t,.55,1.14)
  const lift=ease(t,1.47,2.14)
  const flat=drive*(1-lift)
  const ready=bump(t,.07,.68)
  const shove=ease(t,.48,1.01)*(1-ease(t,1.37,1.94))
  const glance=ease(t,2.07,2.59)*(1-ease(t,3.23,3.81))
  const brace=2*bump(t,.86,1.42)
  const handleY=q(30+11*shove-1.5*ready)
  const handleX=q(42-1.3*bump(t,.49,.97)-1*bump(t,1.4,1.95))
  const done=finish && t>=2.55 && t<3.6
  if(t<1.51)paper(drive,0,ease(t,1.18,1.49))
  if(t>=4.06)paper(0,1-ease(t,4.06,4.84))
  machine(5+25*flat,flat,time,done?2:flat>.75?1:0)
  if(t>=1.25 && t<4.06)booklet(t,finish)
  if(t>=1.0 && t<=1.55) {
    const p=ease(t,1.01,1.55)
    sparkle(45-4*p,32-4*p,Math.sin(Math.PI*p),sun)
    sparkle(79+3*p,30-5*p,Math.sin(Math.PI*p)*.85,glow)
  }
  lever(handleX,handleY)
  const give=Math.round(2*shove+brace-ready)
  const jump=done ? Math.round(3*bump(t,2.56,3.03)) : 0
  paint.drop=-jump
  paint.isBlinking=t>3.74 && t<3.88
  him({look:done?'happy':t>.84&&t<1.48?'shut':'open',
    ex:done ? 0 : 2,ey:Math.round(-1+3*shove+glance),
    lean:Math.round(shove-ready*.7),
    squash:give, left:Math.round(4*shove+ready+3*glance+(done?3:0)),
    right:Math.round(36+give-handleY+2-jump)})
  paint.drop=0
}
