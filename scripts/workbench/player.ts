import { gestures as original, type Gesture as Desk } from '../../src/gestures'
import { sample as sampleDesk, frames as deskFrames } from './scenes'
import { sampleVisit, visits, visitNames, type VisitScene } from './visitors'

type Gesture=Desk|VisitScene
const gestures={...original,...visits}
const isVisit=(id:Gesture):id is VisitScene=>Object.hasOwn(visits,id)
const frames=(id:Gesture)=>isVisit(id)?Math.round(visits[id].duration*30):deskFrames(id)
const sample=(kind:Gesture,frame:number,ring:boolean,thumb=false)=>
  isVisit(kind)?sampleVisit(kind,frame,ring):sampleDesk(kind,frame,ring,thumb)

const copy:Record<Gesture,string>={
  dispatch:'委托单翻过一道弧线，正好落在小桌的收件盒里。蓝色标记代表 DSH。',
  peek:'悄悄凑近屏幕，刚好被逮个正着。它赶紧跳回来，若无其事地吹起口哨。',
  nap:'终端还亮着。Clawd 闭上眼眯一会儿，头顶只有 Zzz。灰色光环留给 Persistent 定时休眠。',
  depart:'任务取消了。小家伙挥挥手，蹦蹦跳跳地离场。',
  rescue:'小终端冒烟了！外援带着急救箱赶来。这里单独播放救援片段。',
  nuzzle:'外援交回任务，蹭蹭脸颊，两只一起高兴得蹦起来。',
  bell:'叮！铃铛差点飞走了。它接住铃，扭过头等你拿主意。',
  book:'小短手扶着书，书页翻得飞快。',
  lens:'线索在哪儿？放大镜扫过代码，最后放大了自己的一只眼睛。',
  drawer:'拉开抽屉，几只彩色文件夹争先恐后地弹了出来。',
  photo:'歪着头看了好一会儿，终于发现照片拿倒了。',
  globe:'抬手拨动小地球。陆地从球面上划过去，慢慢停住。',
  cursor:'两个指针抢同一个文件夹。小短手按住鼠标，脚底一滑，又蹬住地板把文件夹抢了回来。',
  tailor:'咔嚓一声剪下旧代码，再把绿色的新纸带接上去。',
  note:'先递给你一张进度便签，转身继续忙手里的工作。',
  bind:'把纸页拍齐，按下迷你订书机。最后，双手奉上这一轮的答复。',
  mcp:'接上数据线，光点在两端传送。几项工具一起忙时，集线器会亮起多盏灯。绿光回来就眯眼笑，接头弹回来就赶紧往后躲。',
  toaster:'命令卡推入小终端。整批成功后，带绿勾的吐司弹出、翻转，落进手里。',
  repair:'拔出接头吹两下，插好再看信号。收到新的输出后，指示灯才会亮绿。',
  stack:'纸堆逐渐长高，快倒时伸手扶住。只有收到压缩事件，折纸机才会启动。',
  deal:'把任务卡像扑克牌一样发给小助手。每张卡都在接收方的座位内落下。',
  handin:'小助手一路小跑，把一份报告投进主角的收件箱。',
  nest:'更小的螃蟹从助手的电脑后面探出脑袋，跳上屏幕边框晃脚。',
  inbox:'接住一封，又来一封。最后一封直接贴在脸上。',
  watch:'看看小助手，再看看腕表。它们也在认真工作呢。',
  fire:'小电脑冒烟了。主角拎来灭火器，助手抖了抖身上的泡沫。',
  run:'把光环踩成跑步机。四条腿跑得飞快，回头一看还在原地。',
  pillow:'灰色的莫比乌斯环慢慢降下来，正好给犯困的螃蟹当枕头。',
  sand:'沙子跟着定时等待的时间落下。沙漏只表示这次等待经过了多久。',
  alarm:'闹钟震个不停。闭着眼摸索几下，啪！最后一个 Z 掉到了键盘上。',
  fan:'一边敲键盘，一边吹小风扇。只是工作久了的彩蛋，与设备温度无关。',
  candy:'红点原来是颗糖！读完这一轮答复，它才会摘下来吃掉。'
}
const groups:Record<string,Gesture[]>={
  '工作':['mcp','toaster','tailor','bell','note','bind','repair','stack','candy'],
  '探索':['lens','photo','book','drawer','globe','cursor'],
  '外援':visitNames,
  '团队':['deal','handin','nest','inbox','watch','fire'],
  'Persistent':['run','pillow','sand','alarm','fan']
}
const all=Object.values(groups).flat()
const groupOf=(kind:Gesture)=>Object.keys(groups).find(key=>groups[key].includes(kind))!
const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const button=(id:string)=>byId<HTMLButtonElement>(id)
const stage=byId<HTMLCanvasElement>('stage'), bar=byId<HTMLInputElement>('track')
const pad=(v:number)=>String(v).padStart(2,'0')
const requested=location.hash.slice(1) as Gesture
let selection=all.includes(requested)?requested:all[0],filter='全部',list=all
let time=0, auto=!all.includes(requested), halo=true, running=!matchMedia('(prefers-reduced-motion: reduce)').matches
let was=performance.now(), previous=-1
const speed=byId<HTMLSelectElement>('slow')
function draw(c:HTMLCanvasElement,kind:Gesture,frame:number,ring:boolean,thumb=false) {
  const {parts,width,badge}=sample(kind,frame,ring,thumb)
  const ctx=c.getContext('2d')!
  const scale=Math.min(c.width/(width+10),c.height/64)
  const x0=(c.width-width*scale)/2
  const y0=c.height-64*scale
  ctx.clearRect(0,0,c.width,c.height)
  for(const [x,y,w,h,color] of parts){
    const l=Math.round(x0+x*scale),t=Math.round(y0+y*scale)
    ctx.fillStyle=color
    ctx.fillRect(l,t,Math.round(x0+(x+w)*scale)-l,Math.round(y0+(y+h)*scale)-t)
  }
  return badge
}
function paint(force=false){
  const i=Math.floor(time)
  if(i===previous && !force)return
  previous=i
  const ring=halo||selection==='pillow'||selection==='run'
  const badge=draw(stage,selection,i,ring)
  bar.value=String(i)
  byId('event').textContent=badge
  byId('frame').textContent=pad(i+1)+' / '+frames(selection)+' 帧'
  byId('time').textContent=(i/30).toFixed(2)+' s'
}
function state(){
  button('play').innerHTML='<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none">'+
    (running?'<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>':'<path d="M6 3v18l15-9Z"/>')+'</svg>'
  button('play').setAttribute('aria-label',running?'暂停':'播放')
  button('halo').disabled=selection==='run'||selection==='pillow'
  button('halo').setAttribute('aria-pressed',String(halo||button('halo').disabled))
  button('auto').setAttribute('aria-pressed',String(auto))
  was=performance.now()
}
function select(id:Gesture){
  time=0
  selection=id
  bar.max=String(frames(id)-1)
  byId('name').textContent=gestures[id].name
  byId('category').textContent=groupOf(id).toUpperCase()+'  /  '+pad(all.indexOf(id)+1)
  byId('trigger').textContent='触发条件 · '+gestures[id].when
  byId('explain').textContent=copy[id]
  for(const b of document.querySelectorAll<HTMLButtonElement>('#list button')){
    const on=b.dataset.id===id
    b.setAttribute('aria-pressed',String(on))
    if(on && innerWidth>940){
      const ul=byId('list')
      const off=b.getBoundingClientRect().top-ul.getBoundingClientRect().top
      if(off<0)ul.scrollTop+=off-6
      if(off+b.offsetHeight>ul.clientHeight)ul.scrollTop+=off+b.offsetHeight-ul.clientHeight+6
    }
  }
  if(!running)time=Math.round(gestures[id].pose*30)
  state()
  paint(true)
}
function library(group:string) {
  filter=group
  for(const el of document.querySelectorAll('#tabs button'))el.setAttribute('aria-pressed',String(el.textContent===group))
  list=groups[filter]||all
  byId('count').textContent=pad(list.length)+' 项'
  const menu=byId('list')
  menu.replaceChildren()
  menu.scrollTop=0
  for(const id of list){
    const b=document.createElement('button')
    b.dataset.id=id
    const c=document.createElement('canvas')
    c.width=196;c.height=128;c.setAttribute('aria-hidden','true')
    const label=document.createElement('span'),n=document.createElement('small')
    n.className='mono';n.textContent=pad(all.indexOf(id)+1)
    label.append(n,gestures[id].name)
    b.append(c,label)
    b.onclick=()=>{auto=false;select(id)}
    draw(c,id,Math.round(30*gestures[id].pose),groupOf(id)==='Persistent',true)
    menu.append(b)
  }
  select(list.includes(selection)?selection:list[0])
}
const mark=byId<HTMLCanvasElement>('mark').getContext('2d')!
mark.fillStyle='#db7959'
mark.fillRect(8,3,48,32);mark.fillRect(0,19,64,8)
for(const x of [12,20,40,48])mark.fillRect(x,35,4,10)
mark.fillStyle='#1f1e1d';mark.fillRect(16,11,4,8);mark.fillRect(44,11,4,8)
for(const category of ['全部',...Object.keys(groups)]){
  const b=document.createElement('button')
  b.textContent=category
  b.onclick=()=>library(category)
  byId('tabs').append(b)
}
function seek(to:number){
  running=false
  const n=frames(selection)
  time=(Math.floor(to)+n)%n
  state()
  paint(true)
}
function shift(dir=1){select(list[(list.indexOf(selection)+dir+list.length)%list.length])}
function toggle(){running=!running;state()}
bar.oninput=()=>seek(Number(bar.value))
button('play').onclick=stage.onclick=toggle
button('next').onclick=()=>seek(time+1)
button('prev').onclick=()=>seek(time-1)
button('skip').onclick=()=>shift()
button('halo').onclick=()=>{halo=!halo;state();paint(true)}
button('auto').onclick=()=>{auto=!auto;state()}
button('theme').onclick=()=>{
  const on=document.documentElement.classList.toggle('light')
  button('theme').querySelector('span')!.textContent=on?'深色':'浅色'
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.target===speed||e.target===bar)return
  if(e.key===' '&&e.target instanceof HTMLButtonElement)return
  switch(e.key){
    case 'ArrowLeft':seek(time-1);break
    case 'ArrowRight':seek(time+1);break
    case 'ArrowUp':shift(-1);break
    case 'ArrowDown':shift(1);break
    case ' ':toggle();break
    default:return
  }
  e.preventDefault()
})
library('全部')
window.addEventListener('hashchange',()=>{
  const target=location.hash.slice(1) as Gesture
  if(!all.includes(target))return
  auto=false
  if(!list.includes(target))library('全部')
  select(target)
})
function tick(now:number){
  if(running && !document.hidden){
    time+=Math.max(0,Math.min(120,now-was))*.03*Number(speed.value)
    if(time>=frames(selection)){
      if(auto)shift()
      else time%=frames(selection)
    }
    paint()
  }
  was=now
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
