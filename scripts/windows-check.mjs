// Exercise the real Windows worker and hidden renderer with isolated sessions.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'

assert.equal(process.platform,'win32')
const home=mkdtempSync(join(tmpdir(),'Busy Clawd 测试 '))
const sessions=join(home,'sessions')
mkdirSync(sessions)
function start(id,parent_thread_id){
  const rows=[['session_meta',{id,parent_thread_id}],['event_msg',{type:'task_started'}]]
  if(id==='one')rows.push(['turn_context',{effort:'persistent'}])
  writeFileSync(join(sessions,id+'.jsonl'),rows.map(([type,payload])=>
    JSON.stringify({type,payload,timestamp:new Date()})+'\n').join(''))
}
start('one')
start('two')
start('helper','one')
const worker=spawn(process.execPath,['plugins/busy-clawd-for-codex/runtime/live.mjs','worker'],{
  env:{...process.env,CODEX_HOME:home,PLUGIN_DATA:home,BUSY_CLAWD_FOR_CODEX_TEST:'1',BUSY_CLAWD_FOR_CODEX_DISPLAY:'overlay'},
  stdio:'inherit'
})
const closed=once(worker,'exit')
let state
try{
  for(let i=0;i<120 && worker.exitCode===null;i++){
    await wait(150)
    try{state=JSON.parse(readFileSync(join(home,'crew.json'),'utf8'))}catch{continue}
    if(state.display==='overlay' && state.mains===2 && state.halos===1 && state.drawn===1)break
  }
  assert.equal(state?.placement,'hidden',JSON.stringify(state))
  assert.deepEqual([state.display,state.mains,state.halos,state.drawn],['overlay',2,1,1])
  console.log('Windows overlay OK',state)
}finally{
  // Relinquishing the lock shuts down the worker and closes the inherited pipe.
  writeFileSync(join(home,'crew.pid'),'0')
  const timeout=setTimeout(()=>worker.kill(),9000)
  const [code]=await closed
  clearTimeout(timeout)
  rmSync(home,{recursive:true,force:true,maxRetries:20,retryDelay:100})
  assert.equal(code,0)
}
