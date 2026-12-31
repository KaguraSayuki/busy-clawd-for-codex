// Render the public cover with the desktop engine and the gallery landscape.
// npm run banner uses only synthetic activity, never a real session.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { Engine, idle } from '../src/engine.ts'
import { compose } from '../src/stage.ts'
import { haloFrame } from '../src/halo.ts'
import * as clawd from '../src/clawd.ts'
import { HELPER_WIDTH, WIDTH } from '../vendor/busy-clawd/hooks/pixels.ts'

let seed=51309
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const actor=new Engine(clawd.NOBODY,{'message/call':false,'silly/*':false},false,clawd)
actor.update({...idle,act:'command',task:'command',computer:1,helpers:[0,1,2,3],born:4,persistent:true})
for(let step=0;step<180;step++)actor.advance()

function artwork(){
  const helpers=actor.room*HELPER_WIDTH
  const {parts}=compose([{parts:actor.draw(undefined,true),room:actor.room,haloFrame:haloFrame(actor.steps,false)}],
    {width:helpers+WIDTH-8,height:64,gap:0,zoom:1})
  // Group the four working helpers around the main desk for the cover.
  return parts.map(([x,y,w,h,c])=>{
    const slot=Math.min(actor.room,Math.floor(x/HELPER_WIDTH))
    const local=slot===actor.room ? x-helpers-46 : x-slot*HELPER_WIDTH-HELPER_WIDTH/2
    return [slot,local,y-64,w,h,c]
  })
}
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1200,height:480}})
  await page.goto(pathToFileURL('docs/index.html').href)
  await page.addStyleTag({content:`
    .sky{height:100vh}
    .scene,header,.picker,footer,.plugin{display:none}
    #wordmark{width:567px}
    h1{padding-top:48px}
    .lead{font-size:25px;font-weight:500;margin-top:14px;color:#34304b}
    #team{position:absolute;inset:0}
    @media(min-height:600px){
      h1{padding-top:110px}
      #wordmark{width:693px}
      .lead{font-size:29px;margin-top:20px}
    }
  `})
  await page.evaluate(()=>{
    document.querySelector('.lead').textContent='One little Clawd for every conversation.'
    const canvas=document.createElement('canvas')
    canvas.id='team'
    document.querySelector('.sky').append(canvas)
    window.paintCrew=parts=>{
      const social=innerHeight>600, floor=social?594:442
      canvas.width=innerWidth
      canvas.height=innerHeight
      const ctx=canvas.getContext('2d')
      const offsets=social?[-510,-338,338,510,0]:[-462,-288,288,462,0]
      const centre=i=>innerWidth/2+offsets[i]
      const feet=i=>floor-([0,3].includes(i)?10:0)
      for(let i=0;i<5;i++){
        ctx.fillStyle='#55467f38'
        ctx.beginPath()
        ctx.ellipse(centre(i),feet(i)+2,i===4?(social?256:211):82,9,0,0,Math.PI*2)
        ctx.fill()
      }
      for(const [i,x,y,w,h,color] of parts){
        const s=i===4?(social?6:5):4
        const l=Math.round(x*s), t=Math.round(y*s)
        ctx.fillStyle=color
        ctx.fillRect(centre(i)+l,feet(i)+t,Math.round((x+w)*s)-l,Math.round((y+h)*s)-t)
      }
    }
  })
  const frames=[]
  for(let i=0;i<40;i++){
    for(let n=0;n<3;n++)actor.advance()
    const parts=artwork()
    await page.evaluate(p=>window.paintCrew(p),parts)
    frames.push(await sharp(await page.screenshot()).removeAlpha().raw().toBuffer())
    if(i===2){
      await page.setViewportSize({width:1280,height:640})
      await page.evaluate(p=>window.paintCrew(p),parts)
      await page.screenshot({path:'docs/social.png'})
      await page.setViewportSize({width:1200,height:480})
    }
  }
  await sharp(Buffer.concat(frames),{raw:{width:1200,height:480*frames.length,channels:3,pageHeight:480}})
    .gif({delay:frames.map(()=>100),loop:0,effort:4,dither:0}).toFile('docs/looks.gif')
}finally{await browser.close()}
