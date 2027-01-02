import type { Doing, Everyone, Look, Step } from './types'
import { Engine, demoAt, labels, idle } from './engine'
import { compose, locate, type Layout, type Picture, type Viewport } from './stage'
import { clawdPicture } from './desktop-art'
import { DeskMotion } from './desktop-motion'
import { RowMotion } from './row-motion'
import { drawn, teamOf, withTeams } from './crew'
import { enabled, gestureChoices, gestures } from './gestures'
import { chinese } from './zh'
import { type Part, HEIGHT, HELPER_WIDTH } from './art/pixels'
import { FRAME_MS } from './art/motion'
import { type Kind } from './art/repertoire'
import { DAYS, clockOf, whenText, MOST_ENTRIES } from './art/schedule'
import * as cloud from './cloud'
import * as original from './clawd'

declare global {
  interface Window {
    webkit?: { messageHandlers:{busy:{postMessage:(o:object)=>void}} }
    updateDoing:(d:Doing,hidden?:boolean)=>void
    resizeCrew:(size:Viewport)=>void
    setParallel:(value:boolean)=>void
    showSettings:(open:boolean)=>void
    busyPrefs?:string
  }
}
const get=(id:string)=>document.getElementById(id)!
const canvas=get('actor') as HTMLCanvasElement
const native=!!window.webkit?.messageHandlers?.busy
const localise=(value:string)=>native ? chinese(value) : value
if(native){
  document.documentElement.lang='zh-CN'
  get('close').textContent='完成'
  get('status').textContent=chinese(labels.idle)
  get('actor').setAttribute('aria-label','Codex 动画伙伴')
  document.querySelector('nav')!.setAttribute('aria-label','设置')
}
const live=document.body.hasAttribute('data-live') && location.hostname==='127.0.0.1'
const post=(value:object)=>window.webkit?.messageHandlers.busy.postMessage(value)
const key='busy-clawd-for-codex'
function readPrefs(){
  try {return JSON.parse(window.busyPrefs??localStorage.getItem(key)??'{}')??{}}
  catch{return {}}
}
const raw=readPrefs()
// The Clawd renderer also understands additional Claude-specific states.
// Both drivers own their mutable drawing state and share the Codex event subset.
const clawd = original as unknown as typeof cloud
const characters=['Clawd','Blue cloud','Peach cloud']
const initial=native ? (['cloud','peach'].includes(raw.character) ? raw.character : 'clawd') : 'cloud'
let art=initial==='clawd'?clawd:cloud
const prefs={
  character:initial as 'clawd'|'cloud'|'peach',
  everyone:art.everyoneFrom(raw.everyone??(native?art.NOBODY:cloud.CREWS.classic)), stars:art.favouritesFrom(raw.stars),
  limit:Number.isInteger(raw.limit)&&raw.limit>=0&&raw.limit<=5?raw.limit:5,
  autoFit:raw.autoFit??(raw.limit===undefined || raw.limit===5),
  parallel:raw.parallel!==false,
  halo:raw.halo!==false,
  visitors:raw.visitors!==false,
  choices:art.chosenFrom(raw.choices), table:art.timetableFrom(raw.table),
  motion:['always','still'].includes(raw.motion)?raw.motion:'system'
}
const current=()=>art.wearsAt(prefs.table,Date.now()).everyone??prefs.everyone
let engine=new Engine(current(),prefs.choices,native||live,art)
let seats=new Map<number,Engine>()
const motion=new WeakMap<Engine,DeskMotion>()
type Actor={engine:Engine;unread:boolean;until?:number;finishing?:boolean}
let actors:Actor[]=[{engine,unread:false}]
let viewport:Viewport={width:736,height:128,gap:192,zoom:2}
let layout:Layout|undefined
let rowMotion=new RowMotion()
let latest:Doing|undefined
function changeCharacter(i:number){
  prefs.character=i===0?'clawd':i===1?'cloud':'peach'
  const next=i===0?clawd:cloud
  if(art!==next){
    art=next
    engine=new Engine(current(),prefs.choices,false,art)
    seats.clear()
    actors=[{engine,unread:false}]
    if(latest)sync(latest)
  }
  last='';bounds=''
  save()
  render()
  panel(true)
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function configure(actor:Engine){
  actor.live.wants=current()
  actor.live.chosen=prefs.choices
  actor.limit=prefs.limit
  actor.visitors=prefs.visitors
  actor.separateCrew=native && art===clawd
  actor.still=prefs.motion==='still'||(prefs.motion==='system'&&reduced.matches)
}
function apply(){for(const {engine} of actors)configure(engine)}
reduced.addEventListener('change',apply)
apply()
setInterval(apply,15000)
function save(){
  apply()
  const json=JSON.stringify(prefs)
  try {localStorage.setItem(key,json)} catch { /* Native host retains a copy. */ }
  post({prefs:json})
}
// Map only the cloud inks. Screens, activity colours and clothing keep their contrast.
const sunset: Record<string,string> = {
  '#d4d8ff':'#ffe0ba','#acaeff':'#ffbb8c','#819fff':'#fa9867','#607ff9':'#ef764b',
  '#4964f5':'#d65940','#343fca':'#932d32','#3d52df':'#a3372e','#4155ff':'#a83a35'
}
function draw(c:HTMLCanvasElement, parts:readonly Part[],width:number,height:number,dx=0,dy=0,scale=4){
  if(c.width!==width*scale||c.height!==height*scale){c.width=width*scale;c.height=height*scale}
  const ctx=c.getContext('2d')!
  ctx.clearRect(0,0,c.width,c.height)
  for(const [x,y,w,h,color] of parts){
    ctx.fillStyle=prefs.character==='peach' ? (sunset[color] ?? color) : color
    const left=Math.round((x+dx)*scale),top=Math.round((y+dy)*scale)
    ctx.fillRect(left,top,Math.round((x+dx+w)*scale)-left,Math.round((y+dy+h)*scale)-top)
  }
}
let last='',bounds='',width=0
function render(instant=false){
  if(native){
    if(actors.some(a=>a.until || a.finishing))actors=actors.filter(a=>
      (!a.until || a.until>Date.now()) && (!a.finishing || prefs.limit && teamOf(a.engine).rotation.hasResults))
    const engines=actors.map(a=>a.engine)
    const frames=actors.map(({engine,unread}):Picture=>{
      engine.advance()
      if(art===clawd){
        let desk=motion.get(engine)
        if(!desk)motion.set(engine,desk=new DeskMotion())
        const picture=clawdPicture(engine,unread,prefs.halo,true)
        return desk.frame(picture,engine.steps,instant || engine.still || !!engine.live.arriving || !!engine.live.isChanging)
      }
      return {parts:engine.draw(undefined,true),room:engine.room,unread}
    })
    const pictures=art===clawd?withTeams(frames,engines,viewport,prefs.autoFit?Infinity:prefs.limit,prefs.halo):frames
    const hash=JSON.stringify(pictures)
    if(last===hash && !rowMotion.moving)return
    last=hash
    layout=rowMotion.frame(pictures,engines,viewport,
      instant || art!==clawd || actors.some(a=>a.engine.still))
    const scene=compose(pictures,viewport,layout)
    draw(canvas,scene.parts,viewport.width,viewport.height,0,0,2)
    const info={hits:scene.hits,helpers:pictures.reduce((n,p)=>n+drawn(p),0),mains:actors.length,halos:scene.halos}
    const signature=JSON.stringify(info)
    if(bounds!==signature){bounds=signature;post(info)}
    return
  }
  engine.advance()
  const extra=art===clawd?16:0
  const parts=extra?clawdPicture(engine,false,prefs.halo).parts:engine.draw()
  const hash=JSON.stringify(parts)
  if(last===hash&&width===engine.width)return
  last=hash
  draw(canvas,parts,engine.width,HEIGHT+extra,0,extra)
  width=engine.width
}
window.resizeCrew=size=>{
  viewport=size
  rowMotion=new RowMotion()
  layout=undefined
  last=bounds=''
  render()
}
function sync(d:Doing,hidden=false){
  const {desks,readSeats,...single}=d
  const old=actors
  const group=native && prefs.parallel && desks?.length ? desks : [{...single,seat:0,unread:false}]
  const next=new Map<number,Engine>()
  actors=group.map(state=>{
    const actor=seats.get(state.seat) ??
      (next.size===0 && (seats.size===0 || seats.has(0) || state.seat===0)
        ? engine : new Engine(current(),prefs.choices,false,art))
    next.set(state.seat,actor)
    configure(actor)
    if(actor.separateCrew)teamOf(actor).update(prefs.visitors?state:{...state,guests:undefined},actor.steps,prefs.choices,hidden || !prefs.limit)
    actor.update(state)
    // WebKit can suspend timers in a hidden Space. Settle crew changes here
    // so returning to Codex never replays an old group of departing helpers.
    if(native && hidden){
      actor.gestures.clear()
      actor.encounters.clear()
      if(state.act!=='compact')actor.reactions.clear()
      const expected=actor.separateCrew?0:Math.min(actor.limit,state.helpers.length)
      for(let i=0;i<150&&actor.room!==expected;i++)actor.advance()
    }
    return {engine:actor,unread:state.unread===true}
  })
  engine=actors[0].engine
  // A conversation can disappear from the watcher before its last helper's
  // turn at the desk. Keep just that owner's results, without a stale dot,
  // and let the last one retire the extra desk. Never resurrect an archive.
  if(native && art===clawd && prefs.parallel && !hidden && prefs.limit){
    for(const [index,a] of old.entries()){
      const crew=teamOf(a.engine)
      if(!crew.rotation.hasResults || actors.some(b=>b.engine===a.engine))continue
      if(!a.finishing){
        crew.update(idle,a.engine.steps,prefs.choices)
        a.engine.update(idle)
      }
      actors.splice(index,0,{engine:a.engine,unread:false,finishing:true})
    }
  }
  // A read of the last reply should leave one idle crab. When other desks
  // remain, retain only that exiting seat for the short catch-and-bite.
  if(native && art===clawd && prefs.parallel && !hidden && enabled(prefs.choices,'candy')){
    const now=Date.now()
    const exits=new Set(readSeats?.map(seat=>seats.get(seat)))
    for(const [index,a] of old.entries()){
      if(a.engine.still) continue
      const occupied=actors.find(b=>b.engine===a.engine)
      if (a.unread && exits.has(a.engine)) {
        const eater=occupied?.engine ?? (next.has(0) ? engine : a.engine)
        eater.gestures.read(eater.steps)
        if(!occupied && !next.has(0)) actors.splice(index,0,{engine:eater,unread:false,until:now+gestures.candy.duration*1000})
      }else if(a.until && a.until>now && !occupied && !next.has(0)) actors.splice(index,0,a)
    }
  }
  seats=next
  if(native)render(hidden)
}
window.updateDoing=(d,hidden=false)=>{
  latest=d
  sync(d,hidden)
  get('status').textContent=localise(labels[d.act])
  canvas.setAttribute('aria-label',localise(labels[d.act])+(native?'，点按挥手。':'. Click to wave.'))
}
window.setParallel=value=>{
  prefs.parallel=value
  save()
  post({parallel:value})
  if(latest)sync(latest)
  if(!document.body.classList.contains('floating'))panel(true)
}
if(native)post({parallel:prefs.parallel})
window.showSettings=open=>{
  document.body.classList.toggle('floating',!open&&native)
  if(open)panel()
  post({settings:open})
}
document.body.classList.toggle('native',native)
document.body.classList.toggle('floating',native)
get('close').hidden=!native
get('close').onclick=()=>window.showSettings(false)
get('mode').textContent=native?'设置':live?'Live':'Preview'
get('next').hidden=native||live
canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect()
  if(native&&layout){
    const ratio=Math.min(r.width/viewport.width,r.height/viewport.height)
    const at=locate(layout,(e.clientX-r.left-r.width/2)/ratio+viewport.width/2,
      (e.clientY-r.bottom)/ratio+viewport.height)
    if(at){
      const actor=actors[at.desk].engine
      const crew=actor.separateCrew && prefs.limit ? teamOf(actor) : undefined
      if(crew && at.x<0)crew.wave(Math.ceil(-at.x/HELPER_WIDTH)-1,actor.steps)
      else if(crew?.onScreen && at.x>=54)crew.wave(0,actor.steps)
      else actor.click(at.x,at.y,true)
    }
    return
  }
  const scale=Math.min(r.width/engine.width,r.height/(HEIGHT+(art===clawd?16:0)))
  engine.click((e.clientX-r.left-r.width/2)/scale+engine.width/2,(e.clientY-r.bottom)/scale+HEIGHT)
}
canvas.onkeydown=e=>{
  if(['Enter',' '].includes(e.key)){
    e.preventDefault()
    const [x,y,w,h]=engine.draw().filter(([x])=>x>=engine.width-96).sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0]??[0,0,0,0]
    engine.click(x+w/2,y+h/2)
  }
}
let scene=1, timer:number
function next(){
  clearTimeout(timer)
  const d=demoAt(scene++)
  window.updateDoing(d)
  timer=window.setTimeout(next,d.act==='team'?6600:3900)
}
async function follow(){
  let previous='',failures=0
  while(failures<4){
    try {
      const response=await fetch('./state',{cache:'no-store',signal:AbortSignal.timeout(4500)})
      if(!response.ok)throw Error('Disconnected')
      const frame=await response.text()
      if(frame!==previous)window.updateDoing(JSON.parse(frame))
      previous=frame
      failures=0
    }catch{failures++}
    await new Promise(resolve=>setTimeout(resolve,400))
  }
  get('mode').textContent='Offline'
  window.updateDoing({act:'lost',task:null,computer:0,helpers:[],born:0})
}
if(live)void follow()
else if(!native){get('next').onclick=next;next()}
render()
setInterval(render,FRAME_MS)

const tabs=['Wardrobe','Crews','Favorites','Schedule','Motion']
let tab=tabs[0], who=0, slot:keyof Look='hat'
const parent=get('panel')
function add<T extends keyof HTMLElementTagNameMap>(to:HTMLElement,tag:T,text='',cls=''){
  const el=document.createElement(tag);el.textContent=localise(text);el.className=cls;to.append(el);return el
}
const row=()=>add(parent,'div','','row')
function button(to:HTMLElement,text:string,click:()=>void,active?:boolean){
  const b=add(to,'button',text)
  if(active!==undefined)b.setAttribute('aria-pressed',String(active))
  b.onclick=click
  return b
}
function select(to:HTMLElement,name:string,options:string[],value:number,change?:(i:number)=>void){
  const s=add(to,'select')
  s.setAttribute('aria-label',localise(name))
  options.forEach(label=>add(s,'option',label))
  s.selectedIndex=value
  s.onchange=()=>change?.(s.selectedIndex)
  return s
}
function plan(step:Step){prefs.table=art.timetableFrom(art.stepped(prefs.table,step));save();panel()}
function wear(everyone:Everyone){
  prefs.everyone=art.everyoneFrom(everyone)
  const active=art.wearsAt(prefs.table,Date.now()).span
  if(active)plan({is:'dressed',byHand:{id:active.entry.id,day:active.day,everyone:prefs.everyone}})
  else {save();panel(true)}
}
function tile(to:HTMLElement,title:string,look:Look,click:()=>void,active:boolean){
  const b=button(to,'',click,active)
  b.className='tile'
  const c=add(b,'canvas')
  draw(c,art.frame('idle',0,0,undefined,undefined,0,undefined,false,{outfit:look}),54,36,-9,-12)
  add(b,'span',title)
}
function panel(keep=false){
  const {CREWS,NOBODY,WARDROBE,everyoneFrom,favouritesFrom,isSameEveryone,ARRIVE,COMPUTER,CHEER,
    SILLY,IDLE,MESSAGE,LETTER,SPENT,isTicked,toggle}=art
  const scroll=parent.scrollTop
  const nav=document.querySelector('nav')!
  nav.replaceChildren()
  for(const t of tabs)button(nav,t,()=>{tab=t;panel()},t===tab)
  parent.replaceChildren()
  const all=current()
  if(tab==='Wardrobe'){
    const top=row()
    select(top,'Dress',[art===clawd?'Clawd':'Codex',...Array.from({length:5},(_,i)=>'Agent '+(i+1))],who,i=>{who=i;panel()})
    if(native) select(top,'Character',characters,prefs.character==='clawd'?0:prefs.character==='cloud'?1:2,changeCharacter)
    const look=who===0?all.him:all.minis[who-1]
    for(const s of ['hat','clothes','accessory'] as const)button(top,{hat:'Hats',clothes:'Clothes',accessory:'Extras'}[s],()=>{slot=s;panel()},s===slot)
    const saved=prefs.stars.some(star=>isSameEveryone(star,all))
    button(top,saved?'★ Saved':'☆ Save crew',()=>{
      prefs.stars=saved?prefs.stars.filter(star=>!isSameEveryone(star,all)):favouritesFrom([all,...prefs.stars])
      save();panel(true)
    },saved).disabled=isSameEveryone(all,NOBODY)
    const grid=add(parent,'div','','grid')
    for(const id of ['',...Object.keys(WARDROBE[slot])]){
      const next={...look,[slot]:id||undefined}
      tile(grid,id?WARDROBE[slot][id].name:'None',next,()=>{
        const team=everyoneFrom(all)
        if(who)Object.assign(team.minis,{[who-1]:next})
        else team.him=next
        wear(team)
      },(look[slot]??'')===id)
    }
  } else if(tab==='Crews'||tab==='Favorites'){
    const fav=tab==='Favorites'
    add(parent,'p',fav?'Save a crew in Wardrobe to keep its six outfits here.':art===clawd?'为 Clawd 选一套装扮，再给小助手搭配五套可重复使用的造型。':'Choose a look for Codex and all five agents.')
    const grid=add(parent,'div','','grid')
    const teams=fav?prefs.stars.map((s,i)=>({...s,name:'Crew '+(i+1)})):[{...NOBODY,name:'Original'},...Object.values(CREWS)]
    for(const team of teams)tile(grid,team.name,team.him,()=>wear(team),isSameEveryone(team,all))
    if(fav&&prefs.stars.some(s=>isSameEveryone(s,all)))button(parent,'Remove selected crew',()=>{prefs.stars=prefs.stars.filter(s=>!isSameEveryone(s,all));save();panel()})
  } else if(tab==='Schedule'){
    add(parent,'p','Schedule the current outfits in local time. The first matching schedule wins.')
    const top=row(), days=select(top,'Days',['Every day','Weekdays','Weekends'],0)
    const hours=Array.from({length:49},(_,i)=>clockOf(i))
    const start=select(top,'From',hours.slice(0,-1),18)
    add(top,'span','to')
    const end=select(top,'To',hours.slice(1),33)
    button(top,'Add schedule',()=>plan({is:'put',isNow:true,entry:{id:crypto.randomUUID(),from:start.selectedIndex,to:end.selectedIndex+1,days:Object.values(DAYS)[days.selectedIndex],everyone:all,isOn:true}})).disabled=prefs.table.entries.length>=MOST_ENTRIES
    for(const entry of prefs.table.entries){
      const line=row()
      const c=add(line,'canvas')
      draw(c,art.frame('idle',0,0,undefined,undefined,0,undefined,false,{outfit:entry.everyone.him}),54,36,-9,-12)
      c.className="thumb"
      add(line,'span',whenText(entry))
      button(line,entry.isOn?'On':'Off',()=>plan({is:'switched',id:entry.id,isOn:!entry.isOn}),entry.isOn)
      button(line,'↑',()=>plan({is:'first',id:entry.id})).title=localise('Move to top')
      button(line,'Remove',()=>plan({is:'gone',id:entry.id}))
    }
  } else {
    const top=row()
    const modes=['system','always','still']
    select(top,'Animation',['System motion','Always animate','Hold still'],modes.indexOf(prefs.motion),i=>{prefs.motion=modes[i];save()})
    const limits=['Hide agents','1 agent','2 agents','3 agents','4 agents','5 agents']
    if(native && art===clawd)limits.push('Fit available space')
    select(top,'Agent limit',limits,limits.length>6 && prefs.autoFit?6:prefs.limit,i=>{
      prefs.autoFit=i===6
      prefs.limit=Math.min(i,5)
      save()
    })
    button(top,'Reset motion',()=>{prefs.choices={};prefs.limit=5;prefs.autoFit=true;prefs.motion='system';save();panel()})
    if(native){
      const label=add(parent,'label'), toggleParallel=add(label,'input')
      toggleParallel.id='parallel'
      toggleParallel.type='checkbox'
      toggleParallel.checked=prefs.parallel
      toggleParallel.onchange=()=>window.setParallel(toggleParallel.checked)
      add(label,'span','每个并行对话一只主 Clawd')
      add(parent,'p','未读时保留带红点的主角。全部读完后留一只待机。锁定当前会话时只显示该对话。')
      const haloLabel=add(parent,'label'), toggleHalo=add(haloLabel,'input')
      toggleHalo.id='halo'
      toggleHalo.type='checkbox'
      toggleHalo.checked=prefs.halo
      toggleHalo.onchange=()=>{prefs.halo=toggleHalo.checked;save();render()}
      add(haloLabel,'span','为 Persistent 主角和小助手显示莫比乌斯光环')
      if(art===clawd){
        const label=add(parent,'label'), box=add(label,'input')
        box.id='visitors'
        box.type='checkbox'
        box.checked=prefs.visitors
        box.onchange=()=>{prefs.visitors=box.checked;save();if(latest)sync(latest)}
        add(label,'span','显示外援小桌和任务交接动作')
      }
    }
    for(const kind of [ARRIVE,COMPUTER,CHEER,SILLY,IDLE,MESSAGE,LETTER,SPENT,
      ...(art===clawd?[gestureChoices]:[])] as Kind[]){
      const fold=add(parent,'details')
      add(fold,'summary',kind.title)
      const list=add(fold,'div','','choices')
      for(const turn of kind.turns){
        const label=add(list,'label'), check=add(label,'input')
        check.type='checkbox';check.checked=isTicked(kind,turn,prefs.choices)
        add(label,'span',turn.name)
        check.onchange=()=>{prefs.choices=toggle(kind,turn,prefs.choices);check.checked=isTicked(kind,turn,prefs.choices);save()}
      }
    }
  }
  parent.scrollTop=keep?scroll:0
}
if(!native)panel()
