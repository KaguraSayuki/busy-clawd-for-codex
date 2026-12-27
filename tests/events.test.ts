import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { watch, type WatchOptions } from '../src/events'
import type { Doing } from '../src/types'

function fixture(t: TestContext) {
  const home = mkdtempSync(join(tmpdir(), 'busy-codex-'))
  const dir = join(home, 'sessions', '2025', '01', '04')
  const frames: Doing[] = []
  mkdirSync(dir, { recursive: true })
  t.after(() => rmSync(home, { recursive: true, force: true }))
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: Date.now() })
  const file = (id: string) => join(dir, 'rollout-' + id + '.jsonl')
  const line = (type: string, payload: object) => JSON.stringify({ timestamp: new Date(), type, payload }) + '\n'
  const append = (id: string, text: string) => {
    appendFileSync(file(id), text)
    utimesSync(file(id), new Date(), new Date())
  }
  const start = (id: string, extra = {}) =>
    append(id, line('session_meta', { id, cwd: '/test', ...extra }) + line('event_msg', { type: 'task_started' }))
  const run = (options: WatchOptions = {}) => {
    const stop = watch({ home, ...options }, event => frames.push(event))
    t.after(stop)
    return stop
  }
  const tick = (ms = 350) => {
    t.mock.timers.tick(ms)
    return frames.at(-1)!
  }
  const event = (type: string, extra = {}, id = 'root') => append(id, line('event_msg', { type, ...extra }))
  return { home, file, frames, line, append, start, run, tick, event }
}

test('incremental tail only emits work categories, and handles incomplete or malformed records', t => {
  const { frames, line, append, start, run, tick, event } = fixture(t)
  start('root')
  const stop = run()
  assert.equal(frames[0]?.act, 'ponder')
  const call = line('response_item', { type: 'function_call', name: 'apply_patch', arguments: 'a secret' })
  append('root', 'broken\n' + call.slice(0, -3))
  assert.equal(tick().act, 'ponder')
  append('root', call.slice(-3))
  assert.equal(tick().act, 'code')
  append('root', line('response_item', { type: 'function_call_output', output: 'a secret' }))
  assert.equal(tick().act, 'code')
  assert.equal(tick(2100).act, 'think')
  append('root', line('response_item', { type: 'custom_tool_call', name: 'exec', input: 'await tools.web_search("a secret")' }))
  assert.equal(tick().act, 'web')
  event('item_completed', { item: { type: 'CommandExecution', parsed_cmd: [{ type: 'read' }] } })
  assert.equal(tick().act, 'read')
  event('exec_command_begin')
  assert.equal(tick().act, 'command')
  event('context_compacted')
  assert.equal(tick().act, 'compact')
  event('agent_message', { message: 'a secret' })
  assert.equal(tick().act, 'reply')
  event('task_complete')
  assert.equal(tick().act, 'done')
  assert.equal(tick(5000).act, 'idle')
  assert.doesNotMatch(JSON.stringify(frames), /secret|root|test|apply_patch/)
  stop()
  event('task_started')
  assert.equal(tick().act, 'idle')
})

test('matches nested agents, incoming and outgoing mail, failed helpers and internal reviews', t => {
  const { start, run, tick, event, append, line } = fixture(t)
  start('root')
  start('helper', { source: { subagent: { thread_spawn: { parent_thread_id: 'root' } } } })
  start('tiny', { parent_thread_id: 'helper' })
  start('internal', { parent_thread_id: 'root', thread_source: 'guardian_review' })
  run()
  const first = tick()
  assert.deepEqual(first.helpers, [1])
  assert.deepEqual(first.tiny, [{ id: 2, of: 1 }])
  event('item_completed', { item: { type: 'SubAgentActivity', kind: 'interacted', agent_thread_id: 'helper' } })
  assert.deepEqual(tick().mail?.at(-1), { id: 1, way: 'out', to: 1 })
  append('root', line('response_item', { type: 'agent_message' }))
  assert.deepEqual(tick().mail?.at(-1), { id: 2, way: 'in' })
  event('error', {}, 'helper')
  const stopped = tick()
  assert.deepEqual(stopped.helpers, [])
  assert.deepEqual(stopped.cut, [{ id: 1, how: 'failed' }])
})

test('filters by workspace or explicit session, ignores stale work and never replays a completion at launch', t => {
  const { file, start, event, run, tick } = fixture(t)
  start('old')
  utimesSync(file('old'), new Date(0), new Date(0))
  start('root')
  event('task_complete')
  start('another', { cwd: '/other' })
  let stop = run({ cwd: '/test' })
  assert.equal(tick().act, 'idle')
  stop()
  stop = run({ session: 'another' })
  assert.equal(tick().act, 'ponder')
  stop()
  run({ session: 'old' })
  assert.equal(tick().act, 'idle')
})

test('discovers new files, skips oversized history, handles truncation and returns to idle after a usage reset', t => {
  const { file, start, append, event, run, tick } = fixture(t)
  run()
  assert.equal(tick().act, 'idle')
  start('root')
  append('root', 'a'.repeat(1024 * 1024) + '\n')
  event('web_search_begin')
  assert.equal(tick(2100).act, 'web')
  writeFileSync(file('root'), '')
  start('root')
  event('turn_aborted')
  assert.equal(tick().act, 'pause')
  event('task_started')
  const until = Math.ceil(Date.now() / 1000) + 4
  event('token_count', { rate_limits: { primary: { used_percent: 100, resets_at: until } } })
  const spent = tick()
  assert.equal(spent.act, 'spent')
  assert.equal(spent.spent?.until, until * 1000)
  assert.equal(tick(5100).act, 'idle')
})

test('restoring or touching a stale session does not replay old work', t => {
  const { append, line, run, tick } = fixture(t)
  append('restored', line('session_meta', { id: 'restored' }) +
    JSON.stringify({ type: 'event_msg', timestamp: new Date(0), payload: { type: 'exec_command_begin' } }) + '\n')
  run()
  assert.equal(tick().act, 'idle')
  append('restored', line('event_msg', { type: 'task_started' }))
  assert.equal(tick().act, 'ponder')
})
