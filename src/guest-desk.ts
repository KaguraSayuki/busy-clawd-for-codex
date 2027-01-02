import { Engine, idle } from './engine'
import { clawdPicture } from './desktop-art'
import { DeskMotion } from './desktop-motion'
import { accents } from './guest-art'
import { GRAY } from '../vendor/busy-clawd/hooks/pixels'
import { HEIGHT, WIDTH, type Part } from './art/pixels'
import type { Member, Look } from './types'
import type { Drawing } from './mini-art'

export const GUEST_WIDTH=(WIDTH-8)*5/8

// Each visible visitor has its own main-desk engine and clothing. Keep all
// coordinates relative to its feet. Narrow lanes reduce only the guest.
export class GuestDesk {
  private actor?:Engine
  private motion=new DeskMotion()
  private last?:Member
  private step=-1
  private drawing?:Drawing
  private away=false
  private look?:Look
  wave(){this.actor?.click(35,36,true)}

  draw(m:Member,owner:Engine,look:Look,away:boolean):Drawing {
    const ink=accents[m.guest!]
    const outfit={...owner.live.wants,him:look}
    if(!this.actor)this.actor=new Engine(outfit,owner.live.chosen,false,owner.art)
    const guest=this.actor
    guest.live.chosen=owner.live.chosen
    guest.live.wants=outfit
    guest.still=owner.still
    guest.limit=0
    const update=m.act!==this.last?.act || this.look!==look
    if(update){
      this.look=look
      this.last=m
      guest.update({...idle,act:m.act,task:m.task,computer:m.computer})
    }
    if(this.step===owner.steps && this.drawing && !update && this.away===away)return this.drawing
    this.step=owner.steps
    this.away=away
    guest.advance()
    const picture=this.motion.frame(clawdPicture(guest,false,false,true),guest.steps,guest.still)
    const body:Part[]=[],tools:Part[]=[]
    const k=5/8
    // The peek vignette borrows this guest, leaving just its empty workstation.
    if(away){
      tools.push([30,26,20,16,'#83978e'],[32,28,16,12,'#162026'],[38,42,4,4,'#83978e'],
        [34,46,12,2,'#cedad4'],[34,30,9,1.5,ink],[34,34,5,1.5,ink])
    }else{
      for(const [x,y,w,h,c] of picture.parts){
        const a=Math.max(8,x),b=Math.min(WIDTH,x+w)
        if(b>a)body.push([(a-8)*k,HEIGHT+(y-HEIGHT)*k,(b-a)*k,h*k,c])
      }
    }
    // Attach the colour tab to a real bezel instead of floating it in air
    // during a wardrobe swap, a wave, or the walk up to the workstation.
    const bezel=body.find(([x,,w,h,c])=>x>23 && w>=16 && h>=14 && c===GRAY)
    if(bezel){
      const [x,y,w]=bezel
      tools.push([x+w-8,y-1.75,6,2.5,ink],[x+w-6,y-3,2,1.5,ink])
    }
    return this.drawing={body,tools}
  }
}
