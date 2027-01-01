import { windowsHost } from './windows'
import { persistentReader, receiptReader } from './receipts'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, constants, existsSync, mkdirSync, statSync } from 'node:fs'
import { watch } from './events'
import { demo } from './engine'
import { styleFor } from './art/cells'
import { CREWS } from './art/crews'
import { terminal } from './terminal'
import type { Doing } from './types'

const help=`Busy Clawd for Codex · animated companion for local Codex sessions

busy-clawd-for-codex [desktop|terminal|install-pet|preview] [options]

  desktop       Floating companion for macOS and Windows
  terminal      Six rows in a separate terminal pane (default elsewhere)
  install-pet   Add the native Busy Clawd for Codex pet to CODEX_HOME/pets
  preview       Open the offline wardrobe demo in your browser

  --demo        Run a simulated turn without reading any Codex sessions
  --cwd PATH    Follow sessions in one working directory
  --session ID  Follow this Codex thread
  --home PATH   Override CODEX_HOME (default ~/.codex)
  --help        Show help

Terminal only
  --style auto|quarters|blocks   Choose Unicode block style
  --crew NAME                    Choose an outfit set
  --limit 0..5                   Number of helpers
  --still                        Reduce motion

Crew names: ${Object.keys(CREWS).join(', ')}`
const root=fileURLToPath(new URL('../',import.meta.url))
const dist=join(root,'dist')
function main(){
  const {values:v,positionals}=parseArgs({allowPositionals:true,options:{
    help:{type:'boolean',short:'h'},demo:{type:'boolean'},still:{type:'boolean'},
    cwd:{type:'string'},home:{type:'string'},session:{type:'string'},crew:{type:'string'},
    style:{type:'string'},limit:{type:'string'}
  }})
  if(v.help)return console.log(help)
  if(positionals.length>1)throw Error(help)
  const cmd=positionals[0]??(['win32','darwin'].includes(process.platform)?'desktop':'terminal')
  if(cmd==='install-pet'){
    const dir=join(v.home||process.env.CODEX_HOME||join(homedir(),'.codex'),'pets')
    mkdirSync(dir,{recursive:true})
    const target=join(dir,'busy-clawd-for-codex')
    if(existsSync(target))throw Error('Already present. Keeping existing pet at '+target)
    mkdirSync(target)
    for(const file of ['spritesheet.webp','pet.json'])copyFileSync(join(root,'pet',file),join(target,file),constants.COPYFILE_EXCL)
    console.log('Installed '+target+'\nOpen your Codex pet picker and choose Busy Clawd for Codex.')
    return
  }
  const html=join(dist,'index.html')
  if(cmd==='preview'){
    const [tool,...args]=process.platform==='win32'?['rundll32','url.dll,FileProtocolHandler']:process.platform==='darwin'?['open']:['xdg-open']
    const open=spawnSync(tool,[...args,html])
    if(open.status!==0)throw Error('Open the local file '+html)
    return
  }
  const feed=(send:(d:Doing)=>void)=>v.demo?demo(send):watch(v,send)
  if(cmd==='terminal'){
    if(v.crew&&!Object.hasOwn(CREWS,v.crew))throw Error('Unknown crew. See --help.')
    if(v.limit!==undefined&&!/^[0-5]$/.test(v.limit))throw Error('Use --limit 0 through 5.')
    if(v.style&&!['auto','blocks','quarters'].includes(v.style))throw Error('Use --style auto, blocks or quarters.')
    const style=styleFor(v.style,{term:process.env.TERM,program:process.env.TERM_PROGRAM,vte:process.env.VTE_VERSION})
    return terminal(style,!!v.still,Number(v.limit??5),v.crew,feed)
  }
  if(cmd!=='desktop')throw Error(help)
  if(process.platform==='win32'){
    const dir=join(root,'plugins','busy-clawd-for-codex','runtime','windows')
    let parallel=true, pinned=false
    const send=windowsHost(dir,html,!!v.demo,ack=>{
      if(typeof ack.parallel==='boolean')parallel=ack.parallel
      if(typeof ack.pin==='boolean')pinned=ack.pin
    },code=>{stop();process.exitCode=code})
    const home=v.home||process.env.CODEX_HOME||join(homedir(),'.codex')
    const data=join(home,'busy-clawd-for-codex')
    if(!v.demo)mkdirSync(data,{recursive:true})
    const stop=v.demo?demo(send):watch({...v,home,pendingMs:30*60_000,
      pinCurrent:()=>pinned,parallel:()=>parallel,persistent:persistentReader(home),
      receipts:receiptReader(home,data)},send)
    return
  }
  if(process.platform!=='darwin')throw Error('Desktop requires macOS or Windows. Try terminal or install-pet.')
  const sources=['BusyClawdForCodex.swift','Composer.swift'].map(name=>join(root,'native',name))
  const host=join(dist,'BusyClawdForCodex')
  if(!existsSync(host)||sources.some(source=>statSync(host).mtimeMs<statSync(source).mtimeMs)){
    console.error('Building the macOS companion…')
    const result=spawnSync('swiftc',['-O',...sources,'-o',host],{stdio:'inherit'})
    if(result.status!==0)throw Error('Swift build failed. Install Xcode Command Line Tools with xcode-select --install.')
  }
  const child=spawn(host,[html],{stdio:['pipe','inherit','inherit']})
  const stop=feed(d=>child.stdin.write(JSON.stringify(d)+'\n'))
  child.stdin.on('error',stop)
  child.on('error',e=>{stop();console.error(e.message);process.exitCode=1})
  child.on('exit',code=>{stop();process.exitCode=code??0})
  for(const signal of ['SIGTERM','SIGINT','SIGHUP'])process.once(signal,()=>{stop();child.stdin.end()})
}
try{main()}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1}
