import http from 'node:http'
import { randomUUID } from 'node:crypto'

const REPORTS = {
  sales: [{ sku: 'A1', qty: 3 }, { sku: 'B2', qty: 5 }],
  stock: [{ sku: 'A1', qty: 40 }, { sku: 'B2', qty: 0 }, { sku: 'C3', qty: 12 }]
}
const FORMATS = ['csv', 'json']

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type })
  res.end(typeof body === 'string' ? body : JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return null }
}

function render(rows, format) {
  if (format === 'json') return JSON.stringify(rows)
  return ['sku,qty', ...rows.map(r => `${r.sku},${r.qty}`)].join('\n') + '\n'
}

// The worker picks a job up when a slot is free; a busy queue delays it.
function queueDelay() {
  return Math.random() < 0.2 ? 300 : 40
}

export function createServer() {
  const jobs = new Map()

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)

    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true })

    if (req.method === 'POST' && url.pathname === '/exports') {
      const body = await readJson(req)
      if (!body) return send(res, 400, { error: 'invalid JSON' })
      const { report, format } = body
      if (!REPORTS[report] || !FORMATS.includes(format)) return send(res, 400, { error: 'unknown report or format' })
      const job = { id: randomUUID(), report, format, status: 'pending' }
      jobs.set(job.id, job)
      setTimeout(() => {
        job.content = render(REPORTS[report], format)
        job.status = 'done'
      }, queueDelay())
      return send(res, 202, { id: job.id, status: job.status })
    }

    if (req.method === 'GET' && parts[0] === 'exports' && parts.length >= 2) {
      const job = jobs.get(parts[1])
      if (!job) return send(res, 404, { error: 'not found' })
      if (parts.length === 2) {
        const out = { id: job.id, report: job.report, format: job.format, status: job.status }
        if (job.status === 'done') out.file = `/exports/${job.id}/file`
        return send(res, 200, out)
      }
      if (parts[2] === 'file') {
        if (job.status !== 'done') return send(res, 409, { error: 'not ready' })
        return send(res, 200, job.content, job.format === 'csv' ? 'text/csv' : 'application/json')
      }
    }

    send(res, 404, { error: 'not found' })
  })
}
