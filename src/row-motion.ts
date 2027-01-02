import { arrange, type Picture, type Viewport, type Layout, type Place } from './stage'
import { HEIGHT, HELPER_WIDTH } from './art/pixels'

type Cast={key:object;room:number}[]
type Start={place:Place; offset:number; relocate:boolean}
type Move={from:(Start|undefined)[]; scale:number; frame:number; wait:number; slide:number}
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(u:number)=>u<=0?0:u>=1?1:u*u*(3-2*u)

// Reuse a seat across updates, even if a different desk was just removed.
// Never move a pet through the timer. If it must change sides, lower only
// that pet, let its neighbors slide into place and bring it back up.
export class RowMotion {
  private cast:Cast=[]
  private target?:Layout
  private shown?:Layout
  private move?:Move
  get moving(){return !!this.move}

  frame(pictures:Picture[], keys:object[], viewport:Viewport, instant=false){
    const same=keys.length===this.cast.length && keys.every((key,i)=>
      key===this.cast[i].key && pictures[i].room===this.cast[i].room)
    const prev=this.target
    const plan=arrange(pictures,viewport,same && !instant?prev:undefined)
    const changed=!same || plan.places.length!==prev?.places.length || plan.places.some((s,i)=>{
      const old=prev?.places[i]
      return !old || old.side!==s.side || old.desk!==s.desk || old.helper!==s.helper
    })
    const shown=this.shown
    if(instant || !shown)this.move=undefined
    else if(changed){
      const from=plan.places.map(s=>{
        const i=this.cast.findIndex(actor=>actor.key===keys[s.desk])
        const place=shown.places.find(p=>p.desk===i && p.helper===s.helper)
        if(!place)return
        return {place,relocate:place.side!==s.side,offset:(pictures[s.desk].room-this.cast[i].room)*HELPER_WIDTH}
      })
      // A helper can also pass a neighbor when its main moves away.
      // Only interpolate intervals whose left-to-right order is unchanged.
      let wait=0, distance=0
      for(const [i,s] of plan.places.entries()){
        const a=from[i]
        if(!a)continue
        if(!a.relocate && from.some((b,j)=>b && !b.relocate && j<i && b.place.side===s.side &&
          (a.place.x-b.place.x)*(s.x-plan.places[j].x)<0))a.relocate=true
        if(a.relocate)wait=6
        else distance=Math.max(distance,Math.abs(a.place.x-s.x))
      }
      const stationary=from.some(a=>a && !a.relocate)
      const slide=!stationary || (distance<.01 && shown.scale===plan.scale) ? 0 : Math.max(10,Math.min(20,Math.ceil(distance/8)))
      this.move=(wait || slide) && from.some(Boolean) ? {from,scale:shown.scale,frame:0,wait,slide}:undefined
    }
    this.cast=keys.map((key,i)=>({key,room:pictures[i].room}))
    this.target=plan
    const move=this.move
    if(!move)return this.shown=plan
    const frame=++move.frame
    const {wait,slide}=move
    if(frame>=2*wait+slide){
      this.move=undefined
      return this.shown=plan
    }
    const t=slide?ease((frame-wait)/slide):Number(frame>=wait)
    const scale=blend(move.scale,plan.scale,t)
    const height=viewport.height
    const places=plan.places.flatMap((s,i):Place[]=>{
      const old=move.from[i], p=old?.place
      if(!old || !p){
        // A newly occupied lane is immediately available. In an occupied
        // lane, start with no width and open up between the moving desks.
        const neighbors=move.from.filter((o):o is Start=>!!o && o.place.side===s.side)
        if(!neighbors.length && move.scale===plan.scale)return [s]
        if(t===0)return []
        let edge=s.side==='right' && viewport.gap ? (viewport.width+viewport.gap)/2 : 0
        for(const [j,o] of move.from.entries()){
          if(!o || o.relocate || o.place.side!==s.side)continue
          if(plan.places[j].x<s.x)edge=Math.max(edge,o.place.x+o.place.units*move.scale)
        }
        const units=s.units*plan.scale*t/scale
        return [{...s,x:blend(edge,s.x,t),units,start:s.start+(s.units-units)/2,drop:height*(1-t)}]
      }
      if(old.relocate){
        if(frame<wait)return [{...p,desk:s.desk,start:p.start+old.offset,
          drop:blend(p.drop??0,height,ease(frame/wait))}]
        if(frame<=wait+slide)return []
        return [{...s,drop:height*(1-ease((frame-wait-slide)/wait))}]
      }
      // Interpolate both edges in screen coordinates, so adjacent desks
      // cannot overlap during a zoom change.
      return [{...s,x:blend(p.x,s.x,t),
        start:blend((p.start+old.offset)*move.scale,s.start*plan.scale,t)/scale,
        units:blend(p.units*move.scale,s.units*plan.scale,t)/scale,
        drop:(p.drop??0)*(1-t)}]
    })
    return this.shown={places,scale,y:height-HEIGHT*scale}
  }
}
