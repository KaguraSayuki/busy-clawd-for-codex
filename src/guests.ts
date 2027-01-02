import {createHash} from 'node:crypto'
import {commandBody, externalCommand, literalCall, type Invocation} from './providers'
import type {Encounter, Guest, Shell} from './types'

type Fields=Record<string,unknown>
const fields=(v:unknown):Fields=>v && typeof v==='object' && !Array.isArray(v) ? v as Fields : {}
const str=(v:unknown)=>typeof v==='string'?v:''
function parsed(raw:unknown) {
  if(typeof raw!=='string')return fields(raw)
  if(raw.length<=131072)try{return fields(JSON.parse(raw))}catch{}
  return {}
}
type Visit=Invocation & {id:number; since:number; seen:number; act:Guest['act']; pid?:string; remote?:boolean; thread?:string; wrapper?:string}
type Request={tool:string; task?:string}
type Result=Exclude<Shell,'running'>
const pidOf=(v:unknown)=>/^\d{1,16}$/.test(String(v)) ? String(v) : ''
const taskOf=(v:unknown)=>/^[\w.:-]{1,128}$/.test(str(v))?str(v):''
const MAX=64
const PEEK_GAP=25000
const argList=(v:unknown)=>Array.isArray(v)?v.slice(0,16):[v]
const body=(v:unknown)=>['text','input_text','output_text'].includes(str(fields(v).type)) ? fields(v).text : v
const toolName=(name:string,server:unknown)=>{
  const local=name.replace(/^mcp__antigravity__/,'')
  return /^(?:mcp__)?antigravity$/.test(str(server)) || name.startsWith('mcp__antigravity__') ?
    /^antigravity_(start|result|cancel)$/.exec(local)?.[1] : undefined
}

// Only read the named bridge's own response envelope, never job.result,
// diagnostics, the agent's response, or a generic successful RPC status.
function bridgeResult(item:Fields){
  const outer=fields(item.result)
  const res=fields(outer.Ok ?? outer.ok ?? item.result ?? item)
  if(item.error!=null || outer.Err!=null || outer.err!=null || /failed|cancel|error/.test(str(item.status)) ||
     [item,outer,res].some(o=>o.isError===true || o.is_error===true))return
  const data=res.structuredContent ?? res.structured_content ?? res.content ?? item.output ?? res
  for(const block of argList(data)){
    const {status,task_id}=parsed(body(block))
    const task=taskOf(task_id)
    if(task && typeof status==='string')return {task,status:status.toLowerCase()}
  }
}

// The DSH headless JSON stream is optional. A text block or even a final
// event is a pose hint only. Success still requires the actual process exit.
function stream(job:Visit, value:unknown){
  if(!job.json || (job.provider!=='dsh' && job.provider!=='codex') || typeof value!=='string')return
  for(const line of value.slice(-65536).split('\n').slice(-128)){
    if(!line.startsWith('{'))continue
    const record=parsed(line)
    if(job.provider==='codex') {
      if(record.type==='thread.started' && !job.thread)job.thread=taskOf(record.thread_id)
      continue
    }
    switch(record.type){
      case 'status':
        if(record.phase==='turn_start' || record.phase==='step_start')job.act='think'
        break
      case 'thinking': job.act='think';break
      case 'text': case 'final': job.act='reply';break
      case 'tool_call': {
        const name=str(record.tool).toLowerCase()
        job.act=/web|browser/.test(name)?'web':/patch|edit|write/.test(name)?'code':
          /read|grep|list|search|find/.test(name)?'read':'command'
        break
      }
      case 'tool_result':job.act='think';break
    }
  }
}

export class Guests {
  private active=new Map<number,Visit>()
  private calls=new Map<string,Visit>()
  private polls=new Map<string,string>()
  private remote=new Map<string,Request>()
  private retired=new Set<string>()
  private peeks=new Map<string,number>()
  private events:(Encounter & {at:number})[]=[]
  constructor(private next:()=>number){}
  get pending(){return this.active.size>0}
  get detached(){return [...this.active.values()].some(v=>v.remote)}
  get last(){return this.events.at(-1)?.at}
  get latest(){return Math.max(0,...[...this.active.values()].map(v=>v.seen))}
  get codex(){return [...this.active.values()].filter(v=>v.provider==='codex')}
  snapshot(){
    const guests=[...this.active.values()].map(({id,provider,act})=>({id,provider,act}))
    const encounters=this.events.map(({at,...event})=>event)
    return {...(guests.length&&{guests}),...(encounters.length&&{encounters})}
  }
  private emit(kind:Encounter['kind'],at:number,v?:Visit){
    if(v && kind!=='peek')this.events=this.events.filter(e=>e.guest!==v.id)
    this.events=[...this.events.slice(-7),{id:this.next(),kind,at,...(v&&{guest:v.id,provider:v.provider})}]
  }
  private find(pid:string){return pid?[...this.active.values()].find(v=>v.pid===pid):undefined}
  private remember(id:string){
    if(!id)return
    if(this.retired.size>=128)this.retired.delete(this.retired.values().next().value!)
    this.retired.add(id)
  }
  private drop(v:Visit) {
    this.active.delete(v.id)
    for(const [id,value] of this.calls)if(value===v){this.calls.delete(id);this.remember(id)}
    this.events=this.events.filter(e=>e.guest!==v.id)
  }
  private retire(v:Visit,at:number,result?:Result){
    this.drop(v)
    if(result)this.emit(result==='completed'?'nuzzle':result==='failed'?'rescue':'depart',at,v)
  }
  private start(call:string,pid:string,match:Invocation,at:number,remote=false){
    if(this.active.size>=MAX || this.retired.has(call))return
    let v=this.calls.get(call) ?? this.find(pid)
    if(!v){
      v={...match,id:1_000_000+this.next(),since:at,seen:at,act:'command',pid,remote}
      this.active.set(v.id,v)
      this.emit('dispatch',at,v)
    }
    if(pid)v.pid=pid
    if(call && this.calls.size<128)this.calls.set(call,v)
    return v
  }
  peek(key:string,at:number){
    if(at-(this.peeks.get(key)??-Infinity)<PEEK_GAP)return
    if(this.peeks.size>=MAX)this.peeks.delete(this.peeks.keys().next().value!)
    this.peeks.set(key,at)
    this.emit('peek',at,this.find(key))
  }
  handle(call:string){return this.calls.get(call)?.pid}
  begin(call:string,command:unknown,process:unknown,at:number,wrapper=false){
    const match=externalCommand(command)
    const pid=pidOf(process)
    if(!match || (!call && !pid) || this.retired.has(call))return
    // A literal tool call and its native shell item may use different IDs.
    // Join only an unbound, unique wrapper for the exact same shell input.
    // Two identical tools launched in parallel must keep separate desks.
    const text=commandBody(command)
    const key=typeof text==='string' ? createHash('sha256').update(text).digest('hex') : undefined
    if(!wrapper && key && !this.calls.has(call) && !this.find(pid)){
      const candidates=[...this.active.values()].filter(v=>!v.pid && v.wrapper===key)
      if(candidates.length===1){
        const v=candidates[0]
        delete v.wrapper
        if(pid)v.pid=pid
        if(call && this.calls.size<128)this.calls.set(call,v)
        return v
      }
    }
    const v=this.start(call,pid,match,at)
    if(v && wrapper)v.wrapper=key
    return v
  }
  // An observed command exit may be the only record on desktop.
  finish(call:string,pid:string,item:Fields,at:number,result:Result){
    if(call && this.retired.has(call))return
    const v=this.find(pid) ?? this.calls.get(call) ?? this.begin(call,item.command,pid,at)
    if(!v)return
    this.remember(call)
    this.retire(v,at,result==='completed' && item.exit_code!==0 ? undefined : result)
    return true
  }
  bridge(call:string,name:string,server:unknown,args:unknown,at:number,result?:Fields){
    const tool=toolName(name,server)
    if(!tool || (call && this.retired.has(call)))return
    const task=taskOf(parsed(args).task_id)
    if(!result){
      if(call && (this.remote.has(call) || this.remote.size<MAX))
        this.remote.set(call,{tool,task:task || this.remote.get(call)?.task})
      return
    }
    this.accept(call,this.remote.get(call) ?? {tool,task},result,at)
  }
  private accept(call:string,request:Request,item:Fields,at:number){
    const answer=bridgeResult(item)
    if(!answer || (request.task && request.task!==answer.task))return
    const pid='agy:'+answer.task
    const job=this.find(pid)
    if(request.tool==='start'){
      if(!job && answer.status==='running')this.start('',pid,{provider:'agy',json:false},at,true)
    }else if(job && request.task===answer.task){
      switch(answer.status){
        case 'running':
          job.seen=at
          if(request.tool==='result')this.peek(pid,at)
          break
        case 'completed': this.retire(job,at,'completed');break
        case 'cancelled': case 'canceled': this.retire(job,at,'stopped');break
        case 'failed': case 'timed_out': this.retire(job,at,'failed');break
        default: return
      }
    }
    this.remote.delete(call)
    this.remember(call)
  }
  input(call:string,name:string,p:Fields,at:number,jobs?:Map<string,number>){
    if(!call || this.retired.has(call))return
    const nested=name==='exec'?literalCall(p.input):undefined
    const actual=nested?.name ?? name
    const args=nested?.args ?? parsed(p.arguments)
    if(actual==='exec_command')this.begin(call,args.cmd,undefined,at,true)
    else if(actual==='write_stdin'){
      const id=pidOf(args.session_id)
      if(!jobs?.has(id) || this.polls.size>=MAX)return
      this.polls.set(call,id)
      if(args.chars==='' || args.chars==null)this.peek(id,at)
    }else if(actual.startsWith('mcp__') || str(p.namespace).startsWith('mcp__'))
      this.bridge(call,actual,p.namespace,args,at)
  }
  output(call:string,output:unknown,jobs:string[],at:number){
    const remote=this.remote.get(call)
    if(remote){this.accept(call,remote,{output},at);return}
    const poll=this.polls.get(call)
    this.polls.delete(call)
    const v=poll ? this.find(poll) : this.calls.get(call)
    if(!v)return
    if(jobs.length===1 && (!poll || jobs[0]===poll)){
      v.pid=jobs[0]
      v.seen=at
    }
    const blocks=argList(output)
    for(const block of blocks){
      const result=parsed(body(block))
      if(typeof result.wall_time_seconds!=='number' || typeof result.output!=='string')continue
      if(result.session_id!=null && pidOf(result.session_id)!==v.pid)continue
      stream(v,result.output)
      // A final poll may be all a host records. Only the outer, single
      // process envelope counts. Never infer an exit from DSH's text.
      if(!jobs.length && blocks.length===1 && result.session_id==null && result.session==null &&
         Number.isSafeInteger(result.exit_code)){
        return {id:call,process_id:v.pid,exit_code:result.exit_code,status:result.status}
      }
    }
    // Unknown or abbreviated output is never proof of success. An authoritative
    // CommandExecution can still arrive later and identify itself by command.
    if(!v.pid)this.drop(v)
  }
  expire(now:number,limit:number,cold:boolean,live?:Map<string,number>){
    for(const v of this.active.values()){
      if(!v.remote && v.pid && live?.has(v.pid))v.seen=live.get(v.pid)!
      if(now-v.seen>limit)this.drop(v)
    }
    this.events=cold?[]:this.events.filter(e=>now-e.at<(e.kind==='rescue'?6400:5500))
  }
  boundary(jobs:Map<string,number>|undefined,nextTurn:boolean){
    for(const v of this.active.values())if(!v.remote && !(v.pid && jobs?.has(v.pid)))this.drop(v)
    this.polls.clear()
    this.remote.clear()
    if(nextTurn)this.events=[]
    else this.events=this.events.filter(e=>e.kind!=='dispatch' && e.kind!=='peek')
  }
}
