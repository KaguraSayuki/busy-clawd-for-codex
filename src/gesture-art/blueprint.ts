import { within } from '../../vendor/busy-clawd/hooks/pixels'
import { box, panel, line, glint, him, paint, ease, bump, mix, round, sin, cos, PI,
  ink, cream, sky, mint, rust, red, GOLD, PAPER } from './props'

const navy='#14335b', paper='#1f5494', grid='#326aa7', rim='#76b3e2', chalk='#e1f9ff'

// A roll of cyanotype paper, seen edge-on at the right. The two curled
// edges wind together into one thicker tube when he hands it over.
function roll(x:number,y:number,r:number,turn:number){
  panel(x,y-r,37,2*r,navy)
  box(x+1,y-r+1,33,2*r-2,rim)
  box(x+1,y-r+1,32,r,sky)
  box(x+2,y-r+1,31,1,chalk)
  box(x+2,y+r-2,31,1,grid)
  panel(x+31,y-r,6,2*r,navy)
  panel(x+32,y-r+1,4,2*r-2,chalk)
  box(x+33,y-1,2,2,grid)
  box(x+34,y-1+round(sin(turn*2*PI)),2,1,grid)
}

function stroke(x:number,y:number,u:number,v:number,c:string){
  if(x===u || y===v)
    box(Math.min(x,u)-.75,Math.min(y,v)-.75,Math.abs(x-u)+1.5,Math.abs(y-v)+1.5,c)
  else line(x,y,u,v,c)
}

// One row per half cycle. Feed the ink and grid up by exactly one row
// while the pencil lifts, leaving the last box as the next starting point.
function sheet(t:number,from:number,to:number,top:number,bottom:number){
  const feed=ease(t,2.82,3.54), dy=-15*feed
  let x=from,y=21
  within(41,top,76,bottom,()=>{
    box(41,top,35,bottom-top,navy)
    box(42,top,33,bottom-top,paper)
    for(let u=46;u<72;u+=5)box(u,top,1,bottom-top,grid)
    for(let v=10+dy;v<bottom;v+=5)box(42,v,33,1,grid)
    // Registration marks and the narrow graduated edge of the sheet.
    for(let i=0;i<18;i++)box(72,10+dy+i*3,i%5===0?3:1,1,rim)
    box(43,top,1,bottom-top,grid)
    const trace=(a:number,b:number,u:number,v:number,c=chalk)=>stroke(a,b+dy,u,v+dy,c)
    trace(from,9,from,13,mint)
    for(const side of [-1,1]){
      trace(from,13,from+2*side,11,mint)
      trace(from-4,18+3*side,from+4,18+3*side)
      trace(from+4*side,15,from+4*side,21)
    }
    box(from-2,17+dy,4,2,rim)

    // The pen and the last visible stroke share an endpoint, including
    // the two short strokes of the arrowhead and the pen-up move below it.
    let start=0
    const draw=(end:number,u:number,v:number,c=chalk)=>{
      if(t>=start){
        const q=ease(t,start,end),a=mix(x,u,q),b=mix(y,v,q)
        if(c)trace(x,y,a,b,c)
        x=a
        y=b
      }
      start=end
    }
    draw(.24,from,24,mint)
    draw(.71,to,24,mint)
    draw(1,to,28,mint)
    draw(1.16,to-2,26,mint)
    draw(1.29,to,28,'')
    draw(1.45,to+2,26,mint)
    draw(1.63,to,30,'')
    draw(1.83,to+4,30)
    draw(2.08,to+4,36)
    draw(2.4,to-4,36)
    draw(2.61,to-4,30)
    draw(2.78,to,30)
    if(t>=2.78)box(to-2,32+dy,4,2,rim)
  })
  const lift=bump(t,2.78,3.56)
  return {x:x-5*lift,y:y+dy+6*feed-4*lift}
}

export function blueprint(t:number,release=0){
  const left=t<3.6
  const at=t%3.6, beat=mix(at,Math.max(at,2.8),release)
  const feed=ease(beat,2.82,3.54)
  const tip=sheet(beat,left?51:61,left?61:51,9,44)
  roll(40,9,3,feed)
  roll(40,44,3,-feed)

  const lift=bump(beat,2.78,3.56)
  const reach=round(mix((tip.x-51)/2.5,2,release)), dip=round((tip.y-28)/6*(1-release))
  const lean=Math.min(2,Math.max(-2,reach))
  him({lean,dx:reach-lean,squash:dip,ex:2,ey:round(mix((tip.y-31)/6,-2,release)),
    right:Math.min(10,round(mix(1+(36-tip.y)*.53+lift,3,release))),
    left:round(mix(1+4*lift,2,release)),look:beat>3.06&&beat<3.19&&release<.5?'shut':'open'})
  // Pick up the real stub after wardrobe placement. Only the pencil
  // projects out over the paper, with the brass ferrule under his grip.
  const [ax,ay]=paint.arms[1]
  const x=ax+3,y=ay+2+16*ease(release,.48,1)
  const length=Math.hypot(tip.x-x,tip.y-ay-2)
  const angle=mix(Math.atan2(tip.y-ay-2,tip.x-x),PI/2,release)
  const dx=length*cos(angle),dy=length*sin(angle)
  const band=(a:number,b:number,w:number,c:string)=>
    line(x+dx*a,y+dy*a,x+dx*b,y+dy*b,c,w)
  band(0,1,3,ink)
  band(0,1-3/length,2,GOLD)
  band(0,2/length,2,rust)
  band(1-3/length,1,1.5,cream)
  box(x+dx-1,y+dy-1,2,2,chalk)
  if(!release)glint(tip.x,tip.y,bump(beat,2.73,3.03),cream)
}

export function scroll(t:number,draftAt?:number){
  if(draftAt!==undefined && t<.4)return blueprint(draftAt,ease(t,0,.4))
  const wind=ease(t,.4,1.16), wrap=ease(t,1.08,1.48)
  const tuck=bump(t,1.15,1.69),offer=ease(t,1.51,2.04)
  const lean=round(2-2*tuck+2*offer), dip=round(2*tuck-offer)
  const x=38+lean, y=35+2*tuck-7*offer
  const top=mix(9,y,wind),bottom=mix(44,y,wind)
  if(wind<1){
    const at=draftAt??0
    sheet(Math.max(at%3.6,2.8),at<3.6?51:61,at<3.6?61:51,top,bottom)
    roll(x,bottom,3,-wind)
  }
  roll(x,top,3+2*wind,wind*2)
  if(wrap>0){
    const mid=x+18
    for(const side of [-1,1]){
      const tail=5*wrap+2*tuck
      line(mid,y+2,mid+side*4*wrap,y+2+tail,rust,3)
      line(mid,y+2,mid+side*4*wrap,y+2+tail,GOLD,1.5)
    }
    box(mid-3,y-5,6,10*wrap,rust)
    box(mid-2,y-5,4,9*wrap,GOLD)
    if(wrap>.65){
      panel(mid-4,y-3,8,8,rust,2)
      panel(mid-4,y-4,8,8,red,2)
      box(mid-2,y-1,4,2,cream)
      box(mid-1,y-2,2,4,cream)
    }
  }
  him({lean:Math.min(lean,2),dx:Math.max(0,lean-2),squash:dip,ex:round(2-2*offer),ey:round(-2*(1-wind)),
    right:round(38+dip-y),left:round(2+4*offer),
    look:tuck>.8?'shut':offer>.79?'happy':'open'})
  glint(x+18,y-4,bump(t,1.36,1.76),PAPER)
  glint(x+31,y-7,bump(t,1.83,2.39),GOLD)
  glint(x+24,y-10,bump(t,2,2.49),sky)
}
