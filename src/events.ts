import { closeSync, constants, fstatSync, lstatSync, openSync, readSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, toNamespacedPath } from 'node:path'
import type { Act, Activity, Cut, Desk, Doing, Focus, Mail, Member, OwnWork, Reaction, Shell, Spent } from './types'
import { CommandResults, outcome } from './command-results'
import { Guests } from './guests'
import { McpCalls } from './mcp'
import type { compactReader } from './compaction'
import type { Receipts } from './receipts'

export type WatchOptions = {
  home?: string; cwd?: string; session?: string
  // Desktop controls stay in memory. Thread IDs never cross the WebKit bridge.
  pinCurrent?: () => boolean
  parallel?: () => boolean
  receipts?: (now: number) => Receipts | undefined
  persistent?: (id: string, turn: string, now: number) => boolean
  compaction?: ReturnType<typeof compactReader>
  pendingMs?: number
}
const POLL = 350
const STALE = 10 * 60_000
const MAX_SLEEP = 12 * 60 * 60_000
const SLEEP_TAIL = 64 * 1024
const TAIL = 512 * 1024
const MAX_ACTIVE = 48
// A spawn is a useful provisional signal until its child log arrives. A child
// doing real work stays visible longer, even while its parent is quiet.
const SPAWN_GRACE = 30_000
const HELPER_FRESH = 120_000
const RESULT_MS = 2500
const FINISH_MS = 4400
// Allow for the foreground pose, getting up, then raising the small screen.
const SHELL_RESULT_MS = 5500

// Only use a log's structural fields. In particular, never pass through messages,
// arguments, outputs, paths, tool names, model reasoning, IDs or account data.
type Fields = Record<string, unknown>
const fields = (value: unknown): Fields => value && typeof value === 'object' ? value as Fields : {}
const str = (value: unknown) => typeof value === 'string' ? value : ''
const parse = (line: string): Fields => {
  try { return fields(JSON.parse(line)) } catch { return {} }
}

// Only native turn metadata selects the mode. Skill names, messages, tool
// arguments and update_plan checklists are not mode or delivery signals.
function planMode(p: Fields): boolean | undefined {
  const mode = p.collaboration_mode ?? p.collaborationMode
  const kind = str(p.collaboration_mode_kind ?? p.collaborationModeKind ??
    fields(mode).mode ?? fields(mode).kind ?? mode).toLowerCase()
  return kind ? kind === 'plan' : undefined
}

function tool(name: string, namespace?: unknown): OwnWork | 'team' {
  if (/cua_repl/.test(str(namespace)) || /web[_.]+(search|run|fetch)|browser|image_query|literature_search|cua_repl/.test(name)) return 'web'
  if (name === 'send_message_to_user_async') return 'reply'
  if (/agent|send_message|send_input/.test(name)) return 'team'
  if (/apply_patch|edit_file|write_file|create_file|FileChange/.test(name)) return 'code'
  if (/read|search|list_|get_|find_|view_|grep|glob|ImageView/.test(name)) return 'read'
  return 'command'
}

// Keep the public activity taxonomy intact. Only promote a tool we can
// actually identify. Unknown readers retain the ordinary scrolling screen.
function focusFor(name: string, namespace?: unknown): Focus | undefined {
  if (/cua_repl/.test(str(namespace)) || /cua_repl|browser/.test(name)) return 'cursor'
  if (/web[_.]+(search|run|fetch)|image_query|literature_search/.test(name)) return 'globe'
  if (/apply_patch|edit_file|write_file|create_file|FileChange/.test(name)) return 'tailor'
  if (/view_image|ImageView/.test(name)) return 'photo'
  if (/list_(files|dir)|glob/.test(name)) return 'drawer'
  if (/search|grep|find_files/.test(name)) return 'lens'
  if (/read_file/.test(name)) return 'book'
  if (name === 'send_message_to_user_async') return 'note'
}
const phaseOf = (phase: unknown): Focus | undefined =>
  phase === 'commentary' ? 'note' : phase === 'final_answer' ? 'bind' : undefined
const waitingTool = (name: string) => /^(?:.*__)?wait_agent(s)?$/.test(name)

// New desktop logs mark incoming mail on the user-shaped message. A person
// quoting a notification in their prompt must not generate a letter.
function subagentNotice(p: Fields) {
  const kinds = fields(p.internal_chat_message_metadata_passthrough).content_item_kinds
  return Array.isArray(kinds) && kinds.includes('multi_agent.subagent_notification')
}

// An exec wrapper can yield before CommandExecution finishes. Accept only
// structured result blocks for known calls, never search arbitrary terminal
// text for digits. These local process handles never reach the renderer.
function yieldedJobs(output: unknown): string[] {
  const jobs: string[] = []
  const parts = Array.isArray(output) ? output.slice(-16) : [output]
  for (const part of parts) {
    const text = typeof part === 'string' ? part : fields(part).type === 'input_text' ? str(fields(part).text) : ''
    if (!text || text.length > 16384 || !text.trimStart().startsWith('{')) continue
    const result = parse(text)
    const id = result.session_id ?? result.session
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) continue
    if (Object.keys(result).length === 1 ||
        (result.session_id && typeof result.wall_time_seconds === 'number' && typeof result.output === 'string')) {
      jobs.push(String(id))
    }
  }
  return jobs
}

type Agent = { state?: Member['state']; at: number; started?: number; restarted?: boolean }
type Report = Agent & {source?: Track}

// V1 wraps a state in a tagged object, V2 can also use a status field.
// Never read a completion's value: it can contain the entire answer.
function statusName(value: unknown) {
  const tag = fields(value).status ?? value
  return (str(tag) || Object.keys(fields(tag))[0] || '').toLowerCase().replace(/[_-]/g,'')
}

function agentState(status: string): Member['state'] | undefined {
  if (/^(started|spawned|running|pendinginit|resumed|inprogress)$/.test(status)) return 'active'
  if (/^(completed|finished|succeeded)$/.test(status)) return 'finished'
  if (/^(failed|errored|error)$/.test(status)) return 'failed'
  if (/^(shutdown|aborted|abort|closed|stopped|cancelled|canceled|interrupted)$/.test(status)) return 'stopped'
}

function reportAgent(agents: Map<string, Agent>, id: string, value: unknown, at: number, resume = false) {
  const status = statusName(value)
  const state = agentState(status)
  if (!id || !state) return
  const old = agents.get(id)
  if (old && old.at > at) return
  if (old && old.state !== 'active' && (old.state === state || state === 'stopped')) return
  if (!old && agents.size >= 64) agents.delete(agents.keys().next().value ?? '')
  // A previous run may have ended only in the child's own rollout.
  const start = state === 'active' && (old?.state !== 'active' || resume || status === 'resumed')
  const restarted = start ? !!old || resume || status === 'resumed' : old?.restarted
  agents.set(id, {state, at, started:start ? at : old?.started, restarted})
}

type Track = {
  id: string; parent: string; cwd: string; offset: number; size: number; inode: number; mtime: number; latest: number
  activity: number; turn: number; prompted?: number; nested: boolean
  active: boolean; act: Act; task: OwnWork | null; computer: number; until: number
  foreground?: boolean; spent?: Spent; cut?: Cut; compacted?: boolean
  focus?: Focus
  mcp?: McpCalls
  stack?: Doing['stack']
  waits?: Set<string>
  retrying?: boolean
  recovered?: number
  wake?: number
  results?: CommandResults
  reactions?: (Reaction & {at:number})[]
  compactAt?: number
  openCalls: Map<string, boolean>
  jobs?: Map<string, number>
  guests?: Guests
  cli?: boolean
  closedJobs?: Map<string, number>
  shell?: Exclude<Shell, 'running'>
  shellUntil?: number
  question?: string
  turnID?: string
  turnHint?: 'context' | 'submitted'
  retiredTurns?: string[]
  round: number
  plan?: boolean
  delivery?: { id: number; at: number; shown?: boolean }
  persistent?: boolean
  sleep?: {id:string; from:number; until:number}
  agents: Map<string, Agent>
  mail: { id: number; way: Mail['way']; target?: string }[]
}

// Only the structured clock call can extend the usual silence limit. Never
// interpret a command, a mention in chat, or another tool named "sleep".
function clockSleep(p: Fields, at: number, now: number) {
  if (p.type !== 'function_call' || p.namespace !== 'clock' || p.name !== 'sleep') return
  const id = str(p.call_id)
  const duration = parse(str(p.arguments)).duration_ms
  if (id && typeof duration === 'number' && Number.isInteger(duration) &&
      duration >= 5000 && duration <= MAX_SLEEP && at + duration > now) {
    return {id, from:at, until:at+duration}
  }
}

function react(t: Track, kind: Reaction['kind'], mini: boolean, at: number, now: number, nextEvent: () => number) {
  if (now - at >= SHELL_RESULT_MS) return
  t.reactions = [...(t.reactions?.slice(-2) ?? []), {id:nextEvent(),kind,mini,at}]
}

// The host and rollout can both report the same compaction. Suppress echoes
// and a late asynchronous start that arrives just after the finish.
function compact(t: Track, done: boolean, at: number, now: number, nextEvent: () => number) {
  if (t.compactAt && (at < t.compactAt || (t.compacted && at - t.compactAt < 1500))) return
  t.compactAt = at
  t.compacted = done
  delete t.mcp
  delete t.focus
  if (done) delete t.stack
  t.latest = Math.max(t.latest,at)
  t.activity = at
  t.active = true
  t.act = 'compact'
  t.until = at + (done ? 3000 : STALE)
  delete t.sleep
  if (done) react(t,'summary',false,at,now,nextEvent)
}

// A missing start can leave a new submission without an ID. Keep a small
// local history so a late item or completion cannot bind it to an old turn.
function bindTurn(t: Track, turn: string) {
  if (t.turnID && t.turnID !== turn) t.retiredTurns = [t.turnID, ...(t.retiredTurns?.slice(0,15) ?? [])]
  t.turnID = turn
  delete t.turnHint
}

// Track the work at the desk separately from the current pose. Most commands
// start and finish within one disk flush, so leave the screen visible briefly.
function consume(t: Track, record: Fields, now: number, nextEvent: () => number, nextRound: () => number) {
  const p = fields(record.payload)
  const kind = str(p.type)
  const message = record.type === 'event_msg'
  const item = message && (kind === 'item_started' || kind === 'item_completed') ? fields(p.item) : undefined
  const turn = str(p.turn_id) || str(item?.turn_id)
  // A detached process can finish on an old turn after a follow-up. Only the
  // exact live handle may cross the turn boundary. Do not rebind its parent.
  const exit=item?.type==='CommandExecution' && kind==='item_completed' ? item : message && kind==='exec_command_end' ? p : undefined
  const carried=!!exit && !!t.jobs?.has(String(exit.process_id)) && !!turn && turn!==t.turnID
  if (!carried && turn && t.retiredTurns?.includes(turn)) return
  if (item?.turn_id && item.turn_id !== turn) return
  const user = message && (kind === 'user_message' || item?.type === 'UserMessage')
  const implicit = user && ((!t.active && !!t.activity) || (!!t.turnHint && !!turn && turn !== t.turnID))
  const starts = implicit || (message && (kind === 'task_started' || kind === 'turn_started'))
  const completes = message && (kind === 'task_complete' || kind === 'turn_complete')
  // A context-only ID can predate an untagged user submission. Allow
  // its ordinary completion to correct that hint, never a plan or a
  // turn with an explicit start ID.
  if (!carried && !starts && turn && t.turnID && turn !== t.turnID) {
    if (!completes || !t.active || t.turnHint !== 'submitted' || t.plan || t.delivery) return
  }
  const stamp = Date.parse(str(record.timestamp))
  const time = Number.isFinite(stamp) ? Math.min(stamp, now) : t.mtime
  const sleep = record.type === 'response_item' && Number.isFinite(stamp) && stamp<=now
    ? clockSleep(p, time, now) : undefined
  // A matching result, interruption or new work also cancels an old sleep
  // during cold recovery. Usage and bookkeeping records do not wake it.
  const woke = t.sleep && record.type==='response_item' && kind==='function_call_output' && p.call_id===t.sleep.id
  if (t.sleep && (woke ||
    (record.type === 'response_item' && ['function_call','custom_tool_call','message','reasoning'].includes(kind)) ||
    (record.type === 'event_msg' && ['task_started','turn_started','user_message','task_complete',
      'turn_complete','turn_aborted','task_aborted','turn_failed','task_failed','error','agent_message','agent_reasoning'].includes(kind))
  )) delete t.sleep
  // A long clock wait can outlive the normal tail window. Its own mode
  // can still be present in the tail, even for a child with no DB entry.
  if (starts && now - time > STALE) {
    bindTurn(t,turn)
    delete t.persistent
    t.plan = implicit ? undefined : planMode(p)
    return
  }
  if (record.type === 'turn_context') {
    if (!t.turnID && turn) {
      t.turnID = turn
      t.turnHint = 'context'
    }
    if (typeof p.effort === 'string') t.persistent = p.effort === 'persistent'
    if (!t.turn || t.active) t.plan = planMode(p) ?? t.plan
    return
  }
  // A file timestamp alone is insufficient evidence of a running turn.
  if (now - time > STALE && !sleep) return
  if (woke) {
    t.activity=time
    if (now-time<2000) t.wake=nextEvent()
  }
  // The initial 512 KiB tail of a large session may begin well after both
  // task_started and turn_context. Desktop item records repeat the turn id.
  if (!carried && !starts && message && turn) bindTurn(t,turn)
  if (user && !turn && t.turnHint) t.turnHint = 'submitted'
  t.latest = Math.max(t.latest, time)
  const visitors=()=>t.guests ??= new Guests(nextEvent)
  const clearCalls = (boundary:'complete'|'next'|'abort') => {
    t.openCalls.clear()
    delete t.mcp
    delete t.waits
    delete t.retrying
    delete t.recovered
    delete t.wake
    delete t.question
    delete t.foreground
    if(boundary==='abort'){
      delete t.jobs
      delete t.guests
      delete t.closedJobs
    }else {
      t.guests?.boundary(t.jobs,boundary==='next')
      if(boundary==='next')delete t.closedJobs
    }
    delete t.results
    if(boundary!=='complete' || !t.guests?.last)delete t.reactions
    delete t.compactAt
    delete t.shell
    delete t.shellUntil
  }
  const show = (act: Act, duration = 0) => {
    delete t.sleep
    t.activity = time
    if (act !== 'done' || t.focus !== 'bind') delete t.focus
    t.act = act
    t.until = duration ? time + duration : 0
    t.active = !['idle', 'pause', 'done', 'lost', 'spent'].includes(act)
    if (!t.active) {
      clearCalls(act==='done'?'complete':'abort')
      delete t.plan
      // The final item and turn_complete can arrive in one disk flush.
      if (act !== 'done' || (!t.parent && t.delivery?.shown)) delete t.delivery
    }
    if (t.active) {
      delete t.cut
      delete t.spent
    }
  }
  if (sleep) {
    show('think')
    t.sleep=sleep
    delete t.mcp
    return
  }
  const work = (act: OwnWork | 'team', finished = false, focus?: Focus) => {
    if (act !== 'team') t.task = act
    show(act, finished ? 1800 : 0)
    if (focus) t.focus = focus
    if (t.retrying) {
      delete t.retrying
      if (now-time<2000) t.recovered = nextEvent()
    }
  }
  const useTool = (name: string, namespace?: unknown, done=false) =>
    work(tool(name,namespace),done,focusFor(name,namespace))
  const mcp = (id:string,name:string,server:unknown,done=false,item:Fields={}) => {
    if(done && id)t.openCalls.delete(id)
    if(name.includes('antigravity_') && (t.active || t.guests?.detached)){
      const args=fields(item.invocation).arguments ?? item.arguments
      visitors().bridge(id,name,server,args,time,done?item:undefined)
    }
    if(done && ((!t.active && t.act!=='idle') || (t.act==='compact' && !t.compacted)))return
    // A desktop or file tool keeps its more specific animation. The
    // generic cable is reserved for structural calls without one.
    const calls=t.mcp ??= new McpCalls()
    const act=tool(name,server)
    const assigned=calls.action(id,act,focusFor(name,server))
    if(assigned)return work(assigned.act,done,assigned.focus)
    if(done ? calls.end(id,item,time,nextEvent) : !id || calls.begin(id,time,nextEvent))work(act,done)
  }
  const wait = (id: string, done: boolean) => {
    if (!id) return
    if (done) t.waits?.delete(id)
    else if ((t.waits?.size ?? 0) < 64) {
      (t.waits ??= new Set()).add(id)
      if([...t.agents.values()].some(a=>a.state==='active'))visitors().peek('team',time)
    }
  }
  const reasoning = () => {
    // Reasoning often shares one disk flush with a tool result. Keep its
    // short display window, but let new work or an ending preempt it.
    if (t.until > time && (t.act === 'compact' || t.act === t.task)) return
    show(t.task ? 'think' : 'ponder')
  }
  const finishCommand = (item: Fields) => {
    const call = str(item.id) || str(item.call_id)
    const pid = typeof item.process_id === 'number' ? String(item.process_id) : str(item.process_id) || t.guests?.handle(call) || ''
    // The final poll can yield the same handle just after the exit record.
    // Keep a short, bounded memory of exits so it cannot restart the job.
    const handle = /^\d{1,16}$/.test(pid) ? pid : call ? 'call:' + call : ''
    if (!t.active && t.act !== 'idle' && !(t.act==='done' && t.jobs?.has(pid))) return true
    if (handle) {
      t.closedJobs ??= new Map()
      if ((t.closedJobs.get(handle) ?? 0) > time) return true
      if (t.closedJobs.size >= 64) t.closedJobs.delete(t.closedJobs.keys().next().value!)
      t.closedJobs.set(handle, time + SHELL_RESULT_MS)
    }
    const mini = !!t.jobs?.delete(pid)
    const result = outcome(item)
    const visit=visitors().finish(call,pid,item,time,result)
    t.results ??= new CommandResults()
    const kind = t.results.finish(item, result, time, mini, !t.jobs?.size)
    if (!mini) {
      delete t.foreground
      if (kind && !(visit && kind==='fixed')) react(t,kind,false,time,now,nextEvent)
      return false
    }
    t.activity = time
    if (result === 'failed' || !t.shell || t.shell === 'completed') t.shell = result
    if (!t.jobs?.size) {
      delete t.jobs
      t.shellUntil = time + SHELL_RESULT_MS
      if (kind && (kind !== 'fixed' || (!visit && t.shell === 'completed'))) react(t,kind,true,time,now,nextEvent)
    }
    return true
  }
  const agent = (id: string, status: unknown, resume = false) => reportAgent(t.agents, id, status, time, resume)
  const send = (way: Mail['way'], target?: string) => {
    if (now - time < 2500) t.mail = [...t.mail.slice(-3), { id: nextEvent(), way, ...(target && { target }) }]
  }
  if (record.type === 'compacted' || kind === 'compaction' || kind === 'context_compacted') {
    compact(t,true,time,now,nextEvent)
    return
  }
  if (record.type === 'response_item') {
    switch (kind) {
      case 'message':
        if (p.role === 'assistant') work('reply',false,phaseOf(p.phase))
        else if (p.role === 'user') {
          if (subagentNotice(p)) {
            if (t.active) {
              send('in')
              if (t.act === 'ponder') show('think')
            }
            break
          }
          if (t.question && Array.isArray(p.content) && p.content.some(part =>
            str(fields(part).text).startsWith('<send_user_message_question_reply>'))) delete t.question
          if (!t.active) show('ponder')
        }
        break
      case 'reasoning': reasoning(); break
      case 'agent_message': send('in'); break
      case 'web_search_call': work('web', true,'globe'); break
      case 'function_call':
      case 'custom_tool_call': {
        // Desktop can wrap a named tool inside the generic functions.exec tool.
        const id = str(p.call_id)
        const name = str(p.name)
        if (['exec','exec_command','write_stdin'].includes(name) || name.includes('antigravity_'))visitors().input(id,name,p,time,t.jobs)
        if (id && t.openCalls.size < 128) t.openCalls.set(id, ['exec','wait','exec_command','write_stdin'].includes(name))
        if (str(p.namespace).startsWith('mcp__') || name.startsWith('mcp__')) {
          mcp(id,name,p.namespace,false,p)
          break
        }
        if (name === 'request_user_input_async') t.question = 'async'
        else if (name === 'request_user_input' && id) t.question = id
        const nested = name === 'exec' ? /\btools\.([\w]+)/.exec(str(p.input))?.[1] : undefined
        if (waitingTool(nested ?? name)) wait(id,false)
        useTool(nested ?? name, p.namespace)
        break
      }
      case 'function_call_output':
      case 'custom_tool_call_output': {
        const id = str(p.call_id)
        wait(id,true)
        t.mcp?.output(id)
        if (t.question && t.question !== 'async' && t.question === id) delete t.question
        const exec = t.openCalls.get(id)
        if (t.openCalls.delete(id) && t.active) t.activity = time
        if (exec===false && t.active)t.guests?.output(id,p.output,[],time)
        if (exec && t.active) {
          const jobs = yieldedJobs(p.output).filter(job => (t.closedJobs?.get(job) ?? 0) <= time)
          const result=t.guests?.output(id,p.output,jobs,time)
          if(result)finishCommand(result)
          if (jobs.length) {
            if (!t.jobs) {
              t.jobs = new Map()
              t.results?.resetBatch()
              delete t.shell
              delete t.shellUntil
            }
            for (const job of jobs) if (t.jobs.size < 64 || t.jobs.has(job)) t.jobs.set(job, time)
            delete t.foreground
            if (t.act === 'command' && !t.openCalls.size) show('think')
          }
        }
        if (t.active && t.act !== 'compact') t.until = time + 1800
        break
      }
    }
    return
  }
  if (record.type !== 'event_msg') return
  if (implicit) t.prompted = time
  switch (implicit ? 'task_started' : kind) {
    case 'task_started':
    case 'turn_started':
      if (t.turn && turn && turn === t.turnID) {
        if (t.active && !implicit) {
          bindTurn(t,turn)
          t.plan = planMode(p) ?? t.plan
        }
        break
      }
      if (implicit || t.turn || (t.turnID && turn !== t.turnID)) {
        t.round = nextRound()
        delete t.persistent
        delete t.plan
      }
      t.plan = implicit ? undefined : planMode(p) ?? t.plan
      delete t.delivery
      t.turn = time
      bindTurn(t,turn)
      t.task = null
      delete t.stack
      t.computer = (t.computer + 1) % 5
      t.mail = []
      clearCalls('next')
      // A prompt supersedes provisional spawns, but an explicit close still
      // overrides an older, unfinished tool record in the child's file.
      for (const [id, agent] of t.agents) {
        if (agent.state === 'active') t.agents.delete(id)
        else delete agent.state
      }
      delete t.compacted
      show('ponder')
      break
    case 'user_message': delete t.question; t.prompted = time; show('ponder'); break
    case 'agent_message': work('reply',false,phaseOf(p.phase)); break
    case 'agent_reasoning': reasoning(); break
    case 'task_complete':
    case 'turn_complete': {
      if (t.spent || t.cut || t.act === 'done') break
      const state = p.status == null ? 'finished' : agentState(statusName(p.status))
      if (state === 'failed' || state === 'stopped') {
        t.cut = state
        show(state === 'failed' ? 'lost' : 'pause', 15_000)
      } else if (state === 'finished') show('done', FINISH_MS)
      else show('idle')
      break
    }
    case 'task_aborted':
    case 'turn_aborted':
      t.cut = 'stopped'
      show('pause', 15_000)
      break
    case 'stream_error': t.retrying = true; show('stuck', 15_000); break
    case 'task_failed':
    case 'turn_failed':
    case 'error': {
      const error = p.codex_error_info
      if (/usage_limit|rate_limit|usageLimit|rateLimit/.test(str(error) || Object.keys(fields(error))[0] || '')) {
        t.spent = { how: 'slump', from: time, isAtDesk: !!t.task }
        show('spent', STALE)
      } else {
        t.cut = 'failed'
        show('lost', 15_000)
      }
      break
    }
    case 'token_count': {
      // Only three coarse levels, never predict when compaction will start.
      const info=fields(p.info)
      const used=fields(info.last_token_usage).total_tokens, window=info.model_context_window
      if (typeof used==='number' && Number.isSafeInteger(used) && used>=0 &&
          typeof window==='number' && Number.isSafeInteger(window) && window>0) {
        const ratio=used/window
        t.stack=ratio>=.90 ? 3 : ratio>=.75 ? 2 : ratio>=.50 ? 1 : undefined
      }
      const limits = fields(p.rate_limits)
      const until = Math.max(...[limits.primary, limits.secondary].map(fields)
        .filter(w => w.used_percent === 100 && typeof w.resets_at === 'number')
        .map(w => Number(w.resets_at) * 1000))
      if (until > now && Number.isFinite(until)) {
        t.spent = { how: 'slump', from: time, until, isAtDesk: !!t.task }
        show('spent', until - time)
      }
      break
    }
    case 'exec_command_begin':
      visitors().begin(str(p.call_id)||str(p.id),p.command,p.process_id,time)
      t.foreground = true; work('command'); break
    case 'exec_command_end': if (!finishCommand(p)) work('command', true); break
    case 'patch_apply_begin': work('code',false,'tailor'); break
    case 'patch_apply_end': work('code', true,'tailor'); break
    case 'web_search_begin': work('web',false,'globe'); break
    case 'web_search_end': work('web', true,'globe'); break
    case 'mcp_tool_call_begin':
    case 'mcp_tool_call_end': {
      const invocation=fields(p.invocation)
      mcp(str(p.call_id)||str(p.id),str(invocation.tool ?? p.tool),invocation.server ?? p.server,kind==='mcp_tool_call_end',p)
      break
    }
    case 'collab_agent_spawn_end': agent(str(p.new_agent_id), p.status ?? 'started'); break
    case 'collab_resume_end': agent(str(p.receiver_thread_id), p.status ?? 'resumed', true); break
    case 'collab_close_end': agent(str(p.receiver_thread_id), 'closed'); break
    case 'collab_waiting_begin': wait(str(p.call_id)||'collab',false); work('team'); break
    case 'collab_waiting_end':
      wait(str(p.call_id)||'collab',true)
      for (const [id, status] of Object.entries(fields(p.statuses))) agent(id, status)
      break
    case 'item_started':
    case 'item_completed': {
      const item = fields(p.item)
      const done = kind === 'item_completed'
      if (str(item.type).toLowerCase() === 'plan') {
        if (done && t.plan !== false && !t.delivery && (t.active || !t.turn && t.act === 'idle')) {
          t.plan = true
          t.delivery = {id: nextEvent(), at: time}
          work('reply', true)
        }
        break
      }
      switch (item.type) {
        case 'UserMessage':
          delete t.question
          t.prompted = time
          show('ponder')
          break
        case 'Reasoning':
          if (t.active) reasoning()
          break
        case 'Extension':
          if (str(item.kind).startsWith('web.')) work('web', done,'globe')
          break
        case 'CollabAgentToolCall': {
          // Desktop emits the status of the call separately from the receivers.
          // A completed spawn may still have a pending_init child. A completed
          // receiver can include its whole reply, so consume only the state key.
          const tool = str(item.tool).replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase()
          if (waitingTool(tool) || tool==='wait') wait(str(item.call_id) || str(item.id) || 'collab',done)
          const states = fields(item.agents_states ?? item.agentsStates)
          const receivers = new Set(Object.keys(states))
          const ids = item.receiver_thread_ids ?? item.receiverThreadIds
          if (Array.isArray(ids)) {
            for (const value of ids) if (str(value)) receivers.add(str(value))
          }
          const targets = item.receiver_agents ?? item.receiverAgents
          if (Array.isArray(targets)) {
            for (const entry of targets) {
              const id = str(fields(entry).thread_id ?? fields(entry).threadId)
              if (id) receivers.add(id)
            }
          }
          const ok = done && (!item.status || ['completed','succeeded'].includes(statusName(item.status)))
          for (const id of receivers) {
            const status = states[id]
            if (ok && tool === 'close_agent') agent(id, 'closed')
            else if (status) agent(id, status, ok && tool === 'resume_agent')
            else if (ok && (tool === 'spawn_agent' || tool === 'resume_agent')) agent(id, 'started', tool === 'resume_agent')
            if (ok && (tool === 'send_input' || tool === 'send_message')) send('out', id)
          }
          if (t.active) work('team', done)
          break
        }
        case 'SubAgentActivity': {
          const id = str(item.agent_thread_id ?? item.agentThreadId)
          const status = statusName(item.kind ?? item.status)
          if (status === 'interacted') send('out', id)
          else agent(id, status)
          if (t.active || t.agents.get(id)?.state === 'active') work('team', true)
          break
        }
        case 'CommandExecution': {
          const parts = Array.isArray(item.parsed_cmd) ? item.parsed_cmd : []
          const read = parts.length > 0 && parts.every(c => ['read', 'search', 'list_files'].includes(str(fields(c).type)))
          if (!done || item.status === 'in_progress' || item.status === 'inProgress') {
            visitors().begin(str(item.id)||str(item.call_id),item.command,item.process_id,time)
            t.foreground = true
          } else if (finishCommand(item)) break
          // For a pipeline use the most distinctive confirmed sub-operation.
          const focus = parts.some(c=>fields(c).type==='search') ? 'lens' :
            parts.some(c=>fields(c).type==='list_files') ? 'drawer' : 'book'
          work(read ? 'read' : 'command', done, read ? focus : undefined)
          break
        }
        case 'WebSearch': work('web', done,'globe'); break
        case 'FileChange': work('code', done,'tailor'); break
        case 'ImageView': work('read', done,'photo'); break
        case 'McpToolCall':
          mcp(str(item.id)||str(item.call_id),str(item.tool),item.server,
            done && item.status!=='in_progress' && item.status!=='inProgress',item)
          break
        case 'ContextCompaction': compact(t,done,time,now,nextEvent); break
        case 'AgentMessage': work('reply',false,phaseOf(item.phase)); break
      }
      break
    }
  }
}

// Windows rollouts may use the extended-length prefix and a different drive letter case.
function workingDirectory(path:string){
  const absolute=resolve(path)
  return process.platform==='win32' ? toNamespacedPath(absolute).toLowerCase() : absolute
}

// On NTFS an open rollout can retain its original last-write time for the
// entire turn. ChangeTime advances on append. Preserve explicit backdating
// of restored files, and still require a fresh event inside the bounded tail.
function rolloutTime(stat:{mtimeMs:number;ctimeMs:number;birthtimeMs:number}){
  return process.platform==='win32' && stat.mtimeMs>=stat.birthtimeMs
    ? Math.max(stat.mtimeMs,stat.ctimeMs) : stat.mtimeMs
}

// Scan only Codex's date folders. A resumed thread can be in an old folder.
// No symlink following, no writes, and no persistent open descriptors.
function discover(dir: string, since: number, depth = 0, out: [string, number][] = []) {
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory() && depth < 3 && /^\d{2,4}$/.test(entry.name)) discover(path, since, depth + 1, out)
      if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue
      const stat = lstatSync(path, { throwIfNoEntry: false })
      if (stat && rolloutTime(stat) >= since) out.push([path, rolloutTime(stat)])
    }
  } catch { /* Missing, private or concurrently archived. Try again next scan. */ }
  return out
}

function pending(t: Track) {
  return !!t.jobs || !!t.guests?.detached || t.active &&
    (!!t.sleep || !!t.mcp?.pending || t.openCalls.size > 0 || !!t.foreground || !!t.guests?.pending)
}
function fresh(t: Track, now: number, limit: number) {
  if (t.sleep) return t.active && now < t.sleep.until
  if(t.jobs && now - Math.max(...t.jobs.values())<=limit || t.guests?.detached && now-t.guests.latest<=limit)return true
  return t.active && now - t.activity <= (pending(t) ? limit : HELPER_FRESH)
}

function update(path: string, previous: Track | undefined, now: number, nextEvent: () => number, nextRound: () => number, limit: number) {
  const info = lstatSync(path, { throwIfNoEntry: false })
  if (!info?.isFile()) return
  const old = now - rolloutTime(info) > STALE
  const recover = !previous && old
  if (old && previous &&
      !(previous.inode === info.ino && pending(previous) && fresh(previous, now, limit))) return
  if (previous && previous.size === info.size && previous.inode === info.ino && previous.mtime === info.mtimeMs) return previous
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | constants.O_NONBLOCK)
  try {
    const { size, mtimeMs: mtime, ino: inode } = fstatSync(fd)
    const chunk = (offset: number, limit = TAIL) => {
      const buf = Buffer.allocUnsafe(Math.min(limit, size - offset))
      return buf.subarray(0, readSync(fd, buf, 0, buf.length, offset))
    }
    // Only the first desktop scan considers old paths. Rule out ordinary
    // files cheaply, even if a long-running session is hundreds of MB.
    const tail = recover ? chunk(Math.max(0,size-SLEEP_TAIL)) : undefined
    if (tail && !tail.includes('"sleep"')) return
    let t = previous
    if (!t || t.inode !== inode || size <= t.size) {
      let first = chunk(0, 32 * 1024)
      if (!first.includes(10) && first.length < size) first = chunk(0)
      const end = first.indexOf(10)
      if (end < 0) return
      const meta = parse(first.toString('utf8', 0, end))
      if (meta.type !== 'session_meta') return
      const m = fields(meta.payload)
      // Internal review runs also have a parent thread, but are not user agents.
      const source = fields(m.source).subagent
      const spawn = fields(fields(source).thread_spawn)
      if (m.thread_source === 'guardian_review' || (source && !spawn.parent_thread_id)) return
      const parent = str(spawn.parent_thread_id) || str(m.parent_thread_id)
      const id = str(m.id) || str(m.session_id)
      if (!id) return
      const cli=!parent && (m.source==='exec' || m.source==='cli') && !/desktop|vscode/i.test(str(m.originator))
      t = { id, parent, cli, nested: Number(spawn.depth) > 1, round: nextRound(), turn: 0, activity: 0, cwd: str(m.cwd), offset: end + 1, size, inode, mtime, latest: 0, active: false, act: 'idle',
        task: null, computer: 0, until: 0, openCalls: new Map(), agents: new Map(), mail: [] }
    }
    t.mtime = mtime
    t.size = size
    const start = size - (tail?.length ?? TAIL)
    const offset = Math.max(t.offset, start)
    const buf = tail ? tail.subarray(offset-start) : chunk(offset)
    // Never retain partial lines. Resume at the first unread byte next poll,
    // including when a multibyte UTF-8 character spans two writes.
    let pos = offset > t.offset ? buf.indexOf(10) + 1 : 0
    for (let end; (end = buf.indexOf(10, pos)) !== -1; pos = end + 1) {
      consume(t, parse(buf.toString('utf8', pos, end)), now, nextEvent, nextRound)
      t.offset = offset + end + 1
    }
    if (recover && !t.sleep) return
    return t
  } finally { closeSync(fd) }
}

type Root = Pick<Track, 'id' | 'cwd' | 'latest' | 'mtime' | 'turn' | 'prompted' | 'activity' | 'mail' | 'active' | 'act' | 'plan' | 'delivery' |
  'until' | 'task' | 'question' | 'computer' | 'compacted' | 'reactions' | 'jobs' | 'shell' | 'spent' | 'turnID' | 'persistent' | 'sleep' | 'focus' | 'stack' | 'waits' | 'wake' | 'recovered' | 'mcp' | 'guests'> & {round?:number}

// Resolve a close or failure before ranking sessions. Otherwise a finished agent
// can keep its parent selected when another chat still has real work to show.
function crew(root: Root, children: Track[], reports: Map<string, Agent> | undefined, now: number, limit: number) {
  // Keep the source track inside the watcher. Only the activity projection
  // below is allowed to cross the bridge.
  const agents = new Map<string, Report>(reports)
  for (const [id, agent] of agents) {
    if (agent.state === 'active' && now - agent.at > SPAWN_GRACE) agents.delete(id)
  }
  let lastWork = 0
  for (const child of children) {
    // Persistent chats can finish a turn and start another while a child is
    // still inside a tool. A task start, token update or old spawn is weaker
    // evidence and must not keep an abandoned helper alive across that boundary.
    const priorTurn = root.act === 'done' ? child.activity <= root.activity : child.activity < root.turn
    const terminal = child.act === 'done' ? 'finished' : child.cut
    const recentResult = terminal && child.activity >= root.turn && now - child.activity < RESULT_MS
    if (!child.activity || (priorTurn && !pending(child) && !recentResult)) continue
    // A provisional resume can expire before the new child log appears.
    // Its timestamp still rules out the previous turn's tool or result.
    const event = reports?.get(child.id)
    if (event?.started && event.started > child.activity && (terminal || event.restarted)) continue
    // Keep the timestamp of an observed result. A later wait echo or
    // cleanup must not open another 2.5 s window for the same outcome.
    const echo = terminal && (event?.state === 'stopped' || event?.state === terminal)
    if (event && event.state !== 'active' && event.at >= child.activity && !echo) {
      agents.set(child.id, {...event, source:child})
      continue
    }
    const active = fresh(child, now, limit)
    agents.set(child.id, {state:active ? 'active' : terminal, at:child.activity, source:child, started:event?.started})
    if (active) lastWork = Math.max(lastWork, child.activity)
  }
  const live = root.active || !!root.jobs || !!root.guests?.detached || ((root.act === 'idle' || root.act === 'done') && !!lastWork)
  const rank = !live ? 0 : lastWork ? 3 : [...agents.values()].some(agent => agent.state === 'active') ? 2 : 1
  return { root, agents, rank, latest: Math.max(root.latest, lastWork) }
}

function inferredRoot(id:string, cwd:string, active:boolean): Root {
  return {id, cwd, latest:0, mtime:0, turn:0, activity:0, mail:[],
    active, act:active ? 'team' : 'idle', until:0, task:null, computer:0}
}

// A codex exec --json child can also turn up in our normal bounded scan.
// Fold it into its guest only on a unique, explicit stream ID and CLI metadata.
// CWD or launch time alone could hide an unrelated user's terminal session.
function linkGuests(all: Track[], session?:string){
  const claims=new Map<string,number>()
  for(const host of all)for(const v of host.guests?.codex ?? []){
    if(v.thread && v.thread!==host.id)claims.set(v.thread,(claims.get(v.thread)??0)+1)
  }
  const linked=new Set<Track>()
  for(const host of all)for(const v of host.guests?.codex ?? []){
    if(!v.thread || claims.get(v.thread)!==1 || v.thread===session)continue
    const child=all.find(t=>t.id===v.thread && t!==host && t.cli)
    if(!child)continue
    linked.add(child)
    switch(child.act){
      case 'command':case 'read':case 'code':case 'reply':case 'web':case 'ponder':case 'think':v.act=child.act
    }
  }
  return linked.size ? all.filter(t=>!linked.has(t)) : all
}

function select(all: Track[], options: WatchOptions, now: number, current: string, limit: number) {
  const children = new Map<string, Track[]>()
  const roots: Root[] = []
  const parents = new Map(all.map(t => [t.id,t.parent]))
  const known = new Set(parents.keys())
  const reports = new Map<string, Map<string, Agent>>()
  for (const t of all) {
    // A team-wide wait can also name grandchildren. Route each result
    // to its recorded direct parent before assigning any local IDs.
    for (const [id, agent] of t.agents) {
      const owner = parents.get(id) ?? t.id
      if (!owner || owner === id) continue
      known.add(id)
      let group = reports.get(owner)
      if (!group) reports.set(owner, group = new Map())
      const old = group.get(id)
      if (!old || agent.at > old.at || (agent.at === old.at && old.state === 'active')) group.set(id, agent)
    }
    if (options.session ? t.id === options.session : !t.parent) roots.push(t)
    if (!t.parent) continue
    const group = children.get(t.parent) ?? []
    group.push(t)
    children.set(t.parent, group)
  }
  // A parent waiting for a long job can fall outside the bounded file scan.
  // Reconstruct only its desk from a fresh direct child, never its transcript.
  for (const [id, group] of children) {
    if (known.has(id) || (options.session && options.session !== id)) continue
    const live = group.find(c => !c.nested && fresh(c, now, limit))
    const child = live ?? group.find(c => !c.nested && (c.act === 'done' || c.cut) && now - c.activity < RESULT_MS)
    if (child) roots.push(inferredRoot(id, child.cwd, !!live))
  }
  const teamFor = (root: Root) => crew(root, children.get(root.id) ?? [], reports.get(root.id), now, limit)
  const ranked = roots
    .filter(t => !options.cwd || (t.cwd && workingDirectory(t.cwd) === workingDirectory(options.cwd)))
    .map(teamFor)
    .sort((a, b) => Number(b.rank > 0) - Number(a.rank > 0) ||
      // A new user request should outrank background updates from another crew.
      (a.rank > 0 ? (b.root.prompted ?? 0) - (a.root.prompted ?? 0) : 0) ||
      b.rank - a.rank ||
      // Keep a live crew together while two parents and their helpers alternate writes.
      (a.rank === 3 ? Number(b.root.id === current) - Number(a.root.id === current) : 0) ||
      b.latest - a.latest || b.root.mtime - a.root.mtime)
  return { ranked, children, teamFor }
}

const idle = (): Doing => ({ act: 'idle', task: null, computer: 0, helpers: [], born: 0 })

/** Read recent session tails and return a function to stop polling. */
export function watch(options: WatchOptions, emit: (doing: Doing) => void): () => void {
  const dir = join(options.home || process.env.CODEX_HOME || join(homedir(), '.codex'), 'sessions')
  const limit = Math.max(HELPER_FRESH, Math.min(60 * 60_000, options.pendingMs ?? HELPER_FRESH))
  let pinned = ''
  const tracks = new Map<string, Track>()
  type Identity = { id: number; round?: number; source?: number; ended?: boolean; started?: number }
  const ids = new Map<string, Identity>()
  const seats = new Map<string, {seat: number; fromWork: boolean}>()
  // A missing row may be archived, filtered or hidden. Only a positive
  // receipt for the *same* publication can animate a read.
  const unreadAt = new Map<string,string>()
  let nextSeat = 0
  let born = 0, sequence = 0, lastScan = 0, previous = '', current = ''
  const nextEvent = () => ++sequence
  let roundSequence = 0
  const nextRound = () => ++roundSequence
  const identity = (key: string) => {
    let local = ids.get(key)
    if (!local) {
      if (ids.size >= 512) ids.delete(ids.keys().next().value ?? '')
      ids.set(key, local = {id:++born})
    }
    return local
  }
  const number = (key: string) => identity(key).id
  // A provisional spawn and the first matching child log are one run.
  // A different child turn or a restart after an end gets a new round
  // without changing the actor's ID or depending on the parent's turn.
  const memberRound = (key: string, agent: Report) => {
    const local = identity(key)
    const source = agent.source?.round
    if (!local.round || (source && local.source && local.source !== source) ||
        (agent.state === 'active' && local.ended) ||
        (!source && agent.started && (local.started || local.ended) && agent.started !== local.started)) {
      local.round = nextRound()
      local.source = undefined
    }
    if (source) local.source = source
    if (agent.started) local.started = agent.started
    local.ended = agent.state !== 'active'
    return local.round
  }
  const poll = () => {
    const now = Date.now()
    const scan = now - lastScan >= 1750
    const lookback = !lastScan && options.persistent ? MAX_SLEEP : STALE
    let paths = [...tracks.keys()]
    if (scan) {
      lastScan = now
      // A burst of helper logs cannot evict a confirmed long timer. Once
      // outside the discovery window it could not be found again until wake.
      const sleeping = paths.filter(path=>{
        const t=tracks.get(path)!
        return t.sleep && fresh(t,now,limit)
      })
      const recent = discover(dir, now - lookback).sort((a,b)=>b[1]-a[1]).slice(0,MAX_ACTIVE)
      paths=[...new Set([...sleeping,...recent.map(([path])=>path)])].slice(0,MAX_ACTIVE)
      // Keep observed outstanding calls through quiet periods without growing the tracked set.
      for (const [path, track] of tracks) {
        if (paths.includes(path)) continue
        if (paths.length < MAX_ACTIVE && pending(track) && fresh(track, now, limit)) paths.push(path)
        else tracks.delete(path)
      }
    }
    const signal = options.compaction?.(now)
    const persistent = (id: string, root?: Root, turn = root?.turnID) =>
      root?.persistent ?? options.persistent?.(id, turn || String(root?.turn ?? 0), now)
    for (const path of paths) {
      try {
        const t = update(path, tracks.get(path), now, nextEvent, nextRound, limit)
        if (!t) { tracks.delete(path); continue }
        t.mcp?.expire(now,limit,!previous)
        // Remember that the item existed, even when it was already history
        // at startup. Its duplicate must not turn into a new delivery.
        if (t.delivery && !previous) t.delivery.at = 0
        if (t.reactions) {
          if (!previous) delete t.reactions
          else t.reactions = t.reactions.filter(event => now - event.at < SHELL_RESULT_MS)
        }
        if (signal && t.turnID) {
          const mark = signal(t.id,t.turnID)
          if (mark && t.active && mark.at >= t.turn) compact(t,mark.phase === 'post',mark.at,now,nextEvent)
        }
        if (t.closedJobs) {
          for (const [id, until] of t.closedJobs) if (now >= until) t.closedJobs.delete(id)
          if (!t.closedJobs.size) delete t.closedJobs
        }
        if (t.jobs) {
          for (const [id, since] of t.jobs) if (now - since > limit) {
            t.jobs.delete(id)
            if (t.shell !== 'failed') t.shell = 'stopped'
          }
          if (!t.jobs.size) { delete t.jobs; delete t.shell }
        }
        t.guests?.expire(now,limit,!previous,t.jobs)
        if (t.shellUntil && now >= t.shellUntil) { delete t.shell; delete t.shellUntil }
        if (t.sleep && !persistent(t.id,t)) {
          // Missing/ordinary modes cannot resurrect an old desk.
          if (now-t.latest>STALE) { tracks.delete(path); continue }
          delete t.sleep
        }
        tracks.set(path,t)
      } catch { tracks.delete(path) }
    }
    const all = [...tracks.values()].filter(t => now - t.latest <= STALE || (pending(t) && fresh(t, now, limit)))
    pinned = options.pinCurrent?.() ? (pinned || current) : ''
    const { ranked, children, teamFor } = select(linkGuests(all,options.session), options, now, current, limit)
    const selected = pinned ? ranked.find(c => c.root.id === pinned) : ranked[0]
    current = selected?.root.id ?? ''
    type Team = ReturnType<typeof crew>
    type Links = Pick<Activity, 'helpers' | 'finished' | 'cut' | 'tiny'>
    // The same whitelist projects a main and each child. No transcript,
    // source track, command handle or raw thread/turn ID leaves this scope.
    const snapshot = ({root, rank}: Team, links: Links): Activity => {
      let act = root.act
      if (root.until && now >= root.until) act = root.active ? 'think' : 'idle'
      // Don't replay a finished response on first opening the companion.
      if (!previous && act === 'done') {
        root.until = now
        act = 'idle'
      }
      if (!previous) root.mail = []
      if (links.helpers.length && !root.plan &&
          (act === 'think' || act === 'ponder' || act === 'idle' || act === 'done')) act = 'team'
      const notes = root.mail.map(({ id, way, target }) => ({ id, way, ...(target && { to: number(target) }) }))
      const nap=root.act==='done' && (!!root.jobs || !!root.guests?.detached) && !links.helpers.length && !root.question
      if(nap)act='sleep'
      const isPersistent = !nap && (rank || act !== 'idle') && persistent(root.id, root)
      if (isPersistent && root.sleep && now < root.sleep.until) act='sleep'
      const delivery = root.delivery
      const delivered = delivery && now - delivery.at < RESULT_MS && (root.active || !delivery.shown)
      if (delivered) delivery.shown = true
      return { act, task: act === 'idle' || act === 'sleep' ? null : root.task, computer: root.computer, born,
        ...(root.round && {round:root.round}),
        ...root.guests?.snapshot(),
        ...(nap && {nap:true}),
        ...(root.active && root.plan && {plan:true}),
        ...(delivered && {planDelivered:delivery.id}),
        ...(isPersistent && {persistent:true}),
        ...(act==='sleep' && root.sleep && {timer:{from:root.sleep.from,until:root.sleep.until}}),
        ...(isPersistent && root.wake && {wake:root.wake}),
        ...(root.recovered && {recovered:root.recovered}),
        ...(root.waits?.size && {waiting:true}),
        ...(root.active && root.mcp?.signal && {mcp:root.mcp.signal}),
        ...(root.focus && (act===root.act) && {focus:root.focus}),
        ...(root.stack && root.active && {stack:root.stack}),
        ...links, mail: notes, isCompacted: root.compacted,
        ...(root.reactions?.length && {reactions:root.reactions.map(({id,kind,mini}) => ({id,kind,mini}))}),
        shell: root.jobs || root.guests?.detached ? 'running' : root.shell, spent: act === 'spent' ? root.spent : undefined,
        ...(root.question && {question:true}) }
    }
    const activity = (team: Team): Doing => {
      const members: Member[] = []
      const seen = new Set([team.root.id])
      // Keep a flat roster, but attach only immediate reports to each
      // actor. A child can finish in the same poll as its own children.
      const collect = (group: Team, of?: number): Links => {
        const helpers: number[] = [], finished: number[] = []
        const tiny: { id: number; of: number }[] = []
        const cut: { id: number; how: Cut }[] = []
        for (const [key, agent] of group.agents) {
          if (seen.has(key)) continue
          const state = agent.state
          if (!state || (state === 'active' ? group.rank < 2 : now - agent.at >= RESULT_MS)) continue
          seen.add(key)
          const id = number(key), round = memberRound(key, agent)
          if (state === 'active') helpers.push(id)
          else if (state === 'finished') finished.push(id)
          else cut.push({id, how:state})
          const child = agent.source ?? (children.has(key) ? inferredRoot(key, group.root.cwd, state === 'active') : undefined)
          const sub = child && teamFor(child)
          const links = sub ? collect(sub, id) : {helpers:[]}
          let own: Activity
          if (state === 'active') {
            for (const nested of links.helpers) tiny.push({id:nested, of:id})
            own = sub ? snapshot(sub, links) : {...idle(), act:'ponder', born}
          } else {
            // A parent may close a child while the last child record still
            // shows an open tool. Never replay that tool as a final pose.
            // Preserve a queued plan's identity through the short terminal
            // window. A later completion is not a second, ordinary hand-in.
            const delivery = state === 'finished' && child?.delivery
            own = { ...links, task:null, computer:child?.computer ?? 0, born,
              act:state === 'finished' ? 'done' : state === 'failed' ? 'lost' : 'pause',
              ...(child?.persistent && {persistent:true}),
              ...(state === 'finished' && child?.act === 'done' && child.focus === 'bind' && {focus:'bind'}),
              ...(delivery && delivery.at && {planDelivered:delivery.id}) }
          }
          members.push({...own, id, round, ...(of !== undefined && {of}), state, at:agent.at})
        }
        return {helpers:helpers.sort((a,b) => a-b), ...(finished.length && {finished}), cut, tiny}
      }
      const main = snapshot(team, collect(team))
      if (members.length) main.crew = members.sort((a,b) => a.id-b.id)
      return main
    }
    const doing = selected ? activity(selected) : idle()
    if (options.parallel?.()) {
      const receipts = options.receipts?.(now)
      const desks = new Map<string, Desk>()
      const add = (id: string, state: Doing, unread: boolean, fromWork: boolean) => {
        const seat = seats.get(id)?.seat ?? ++nextSeat
        seats.set(id, {seat, fromWork})
        desks.set(id, {...state, seat, ...(unread && {unread:true})})
      }
      for (const group of ranked) {
        const {root, rank} = group
        const receipt = receipts?.get(root.id)
        // Keep the last pose on a desk we actually saw working, independently
        // of how quickly a read receipt arrives. Never replay restored replies.
        // The longest optional usage-limit scene needs time to set the table.
        const ending = !root.active && seats.get(root.id)?.fromWork && (
          root.shell!=null || !!root.guests?.last ||
          (root.until > now && now - root.activity < (root.act === 'spent' ? 12_000 : FINISH_MS)) ||
          [...group.agents.values()].some(a => a.state && a.state !== 'active' && now - a.at < RESULT_MS))
        if (rank || ending) {
          add(root.id, group === selected ? doing : activity(group), !root.active && !!receipt?.unread, true)
        }
      }
      // Receipts outlive the short JSONL discovery window. A successful read
      // or archive removes just its desk, even when another chat is pinned.
      for (const [id, receipt] of receipts ?? []) {
        if (!receipt.unread || desks.has(id) || (options.session && id !== options.session)) continue
        if (options.cwd && !ranked.some(c => c.root.id === id)) continue
        const root = ranked.find(c => c.root.id === id)?.root
        add(id, {...idle(), ...(persistent(id, root, receipt.published) && {persistent:true})}, true, false)
      }
      const readSeats:number[]=[]
      if (!pinned && receipts) for (const [id,published] of unreadAt) {
        const receipt=receipts.get(id), seat=seats.get(id)?.seat
        const desk=desks.get(id)
        if (seat && receipt?.unread===false && receipt.published===published &&
            (!desk || desk.act==='done' || desk.act==='idle')) readSeats.push(seat)
      }
      if (readSeats.length) doing.readSeats=readSeats
      unreadAt.clear()
      if (!pinned && receipts) for (const [id,desk] of desks) {
        const receipt=receipts.get(id)
        if (desk.unread && receipt?.unread) unreadAt.set(id,receipt.published)
      }
      for (const id of seats.keys()) if (!desks.has(id)) seats.delete(id)
      if (!pinned) doing.desks = [...desks.values()].sort((a,b) => a.seat - b.seat)
      else if (desks.has(pinned)) doing.desks = [desks.get(pinned)!]
      if (!doing.desks?.length) delete doing.persistent
    } else unreadAt.clear()
    const key = JSON.stringify(doing)
    if (previous !== key) {
      previous = key
      emit(doing)
    }
  }
  poll()
  const timer = setInterval(poll, POLL)
  return () => clearInterval(timer)
}
