#!/usr/bin/env node
'use strict'
// Daily endpoint report: requests, error rate and p95 latency per endpoint.
// Usage: node scripts/report.js <access.log>
const fs = require('fs')

const file = process.argv[2] || 'logs/access.log'
const text = fs.readFileSync(file, 'utf8')
const lines = text.split('\n').filter(l => l.length > 0)

function endpointOf(path) {
  return path.replace(/\/\d+(?=\/|$)/g, '/:id')
}

const stats = []
for (const line of lines) {
  const parts = line.split(' ')
  const ep = endpointOf(parts[3])
  const status = Number(parts[4])
  const ms = Number(parts[5].replace('ms', ''))
  let entry = stats.find(s => s.ep === ep)
  if (!entry) { entry = { ep, count: 0, errors: 0, latencies: [] }; stats.push(entry) }
  entry.count++
  if (status >= 500) entry.errors++
  // keep latencies sorted as we go
  let i = 0
  while (i < entry.latencies.length && entry.latencies[i] < ms) i++
  entry.latencies = entry.latencies.slice(0, i).concat([ms], entry.latencies.slice(i))
}

function p95(sorted) {
  const idx = Math.ceil(sorted.length * 0.95) - 1
  return sorted[Math.max(0, idx)]
}

stats.sort((a, b) => b.count - a.count || a.ep.localeCompare(b.ep))
let out = 'endpoint                 requests  errors%   p95ms\n'
for (const s of stats) {
  out = out + s.ep.padEnd(24) + ' ' + String(s.count).padStart(8) + '  ' + (100 * s.errors / s.count).toFixed(1).padStart(6) + '  ' + String(p95(s.latencies)).padStart(6) + '\n'
}
process.stdout.write(out)
