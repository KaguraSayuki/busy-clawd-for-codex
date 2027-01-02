import type { Activity, Member } from './types'
import type { Chosen } from './art/repertoire'
import { enabled, gestures } from './gestures'

export const INTERVAL=6000
export type Result='handin'|'fire'|'scroll'
export type Participant={
  member:Member
  look:number
  outcome?:Result
  start?:number
  offered?:boolean
  closed?:boolean
}

function roster(d:Activity):readonly Member[]{
  if(d.crew)return d.crew
  // Earlier workers know who is present, but not what they are doing.
  const entry=(id:number,state:Member['state']):Member=>({
    id,round:0,state,at:0,act:'think',task:null,computer:0,helpers:[],born:0
  })
  return [...d.helpers.map(id=>entry(id,'active')),
    ...(d.finished??[]).map(id=>entry(id,'finished')),
    ...(d.cut??[]).map(({id,how})=>entry(id,how))]
}

const key=(m:Member)=>m.id+'/'+m.round
const active=(p:Participant)=>p.member.state==='active' && !p.closed
const duration=(kind:Result)=>gestures[kind].duration*1000+300

// One queue per conversation. Keep outcomes until they have been on screen,
// even if the 2.5s pulse disappears or a helper gets another assignment.
export class Rotation {
  private members=new Map<string,Participant>()
  private ended=new Map<number,number>()
  private queue:Participant[]=[]
  private slots:Participant[]=[]
  private due?:number
  private cursor=0

  get count(){return new Set([...this.members.values()].map(p=>p.member.id)).size}
  get visible(){return this.slots as readonly Participant[]}
  get pending(){return Math.max(0,this.count-this.slots.length)}
  get hasResults(){return [...this.members.values()].some(p=>p.outcome)}

  update(d:Activity,choices:Chosen,receive:(p:Participant)=>void=()=>{},hidden=false){
    const visitors:Member[]=(d.guests??[]).map(({id,provider,act})=>({
      id,guest:provider,state:'active',act,task:act==='ponder'||act==='think'?null:act,
      computer:id%5,helpers:[],born:0,at:0,round:id
    }))
    const incoming=[...visitors,...roster(d)]
    const present=new Set(incoming.map(key))
    for(const [k,p] of this.members){
      if(!present.has(k)){
        if(!p.outcome || hidden)this.members.delete(k)
        else p.closed=true
      }
    }
    for(const m of incoming){
      const k=key(m)
      let p=this.members.get(k)
      const finish=m.state!=='active'
      if(m.round<=(this.ended.get(m.id)??-1) && !p)continue
      if(finish)this.ended.set(m.id,m.round)
      // Hidden host windows may suspend every timer. Settle exits in the
      // snapshot itself. A queued assistant on a visible desk is NOT hidden.
      if(m.state==='stopped' || hidden && finish){
        this.members.delete(k)
        continue
      }
      if(p && p.member.state!=='active')continue
      if(!p){
        const look=m.guest ? Math.max(0,visitors.indexOf(m))%5 : d.looks?.find(a=>a.id===m.id)?.look ?? (m.id+4)%5
        p={member:m,look}
        this.members.set(k,p)
        this.queue.push(p)
      }
      p.member=m
      p.closed=finish
      if(m.state==='failed')p.outcome='fire'
      else if(m.planDelivered!==undefined && !p.offered && enabled(choices,'scroll')){
        if(hidden)p.offered=true
        else p.outcome='scroll'
      }else if(finish && !p.outcome && !p.offered)p.outcome='handin'
      if(p.outcome && !enabled(choices,p.outcome))p.outcome=undefined
      if(finish && !p.outcome)this.members.delete(k)
      else receive(p)
    }
    // Recent round watermarks suppress repeated parent and child reports.
    while(this.ended.size>128)this.ended.delete(this.ended.keys().next().value!)
    this.queue=this.queue.filter(p=>this.has(p))
    if(!this.members.size){this.slots=[];this.due=undefined;this.cursor=0}
  }

  private has(p:Participant){return this.members.get(key(p.member))===p}

  private take(){
    const shown=new Set(this.slots.filter(p=>this.has(p)).map(p=>p.member.id))
    let first:Participant|undefined
    for(const p of this.queue){
      if(shown.has(p.member.id))continue
      if(!first || p.outcome && (!first.outcome || p.member.at<first.member.at))first=p
    }
    if(first)this.queue.splice(this.queue.indexOf(first),1)
    return first
  }

  frame(capacity:number,now:number){
    for(const p of this.slots){
      if(!this.has(p) || !p.outcome || p.start===undefined || now-p.start<duration(p.outcome))continue
      if(p.outcome==='scroll')p.offered=true
      p.outcome=p.start=undefined
      if(!active(p))this.members.delete(key(p.member))
    }
    // Replace a vacated seat in place. Never shift an entire row just
    // because the first assistant handed something in.
    for(let i=this.slots.length-1;i>=0;i--){
      if(this.has(this.slots[i]))continue
      const next=i<capacity?this.take():undefined
      if(next)this.slots[i]=next
      else{
        const last=this.slots.pop()!
        if(i<this.slots.length)this.slots[i]=last
      }
    }
    while(this.slots.length>capacity){
      const i=this.slots.findLastIndex(p=>!p.outcome)
      const [leaving]=this.slots.splice(i,1)
      leaving.start=undefined
      this.queue.unshift(leaving)
    }
    while(this.slots.length<capacity && this.queue.length){
      const next=this.take()
      if(!next)break
      this.slots.push(next)
    }
    if(!capacity || !this.queue.length)this.due=undefined
    else if(this.due===undefined)this.due=now+INTERVAL
    else if(now>=this.due){
      for(let n=0;n<this.slots.length;n++){
        const i=(this.cursor+n)%this.slots.length
        const old=this.slots[i]
        if(old.outcome)continue
        const next=this.take()
        if(!next)break
        this.slots[i]=next
        this.queue.push(old)
        this.cursor=(i+1)%this.slots.length
        this.due=now+INTERVAL
        break
      }
    }
    for(const p of this.slots)if(p.outcome)p.start??=now
    return this.visible
  }
}

export function resultFrame(p:Participant,now:number,still:boolean){
  const kind=p.outcome
  if(!kind || p.start===undefined)return
  return {kind,time:still?gestures[kind].pose:Math.max(0,(now-p.start-200)/1000)}
}
