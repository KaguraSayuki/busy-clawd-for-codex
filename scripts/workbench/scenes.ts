import { Engine, idle } from '../../src/engine'
import * as clawd from '../../src/clawd'
import type * as cloud from '../../src/cloud'
import { gestures,type Gesture,type GestureFrame } from '../../src/gestures'
import { gesturePicture } from '../../src/gesture-art'
import { compose,type Picture } from '../../src/stage'
import { clawdPicture } from '../../src/desktop-art'

const driver=clawd as unknown as typeof cloud
const crab=()=>new Engine(clawd.NOBODY,{'idle/*':false,'silly/*':false},false,driver)
const lead=crab(), team=crab()
team.update({...idle,act:'team',born:3,helpers:[1,2,3]})
for(let j=0;j<100;j++)team.advance()
const crew=team.draw(undefined,true)
const paper=crab()
paper.update({...idle,act:'compact',persistent:true,isCompacted:true})
export const duration=(id:Gesture)=>id==='mcp'?8.4:id==='stack'?8.6:
  gestures[id].duration*(['repair','toaster'].includes(id)?2:1)
export const frames=(id:Gesture)=>Math.round(duration(id)*30)
export function sample(kind:Gesture,step:number,halo:boolean,thumb=false) {
  let t=step/30
  const f:GestureFrame={kind,time:t}
  const clock=gestures[kind]
  let badge=clock.name
  if(kind==='mcp'){
    // One real insert, then one example with only a terminal event.
    f.link=t<3.9?'running':t<6.3?'completed':'failed'
    f.count=thumb || (t>=1.8 && t<6.3) ? 3:1
    if(f.link==='completed')f.time=t-3.9
    if(f.link==='failed')f.time=t-6.3
    badge=f.link==='completed'?'成功 · 光点回传':f.link==='failed'?'失败 · 接头弹出':
      f.count>1?'并行调用 · 三路信号':t<.72?'开始调用 · 插入接头':'等待工具返回'
  }
  if(kind==='toaster'||kind==='repair'){
    const second=t>=clock.duration || thumb
    if(second) {
      f.phase=kind==='toaster'?'ready':'fixed'
      f.time=t%clock.duration
    }
    badge=kind==='toaster'?(second?'整批命令成功':'后台执行'):(second?'重新收到输出':'回复流遇到错误')
  }
  if(kind==='stack'){
    f.count=thumb?3:t<1?1:t<2?2:3
    badge=['','约 50%','约 75%','约 90%'][f.count]
    if(!thumb && t>=4.1){f.phase='fall';f.time=t-4.1;badge='开始压缩'}
  }
  if(kind==='sand'){
    f.progress=Math.min(1,t/clock.duration)
    badge='定时等待 · 加速演示'
  }
  if(kind==='candy')badge='已读'
  const actor=kind==='deal'&&!thumb ? team:lead
  actor.steps=step
  let pic:Picture
  if(kind==='stack'&&t>=4.6){
    paper.steps=step-138
    pic=clawdPicture(paper,false,halo)
    badge='压缩结束'
  }else pic=gesturePicture(actor,f,halo,actor===team?crew:[])
  const width=kind==='candy'?48:88+pic.room*38
  return {badge,width,parts:compose([pic],{width,height:64,zoom:1,gap:0}).parts}
}
