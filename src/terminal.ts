import { cells, columnsFor, inked, type Style } from './art/cells'
import { CREWS } from './art/crews'
import { NOBODY } from './art/wardrobe'
import { FRAME_MS } from './art/motion'
import { Engine, labels } from './engine'
import type { Doing } from './types'

const reset='\x1b[0m'
function rgb(hex:string|undefined,bg=false){
  if(!hex)return ''
  const n=parseInt(hex.slice(1),16)
  return '\x1b['+(bg?'48':'38')+';2;'+[n>>16,(n>>8)&255,n&255].join(';')+'m'
}
export function rows(engine:Engine, style:Style, plain:boolean){
  return cells(engine.draw(style),engine.room,style,plain).map(line=>line.map(inked)
    .map(run=>plain?run.text:rgb(run.color)+rgb(run.backgroundColor,true)+run.text+reset).join(''))
}

export function terminal(style:Style,still:boolean,limit:number,crew:string|undefined,feed:(send:(doing:Doing)=>void)=>()=>void){
  const {stdout:out,stdin:input}=process
  const choices=['',...Object.keys(CREWS)]
  let which=choices.indexOf(crew??'')
  const engine=new Engine(CREWS[crew??'']??NOBODY,{},!still)
  engine.still=still
  const plain=!!process.env.NO_COLOR||process.env.TERM==='dumb'
  const interactive=out.isTTY&&input.isTTY
  let last='',done=false
  const update=()=>{
    const w=out.columns||80,h=out.rows||24
    let max=limit
    while(max>0&&columnsFor(max)>w)max--
    engine.limit=max
    engine.advance()
    const title=labels[engine.live.doing.act]
    const lines=rows(engine,style,plain)
    const margin=' '.repeat(Math.max(0,Math.floor((w-columnsFor(engine.room))/2)))
    const center=(s:string)=>' '.repeat(Math.max(0,Math.floor((w-s.length)/2)))+s
    const output=w<24||h<6?[title.slice(0,w)]:[
      ...lines.map(line=>margin+line),
      ...(h>=7?[center(title)]:[]),
      ...(h>=9&&w>=36?['',center('w wave   c crew   m motion   q quit')]:[])
    ]
    const screen=output.join('\x1b[K\r\n')+'\x1b[J'
    if(interactive&&screen!==last)out.write('\x1b[H'+screen)
    last=screen
  }
  if(interactive){
    input.setRawMode(true)
    out.write('\x1b[?1049h\x1b[?25l')
  }
  const stop=feed(d=>engine.update(d))
  if(!interactive){
    engine.still=true
    for(let i=0;i<18;i++)engine.advance()
    out.write(rows(engine,style,plain).join('\n')+'\n')
    stop()
    return
  }
  const clock=setInterval(update,FRAME_MS)
  const quit=()=>{
    if(done)return
    done=true
    clearInterval(clock)
    stop()
    input.setRawMode(false)
    input.pause()
    out.write(reset+'\x1b[?25h\x1b[?1049l')
  }
  for(const signal of ['SIGTERM','SIGINT','SIGHUP','exit'])process.once(signal,quit)
  input.on('data',data=>{
    switch(String(data)){
      case 'q':case '\x03':case '\x04':quit();break
      case 'w':engine.click(engine.width-60,36);break
      case 'm':engine.still=!engine.still;break
      case 'c':which=(which+1)%choices.length;engine.live.wants=CREWS[choices[which]]??NOBODY;break
    }
  })
}
