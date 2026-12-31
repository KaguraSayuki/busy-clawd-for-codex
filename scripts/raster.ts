import sharp from 'sharp'
import type {Part} from '../src/art/pixels'

export function blit(image:Buffer,width:number,parts:readonly Part[],scale:number,dx:number,dy:number){
  for(const [x,y,w,h,color] of parts){
    const left=Math.max(0,Math.round(dx+x*scale)),right=Math.min(width,Math.round(dx+(x+w)*scale))
    const top=Math.max(0,Math.round(dy+y*scale)),bottom=Math.min(image.length/(width*4),Math.round(dy+(y+h)*scale))
    const rgb=parseInt(color.slice(1,7),16)
    const alpha=color.length===9?parseInt(color.slice(7),16)/255:1
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const index=(j*width+i)*4
      if(alpha===1)image.writeUInt32BE(rgb*256+255,index)
      else {
        // Translucent halo pixels are composited over an opaque backdrop.
        for(let k=0;k<3;k++){
          const value=(rgb>>(16-8*k))&255
          image[index+k]=Math.round(value*alpha+image[index+k]*(1-alpha))
        }
      }
    }
  }
}
export function gif(name:string,frames:Buffer[],width:number,height:number,delay:number,keepDuplicateFrames=false){
  return sharp(Buffer.concat(frames),{raw:{width,height:height*frames.length,channels:4,pageHeight:height}})
    .gif({delay:frames.map(()=>delay),loop:0,effort:3,dither:0,keepDuplicateFrames}).toFile('docs/'+name+'.gif')
}
