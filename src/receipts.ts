import { lstatSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'

export type Receipts = ReadonlyMap<string, { published: string; unread: boolean }>

function openState(file: string) {
  const sqlite = process.getBuiltinModule?.('node:sqlite')
  if (sqlite && lstatSync(file, {throwIfNoEntry:false})?.isFile()) {
    return new sqlite.DatabaseSync(file, {readOnly:true})
  }
}

// Long-running turns can start outside the bounded log tail. Only look up
// the missing mode for the desk being shown, including restored unread desks.
export function persistentReader(home: string) {
  const file = join(home, 'state_5.sqlite')
  const cache = new Map<string, {turn:string; next:number; persistent:boolean}>()
  return (id: string, turn: string, now: number): boolean => {
    const old = cache.get(id)
    if (old?.turn === turn && now < old.next) return old.persistent
    let db: DatabaseSync | undefined
    let persistent = old?.turn === turn && old.persistent
    try {
      db = openState(file)
      if (db) {
        const row = db.prepare("SELECT reasoning_effort FROM threads WHERE id = ? AND archived = 0 AND thread_source = 'user'").get(id)
        persistent = row?.reasoning_effort === 'persistent'
      }
    } catch { /* No mode column or temporarily busy. Keep only same-turn evidence. */ }
    finally { db?.close() }
    if (cache.size >= 128 && !old) cache.delete(cache.keys().next().value!)
    cache.set(id, {turn, next:now + 15_000, persistent})
    return persistent
  }
}

// Both desktop hosts use this. Older Node installations and Codex profiles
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
      db = openState(file)
      if (!db) return snapshot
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
      // Reading an old reply need not bump threads.updated_at_ms. Recheck
      // only previously visible unread rows that fell out of the fast query.
      // An archived or missing thread must never count as a read.
      if(snapshot){
        const receipt=db.prepare(`
          SELECT r.last_published_turn AS published FROM thread_read_receipts AS r
          JOIN threads AS t ON t.id=r.thread_id
          WHERE r.thread_id=? AND r.first_unread_turn IS NULL
            AND t.archived=0 AND t.thread_source='user'`)
        for (const [id,old] of snapshot) if(old.unread && !current.has(id)){
          const row=receipt.get(id)
          if(row?.published===old.published) current.set(id,{published:old.published,unread:false})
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
