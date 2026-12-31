// Render the same rectangular sprites the WebKit and terminal hosts receive.
import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as clawd from '../src/clawd'
import * as cloud from '../src/cloud'
import { frame, COMPUTER } from '../vendor/busy-clawd/hooks/scenes'
import { LEFT, drawnBy as clawdDrawnBy, paint as clawdPaint } from '../vendor/busy-clawd/hooks/pixels'
import { him as clawdHim, IDLES } from '../vendor/busy-clawd/hooks/idles'
import { dress as dressClawd } from '../vendor/busy-clawd/hooks/wardrobe'
import { body, eyes, drawnBy as cloudDrawnBy, paint as cloudPaint, promptMark, r, type Part } from '../src/art/pixels'
import { him as cloudHim } from '../src/art/idles'
import { CREWS } from '../src/art/crews'
import { dress } from '../src/art/wardrobe'
import { Engine, idle, labels } from '../src/engine'
import type { Doing, Look } from '../src/types'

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
    .gif({delay:frames.map(()=>delay),loop:0,effort:3,dither:0}).toFile('docs/'+name+'.gif')
}

// The Space pet has a little passenger. Both are part of one native sprite.
function passenger(i:number, floor:number){
  const x=18+[0,0,1,1,0,0][i]
  const top=floor-10-[0,1,2,1,0,0][i]
  const paper='#f6faff', rim='#93add1', blue='#506bfd', ink='#081a43'
  r(x+1,top,10,8,rim)
  r(x,top+2,12,6,rim)
  r(x+2,top,8,1,rim)
  r(x+1,top+1,10,7,paper)
  r(x-1,top+3,14,3,'#ed5369')
  r(x,top+2,12,5,paper)
  r(x+1,top+2,10,5,'#738bba')
  r(x+1,top+3,10,4,'#90acff')
  for(const dx of [3,8]){
    r(x+dx,top+4,1,i===4?1:2,ink)
    r(x+dx-1,top+8,3,2,blue)
  }
  r(x+5,top+7,2,1,'#ffb742')
  r(x-1,top+6,2,2,blue)
  const wave=[0,2,4,2,4,0][i]
  r(x+11,top+6-wave,2,wave+2,blue)
  r(x+12,top+6-wave,2,2,'#8fafff')
}

// Codex local pet atlas. All positions are relative to a common center and floor.
const book=IDLES.find(item=>item.id==='book')!
const laptop=COMPUTER.turns.findIndex(item=>item.id==='behind')
function pose(row:number,i:number,look:Look,isClawd:boolean){
  const him=isClawd?clawdHim:cloudHim
  const paint=isClawd?clawdPaint:cloudPaint
  const drawnBy=isClawd?clawdDrawnBy:cloudDrawnBy
  if(isClawd && row===7){
    // Keep the laptop from the desktop scene. The separate monitor is
    // outside the square native pet cell. Align the desk centre at x=24.
    return frame('command',i*2,laptop)
      .filter(([x])=>x<LEFT+42)
      .map(([x,y,w,h,c]):Part=>[x-LEFT+2,y,w,h,c])
  }
  const t=i*Math.PI/4, side=row===1?1:-1
  if(isClawd)dressClawd()
  else dress(look)
  paint.isBlinking=false
  return drawnBy(()=>{
    if(row===0)him({look:i===4?'shut':'open',ex:[0,0,2,2,0,0][i],squash:[0,-1,-1,0,1,0][i],right:i===2?1:0,left:i===3?1:0})
    if(row===1||row===2){
      const swing=Math.round(3*Math.sin(t)), lift=Math.round(3*Math.cos(t))
      paint.drop=-Math.abs(lift)
      him({lean:side*2,ex:side*3,left:2+swing,right:2-swing,
        feet:[Math.max(0,lift),0,0,Math.max(0,-lift)],slid:[swing,0,0,-swing]})
    }
    if(row===3){
      const lift=[2,9,5,8][i]
      const lean=i%2?-1:0
      him({look:i?'happy':'open',right:lift,lean})
    }
    if(row===4){
      paint.drop=[0,-4,-7,-4,0][i]
      him({look:i===2?'happy':'open',left:i===2?6:2,right:i===2?6:2,squash:[2,0,0,0,2][i]})
    }
    if(row===5)him({look:i<2?'open':'shut',lean:[0,0,-2,2,-2,2,0,0][i],squash:[0,-1,1,2,1,2,3,2][i],left:i<3?3:0,right:i<3?3:0})
    if(row===6)him({ex:[-2,-2,0,2,2,0][i],ey:-1,left:i%3+1,right:i%3+1,look:i===2?'shut':'open'})
    if(row===7){
      // The laptop stays planted while the wrists alternate on the keys.
      const tap=i%2
      body(12,25+tap,16,false)
      eyes(16+[-2,-1,0,1,0,-1][i],30+tap,'open',14)
      if(look.hat==='space')passenger(i,20+tap)
      r(12,37,24,9,'#183472')
      r(13,36,22,11,'#203e84')
      r(13,37,22,9,'#344d91')
      r(13,37,22,1,'#697ed0')
      r(10,46,28,2,'#253b79')
      r(10,46,28,1,'#c7dafa')
      r(21,46,6,1,'#7994ce')
      promptMark(20,39)
      r(14,39,1,1,i%2?'#69ffd9':'#819aff')
      for (const [x,y] of [[8,38+3*tap],[36,41-3*tap]]){
        r(x+1,35,3,y-33,'#5879ff')
        r(x,y-1,4,4,'#819fff')
        r(x,y+2,4,1,'#4964f5')
      }
    }
    if(row===8 && isClawd)return book.draw([26,30,34,36,38,41][i],0)
    if(row===8){
      body(12,27,16,false)
      eyes(16+[-2,-1,1,2,1,-2][i],32,'open',14)
      r(14,38,20,10,'#f07589')
      for(const x of [15,25]){
        r(x,38,8,9,'#fff9ef')
        for(const y of [40,42,44])r(x+1,y, y===44?4:6,1,'#7c91b4')
      }
      if(i===3 || i===4)r(i===3?24:19,37,5,9,'#b7cef2')
      for(const x of [10,33]){
        r(x,37,5,7,'#5475ff')
        r(x-1,40,7,4,'#819fff')
      }
    }
  })
}
const looks:Record<string,Look>={
  clawd:{}, classic:{}, sprout:{hat:'sprout'}, wizard:{hat:'wizard'},
  headphones:{hat:'headphones'}, crown:{hat:'crown'}, santa:CREWS.workshop.him, space:CREWS.space.him
}
const counts=[6,8,8,4,5,8,6,6,6]
const plugin='plugins/busy-clawd-for-codex/skills/busy-clawd-for-codex/assets'
mkdirSync('docs/pets',{recursive:true})
for(const [slug,look] of Object.entries(looks)){
  const atlas=Buffer.alloc(1536*1872*4)
  const id=slug==='clawd'?'busy-clawd-for-codex':'busy-clawd-for-codex-'+slug
  const displayName=slug==='clawd'?'Busy Clawd for Codex':'Busy Clawd for Codex · '+slug[0].toUpperCase()+slug.slice(1)
  const dir=plugin+'/'+id
  mkdirSync(dir,{recursive:true})
  const frames=counts.map((count,row)=>Array.from({length:count},(_,i)=>pose(row,i,look,slug==='clawd')))
  if(slug==='clawd'){
    // Export the exact neutral pose, including the face, for the app bar.
    const boxes=frames[0][0].map(([x,y,w,h,ink])=>
      `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink}"/>`)
    writeFileSync('src/mark.svg',[
      '<svg viewBox="8 22 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">',
      ...boxes, '</svg>', ''
    ].join('\n'))
  }
  // Use a common baseline and scale on all nine rows, even with tall headwear.
  const parts=frames.flat(2)
  const span=Math.max(...parts.map(([x,,w])=>Math.max(24-x,x+w-24)))
  const scale=Math.min(5,Math.floor(92/span*4)/4,Math.floor(180/(48-Math.min(...parts.map(([,y])=>y)))*4)/4)
  for(const [row,line] of frames.entries()){
    for(const [i,picture] of line.entries()){
      blit(atlas,1536,picture,scale,i*192+96-24*scale,row*208+185-48*scale)
    }
  }
  const bytes=await sharp(atlas,{raw:{width:1536,height:1872,channels:4}}).webp({lossless:true}).toBuffer()
  const manifest={id,displayName,description:slug==='clawd'?'An orange pixel Clawd who types, waves and turns the pages of a little book.':'A blue pixel cloud that codes, checks its work and waves hello.',spritesheetPath:'spritesheet.webp'}
  for(const path of [dir,...(slug==='clawd'?['pet']:[])]){
    writeFileSync(path+'/spritesheet.webp',bytes)
    writeFileSync(path+'/pet.json',JSON.stringify(manifest,null,2)+'\n')
  }
  writeFileSync('docs/pets/'+slug+'.webp',bytes)
}

// Make the native preview directly from the final, encoded pet, at 1:1.
const strip=await sharp('pet/spritesheet.webp').raw().toBuffer()
const preview:Buffer[]=[]
for (const row of [0,3,7,7,8,4]){
  for(let i=0;i<counts[row];i++){
    const part=Buffer.alloc(192*208*4)
    for(let y=0;y<208;y++){
      const offset=((208*row+y)*1536+i*192)*4
      strip.copy(part,y*192*4,offset,offset+192*4)
    }
    preview.push(part)
  }
}
await gif('pet',preview,192,208,160)

// Reproduce the same blinks and idle choices on every documentation build.
let seed=1024
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)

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
    ${mark.replace('<svg ','<svg x="36" y="70" width="32" height="32" ')}
  </svg>`
  const raw=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer()
  backgrounds.set(label,raw)
  return Buffer.from(raw)
}
const movie:Buffer[]=[]
const desktopArt=clawd as unknown as typeof cloud
const engine=new Engine(undefined,{'message/call':false},false,desktopArt)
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
  const team=new Engine(clawd.CREWS.space,{'message/call':false},false,desktopArt)
  if(group)team.update({...idle,act:'team',helpers:[1,2,3],born:3})
  for(let i=0;i<n;i++){
    const b=Buffer.alloc(width*height*4,Buffer.from([23,26,35,255]))
    if(group&&i===13)team.update({...team.live.doing,mail:[{id:1,way:'out',to:3}]})
    if(group&&i===38)team.update({...idle,act:'done',cut:[{id:2,how:'failed'}]})
    if(group)for(let j=0;j<3;j++)team.advance()
    const parts=group?team.draw():frame(scene as Parameters<typeof frame>[0],i,name==='command'?1:name==='reply'?4:0,undefined,undefined,0,
      name==='idle'?{which,t:i}:undefined,false,name==='crew'?{outfit:Object.values(clawd.CREWS)[Math.floor(i/12)].him}:{})
    const center=['crew','done','compact'].includes(name)?36:['sleep','idle'].includes(name)?43:name==='command'?54:name==='reply'?54:58
    blit(b,width,parts,group?2.75:3.5,group?width-18-team.width*2.75:width/2-center*3.5,group?46:8)
    frames.push(b)
  }
  await gif(name,frames,width,height,100)
}
