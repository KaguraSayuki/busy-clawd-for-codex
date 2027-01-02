import { HEIGHT, HELPER_WIDTH, WIDTH, type Part } from './art/pixels'
import type { Picture, Viewport } from './stage'

type Side = 'right'|'left'
export type Allocation={side:Side; near:number; away:number}
export type Team = Allocation & {
  widths?:readonly number[]
  slots:readonly (readonly Part[])[]
  monitor?:readonly Part[]
}

// Reserve main desks first. The split depends only on those desks, never on
// the size of a queue or which helper happens to be at its front.
export function planTeams(pictures:readonly Picture[], demand:readonly number[], view:Viewport):Allocation[]{
  const lane=view.gap ? (view.width-view.gap)/2 : view.width
  const zoom=Math.min(view.zoom,view.height/HEIGHT)
  const widths=pictures.map((p,i)=>demand[i] || p.resting!=='idle' ? WIDTH-8 : 48)
  const total=widths.reduce((a,b)=>a+b,0)
  let right=total
  let owners=new Set(widths.map((_,i)=>i))
  if(view.gap && widths.length>1 &&
     (view.gap>80 || (total+demand.reduce((a,b)=>a+b,0)*HELPER_WIDTH)*zoom>lane)){
    // All working desks have the same width, as do all resting ones. Keep
    // the first one on the right and prefer the earliest stable assignment.
    const sums=new Map<number,number[]>([[widths[0],[0]]])
    for(let i=1;i<widths.length;i++){
      for(const [w,list] of [...sums]){
        const sum=w+widths[i]
        if(!sums.has(sum))sums.set(sum,[...list,i])
      }
    }
    for(const [w,list] of sums)if(Math.abs(total-2*w)<Math.abs(total-2*right)){
      owners=new Set(list)
      right=w
    }
  }
  const scale=Math.min(zoom,lane/Math.max(1,right,total-right))
  const free=(w:number)=>scale>0 ? Math.max(0,Math.floor((lane/scale-w+1e-6)/HELPER_WIDTH)) : 0
  const space={right:free(right),left:view.gap?free(total-right):0}
  const teams:Allocation[]=widths.map((_,i)=>({side:owners.has(i)?'right':'left',near:0,away:0}))
  // Round-robin within each lane before lending unclaimed places across the
  // control. No large team can exhaust another main's side first.
  for(const key of ['near','away'] as const){
    let placed:boolean
    do {
      placed=false
      for(const [i,team] of teams.entries()){
        if(team.near+team.away>=demand[i])continue
        const side=key==='near'?team.side:team.side==='left'?'right':'left'
        if(space[side]>0){
          space[side]--
          team[key]++
          placed=true
        }
      }
    } while(placed)
  }
  return teams
}
