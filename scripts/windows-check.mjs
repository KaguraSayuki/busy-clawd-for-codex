// Exercise the real Windows worker and hidden renderer with isolated sessions.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import frames from './windows-frames.cjs'
import {setTimeout as wait} from 'node:timers/promises'

assert.equal(process.platform,'win32')
const runtime=resolve('plugins/busy-clawd-for-codex/runtime')
const electron=join(runtime,'windows','node_modules','electron','dist','electron.exe')
assert.ok(existsSync(electron),'Run npm run setup:windows first')
const home=mkdtempSync(join(tmpdir(),'Busy Clawd 测试 '))
const env={...process.env,CODEX_HOME:home,PLUGIN_DATA:home,BUSY_CLAWD_FOR_CODEX_TEST:'1',BUSY_CLAWD_FOR_CODEX_DISPLAY:'overlay'}
async function checkFrames(){
  const profile=join(home,'renderer')
  mkdirSync(profile)
  const child=spawn(electron,[resolve('scripts/windows-frames.cjs'),join(runtime,'index.html')],{
    windowsHide:true,stdio:['ignore','inherit','inherit','ipc'],env:{...env,PLUGIN_DATA:profile}
  })
  let passed=false
  const timeout=setTimeout(()=>child.kill(),30000)
  child.on('message',msg=>{
    if(msg.ready)child.send(frames.initial)
    if(msg.frames===true)passed=true
  })
  try{
    const [code]=await once(child,'exit')
    assert.equal(code,0)
    assert.ok(passed,'No response from the Electron canvas')
    console.log('Windows Electron MCP pixels, visibility changes, timer gap and gesture settings passed.')
  }finally{clearTimeout(timeout)}
}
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
  env,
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
  await checkFrames()
}finally{
  // Relinquishing the lock shuts down the worker and closes the inherited pipe.
  writeFileSync(join(home,'crew.pid'),'0')
  const timeout=setTimeout(()=>worker.kill(),9000)
  const [code]=await closed
  clearTimeout(timeout)
  // On Windows with Node 24.12, rmSync can silently leave a Unicode path.
  // Keep testing such paths and verify that both Electron profiles are gone.
  await rm(home,{recursive:true,maxRetries:20,retryDelay:100})
  assert.ok(!existsSync(home),'Test profile was not removed: '+home)
  assert.equal(code,0)
}
