// Run on a logged-in Mac. Only synthetic sessions and a private plugin copy
// are used. The real Codex profile and the user's hook approvals are untouched.
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'

assert.equal(process.platform,'darwin','Run the native integration test on macOS')
// Hosted Macs have no desktop app. Let start.sh fall back to setup-node.
const hookPath=process.env.GITHUB_ACTIONS==='true' ? dirname(process.execPath)+':/usr/bin:/bin' : '/usr/bin:/bin'
const temp=mkdtempSync(join(tmpdir(),'Busy Clawd for Codex test '))
const root=join(temp,'test plugin')
const sessions=join(temp,'sessions')
const data=join(temp,'plugin data')
const status=join(data,'crew.json')
const lock=join(data,'crew.pid')
const db=new DatabaseSync(join(temp,'state_5.sqlite'))
db.exec(`CREATE TABLE threads(id TEXT PRIMARY KEY,thread_source TEXT,archived INTEGER,updated_at_ms INTEGER,reasoning_effort TEXT);
  CREATE TABLE thread_read_receipts(thread_id TEXT PRIMARY KEY,first_unread_turn TEXT,last_published_turn TEXT);`)
const read=()=>existsSync(status)?JSON.parse(readFileSync(status,'utf8')):null
const until=async predicate=>{
  for(let i=0;i<120;i++){
    if(predicate(read()))return read()
    await wait(120)
  }
  assert.fail('Timed out waiting for the Mac overlay. Last state '+JSON.stringify(read()))
}
const stop=async()=>{
  const s=read()
  if(s && existsSync(lock) && String(s.pid)===readFileSync(lock,'utf8'))process.kill(s.pid,'SIGTERM')
  await until(s=>!s&&!existsSync(lock))
}
try{
  cpSync('plugins/busy-clawd-for-codex',root,{recursive:true})
  mkdirSync(sessions)
  mkdirSync(data)
  const {hooks}=JSON.parse(readFileSync(join(root,'hooks/hooks.json')))
  const trigger=async (event,meta={})=>{
    const {command}=hooks[event][0].hooks[0]
    const result=promisify(execFile)('/bin/sh',['-c',command],{cwd:temp,timeout:4500,
      env:{HOME:temp,PATH:hookPath,PLUGIN_DATA:data,PLUGIN_ROOT:root,CODEX_HOME:temp,BUSY_CLAWD_FOR_CODEX_TEST:'1'}})
    result.child.stdin.end(JSON.stringify({prompt:'PRIVATE TEST PROMPT',hook_event_name:event,...meta}))
    const {stdout,stderr}=await result
    assert.equal(stdout+stderr,'')
  }
  const record=(id,type,payload)=>appendFileSync(join(sessions,id+'.jsonl'),JSON.stringify({timestamp:new Date(),type,payload})+'\n')
  const start=(id,parent)=> {
    record(id,'session_meta',{id,parent_thread_id:parent})
    record(id,'event_msg',{type:'task_started'})
  }
  start('desk')
  record('desk','turn_context',{effort:'persistent',turn_id:'private-turn'})
  writeFileSync(lock,'2147483646') // abandoned owner
  await Promise.all(['SessionStart','SessionStart','UserPromptSubmit','UserPromptSubmit'].map(event=>trigger(event)))
  const {pid}=await until(s=>s?.display==='overlay'&&s.act==='ponder'&&s.halos===1)
  assert.equal(read().placement,'hidden','isolated test helper must not float on any desktop')
  const meta={turn_id:'private-turn',session_id:'desk',trigger:'auto'}
  await trigger('PreCompact',meta)
  await until(s=>s?.act==='compact'&&s.halos===1)
  await wait(3250)
  assert.equal(read().act,'compact','PreCompact must hold the press through a long compaction')
  await trigger('PostCompact',meta)
  await until(s=>s?.act==='think'&&s.halos===1)
  assert.equal(read().pid,pid,'compaction must not launch a second worker')
  for(let i=1;i<=3;i++)start('private-helper-'+i,'desk')
  start('other')
  record('other','turn_context',{effort:'ultra'})
  record('private-helper-1','turn_context',{effort:'persistent'})
  await until(s=>s?.agents===3 && s.drawn===3 && s.mains===2 && s.halos===1)
  await trigger('UserPromptSubmit')
  for(let i=4;i<=5;i++)start('private-helper-'+i,'desk')
  // This invisible WebKit panel uses the default 736 × 128 viewport,
  // 192pt gap and 2× zoom. Each lane is 136 units. The working main
  // leaves one seat and the pondering one leaves two. Queue the rest.
  const crew=await until(s=>s?.agents===5&&s.drawn===3&&s.mains===2)
  assert.equal(crew.pid,pid)
  assert.doesNotMatch(JSON.stringify(crew),/private|desk|prompt/i)
  for(let i=1;i<=5;i++)record('private-helper-'+i,'event_msg',{type:'task_complete'})
  await until(s=>s?.agents===0&&s.drawn===0)
  // Confirm the actual renderer stays expanded during a persistent follow-up.
  record('other','response_item',{type:'custom_tool_call',call_id:'work',name:'exec'})
  start('persistent-helper','other')
  record('persistent-helper','response_item',{type:'custom_tool_call',call_id:'live',name:'exec'})
  await until(s=>s?.agents===1&&s.drawn===1)
  record('other','event_msg',{type:'task_complete'})
  await until(s=>s?.act==='team'&&s.agents===1&&s.drawn===1)
  record('other','event_msg',{type:'task_started'})
  record('other','turn_context',{effort:'persistent'})
  record('other','event_msg',{type:'web_search_begin'})
  await until(s=>s?.act==='web'&&s.agents===1&&s.drawn===1&&s.halos===2)
  record('persistent-helper','response_item',{type:'custom_tool_call_output',call_id:'live'})
  record('persistent-helper','event_msg',{type:'task_complete'})
  await until(s=>s?.agents===0&&s.drawn===0)
  // Simulate a restart with two active desks and a third in a long clock wait.
  await stop()
  const when=new Date(Date.now()-66*60_000)
  const path=join(sessions,'private-nap.jsonl')
  db.prepare("INSERT INTO threads VALUES ('private-nap','user',0,?,'persistent')").run(+when)
  writeFileSync(path,[
    {timestamp:when,type:'session_meta',payload:{id:'private-nap'}},
    {timestamp:when,type:'response_item',payload:{type:'function_call',namespace:'clock',name:'sleep',
      call_id:'private-clock',arguments:JSON.stringify({duration_ms:43_200_000})}},
    {timestamp:when,type:'token_usage_record',payload:{}}
  ].map(r=>JSON.stringify(r)+'\n').join(''))
  utimesSync(path,when,when)
  await trigger('UserPromptSubmit')
  const asleep=await until(s=>s?.display==='overlay' && s.mains===3 && s.halos===3 && s.sleeping===1)
  assert.doesNotMatch(JSON.stringify(asleep),/private|clock|duration|43200000/i)
  record('private-nap','response_item',{type:'function_call_output',call_id:'private-clock'})
  await until(s=>s?.mains===3 && s.sleeping===0 && s.halos===3)
  record('private-nap','event_msg',{type:'turn_aborted'})
  // Let the watcher read the abort and a foreground change together. The
  // other chat must not instantly push the paused desk out of the overlay.
  record('desk','event_msg',{type:'user_message'})
  record('desk','event_msg',{type:'patch_apply_begin'})
  await until(s=>s?.act==='code' && s.mains===3 && s.halos===3)
  await until(s=>s?.mains===2 && s.halos===2)
  for (const id of ['desk','other']) {
    const turn='private-turn-'+id
    db.prepare("INSERT INTO threads VALUES (?,'user',0,?,'persistent')").run(id,Date.now())
    db.prepare("INSERT INTO thread_read_receipts VALUES (?,?,?)").run(id,turn,turn)
    record(id,'event_msg',{type:'task_complete',turn_id:turn})
    await until(s=>s?.mains===2 && s.halos===2 && s.unread===(id==='desk'?1:2))
  }
  await until(s=>s?.act==='done' && s.unread===2)
  await stop()
  await trigger('UserPromptSubmit')
  const next=await until(s=>s?.display==='overlay'&&s.mains===2&&s.unread===2&&s.halos===2)
  assert.notEqual(next.pid,asleep.pid)
  assert.doesNotMatch(JSON.stringify(next),/private|desk|other|prompt/i)
  db.exec("UPDATE thread_read_receipts SET first_unread_turn=NULL WHERE thread_id='desk'")
  await until(s=>s?.mains===1&&s.unread===1&&s.halos===1)
  db.exec("UPDATE thread_read_receipts SET first_unread_turn=NULL WHERE thread_id='other'")
  await until(s=>s?.mains===1&&s.unread===0&&s.act==='idle'&&s.halos===0)
  await stop()
  writeFileSync(join(data,'paused'),'')
  await trigger('UserPromptSubmit')
  await wait(500)
  assert.equal(read(),null)
  await trigger('SessionStart')
  await until(s=>s?.display==='overlay')
  console.log('Mac hooks passed. PreCompact → PostCompact, concurrent startup, stale lock recovery, 3 → 5 → 0 helpers in three seats, Persistent halos 1 → 2 → 3 → 2 → 1 → 0, long sleep, early wake, unread restart, read one, idle, quit and new session.')
}finally{
  await stop()
  db.close()
  rmSync(temp,{recursive:true,force:true})
}
