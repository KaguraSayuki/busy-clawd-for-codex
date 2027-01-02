import { GRAY, PALE, type Part } from '../vendor/busy-clawd/hooks/pixels'
import { ink, mint } from './gesture-art/props'
import type { Picture } from './stage'
import { HELPER_WIDTH } from './art/pixels'

const numerals=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717','02720']
function badge(out:Part[],right:number,y:number,count:number){
  const text='+'+Math.min(count,999)
  let x=right-4*text.length
  out.push([x-1,y-1,text.length*4+1,7,ink])
  for(const ch of text){
    const rows=numerals[ch==='+'?10:Number(ch)]
    for(let row=0;row<5;row++)for(let col=0;col<3;col++){
      if(Number(rows[row]) & (4>>col))out.push([x+col,y+row,1,1,mint])
    }
    x+=4
  }
}

// The five existing computers all have a bezel and a glass rectangle.
// Fit inside the glass when present. During a prop-only pose use a small
// video window in the top right so the main can finish the gesture.
export function monitor(picture:Picture,shown:readonly Part[]|undefined,waiting:number,headroom:number){
  if(!shown && !waiting)return
  const base=picture.room*HELPER_WIDTH
  const bezel=picture.parts.find(([x,,w,h,c])=>x-base>=50 && c===GRAY && w>=26 && h>=24)
  const glass=bezel && picture.parts.find(([x,y,w,h,c])=>x>bezel[0] && x+w<bezel[0]+bezel[2] &&
    y>bezel[1] && w>=22 && h>=18 && c!==GRAY)
  const out:Part[]=[]
  let x=65,y=2,w=28,h=20
  if(glass){
    x=glass[0]-base
    y=glass[1]
    w=glass[2]
    h=glass[3]
  }else if(shown){
    if(picture.resting==='idle' || picture.pose==='done' || picture.pose==='ponder'){
      x=57;y=9;w=35;h=28
      out.push([72,38,5,8,GRAY],[65,46,19,2,PALE])
    }else{
      // Anchor to the reserved bubble area, never to the animated prop's
      // bounding box. Leave a gap above the top edge of the blueprint.
      y=Math.max(1-headroom,-15)
      h=18
    }
    out.push([x-1,y-1,w+2,h+3,GRAY])
  }
  if(shown){
    out.push([x,y,w,h,ink])
    // Stable baseline and constant scale even as a flying prop changes height.
    const k=Math.min(w/38,(h-1)/27)
    for(const [a,b,u,v,c] of shown){
      const top=y+h-(48-b)*k
      const clipped=Math.max(y,top)
      const bottom=Math.min(y+h,top+v*k)
      if(bottom>clipped)out.push([x+(w-38*k)/2+a*k,clipped,u*k,bottom-clipped,c])
    }
  }
  if(waiting)badge(out,x+w-1,y+1,waiting)
  return out
}
