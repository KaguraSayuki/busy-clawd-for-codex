import type { McpSignal } from '../types'
import { box,him,sprite,glint,line,screen,arc,p,ease,bump,hold,sin,cos,PI,round,
  ink,teal,cream,pine,mint,blue,sky,red,PAPER,GOLD,GRAY,PALE } from './props'

const plug=[
  '...bbbbb......',
  '..bwwwwbbpppp.',
  'ggbsssssbgppyy',
  'ggbsssssbgpppp',
  'ggbsssssbgggyy',
  '..bbbbbbbgggg.',
  '...ggg........'
]
const inks={b:blue,w:PAPER,s:sky,g:pine,p:PALE,y:GOLD}
const label=[
  'x...x.xxxx.xxx.',
  'xx.xx.x....x..x',
  'x.x.x.x....xxx.',
  'x...x.x....x...',
  'x...x.xxxx.x...'
]
const pulse='#49dfec', signal='#6ff394', fault='#ff575e'

// Keep the jack fixed to its socket until a result is known. All phases
// share the same contact pose, including calls first seen at completion.
export function cable(t:number,state:McpSignal['state'],count:number) {
  const active=state==='running', failed=state==='failed', won=state==='completed'
  const ports=Math.min(4,Math.max(1,count))
  const slide=active ? ease(t,.31,.68) : 1
  const click=active ? bump(t,.58,.85) : 0
  const fire=failed ? p(t,.32,.57) : 0
  const bounce=failed ? p(t,.57,.97) : 0
  const tap=failed ? bump(t,.97,1.18) : 0
  const recoil=failed ? hold(t,.46,.62,.7,1.12) : 0
  const land=failed ? bump(t,1.06,1.28) : 0
  const receive=won ? ease(t,.32,.94) : 0
  const hop=won ? bump(t,.96,1.36) : 0
  const smile=won ? hold(t,.88,1,1.55,1.76) : 0
  const lit=!active && t>=.32
  const lamp=lit ? failed ? fault:signal : pulse

  // A little terminal above a four-port breakout box. The individual
  // lights have different beats so the hub stays legible at 1.5x.
  screen(51,6,28,26)
  box(50,32,30,14,pine)
  box(51,32,28,12,GRAY)
  box(52,34,25,9,ink)
  box(50,32,5,7,ink)
  box(51,33,3,5,pine)
  box(54,9,22,2,pine)
  for(let j=0;j<3;j++)box(55+j*3,9,1.5,1.5,[red,GOLD,mint][j])
  if (!lit) {
    for(let row=0;row<5;row++)
      for(let col=0;col<15;col++)if(label[row][col]==='x')box(54+col*1.5,14+row*1.5,1.5,1.5,sky)
    for(let j=0;j<5;j++)box(56+4*j,24,3,2,slide===1 && (t*2-j*.13)%1<.36 ? pulse : pine)
  } else if(won) {
    const a=ease(t,.32,.49),b=ease(t,.46,.72)
    line(57,19,57+5*a,19+5*a,signal,3)
    if(b>0)line(62,24,62+10*b,24-10*b,signal,3)
    glint(72,14,bump(t,.67,1.1),cream)
  } else {
    // A snapped connection, separate from the command-error cross.
    for(const x of [56,69]){
      const dx=(x<65?-1:1)*round(2*bump(t,.32,.63))
      box(x+dx,17,5,6,fault)
      box(x+(x<65?-2:5)+dx,19,2,2,red)
    }
    box(64,13,2,7,cream);box(64,22,2,2,GOLD)
  }
  for(let j=0;j<4;j++){
    const x=56+5*j
    const on=j<ports && slide===1
    const bright=lit || sin(t*10-j*2)>.03
    box(x,36,4,2,!on ? pine : bright ? lamp : teal)
    box(x,40,4,1.5,on ? PALE : pine)
  }

  const push=active ? hold(t,.22,.6,.71,.92) : 0
  const skid=round(-3*recoil)
  const lift=round(3*recoil)
  const glance=failed ? ease(t,1.26,1.47)-ease(t,1.76,1.93) : 0
  const crab=()=>him({ex:round(2-3*glance),ey:round(-2*fire*(1-bounce)+2*land-hop+1.5*glance),
    look:recoil>.34 ? 'shut':smile>.4 ? 'happy':failed && t>1.28?'peek':'open',
    dx:skid,lean:round(3*push-3*recoil+land+hop),
    right:round(3+2*push+7*recoil+5*hop-3*bounce),
    left:round(2*push+6*recoil+6*hop),
    squash:round(click+3*recoil+2*land-2*hop),
    feet:[lift,0,0,lift]})

  // The cable ends at a small receiver on the desk. Draw its slack through
  // the rotating strain relief, so the wire and plug stay connected in flight.
  const x=41.5+5.5*slide-11*fire+7*bounce+1.5*tap
  const y=37-2*slide-4*bump(active?t:1,.15,.59)-5*arc(fire)-5*fire+14*bounce-8*arc(bounce)-3*tap
  const angle=-.18*(1-slide)-.62*fire+.77*bounce-.33*tap
  const tailX=x-2.5*cos(angle)-2*sin(angle),tailY=y-2.5*sin(angle)+2*cos(angle)
  const point=(q:number)=>{
    const bend=1-q
    return [bend*bend*37+2*bend*q*(tailX+1.5)+q*q*tailX, bend*bend*46+2*bend*q*46+q*q*tailY]
  }
  for(let i=0;i<=24;i++){
    const [cx,cy]=point(i/24)
    box(cx-1,cy-1,2.5,2.5,i<24 ? teal : pine)
  }
  box(34,43,5,5,pine);box(34,44,4,3,receive===1 ? signal:PALE)
  if((active && slide===1) || (won && receive>0 && receive<1)){
    const q=active ? .5-.5*cos((t-.68)*PI*2.4) : 1-receive
    const [cx,cy]=point(q)
    box(cx-2,cy-2,4,4,lamp)
    box(cx-1,cy-1,2,2,PAPER)
  }
  crab()
  sprite(x,y,plug,inks,angle)
  if(active)glint(51,31,click,cream)
  if(won)glint(35,44,bump(t,.83,1.31),mint)
  if(failed){
    const flash=bump(t,.32,.6)
    for(let i=-1;i<=1;i++){
      const ox=46-3*flash
      if(flash>.02)line(ox,35+4*i,ox-4*flash,35+i*(4+4*flash),i?fault:GOLD,1.5)
    }
    glint(37,27,bump(t,.48,.77),GOLD)
    glint(48,45,tap*.72,cream)
  }
}
