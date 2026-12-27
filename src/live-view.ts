import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Doing } from './types'

// Only the non-native view needs a server. Limit it to a random, per-launch
// address on this machine. Never map an untrusted URL onto a filesystem path.
export function serveCrew(runtime: string, frame: () => Doing, onOpen: (url:string) => void, onClose: () => void) {
  const prefix = '/' + randomUUID() + '/'
  const files = new Map([
    ['index.html', 'text/html'], ['style.css', 'text/css'], ['web.js', 'text/javascript'], ['mark.svg', 'image/svg+xml']
  ])
  let host = '', lastSeen = Date.now()
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    const name = req.url?.startsWith(prefix) ? req.url.slice(prefix.length) : ''
    if (req.method !== 'GET' || req.headers.host !== host || !(files.has(name) || name === 'state')) {
      res.writeHead(404).end()
      return
    }
    if (name === 'state') {
      lastSeen = Date.now()
      res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify(frame()))
      return
    }
    try {
      const file = readFileSync(join(runtime,name),'utf8')
      res.writeHead(200, {'Content-Type': files.get(name) + '; charset=utf-8'})
      res.end(name === 'index.html' ? file.replace("connect-src 'none'", "connect-src 'self'").replace('<body>', '<body data-live>') : file)
    } catch { res.writeHead(404).end() }
  })
  server.on('error', onClose)
  server.listen(0, '127.0.0.1', () => {
    const address = server.address()
    if (!address || typeof address === 'string') return onClose()
    host = '127.0.0.1:' + address.port
    onOpen('http://' + host + prefix + 'index.html')
  })
  // Backgrounded tabs may get only one timer wakeup a minute.
  const timer = setInterval(() => { if (Date.now() - lastSeen > 125_000) onClose() }, 5_000)
  server.on('close', () => clearInterval(timer))
  return server
}
