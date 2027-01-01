import {box,panel,card,letter,mini,line,disc,glint,burst,him,ease,hold,bump,arc,p,mix,PI,abs,round,sin,cos,sprite,screen,
  ink,mint,teal,PALE,GRAY,PAPER,CLAY,INK,GOLD,cream,rust,pine,violet,red,blue,sky} from './props'

const inks=[blue,GOLD,mint,violet,red]
const slip=['pppppppppppp','pcccccccpppp','pppppppppppp','pgggggggggpp','pppppppppppp','pgggggpppppp','pppppppppppp','pppppppppppp']

export function deal(t:number,n:number){
  const delay=1.47/n
  const passed=Math.min(n,Math.floor(t/delay))
  const swing=passed<n?bump(t-passed*delay,0,delay):0
  him({ex:-2,ey:-1,left:round(6*swing),right:4,lean:round(-2*swing),look:passed===n?'happy':'open'})
  // The card leaves at the edge of this virtual desk and re-enters the
  // recipient's own slot. No paper or hit rectangle traverses the status pill.
  for(let i=0;i<n;i++){
    const u=p(t,i*delay,i*delay+.62)
    if(u>=1) continue
    const x=mix(45+i,-10,u),y=31+i*2-17*arc(u)
    sprite(x,y,slip,{p:PAPER,g:GRAY,c:inks[i]},u*PI)
  }
  for(let j=0;j<n;j++){
    const x=47+6*j
    box(x,44,5,4,inks[j]);box(x+1,42,3,2,inks[j])
    if(t>j*delay+.6)glint(x+2,39,bump(t,j*delay+.6,j*delay+1.17),inks[j])
  }
}
export function catchCard(t:number,n:number,i:number){
  if(i>=n)return
  const start=i*1.47/n+.51
  if(t<start||t>start+.86)return
  const u=p(t,start,start+.47),v=p(t,start+.6,start+.86)
  sprite(mix(44,14,u),19-6*arc(u)+17*v,slip,{p:PAPER,g:GRAY,c:inks[i]},PI*u,.85)
  glint(10,13,bump(t,start+.37,start+.85),cream)
}

export function handin(t:number){
  const run=hold(t,0,.78,1.54,2.4)
  const step=sin(t*25)*(1-hold(t,.61,.85,1.48,1.66))
  const x=76-12*run,drop=p(t,.72,1.38)
  const c=mix(x-10,42,drop),y=30-11*arc(drop)+4*drop
  him({ex:2,ey:-1,right:round(5*arc(drop)),look:t>1.23?'happy':'open',squash:round(2*bump(t,1.4,1.66))})
  box(38,39,18,8,pine);box(39,39,16,5,GRAY)
  mini(x,46-abs(step),blue,drop>.8,step)
  card(c-5,y,12,11,teal)
  box(37,42,20,6,teal)
  box(39,42,16,1.5,mint)
  box(44,44,6,2,PALE)
  burst(47,34,p(t,1.27,1.82),mint)
}
export function nest(t:number){
  const hop=ease(t,.3,1.3),bounce=bump(t,1.25,1.55)
  him({ex:2,ey:round(-2*hop),right:round(5*hop),look:t>1.64?'happy':'open'})
  mini(49,45-2*bump(t,.68,1.44),blue,t>1.2&&t<1.51)
  // Peek out from behind the laptop before landing astride its bezel.
  const x=70-7*hop,y=38-10*hop-9*arc(hop)+bounce
  box(x-3,y-5,6,4,CLAY);box(x-4,y-3,8,1,CLAY)
  box(x-2,y-5,1,2,INK);box(x+1,y-5,1,2,INK)
  box(x-2,y-6,4,1,GOLD);box(x-1,y-7,2,1,GOLD)
  box(56,28,20,17,PALE);box(58,30,16,13,ink)
  for(let i=0;i<3;i++)box(60,33+i*3,5+(round(6*t)+i)%7,1.5,i===1?mint:GRAY)
  box(48,45,30,3,GRAY)
  if(hop>.85){
    box(x-2,y-1,1,2,CLAY);box(x+1,y-1+round(sin(10*t)),1,2,CLAY)
  }
  glint(71,20,bump(t,1.2,1.94),cream)
}
export function inbox(t:number,n:number){
  const caught=hold(t,1.05,1.38,1.83,2.18)
  const flutter=sin(t*21)*hold(t,.05,.28,1.3,1.65)
  screen(49,9,30,32)
  for(let i=0;i<3;i++)box(53,13+6*i,18-i*3,3,i===0?mint:GRAY)
  him({ex:2,ey:-1,left:round(5+4*flutter),right:round(6-4*flutter),squash:round(3*caught),
    look:caught>.1?'shut':'open'})
  for(let i=0;i<n;i++){
    const last=i===n-1
    const start=.85*i/(n-1)
    const u=p(t,start,start+.56),v=last?ease(t,1.84,2.36):0
    const x=mix(56,last?17:36+4*i,u)-7*v
    const y=mix(19,last?31:36-4*i,u)-11*arc(u)+20*v
    if(t>=start)letter(x,y,inks[i])
  }
  burst(26,29,p(t,1.34,1.79),GOLD)
}
export function watch(t:number){
  const glance=hold(t,.28,.79,1.77,2.17)
  const x=49-4*glance,y=35-8*glance
  him({ex:round(-2+4*glance),ey:round(1-glance),right:round(7*glance),left:round(3*abs(sin(t*5))),
    look:t>.93&&t<1.12?'peek':'open'})
  box(x-4,y-12,8,24,rust)
  disc(x,y,9,GOLD);disc(x,y,7,cream)
  for(let i=0;i<4;i++)box(x-1+5*cos(i*PI/2),y-1+5*sin(i*PI/2),2,2,rust)
  line(x,y,x+3,y-3,pine,1.5)
  const a=round(t*4)*PI/6
  line(x,y,x+5*sin(a),y-5*cos(a),ink,1.5)
  box(x-1,y-1,2,2,red)
  for(let i=0;i<3;i++)box(60+i*5,13,3,3,t>.36*i+.5?PALE:pine)
}
export function fire(t:number){
  const jet=hold(t,.55,.87,1.6,1.83),shake=sin(t*46)*bump(t,1.78,2.38)
  const x=65+round(2*shake)
  mini(x,43,red,jet>.2)
  box(55,44,23,4,GRAY);box(67,32,12,12,pine);box(68,33,10,10,ink)
  line(70,35,75,40,red,1.5);line(75,35,70,40,red,1.5)
  if(t<1.03)for(let i=0;i<4;i++){
    const u=(t+.25*i)%1
    panel(69+3*sin(6*u),28-18*u,4+4*u,5+3*u,GRAY)
  }
  him({ex:2,ey:-1,lean:round(-2*jet),left:round(6*jet),right:3,look:jet>.8?'shut':'open'})
  panel(38,28,11,19,rust,2);panel(38,28,9,18,red,2)
  box(39,34,8,6,PAPER);box(42,35,2,4,red);box(41,36,4,2,red)
  box(41,24,4,5,GRAY);box(39,23,9,2,GOLD)
  line(45,26,52,28,pine,3);box(50,26,4,5,PALE)
  if(jet>0)for(let j=0;j<13;j++){
    const q=(t*2.4+j/13)%1
    const yy=29+q*(sin(j*5)*6+5)
    panel(53+17*q*jet,yy,3+q*3,2+q*3,j%3?PAPER:sky)
  }
  const foam=hold(t,.84,1.28,1.87,2.36)
  if(foam>0)for(let j=0;j<11;j++){
    const v=1-foam
    panel(x-9+(j%4)*4+sin(j*7)*v*12,26+Math.floor(j/4)*5+v*v*19,6,6,j%3?PAPER:sky)
  }
  if(foam>.78)for(const i of [-4,3])box(x+i,36,2,1,INK)
}
