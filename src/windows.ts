import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Doing } from './types'

export function windowsExe(dir:string) {
  return join(dir,'node_modules','electron','dist','electron.exe')
}

// Keep the watcher in Node. Only the animation snapshot crosses the inherited IPC pipe.
export function windowsHost(dir:string, html:string, demo:boolean,
    acknowledge:(message:any)=>void, closed:(code:number)=>void) {
  if (!existsSync(windowsExe(dir))) throw Error('Run npm run setup:windows first.')
  const child=spawn(windowsExe(dir),[dir,html,...(demo?['--demo']:[])],{
    stdio:['ignore','inherit','inherit','ipc'],windowsHide:true
  })
  let latest:Doing|undefined, ready=false
  const send=(state:Doing)=>{
    latest=state
    if(ready && child.connected)child.send(state)
  }
  const timeout=setTimeout(()=>{console.error('Windows overlay startup timed out');child.kill()},30000)
  child.on('message',(message:any)=>{
    if(!message || typeof message!=='object')return
    if(message.ready){
      clearTimeout(timeout)
      ready=true
      if(latest)send(latest)
    }
    acknowledge(message)
  })
  child.on('error',error=>{console.error(error.message);child.kill()})
  child.once('close',code=>{clearTimeout(timeout);closed(code??1)})
  return send
}
