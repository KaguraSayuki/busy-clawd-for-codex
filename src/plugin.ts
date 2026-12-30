import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { watch } from './events'
import { serveCrew } from './live-view'
import type { Doing } from './types'

const file = fileURLToPath(import.meta.url)
const runtime = dirname(file)
const home = resolve(process.env.CODEX_HOME || join(homedir(), '.codex'))
const data = resolve(process.env.PLUGIN_DATA || join(home, 'busy-codex'))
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
  let display = 'starting', drawn = 0, latest = Date.now(), previous = ''
  let send = (_doing: Doing) => {}
  const report = () => {
    if (owner() !== process.pid) exit()
    const json = JSON.stringify({pid:process.pid,display,act:state.act,agents:state.helpers.length,drawn})
    if (previous === json) return
    previous = json
    const temp = status + '.tmp'
    writeFileSync(temp,json,{mode:0o600})
    renameSync(temp,status)
  }
  setInterval(() => {
    if (!existsSync(file) || owner() !== process.pid || Date.now()-latest > 30*60_000) exit()
  },5_000)
  let pinned = false
  watch({home, pinCurrent:() => pinned, pendingMs:30 * 60_000}, d => {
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
  if (os !== 'darwin' || process.env.BUSY_CODEX_DISPLAY === 'browser') return browser()
  const host = spawn(join(runtime,'BusyCodex'),[join(runtime,'index.html'),'--plugin'],{stdio:['pipe','pipe','ignore']})
  const timeout = setTimeout(() => host.kill(),15_000)
  host.stdin.on('error', () => {}) // close handles a lost WebKit process
  host.on('error', () => {}) // close also fires on spawn failure
  host.on('close', code => {
    clearTimeout(timeout)
    if (display === 'starting') return browser()
    if (code === 0) quit()
    else exit()
  })
  createInterface({input:host.stdout}).on('line', line => {
    const ack = JSON.parse(line)
    if (typeof ack.pin === 'boolean') pinned = ack.pin
    if (ack.ready) { clearTimeout(timeout); display = 'overlay' }
    if (Number.isInteger(ack.helpers)) drawn = ack.helpers
    report()
  })
  send = d => { if (host.stdin.writable) host.stdin.write(JSON.stringify(d)+'\n') }
  send(state)
}

if (mode === 'worker') worker()
else launch()
