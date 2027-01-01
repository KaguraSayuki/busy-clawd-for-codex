import { createHash } from 'node:crypto'
import { readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

type Phase = 'pre' | 'post'
type Signal = { phase: Phase; at: number }
const key = (session: string, turn: string) =>
  createHash('sha256').update(JSON.stringify([session, turn])).digest('hex')

// One empty, single-use marker per hook. No hook JSON, paths or identifiers
// go into the file, the worker's command line or the web view.
export function markCompact(data: string, mode: string, input: string, now = Date.now()) {
  try {
    const {hook_event_name, session_id, turn_id, trigger} = JSON.parse(input)
    if (typeof session_id !== 'string' || !session_id || typeof turn_id !== 'string' || !turn_id ||
        !['manual','auto'].includes(trigger) || !['PreCompact','PostCompact'].includes(hook_event_name) ||
        hook_event_name.toLowerCase() !== mode) return
    const phase = mode === 'precompact' ? 'pre' : 'post'
    writeFileSync(join(data, 'compact-' + key(session_id, turn_id) + '-' + now + '-' + phase), '',
      {flag:'wx', mode:0o600})
  } catch { /* Malformed payload, duplicate, or worker already gone. */ }
}

// The worker scans once per poll, keeping unmatched starts briefly in memory
// while the next session file is being discovered. Post wins a same-tick race.
export function compactReader(data: string) {
  const pending = new Map<string, Signal>()
  return (now: number) => {
    for (const [id, signal] of pending) if (now - signal.at > 15_000) pending.delete(id)
    try {
      for (const name of readdirSync(data)) {
        const match = /^compact-([a-f0-9]{64})-(\d{13})-(pre|post)$/.exec(name)
        if (!match) continue
        try { unlinkSync(join(data,name)) } catch { continue }
        const [,id,stamp,phase] = match
        const at = Number(stamp), prior = pending.get(id)
        if (now - at > 15_000 || at > now + 1000 || (prior && (prior.at > at ||
            (prior.at === at && prior.phase === 'post')))) continue
        if (!prior && pending.size >= 64) pending.delete(pending.keys().next().value!)
        pending.set(id,{at,phase:phase as Phase})
      }
    } catch { /* The watch still works from structural log records. */ }
    return (session: string, turn: string) => {
      if (!pending.size || !turn) return
      const id = key(session,turn)
      const signal = pending.get(id)
      pending.delete(id)
      return signal
    }
  }
}
