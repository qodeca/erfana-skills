import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { query } from './db.js'

const day = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
const rows = await query(process.env.REPORT_DB_URL, 'SELECT * FROM daily_totals WHERE day = ?', [day])
const csv = ['day,account,amount_cents', ...rows.map(r => `${r.day},${r.account},${r.amount_cents}`)].join('\n')
fs.mkdirSync('out', { recursive: true })
fs.writeFileSync(`out/${day}.csv`, csv)
// Delivered by local sendmail to the finance mailbox.
execFileSync('sendmail', ['finance@example.invalid'], { input: `Subject: Nightly report ${day}\n\n${csv}\n` })
