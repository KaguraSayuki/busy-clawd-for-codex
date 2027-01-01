import type { Focus, McpSignal, OwnWork } from './types'

type Fields = Record<string, unknown>
const object = (v:unknown):Fields => v && typeof v==='object' ? v as Fields : {}
type Outcome = Exclude<McpSignal['state'],'running'> | 'unknown'
type Span = {start:number; end:number; result:Outcome}
type Action = {act:OwnWork | 'team'; focus:Focus}
const MAX_CALLS=128, PORTS=4, RESULT_MS=3200

// Both generations of the desktop log carry structural results. A successful
// RPC may itself carry a failed tool call. Never inspect text or arguments.
function outcome(item:Fields):Outcome {
  const status=typeof item.status==='string' ? item.status.toLowerCase() : ''
  if (/cancel|abort|stop|interrupt|declin|denied|reject|timeout|timed_out/.test(status))return 'unknown'
  const result=object(item.result), inner=object(result.Ok ?? result.ok)
  if (status==='failed' || status==='error' || item.error!=null || result.Err!=null ||
      result.err!=null || [item,result,inner].some(o=>o.isError===true || o.is_error===true))return 'failed'
  if (status==='completed' || status==='succeeded' || result.Ok!=null || result.ok!=null)return 'completed'
  return 'unknown'
}

function elapsed(item:Fields) {
  const d=object(item.duration)
  const {secs,nanos}=d
  if (typeof secs==='number' && Number.isSafeInteger(secs) && secs>=0 &&
      typeof nanos==='number' && Number.isInteger(nanos) && nanos>=0 && nanos<1e9)
    return secs*1000+nanos/1e6
  const ms=item.duration_ms ?? item.durationMs
  return typeof ms==='number' && Number.isFinite(ms) && ms>0 ? ms : 0
}

// Per turn, per desk. Only the anonymous animation pulse leaves the watcher.
export class McpCalls {
  private live=new Map<string,number>()
  private closed=new Set<string>()
  private assigned=new Map<string,Action>()
  private history:Span[]=[]
  private result?:Outcome
  private peak=0
  private pulse?:McpSignal
  private until=0
  get pending(){return this.live.size>0}

  // Some end records carry just a call ID. Remember only the resolved
  // action, so a cursor/read/etc. echo cannot become an unrelated cable.
  action(id:string, act:Action['act'], focus?:Focus) {
    if (!focus)return this.assigned.get(id)
    const action={act,focus}
    if (id) {
      this.output(id)
      if (this.assigned.size>=MAX_CALLS)this.assigned.delete(this.assigned.keys().next().value!)
      this.assigned.set(id,action)
    }
    return action
  }

  begin(id:string, at:number, next:()=>number) {
    if (!id || this.live.has(id) || this.closed.has(id) || this.live.size>=MAX_CALLS)return false
    if (!this.pending) {
      this.result=undefined
      this.peak=0
    }
    this.live.set(id,at)
    this.peak=Math.max(this.peak,Math.min(this.live.size,PORTS))
    this.pulse={id:next(),state:'running',count:Math.min(this.live.size,PORTS)}
    return true
  }

  // An untyped function output can end a wait, but cannot certify success.
  output(id:string) {
    if (!this.live.delete(id))return
    if (this.result!=='failed')this.result='unknown'
    if (!this.pending)this.pulse=undefined
    else if(this.pulse)this.pulse={...this.pulse,count:Math.min(this.live.size,PORTS)}
  }

  end(id:string, item:Fields, at:number, next:()=>number) {
    if (id && this.closed.has(id))return false
    if (id) {
      if (this.closed.size===MAX_CALLS)this.closed.delete(this.closed.values().next().value!)
      this.closed.add(id)
    }
    const start=this.live.get(id) ?? at-elapsed(item)
    const result=outcome(item)
    const tracked=this.live.delete(id)
    let count=tracked ? this.peak : 1
    let combined=tracked ? this.result : undefined
    // Wrapped tools can log only an end plus duration. Count simultaneously
    // active intervals at each start, not the number of results in a poll.
    // A millisecond of slack excludes adjacency rounded by the log clock.
    const span={start,end:at,result}
    if (start<at-1) {
      const overlap=this.history.filter(s=>s.end>start+1 && s.start<at-1)
      overlap.push(span)
      for(const point of overlap){
        const t=Math.max(start,point.start)
        const n=overlap.filter(s=>s.start<=t && s.end>t+1).length
        count=Math.max(count,Math.min(PORTS,n))
        if (point.result==='failed')combined='failed'
        else if (point.result==='unknown' && combined!=='failed')combined='unknown'
      }
      this.history=[...this.history.slice(-31),span]
    }
    if (result==='failed' || combined==='failed')combined='failed'
    else if (result==='unknown' || combined==='unknown')combined='unknown'
    else combined='completed'
    if(this.pending){
      this.peak=Math.max(this.peak,count)
      if (this.result!=='failed' && (combined!=='completed' || !this.result))this.result=combined
      this.pulse={id:next(),state:'running',count:Math.min(this.live.size,PORTS)}
    } else {
      this.until=at+RESULT_MS
      this.pulse=combined==='unknown'?undefined:{id:next(),state:combined,count}
    }
    return true
  }

  expire(now:number,limit:number,cold:boolean) {
    for (const [id,at] of this.live)if(now-at>=limit)this.output(id)
    if (!this.pending && (cold || now>=this.until))this.pulse=undefined
  }

  get signal(){return this.pulse}
}
