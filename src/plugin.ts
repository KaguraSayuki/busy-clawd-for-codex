import { windowsExe, windowsHost } from './windows'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { watch } from './events'
import { compactReader, markCompact } from './compaction'
import { persistentReader, receiptReader } from './receipts'
import { serveCrew } from './live-view'
import type { Activity, Doing } from './types'

const file = fileURLToPath(import.meta.url)
const runtime = dirname(file)
const home = resolve(process.env.CODEX_HOME || join(homedir(), '.codex'))
const data = resolve(process.env.PLUGIN_DATA || join(home, 'busy-clawd-for-codex'))
const lock = join(data, 'crew.pid')
const status = join(data, 'crew.json')
const paused = join(data, 'paused')
const mode = process.argv.at(-1)
const os = process.platform

function remove(path: string) {
  try { unlinkSync(path) } catch { /* Already removed or uninstalled. */ }
}
function owner() {
  try { return Number(readFileSync(lock,'utf8')) } catch { return 0 }
}
function running() {
  const pid = owner()
  if (!Number.isSafeInteger(pid) || pid < 1) {
    // A concurrent worker may still be writing its PID.
    return Date.now() - (statSync(lock, {throwIfNoEntry:false})?.mtimeMs ?? 0) < 10_000
  }
  try { process.kill(pid,0); return true }
  catch (err) { return (err as NodeJS.ErrnoException).code !== 'ESRCH' }
}

async function compact() {
  if (process.env.SSH_CONNECTION || existsSync(paused) || !running()) {
    process.stdin.resume()
    return
  }
  // Compaction notifications contain short metadata only. Drain oversized
  // input without buffering it or producing output for the model.
  let input = ''
  for await (const block of process.stdin.setEncoding('utf8')) {
    if (input.length <= 64 * 1024) input += block
  }
  if (input.length <= 64 * 1024 && mode) markCompact(data, mode, input)
}

function launch() {
  if (mode !== 'session' && mode !== 'prompt') return
  // The hook payload can include the user's whole prompt. Discard it here
  // without forwarding it to the worker, a command line, a log or the model.
  process.stdin.resume()
  if (process.env.SSH_CONNECTION || (os === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY)) return
  if (os !== 'darwin' && os !== 'linux' && os !== 'win32') return
  if (mode === 'session') remove(paused)
  if (existsSync(paused) || running()) return
  const child = spawn(process.execPath, [file,'worker'], {
    cwd:runtime, detached:true, stdio:'ignore', windowsHide:true
  })
  child.unref()
}

function worker() {
  mkdirSync(data, {recursive:true,mode:0o700})
  if (existsSync(paused) || running()) return
  // Competing startups use exclusive creation. A dead owner from a crash
  // can be replaced. A worker must still own its lock to publish or clean up.
  const stale = owner()
  if (existsSync(lock) && !running() && owner() === stale) remove(lock)
  try { writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600}) }
  catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EEXIST') return
    throw err
  }
  process.on('exit', () => {
    if (owner() === process.pid) { remove(status); remove(lock) }
  })
  const exit = () => process.exit(0)
  process.on('SIGINT',exit)
  process.on('SIGTERM',exit)
  const quit = () => {
    if (owner() === process.pid) writeFileSync(paused,'',{mode:0o600})
    exit()
  }
  let state: Doing = {act:'idle',task:null,computer:0,helpers:[],born:0}
  let display = 'starting', drawn = 0, mains = 0, halos = 0, latest = Date.now(), previous = ''
  let placement: string | undefined
  let send = (_doing: Doing) => {}
  const report = () => {
    if (owner() !== process.pid) exit()
    const active = (d:Activity)=>d.crew?.filter(m=>m.state==='active').length ?? d.helpers.length
    const agents = state.desks?.reduce((n,d) => n + active(d), 0) ?? active(state)
    const unread = state.desks?.filter(d => d.unread).length ?? 0
    const sleeping = state.desks?.filter(d => d.act==='sleep').length ?? Number(state.act==='sleep')
    const json = JSON.stringify({pid:process.pid,display,act:state.act,agents,drawn,mains,halos,sleeping,unread,placement})
    if (previous === json) return
    previous = json
    const temp = status + '.tmp'
    writeFileSync(temp,json,{mode:0o600})
    renameSync(temp,status)
  }
  setInterval(() => {
    if (!existsSync(file) || owner() !== process.pid ||
        (!state.desks?.length && state.act!=='sleep' && Date.now()-latest > 30*60_000)) exit()
  },5_000)
  let pinned = false, parallel = false
  const windows = join(runtime,'windows')
  const overlay = (os === 'darwin' || (os === 'win32' && existsSync(windowsExe(windows)))) && process.env.BUSY_CLAWD_FOR_CODEX_DISPLAY !== 'browser'
  watch({home, compaction:compactReader(data), pinCurrent:() => pinned, pendingMs:30 * 60_000,
    persistent:overlay ? persistentReader(home) : undefined,
    parallel:() => parallel, receipts:receiptReader(home,data)}, d => {
    state = d
    latest = Date.now()
    report()
    send(d)
  })
  function browser() {
    display = 'browser'
    send = () => {}
    report()
    serveCrew(runtime, () => state, url => {
      const [cmd,...args] = os === 'win32'
        ? [join(process.env.SystemRoot || 'C:\\Windows','System32','rundll32.exe'),'url.dll,FileProtocolHandler',url]
        : os === 'darwin' ? ['/usr/bin/open','-g',url] : ['xdg-open',url]
      const opener = spawn(cmd,args,{stdio:'ignore',windowsHide:true})
      opener.on('error',exit)
      opener.on('exit', code => { if (code) exit() })
    }, quit)
  }
  if (!overlay) return browser()
  function acknowledge(ack: Record<string,any>) {
    if (!ack || typeof ack !== 'object') return
    if (ack.quit === true) quit()
    if (typeof ack.pin === 'boolean') pinned = ack.pin
    if (typeof ack.parallel === 'boolean') parallel = ack.parallel
    if (ack.ready) { display = 'overlay' }
    if (Number.isInteger(ack.helpers)) drawn = ack.helpers
    if (Number.isInteger(ack.mains)) mains = ack.mains
    if (Number.isInteger(ack.halos)) halos = ack.halos
    if (['hidden','permission','estimated','measured','holding','settings'].includes(ack.placement)) placement = ack.placement
    report()
  }
  if(os==='win32'){
    send=windowsHost(windows,join(runtime,'index.html'),false,acknowledge,exit)
    send(state)
    return
  }
  // LaunchServices gives the helper its own Accessibility identity. Exchange
  // the same JSON over a private, single-use Unix socket. No TCP listener.
  const channel = mkdtempSync('/private/tmp/busy-clawd-for-codex.')
  const address = join(channel,'crew')
  const cleanup = () => {
    remove(address)
    try { rmdirSync(channel) } catch { /* already removed */ }
  }
  process.on('exit',cleanup)
  let connected = false
  const server = createServer(socket => {
    if (connected) return socket.destroy()
    connected = true
    server.close()
    cleanup()
    process.off('exit',cleanup)
    socket.on('error',exit)
    socket.on('close',exit)
    createInterface({input:socket}).on('line', line => {
      let ack
      try { ack = JSON.parse(line) } catch { return }
      if(ack?.ready)clearTimeout(timeout)
      acknowledge(ack)
    })
    send = d => { if (socket.writable) socket.write(JSON.stringify(d)+'\n') }
    send(state)
  })
  const timeout = setTimeout(exit,15_000)
  server.on('error',exit)
  server.listen(address, () => {
    const args = ['-g','-n',join(runtime,'Busy Clawd for Codex.app'),'--args','--plugin-bridge',address]
    if (process.env.BUSY_CLAWD_FOR_CODEX_TEST === '1') args.push('--test')
    const launcher = spawn('/usr/bin/open',args,{stdio:'ignore'})
    launcher.on('error',exit)
    launcher.on('exit',code=>{ if(code && !connected) exit() })
  })
}

if (mode === 'worker') worker()
else if (mode === 'precompact' || mode === 'postcompact') void compact().catch(() => {})
else launch()
