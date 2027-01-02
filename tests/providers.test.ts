import {test} from 'node:test'
import assert from 'node:assert/strict'
import {externalCommand,literalCall} from '../src/providers'

test('external work is an executable and a supported entry point, on Unix or Windows',()=>{
  const cases: [unknown,string][]=[
    ['env -u ENV A=B agy --print "review"','agy'],['agy --prompt "finish"','agy'],
    ['claude --model test -p "task"','claude'],['claude --print "read"','claude'],
    ['opencode run "patch"','opencode'],['grok -p "check"','grok'],
    ['agent --print "hello"','agent'],['/opt/.grok/bin/agent -p hi','grok'],
    ['codex -C . exec "read"','codex'],['codex review --uncommitted','codex'],
    [['codex','resume','--last'],'codex'],[['pwsh.exe','-NoProfile','-Command','& "C:\\Program Files\\codex.exe" exec task'],'codex'],
    ['gemini -p "read"','gemini'],['copilot --prompt="help"','copilot'],
    ['cursor-agent --print "hi"','cursor'],[['/bin/zsh','-lc','dsh headless -'],'dsh'],
    ['dsh --profile=headless --session-id test --json "continue"','dsh'],
    ['printf "hello" | dsh --profile headless','dsh'],
    ['dsh headless --json --permission-mode workspace-write --add-dir /tmp "hello" 2>/dev/null','dsh'],
    ['dsh --profile headless <<EOF\nread\nEOF','dsh'],['call dsh.cmd headless --json -','dsh']
  ]
  for(const [input,expected] of cases)assert.equal(externalCommand(input)?.provider,expected,String(input))
  assert.equal(externalCommand('dsh headless --json -')?.json,true)
})

test('mentions, maintenance, dynamic commands and ambiguous exits never get a guest',()=>{
  const no=[
    'codex plugin list','codex --help','codex exec help','codex exec --version',
    'dsh --profile tui','dsh plugin list','dsh --headless task','dsh headless --help',
    'dsh --profile headless --session-id only','dsh headless --json','dsh --dump-config',
    'printf "%s" "agy -p task"','/opt/busy-clawd-for-codex exec hi','echo ok # dsh headless -',
    'cat <<EOF\nclaude -p review\nEOF','cat <<EOF\nclaude -p hi','dsh headless "open',
    'opencode auth login','opencode run --help','claude mcp -p task','dsh headless hi && echo done',
    'grok -p hello || true','dsh headless hi | jq','codex exec hi | dsh headless -',
    'codex exec hi; echo 0','echo $(claude -p x)','dsh headless $(date)','sh -c "agy -p test"',
    'gemini --version','claude --model -p task','https://example.org/dsh headless task'
  ]
  for(const command of no)assert.equal(externalCommand(command),undefined,command)
})

test('desktop adapter reads only single literal calls with scalar options',()=>{
  assert.equal(literalCall('text(await tools.exec_command({cmd:"dsh headless hi",yield_time_ms:1}))')?.args.cmd,'dsh headless hi')
  assert.equal(literalCall("const x=await tools.write_stdin({session_id:1234,chars:''});text(x)")?.args.session_id,1234)
  for(const line of ["text('await tools.exec_command({cmd:\"dsh headless -\"})')",
    'await tools.exec_command({cmd:task})','if (false) await tools.exec_command({cmd:"grok -p hi"})',
    'await tools.exec_command({cmd:"codex exec hi"});await other()',
    'await tools.exec_command({cmd:"dsh headless hi",cmd:"true"})',
    'await tools.exec_command({cmd:`claude -p ${task}`})'])assert.equal(literalCall(line),undefined,line)
})
