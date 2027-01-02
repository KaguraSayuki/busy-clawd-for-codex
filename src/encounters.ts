import type {Doing, Encounter} from './types'

const duration={dispatch:1.72,peek:4,nuzzle:4,depart:2.22,rescue:1.86}
const sample={dispatch:.79,peek:2.21,nuzzle:1.74,depart:.64,rescue:1.14}
const final=(e:Encounter)=>e.kind!=='peek' && e.kind!=='dispatch'

// Rendering never sends a signal back to a job. Each desk owns a bounded
// queue. Event IDs stay monotone even when a guest hands work back instantly.
export class Encounters {
  private seen=0
  private round?:number
  private queue:Encounter[]=[]
  private current?:Encounter
  private start=0

  clear(){
    this.queue=[]
    this.current=undefined
  }

  update(d:Doing,enabled:boolean){
    const incoming=d.encounters?.filter(e=>e.id>this.seen) ?? []
    if(incoming.length)this.seen=incoming.at(-1)!.id
    if(d.round!==this.round) {
      this.clear()
      this.round=d.round
    }
    if(!enabled || d.question || d.timer || ['lost','spent','pause','stuck','compact'].includes(d.act)){
      this.clear()
      return
    }
    const valid=(e:Encounter)=>final(e) || (!d.nap && (e.guest===undefined || d.guests?.some(v=>v.id===e.guest)))
    if(this.current && !valid(this.current))this.current=undefined
    this.queue=this.queue.filter(valid)
    for(const event of incoming){
      if(!valid(event))continue
      if(final(event)){
        if(this.current && !final(this.current))this.current=undefined
        this.queue=this.queue.filter(final)
      }else if(event.kind==='peek'){
        if(this.current && final(this.current) || this.queue.some(final))continue
        this.queue=[]
        if(this.current?.kind==='dispatch')this.current=undefined
      }else if(this.queue.length || this.current)continue
      this.queue=[...this.queue.slice(-2),event]
    }
  }

  frame(step:number,still:boolean,busy:boolean){
    if(this.current && step-this.start>=duration[this.current.kind]*30)this.current=undefined
    if(busy){
      if(this.current && !final(this.current))this.current=undefined
      return
    }
    if(!this.current){
      this.current=this.queue.shift()
      this.start=step
    }
    const e=this.current
    if(e)return {...e,time:still?sample[e.kind]:(step-this.start)/30}
  }
}
