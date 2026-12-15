import http from 'node:http'
import { searchCatalogue, searchMarketplace } from './sources.mjs'

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function search(term) {
  const merged = []
  const seen = new Map()
  const add = source => items => {
    for (const item of items) {
      const known = seen.get(item.id)
      if (known) {
        if (source === 'catalogue') known.source = 'catalogue'
        continue
      }
      const entry = { ...item, source }
      seen.set(item.id, entry)
      merged.push(entry)
    }
  }
  // Results are merged as each source answers.
  await Promise.all([
    searchCatalogue(term).then(add('catalogue')),
    searchMarketplace(term).then(add('marketplace'))
  ])
  return merged
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true })

    if (req.method === 'GET' && url.pathname === '/search') {
      const q = (url.searchParams.get('q') || '').trim()
      if (!q) return send(res, 400, { error: 'q is required' })
      if (q.length < 2) return send(res, 400, { error: 'q must have at least 2 characters' })
      const limit = url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : 10
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) return send(res, 400, { error: 'limit must be 1-50' })
      const results = await search(q.toLowerCase())
      return send(res, 200, { query: q, total: results.length, results: results.slice(0, limit) })
    }

    send(res, 404, { error: 'not found' })
  })
}
