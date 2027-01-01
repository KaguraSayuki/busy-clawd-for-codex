import {box,panel,line,disc,glint,burst,him,ease,hold,bump,arc,p,mix,PI,abs,round,sin,cos,loop,zed,
  ink,sky,blue,mint,teal,PALE,GRAY,PAPER,GOLD,cream,rust,pine,asleep,red} from './props'

function snore(t:number,x:number,y:number){
  for(let i=0;i<2;i++){
    const u=(t*.48+i*.5)%1
    zed(x+16*u,y-17*u,.6+.8*u)
  }
}
export function run(t:number){
  const active=hold(t,.08,.71,3.46,4.18)
  const stride=hold(t,.63,.97,2.75,3.1)
  const cycle=t*21
  const y=mix(18,43,active)
  const a=sin(cycle)*stride,b=cos(cycle)*stride
  if(active>.4)loop(24,y,1+.6*active,1-.16*active)
  him({feet:[1+2*b,1-2*b,1+2*b,1-2*b].map(v=>round((v+2)*stride)) as [number,number,number,number],
    slid:[round(3*a),round(-3*a),round(3*a),round(-3*a)],lean:round(2*stride),
    left:round(7-6*active+5*stride+4*b),right:round(7-6*active+5*stride-4*b),
    ex:t>2.99&&t<3.62?-2:2,ey:t>2.96?-1:0,squash:round(-2*stride+abs(a)),
    look:t>2.77&&t<3.03?'shut':'open'})
  if(active<=.4)loop(24,y,1+.6*active,1-.16*active)
  // A traveling dash on the ribbon gives the stationary run a direction.
  if(stride>0){
    const angle=t*7
    box(23+17*cos(angle),42+3*sin(2*angle),3,2,cream)
    for(let i=0;i<3;i++)box(1+4*sin(t*20+i),31+i*4,5*stride,1.5,PALE)
    box(36,25+6*(t*2%1),2,3,sky)
  }
  if(t>2.98&&t<3.54)for(let i=0;i<3;i++)box(43+i*5,18,3,3,PALE)
}
export function pillow(t:number){
  const lie=ease(t,.13,1.24)
  const y=mix(18,42,ease(t,.04,1.22))
  him({look:t<.33?'stir':'shut',left:round(6*(1-lie)),right:round(6*(1-lie)),
    flat:lie*.25,squash:round(lie+sin(t*4))})
  loop(mix(24,23,lie),y+1.5*lie,1+lie*.3,1-.28*lie,asleep)
  if(t>1.02)snore(t-1,43,29)
}
export function sand(t:number,progress:number){
  const x=61
  him({look:'shut',squash:round(3+sin(t*3)),right:1})
  snore(t,35,24)
  box(x-11,13,2,33,rust);box(x+9,13,2,33,rust)
  panel(x-13,11,26,4,GOLD)
  panel(x-13,44,26,4,GOLD)
  // Equal areas move between two triangular chambers as the clock runs.
  const level=12*Math.sqrt(1-progress)
  for(let j=0;j<14;j++){
    const r=1+Math.floor(j*7/14)
    const up=29-j,down=30+j
    for(const y of [up,down]){
      box(x-r-1,y,r*2+2,1,pine)
      box(x-r,y,r*2,1,ink)
      box(x-r-1,y,1,1,sky)
    }
    if(j<level)box(x-r,up,2*r,1,GOLD)
    if(j>=level&&j<12)box(x-r,down,2*r,1,GOLD)
  }
  box(x-8,15,16,1,sky);box(x-8,43,16,1,PALE)
  if(progress<1)for(let j=0;j<3;j++){
    const y=30+((j/3+t*1.6)%1)*12
    box(x-.5,y,1,1,cream)
  }
  glint(x+9,14,bump(t,.18,.87),PAPER)
}
export function alarm(t:number){
  const off=ease(t,.92,1.04)
  const shake=sin(t*52)*(1-off)
  const swat=hold(t,.68,.99,1.1,1.52),wake=ease(t,1.1,1.66)
  const x=53+round(2*shake),y=34+round(2*swat)
  for(const s of [-1,1]){
    line(x+s*5,y+7,x+s*8,46,GRAY,3)
    panel(x+s*8-5,y-14+round(s*shake*3),10,7,red,2)
  }
  disc(x,y,11,rust);disc(x,y,9,cream)
  line(x,y,x-3,y-3,ink,1.5);line(x,y,x+4,y-5,ink,1.5);box(x-1,y-1,2,2,red)
  box(x-2,y-15,4,4,GRAY);box(x-4,y-17+3*swat,8,3,GOLD)
  box(x-15+3*swat,y-4,6,5,GOLD)
  if(!off)for(let i=0;i<2;i++)line(x+14+3*i,21+shake,x+15+3*i,27+shake,GOLD)
  him({look:wake>.85?'open':wake>.2?'peek':'shut',ey:-1,ex:2,squash:round(3*(1-wake)+2*swat),
    lean:round(3*swat),right:round(6+2*swat+3*sin(t*14)*(1-off)),left:round(5*swat)})
  burst(57,19,p(t,1,1.47),sky)
  box(5,45,35,3,GRAY)
  for(let j=0;j<8;j++)box(6+4*j,45,3,1,PALE)
  const u=p(t,.83,1.57)
  if(t<1.98)zed(6+5*arc(u),18+21*u*u-4*bump(t,1.57,1.81),1)
  glint(9,42,bump(t,1.67,2.14),GOLD)
}
export function fan(t:number){
  const speed=hold(t,.14,.72,2.83,3.32)
  const x=59,y=26
  box(x-3,24,6,24,teal);panel(x-13,44,26,4,mint)
  disc(x,y,15,teal);disc(x,y,13,ink)
  for(let j=0;j<4;j++){
    const a=t*10+j*PI/2
    for(let k=3;k<=10;k++){
      const b=a+.045*k
      panel(x+cos(b)*k-2,y+sin(b)*k-2,k>6?5:4,k>6?5:4,mint)
    }
  }
  disc(x,y,3,PALE)
  for(let i=0;i<4;i++){
    const q=(i/4+t*1.73)%1
    box(43-18*q,y-8+i*4,8*speed*sin(PI*q),1.5,sky)
  }
  him({ex:1,ey:-1,lean:round(-2*speed),look:speed>.86?'happy':'open',
    right:round(2+2*sin(t*18)),left:round(2-2*sin(t*18))})
  box(5,44,35,4,PALE);box(5,47,35,1,GRAY)
  for(let i=0;i<8;i++)box(7+i*4,45,2,1,i===round(t*15)%8?blue:GRAY)
}
