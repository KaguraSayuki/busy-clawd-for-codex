import type { GestureFrame } from './gestures'
import type { Reaction } from './types'
import { box, panel, line, sprite, glint, disc, letter, p, arc, bump, mix, sin, cos, PI, round, abs,
  GRAY, PALE, CLAY, PAPER, INK, GOLD, ink, mint, cream, sky, blue, teal, pine, red, violet, asleep, rust } from './gesture-art/props'

type Extra = Reaction['kind'] | 'fold' | 'terminal' | 'nap' | 'wave' | 'quiet'
export type MiniFrame=Omit<GestureFrame,'kind'> & {kind:Exclude<GestureFrame['kind'],'candy'>|Extra}

export function loop(x:number,y:number,color:string){
  sprite(x,y,['.###....###.','#..##..#...#','#....##....#','#...#..##..#','.###....###.'],{'#':color})
}
function check(x:number,y:number){
  line(x-3,y,x-1,y+2,mint,1.5)
  line(x-1,y+2,x+3,y-3,mint,1.5)
}
function paper(x:number,y:number,c=blue){
  box(x,y,10,11,PAPER)
  box(x+1,y+2,6,1.5,c)
  box(x+1,y+5,8,1,GRAY)
  box(x+1,y+8,5,1,GRAY)
}
function laptop(t:number){
  box(19,32,16,13,GRAY)
  box(20,33,14,11,ink)
  for(let i=0;i<3;i++){
    const n=(i+Math.floor(t*2))%3
    box(21,35+3*i,6+2*n,1.5,[mint,PALE,GOLD][n])
  }
  box(16,45,20,2,PALE)
  box(16,47,20,1,GRAY)
}
function blueprint(t:number,roll:boolean){
  const u=roll?p(t,.18,1.65):0
  const w=19-round(14*u), x=roll?17+round(6*u)-6*p(t,1.68,2.56):17
  const y=roll?30-4*bump(t,1.5,2.55):30
  box(x,y,w,16,sky)
  box(x+1,y+1,w-2,14,'#225783')
  for(let i=3;i<w-1;i+=4)box(x+i,y+1,.5,14,'#3679a6')
  for(let i=4;i<15;i+=4)box(x+1,y+i,w-2,.5,'#3679a6')
  if(!roll || !u){
    const d=roll?1:p(t,.1,5.4)
    const square=(a:number,b:number)=>{
      box(a,b,5,5,PAPER)
      box(a+1,b+1,3,3,blue)
    }
    if(d>.02)square(19,32)
    box(24,34,6*p(d,.14,.33),1,cream)
    box(29,34,1,5*p(d,.33,.48),cream)
    if(d>.48){
      line(27,37,29,39,cream,1)
      line(31,37,29,39,cream,1)
    }
    if(d>.55)square(27,39)
    if(d>.68)box(20,41,6*p(d,.68,.87),1,mint)
    if(!roll){
      const a=19+round(10*bump(d,.04,.85)), b=32+round(10*d)
      line(a,b,a+3,b-5,GOLD,2)
      box(a-1,b,2,1.5,PAPER)
    }
  }
  box(x+w-2,y-1,3,18,PALE)
  box(x+w-1,y,1,16,PAPER)
  if(u>.7)box(x-1,y+6,w+2,3,GOLD)
  if(roll)glint(x+8,y,bump(t,1.52,2.52))
}

// Designed directly for the 20-column work surface next to a small Clawd.
// Keep solid strokes at the native zoom even inside a second monitor.
export function prop(f:MiniFrame,accent:string){
  const t=f.time, beat=round(sin(t*7)), bob=round(2*sin(t*4))
  switch(f.kind){
    case 'terminal': case 'quiet': case 'wave':
      return laptop(f.kind==='quiet'?0:t)
    case 'book': {
      const turn=t*1.7%1
      box(17,34,19,12,teal)
      for(const x of [18,27]){
        box(x,32,8,12,PAPER)
        for(let i=0;i<3;i++)box(x+1,34+i*3,6-i,1,i===0?accent:GRAY)
      }
      const w=round(7*cos(turn*PI))
      box(26+Math.min(0,w),32-3*arc(turn),abs(w)+1,12,PALE)
      box(26,33,1,12,GRAY)
      return
    }
    case 'lens': {
      paper(24,35)
      const x=25+round(2*sin(t*3)),y=34+bob
      line(x-3,y+4,x-6,y+7,rust,2)
      disc(x,y,6,GOLD);disc(x,y,5,ink)
      box(x-3,y,6,1.5,mint);box(x-2,y-3,3,1,PAPER)
      return
    }
    case 'drawer': {
      box(22,29,13,19,GRAY)
      for(let i=0;i<3;i++){
        const dx=round(5*bump(t,i*.68,i*.68+1))
        box(23-dx,30+i*6,11+dx,5,pine)
        box(23-dx,30+i*6,11,5,dx?GOLD:PALE)
        box(27-dx,32+i*6,4,1,ink)
      }
      return
    }
    case 'photo':
      line(25,37,21,47,rust,2);line(28,37,32,47,rust,2)
      box(18,29+bob,18,14,PAPER);box(20,31+bob,14,10,sky)
      box(29,32+bob,3,3,GOLD)
      for(let i=0;i<12;i++){
        const h=6-Math.min(abs(4-i),abs(9-i)+2)
        box(21+i,41+bob-h,1,h,teal)
      }
      return glint(19,28+bob,bump(t,.62,1.64))
    case 'globe': {
      box(25,40,2,6,GRAY);box(20,46,13,2,PALE)
      disc(26,35,8,blue)
      for(let j=-5;j<=5;j++){
        const x=round(4*sin(3*t+j*.19))
        box(25+x,35+j,abs(j)<3?3:2,1,teal)
      }
      box(19,35,14,1,sky);box(22,30,3,1,PAPER)
      return
    }
    case 'cursor': {
      // Tug the cursor out of the glass. The pointer itself slides to the
      // hand, with no rod between the crab and the arrow.
      laptop(t)
      const x=26-round(6*bump(t,0,2.55))+beat
      sprite(x,34-bob,['#.......','##......','#w#.....','#ww#....','#www#...','#wwww#..','#wwwwww#','#ww####.','#w#w#...','##.#w#..','....##..'],{'#':INK,w:PAPER})
      return
    }
    case 'tailor':{
      const u=t%1
      box(18,32,16,13,teal);box(20,34,12,9,mint)
      for(let i=0;i<4;i++)box(19+i*4,38,2,1.5,ink)
      const x=19+13*u
      line(x,39,x+2,32-3*arc(u),PAPER,1.5)
      return glint(x,38,bump(u,.45,1),GOLD)
    }
    case 'bell':{
      const y=34+bob
      box(24,y-3,4,3,rust);panel(21,y,10,9,GOLD,2)
      box(19,y+8,14,2,GOLD);box(25+beat,y+10,3,2,rust)
      box(23,y+2,2,3,cream)
      for(const s of [-1,1])box(25+s*8,y+2+beat,2,1.5,PAPER)
      return
    }
    case 'note': case 'bind': {
      const u=p(t,.1,1.5)
      const x=f.kind==='bind'?22:19+3*u
      const y=35-4*arc(u)
      if(f.kind==='bind'){
        box(20,35,15,13,teal)
        box(21,33,13,13,PALE)
      }
      paper(x,y,f.kind==='bind'?mint:GOLD)
      if(f.kind==='bind')box(21,y,2,12,rust)
      else box(x+3,y-1,4,2,GOLD)
      return glint(x+10,y,bump(t,1.1,1.88))
    }
    case 'blueprint': case 'scroll':return blueprint(t,f.kind==='scroll')
    case 'mcp': {
      const failed=f.link==='failed', connected=f.link==='running'
      const n=Math.min(f.count??1,4), color=failed?red:connected?GOLD:mint
      box(27,29,9,18,GRAY);box(28,30,7,16,ink)
      for(let i=0;i<n;i++){
        box(29,31+4*i,3,2,color);box(33,31+4*i,1,2,PALE)
      }
      const x=connected?18+8*p(t,0,.85):26-6*p(t,0,.83)
      const y=32+(failed?5*bump(t,.1,1.46):0)
      line(16,42,19,44,sky);line(19,44,x,y+1,sky)
      box(x-2,y-2,5,5,color);box(x+3,y-1,2,3,PALE)
      if(connected)box(20,42-8*(t%1),2,2,PAPER)
      else if(!failed)check(21,25)
      return
    }
    case 'toaster':{
      const y=35-(f.phase==='ready'?9:4)*bump(t,.1,2.1)
      panel(22,y,10,9,GOLD);box(24,y+1,6,6,cream)
      panel(18,36,17,12,GRAY);box(19,37,15,9,ink)
      box(21,39,3,2,mint);box(25,43,6,1.5,PALE)
      return
    }
    case 'repair':
      box(17,39,5,4,teal);box(30,39,6,4,teal)
      box(21,38,4,6,PALE);box(27,38,4,6,PALE)
      if(f.phase==='fixed'){box(24,39,4,3,mint);check(27,29)}
      else {
        line(21+beat,36,28,28,GRAY,3)
        box(26,26,2,4,PALE);box(30,28,2,4,PALE)
        glint(26,40,.7+.3*beat)
      }
      return
    case 'stack':{
      const n=(f.count??1)*2
      for(let i=0;i<n;i++){
        const v=f.phase==='fall'?p(t,0,.48):0
        const y=45-3*i*(1-v)-2*bump(t,i*.26,i*.26+.43)
        box(18+i%2,y,15,3,GRAY);box(19+i%2,y,14,2,i%2?PAPER:cream)
      }
      return
    }
    case 'deal':case 'inbox':{
      const n=Math.min(f.count??2,4)
      for(let i=0;i<n;i++){
        const u=p(t,.32*i,.32*i+1.21)
        const x=f.kind==='deal'?mix(14,21,u):mix(22,16,u)
        letter(x,31+i*2-9*arc(u),[blue,mint,GOLD,accent][i])
      }
      return
    }
    case 'handin': {
      const u=p(t,.3,1.39)
      box(21,40,15,8,pine)
      paper(16+8*u,33-10*arc(u)+4*u,accent)
      box(20,42,16,6,teal);box(24,44,7,1.5,mint)
      if(t>1.28)check(28,29)
      return
    }
    case 'nest':
      laptop(t)
      return passenger(26,31-6*bump(t,.14,1.48),accent)
    case 'watch':{
      box(24,26,5,22,rust);disc(26,36,8,GOLD);disc(26,36,6,cream)
      line(26,36,23,34,pine)
      line(26,36,26+5*sin(t*5),36-5*cos(t*5),INK)
      box(25,35,2,2,red)
      return
    }
    case 'fire':{
      const u=p(t,.45,2.12)
      laptop(0)
      for(let i=0;i<4;i++){
        const h=(10+abs(sin(t*9+i))*7)*(1-u)
        box(21+i*3,41-h,3,h,red)
        box(22+i*3,41-h*.6,2,h*.6,GOLD)
      }
      box(16,38,5,9,red);box(17,36,3,2,GRAY)
      if(u>0 && u<1)for(let i=0;i<6;i++){
        const v=(t*2+i/6)%1
        box(19+13*v,36-7*arc(v)+4*v,2,2,i%2?sky:PAPER)
      }
      return
    }
    case 'run':
      loop(26,36+beat,violet)
      box(16,45,20,3,pine)
      for(let i=0;i<4;i++)box(17+5*i+beat,46,2,1,mint)
      return
    case 'fan':{
      box(25,34,3,12,GRAY);box(21,46,11,2,PALE)
      for(let i=0;i<3;i++){
        const a=2*PI*i/3+t*8
        disc(26+5*cos(a),34+5*sin(a),3,sky)
      }
      disc(26,34,2,teal);box(16,34+beat,4,1,PALE)
      return
    }
    case 'pillow': case 'nap':
      if(f.kind==='pillow')loop(23,44,asleep)
      sprite(24+bob,30-beat,['#####','...#.','..#..','.#...','#####'],{'#':PALE})
      return
    case 'sand': {
      const n=round(5*(f.progress??.5))
      box(20,29,14,2,PALE);box(20,46,14,2,PALE)
      for(const i of [-1,1]){
        line(27+i*5,31,27,38,sky,1)
        line(27,38,27+i*5,46,sky,1)
      }
      box(24,32,6,5-n,GOLD)
      box(23,46-n,8,n,GOLD);box(27,38+2*beat,1,2,GOLD)
      return
    }
    case 'alarm':
      disc(26+bob,38,8,red);disc(26+bob,38,6,cream)
      line(26+bob,38,26+bob,34,INK);line(26+bob,38,29+bob,39,INK)
      for(const i of [-1,1])box(24+i*6+bob,28+i*beat,5,3,GOLD)
      return
    case 'fold':case 'summary':{
      const u=f.kind==='fold'?t%2/2:p(t,0,2.3)
      const n=round(9*(1-u))
      for(let i=0;i<3;i++){
        box(19+i%2,43-i*(2+n*.52),15,3+n*.5,i%2?PALE:PAPER)
        box(21,44-i*(2+n*.52),8,1,GRAY)
      }
      box(17,46,19,2,teal)
      box(18,34-n,17,4,teal);box(22,30-n,9,4,PALE)
      if(f.kind==='summary' && u===1)check(26,25)
      return
    }
    case 'fixed':
      laptop(t);return check(27,27+bob)
    case 'oops':case 'shield':{
      laptop(0)
      const shield=f.kind==='shield', u=p(t,.08,1.18), bounce=p(t,1.18,2.35)
      const x=30-17*u+(shield?17:7)*bounce
      const y=34-15*arc(u)-(shield?12:5)*arc(bounce)+6*bounce
      if(shield){box(12,33,7,5,PALE);box(13,34,5,2,ink)}
      if(t<2.5)sprite(x,y,['xx.....xx','xxx...xxx','.xxx.xxx.','..xxxxx..','...xxx...','..xxxxx..','.xxx.xxx.','xxx...xxx','xx.....xx'],{x:red},(u*1.35+bounce*.76)*2*PI)
      return
    }
  }
}

export function passenger(x:number,y:number,c:string){
  box(x-3,y-5,6,4,CLAY);box(x-4,y-3,8,1,CLAY)
  for(const i of [-2,1]){box(x+i,y-4,1,1,INK);box(x+i,y-1,1,1,CLAY)}
  box(x-2,y-6,4,1,c);box(x-1,y-7,2,1,c)
}
