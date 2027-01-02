import type {Encounter} from '../../src/types'
import {Engine,idle} from '../../src/engine'
import {clawdPicture} from '../../src/desktop-art'
import {compose} from '../../src/stage'
import {teamOf,withTeams} from '../../src/crew'
import * as clawd from '../../src/clawd'
import type * as cloud from '../../src/cloud'

export type VisitScene=Encounter['kind']|'nap'
export const visits={
  dispatch:{name:'递委托单',duration:1.7,pose:.79,when:'确认启动外部 AI 任务'},
  nap:{name:'守着终端打盹',duration:4,pose:1.65,when:'对话本轮结束，后台任务仍在运行'},
  peek:{name:'探头偷看',duration:4,pose:2.21,when:'查询仍在运行的后台任务'},
  nuzzle:{name:'贴贴',duration:4,pose:1.74,when:'外援直接退出且返回码为零，或 Antigravity 确认任务完成'},
  rescue:{name:'送急救箱',duration:1.85,pose:1.14,when:'外援失败或超时'},
  depart:{name:'挥手离场',duration:2.2,pose:.64,when:'确认取消外援任务'}
}
export const visitNames=Object.keys(visits) as VisitScene[]
const cache=new Map<string,ReturnType<typeof compose>['parts'][]>()

export function sampleVisit(kind:VisitScene,step:number,halo:boolean){
  const key=kind+halo, width=kind==='dispatch'?143:88
  let shots=cache.get(key)
  if(!shots){
    shots=[]
    const view={width,height:64,zoom:1,gap:0}
    const actor=new Engine(clawd.NOBODY,{'idle/*':false,'silly/*':false},false,clawd as unknown as typeof cloud)
    actor.separateCrew=true
    const provider='dsh' as const
    const state=kind==='nap'?{...idle,act:'sleep' as const,nap:true,shell:'running' as const}:
      {...idle,act:'command' as const,task:'command' as const,persistent:halo,
        guests:kind==='dispatch'?[{id:10,provider,act:'command' as const}]:undefined,
        encounters:[{id:1,kind,provider,...(kind==='dispatch'&&{guest:10})}]}
    actor.update(state)
    teamOf(actor).update(state,0,{})
    if(kind==='nap')for(let f=0;f<110;f++)actor.advance()
    for(let f=0;f<Math.round(visits[kind].duration*30);f++){
      const lead={...clawdPicture(actor,false,halo,true),span:88}
      const pictures=withTeams([lead],[actor],view,5,halo,1000+f*1000/30)
      shots.push(compose(pictures,view).parts)
      actor.advance()
    }
    cache.set(key,shots)
  }
  return {badge:visits[kind].name,width,parts:shots[Math.min(step,shots.length-1)]}
}
