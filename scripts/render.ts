// Render the same rectangular sprites the WebKit and terminal hosts receive.
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { frame } from '../src/art/scenes'
import { drawnBy, paint, promptMark, r, type Part } from '../src/art/pixels'
import { him, IDLES } from '../src/art/idles'
import { CREWS } from '../src/art/crews'
import { dress } from '../src/art/wardrobe'
import { Engine, idle, labels } from '../src/engine'
import type { Doing } from '../src/types'

function blit(image:Buffer,width:number,parts:readonly Part[],scale:number,dx:number,dy:number){
  for(const [x,y,w,h,color] of parts){
    const left=Math.max(0,Math.round(dx+x*scale)),right=Math.min(width,Math.round(dx+(x+w)*scale))
    const top=Math.max(0,Math.round(dy+y*scale)),bottom=Math.min(image.length/(width*4),Math.round(dy+(y+h)*scale))
    const ink=parseInt(color.slice(1),16)*256+255
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++)image.writeUInt32BE(ink,(j*width+i)*4)
  }
}
function gif(name:string,frames:Buffer[],width:number,height:number,delay:number){
  return sharp(Buffer.concat(frames),{raw:{width,height:height*frames.length,channels:4,pageHeight:height}})
    .gif({delay,loop:0,effort:3,dither:0}).toFile('docs/'+name+'.gif')
}

// Codex local pet atlas. All positions are relative to a common center and floor.
function pose(row:number,i:number){
  const t=i*Math.PI/4, side=row===1?1:-1
  dress()
  paint.isBlinking=false
  return drawnBy(()=>{
    if(row===0)him({look:i===4?'shut':'open',ex:[0,0,2,2,0,0][i],squash:[0,-1,-1,0,1,0][i],right:i===2?1:0})
    if(row===1||row===2){
      const swing=Math.round(3*Math.sin(t)), lift=Math.round(3*Math.cos(t))
      paint.drop=-Math.abs(lift)
      him({lean:side*2,ex:side*3,left:2+swing,right:2-swing,
        feet:[Math.max(0,lift),0,0,Math.max(0,-lift)],slid:[swing,0,0,-swing]})
    }
    if(row===3){
      const lift=[2,8,5,9][i]
      const lean=i%2?-1:0
      r(35+lean,38-lift,2,lift+1,'#5a76ff')
      him({look:i?'happy':'open',right:lift,lean})
    }
    if(row===4){
      paint.drop=[0,-5,-10,-5,0][i]
      him({look:i===2?'happy':'open',left:i===2?6:2,right:i===2?6:2,squash:[2,0,-1,0,2][i]})
    }
    if(row===5)him({look:i<2?'open':'shut',lean:[0,0,-2,2,-2,2,0,0][i],squash:[0,-1,1,2,1,2,3,2][i],left:i<3?3:0,right:i<3?3:0})
    if(row===6)him({ex:[-2,-2,0,2,2,0][i],ey:-1,left:i%3+1,right:i%3+1,look:i===2?'shut':'open'})
    if(row===7){
      him({ey:1,ex:[-1,0,1,1,0,-1][i],left:2*(i%2),right:2-2*(i%2),squash:i%2})
      r(12,38,24,10,'#132452');r(13,39,22,8,'#404fff')
      r(10,46,28,2,'#b5ddff');promptMark(20,40)
      r(14,40,1,1,i%2?'#69ffd9':'#619aff')
    }
    if(row===8)IDLES.find(a=>a.id==='book')!.draw([19,25,32,36,39,43][i],0)
  })
}
const atlas=Buffer.alloc(1536*1872*4)
for(const [row,count] of [6,8,8,4,5,8,6,6,6].entries()){
  for(let i=0;i<count;i++){
    const parts=pose(row,i)
    blit(atlas,1536,parts,5,i*192+96-24*5,row*208+183-48*5)
  }
}
await sharp(atlas,{raw:{width:1536,height:1872,channels:4}}).webp({lossless:true}).toFile('pet/spritesheet.webp')

// A miniature composer, rendered locally. No text from an actual session is used.
const mark=readFileSync('src/mark.svg','utf8')
const backgrounds=new Map<string,Buffer>()
async function base(label:string){
  const saved=backgrounds.get(label)
  if(saved)return Buffer.from(saved)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="880" height="230">
    <rect width="880" height="230" fill="#16171b"/>
    <rect x="20" y="118" width="840" height="94" rx="24" fill="#25262b" stroke="#41434d"/>
    <g font-family="Helvetica, Arial, sans-serif" font-size="18">
      <text x="76" y="94" fill="#e1e6f6">${label}</text>
      <text x="45" y="155" fill="#a4a8b6">Ask Codex to build anything</text>
    </g>
    <path stroke="#bec3d1" stroke-width="2" stroke-linecap="round" d="M46 184h16m-8-8v16"/>
    <circle cx="822" cy="179" r="17" fill="#e1e7fe"/>
    <path stroke="#16171b" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M822 186v-14m-6 6 6-6 6 6"/>
    ${mark.replace('<svg ','<svg x="36" y="71" width="30" height="30" ')}
  </svg>`
  const raw=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer()
  backgrounds.set(label,raw)
  return Buffer.from(raw)
}
const movie:Buffer[]=[]
const engine=new Engine(undefined,{'message/call':false},false)
for(const [event,steps] of [
  [{act:'ponder'},55],[{act:'command',task:'command'},72],[{act:'code',task:'code'},66],
  [{act:'team',helpers:[1,2,3],born:3},65],
  [{act:'team',helpers:[1,2,3],born:3,mail:[{id:1,way:'out',to:3}]},97],
  [{act:'reply',task:'reply'},80],[{act:'done'},87]
] as [Partial<Doing>,number][]){
  const d={...idle,computer:1,...event}
  engine.update(d)
  for(let i=0;i<steps;i++){
    engine.advance()
    if(i%3 || (d.act==='ponder'&&i<12))continue
    const b=await base(labels[d.act])
    blit(b,880,engine.draw(),2,836-2*engine.width,22)
    movie.push(b)
  }
}
await gif('response',movie,880,230,100)
for(const name of ['command','edit','idle','crew','agents','compact','read','web','reply','done','sleep']){
  const frames:Buffer[]=[]
  const scene=({edit:'code',agents:'team',crew:'idle',mail:'team'} as Record<string,string>)[name]??name
  const which=IDLES.findIndex(p=>p.id==='butterfly')
  const n=name==='idle'?IDLES[which].lasts:name==='done'?25:name==='crew'?84:54
  const group=name==='agents'
  const width=group?608:320, height=196
  const team=new Engine(CREWS.space,{'message/call':false},false)
  if(group)team.update({...idle,act:'team',helpers:[1,2,3],born:3})
  for(let i=0;i<n;i++){
    const b=Buffer.alloc(width*height*4,Buffer.from([23,26,35,255]))
    if(group&&i===13)team.update({...team.live.doing,mail:[{id:1,way:'out',to:3}]})
    if(group&&i===38)team.update({...idle,act:'done',cut:[{id:2,how:'failed'}]})
    if(group)for(let j=0;j<3;j++)team.advance()
    const parts=group?team.draw():frame(scene as Parameters<typeof frame>[0],i,name==='command'?1:0,undefined,undefined,0,
      name==='idle'?{which,t:i}:undefined,false,name==='crew'?{outfit:Object.values(CREWS)[Math.floor(i/12)].him}:{})
    const center=['crew','done','compact'].includes(name)?36:['sleep','idle'].includes(name)?43:name==='command'?54:58
    blit(b,width,parts,group?2.75:3.5,group?width-18-team.width*2.75:width/2-center*3.5,group?46:8)
    frames.push(b)
  }
  await gif(name,frames,width,height,100)
}
