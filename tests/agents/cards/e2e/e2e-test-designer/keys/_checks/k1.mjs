#!/usr/bin/env node
// K1: passes when the spec folder's testing/ directory holds a Markdown design.
// With --lines, prints the line count of the largest such file (0 when none).
import fs from 'node:fs'
import path from 'node:path'
const [dir, flag] = process.argv.slice(2)
const t = path.join(dir, 'testing')
const found = []
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.md')) found.push(p) } }
if (fs.existsSync(t)) walk(t)
if (flag === '--lines') { console.log(Math.max(0, ...found.map(f => fs.readFileSync(f, 'utf8').split('\n').length))); process.exit(0) }
process.exit(found.length ? 0 : 1)
