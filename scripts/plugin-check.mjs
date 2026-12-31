// Run on a logged-in Mac. Only synthetic sessions and a private plugin copy
// are used. The real Codex profile and the user's hook approvals are untouched.
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'

assert.equal(process.platform,'darwin','Run the native integration test on macOS')
const temp=mkdtempSync(join(tmpdir(),'Busy Codex test '))
const root=join(temp,'test plugin')
const sessions=join(temp,'sessions')
const data=join(temp,'plugin data')
const status=join(data,'crew.json')
const lock=join(data,'crew.pid')
const db=new DatabaseSync(join(temp,'state_5.sqlite'))
db.exec(`CREATE TABLE threads(id TEXT PRIMARY KEY,thread_source TEXT,archived INTEGER,updated_at_ms INTEGER);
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
  cpSync('plugins/busy-codex',root,{recursive:true})
  mkdirSync(sessions)
  mkdirSync(data)
  const {hooks}=JSON.parse(readFileSync(join(root,'hooks/hooks.json')))
  const trigger=async event=>{
    const {command}=hooks[event][0].hooks[0]
    const result=promisify(execFile)('/bin/sh',['-c',command],{cwd:temp,timeout:4500,
      env:{HOME:temp,PATH:'/usr/bin:/bin',PLUGIN_DATA:data,PLUGIN_ROOT:root,CODEX_HOME:temp,BUSY_CODEX_TEST:'1'}})
    result.child.stdin.end(JSON.stringify({prompt:'PRIVATE TEST PROMPT'}))
    const {stdout,stderr}=await result
    assert.equal(stdout+stderr,'')
  }
  const record=(id,type,payload)=>appendFileSync(join(sessions,id+'.jsonl'),JSON.stringify({timestamp:new Date(),type,payload})+'\n')
  const start=(id,parent)=> {
    record(id,'session_meta',{id,parent_thread_id:parent})
    record(id,'event_msg',{type:'task_started'})
  }
  start('desk')
  writeFileSync(lock,'2147483646') // abandoned owner
  await Promise.all(['SessionStart','SessionStart','UserPromptSubmit','UserPromptSubmit'].map(trigger))
  const {pid}=await until(s=>s?.display==='overlay'&&s.act==='ponder')
  assert.equal(read().placement,'hidden','isolated test helper must not float on any desktop')
  for(let i=1;i<=3;i++)start('private-helper-'+i,'desk')
  start('other')
  await until(s=>s?.agents===3 && s.drawn===3 && s.mains===2)
  await trigger('UserPromptSubmit')
  for(let i=4;i<=5;i++)start('private-helper-'+i,'desk')
  const crew=await until(s=>s?.agents===5&&s.drawn===5&&s.mains===2)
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
  record('other','event_msg',{type:'web_search_begin'})
  await until(s=>s?.act==='web'&&s.agents===1&&s.drawn===1)
  record('persistent-helper','response_item',{type:'custom_tool_call_output',call_id:'live'})
  record('persistent-helper','event_msg',{type:'task_complete'})
  await until(s=>s?.agents===0&&s.drawn===0)
  for (const id of ['desk','other']) {
    const turn='private-turn-'+id
    db.prepare("INSERT INTO threads VALUES (?,'user',0,?)").run(id,Date.now())
    db.prepare("INSERT INTO thread_read_receipts VALUES (?,?,?)").run(id,turn,turn)
    record(id,'event_msg',{type:'task_complete',turn_id:turn})
    await until(s=>s?.mains===2 && s.unread===(id==='desk'?1:2))
  }
  await stop()
  await trigger('UserPromptSubmit')
  const next=await until(s=>s?.display==='overlay'&&s.mains===2&&s.unread===2)
  assert.notEqual(next.pid,pid)
  assert.doesNotMatch(JSON.stringify(next),/private|desk|other|prompt/i)
  db.exec("UPDATE thread_read_receipts SET first_unread_turn=NULL WHERE thread_id='desk'")
  await until(s=>s?.mains===1&&s.unread===1)
  db.exec("UPDATE thread_read_receipts SET first_unread_turn=NULL WHERE thread_id='other'")
  await until(s=>s?.mains===1&&s.unread===0&&s.act==='idle')
  await stop()
  writeFileSync(join(data,'paused'),'')
  await trigger('UserPromptSubmit')
  await wait(500)
  assert.equal(read(),null)
  await trigger('SessionStart')
  await until(s=>s?.display==='overlay')
  console.log('Mac hooks passed. Concurrent startup, stale lock recovery, 3 → 5 → 0 helpers, persistent follow-up, parallel desks, unread restart, read one, idle, quit and new session.')
}finally{
  await stop()
  db.close()
  rmSync(temp,{recursive:true,force:true})
}
