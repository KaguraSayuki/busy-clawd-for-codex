import { box,panel,card,line,glint,burst,him,ease,bump,hold,arc,p,mix,PI,sin,round,sprite,screen,rows,
  ink,mint,teal,PALE,GRAY,PAPER,CLAY,INK,GOLD,cream,rust,pine,violet,red,blue,sky } from './props'

export function bell(t:number){
  const tap=hold(t,.07,.25,.31,.48)
  const u=p(t,.29,.88), catchIt=bump(t,.88,1.12)
  const x=50+3*u+2*sin(t*33)*bump(t,.86,1.35),y=43-13*arc(u)+2*catchIt
  him({right:round(t<.35?10-2*tap:6*arc(u)),lean:round(4*tap+3*catchIt),
    left:round(6*arc(u)),ex:t<1.24?2:0,ey:round(-arc(u)),
    squash:round(3*tap+2*catchIt),look:t>.25&&t<.38?'shut':'open'})
  panel(39,44,30,4,pine)
  box(41,44,26,1.5,PALE)
  box(x-2,y-15+4*tap,4,7,rust)
  box(x-7,y-16+4*tap,11,3,GOLD)
  panel(x-7,y-10,14,9,GOLD,2)
  box(x-10,y-7,20,6,GOLD)
  box(x-8,y-7,2,4,cream);box(x-6,y-9,5,2,cream)
  box(x-11,y-2,22,2,rust);box(x-12,y,24,2,GOLD)
  for(const side of [-1,1]){
    const f=bump(t,.31,.95)
    for(let j=0;j<2;j++) if(f>.12)line(x+side*(10+j*4),y-12,x+side*(10+j*4+3*f),y-12-4*f,GOLD)
  }
  glint(x+8,y-11,bump(t,1.09,1.65),cream)
}

export function tailor(t:number){
  const cut=hold(t,.48,.65,.72,.89), glue=hold(t,1.58,1.77,2.01,2.23)
  const fly=p(t,.65,1.45), feed=ease(t,.83,1.74)
  screen(51,5,28,31)
  rows(55,9,5,18,mint)
  box(53,24,24,5,pine)
  box(55,25,20,2,INK)
  // The red strip peels off. A mint replacement unspools from the same slot.
  box(50,26,23,5,PAPER)
  box(53,27,15,2,GRAY)
  if (fly<1) {
    const dx=14*fly,dy=23*fly-9*arc(fly)
    for(let j=0;j<8;j++) {
      const v=dy+fly*5*sin(j*.62+t*7)
      box(34+j*2+dx,26+v,2,5,red)
      if(j>0&&j<5) box(34+j*2+dx,28+v,2,1,PAPER)
    }
  }
  if(feed>0){
    box(50-14*feed,26,14*feed,5,mint)
    box(50-11*feed,28,9*feed,1,teal)
  }
  // A little paper trimmer carries the blade. Only its square handle moves.
  const down=Math.max(cut,glue)
  box(44,32,10,3,pine);box(49,19,3,14,GRAY)
  box(46,19+7*down,5,6,PALE);box(47,24+7*down,4,1,PAPER)
  box(39,23+7*down,9,4,GOLD)
  box(39,23+7*down,9,1,cream)
  him({ex:2,ey:-2,right:round(9-2*down),left:round(3*glue),lean:round(2*down),
    squash:round(2*cut+glue),look:cut>.9?'shut':glue>.9?'happy':'open'})
  for(let j=0;j<3*ease(t,1.78,2.3);j++)box(48,26+j*2,4,1,teal)
  burst(51,27,p(t,.63,1.05),red)
  glint(50,23,bump(t,1.86,2.55),mint)
}

export function note(t:number){
  const pull=ease(t,.04,.68), give=ease(t,.78,1.33), gone=p(t,1.43,1.86)
  const x=55-16*pull+2*give+20*gone,y=29-10*pull+6*give+28*gone-8*arc(gone)
  screen()
  rows(48,15,6,20,mint)
  him({ex:2,right:round(8*pull-6*give),left:round(4*give),ey:-1,lean:round(2*bump(t,.6,1.22)),look:t>.99&&t<1.35?'happy':'open'})
  box(x,y,15,14,GOLD)
  box(x,y,15,3,cream)
  box(x+3,y+5,9,1.5,rust);box(x+3,y+8,6,1.5,rust)
  box(x+11,y+11,4,3,cream)
  glint(x+16,y,bump(t,1.03,1.53),GOLD)
}

export function bind(t:number){
  const align=ease(t,0,.56), clip=hold(t,.61,.78,.86,1.02), give=ease(t,.98,1.54)
  const x=40+1*give,y=24+10*(1-align)+2*clip-3*give
  for(let i=3;i>=0;i--) {
    const scatter=(1-align)*[-5,6,-1,9][i]
    card(x+scatter,y+2*i,24,19,i?GRAY:teal)
  }
  box(x+19,y,3,6,violet)
  if(t>.79){
    box(x+1,y+1,5,2,pine);box(x+2,y+1,3,1,GRAY)
  }
  him({ex:round(2-2*give),ey:-1,right:round(10-2*clip-6*give),left:round(4*give),
    lean:round(2*clip),squash:round(3*clip),look:clip>.9?'shut':give>.8?'happy':'open'})
  if(t<1.12){
    const h=hold(t,.17,.43,.87,1.12)
    box(39,28,10*h,2,pine);box(47,23,2*h,7,GRAY)
    box(39,21+4*clip,10*h,4,teal);box(40,21+4*clip,8*h,1,mint)
  }
  burst(46,27,p(t,.77,1.18))
  glint(x+23,y+2,bump(t,1.28,1.88),mint)
}

const toast=[
  '..cccccccccc..','.cwwwwwwwwwwc.','cwwwwwwwwwwwwc','cwwwwwwwwwwwwc','cwwwwwwwwwgwwc',
  '.cwwwwwwwggwc.','.cwwwwwwggwwc.','.cwggwwggwwwc.','.cwwggggwwwwc.','.cwwwggwwwwwc.',
  '.cwwwwwwwwwwc.','.cwwwwwwwwwwc.','..cccccccccc..'
]
export function toaster(t:number,ready:boolean){
  const lever=ready?1-ease(t,.12,.26):ease(t,.29,.65),u=ready?p(t,.14,1.07):0
  const spring=ready?bump(t,.13,.43):bump(t,.48,.78)
  const eat=ready?hold(t,1.1,1.48,1.64,1.9):0
  const x=61+round(spring*sin(42*t))
  if(!ready){
    const y=14+20*ease(t,0,.63)
    card(51,y,19,13,teal)
    box(54,y+2,3,2,ink)
    box(59,y+2,6,2,teal)
  }
  box(x-11,44,4,4,pine);box(x+7,44,4,4,pine)
  panel(x-14,27,28,18,teal,2)
  panel(x-14,27,26,16,mint,2)
  box(x-11,27,21,2,ink)
  box(x-10,31,17,9,ink)
  line(x-8,33,x-6,35,mint,1.5);line(x-6,35,x-8,37,mint,1.5)
  if(t<1||round(t*6)%2===0)box(x-4,36,6,1.5,PAPER)
  box(x+9,32,2,6,ready?PAPER:GOLD)
  box(x-16,29,2,12,pine);box(x-20,29+8*lever,7,3,red)
  const tx=mix(61,43,u)-7*eat, ty=25+5*u-17*arc(u)+9*eat
  him({ex:2,ey:round(-2*arc(u)),lean:ready?0:2,right:round(7-6*lever),left:round(4*arc(u)),
    squash:round(2*spring+2*bump(t,1.04,1.3)),look:eat>.7?'happy':'open'})
  if(ready){
    sprite(tx,ty,toast,{c:rust,w:cream,g:teal},2*PI*u,1.13)
    burst(60,26,p(t,.14,.62))
    glint(42,20,bump(t,1.01,1.47),mint)
  }
}

export function repair(t:number,fixed:boolean){
  const pull=hold(t,.15,.72,1.71,1.97),plug=bump(t,1.87,2.12)
  const x=57-11*pull,y=33-4*pull
  screen(50,6,29,32)
  for(let i=0;i<4;i++){
    const signal=fixed ? t>i*.09 : (i<2 && Math.floor(t*4)%2===0)
    box(55+5*i,24-i*4,3,3+i*4,signal?(fixed?mint:GOLD):pine)
  }
  box(53,30,12,5,INK);box(55,31,8,2,teal)
  for(let i=0;i<22;i++){
    const q=i/21
    box(mix(69,x-6,q),mix(38,y,q)+9*arc(q),2.5,2.5,GRAY)
  }
  him({ex:2,ey:-2,lean:round(2*plug),right:round(4+4*pull),left:round(4*plug),
    look:fixed&&t>1?'happy':pull>.9?'peek':'open',mouth:t>.85&&t<1.42?[2,38]:undefined})
  box(x-7,y-3,8,6,blue);box(x,y-2,4,4,PAPER)
  for(let j=0;j<2;j++)box(x+2,y-2+j*3,3,1,GOLD)
  for(let j=0;j<3;j++){
    const v=p(t,.91+j*.12,1.32+j*.12)
    if(v>0&&v<1)box(32+12*v,37-11*v+j*1.5,4*sin(v*PI),1,sky)
  }
  if(fixed)burst(57,31,p(t,1.94,2.5),mint)
}
export function stack(t:number,n:number,fall:boolean){
  const topple=fall?ease(t,0,.49):0
  const rock=n===3 ? sin(t*4)*hold(t,.25,.57,2.59,3.21) : 0
  const rescue=bump(t,1.24,2.23)
  screen(46,10,30,30)
  rows(49,14,6,21,sky)
  const pages=[0,3,7,11][n]??3
  for(let j=0;j<pages;j++){
    const v=j/pages
    const x=48-8*v*rock-6*rescue*v+sin(7*j)*1.5-5*topple
    const y=45-3.4*j*(1-topple)
    box(x,y,26,3,j%2?GRAY:PALE)
    box(x,y,25,1.5,PAPER)
    box(x+17,y,4,1.5,[GOLD,red,mint][j%3])
  }
  him({right:round(6*rescue),ex:2,ey:round(-2*n/3),left:round(2+sin(t*18)*2),
    lean:round(rescue*2),look:fall?'shut':rock>.89?'peek':'open'})
  box(6,44,34,4,PALE);box(6,47,34,1,GRAY)
  for(let i=0;i<7;i++)box(8+i*4,45,2,1,pine)
  if(n===3)glint(44,14,bump(t,1.21,1.64),GOLD)
}

export function candy(t:number,halo:boolean){
  const take=ease(t,.06,.23),bite=ease(t,.26,.47),chew=bump(t,.47,.76)
  const home=halo?41:39
  const x=mix(home,25,bite),y=mix(21+9*take,38,bite)-3*bump(t,.23,.46)
  him({ex:round(2-2*bite),ey:round(-2+2*bite),right:round(7*take*(1-bite)),left:round(3*chew),
    look:chew>.3?'happy':'open',mouth:t>.38&&t<.5?[4,37]:undefined,squash:round(chew*2)})
  if(t<.5){
    panel(x-3,y-3,6,6,'#ff4d52')
    box(x-2,y-2,2,1,'#ffaaa1')
  }else{
    box(33,37,3+round(3*chew),5,CLAY)
    box(31,37+chew,3,2,'#ffa383')
    glint(40,30,chew,cream)
  }
}
