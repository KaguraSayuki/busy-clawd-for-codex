import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync, statSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'

const root=resolve('plugins/busy-clawd-for-codex')
const json=(file:string)=>JSON.parse(readFileSync(file,'utf8'))

test('the marketplace installs a single compatible manifest and four nonblocking hooks',()=>{
  const entry=json('.agents/plugins/marketplace.json').plugins[0]
  assert.equal(resolve(entry.source.path),root)
  // The portable overlay takes precedence and suppresses plugin hooks on Codex 0.166.
  assert.equal(existsSync(root+'/plugin.json'),false)
  const plugin=json(root+'/.codex-plugin/plugin.json')
  assert.equal(plugin.name,entry.name)
  assert.equal(plugin.name,'busy-clawd-for-codex')
  assert.equal(plugin.interface.displayName,'Busy Clawd for Codex')
  assert.equal(json('.agents/plugins/marketplace.json').name,'clawd-pets')
  assert.equal(plugin.repository,'https://github.com/KaguraSayuki/'+plugin.name)
  assert.ok(existsSync(resolve(root,plugin.onboardingSkill)))
  assert.ok(existsSync(resolve(root,plugin.interface.logo)))
  assert.equal(json('pet/pet.json').id,plugin.name)
  assert.equal(json('pet/pet.json').displayName,plugin.interface.displayName)
  assert.equal(json('package.json').name,plugin.name)
  assert.ok(json('package.json').bin[plugin.name])
  assert.equal(plugin.version,json('package.json').version)
  const lock=json('package-lock.json')
  assert.equal(lock.version,plugin.version)
  assert.equal(lock.packages[''].version,plugin.version)
  const plist=readFileSync('native/Info.plist','utf8')
  assert.equal(plist,readFileSync(root+'/runtime/Busy Clawd for Codex.app/Contents/Info.plist','utf8'))
  assert.ok(plist.includes('<key>CFBundleShortVersionString</key><string>'+plugin.version+'</string>'))
  const hooks=json(resolve(root,plugin.hooks)).hooks
  assert.deepEqual(Object.keys(hooks),['SessionStart','UserPromptSubmit','PreCompact','PostCompact'])
  for(const [event,mode] of [['SessionStart','session'],['UserPromptSubmit','prompt'],['PreCompact','precompact'],['PostCompact','postcompact']]){
    const command=hooks[event][0].hooks[0]
    assert.equal(command.async,true)
    assert.equal(command.command,'/bin/sh "$PLUGIN_ROOT/hooks/start.sh" '+mode)
    assert.ok(command.commandWindows.includes('live.mjs'))
    assert.ok(command.commandWindows.endsWith(' '+mode))
    assert.ok(command.timeout<=5)
  }
  const guide=readFileSync('README.md','utf8')
  for(const term of ['SessionStart','UserPromptSubmit','PreCompact','PostCompact','Settings → Hooks','codex plugin marketplace upgrade clawd-pets'])assert.ok(guide.includes(term))
})
test('the plugin ships the renderer, watcher and both Mac slices without package installation',()=>{
  for(const name of ['index.html','style.css','web.js','mark.svg','live.mjs','Busy Clawd for Codex.app/Contents/Info.plist']){
    assert.ok(statSync(root+'/runtime/'+name).size>0)
  }
  const host=readFileSync(root+'/runtime/Busy Clawd for Codex.app/Contents/MacOS/BusyClawdForCodex')
  assert.equal(host.readUInt32BE(0),0xcafebabe)
  assert.equal(host.readUInt32BE(4),2)
  assert.deepEqual([host.readUInt32BE(8),host.readUInt32BE(28)].sort(),[0x1000007,0x100000c].sort())
})
test('remote shells quietly discard hook input without starting a display',{skip:process.platform==='win32'},()=>{
  const r=spawnSync('/bin/sh',[root+'/hooks/start.sh','prompt'],{
    env:{...process.env,PLUGIN_ROOT:root,SSH_CONNECTION:'remote',CODEX_HOME:root+'/never-created'},
    input:'{"prompt":"private example"}',encoding:'utf8',timeout:5000
  })
  assert.equal(r.status,0)
  assert.equal(r.stdout+r.stderr,'')
  assert.equal(existsSync(root+'/never-created'),false)
})
