import http from 'node:http'
import { loadRegion } from './regions.mjs'

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return null }
}

// Standard competition ranking: equal scores share a rank, the next rank skips (1, 1, 3).
function ranked(players) {
  const sorted = [...players].sort((a, b) => b.score - a.score)
  return sorted.map(p => ({ rank: sorted.findIndex(q => q.score === p.score) + 1, name: p.name, score: p.score }))
}

export function createServer() {
  const players = []
  const ready = Promise.all(['eu', 'us'].map(r => loadRegion(r).then(list => players.push(...list))))

  return http.createServer(async (req, res) => {
    await ready
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true })

    if (req.method === 'GET' && url.pathname === '/leaderboard') {
      const limit = Number(url.searchParams.get('limit') || 10)
      return send(res, 200, ranked(players).slice(0, limit))
    }

    if (req.method === 'POST' && url.pathname === '/scores') {
      const body = await readJson(req)
      const name = typeof body?.name === 'string' ? body.name.trim() : ''
      const points = body?.points
      if (!name || !Number.isInteger(points) || points < 1 || points > 1000) return send(res, 400, { error: 'name and points 1-1000 required' })
      let player = players.find(p => p.name === name)
      if (!player) { player = { name, score: 0 }; players.push(player) }
      player.score += points
      return send(res, 200, { name: player.name, score: player.score })
    }

    if (req.method === 'GET' && parts[0] === 'players' && parts[1]) {
      const entry = ranked(players).find(p => p.name === parts[1])
      if (!entry) return send(res, 404, { error: 'unknown player' })
      return send(res, 200, entry)
    }

    send(res, 404, { error: 'not found' })
  })
}
