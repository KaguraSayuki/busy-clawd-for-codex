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

test('a live crew takes priority over a busier solo chat, respecting session and workspace filters', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  start('helper', { parent_thread_id: 'root' })
  t.mock.timers.tick(1000)
  start('solo', { cwd: '/other' })
  event('web_search_begin', {}, 'solo')
  let stop = run()
  assert.equal(tick().act, 'team')
  event('exec_command_begin', {}, 'solo')
  assert.deepEqual(tick().helpers, [1])
  stop()
  stop = run({ session: 'solo' })
  assert.equal(tick().act, 'command')
  stop()
  stop = run({ cwd: '/other' })
  assert.deepEqual(tick().helpers, [])
  stop()
  run()
  event('task_complete', {}, 'helper')
  assert.equal(tick().act, 'command')
})

test('a quiet parent outside the file scan can be followed through active direct children', t => {
  const { start, event, run, tick, file } = fixture(t)
  start('root')
  utimesSync(file('root'), new Date(0), new Date(0))
  start('helper', { source: { subagent: { thread_spawn: { parent_thread_id: 'root', depth: 1 } } } })
  start('tiny', { source: { subagent: { thread_spawn: { parent_thread_id: 'helper', depth: 2 } } } })
  start('solo')
  run()
  const crew = tick()
  assert.equal(crew.act, 'team')
  assert.deepEqual(crew.helpers, [1])
  assert.deepEqual(crew.tiny, [{ id: 2, of: 1 }])
  event('task_complete', {}, 'helper')
  assert.deepEqual(tick().helpers, [])
})

test('two concurrent teams do not trade places on every write', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  start('first', { parent_thread_id: 'root' })
  run()
  assert.deepEqual(tick().helpers, [1])
  start('other')
  start('second', { parent_thread_id: 'other' })
  event('web_search_begin', {}, 'other')
  assert.deepEqual(tick(2100).helpers, [1])
  event('collab_close_end', { receiver_thread_id: 'first' })
  assert.deepEqual(tick().helpers, [2])
})

test('a finished parent or a new turn cannot inherit a dangling helper', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  start('helper', { parent_thread_id: 'root' })
  event('task_complete')
  run()
  assert.deepEqual(tick().helpers, [])
  event('task_started')
  event('token_count', {}, 'helper')
  assert.deepEqual(tick().helpers, [])
  event('task_started', {}, 'helper')
  assert.equal(tick().helpers.length, 1)
})

test('unconfirmed spawns and silent agents expire even if the parent keeps working', t => {
  const { start, event, run, tick } = fixture(t)
  start('root')
  event('collab_agent_spawn_end', { new_agent_id: 'pending', status: 'running' })
  run()
  assert.equal(tick().helpers.length, 1)
  t.mock.timers.setTime(Date.now() + 31_000)
  event('exec_command_begin')
  assert.deepEqual(tick().helpers, [])
  start('pending', { parent_thread_id: 'root' })
  assert.equal(tick(2100).helpers.length, 1)
  t.mock.timers.setTime(Date.now() + 121_000)
  event('token_count', {}, 'pending')
  event('exec_command_begin')
  assert.deepEqual(tick().helpers, [])
})
