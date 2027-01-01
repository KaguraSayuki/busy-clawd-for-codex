import { createHash } from 'node:crypto'
import type { Reaction, Shell } from './types'

type Result = Exclude<Shell, 'running'>
type Item = Record<string, unknown>

export function outcome(item: Item): Result {
  const status = typeof item.status === 'string' ? item.status.toLowerCase() : ''
  if (/cancel|abort|stop|interrupt|declin|denied|reject/.test(status)) return 'stopped'
  if (/fail|error/.test(status) || (typeof item.exit_code === 'number' && item.exit_code !== 0)) return 'failed'
  if (item.exit_code === 0 || status === 'completed' || status === 'succeeded') return 'completed'
  return 'stopped'
}

// Match a retry only inside this turn, using the exact command and directory.
// Keep bounded fingerprints in memory, never the arguments or terminal text.
function fingerprint({cwd,command}: Item) {
  if (!(typeof command === 'string' && command.length ||
        Array.isArray(command) && command.length && command.every(x => typeof x === 'string'))) return
  return createHash('sha256').update(JSON.stringify([cwd,command])).digest('hex')
}

export class CommandResults {
  private readonly misses = new Set<string>()
  private lastFailure = -Infinity
  private batch?: Reaction['kind']

  finish(item: Item, result: Result, at: number, mini: boolean, last: boolean) {
    const key = result === 'failed' || (result === 'completed' && this.misses.size) ? fingerprint(item) : undefined
    let kind: Reaction['kind'] | undefined
    if (result === 'failed') {
      kind = at - this.lastFailure <= 30_000 || (key && this.misses.has(key)) ? 'shield' : 'oops'
      this.lastFailure = at
      if (key) {
        if (this.misses.size === 16) this.misses.delete(this.misses.values().next().value!)
        this.misses.add(key)
      }
    } else if (result === 'completed') {
      this.lastFailure = -Infinity
      if (key && this.misses.delete(key)) kind = 'fixed'
    }
    if (!mini) return kind
    // Batch failures outrank recoveries. A stopped batch never celebrates.
    if (result === 'failed' || !this.batch) this.batch = kind
    if (!last) return
    const batch = this.batch
    this.resetBatch()
    return batch
  }

  resetBatch() { this.batch = undefined }
}
