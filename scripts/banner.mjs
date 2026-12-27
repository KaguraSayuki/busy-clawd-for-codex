// Generate a looping README and social card from the real installer and pet files.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const width=1200,height=452
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width,height}})
  await page.goto(pathToFileURL('docs/index.html').href)
  await page.addStyleTag({content:`
    .sky {height:100vh}
    .scene,header,.picker,footer {display:none}
    #wordmark {width:567px}
    .lead {font-size:24px}
    h1 {padding-top:56px}
  `})
  await page.evaluate(async()=>{
    const pictures=Array.from(document.querySelectorAll('.look canvas'))
    for (const [i,canvas] of pictures.entries()){
      const center=117+i*161, floor=415-[14,6,2,0,2,6,14][i]
      const shadow=document.createElement('div')
      shadow.style.cssText='position:absolute;border-radius:50%;background:#253b8a44;width:104px;height:13px;left:'+(center-52)+'px;top:'+(floor-6)+'px'
      document.body.appendChild(shadow)
      const img=await new Promise((resolve,reject)=>{
        const im=new Image()
        im.onload=()=>resolve(im)
        im.onerror=reject
        im.src='pets/'+canvas.parentElement.textContent.toLowerCase()+'.webp'
      })
      canvas.style.cssText='position:absolute;width:168px;height:182px;image-rendering:pixelated;left:'+(center-84)+'px;top:'+(floor-162)+'px'
      document.body.appendChild(canvas)
      canvas.drawPose=frame=>{
        const ctx=canvas.getContext('2d')
        const index=(frame-3*i+36)%36
        let row=[7,0,8,0,0,0,7][i]
        let col=(frame+2*i)%6
        if(row===0){
          if(index<5){row=i===3?3:4;col=Math.min(index,row===3?3:4)}
          else if(index>=15&&index<19){row=3;col=index-15}
          else col=Math.floor(((frame+2*i)%12)/2)
        }
        ctx.clearRect(0,0,192,208)
        ctx.drawImage(img,192*col,208*row,192,208,0,0,192,208)
      }
    }
  })
  const frames=[]
  for(let i=0;i<36;i++){
    await page.evaluate(frame=>document.querySelectorAll('canvas').forEach(c=>c.drawPose?.(frame)),i)
    const png=await page.screenshot()
    if(i===5)await sharp(png).png().toFile('docs/social.png')
    frames.push(await sharp(png).removeAlpha().raw().toBuffer())
  }
  await sharp(Buffer.concat(frames),{raw:{width,height:height*frames.length,channels:3,pageHeight:height}})
    .gif({delay:frames.map(()=>160),loop:0,effort:4,dither:0}).toFile('docs/looks.gif')
}finally{await browser.close()}
