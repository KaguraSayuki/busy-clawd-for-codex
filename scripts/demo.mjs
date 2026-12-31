// Render a full Codex turn with the live companion engine. No session data is read.
// node --import tsx scripts/demo.mjs [output directory] requires ffmpeg on PATH.
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { Engine, idle } from '../src/engine.ts'
import { CREWS } from '../src/art/crews.ts'
import { HEIGHT, HELPER_WIDTH } from '../src/art/pixels.ts'

const width=1200, height=460, floor=296, fps=15, count=549
const output=process.argv[2] || 'dist/demos'
const mark=readFileSync('src/mark.svg','utf8')
const font='Helvetica Neue, Helvetica, Arial, sans-serif'
const bg='#181818'
const themes={
  Classic:{outfit:CREWS.classic,desk:2},
  Santa:{outfit:CREWS.workshop,desk:2},
  Space:{outfit:CREWS.space,desk:0}
}

// Draw the UI at 3x. The pixel crew is drawn on the final grid so the outlines
// stay crisp. Changing the send button marks the end of the turn.
function svg(body,w,h){
  return sharp(Buffer.from(`<svg width="${w*3}" height="${h*3}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`))
    .resize(w,h).removeAlpha().raw().toBuffer()
}
function composer(working){
  return svg(`<g transform="translate(32,${floor})">
    <rect x="1" y="1" width="1134" height="130" rx="32" fill="#363636" stroke="#3c3c3c" stroke-width="2"/>
    <g font-family="${font}">
      <text x="20" y="42" font-size="23" fill="#747474">Work with Codex</text>
      <text x="70" y="106" font-size="20" fill="#a1a1a1">Approve for me</text>
      <text x="1018" y="106" text-anchor="end" font-size="20" fill="#fff">GPT-6.3 Astra <tspan fill="#a270ff">Ultra</tspan></text>
    </g>
    <g stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none">
      <path d="M26 99h16m-8-8v16"/>
      <rect x="1043" y="88" width="8" height="14" rx="4"/>
      <path d="M1039 98a8 8 0 0 0 16 0M1047 106v4"/>
    </g>
    <circle cx="1102" cy="98" r="22" fill="#fff"/>
    ${working?'<rect x="1095" y="91" width="14" height="14" rx="2.5" fill="#2d2d2d"/>':
        '<path d="M1102 107V89m-8 8 8-8 8 8" stroke="#2d2d2d" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'}
  </g>`,width,height)
}
const bases=await Promise.all([composer(false),composer(true)])
const logos=await Promise.all([49,51,53,55,57].map(size=>{
  const mid=(68-size)/2
  return svg(mark.replace('<svg ',`<svg x="${mid}" y="${mid}" width="${size}" height="${size}" `),68,68)
}))
const titles=new Map()
async function title(text,seconds){
  const key=text+seconds
  if(!titles.has(key)){
    const w=620,h=72
    const letters=await svg(`<text x="0" y="53" font-family="${font}" font-size="42" fill="#a9a9a9">${text}<tspan dx="22" font-size="39" fill="#a3a3a3">${seconds}s</tspan></text>`,w,h)
    let right=0
    for(let i=0;i<letters.length;i+=3)if(letters[i]>65)right=Math.max(right,(i/3)%w)
    const arrow=await svg('<path d="M5 4l9 9-9 9" fill="none" stroke="#a3a3a3" stroke-width="5"/>',24,26)
    for(let y=0;y<26;y++)arrow.copy(letters,3*((25+y)*w+right+19),72*y,72*(y+1))
    titles.set(key,letters)
  }
  return titles.get(key)
}
function paste(dest,source,x,y,w){
  const stride=w*3
  for(let i=0;i<source.length/stride;i++)source.copy(dest,3*((i+y)*width+x),i*stride,(i+1)*stride)
}
function draw(image,parts,room){
  const scale=4, x0=748-HELPER_WIDTH*room*scale, y0=floor-HEIGHT*scale
  for(const [x,y,w,h,c] of parts){
    const left=Math.round(x0+x*scale),right=Math.round(x0+(x+w)*scale)
    const top=Math.round(y0+y*scale),bottom=Math.min(floor,Math.round(y0+(y+h)*scale))
    const color=parseInt(c.slice(1),16)
    for(let j=top;j<bottom;j++)for(let k=left;k<right;k++)image.writeUIntBE(color,3*(j*width+k),3)
  }
}

// The engine ticks at 30 Hz. Feed changes in order instead of cutting between
// poses so it can finish a keystroke, duck, change desks and bounce back up.
const events=new Map([
  [-36,['ponder']], [102,['code']], [312,['reply']],
  [480,['command',[0]]], [516,['command',[0,1]]], [552,['command',[0,1,2]]],
  [643,['command',[0,1,2],true]],
  [798,['command',[1,2]]], [834,['command',[2]]], [870,['command',[]]],
  [912,['done']], [1062,['ponder']]
])
function status(i){
  if(i<51||i>=531)return 'Thinking'
  if(i<156)return 'Editing app.ts'
  if(i<240)return 'Writing'
  if(i<320)return 'Running 3 agents'
  if(i<368)return 'Messaging an agent'
  if(i<471)return 'Running tests'
}
async function* movie({outfit,desk}){
  let seed=51309
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const engine=new Engine(outfit,{'message/call':false,'silly/*':false},false)
  for(let step=-240;step<count*2;step++){
    if(events.has(step)){
      const [act,helpers=[],mail]=events.get(step)
      const task=['command','code','reply'].includes(act)?act:null
      engine.update({...idle,act,task,computer:desk,helpers,born:helpers.length,
        ...(mail?{mail:[{id:1,way:'out',to:2}]}:{})})
    }
    engine.advance()
    const parts=engine.draw()
    if(step<0||step%2)continue
    const i=step/2, label=status(i)
    const b=Buffer.from(bases[Number(Boolean(label))])
    if(label){
      const t=(i+18)%count
      const logo=logos[Math.round(2+2*Math.sin(2*Math.PI*t/27))]
      paste(b,logo,66,22,68)
      paste(b,await title(label,Math.floor(t/fps)),168,21,620)
    }
    draw(b,parts,engine.room)
    yield b
  }
}

const temp=mkdtempSync(join(tmpdir(),'busy-clawd-for-codex-'))
mkdirSync(output,{recursive:true})
try{
  for(const [theme,config] of Object.entries(themes)){
    const master=join(temp,'frames.mkv'), palette=join(temp,'palette.png')
    const target=join(output,'Cloud-'+theme)
    const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-s:v',width+'x'+height,
      '-pix_fmt','rgb24','-framerate',String(fps),'-i','pipe:0','-c:v','libx264rgb',
      '-preset','veryfast','-crf','0',master],{stdio:['pipe','ignore','inherit']})
    const finished=once(ff,'exit')
    for await(const frame of movie(config))if(!ff.stdin.write(frame))await once(ff.stdin,'drain')
    ff.stdin.end()
    if((await finished)[0]!==0)throw Error('Could not encode '+theme)
    const encode=(...args)=>execFileSync('ffmpeg',['-v','error','-y','-i',master,...args])
    encode('-vf','palettegen=stats_mode=full:max_colors=256','-frames:v','1',palette)
    encode('-i',palette,'-filter_complex','paletteuse=dither=none:diff_mode=rectangle','-loop','0','-final_delay','7',target+'.gif')
    encode('-c:v','libx264','-preset','medium','-crf','13','-pix_fmt','yuv420p','-movflags','+faststart','-an',target+'.mp4')
    console.log(theme+' demo ready')
  }
}finally{rmSync(temp,{recursive:true,force:true})}
