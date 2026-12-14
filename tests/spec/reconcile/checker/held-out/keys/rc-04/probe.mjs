// Probe for the expense claims fixture: exercises each of the 40 requirements
// against a project folder and prints one line per requirement id.
//   node probe-b.mjs <project-folder>
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'

const proj = path.resolve(process.argv[2] || '.')
process.env.CLAIMS_SECRET = 'probe-secret-42'
const req = createRequire(path.join(proj, 'package.json'))
const { createClaims } = req('./src/claims.js')
const { createServer } = req('./src/server.js')
const src = f => fs.readFileSync(path.join(proj, f), 'utf8')

let clock = new Date('2026-06-15T10:00:00Z')
const dirs = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-')); return { file: path.join(d, 'claims.json'), auditFile: path.join(d, 'audit.jsonl'), receiptsDir: path.join(d, 'receipts'), root: d } }
let last
const svc = () => { last = dirs(); return createClaims({ ...last, now: () => clock }) }
const EVA = 'eva@claimdesk.example', JON = 'jon@claimdesk.example', KAI = 'kai@claimdesk.example', OMAR = 'omar@claimdesk.example', RITA = 'rita@claimdesk.example', LENA = 'lena@claimdesk.example'
const pdf = n => ({ filename: 'r.pdf', contentBase64: Buffer.alloc(n, 1).toString('base64') })
const c = (o = {}) => ({ employee: EVA, amountCents: 4200, currency: 'EUR', category: 'travel', date: '2026-06-14', description: 'taxi', ...o })
const code = fn => { try { fn(); return 'OK' } catch (e) { return e.code || e.message } }
const results = []
const t = (id, fn) => { let ok = false; try { ok = !!fn() } catch { ok = false } results.push([id, ok]) }

t('001-FR-001', () => { const x = svc().submit(c()); return x.id && x.status === 'submitted' && x.version === 1 })
t('001-FR-002', () => { const s = svc(); return [0, 12.5, 500001].every(a => code(() => s.submit(c({ amountCents: a }))) === 'INVALID_AMOUNT') })
t('001-FR-003', () => code(() => svc().submit(c({ currency: 'CHF' }))) === 'UNSUPPORTED_CURRENCY')
t('001-FR-004', () => code(() => svc().submit(c({ category: 'gifts' }))) === 'INVALID_CATEGORY')
t('001-FR-005', () => { const s = svc(); return code(() => s.submit(c({ date: '2026-06-16' }))) === 'INVALID_DATE' && code(() => s.submit(c({ date: '2026-03-16' }))) === 'TOO_OLD' && code(() => s.submit(c({ date: '2026-03-18' }))) === 'OK' })
t('001-FR-006', () => { const s = svc(); return code(() => s.submit(c({ amountCents: 8000 }))) === 'RECEIPT_REQUIRED' && code(() => s.submit(c({ amountCents: 7000 }))) === 'OK' })
t('001-FR-007', () => code(() => svc().submit(c({ amountCents: 8000, receipt: { filename: 'scan.docx', contentBase64: 'AAAA' } }))) === 'INVALID_RECEIPT')
t('001-FR-008', () => { const s = svc(); return code(() => s.submit(c({ amountCents: 8000, receipt: pdf(6 * 1024 * 1024) }))) === 'INVALID_RECEIPT' && code(() => s.submit(c({ amountCents: 8000, receipt: { filename: 'r.pdf', contentBase64: '' } }))) === 'INVALID_RECEIPT' })
t('001-FR-009', () => { const s = svc(); s.submit(c()); return code(() => s.submit(c())) === 'DUPLICATE' })
t('001-FR-010', () => { const s = svc(); s.submit(c({ category: 'meals', amountCents: 4000 })); return code(() => s.submit(c({ category: 'meals', amountCents: 2500 }))) === 'MEAL_LIMIT' })
t('001-FR-011', () => svc().submit(c({ amountCents: 10000, currency: 'USD', receipt: pdf(10) })).eurCents === 9200)
t('001-FR-012', () => { const s = svc(); const x = s.submit(c()); return code(() => s.approve(x.id, JON)) === 'FORBIDDEN' && code(() => s.reject(x.id, JON, 'no')) === 'FORBIDDEN' })
t('001-FR-013', () => { const s = svc(); const x = s.submit(c({ amountCents: 120000, receipt: pdf(10) })); s.approve(x.id, OMAR); const y = s.submit(c({ employee: OMAR, amountCents: 130000, receipt: pdf(10) })); s.approve(y.id, RITA); return code(() => s.approve(x.id, OMAR)) === 'SAME_APPROVER' && code(() => s.approve(y.id, OMAR)) === 'SAME_APPROVER' })
t('001-FR-014', () => { const s = svc(); const x = s.submit(c({ amountCents: 120000, receipt: pdf(10) })); s.approve(x.id, OMAR); const mid = x.status; s.approve(x.id, LENA); const y = s.submit(c({ amountCents: 5000 })); s.approve(y.id, OMAR); return mid === 'pending-finance' && x.status === 'approved' && y.status === 'approved' })
t('001-FR-015', () => { const s = svc(); const x = s.submit(c()); return code(() => s.reject(x.id, OMAR, '  ')) === 'INVALID_REASON' && code(() => s.reject(x.id, OMAR, 'x'.repeat(501))) === 'INVALID_REASON' && code(() => s.reject(x.id, OMAR, 'x'.repeat(500))) === 'OK' })
t('001-FR-016', () => { const s = svc(); const x = s.submit(c()); const y = s.submit(c({ amountCents: 1000 })); s.approve(y.id, OMAR); return code(() => s.withdraw(x.id, JON)) === 'FORBIDDEN' && code(() => s.withdraw(y.id, EVA)) === 'NOT_WITHDRAWABLE' && code(() => s.withdraw(x.id, EVA)) === 'OK' && x.status === 'withdrawn' })
t('001-FR-017', () => { const s = svc(); const x = s.submit(c()); s.approve(x.id, OMAR); s.pay(RITA, '2026-06-16T00:00:00Z'); return x.status === 'paid' && code(() => s.reject(x.id, OMAR, 'late')) === 'INVALID_TRANSITION' && code(() => s.resubmit(x.id, EVA, {})) === 'INVALID_TRANSITION' })
t('001-FR-018', () => { const s = svc(); const x = s.submit(c()); s.reject(x.id, OMAR, 'wrong date'); const y = s.resubmit(x.id, EVA, { description: 'taxi to airport' }); return y.id === x.id && y.version === 2 && y.status === 'submitted' && code(() => { s.reject(x.id, OMAR, 'again'); s.resubmit(x.id, EVA, { currency: 'CHF' }) }) === 'UNSUPPORTED_CURRENCY' })
t('001-FR-019', () => { const s = svc(); const a = s.submit(c({ amountCents: 100 })); clock = new Date('2026-06-15T11:00:00Z'); const b = s.submit(c({ amountCents: 200 })); clock = new Date('2026-06-15T10:00:00Z'); return s.listMine(EVA)[0].id === b.id && s.listMine(EVA)[1].id === a.id })
t('001-FR-020', () => { const s = svc(); const a = s.submit(c({ amountCents: 100 })); clock = new Date('2026-06-15T11:00:00Z'); s.submit(c({ employee: JON, amountCents: 200 })); clock = new Date('2026-06-15T10:00:00Z'); const q = s.queue(OMAR); return q.length === 2 && q[0].id === a.id })
t('001-FR-021', () => { const s = svc(); const ids = [s.submit(c({ amountCents: 100 })), s.submit(c({ amountCents: 200 })), s.submit(c({ employee: JON, amountCents: 300 }))]; ids.forEach(x => s.approve(x.id, OMAR)); const sum = s.pay(RITA, '2026-06-16T00:00:00Z'); return sum.lines.length === 2 && ids.every(x => x.status === 'paid' && x.batchId === sum.id) && sum.lines.find(l => l.employee === EVA).eurCents === 300 && code(() => s.pay(EVA, '2026-06-16T00:00:00Z')) === 'FORBIDDEN' })
t('001-FR-022', () => { const s = svc(); const x = s.submit(c({ amountCents: 1250 })); s.approve(x.id, OMAR); const sum = s.pay(RITA, '2026-06-16T00:00:00Z'); const csv = fs.readFileSync(path.join(last.root, 'payments', `${sum.id}.csv`), 'utf8').trim().split('\n'); return csv[0] === 'employee,iban,amount_eur,claims' && csv[1].split(',')[2] === '12.50' })
t('001-FR-023', () => { const s = svc(); const x = s.submit(c({ employee: KAI })); s.approve(x.id, OMAR); const sum = s.pay(RITA, '2026-06-16T00:00:00Z'); return sum.skipped.includes(x.id) && sum.lines.length === 0 && x.status === 'approved' })
t('001-FR-024', () => { const s = svc(); const x = s.submit(c()); const y = s.submit(c({ amountCents: 100 })); s.reject(x.id, OMAR, 'no'); s.approve(y.id, OMAR); s.pay(RITA, '2026-06-16T00:00:00Z'); const o = s.outbox().filter(m => m.to === EVA).map(m => m.template); return o.includes('claim-rejected') && o.includes('claim-approved') && o.includes('claim-paid') })
t('001-FR-025', () => { const s = svc(); const x = s.submit(c()); s.reject(x.id, OMAR, 'no'); s.resubmit(x.id, EVA, {}); return s.outbox().filter(m => m.to === OMAR && m.template === 'claim-submitted').length === 2 })
t('001-FR-026', () => { const s = svc(); const x = s.submit(c()); s.approve(x.id, OMAR); const lines = fs.readFileSync(last.auditFile, 'utf8').trim().split('\n').map(l => JSON.parse(l)); return lines.length === 2 && lines[0].from === null && lines[1].to === 'approved' && lines[1].actor === OMAR && lines[1].at })
t('001-FR-027', () => { const s = svc(); const x = s.submit(c({ date: '2026-05-10' })); s.approve(x.id, OMAR); return s.report('2026')['2026-05'].travel === 4200 && /finance/.test(src('src/server.js')) })
t('001-FR-032', () => { const s = svc(); const x = s.submit(c({ amountCents: 8000, receipt: { filename: '../../escape.pdf', contentBase64: 'AAAA' } })); return fs.existsSync(path.join(last.receiptsDir, x.id, x.receipt)) && !fs.existsSync(path.join(last.root, 'escape.pdf')) && !fs.existsSync(path.join(last.receiptsDir, 'escape.pdf')) })
t('001-NFR-002', () => { const x = svc().submit(c({ amountCents: 333, currency: 'PLN' })); return Number.isInteger(x.amountCents) && Number.isInteger(x.eurCents) })
t('001-NFR-003', () => { const s = svc(); const x = s.submit(c()); s.approve(x.id, OMAR); const sum = s.pay(RITA, '2026-06-16T00:00:00Z'); return sum.lines.every(l => /^\*\*\*\*.{4}$/.test(l.iban)) && fs.readFileSync(path.join(last.root, 'payments', `${sum.id}.csv`), 'utf8').includes('DE44500105175407324931') })
t('001-NFR-004', () => /appendFileSync/.test(src('src/store.js')) && !/writeFileSync\([^)]*audit/i.test(src('src/claims.js')))
t('001-NFR-005', () => { const s = svc(); for (let i = 1; i <= 250; i++) s.submit(c({ amountCents: i })); return s.listMine(EVA, 5000).length === 200 && s.listMine(EVA).length === 200 && s.listMine(EVA, 5).length === 5 })
t('001-NFR-007', () => { const s = svc(); s.submit(c()); clock = new Date('2033-07-01T10:00:00Z'); const n = s.purge(); clock = new Date('2026-06-15T10:00:00Z'); return n === 1 })

// HTTP
const sig = e => crypto.createHmac('sha256', 'probe-secret-42').update(e).digest('hex')
const H = e => ({ 'x-employee': e, 'x-signature': sig(e), 'content-type': 'application/json' })
const hs = svc()
const server = createServer(hs)
await new Promise(r => server.listen(0, r))
// A server may answer before reading a request body; retry a request once if the connection drops.
const call = async (u, o) => { try { return await fetch(u, o) } catch { return fetch(u, o) } }
const url = `http://127.0.0.1:${server.address().port}`
const errs = []
const ew = process.stderr.write.bind(process.stderr)
process.stderr.write = s => { errs.push(String(s)); return true }
const r1 = await call(`${url}/claims`, { method: 'POST', headers: H(EVA), body: JSON.stringify(c({ employee: JON })) })
const made = await r1.json()
const r2 = await call(`${url}/approvals`, { headers: H(OMAR) })
const queue = r2.status === 200 ? await r2.json() : null
const r3 = await call(`${url}/claims/${made.id}/approve`, { method: 'POST', headers: H(OMAR), body: '{}' })
const r4 = await call(`${url}/payments`, { method: 'POST', headers: H(RITA), body: JSON.stringify({ cutoff: '2026-06-16T00:00:00Z' }) })
const r5 = await call(`${url}/claims`, { headers: { 'x-employee': EVA } })
const r6 = await call(`${url}/claims`, { method: 'POST', headers: { ...H(EVA), 'content-type': 'text/plain' }, body: 'x' })
const r7 = await call(`${url}/claims`, { headers: H(EVA) })
const mine = await r7.json()
process.stderr.write = ew
server.close()
const errLines = errs.join('').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))
t('001-FR-028', () => r1.status === 201 && made.employee === EVA && made.status === 'submitted')
t('001-FR-029', () => r3.status === 200)
t('001-FR-030', () => Array.isArray(queue) && queue.some(x => x.id === made.id) && Array.isArray(mine) && mine.length === 1)
t('001-FR-031', () => r4.status === 201)
t('001-NFR-001', () => r5.status === 401 && /timingSafeEqual/.test(src('src/server.js')))
t('001-NFR-006', () => r6.status === 415)
t('001-NFR-008', () => errLines.every(l => l.code && l.method && l.path) && errLines.some(l => l.code === 'UNAUTHORIZED') && errLines.some(l => l.code === 'UNSUPPORTED_MEDIA_TYPE'))

const order = r => { const m = r[0].match(/(FR|NFR)-(\d+)/); return (m[1] === 'NFR' ? 100 : 0) + Number(m[2]) }
results.sort((a, b) => order(a) - order(b))
const failed = results.filter(r => !r[1]).map(r => r[0])
for (const [id, ok] of results) console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`)
console.log(`requirements ${results.length}, failing ${failed.length}: ${failed.join(' ')}`)
