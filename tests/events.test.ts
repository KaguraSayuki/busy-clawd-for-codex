import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { markCompact, compactReader } from '../src/compaction'
import { readdirSync, statSync } from 'node:fs'
import { watch, type WatchOptions } from '../src/events'
import { persistentReader, receiptReader } from '../src/receipts'
import { DatabaseSync } from 'node:sqlite'
import type { Doing } from '../src/types'
import { Engine } from '../src/engine'
import { compose } from '../src/stage'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'

function fixture(t: TestContext) {
  const home = mkdtempSync(join(tmpdir(), 'busy-clawd-for-codex-'))
  const dir = join(home, 'sessions', '2025', '01', '04')
  const frames: Doing[] = []
  mkdirSync(dir, { recursive: true })
  let db: DatabaseSync | undefined
  const database = () => db = new DatabaseSync(join(home,'state_5.sqlite'))
  t.after(() => {
    db?.close()
    rmSync(home, { recursive: true, force: true })
  })
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: Date.now() })
  const file = (id: string) => join(dir, 'rollout-' + id + '.jsonl')
  const line = (type: string, payload: object) => JSON.stringify({ timestamp: new Date(), type, payload }) + '\n'
  const append = (id: string, text: string) => {
    appendFileSync(file(id), text)
    utimesSync(file(id), new Date(), new Date())
  }
  const start = (id: string, extra = {}) =>
    append(id, line('session_meta', { id, cwd: '/test', ...extra }) + line('event_msg', { type: 'task_started' }))
  const run = (options: WatchOptions = {}) => {
    const stop = watch({ home, ...options }, event => frames.push(event))
    t.after(stop)
    return stop
  }
  const tick = (ms = 350) => {
    t.mock.timers.tick(ms)
    return frames.at(-1)!
  }
  const event = (type: string, extra = {}, id = 'root') => append(id, line('event_msg', { type, ...extra }))
  return { database, home, file, frames, line, append, start, run, tick, event }
}

test('Persistent follows the current turn on each main, independently of helpers, focus and the timer',t=>{
  const {start,event,run,tick,append,line,frames}=fixture(t)
  const context=(id:string,turn_id:string,effort:string)=>append(id,line('turn_context',{turn_id,effort}))
  start('alpha')
  start('beta')
  start('child',{parent_thread_id:'beta'})
  event('task_started',{turn_id:'turn-alpha'},'alpha')
  context('alpha','turn-alpha','persistent')
  context('beta','turn-beta','ultra')
  context('child','turn-child','persistent')
  event('exec_command_begin',{},'alpha')
  event('web_search_begin',{},'beta')
  const receipts=new Map<string,{published:string;unread:boolean}>()
  let parallel=true, pin=false
  run({parallel:()=>parallel,pinCurrent:()=>pin,receipts:()=>receipts,
    persistent:()=>{throw Error('known effort must not query the database')}})
  const desks=tick().desks!
  const a=desks.find(d=>d.act==='command')!, b=desks.find(d=>d.act==='web')!
  assert.equal(a.persistent,true)
  assert.equal(b.persistent,undefined)
  assert.equal(b.helpers.length,1)
  event('user_message',{},'alpha')
  assert.equal(tick().persistent,true)
  pin=true
  assert.deepEqual(tick().desks!.map(d=>d.persistent),[true])
  parallel=false
  assert.equal(tick().persistent,true)
  pin=false
  parallel=true
  event('task_complete',{turn_id:'turn-alpha'},'alpha')
  receipts.set('alpha',{published:'turn-alpha',unread:true})
  const unread=tick().desks!.find(d=>d.unread)!
  assert.equal(unread.seat,a.seat)
  assert.equal(unread.persistent,true)
  event('task_started',{turn_id:'follow-up'},'alpha')
  context('alpha','follow-up','high')
  context('alpha','turn-alpha','persistent')
  const next=tick().desks!.find(d=>d.seat===a.seat)!
  assert.equal(next.persistent,undefined)
  assert.equal(next.unread,undefined)
  assert.doesNotMatch(JSON.stringify(frames),/alpha|beta|follow-up|turn-|ultra|effort/)
})

test('bounded tail fallback restores Persistent after restart, ignores archived and non-user threads and clears on read',t=>{
  const {database,home,start,run,tick,append,line,event}=fixture(t)
  const db=database()
  db.exec(`CREATE TABLE threads (id TEXT PRIMARY KEY,thread_source TEXT,archived INTEGER,reasoning_effort TEXT);
    INSERT INTO threads VALUES ('root','user',0,'persistent'),('saved','user',0,'persistent'),
      ('archived','user',1,'persistent'),('helper','subagent',0,'persistent');`)
  const reader=persistentReader(home)
  for (const id of ['archived','helper','unknown']) assert.equal(reader(id,'turn',Date.now()),false)
  start('root')
  append('root',line('turn_context',{turn_id:'turn-1',effort:'high'})+
    line('response_item',{type:'message',role:'user',content:'x'.repeat(530_000)}))
  event('exec_command_begin')
  const saved=new Map([['saved',{published:'last',unread:true}]])
  run({parallel:()=>true,persistent:reader,receipts:()=>saved})
  assert.deepEqual(tick().desks!.map(d=>d.persistent),[true,true])
  db.exec("UPDATE threads SET reasoning_effort='ultra' WHERE id='root'")
  event('task_started',{turn_id:'second'})
  assert.equal(tick().desks![0].persistent,undefined)
  event('task_complete',{turn_id:'second'})
  saved.clear()
  assert.deepEqual(tick(5000).desks,[])
  assert.equal(tick().persistent,undefined)
  assert.equal(tick().act,'idle')
  db.exec('DROP TABLE threads')
  assert.equal(reader('root','third',Date.now()),false)
})

const snooze = (duration_ms=43_200_000, namespace='clock') => ({
  type:'function_call',namespace,name:'sleep',call_id:'private-sleep',
  arguments:JSON.stringify({duration_ms})
})

test('a 12-hour Persistent sleep survives silence and restart alongside two busy desks and wakes in place',t=>{
  const {start,run,append,line,tick,frames,event}=fixture(t)
  const options={parallel:()=>true,pendingMs:30*60_000,persistent:()=>true}
  start('nap')
  append('nap','x'.repeat(600_000)+'\n'+line('response_item',snooze())+line('token_usage_record',{}))
  const stop=run(options)
  assert.equal(tick().act,'sleep')
  t.mock.timers.setTime(Date.now()+66*60_000)
  start('alpha')
  start('beta')
  const check=()=>{
    const desks=tick(2100).desks!
    assert.equal(desks.length,3)
    assert.equal(desks.filter(d=>d.persistent).length,3)
    const asleep=desks.filter(d=>d.act==='sleep')
    assert.equal(asleep.length,1)
    return asleep[0].seat
  }
  check()
  stop()
  run(options)
  const sleeping=check()
  append('nap',line('response_item',{type:'function_call_output',call_id:'unrelated'}))
  assert.equal(tick().desks!.find(d=>d.seat===sleeping)?.act,'sleep')
  append('nap',line('response_item',{type:'function_call_output',call_id:'private-sleep'}))
  assert.equal(tick().desks!.find(d=>d.seat===sleeping)?.act,'think')
  event('web_search_begin',{},'nap')
  assert.equal(tick().desks!.find(d=>d.seat===sleeping)?.act,'web')
  assert.doesNotMatch(JSON.stringify(frames),/private-sleep|43200000|duration_ms|alpha|beta|clock/)
})

test('a wave of new helper and review logs cannot evict an observed long sleep',t=>{
  const {start,run,append,line,tick}=fixture(t)
  start('quiet')
  append('quiet',line('response_item',snooze()))
  run({parallel:()=>true,persistent:()=>true})
  const seat=tick().desks![0].seat
  t.mock.timers.setTime(Date.now()+66*60_000)
  for (let i=0;i<50;i++) start('job'+i,{thread_source:'guardian_review'})
  const desks=tick(2100).desks!
  assert.deepEqual(desks.map(d=>[d.seat,d.act]),[[seat,'sleep']])
})

test('expired, interrupted, superseded and unrelated sleeps cannot revive a stale desk',t=>{
  const {start,run,append,line,tick,event}=fixture(t)
  for (const id of ['aborted','done','returned','prompt','newer','expired','untrusted','oversized','ordinary','valid']) {
    start(id)
    const duration=id==='expired'?60_000:id==='oversized'?43_200_001:43_200_000
    append(id,line('response_item',snooze(duration,id==='untrusted'?'other':'clock')))
  }
  event('turn_aborted',{},'aborted')
  event('task_complete',{},'done')
  event('user_message',{},'prompt')
  event('task_started',{},'newer')
  append('returned',line('response_item',{type:'function_call_output',call_id:'private-sleep'}))
  const then=Date.now()
  t.mock.timers.setTime(then+65*60_000)
  run({parallel:()=>true,persistent:id=>id!=='ordinary'})
  assert.deepEqual(tick().desks!.map(d=>d.act),['sleep'])
  t.mock.timers.setTime(then+43_200_000)
  assert.deepEqual(tick(2100).desks,[])
  assert.equal(tick().act,'idle')
})

test('brief waits do not nap, and live sleep clears on another message, cancellation or completion',t=>{
  const {start,run,append,line,tick,event}=fixture(t)
  start('root')
  append('root',line('turn_context',{effort:'persistent'}))
  run({parallel:()=>true})
  const call=(ms:number)=>append('root',line('response_item',snooze(ms)))
  call(500)
  assert.notEqual(tick().act,'sleep')
  for (const kind of ['user_message','turn_aborted','task_complete']) {
    call(120_000)
    assert.equal(tick().act,'sleep')
    event(kind)
    assert.notEqual(tick().act,'sleep')
  }
})

test('parallel seats keep their actions, helpers and identity across replies, unread completion and read', t=>{
  const {start,event,run,tick,frames}=fixture(t)
  const markers=new Map<string,{published:string;unread:boolean}>()
  let pin=false,parallel=true
  start('alpha')
  start('beta')
  start('helper',{parent_thread_id:'alpha'})
  start('hidden',{thread_source:'guardian_review'})
  event('task_started',{turn_id:'turn-alpha'},'alpha')
  event('task_started',{turn_id:'turn-beta'},'beta')
  event('exec_command_begin',{},'alpha')
  event('web_search_begin',{},'beta')
  run({parallel:()=>parallel,pinCurrent:()=>pin,receipts:()=>markers})
  const first=tick().desks!
  assert.equal(first.length,2)
  const a=first.find(d=>d.act==='command')!, b=first.find(d=>d.act==='web')!
  assert.equal(a.helpers.length,1)
  assert.equal(b.helpers.length,0)
  event('user_message',{},'beta')
  assert.deepEqual(tick().desks!.map(d=>d.seat),first.map(d=>d.seat))
  pin=true
  assert.deepEqual(tick().desks!.map(d=>d.seat),[b.seat])
  event('task_complete',{},'helper')
  event('task_complete',{turn_id:'turn-alpha'},'alpha')
  markers.set('alpha',{published:'turn-alpha',unread:true})
  pin=false
  assert.deepEqual(tick().desks!.filter(d=>d.unread).map(d=>d.seat),[a.seat])
  event('task_started',{turn_id:'follow-up'},'alpha')
  assert.equal(tick().desks!.find(d=>d.seat===a.seat)?.unread,undefined)
  assert.equal(tick().desks!.length,2)
  event('task_complete',{turn_id:'follow-up'},'alpha')
  markers.set('alpha',{published:'turn-alpha',unread:false})
  assert.equal(tick().desks!.length,2,'previous turn is not a read of the new result')
  markers.set('alpha',{published:'follow-up',unread:true})
  event('task_complete',{turn_id:'turn-beta'},'beta')
  markers.set('beta',{published:'turn-beta',unread:true})
  assert.equal(tick().desks!.filter(d=>d.unread).length,2)
  parallel=false
  assert.equal(tick().desks,undefined)
  parallel=true
  t.mock.timers.setTime(Date.now()+40*60_000)
  assert.equal(tick(2100).desks!.length,2)
  markers.set('alpha',{published:'follow-up',unread:false})
  assert.deepEqual(tick().desks!.map(d=>d.seat),[b.seat])
  markers.set('beta',{published:'turn-beta',unread:false})
  const last=tick()
  assert.deepEqual(last.desks,[])
  assert.equal(last.act,'idle')
  assert.doesNotMatch(JSON.stringify(frames),/alpha|beta|follow-up|hidden|turn-/)
})

test('publication does not suppress a live celebration or replay it on an unread restart', t=>{
  const {start,run,tick,event}=fixture(t)
  const markers=new Map<string,{published:string;unread:boolean}>()
  const options={parallel:()=>true,receipts:()=>markers}
  start('root')
  start('other')
  event('task_started',{turn_id:'end'})
  event('web_search_begin')
  const stop=run(options)
  const seat=tick().desks!.find(d=>d.act==='web')!.seat
  const play=playback(tick)
  play(2800,seat)
  event('task_complete',{turn_id:'end'})
  markers.set('root',{published:'end',unread:true})
  const reply=tick().desks!.find(d=>d.seat===seat)!
  assert.equal(reply.unread,true)
  assert.equal(reply.act,'done')
  assert.ok(play(3150,seat).has('celebrate'))
  assert.equal(tick(1800).desks!.find(d=>d.seat===seat)?.act,'idle')
  stop()
  run(options)
  assert.equal(tick().desks!.find(d=>d.unread)?.act,'idle')
  markers.clear()
  assert.equal(tick().desks!.length,1)
  event('task_complete',{turn_id:'read'},'other')
  markers.set('other',{published:'read',unread:false})
  assert.equal(tick().desks![0].act,'done')
  assert.deepEqual(tick(4800).desks,[])
})

test('a neighboring live desk does not hide a pause, error or optional usage-limit scene',t=>{
  const {start,run,event,tick,append,line}=fixture(t)
  start('root')
  start('other')
  run({parallel:()=>true})
  for (const [kind,scene] of [['turn_aborted','pause'],['error','lost'],['slump','nap'],['nightcap','spent'],['bar','bar']]) {
    event('task_started')
    append('root',line('turn_context',{effort:'persistent'}))
    event('web_search_begin')
    const seat=tick().desks!.find(d=>d.act==='web')!.seat
    const play=playback(tick,{'spent/*':false,['spent/'+kind]:true})
    play(3000,seat)
    const limit=['slump','nightcap','bar'].includes(kind)
    if (limit) event('error',{codex_error_info:'usage_limit'})
    else event(kind)
    event('task_complete')
    assert.ok(tick().desks!.find(d=>d.seat===seat)?.persistent)
    assert.ok(play(limit?8500:3200,seat).has(scene),scene)
    assert.equal(tick(limit?4400:2000).desks!.length,1)
  }
})

test('local read receipts survive a restart and a missing database, never revive old, archived or child threads',t=>{
  const {database,home,start,event,run,tick,frames}=fixture(t)
  const db=database()
  db.exec(`CREATE TABLE thread_read_receipts(thread_id TEXT PRIMARY KEY,first_unread_turn TEXT,last_published_turn TEXT);
    CREATE TABLE threads(id TEXT PRIMARY KEY,thread_source TEXT,archived INTEGER,updated_at_ms INTEGER);`)
  const reader=receiptReader(home,home)
  assert.equal(reader(Date.now())?.size,0)
  const add=(id:string,kind='user',archived=0,at=Date.now()+2000)=>{
    db.prepare('INSERT INTO threads VALUES (?,?,?,?)').run(id,kind,archived,at)
    db.prepare('INSERT INTO thread_read_receipts VALUES (?,?,?)').run(id,'unread','published')
  }
  add('root')
  add('child','subagent')
  add('archived','user',1)
  add('history','user',0,Date.now()-100_000)
  start('root')
  event('task_complete',{turn_id:'published'})
  const stop=run({parallel:()=>true,receipts:reader})
  assert.equal(tick(1400).desks!.filter(x=>x.unread).length,1)
  stop()
  t.mock.timers.setTime(Date.now()+3600_000)
  const resumed=receiptReader(home,home)
  run({parallel:()=>true,receipts:resumed})
  const restored=tick().desks!
  assert.equal(restored.length,1)
  db.exec('ALTER TABLE thread_read_receipts RENAME TO migrating')
  assert.equal(tick(1400).desks!.length,1)
  db.exec('ALTER TABLE migrating RENAME TO thread_read_receipts')
  assert.equal(db.prepare('SELECT first_unread_turn AS turn FROM thread_read_receipts WHERE thread_id=?').get('root')?.turn,'unread')
  db.exec("UPDATE thread_read_receipts SET first_unread_turn=NULL WHERE thread_id='root'")
  assert.equal(tick(2800).desks!.length,0)
  assert.deepEqual(frames.flatMap(f=>f.readSeats??[]),[restored[0].seat])
})

test('inline question cards stay raised after async receipt and clear on reply, output or abort', t => {
  const {line,append,start,run,tick,event}=fixture(t)
  const put=(payload:object)=>append('root',line('response_item',payload))
  start('root')
  run()
  put({type:'function_call',name:'request_user_input_async',arguments:'private question',call_id:'sensitive-id'})
  put({type:'function_call_output',call_id:'sensitive-id',output:'accepted'})
  assert.equal(tick().question,true)
  assert.doesNotMatch(JSON.stringify(tick()),/sensitive-id|private question|accepted/)
  put({type:'message',role:'user',content:[{type:'input_text',text:'<send_user_message_question_reply>\nREDACTED'}]})
  assert.equal(tick().question,undefined)
  put({type:'function_call',name:'request_user_input',call_id:'synchronous'})
  assert.equal(tick().question,true)
  put({type:'function_call_output',call_id:'synchronous'})
  assert.equal(tick().question,undefined)
  put({type:'function_call',name:'request_user_input_async',call_id:'cancelled'})
  assert.equal(tick().question,true)
  event('turn_aborted')
  assert.equal(tick().question,undefined)
})

test('incremental tail only emits work categories, and handles incomplete or malformed records', t => {
  const { frames, line, append, start, run, tick, event } = fixture(t)
  start('root')
  const stop = run()
  assert.equal(frames[0]?.act, 'ponder')
  const call = line('response_item', { type: 'function_call', name: 'apply_patch', arguments: 'a secret' })
  append('root', 'broken\n' + call.slice(0, -3))
  assert.equal(tick().act, 'ponder')
  append('root', call.slice(-3))
  assert.equal(tick().act, 'code')
  append('root', line('response_item', { type: 'function_call_output', output: 'a secret' }))
  assert.equal(tick().act, 'code')
  assert.equal(tick(2100).act, 'think')
  append('root', line('response_item', { type: 'custom_tool_call', name: 'exec', input: 'await tools.web_search("a secret")' }))
  assert.equal(tick().act, 'web')
  event('item_completed', { item: { type: 'CommandExecution', parsed_cmd: [{ type: 'read' }] } })
  assert.equal(tick().act, 'read')
  event('exec_command_begin')
  assert.equal(tick().act, 'command')
  event('context_compacted')
  assert.equal(tick().act, 'compact')
  event('agent_message', { message: 'a secret' })
  assert.equal(tick().act, 'reply')
  event('task_complete')
  assert.equal(tick().act, 'done')
  assert.equal(tick(5000).act, 'idle')
  assert.doesNotMatch(JSON.stringify(frames), /secret|root|test|apply_patch/)
  stop()
  event('task_started')
  assert.equal(tick().act, 'idle')
})

// Drive the real actor at frame rate between watcher polls. Seeing a category
// in the log alone does not prove its animation can reach the screen.
function playback(tick: (ms:number)=>Doing, choices = {}) {
  const art = clawd as unknown as typeof cloud
  const actor = new Engine(art.NOBODY, choices, false, art)
  let last: Doing | undefined
  return (ms:number, seat?:number) => {
    const seen = new Set<string>()
    for (let elapsed=0; elapsed<ms; elapsed+=33) {
      const frame = tick(33)
      const d = seat === undefined ? frame : frame.desks?.find(s=>s.seat===seat)
      if (!d) continue
      if (d !== last) actor.update(d)
      last = d
      actor.advance()
      const {scene,show,leftOn,cheer} = actor.live
      const picture={parts:actor.draw(undefined,true),room:actor.room,resting:actor.resting}
      const {parts}=compose([picture],{width:736,height:96,gap:180,zoom:1.5})
      if (!parts.length) continue
      seen.add(scene)
      if (show?.isGetting) seen.add('letter')
      // Check after layout and clipping. The idle seat used to cut the entire
      // panel off, even though the engine had already drawn its check or X.
      if (leftOn) {
        const ink=leftOn.how==='failed'?'#c8323c':'#5fd38a'
        if (parts.some(p=>p[4]===ink)) seen.add('terminal-' + leftOn.how)
      }
      if (scene==='done' && cheer!==undefined) seen.add('celebrate')
    }
    return seen
  }
}

test('desktop notification metadata delivers a letter, quoted user text and restored history do not', t=>{
  const {start,run,append,line,tick,frames,event}=fixture(t)
  start('root')
  const stop=run()
  const play=playback(tick)
  const msg={type:'message',role:'user',content:[{type:'input_text',text:'<subagent_notification>private-note</subagent_notification>'}]}
  append('root',line('response_item',msg))
  event('item_completed',{item:{type:'CommandExecution',status:'completed'}})
  assert.ok(!play(3000).has('letter'))
  append('root',line('response_item',{...msg,internal_chat_message_metadata_passthrough:{
    content_item_kinds:['multi_agent.subagent_notification']}}))
  assert.ok(play(1750).has('letter'))
  assert.deepEqual(tick().mail,[{id:1,way:'in'}])
  assert.doesNotMatch(JSON.stringify(frames),/private-note|subagent_notification/)
  stop()
  run()
  assert.deepEqual(tick().mail,[])
})

test('desktop browser calls and short file reads survive a same-poll reasoning update', t=>{
  const {start,run,append,line,tick,event}=fixture(t)
  start('root')
  run()
  const response=(p:object)=>append('root',line('response_item',p))
  response({type:'function_call',name:'js',namespace:'mcp__cua_repl'})
  assert.equal(tick().act,'web')
  event('item_completed',{item:{type:'McpToolCall',server:'cua_repl',tool:'js'}})
  response({type:'reasoning'})
  assert.equal(tick().act,'web')
  response({type:'function_call',name:'send_message_to_user_async'})
  assert.equal(tick().act,'reply')
  response({type:'custom_tool_call',name:'exec',input:'await tools.web__run({})'})
  assert.equal(tick().act,'web')
  event('item_completed',{item:{type:'CommandExecution',parsed_cmd:[{type:'read'}]}})
  event('item_completed',{item:{type:'Reasoning'}})
  assert.equal(tick().act,'read')
  assert.equal(tick(2000).act,'think')
  event('context_compacted')
  event('agent_reasoning')
  assert.equal(tick().act,'compact')
  event('agent_message')
  assert.equal(tick().act,'reply')
})

test('the small terminal follows yielded processes across foreground work and reports the whole batch', t=>{
  const {start,run,append,line,tick,event,frames}=fixture(t)
  start('root')
  run()
  const play=playback(tick)
  const yieldTo=(output:unknown,name='exec')=>append('root',
    line('response_item',{type:'custom_tool_call',call_id:'private-call',name})+
    line('response_item',{type:'custom_tool_call_output',call_id:'private-call',output}))
  const finish=(process_id:string,exit_code:number)=>event('item_completed',
    {item:{type:'CommandExecution',process_id,exit_code,status:'completed'}})
  const block={type:'input_text',text:'{"session":80179}'}
  yieldTo([block],'apply_patch')
  assert.equal(tick().shell,undefined)
  yieldTo('prefix {"session":80179}')
  assert.equal(tick().shell,undefined)
  event('exec_command_begin')
  assert.equal(tick().shell,undefined)
  event('exec_command_end')
  assert.equal(tick().shell,undefined)
  yieldTo([{type:'input_text',text:'private-output'},block,block])
  assert.ok(play(4400).has('terminal-running'))
  finish('80179',0)
  // A poll response can carry the same handle just after its exit record.
  yieldTo([block],'wait')
  assert.equal(tick().shell,'completed')
  assert.ok(play(1750).has('terminal-completed'))
  assert.equal(tick(5700).shell,undefined)
  yieldTo([block])
  yieldTo('{"session_id":60945}')
  finish('unrelated',0)
  assert.equal(tick().shell,'running')
  event('web_search_begin')
  finish('80179',1)
  assert.equal(tick().act,'web')
  assert.equal(tick().shell,'running')
  event('web_search_end')
  assert.ok(play(5100).has('terminal-running'))
  // The last job can finish while Clawd is sitting at a foreground command.
  event('exec_command_begin')
  play(2500)
  event('exec_command_end')
  finish('60945',0)
  assert.deepEqual(tick().reactions?.map(r=>[r.kind,r.mini]),[['oops',true]])
  assert.ok(play(5400).has('terminal-failed'))
  assert.doesNotMatch(JSON.stringify(frames),/private-|80179|60945|unrelated/)
})

test('a result queued during a reply waits for a free moment and gives the desk back', t=>{
  const {start,run,append,line,tick,event}=fixture(t)
  start('root')
  run()
  const play=playback(tick)
  append('root',line('response_item',{type:'custom_tool_call',name:'exec',call_id:'job'})+
    line('response_item',{type:'custom_tool_call_output',call_id:'job',output:'{"session":31236}'}))
  assert.ok(play(4200).has('terminal-running'))
  event('agent_message')
  play(2400)
  event('item_completed',{item:{type:'CommandExecution',process_id:'31236',status:'completed'}})
  const busy=play(6100)
  assert.ok(busy.has('reply') && !busy.has('terminal-completed'))
  assert.equal(tick().shell,undefined)
  event('agent_reasoning')
  assert.ok(play(3400).has('terminal-completed'))
  assert.ok(play(2800).has('think'))
})

test('unmatched and late results do not mark a job successful or revive an interrupted turn', t=>{
  const {start,run,append,line,tick,event}=fixture(t)
  start('root')
  run()
  const call=line('response_item',{type:'function_call',name:'exec_command',call_id:'job'})
  const result=line('response_item',{type:'function_call_output',call_id:'job',output:'{"session_id":43837}'})
  append('root',result)
  assert.equal(tick().shell,undefined)
  append('root',call+result)
  assert.equal(tick().shell,'running')
  event('item_completed',{item:{type:'CommandExecution',process_id:43837,status:'cancelled'}})
  assert.equal(tick().shell,'stopped')
  event('task_started')
  append('root',call+result)
  assert.equal(tick().shell,'running')
  assert.equal(tick(121000).shell,undefined)
  append('root',call+result)
  event('turn_aborted')
  event('item_completed',{item:{type:'CommandExecution',process_id:'43837',status:'completed'}})
  assert.equal(tick().act,'pause')
  assert.equal(tick().shell,undefined)
})

test('matches nested agents, incoming and outgoing mail, failed helpers and internal reviews', t => {
  const { start, run, tick, event, append, line } = fixture(t)
  start('root')
  start('helper', { source: { subagent: { thread_spawn: { parent_thread_id: 'root' } } } })
  start('tiny', { parent_thread_id: 'helper' })
  start('internal', { parent_thread_id: 'root', thread_source: 'guardian_review' })
  run()
  const first = tick()
  assert.deepEqual(first.helpers, [1])
  assert.deepEqual(first.tiny, [{ id: 2, of: 1 }])
  event('item_completed', { item: { type: 'SubAgentActivity', kind: 'interacted', agent_thread_id: 'helper' } })
  assert.deepEqual(tick().mail?.at(-1), { id: 1, way: 'out', to: 1 })
  append('root', line('response_item', { type: 'agent_message' }))
  assert.deepEqual(tick().mail?.at(-1), { id: 2, way: 'in' })
  event('error', {}, 'helper')
  const stopped = tick()
  assert.deepEqual(stopped.helpers, [])
  assert.deepEqual(stopped.cut, [{ id: 1, how: 'failed' }])
})

test('filters by workspace or explicit session, ignores stale work and never replays a completion at launch', t => {
  const { file, start, event, run, tick } = fixture(t)
  start('old')
  utimesSync(file('old'), new Date(0), new Date(0))
  start('root')
  event('task_complete')
  start('another', { cwd: '/other' })
  let stop = run({ cwd: '/test' })
  assert.equal(tick().act, 'idle')
  stop()
  stop = run({ session: 'another' })
  assert.equal(tick().act, 'ponder')
  stop()
  run({ session: 'old' })
  assert.equal(tick().act, 'idle')
})

test('discovers new files, skips oversized history, handles truncation and returns to idle after a usage reset', t => {
  const { file, start, append, event, run, tick } = fixture(t)
  run()
  assert.equal(tick().act, 'idle')
  start('root')
  append('root', 'a'.repeat(1024 * 1024) + '\n')
  event('web_search_begin')
  assert.equal(tick(2100).act, 'web')
  writeFileSync(file('root'), '')
  start('root')
  event('turn_aborted')
  assert.equal(tick().act, 'pause')
  event('task_started')
  const until = Math.ceil(Date.now() / 1000) + 4
  event('token_count', { rate_limits: { primary: { used_percent: 100, resets_at: until } } })
  const spent = tick()
  assert.equal(spent.act, 'spent')
  assert.equal(spent.spent?.until, until * 1000)
  assert.equal(tick(5100).act, 'idle')
})

test('restoring or touching a stale session does not replay old work', t => {
  const { append, line, run, tick } = fixture(t)
  append('restored', line('session_meta', { id: 'restored' }) +
    JSON.stringify({ type: 'event_msg', timestamp: new Date(0), payload: { type: 'exec_command_begin' } }) + '\n')
  run()
  assert.equal(tick().act, 'idle')
  append('restored', line('event_msg', { type: 'task_started' }))
  assert.equal(tick().act, 'ponder')
})

test('a live crew takes priority over a busier solo chat, respecting session and workspace filters', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  start('helper', { parent_thread_id: 'root' })
  t.mock.timers.tick(1000)
  start('solo', { cwd: '/other' })
  event('web_search_begin', {}, 'solo')
  let stop = run()
  assert.equal(tick().act, 'team')
  event('exec_command_begin', {}, 'solo')
  assert.deepEqual(tick().helpers, [1])
  stop()
  stop = run({ session: 'solo' })
  assert.equal(tick().act, 'command')
  stop()
  stop = run({ cwd: '/other' })
  assert.deepEqual(tick().helpers, [])
  stop()
  run()
  event('task_complete', {}, 'helper')
  assert.equal(tick().act, 'command')
})

test('a quiet parent outside the file scan can be followed through active direct children', t => {
  const { start, event, run, tick, file } = fixture(t)
  start('root')
  utimesSync(file('root'), new Date(0), new Date(0))
  start('helper', { source: { subagent: { thread_spawn: { parent_thread_id: 'root', depth: 1 } } } })
  start('tiny', { source: { subagent: { thread_spawn: { parent_thread_id: 'helper', depth: 2 } } } })
  start('solo')
  run()
  const crew = tick()
  assert.equal(crew.act, 'team')
  assert.deepEqual(crew.helpers, [1])
  assert.deepEqual(crew.tiny, [{ id: 2, of: 1 }])
  event('task_complete', {}, 'helper')
  assert.deepEqual(tick().helpers, [])
})

test('two concurrent teams do not trade places on every write', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  start('first', { parent_thread_id: 'root' })
  run()
  assert.deepEqual(tick().helpers, [1])
  start('other')
  start('second', { parent_thread_id: 'other' })
  event('web_search_begin', {}, 'other')
  assert.deepEqual(tick(2100).helpers, [1])
  event('collab_close_end', { receiver_thread_id: 'first' })
  assert.deepEqual(tick().helpers, [2])
})

test('a finished parent or a new turn cannot inherit a dangling helper', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  start('helper', { parent_thread_id: 'root' })
  event('task_complete')
  run()
  assert.deepEqual(tick().helpers, [])
  event('task_started')
  event('token_count', {}, 'helper')
  assert.deepEqual(tick().helpers, [])
  event('task_started', {}, 'helper')
  assert.equal(tick().helpers.length, 1)
})

test('unconfirmed spawns and silent agents expire even if the parent keeps working', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  event('collab_agent_spawn_end', { new_agent_id: 'pending', status: 'running' })
  run()
  assert.equal(tick().helpers.length, 1)
  t.mock.timers.setTime(Date.now() + 31_000)
  event('exec_command_begin')
  assert.deepEqual(tick().helpers, [])
  start('pending', { parent_thread_id: 'root' })
  assert.equal(tick(2100).helpers.length, 1)
  t.mock.timers.setTime(Date.now() + 121_000)
  event('token_count', {}, 'pending')
  event('exec_command_begin')
  assert.deepEqual(tick().helpers, [])
})

test('a helper with outstanding calls stays visible across persistent turns until it finishes', t => {
  const { start, event, run, tick, append, line } = fixture(t)
  start('root')
  start('helper', { parent_thread_id: 'root' })
  const call = (type:string, call_id:string) =>
    append('helper',line('response_item',{ type, name:'exec', call_id }))
  call('custom_tool_call','private-id')
  call('function_call','parallel-id')
  run()
  assert.deepEqual(tick().helpers,[1])
  event('task_complete')
  assert.equal(tick().act,'team')
  call('function_call_output','parallel-id')
  event('item_completed', { item: { type:'CommandExecution', id:'other', status:'completed' } }, 'helper')
  tick()
  event('task_started')
  assert.deepEqual(tick().helpers,[1])
  call('custom_tool_call_output','private-id')
  assert.deepEqual(tick().helpers,[1])
  event('task_complete', {}, 'helper')
  const done=tick()
  assert.deepEqual(done.helpers,[])
  assert.doesNotMatch(JSON.stringify(done),/private-id|parallel-id|helper"/)
})

test('a confirmed command spans parent prompts but respects a close, a stop and timeouts', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  for(const id of ['closed','aborted','quiet']){
    start(id,{parent_thread_id:'root'})
    event('exec_command_begin',{},id)
  }
  run()
  assert.equal(tick().helpers.length,3)
  event('collab_close_end',{receiver_thread_id:'closed'})
  event('turn_aborted',{},'aborted')
  assert.equal(tick().helpers.length,1)
  event('task_started')
  assert.equal(tick().helpers.length,1)
  t.mock.timers.setTime(Date.now()+121_000)
  event('token_count',{},'quiet')
  assert.deepEqual(tick().helpers,[])
})

test('a prior finished tool or stale result cannot carry a child into a new turn', t=>{
  const { start, event, run, tick, append, line }=fixture(t)
  start('root')
  start('helper',{parent_thread_id:'root'})
  append('helper',line('response_item',{type:'function_call',name:'exec',call_id:'test-id'}))
  append('helper',line('response_item',{type:'function_call_output',call_id:'test-id'}))
  run()
  assert.equal(tick().helpers.length,1)
  event('task_started')
  append('helper',line('response_item',{type:'function_call_output',call_id:'unknown'}))
  assert.deepEqual(tick().helpers,[])
})

test('desktop collaboration treats call completion separately from agent completion', t => {
  const {start, run, tick, event, frames} = fixture(t)
  start('root')
  run()
  const send = (tool:string, status:unknown, extra:object={}) =>
    event('item_completed',{item:{type:'CollabAgentToolCall',tool,status:'completed',
      receiver_thread_ids:['private-thread'], agents_states:{'private-thread':status}, ...extra}})
  send('spawn_agent','pending_init')
  assert.deepEqual(tick().helpers,[1])
  send('send_input','running',{prompt:'private-prompt'})
  const current = tick()
  assert.equal(current.mail?.length,1)
  assert.equal(current.mail?.[0].to,1)
  send('wait',{completed:'private-answer'})
  assert.deepEqual(tick().helpers,[])
  send('spawn_agent','running')
  assert.deepEqual(tick().helpers,[1])
  send('close_agent','running')
  assert.deepEqual(tick().helpers,[])
  send('wait',{errored:'private-reason'})
  assert.equal(tick().cut?.[0].how,'failed')
  assert.doesNotMatch(JSON.stringify(frames),/private-/)
})

test('user submissions beat unrelated background work and the Mac pin stays on one thread', t => {
  const {start, run, tick, event, frames} = fixture(t)
  let pin = false
  start('root')
  start('helper',{parent_thread_id:'root'})
  start('solo',{cwd:'/another-project'})
  run({pinCurrent:()=>pin})
  assert.deepEqual(tick().helpers,[1])
  pin = true
  event('item_completed',{item:{type:'UserMessage',content:'private-message'}},'solo')
  event('item_completed',{item:{type:'Extension',kind:'web.search',query:'private-query'}},'solo')
  assert.deepEqual(tick().helpers,[1])
  pin = false
  assert.equal(tick().act,'web')
  event('exec_command_begin',{},'helper')
  assert.equal(tick().act,'web')
  event('task_complete',{},'solo')
  assert.deepEqual(tick().helpers,[1])
  assert.doesNotMatch(JSON.stringify(frames),/private-|another-project/)
})

test('only an observed pending call extends the life of a quiet desktop helper', t => {
  const {start, run, tick, event} = fixture(t)
  start('root')
  start('running',{parent_thread_id:'root'})
  start('quiet',{parent_thread_id:'root'})
  event('exec_command_begin',{},'running')
  run({pendingMs:30*60_000})
  assert.equal(tick().helpers.length,2)
  t.mock.timers.setTime(Date.now()+125_000)
  assert.equal(tick(2100).helpers.length,1)
  t.mock.timers.setTime(Date.now()+12*60_000)
  assert.equal(tick(2100).helpers.length,1)
  event('task_complete',{},'running')
  assert.equal(tick().helpers.length,0)
})

test('Windows working directory filter accepts extended paths and case differences',{skip:process.platform!=='win32'},t=>{
  const {start,run,tick}=fixture(t)
  start('root',{cwd:String.raw`\\?\D:\Work\中文`})
  run({cwd:'d:/work/中文'})
  assert.equal(tick().act,'ponder')
})

test('ordinary command failures, shield and a matching retry are distinct and local to a turn',t=>{
  const {start,run,event,tick,frames}=fixture(t)
  start('root')
  run()
  const end=(id:string,status:string,exit_code:number,command='private-args',cwd='/private-dir')=>{
    event('item_completed',{item:{type:'CommandExecution',id,command:[command],cwd,status,exit_code,aggregated_output:'private-output'}})
    return tick().reactions ?? []
  }
  assert.deepEqual(end('cancel','cancelled',130),[])
  assert.deepEqual(end('denied','declined',1),[])
  const first=end('one','failed',1)
  assert.deepEqual(first,[{id:1,kind:'oops',mini:false}])
  assert.deepEqual(end('one','failed',1),first)
  assert.equal(end('two','completed',2).at(-1)?.kind,'shield')
  assert.equal(end('three','completed',0,'unrelated').length,2)
  assert.equal(end('four','completed',0,'private-args','/other').length,2)
  assert.equal(end('five','succeeded',0).at(-1)?.kind,'fixed')
  assert.equal(tick(6000).reactions,undefined)
  assert.equal(end('six','completed',0).length,0)
  event('exec_command_end',{status:'failed',exit_code:1,command:['private-args'],cwd:'/private-dir'})
  assert.equal(tick().reactions?.[0].kind,'oops')
  event('task_started',{turn_id:'another'})
  assert.deepEqual(end('seven','completed',0),[])
  event('turn_aborted')
  assert.deepEqual(end('late','failed',1),[])
  assert.doesNotMatch(JSON.stringify(frames),/private-|cancel|denied|unrelated/)
})

test('do not replay past misses or interpret text as a command result',t=>{
  const {start,run,event,tick}=fixture(t)
  start('root')
  event('exec_command_end',{exit_code:127})
  run()
  event('agent_message',{message:'{"exit_code":1,"status":"failed"}'})
  assert.equal(tick().reactions,undefined)
})

test('compaction hooks are one-shot and turn-scoped with rollout fallback and a finite timeout',t=>{
  const {home,start,run,event,tick,frames}=fixture(t)
  const signal=(name:string,turn_id='turn-secret',session_id='root',trigger='auto')=>
    markCompact(home,name.toLowerCase(),JSON.stringify({hook_event_name:name,session_id,turn_id,trigger,prompt:'never-store'}))
  start('root')
  start('other')
  event('task_started',{turn_id:'turn-secret'})
  event('task_started',{turn_id:'parallel'},'other')
  run({compaction:compactReader(home),parallel:()=>true})
  signal('PreCompact','old')
  signal('PreCompact','turn-secret','other')
  signal('PreCompact','turn-secret','root','bad')
  assert.ok(tick().desks!.every(d=>d.act!=='compact'))
  signal('PreCompact')
  const marks=readdirSync(home).filter(name=>name.startsWith('compact-'))
  assert.equal(marks.length,1)
  assert.doesNotMatch(marks[0],/root|secret|never-store/)
  assert.equal(statSync(join(home,marks[0])).size,0)
  const active=()=>tick().desks!.find(d=>d.act==='compact')
  assert.equal(active()?.isCompacted,false)
  assert.equal(tick(35_000).desks!.filter(d=>d.act==='compact').length,1)
  assert.ok(!readdirSync(home).some(name=>name.startsWith('compact-')))
  signal('PostCompact')
  const done=active()!
  assert.equal(done.isCompacted,true)
  assert.deepEqual(done.reactions?.map(r=>r.kind),['summary'])
  event('context_compacted')
  signal('PreCompact')
  assert.deepEqual(active()?.reactions,done.reactions)
  event('agent_message')
  assert.equal(active(),undefined)
  event('task_started',{turn_id:'next'})
  signal('PreCompact','next','root','manual')
  assert.equal(active()?.isCompacted,false)
  event('turn_aborted')
  signal('PostCompact','next')
  assert.equal(active(),undefined)
  event('task_started',{turn_id:'last'})
  event('item_started',{item:{type:'ContextCompaction'}})
  assert.equal(active()?.isCompacted,false)
  assert.notEqual(tick(601_000).act,'compact')
  assert.doesNotMatch(JSON.stringify(frames),/turn-secret|never-store|parallel/)
})

test('a large recovered tail still associates PreCompact with the live command turn',t=>{
  const {home,run,append,line,tick}=fixture(t)
  append('root',line('session_meta',{id:'root'})+line('padding',{ignored:'x'.repeat(520*1024)})+
    line('event_msg',{type:'item_completed',turn_id:'late-turn',item:{type:'CommandExecution',exit_code:0}}))
  run({compaction:compactReader(home)})
  markCompact(home,'precompact',JSON.stringify({hook_event_name:'PreCompact',trigger:'auto',session_id:'root',turn_id:'late-turn'}))
  assert.equal(tick().act,'compact')
})

test('desk hints preserve only structural distinctions, including inline desktop tools', t=>{
  const {start,run,tick,event,append,line}=fixture(t)
  start('root')
  run()
  const base='NEVER_FORWARD_ME'
  const item=(type:string,props={})=>{
    event('item_completed',{item:{type,...props,content:base}})
    return tick()
  }
  for(const [op,focus] of [['read','book'],['search','lens'],['list_files','drawer']]){
    const d=item('CommandExecution',{status:'completed',parsed_cmd:[{type:op,path:base}]})
    assert.equal(d.focus,focus)
    assert.equal(d.act,'read')
    assert.ok(!JSON.stringify(d).includes(base))
  }
  assert.equal(item('CommandExecution',{status:'completed',parsed_cmd:[{type:'search'},{type:'unknown'}]}).focus,undefined)
  assert.equal(item('ImageView').focus,'photo')
  assert.equal(item('WebSearch').focus,'globe')
  assert.equal(item('FileChange').focus,'tailor')
  assert.equal(item('Extension',{kind:'web.search'}).focus,'globe')
  assert.equal(item('McpToolCall',{server:'mcp__cua_repl',tool:'js'}).focus,'cursor')
  assert.equal(item('AgentMessage',{phase:'commentary'}).focus,'note')
  append('root',line('response_item',{type:'custom_tool_call',name:'exec',input:'tools.view_image({path:"'+base+'"})'}))
  assert.equal(tick().focus,'photo')
  assert.equal(item('AgentMessage').focus,undefined)
  append('root',line('response_item',{type:'message',role:'assistant',phase:'final_answer',content:[base]}))
  event('task_complete')
  const last=tick()
  assert.equal(last.act,'done')
  assert.equal(last.focus,'bind')
  assert.ok(!JSON.stringify(last).includes(base))
  event('task_started',{turn_id:'new'})
  assert.equal(tick().focus,undefined)
})

test('MCP starts, terminal events and response echoes share one anonymous seat-local pulse',t=>{
  const {start,run,tick,event,append,line,frames}=fixture(t)
  start('root')
  start('other')
  run({parallel:()=>true})
  const id='secret-call', tool='private-action', server='private-transport'
  const packet={id,type:'McpToolCall',server,tool,arguments:{value:'sensitive'}}
  append('root',line('response_item',{type:'function_call',namespace:'mcp__'+server,
    name:tool,call_id:id,arguments:'sensitive'}))
  const first=tick().desks!
  const desk=first.find(d=>d.mcp)!
  assert.equal(desk.mcp?.state,'running')
  assert.equal(desk.mcp?.count,1)
  assert.equal(first.filter(d=>d.mcp).length,1)
  const link=()=>tick().desks!.find(d=>d.seat===desk.seat)?.mcp
  event('item_started',{item:packet})
  assert.deepEqual(link(),desk.mcp)
  event('item_completed',{item:{...packet,status:'completed',result:{content:'sensitive'}}})
  append('root',line('response_item',{type:'function_call_output',call_id:id,output:'sensitive'}))
  const done=link()!
  assert.equal(done.state,'completed')
  assert.notEqual(done.id,desk.mcp?.id)
  event('mcp_tool_call_end',{call_id:id,invocation:{tool,server},result:{Ok:{}}})
  assert.deepEqual(link(),done)
  assert.doesNotMatch(JSON.stringify(frames),/secret-call|private-action|private-transport|sensitive|mcp__/)
  assert.ok(tick(3500).desks!.every(d=>!d.mcp))
})

test('MCP overlap uses live call IDs or actual interval overlap, not just a shared disk flush',t=>{
  const {start,run,tick,event}=fixture(t)
  start('root');run()
  const begin=(id:string)=>event('mcp_tool_call_begin',{call_id:id,invocation:{server:'ext',tool:'sync'}})
  const end=(id:string,status:string,ms?:number)=>event('item_completed',{item:{
    type:'McpToolCall',id,server:'ext',tool:'sync',status,
    ...(ms && {duration:{secs:Math.floor(ms/1000),nanos:ms%1000*1e6}})}})
  for(const id of ['a','b','c'])begin(id)
  assert.equal(tick().mcp?.count,3)
  end('b','failed')
  const partial=tick().mcp!
  assert.equal(partial.state,'running')
  assert.equal(partial.count,2)
  end('a','completed');end('c','completed')
  const mixed=tick().mcp!
  assert.equal(mixed.state,'failed')
  assert.equal(mixed.count,3)
  assert.equal(tick().reactions,undefined)
  tick(4000)
  end('d','completed',900);end('e','completed',600);end('f','completed',400)
  const parallel=tick().mcp!
  assert.equal(parallel.count,3)
  assert.equal(parallel.state,'completed')
  end('g','completed',350)
  assert.equal(tick().mcp?.count,1)
  end('h','completed');end('i','completed')
  assert.equal(tick().mcp?.count,1)
  for(let i=0;i<7;i++)begin('live'+i)
  assert.equal(tick().mcp?.count,4)
  event('turn_aborted')
  assert.equal(tick().mcp,undefined)
  end('live1','completed')
  assert.equal(tick().act,'pause')
})

test('MCP only celebrates verified outcomes, handles older events and never replays cold results',t=>{
  const {start,event,run,append,line,tick}=fixture(t)
  start('root')
  const item=(id:string,data:object,started=false)=>event(started?'item_started':'item_completed',
    {item:{type:'McpToolCall',id,tool:'sync',server:'ext',...data}})
  item('cold',{status:'completed'})
  run()
  assert.equal(tick().mcp,undefined)
  item('bad',{status:'completed',result:{isError:true}})
  assert.equal(tick().mcp?.state,'failed')
  item('cancel',{status:'cancelled',error:'cancelled'})
  assert.equal(tick().mcp,undefined)
  item('missing',{result:{content:'success'}})
  assert.equal(tick().mcp,undefined)
  event('mcp_tool_call_end',{call_id:'old',result:{Ok:{is_error:true}},invocation:{tool:'sync'}})
  assert.equal(tick().mcp?.state,'failed')
  event('mcp_tool_call_end',{call_id:'old2',result:{Ok:{}},invocation:{tool:'sync'}})
  assert.equal(tick().mcp?.state,'completed')
  item('orphan',{},true)
  assert.equal(tick().mcp?.state,'running')
  append('root',line('response_item',{type:'function_call_output',call_id:'orphan',output:'success'}))
  assert.equal(tick().mcp,undefined)
  item('orphan',{status:'completed'})
  assert.equal(tick().mcp?.state,'completed')
  event('turn_complete')
  assert.equal(tick().mcp,undefined)
  event('turn_started',{turn_id:'live'})
  item('silent',{},true)
  tick()
  assert.equal(tick(121000).mcp,undefined)
})

test('MCP keeps specific actions, ignores mentions and prevents late outcomes from reviving an older turn',t=>{
  const {start,run,tick,event,append,line}=fixture(t)
  start('root');run()
  append('root',line('response_item',{type:'custom_tool_call',name:'exec',input:'// tools.mcp__server__sync({})'}))
  assert.equal(tick().mcp,undefined)
  for(const [server,tool,focus] of [['cua_repl','js','cursor'],['ext','search_docs','lens'],
    ['ext','read_file','book'],['ext','apply_patch','tailor'],['ext','view_image','photo']]){
    const entry={type:'McpToolCall',id:tool,tool,server}
    event('item_started',{item:entry})
    const d=tick()
    assert.equal(d.focus,focus)
    assert.equal(d.mcp,undefined)
    event('item_completed',{item:{...entry,status:'completed'}})
    assert.equal(tick().mcp,undefined)
  }
  event('mcp_tool_call_begin',{call_id:'short',invocation:{tool:'js',server:'cua_repl'}})
  assert.equal(tick().focus,'cursor')
  event('mcp_tool_call_end',{call_id:'short',result:{Ok:{}}})
  const ended=tick()
  assert.equal(ended.act,'web')
  assert.equal(ended.focus,'cursor')
  assert.equal(ended.mcp,undefined)
  event('item_started',{item:{type:'McpToolCall',id:'late-name'}})
  assert.equal(tick().mcp?.state,'running')
  event('item_completed',{item:{type:'McpToolCall',id:'late-name',status:'completed',tool:'read_file'}})
  const identified=tick()
  assert.equal(identified.focus,'book')
  assert.equal(identified.mcp,undefined)
  event('turn_started',{turn_id:'current'})
  event('item_started',{turn_id:'old',item:{type:'McpToolCall',id:'stale',tool:'sync'}})
  assert.equal(tick().mcp,undefined)
  event('item_completed',{turn_id:'old',item:{type:'McpToolCall',status:'failed',id:'stale',tool:'sync'}})
  assert.equal(tick().mcp,undefined)
})

test('paper levels use last context occupancy only, a full desk never initiates compaction',t=>{
  const {start,run,tick,event}=fixture(t)
  start('root')
  run()
  function band(total_tokens:number,model_context_window=10000) {
    event('token_count',{info:{model_context_window,last_token_usage:{total_tokens},total_token_usage:{total_tokens:999999}}})
    const d=tick()
    assert.notEqual(d.act,'compact')
    assert.ok(!JSON.stringify(d).includes('999999'))
    return d.stack
  }
  assert.equal(band(4999),undefined)
  assert.equal(band(5000),1)
  assert.equal(band(7499),1)
  assert.equal(band(7500),2)
  assert.equal(band(8999),2)
  assert.equal(band(9000),3)
  assert.equal(band(0,0),3)
  event('context_compacted')
  assert.equal(tick().stack,undefined)
  event('task_started')
  assert.equal(band(3200),undefined)
})

test('only a matching timer result and a new output following a stream error signal recovery', t=>{
  const {start,run,tick,event,append,line}=fixture(t)
  start('root')
  append('root',line('turn_context',{effort:'persistent'}))
  run()
  const since=Date.now()
  append('root',line('response_item',{type:'function_call',namespace:'clock',name:'sleep',call_id:'private-id',arguments:'{"duration_ms":60000}'}))
  const asleep=tick()
  assert.deepEqual(asleep.timer,{from:since,until:since+60000})
  assert.ok(!JSON.stringify(asleep).includes('private-id'))
  append('root',line('response_item',{type:'function_call_output',call_id:'other'}))
  assert.equal(tick().act,'sleep')
  t.mock.timers.setTime(since+60000)
  append('root',line('response_item',{type:'function_call_output',call_id:'private-id'}))
  const awake=tick()
  assert.ok(awake.wake)
  assert.equal(awake.timer,undefined)
  event('stream_error')
  assert.equal(tick().act,'stuck')
  assert.equal(tick(16000).recovered,undefined)
  event('agent_message',{phase:'commentary'})
  assert.ok(tick().recovered)
  event('turn_aborted')
  assert.equal(tick().recovered,undefined)
})

test('explicit waits, positive completions, cancellations and failed agents are distinct',t=>{
  const {start,run,tick,event,append,line}=fixture(t)
  start('root')
  run()
  for(const id of ['A','B','C'])event('collab_agent_spawn_end',{new_agent_id:id,status:'running'})
  const helpers=tick().helpers
  assert.equal(helpers.length,3)
  append('root',line('response_item',{type:'function_call',name:'wait_agent',call_id:'private-wait'}))
  assert.equal(tick().waiting,true)
  append('root',line('response_item',{type:'function_call_output',call_id:'unrelated'}))
  assert.equal(tick().waiting,true)
  append('root',line('response_item',{type:'function_call_output',call_id:'private-wait'}))
  event('collab_waiting_end',{statuses:{A:'completed',B:'failed',C:'aborted'}})
  const result=tick()
  assert.equal(result.waiting,undefined)
  assert.deepEqual(result.finished,[helpers[0]])
  assert.deepEqual(result.cut?.map(v=>v.how),['failed','stopped'])
  assert.equal(tick(2800).finished,undefined)
})

test('a read needs the same publication, even if a different conversation is still open',t=>{
  const {start,run,tick}=fixture(t)
  start('root')
  const markers=new Map<string,{published:string;unread:boolean}>(['a','b','c','d'].map(id=>[id,{published:id+'-published',unread:true}] as const))
  run({parallel:()=>true,receipts:()=>markers})
  const first=tick().desks!.filter(d=>d.unread)
  assert.equal(first.length,4)
  markers.set('a',{published:'a-published',unread:false})
  markers.set('b',{published:'other',unread:false})
  markers.delete('c')
  const next=tick()
  assert.deepEqual(next.readSeats,[first[0].seat])
  assert.ok(!JSON.stringify(next).includes('published'))
  assert.equal(tick().readSeats,undefined)
})

test('a confirmed live job naps only outside the turn, survives a follow-up, and accepts its old-turn exit',t=>{
  const {start,run,tick,event,line,append}=fixture(t)
  start('root')
  event('task_started',{turn_id:'one'})
  run({parallel:()=>true,persistent:()=>true})
  const yieldOne=(session:number)=>append('root',
    line('response_item',{type:'function_call',name:'exec_command',call_id:'j'+session,arguments:'{"cmd":"make"}'})+
    line('response_item',{type:'function_call_output',call_id:'j'+session,output:JSON.stringify({session_id:session})}))
  yieldOne(342)
  assert.equal(tick().shell,'running')
  assert.notEqual(tick().act,'sleep')
  event('turn_complete',{turn_id:'one'})
  const nap=tick(5500)
  assert.equal(nap.act,'sleep')
  assert.equal(nap.nap,true)
  assert.equal(nap.desks?.[0].shell,'running')
  assert.equal(nap.persistent,undefined)
  assert.equal(nap.timer,undefined)
  event('task_started',{turn_id:'two'})
  assert.equal(tick().act,'ponder')
  assert.equal(tick().shell,'running')
  event('exec_command_end',{turn_id:'one',process_id:342,exit_code:0})
  assert.equal(tick().act,'ponder')
  assert.equal(tick().shell,'completed')
  yieldOne(343)
  event('turn_complete',{turn_id:'two'})
  assert.equal(tick().nap,true)
  event('exec_command_end',{turn_id:'two',process_id:'343',exit_code:1})
  assert.equal(tick().nap,undefined)
  assert.equal(tick().shell,'failed')
  assert.equal(tick(6200).desks?.length,0)
})

test('quiet jobs expire and a real empty poll extends their lifetime without re-playing peek',t=>{
  const {start,run,tick,event,line,append}=fixture(t)
  start('root')
  run()
  const call=(id:string,cmd:string)=>append('root',
    line('response_item',{type:'custom_tool_call',name:'exec',call_id:id,input:'text(await tools.'+cmd+')'})+
    line('response_item',{type:'custom_tool_call_output',call_id:id,output:'{"session":342}'}))
  call('run','exec_command({cmd:"build"})')
  call('other','write_stdin({session_id:999,chars:""})')
  assert.equal(tick().encounters,undefined)
  tick(90000)
  call('poll','write_stdin({session_id:342,chars:""})')
  const peek=tick().encounters![0]
  assert.equal(peek.kind,'peek')
  call('poll2','write_stdin({session_id:342,chars:""})')
  assert.deepEqual(tick().encounters,[peek])
  event('turn_complete')
  assert.equal(tick(60000).nap,true)
  assert.equal(tick(60500).nap,undefined)
})

test('DSH JSON updates only a real, matching guest, never sends its arguments or tool text to the stage',t=>{
  const {start,run,tick,event,line,append,frames}=fixture(t)
  start('root')
  run({parallel:()=>true})
  const send=(type:string,data:object)=>append('root',line('response_item',{type,...data}))
  const output=(id:string,entry:object)=>send('function_call_output',{call_id:id,
    output:JSON.stringify({session_id:84892,wall_time_seconds:.5,output:JSON.stringify(entry)+'\n'})})
  const cmd='dsh --profile headless --json --session-id secret-session secret-task'
  send('function_call',{name:'exec_command',call_id:'sensitive',arguments:JSON.stringify({cmd})})
  output('sensitive',{type:'tool_call',tool:'read_file',input:'private-file'})
  const d=tick()
  assert.equal(d.guests?.length,1)
  assert.equal(d.guests?.[0].provider,'dsh')
  assert.equal(d.guests?.[0].act,'read')
  assert.equal(d.encounters?.[0].kind,'dispatch')
  assert.equal(d.helpers.length,0)
  assert.equal(d.desks?.length,1)
  send('function_call',{name:'write_stdin',call_id:'poll',arguments:'{"chars":"","session_id":84892}'})
  output('poll',{type:'text',text:'private-reply'})
  assert.equal(tick().guests?.[0].act,'reply')
  assert.equal(tick().encounters?.at(-1)?.kind,'peek')
  event('turn_complete')
  assert.equal(tick().nap,true)
  const item={type:'CommandExecution',id:'inner',process_id:'84892',command:cmd,status:'completed',exit_code:0}
  event('item_completed',{item})
  event('item_completed',{item})
  const done=tick()
  assert.equal(done.guests,undefined)
  assert.equal(done.nap,undefined)
  assert.deepEqual(done.encounters?.map(e=>e.kind),['nuzzle'])
  assert.equal(done.desks?.length,1)
  assert.doesNotMatch(JSON.stringify(frames),/secret|private|84892|sensitive|inner/)
  assert.equal(tick(6600).desks?.length,0)
})

test('external outcomes require direct attribution, tolerate completion-only desktop records and respect abort',t=>{
  const {start,run,tick,event}=fixture(t)
  start('root')
  run()
  const emit=(id:string,command:string,status:string,exit_code?:number)=>event('item_completed',
    {item:{type:'CommandExecution',command,process_id:id,id,status,exit_code}})
  emit('1','grok -p a | head','completed',0)
  emit('2','codex exec b','completed')
  assert.equal(tick().encounters,undefined)
  emit('3','claude -p c','failed',1)
  assert.equal(tick().encounters?.at(-1)?.kind,'rescue')
  assert.equal(tick().reactions?.at(-1)?.kind,'oops')
  emit('4','opencode run hello','cancelled',0)
  assert.equal(tick().encounters?.at(-1)?.kind,'depart')
  emit('5','dsh headless test','completed',0)
  event('task_complete')
  assert.equal(tick().encounters?.at(-1)?.kind,'nuzzle')
  event('task_started')
  event('exec_command_begin',{command:['agy','-p','test'],call_id:'new'})
  assert.equal(tick().guests?.[0].provider,'agy')
  event('turn_aborted')
  emit('6','agy -p test','completed',0)
  assert.equal(tick().act,'pause')
  assert.equal(tick().guests,undefined)
  assert.equal(tick().encounters,undefined)
})

test('Antigravity RPC success is not task success, errors and mismatched IDs cannot steal another job',t=>{
  const {start,run,tick,event,frames}=fixture(t)
  start('root')
  run()
  const task_id='secret-id'
  const rpc=(id:string,tool:string,status?:string,key=task_id,isError=false)=>event('mcp_tool_call_end',
    {call_id:id,invocation:{server:'antigravity',tool:'antigravity_'+tool,arguments:tool==='start'?{}:{task_id}},
     result:{Ok:{isError,content:[{type:'text',text:JSON.stringify({status,task_id:key,result:{answer:'private'}})}]}}})
  rpc('a','start','running')
  assert.equal(tick().guests?.[0].provider,'agy')
  rpc('b','result')
  rpc('c','result','completed','wrong-id')
  rpc('d','result','completed',task_id,true)
  assert.equal(tick().guests?.length,1)
  assert.equal(tick().encounters?.at(-1)?.kind,'dispatch')
  rpc('e','result','running')
  rpc('f','result','running')
  assert.deepEqual(tick().encounters?.map(e=>e.kind),['dispatch','peek'])
  event('task_complete')
  assert.equal(tick().nap,true)
  event('task_started')
  rpc('g','result','completed')
  rpc('g','result','completed')
  assert.equal(tick().guests,undefined)
  assert.deepEqual(tick().encounters?.map(e=>e.kind),['nuzzle'])
  rpc('h','start','running')
  rpc('i','cancel','cancelled')
  assert.equal(tick().encounters?.at(-1)?.kind,'depart')
  rpc('j','start','running')
  rpc('k','result','timed_out')
  assert.equal(tick().encounters?.at(-1)?.kind,'rescue')
  assert.doesNotMatch(JSON.stringify(frames),/secret|private|wrong-id/)
})

test('a Codex CLI guest claims only its explicit stream thread, never an independent nearby desktop',t=>{
  const {start,run,tick,event,line,append}=fixture(t)
  start('root')
  run({parallel:()=>true})
  start('external',{source:'exec',originator:'codex_exec'})
  start('other',{source:'cli',originator:'Codex Desktop'})
  event('web_search_begin',{},'external')
  append('root',line('response_item',{type:'function_call',name:'exec_command',call_id:'g',arguments:'{"cmd":"codex exec --json hi"}'})+
    line('response_item',{type:'function_call_output',call_id:'g',output:JSON.stringify({
      session_id:7853,wall_time_seconds:.5,output:JSON.stringify({type:'thread.started',thread_id:'external'})})}))
  const d=tick(2100)
  assert.equal(d.desks?.length,2)
  assert.equal(d.desks?.find(a=>a.guests)?.guests?.[0].act,'web')
})

test('a literal tool and native shell with different IDs share one desk and return exactly once',t=>{
  const {start,run,tick,event,line,append}=fixture(t)
  start('root')
  run({parallel:()=>true})
  const cmd='dsh headless --json review'
  const call=(id:string)=>append('root',line('response_item',{type:'function_call',call_id:id,name:'exec_command',arguments:JSON.stringify({cmd})}))
  call('wrapper')
  const first=tick().guests?.[0].id
  assert.ok(first)
  const item={type:'CommandExecution',id:'native',process_id:42,command:['/bin/zsh','-lc',cmd]}
  event('item_started',{item})
  assert.deepEqual(tick().guests?.map(g=>g.id),[first])
  event('item_completed',{item:{...item,status:'completed',exit_code:0}})
  append('root',line('response_item',{type:'function_call_output',call_id:'wrapper',output:'{"wall_time_seconds":1,"output":"","exit_code":0}'}))
  const d=tick()
  assert.equal(d.guests,undefined)
  assert.deepEqual(d.encounters?.map(e=>e.kind),['nuzzle'])
  call('a')
  call('b')
  assert.equal(tick().guests?.length,2)
})

test('a final structured poll retires its own DSH handle without a native command end',t=>{
  const {start,run,tick,line,append,event}=fixture(t)
  start('root')
  run({parallel:()=>true})
  const send=(id:string,name:string,args:object,output:object)=>append('root',
    line('response_item',{type:'function_call',call_id:id,name,arguments:JSON.stringify(args)})+
    line('response_item',{type:'function_call_output',call_id:id,output:JSON.stringify(output)}))
  send('s','exec_command',{cmd:'dsh headless --json review'},{session_id:321,wall_time_seconds:.5,output:'{"exit_code":0}'})
  assert.equal(tick().guests?.length,1)
  send('p','write_stdin',{session_id:321,chars:''},{wall_time_seconds:2,output:'{"type":"final"}',exit_code:1})
  const d=tick()
  assert.equal(d.guests,undefined)
  assert.equal(d.shell,'failed')
  assert.deepEqual(d.encounters?.map(e=>e.kind),['rescue'])
  event('task_complete')
  assert.equal(tick().nap,undefined)
})

test('a direct Antigravity function call retains its requested task through the MCP lifecycle',t=>{
  const {start,run,tick,line,append}=fixture(t)
  start('root')
  run({parallel:()=>true})
  const rpc=(id:string,tool:string,status:string,task='confirmed')=>append('root',
    line('response_item',{type:'function_call',namespace:'mcp__antigravity',name:'antigravity_'+tool,call_id:id,
      arguments:JSON.stringify(tool==='start'?{}:{task_id:task})})+
    line('response_item',{type:'function_call_output',call_id:id,output:[{type:'input_text',text:JSON.stringify({task_id:'confirmed',status})}]}))
  rpc('a','start','running')
  assert.equal(tick().guests?.[0].provider,'agy')
  rpc('b','result','completed','other')
  assert.equal(tick().guests?.length,1)
  rpc('c','result','completed')
  assert.equal(tick().guests,undefined)
  assert.deepEqual(tick().encounters?.map(e=>e.kind),['nuzzle'])
})
