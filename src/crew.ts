import type { Activity, Member } from './types'
import type { Engine } from './engine'
import type { Chosen } from './art/repertoire'
import type { Picture, Viewport } from './stage'
import { enabled, gestures, Gestures } from './gestures'
import { Reactions } from './reactions'
import { planTeams, type Allocation } from './team-layout'
import { monitor } from './team-monitor'
import { Rotation, resultFrame, type Participant } from './rotation'
import { drawMini, MiniMotion } from './mini-art'
import type { MiniFrame } from './mini-props'
import { HEIGHT, WIDTH } from './art/pixels'

// Directors follow the person, not the physical seat. Unseen transients
// never resume after rotation. A running operation is still a live pose.
export class Assistant {
  private gestures=new Gestures()
  private reactions=new Reactions()
  private waved=-Infinity
  private lastStep=-Infinity
  private start=0
  private last?:Member

  wave(step:number){this.waved=step}

  update(m:Member,step:number,choices:Chosen,hidden:boolean){
    if(!this.last || m.act!==this.last.act || m.focus!==this.last.focus)this.start=step
    const own={...m,planDelivered:undefined,
      tiny:m.helpers.map(id=>({id,of:m.id}))}
    this.gestures.update(own,step,choices,true)
    this.reactions.update(m,step)
    this.last=m
    if(hidden)this.forget()
  }

  private forget(){
    this.gestures.clear()
    if(this.last?.act!=='compact')this.reactions.clear()
    this.waved=-Infinity
  }

  frame(p:Participant,step:number,now:number,still:boolean,choices:Chosen,halo:boolean):MiniFrame{
    if(this.lastStep>=0 && step-this.lastStep>1)this.forget()
    this.lastStep=step
    const m=p.member
    const outcome=resultFrame(p,now,still)
    if(outcome && enabled(choices,outcome.kind))return outcome
    if(!still && step-this.waved<36)return {kind:'wave',time:(step-this.waved)/30}
    const reaction=this.reactions.frame(step,still)
    const gesture=this.gestures.frame(step,still,choices,halo,now)
    if(reaction && !(gesture?.phase==='fall' && reaction.kind==='fold'))return reaction
    if(gesture && gesture.kind!=='candy' && !(p.offered && (gesture.kind==='bind' || gesture.kind==='blueprint')))
      return {...gesture,kind:gesture.kind}
    const t=(step-this.start)/30
    const loop=(kind:keyof typeof gestures):number=>still?gestures[kind].pose:t%gestures[kind].duration
    if(m.question && enabled(choices,'bell'))return {kind:'bell',time:loop('bell')}
    if(m.act==='sleep')return {kind:'nap',time:still?0:t}
    if(m.mcp?.state==='running' && enabled(choices,'mcp')){
      return {kind:'mcp',time:still?1.1:t,link:'running',count:m.mcp.count}
    }
    if(m.focus && enabled(choices,m.focus) && m.focus!=='bind' && m.focus!=='note'){
      return {kind:m.focus,time:loop(m.focus)}
    }
    if(m.act==='stuck' && enabled(choices,'repair'))return {kind:'repair',time:loop('repair')}
    const quiet=['pause','spent','lost','idle'].includes(m.act)
    return {kind:quiet?'quiet':'terminal',time:still?0:t+m.id*.41}
  }
}

export class Crew {
  readonly rotation=new Rotation()
  private players=new WeakMap<Participant,Assistant>()
  private motions:MiniMotion[]=[]
  private inScreen=false
  private wasVisible=new Set<Participant>()
  private started=false
  private hidden=false

  update(d:Activity,step:number,choices:Chosen,hidden=false){
    this.hidden=hidden
    this.rotation.update(d,choices,p=>{
      let player=this.players.get(p)
      if(!player)this.players.set(p,player=new Assistant())
      player.update(p.member,step,choices,hidden || this.started && !this.wasVisible.has(p))
    },hidden)
    if(!this.rotation.count){
      this.motions=[]
      this.inScreen=this.started=false
      this.wasVisible.clear()
    }
  }

  wave(index:number,step:number){
    const p=this.rotation.visible[index]
    if(p)this.players.get(p)?.wave(step)
  }

  paint(picture:Picture,allocation:Allocation,engine:Engine,now:number,halo:boolean,headroom:number){
    const count=allocation.near+allocation.away
    this.inScreen=count===0 && this.rotation.count>0
    const list=this.rotation.frame(this.inScreen?1:count,now)
    this.started=true
    this.wasVisible=new Set(list)
    this.motions.length=list.length
    const slots=list.map((p,i)=>{
      const m=p.member
      const show=halo && !!m.persistent
      const player=this.players.get(p)!
      const frame=player.frame(p,engine.steps,now,engine.still,engine.live.chosen,show)
      const art=drawMini({id:m.id,look:engine.live.wants.minis[p.look]??{},halo:show,
        sleep:m.act==='sleep',nested:m.helpers[0],leader:m.of,still:engine.still},frame)
      return (this.motions[i]??=new MiniMotion()).frame(p,frame.kind,art,engine.steps,engine.still||this.hidden)
    })
    const glass=monitor(picture,this.inScreen?slots[0]:undefined,this.rotation.pending,headroom)
    this.hidden=false
    return {...picture,team:{...allocation,slots:this.inScreen?[]:slots,monitor:glass}}
  }

  get onScreen(){return this.inScreen}
}

const teams=new WeakMap<Engine,Crew>()
export function teamOf(actor:Engine){
  let crew=teams.get(actor)
  if(!crew)teams.set(actor,crew=new Crew())
  return crew
}

// The terminal and cloud skins still use the upstream cast and coordinates.
// Only Clawd's native desktop has a separate stage for each small actor.
export function withTeams(pictures:Picture[],engines:Engine[],view:Viewport,limit:number,halo:boolean,now=Date.now()){
  const crews=engines.map(teamOf)
  const demand=crews.map(c=>Math.min(c.rotation.count,limit))
  if(!demand.some(Boolean))return pictures
  const reserved=pictures.map((p,i)=>demand[i]?{...p,span:WIDTH-8}:p)
  const seats=planTeams(reserved,demand,view)
  const headroom=Math.max(0,view.height/view.zoom-HEIGHT)
  return reserved.map((p,i)=>crews[i].paint(p,seats[i],engines[i],now,halo,headroom))
}

export function drawn(p:Picture){
  return p.team?p.team.slots.length+Number(!p.team.slots.length && !!p.team.monitor):p.room
}
