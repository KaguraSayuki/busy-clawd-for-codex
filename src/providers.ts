// Shell lexer adapted from M1yahanya-Yu's busy-clawd-for-antigravity #3 (MIT).
// See plugins/busy-clawd-for-codex/ANTIGRAVITY-LICENSE.txt.
import type {Provider} from './types'

export type Invocation = {provider:Provider; json:boolean}
// Recognize literal, simple commands. Never expand variables or evaluate shell text.
function commandList(s: string) {
  s = s.replace(/\r\n?/g, '\n')
  const commands: string[][] = []
  let args: string[] = [], word: string | undefined, quote = ''
  let ambiguous = false, redirect = false, heredoc = '', stdin = false, pipe = false
  const stops: { delimiter: string; stripTabs: boolean }[] = []
  const flush = () => {
    if (word === undefined) return
    if (heredoc) stops.push({ delimiter: word, stripTabs: heredoc === '<<-' })
    else if (!redirect) args.push(word)
    word = undefined
    redirect = false
    heredoc = ''
  }
  const finish = () => {
    flush()
    if (args.length) commands.push(args)
    args = []
  }
  const redir = /(?:&>>?|>>?|<<-?|<)(?:&(?:\d+|-))?/y
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = s[i + 1]
    if (quote !== "'" && (c === '`' || (c === '$' && n === '('))) return
    if (quote && c === quote) {
      if (quote === "'" && n === "'") { word += "'"; i++ }
      else quote = ''
    } else if (quote !== "'" && (c === '\\' && n &&
        (quote ? /["\n]/ : /[\s"'|&;<>#]/).test(n))) {
      if (!n) return
      if (n !== '\n') word = (word ?? '') + n
      i++
    } else if (quote) {
      word += c
    } else if (c === '"' || c === "'") {
      word ??= ''
      quote = c
    } else if (word === undefined && c === '@' && (n === '"' || n === "'") && s[i+2] === '\n') {
      const end = s.indexOf('\n' + n + '@', i+2)
      if (end < 0) return
      word = '\0'
      i = end + 2
    } else if (word === undefined && c === '<' && n === '#') {
      const end = s.indexOf('#>', i+2)
      if (end < 0) return
      i = end + 1
    } else if (word === undefined && c === '#') {
      while (i+1 < s.length && s[i+1] !== '\n') i++
    } else if (c === '>' || c === '<' || (c === '&' && n === '>')) {
      if (word && /^(\d+|\*)$/.test(word)) word = undefined
      flush()
      redir.lastIndex = i
      const op = redir.exec(s)![0]
      i = redir.lastIndex - 1
      if (op.startsWith('<')) stdin = true
      redirect = !/&(\d+|-)$/.test(op)
      heredoc = op.startsWith('<<') ? op : ''
    } else if ('\n;|&'.includes(c)) {
      flush()
      if (redirect) return
      if ((c === '&' || c === '|') && c === n) { ambiguous = true; i++ }
      else if (c === '&' && args.length) ambiguous = true
      else if (c === '|') pipe = true
      else if (args.length && s.slice(i+1).trim() && !stops.length) ambiguous = true
      finish()
      if (c === '\n') {
        for (const stop of stops) {
          do {
            const start = i + 1, end = s.indexOf('\n', start)
            i = end < 0 ? s.length : end
            const line = s.slice(start, i)
            if ((stop.stripTabs ? line.replace(/^\t+/, '') : line) === stop.delimiter) break
            if (end < 0) return
          } while (true)
        }
        stops.length = 0
      }
    } else if (/\s/.test(c)) flush()
    else word = (word ?? '') + c
  }
  finish()
  if (!quote && !redirect && !stops.length) return { commands, ambiguous, stdin: stdin || pipe }
}


function invocation(argv:string[], stdin:boolean): Invocation | undefined {
  let i=0
  const assignments=() => {while (/^[A-Za-z_]\w*=/.test(argv[i] ?? '')) i++}
  assignments()
  if (/^(?:call|&)$/i.test(argv[i])) i++
  if (argv[i]==='env' || argv[i]==='/usr/bin/env') {
    i++
    while(argv[i]?.startsWith('-')) {
      const option=argv[i++]
      if(option==='--') break
      if(['-u','--unset','-C','--chdir'].includes(option)) i++
      else if(!/^(?:-i|--ignore-environment|-|--(?:unset|chdir)=.+|-[uC].+)$/.test(option)) return
    }
    assignments()
  }
  const exe=(argv[i++] ?? '').replace(/\\/g,'/').toLowerCase()
  if(/^[\w+.-]+:\/\//.test(exe) || /[\n$%]/.test(exe))return
  const bin=exe.split('/').pop()!.replace(/\.(?:cmd|exe|bat|ps1)$/,'')
  const args=argv.slice(i)
  const stop=args.indexOf('--')
  const flags=stop<0 ? args : args.slice(0,stop)
  if(flags.some(v=>/^(?:-h|-V|-v|--help|--version|--dump-config|--list-models|--list-plugins|--list-sessions|--list-tools)$/.test(v)))return
  const json=flags.includes('--json')
  if(bin==='dsh') {
    let j=args[0]==='headless' || args[0]==='--profile=headless' ? 1 :
      args[0]==='--profile' && args[1]==='headless' ? 2 : 0
    if(!j)return
    let task=stdin
    for(; j<args.length; j++) {
      const a=args[j]
      if(a==='--') {task ||= args.slice(j+1).some(s=>!!s.trim());break}
      if(a==='--json')continue
      if(/^--(?:session-id|permission-mode|add-dir|approval-policy)(?:=.+)?$/.test(a)){
        if(!a.includes('=') && (!args[++j]?.trim() || args[j].startsWith('--')))return
      } else if(a.startsWith('-') && a!=='-')return
      else if(a.trim())task=true
    }
    if(task)return {provider:'dsh',json}
    return
  }
  if(bin==='codex' || bin==='opencode'){
    for(let j=0;j<args.length;j++){
      const a=args[j]
      if(/^(?:-m|--model|-c|--config|-C|--cd|-p|--profile|-s|--sandbox|-a|--ask-for-approval|-i|--image|--add-dir|--enable|--disable|--local-provider|--log-level|--agent)$/.test(a)){j++;continue}
      if(/^(?:--[\w-]+=.+|--(?:search|oss|full-auto|no-alt-screen|no-daemon|strict-config|yolo|print-logs|dangerously-bypass-approvals-and-sandbox)|-[mcCpsai].+)$/.test(a))continue
      if(args[j+1]==='help')return
      if(bin==='opencode')return a==='run' ? {provider:'opencode',json} : undefined
      if(['exec','e','review','resume'].includes(a))return {provider:'codex',json}
      return
    }
    return
  }
  // A bare agent can be Cursor, Grok or a user-defined alias. Don't guess by PATH,
  // which need not be the shell's PATH. Only brand unambiguous installation paths.
  const provider=bin==='cursor-agent' ? 'cursor' :
    bin==='agent' && /\/\.grok\//.test(exe) ? 'grok' :
    bin==='agent' && /\/\.cursor\//.test(exe) ? 'cursor' : bin
  if(!['agy','claude','gemini','grok','cursor','copilot','agent'].includes(provider))return
  const prompt=provider==='claude' || provider==='cursor' ? /^(?:-p|--print)(?:=.+)?$/ :
    provider==='gemini' || provider==='copilot' ? /^(?:-p|--prompt)(?:=.+)?$/ :
    /^(?:-p|--prompt|--print)(?:=.+)?$/
  for(let j=0;j<flags.length;j++){
    const a=flags[j]
    if(prompt.test(a))return {provider:provider as Provider,json}
    if(/^(?:-m|--model|--permission-mode|--output-format|--input-format|--cwd|--workspace|--agent|--mode|--profile|--add-dir|--resume|--config|-C|-o)$/.test(a)){j++;continue}
    if(!a.startsWith('-'))return
  }
}

// The last stage owns the exit status. Reject conditional chains, nested shells,
// mixed AI pipelines and work piped *out* to a formatter.
export function commandBody(command:unknown): string | string[] | undefined {
  if(Array.isArray(command)){
    if(!command.length || command.length>512 || !command.every(s=>typeof s==='string' && s.length<=65536))return
    const shell=command[0].split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/,'')
    const flag=command.at(-2)
    if((/^(zsh|sh|bash|fish|dash)$/.test(shell) && /^-[il]*c$/.test(flag)) ||
       (/^(pwsh|powershell)$/.test(shell) && /^-(command|c)$/i.test(flag)) ||
       (shell==='cmd' && /^\/c$/i.test(flag)))command=command.at(-1)
    else return command
  }
  if(typeof command!=='string' || !command || command.length>65536)return
  return command
}

export function externalCommand(input:unknown): Invocation | undefined {
  const command=commandBody(input)
  if(!command)return
  if(Array.isArray(command))return invocation(command,false)
  const parsed=commandList(command)
  if(!parsed || parsed.ambiguous || !parsed.commands.length)return
  const last=parsed.commands.pop()!
  if(parsed.commands.some(a=>invocation(a,true)))return
  return invocation(last,parsed.stdin)
}

// Desktop functions.exec can wrap one tool in a JS cell. Accept only a literal
// object of scalar values. Never execute code or hunt for commands in prose.
type Fields=Record<string,unknown>
export function literalCall(input:unknown):{name:string; args:Fields} | undefined {
  if(typeof input!=='string' || input.length>65536)return
  const m=/^\s*(?:\/\/ @exec: [^\n]*\n\s*)?(?:(?:const|var|let)\s+(\w+)\s*=\s*|(text)\(\s*)?await\s+tools\.(exec_command|write_stdin|mcp__antigravity__antigravity_(?:start|result|cancel))\(\s*\{/.exec(input)
  if(!m)return
  let rest=input.slice(m[0].length).trimStart()
  const args:Fields=Object.create(null)
  const token=/^(?:["']?(\w+)["']?\s*:\s*)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\d+|true|false|null)\s*/
  while(!rest.startsWith('}')){
    const part=token.exec(rest)
    if(!part || part[1] in args)return
    const value=part[2], quote=value[0]
    if(quote==='`' && value.includes('${'))return
    try {
      args[part[1]]=quote==="'" || quote==='`' ?
        JSON.parse('"'+value.slice(1,-1).replace(/\\['`]/g,s=>s[1]).replace(/"/g,'\\"').replace(/\n/g,'\\n')+'"') :
        JSON.parse(value)
    } catch {return}
    rest=rest.slice(part[0].length)
    if(rest.startsWith(','))rest=rest.slice(1).trimStart()
    else if(!rest.startsWith('}'))return
  }
  const end=rest.replace(/\s+/g,'').replace(/;+$/,'')
  if(end!== (m[2]?'}))':'})') && !(m[1] && end==='});text('+m[1]+')'))return
  return {name:m[3],args}
}
