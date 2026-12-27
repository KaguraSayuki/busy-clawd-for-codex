import type { Act, Doing, Everyone, OwnWork } from './types'
import { nextArrival } from './art/arrivals'
import { greet, press, step, typing } from './art/clicks'
import { begin, betweenOf, dropOf, FRAMES_PER_TICK, hear, idleOf, move, stillOf, stillTimeOf, tick, timeOf } from './art/motion'
import { paint, PER_COLUMN, PER_ROW, WIDTH, HELPER_WIDTH } from './art/pixels'
import { deliver } from './art/post'
import { type Chosen, pick, pickPlace, tickedOf } from './art/repertoire'
import { COMPUTER, frame } from './art/scenes'
import { SPENT } from './art/spent'
import { SILLY } from './art/thoughts'
import { NOBODY } from './art/wardrobe'

export const idle: Doing = {act:'idle',task:null,computer:0,helpers:[],born:0}
export const labels: Record<Act,string> = {
  idle:'Standing by', ponder:'Thinking', think:'Thinking', pause:'Paused', lost:'Disconnected',
  spent:'Usage limit', compact:'Compacting', done:'Finished', command:'Running a command',
  code:'Editing', read:'Reading', web:'Browsing', reply:'Writing', team:'Coordinating', stuck:'Retrying'
}
export const demoScenes: Act[] = ['ponder','command','read','code','web','team','reply','compact','done','idle']
export function demoAt(i:number): Doing {
  const act = demoScenes[i % demoScenes.length]
  const task = ['command','read','code','web','reply'].includes(act) ? act as OwnWork : null
  const helpers = act === 'team' ? [1,2,3] : []
  return { ...idle, act, task, helpers, born:helpers.length, computer: (Math.floor(i/demoScenes.length)+1)%5,
    ...(helpers.length && {tiny:[{id:4,of:2}],mail:[{id:i+1,way:'out' as const,to:3}]}) }
}
export function demo(send:(doing:Doing)=>void) {
  let i = 0
  let timer: ReturnType<typeof setTimeout>
  function next() {
    const doing = demoAt(i++)
    send(doing)
    timer=setTimeout(next,doing.act==='team'?6000:doing.act==='done'?2100:3400)
  }
  next()
  return ()=>clearTimeout(timer)
}

export class Engine {
  live: ReturnType<typeof begin>
  steps = 0
  limit = 5
  still = false
  private silly?: number
  private spent?: string
  constructor(everyone:Everyone=NOBODY, choices:Chosen={}, arrive=true) {
    this.live=begin(idle,everyone,arrive?nextArrival(undefined,choices):undefined,5,choices,Date.now())
  }
  update(doing:Doing) {
    const {chosen,doing:previous}=this.live
    const allowed=tickedOf(COMPUTER,chosen)
    const computer=COMPUTER.turns.indexOf(allowed[doing.computer%allowed.length] ?? allowed[0])
    if (previous.act!==doing.act || this.silly===undefined) {
      this.silly=pickPlace(SILLY,chosen,undefined,one=>!one.isAtDesk||doing.act!=='ponder')
    }
    if (doing.spent && !previous.spent) this.spent=pick(SPENT,chosen,this.spent)?.id
    hear(this.live,{...doing,computer,silly:this.silly,spent:doing.spent && {...doing.spent,how:this.spent??doing.spent.how}})
  }
  get room(){
    // After a helper leaves, keep the old width until its neighbors finish walking.
    // Otherwise the outermost helper is clipped and pops up as a new arrival.
    const helpers=this.live.helpers
    let places=helpers.length
    for(const helper of helpers){
      if(!helper.isHidden)places=Math.max(places,Math.ceil(helper.place)+1)
    }
    return Math.min(this.limit,places)
  }
  get width(){ return WIDTH + this.room * HELPER_WIDTH }
  advance() {
    const {live,still}=this
    live.most=this.limit
    live.now=Date.now()
    if (++this.steps % FRAMES_PER_TICK === 0) tick(live,!still,this.room)
    deliver(live,this.room,still)
    move(live,this.room,still)
    step(live,still)
  }
  draw(terminal?:'blocks'|'quarters') {
    paint.isCoarse=!!terminal
    paint.isCoarsest=terminal==='quarters'
    const {live,still}=this
    greet(live,still)
    const shown=still&&live.shown ? {...live.shown,t:18}:live.shown
    return frame(live.scene,still?stillTimeOf(live):timeOf(live), live.computer, shown,
      {helpers:still?live.helpers.map(h=>({...h,age:60,isBlinking:false})):typing(live),room:this.room,most:this.limit,tiny:live.tiny},
      dropOf(live),still?undefined:idleOf(live),!still&&live.lids.shut>0,still?stillOf(live):betweenOf(live))
  }
  click(x:number,y:number) {
    press(this.live,this.room,{type:'down',button:'left',x:0,y:0,fine:{x:x/PER_COLUMN,y:y/PER_ROW}},()=>this.draw())
  }
}
