import { lstatSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'

export type Receipts = ReadonlyMap<string, { published: string; unread: boolean }>

// Only the Mac worker needs this. Older Node installations and Codex profiles
// without read receipts can still show running desks. Never change read state.
export function receiptReader(home: string, data: string) {
  const file = join(home, 'state_5.sqlite')
  const marker = join(data, 'parallel-since')
  let since = 0, next = 0
  let snapshot: Receipts | undefined
  return (now: number): Receipts | undefined => {
    if (now < next) return snapshot
    next = now + 700
    let db: DatabaseSync | undefined
    try {
      if (!since) {
        // Resume across restarts without saving any thread, account or turn IDs.
        // Ignore the backlog of old notifications from before the feature ran.
        if (!lstatSync(marker, { throwIfNoEntry: false })) writeFileSync(marker, '', {flag:'wx',mode:0o600})
        since = lstatSync(marker).mtimeMs
      }
      const sqlite = process.getBuiltinModule?.('node:sqlite')
      if (!sqlite || !lstatSync(file, { throwIfNoEntry: false })?.isFile()) return snapshot
      db = new sqlite.DatabaseSync(file, {readOnly:true})
      const rows = db.prepare(`
        SELECT r.thread_id, COALESCE(r.last_published_turn,r.first_unread_turn) AS published,
               r.first_unread_turn IS NOT NULL AS unread
        FROM thread_read_receipts AS r JOIN threads AS t ON t.id = r.thread_id
        WHERE t.archived = 0 AND t.thread_source = 'user'
          AND t.updated_at_ms >= ?
          AND (r.first_unread_turn IS NOT NULL OR t.updated_at_ms >= ?)
      `).all(since, now - 60_000)
      const current = new Map<string, { published: string; unread: boolean }>()
      for (const row of rows) {
        if (typeof row.thread_id === 'string' && typeof row.published === 'string') {
          current.set(row.thread_id, {published:row.published, unread:row.unread === 1})
        }
      }
      snapshot = current
    } catch {
      // A busy, migrating or temporarily unavailable database is not a read.
      next = now + 2000
    } finally { db?.close() }
    return snapshot
  }
}
