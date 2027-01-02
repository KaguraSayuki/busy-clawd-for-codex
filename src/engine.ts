import type { Act, Doing, Everyone, OwnWork } from './types'
import { Encounters } from './encounters'
import { Reactions } from './reactions'
import { Gestures } from './gestures'
import type { Picture } from './stage'
import * as cloud from './cloud'
import { WIDTH, HELPER_WIDTH, PER_COLUMN, PER_ROW } from './art/pixels'
import type { Chosen } from './art/repertoire'
export const idle: Doing = {act:'idle',task:null,computer:0,helpers:[],born:0}
export const labels: Record<Act,string> = {
  idle:'Standing by', sleep:'Waiting for a timer', ponder:'Thinking', think:'Thinking', pause:'Paused', lost:'Disconnected',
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
  live: ReturnType<typeof cloud.begin>
  readonly encounters = new Encounters()
  readonly reactions = new Reactions()
  readonly gestures = new Gestures()
  steps = 0
  limit = 5
  separateCrew = false
  visitors = true
  still = false
  private silly?: number
  private spent?: string
  private afterShell?: Doing
  constructor(everyone:Everyone=cloud.NOBODY, choices:Chosen={}, arrive=true, readonly art=cloud) {
    const {begin,nextArrival}=art
    this.live=begin(idle,everyone,arrive?nextArrival(undefined,choices):undefined,5,choices,Date.now())
  }
  update(doing:Doing) {
    if (this.art !== cloud) {
      this.encounters.update(doing,this.visitors && this.limit>0)
      this.reactions.update(doing,this.steps)
      // On desktop the actual assistant presents its own outcome, in its
      // own clothes, when it reaches a seat. Do not also play a stand-in.
      this.gestures.update(this.separateCrew?{...doing,finished:undefined,cut:undefined}:doing,this.steps,this.live.chosen)
    }
    const {COMPUTER,SILLY,SPENT,hear,tickedOf,pickPlace,pick}=this.art
    const {chosen,doing:previous}=this.live
    // The auxiliary terminal only fits next to a standing character. Use
    // that pose between jobs, never in place of foreground work or a letter.
    // The renderer can still have a recent result queued after the watcher
    // clears its signal. Finish showing it, then return to thinking.
    this.afterShell=undefined
    const terminal=doing.shell==='running' || this.live.ended || this.live.leftOn ||
      (doing.shell && previous.shell==='running')
    if (doing.act==='think' && terminal && !doing.helpers.length && !this.live.show &&
        !this.live.post.waiting.length &&
        !doing.mail?.some(m=>m.id>this.live.post.seen)) {
      if (doing.shell!=='running') this.afterShell=doing
      doing={...doing,act:'idle'}
    }
    const allowed=tickedOf(COMPUTER,chosen)
    const computer=COMPUTER.turns.indexOf(allowed[doing.computer%allowed.length] ?? allowed[0])
    if (previous.act!==doing.act || this.silly===undefined) {
      this.silly=pickPlace(SILLY,chosen,undefined,one=>!one.isAtDesk||doing.act!=='ponder')
    }
    if (doing.spent && !previous.spent) this.spent=pick(SPENT,chosen,this.spent)?.id
    hear(this.live,{...doing,computer,silly:this.silly,spent:doing.spent && {...doing.spent,how:this.spent??doing.spent.how}})
  }
  get resting(): Picture['resting'] {
    const {scene,doing,leftOn,ended}=this.live
    if (scene!=='idle' && scene!=='sleep') return
    // A wave during a nap keeps its seat. The side terminal needs the full
    // desk from the moment a job starts until the last pixel slides away.
    if (doing.act==='sleep') return 'sleep'
    return leftOn || ended || doing.shell==='running' ? 'terminal' : scene
  }
  get room(){
    if(this.separateCrew)return 0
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
    const {FRAMES_PER_TICK,tick,deliver,move,step}=this.art
    const {live,still}=this
    live.most=this.separateCrew?0:this.limit
    live.now=Date.now()
    if (++this.steps % FRAMES_PER_TICK === 0) tick(live,!still,this.room)
    deliver(live,this.room,still)
    move(live,this.room,still)
    step(live,still)
    // Final text and completion can arrive in one poll. Keep the opening
    // jump until the booklet is handed over, without freezing the helpers.
    if (live.scene==='done' && live.wanted==='done' && this.gestures.binding(this.steps,live.chosen)) {
      live.since=live.part=0
    }
    if (this.afterShell && !live.leftOn && !live.ended) this.update(this.afterShell)
    // A tap wakes the character to wave, never the underlying timer.
    if (live.doing.act==='sleep' && live.wanted==='idle' && !live.isLookingUp) live.wanted='sleep'
  }
  draw(terminal?:'blocks'|'quarters', separate=false, planted=false) {
    const {paint,greet,frame,stillTimeOf,timeOf,typing,dropOf,idleOf,stillOf,betweenOf}=this.art
    paint.isCoarse=!!terminal
    paint.isCoarsest=terminal==='quarters'
    const {live,still}=this
    greet(live,still)
    const shown=still&&live.shown ? {...live.shown,t:18}:live.shown
    let helpers=still?live.helpers.map(h=>({...h,age:60,isBlinking:false})):typing(live)
    // A helper walking between adjacent virtual slots must not appear half
    // on each side of a physical control. Keep the original walking pose.
    if (separate) helpers=helpers.map(h=>Number.isInteger(h.place)?h:{...h,place:Math.round(h.place)})
    return frame(live.scene,still?stillTimeOf(live):timeOf(live), live.computer, shown,
      {helpers,room:this.room,most:this.separateCrew?0:this.limit,tiny:live.tiny},
      // The desktop tween replaces the duck behind the composer on seat
      // changes. Wardrobe swaps and the terminal keep the original drop.
      planted && !live.isChanging ? 0 : dropOf(live),still?undefined:idleOf(live),!still&&live.lids.shut>0,still?stillOf(live):betweenOf(live))
  }
  click(x:number,y:number,separate=false) {
    this.art.press(this.live,this.room,{type:'down',button:'left',x:0,y:0,fine:{x:x/PER_COLUMN,y:y/PER_ROW}},()=>this.draw(undefined,separate))
  }
}
