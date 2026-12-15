import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { deliver } from './delivery.mjs'

const USERS = ['alice', 'bob', 'chen']

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return null }
}

export function createServer() {
  const boxes = new Map(USERS.map(u => [u, []]))

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true })

    if (req.method === 'POST' && url.pathname === '/messages') {
      const body = await readJson(req)
      const text = typeof body?.text === 'string' ? body.text : ''
      if (!USERS.includes(body?.from) || text.trim() === '' || text.length > 500) return send(res, 400, { error: 'from must be a user and text 1-500 characters' })
      if (!USERS.includes(body.to)) return send(res, 404, { error: 'unknown recipient' })
      const message = { id: randomUUID(), from: body.from, to: body.to, text, read: false }
      deliver(message, m => boxes.get(m.to).push(m))
      return send(res, 202, { id: message.id })
    }

    if (parts[0] === 'inbox' && parts[1]) {
      const box = boxes.get(parts[1])
      if (!box) return send(res, 404, { error: 'unknown user' })
      if (req.method === 'GET' && parts.length === 2) {
        const messages = box.map(m => ({ id: m.id, from: m.from, text: m.text, read: m.read }))
        return send(res, 200, { unread: box.filter(m => !m.read).length, messages })
      }
      if (req.method === 'POST' && parts[2] === 'messages' && parts[3] && parts[4] === 'read') {
        const m = box.find(x => x.id === parts[3])
        if (!m) return send(res, 404, { error: 'unknown message' })
        m.read = true
        return send(res, 200, { id: m.id, read: true })
      }
    }

    send(res, 404, { error: 'not found' })
  })
}
