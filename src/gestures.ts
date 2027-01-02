import type { Doing, McpSignal } from './types'
import type { Chosen } from './art/repertoire'

// Durations in seconds. The pose is also the still-motion thumbnail.
function scene(name:string, duration:number, pose:number, when:string) {
  return {name,duration,pose,when}
}
const desk = {
  bell:scene('等你拍板',2.2,.75,'发来选择题或需要你补充信息'),
  book:scene('翻书速读',2.6,1.15,'读取文件'),
  lens:scene('大侦探',2.85,1.56,'在本地搜索内容'),
  drawer:scene('文件柜',2.45,1.2,'列出目录'),
  photo:scene('鉴赏家',3.2,2.34,'查看图片'),
  globe:scene('拨动地球',3.2,1.4,'搜索或浏览网页'),
  cursor:scene('鼠标拔河',3.4,1.78,'使用桌面或浏览器操作工具'),
  tailor:scene('代码裁缝',3,1.57,'编辑文件或应用补丁'),
  note:scene('进度便签',1.9,1.05,'中途汇报进展'),
  bind:scene('装订报告',2.15,1.48,'最终答复'),
  mcp:scene('MCP 接线员',2.1,1.25,'调用没有专属动作的 MCP 工具'),
  toaster:scene('终端烤面包机',2.45,1.13,'后台命令开始或整批成功'),
  repair:scene('网络维修工',2.65,1.45,'回复流出错后尝试恢复'),
  stack:scene('上下文纸堆',3.6,2.14,'估算上下文占用达到 50%、75% 或 90%'),
  deal:scene('分发任务',2.6,1.36,'短时间内多只助手加入'),
  handin:scene('交作业',2.45,1.23,'助手明确完成'),
  nest:scene('套娃办公',2.75,1.66,'助手也有了助手'),
  inbox:scene('收件箱爆满',2.55,1.52,'短时间内收到多封代理来信'),
  watch:scene('等小助手',2.65,1.15,'明确调用等待子代理的工具'),
  fire:scene('救火队长',2.75,1.29,'助手执行失败'),
  run:scene('莫比乌斯跑步机',4.4,2.1,'Persistent 长时间思考且开启光环'),
  pillow:scene('以环为枕',3.5,1.86,'Persistent 定时休眠且开启光环'),
  sand:scene('时间过得好慢',3.6,1.8,'Persistent 定时等待至少一分钟'),
  alarm:scene('起床困难户',2.45,1.2,'定时休眠到点或收到计时结果'),
  fan:scene('永动机过热',3.35,1.73,'Persistent 持续工作时的趣味动作'),
  candy:scene('摘红点',.8,.47,'收到同一轮回复的已读回执'),
}
// The blueprint and scroll are the native Plan variants of progress and
// final writing. Keep the same two preference keys and flipbook entries.
export type Gesture = keyof typeof desk
export const gestures = {
  ...desk,
  blueprint:scene('绘制蓝图',7.2,2.62,'在原生计划模式中构思'),
  scroll:scene('递交蓝图',2.6,2.08,'正式提交本轮方案'),
}
type Pose = keyof typeof gestures
export type GestureFrame = {
  kind: Pose
  time: number
  phase?: 'ready' | 'fixed' | 'fall'
  // Last visible point on the paper when a live drawing becomes a scroll.
  draftAt?: number
  count?: number
  link?: McpSignal['state']
  // Playback fraction of a confirmed timed wait, not progress of a job.
  progress?: number
}
export const actions = Object.keys(desk) as Gesture[]
export const gestureChoices = {
  id:'desk', title:'Clawd 的桌边动作', when:'', mayBeNone:true,
  turns:actions.map(id=>{
    const variant=id==='note'?gestures.blueprint:id==='bind'?gestures.scroll:undefined
    return {id,name:gestures[id].name+(variant?' / '+variant.name:'')}
  })
}
export const enabled = (choices:Chosen,id:Pose) => {
  const key=id==='blueprint'?'note':id==='scroll'?'bind':id
  return choices['desk/'+key] ?? choices['desk/*'] ?? true
}
const FPS=30
const clipFrames=(id:Pose)=>Math.ceil(gestures[id].duration*FPS)
type Clip = Omit<GestureFrame,'time'> & {start:number}

// One director per seat. Bursts coalesce to a single follow-up rather than
// replaying a whole turn after the work (or window) is gone.
export class Gestures {
  private last?: Doing
  private current?: Clip
  private next?: Clip
  private quiet=0
  private turn=0
  private added:number[]=[]
  private letters:number[]=[]
  private seenMail=0
  private sleeping=0
  private lastFan=0
  private lastRun=0
  private pile=false
  private waitStart=0
  private cable?:{start:number;resultAt?:number}
  private drawn=0
  private penDown?:number
  private seenDelivery=-1
  private delivery?:'pending'|'shown'

  binding(step:number, choices:Chosen){
    const clip=this.current
    return !!clip && (clip.kind==='bind'||clip.kind==='scroll') &&
      step-clip.start<clipFrames(clip.kind) && enabled(choices,clip.kind)
  }

  private liftPen(step:number){
    if(this.penDown===undefined)return
    this.drawn+=Math.max(0,step-this.penDown)
    this.penDown=undefined
  }

  clear(){
    this.current=this.next=undefined
    this.cable=undefined
    this.penDown=undefined
    if(this.delivery==='pending')this.delivery=undefined
    this.added=[]
    this.letters=[]
    this.pile=false
  }
  read(step:number){
    this.clear()
    this.current={kind:'candy',start:step}
  }
  update(d:Doing, step:number, choices:Chosen,followWork=false) {
    let prev=this.last
    this.last=d
    if (!prev || prev.computer!==d.computer || prev.round!==d.round) {
      this.clear()
      this.drawn=0
      this.delivery=undefined
      this.turn=this.quiet=this.lastFan=this.lastRun=step
      this.seenMail=0
      prev=undefined
    }
    const play=(kind:Pose, extra:Pick<Clip,'count'|'phase'|'draftAt'>={},force=false)=>{
      if (!enabled(choices,kind)) return
      const clip={kind,start:step,...extra}
      if (force || !this.current || step-this.current.start>=clipFrames(this.current.kind)) {
        this.current=clip
        this.next=undefined
      } else if(this.current.kind!==kind) this.next=clip
    }
    if (d.act!==prev?.act || d.mcp?.id!==prev?.mcp?.id) this.quiet=step
    if (d.act==='sleep' && (prev?.act!=='sleep' || prev.timer?.from!==d.timer?.from)) this.sleeping=step
    if (d.waiting && !prev?.waiting) this.waitStart=step
    const thinking=d.act==='think'||d.act==='ponder'
    const free=!d.question && !d.waiting && d.shell!=='running' && d.mcp?.state!=='running'
    // The final item may precede done, arrive with it, or share the desk
    // with busy helpers. Only the main's own delivery can start this clip.
    const canOffer=free && (d.act==='done'||d.act==='reply'||thinking||
      (d.act==='team' && d.helpers.length>0))
    if(d.planDelivered!==undefined && d.planDelivered>this.seenDelivery){
      this.seenDelivery=d.planDelivered
      // A foreground tool may still own the desk. Defer only when we
      // can tie the event to a specific native Plan round.
      if(!this.delivery && d.plan!==false && (canOffer || (d.plan && d.round!==undefined)))
        this.delivery='pending'
    }
    if(this.delivery==='pending' && canOffer){
      this.delivery='shown'
      const draftAt=this.penDown===undefined?undefined:(this.drawn/FPS)%gestures.blueprint.duration
      this.clear()
      play('scroll',{draftAt})
      return
    }
    if(!thinking || !free || !d.plan)this.liftPen(step)
    if(this.current?.kind==='scroll'){
      if(canOffer && step-this.current.start<clipFrames('scroll'))return
      this.clear()
    }
    // A second tool can start before the first clip has played out. Once
    // the watcher moves on, never pull an obsolete prop out of the queue.
    if((followWork || d.plan) && prev){
      const stale=(clip?:Clip)=>!!clip && (
        (clip.kind===prev.focus && d.focus!==prev.focus) ||
        (clip.kind==='bell' && !d.question) ||
        (clip.kind==='toaster' && !clip.phase && d.shell!=='running'))
      if(stale(this.current))this.current=undefined
      if(stale(this.next))this.next=undefined
    }
    if (d.act==='compact') {
      if (!d.isCompacted && prev?.act==='compact' && this.current?.phase==='fall') return
      this.clear()
      if (!d.isCompacted && prev?.stack && prev.act!=='compact') play('stack',{count:prev.stack,phase:'fall'})
      return
    }
    if (d.act==='done') {
      if (prev?.act!=='done' && this.current?.kind!=='bind') {
        this.clear()
        if (d.focus==='bind' && !this.delivery) play('bind')
      }
      return
    }
    if (['pause','lost','idle','spent','sleep'].includes(d.act)) {
      if (this.current?.kind!=='candy' || d.act!=='idle') this.clear()
      return
    }
    if (d.question && !prev?.question) {
      this.clear()
      play('bell')
      return
    }
    if (d.act==='stuck') {
      this.cable=undefined
      if (prev?.act!=='stuck') play('repair',{},true)
      return
    }
    if (this.current?.phase==='fall') this.clear()
    const link=d.mcp
    if (!link || d.question || !enabled(choices,'mcp'))this.cable=undefined
    else if (link.state==='running'){
      // Adding or removing a port never makes him plug the cable in again.
      if (!this.cable || this.cable.resultAt!==undefined)this.cable={start:step}
    } else if (link.id!==prev?.mcp?.id){
      // Finish the short insertion already on screen. For a result-only
      // record start connected, without inventing a period of waiting.
      const contact=Math.ceil(.85*FPS)
      const start=this.cable && prev?.mcp?.state==='running' ? this.cable.start : step-contact
      // A burst of terminal records may span several polls. Let the
      // returning spark or the spring finish, even if the port count grows.
      if(prev?.mcp?.state!==link.state || this.cable?.resultAt===undefined || step-this.cable.resultAt>1.6*FPS)
        this.cable={start,resultAt:Math.max(step,start+contact)}
    }
    if (this.cable && link?.id!==prev?.mcp?.id && this.current &&
        ['fan','run','stack','note'].includes(this.current.kind)){
      this.current=this.next=undefined
    }
    if (prev?.act==='sleep' && d.persistent && (d.wake!==prev.wake ||
        (prev.timer && Date.now()>=prev.timer.until))) play('alarm',{},true)
    if (prev && d.recovered && d.recovered!==prev.recovered) play('repair',{phase:'fixed'},true)
    if (d.shell==='running' && prev?.shell!=='running') play('toaster')
    if (prev?.shell==='running' && d.shell==='completed') play('toaster',{phase:'ready'},true)
    if (d.shell==='failed'||d.shell==='stopped') {
      if (this.current?.kind==='toaster') this.clear()
      else if (this.next?.kind==='toaster') this.next=undefined
    }

    // A status refresh, a hidden helper or a timeout alone is not a hand-in.
    if (prev) {
      if (d.cut?.some(c=>c.how==='failed' && prev!.helpers.includes(c.id))) play('fire',{},true)
      else if (d.finished?.some(id=>prev!.helpers.includes(id))) play('handin')
      if (d.tiny?.some(c=>!prev!.tiny?.some(p=>p.id===c.id))) play('nest')
    }
    this.added=this.added.filter(s=>step-s<2*FPS)
    this.letters=this.letters.filter(s=>step-s<2*FPS)
    for(const id of d.helpers) if (!prev?.helpers.includes(id)) this.added.push(step)
    if(this.added.length>=2 && d.helpers.length>=2){
      play('deal',{count:Math.min(5,this.added.length)})
      this.added=[]
    }
    for (const m of d.mail??[]) {
      if(m.id>this.seenMail && m.way==='in') this.letters.push(step)
      this.seenMail=Math.max(m.id,this.seenMail)
    }
    if(this.letters.length>=2){
      play('inbox',{count:Math.min(4,this.letters.length)},true)
      this.letters=[]
    }
    if(d.stack!==prev?.stack) this.pile=!!d.stack
    if(d.focus && d.focus!==prev?.focus && !d.question && !(this.delivery && d.focus==='bind'))
      play(d.focus,{},d.focus==='bind')
  }

  frame(step:number,still:boolean,choices:Chosen,halo:boolean,now=Date.now()):GestureFrame|undefined {
    const d=this.last
    if (!d) return
    this.liftPen(step)
    let clip=this.current
    const thinking=d.act==='think' || d.act==='ponder'
    const drafting=thinking && d.plan && !this.delivery && enabled(choices,'blueprint')
    const interrupt=clip && ((!halo && clip.kind==='run') ||
      (drafting && ['run','fan','stack'].includes(clip.kind) && clip.phase!=='fall'))
    if (clip && (interrupt || step-clip.start>=clipFrames(clip.kind) || !enabled(choices,clip.kind))) {
      clip=this.current=this.next && step-this.next.start<4*FPS && enabled(choices,this.next.kind)
        ? {...this.next,start:step}:undefined
      this.next=undefined
    }
    const pose=(kind:Pose,age:number,extra:Partial<GestureFrame>={}):GestureFrame|undefined=>{
      if(!enabled(choices,kind))return
      return {kind,time:still ? gestures[kind].pose : (age/FPS)%gestures[kind].duration,...extra}
    }
    if (clip){
      if (clip.phase==='fall' && step-clip.start>=15) return
      const {kind,start,...extra}=clip
      return pose(kind,step-start,extra)
    }
    if(d.act==='sleep' && d.timer && d.persistent) {
      const ms=d.timer.until-d.timer.from
      const progress=still ? .5 : Math.max(0,Math.min(1,(now-d.timer.from)/ms))
      const age=step-this.sleeping
      if(ms>=60000 && enabled(choices,'sand') && (age>90 || !halo || !enabled(choices,'pillow')))
        return pose('sand',age,{progress})
      // Once settled, keep breathing and snoring without lowering the ring again.
      if(halo && enabled(choices,'pillow')) return pose('pillow',age,still ? {} : {time:age/FPS})
      return
    }
    if (this.cable && d.mcp && !d.question && enabled(choices,'mcp')){
      const {start,resultAt}=this.cable
      const arrived=resultAt!==undefined && (step>=resultAt || still)
      if (arrived && step-resultAt>=clipFrames('mcp'))this.cable=undefined
      else return {kind:'mcp',link:arrived?d.mcp.state:'running',count:d.mcp.count,
        time:still ? (d.mcp.state==='failed' ? .6 : gestures.mcp.pose) : (step-(arrived?resultAt:start))/FPS}
    }
    if (d.question || !['think','ponder','command','team'].includes(d.act)) return
    // A live wait is a pose, never a clip queued for after its result.
    if (d.waiting) return pose('watch',step-this.waitStart)
    if (d.shell==='running') return
    // A sustained pose has no place in the clip queue. Stop the drawing
    // clock while a real tool, a question or a foreground gesture owns it.
    if(drafting && d.mcp?.state!=='running'){
      if(!still)this.penDown=step
      return pose('blueprint',this.drawn)
    }
    if (!still && d.persistent) {
      if (halo && thinking && step-this.quiet>=12*FPS && step-this.lastRun>=12*FPS &&
          enabled(choices,'run')) {
        this.lastRun=step+40*FPS
        this.current={kind:'run',start:step}
        return pose('run',0)
      }
      if (step-this.turn>=45*FPS && step-this.lastFan>=45*FPS && enabled(choices,'fan')) {
        this.lastFan=step+35*FPS
        this.current={kind:'fan',start:step}
        return pose('fan',0)
      }
    }
    if (d.stack && this.pile && enabled(choices,'stack')) {
      this.pile=false
      this.current={kind:'stack',count:d.stack,start:step}
      return pose('stack',0,{count:d.stack})
    }
  }
}
