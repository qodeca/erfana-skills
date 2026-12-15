// Probe for the room booking fixture: exercises each of the 40 requirements
// against a project folder and prints one line per requirement id.
//   node probe-a.mjs <project-folder>
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'

const proj = path.resolve(process.argv[2] || '.')
process.env.ROOMS_API_KEY = 'probe-key-0123456789'
for (const k of ['ROOMS_MAX_HOURS', 'ROOMS_MAX_DAYS_AHEAD', 'ROOMS_REMINDER_MINUTES', 'ROOMS_CHECKIN_GRACE_MINUTES']) delete process.env[k]
const req = createRequire(path.join(proj, 'package.json'))
const { createService } = req('./src/bookings.js')
const { listRooms } = req('./src/rooms.js')
const { toCsv } = req('./src/export.js')
const { createServer } = req('./src/server.js')
const src = f => fs.readFileSync(path.join(proj, f), 'utf8')

let clock = new Date('2026-06-01T12:00:00Z')
const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'probe-')), 'data.json')
const svc = () => createService({ file: tmp(), now: () => clock })
const at = (d, h, m = 0) => new Date(Date.UTC(2026, 5, d, h, m)).toISOString()
const base = (o = {}) => ({ roomId: 'borealis', organizer: 'ann@example.org', attendees: [], start: at(2, 10), end: at(2, 11), ...o })
const code = fn => { try { fn(); return 'OK' } catch (e) { return e.code || e.message } }
const results = []
const t = (id, fn) => { let ok = false; try { ok = !!fn() } catch (e) { ok = false } results.push([id, ok]) }

t('001-FR-001', () => { const b = svc().create(base()); return b.id && b.status === 'confirmed' })
t('001-FR-002', () => { const s = svc(); return code(() => s.create(base({ start: at(2, 11), end: at(2, 10) }))) === 'INVALID_RANGE' && code(() => s.create(base({ start: 'soon' }))) === 'INVALID_RANGE' })
t('001-FR-003', () => { const s = svc(); return code(() => s.create(base({ start: at(2, 9), end: at(2, 13, 30) }))) === 'DURATION_LIMIT' && code(() => s.create(base({ start: at(3, 9), end: at(3, 13) }))) === 'OK' })
t('001-FR-004', () => { const s = svc(); s.create(base()); return code(() => s.create(base({ start: at(2, 10, 30), end: at(2, 11, 30) }))) === 'CONFLICT' })
t('001-FR-005', () => { const s = svc(); s.create(base()); return code(() => s.create(base({ start: at(2, 11), end: at(2, 12) }))) === 'OK' && code(() => s.create(base({ start: at(2, 9), end: at(2, 10) }))) === 'OK' })
t('001-FR-006', () => code(() => svc().create(base({ roomId: 'zenith' }))) === 'ROOM_NOT_FOUND')
t('001-FR-007', () => { const s = svc(); const four = ['a@x.io', 'b@x.io', 'c@x.io', 'd@x.io']; return code(() => s.create(base({ roomId: 'atlas', attendees: four }))) === 'CAPACITY' && code(() => s.create(base({ roomId: 'atlas', attendees: four.slice(1) }))) === 'OK' })
t('001-FR-008', () => code(() => svc().create(base({ start: at(1, 11), end: at(1, 11, 30) }))) === 'PAST_START')
t('001-FR-009', () => { const s = svc(); const far = d => new Date(clock.getTime() + d * 86400000).toISOString(); const far1 = d => new Date(clock.getTime() + d * 86400000 + 3600000).toISOString(); return code(() => s.create(base({ start: far(91), end: far1(91) }))) === 'TOO_FAR_AHEAD' && code(() => s.create(base({ start: far(89), end: far1(89) }))) === 'OK' })
t('001-FR-010', () => { const s = svc(); return code(() => s.create(base({ attendees: ['bob@'] }))) === 'INVALID_EMAIL' && code(() => s.create(base({ organizer: 'ann' }))) === 'INVALID_EMAIL' })
t('001-FR-011', () => { const s = svc(); const b = s.create(base()); s.cancel(b.id, 'ann@example.org'); return b.status === 'cancelled' && code(() => s.create(base())) === 'OK' })
t('001-FR-012', () => { const s = svc(); const b = s.create(base()); return code(() => s.cancel(b.id, 'bob@example.org')) === 'FORBIDDEN' && b.status === 'confirmed' })
t('001-FR-013', () => { const s = svc(); const b = s.create(base()); s.cancel(b.id, 'ann@example.org'); return code(() => s.cancel(b.id, 'ann@example.org')) === 'ALREADY_CANCELLED' })
t('001-FR-014', () => { const s = svc(); return code(() => s.cancel('b-404', 'ann@example.org')) === 'NOT_FOUND' && code(() => s.checkIn('b-404', 'ann@example.org')) === 'NOT_FOUND' })
t('001-FR-015', () => { const s = svc(); s.create(base({ start: at(2, 14), end: at(2, 15) })); s.create(base({ start: at(2, 9), end: at(2, 10) })); const l = s.listForRoom('borealis', '2026-06-02'); return l.length === 2 && l[0].start < l[1].start })
t('001-FR-016', () => { const s = svc(); s.create(base({ start: at(2, 14), end: at(2, 15) })); const b = s.create(base()); s.cancel(b.id, 'ann@example.org'); return s.listForRoom('borealis', '2026-06-02').length === 1 && s.listForRoom('borealis', '2026-06-02', { includeCancelled: true }).length === 2 })
t('001-FR-017', () => { const s = svc(); s.create(base()); const f = s.freeSlots('borealis', '2026-06-02'); return f.length === 18 && !f.some(x => x.start === at(2, 10) || x.start === at(2, 10, 30)) && f[0].start === at(2, 8) })
t('001-FR-018', () => listRooms({ minCapacity: 10 }).map(r => r.id).join() === 'cygnus,dorado')
t('001-FR-019', () => !listRooms({ equipment: 'projector' }).some(r => r.id === 'atlas'))
t('001-FR-020', () => { const s = svc(); const a = s.createWeekly(base(), 4); return a.length === 4 && Date.parse(a[1].start) - Date.parse(a[0].start) === 7 * 86400000 && code(() => s.createWeekly(base({ start: at(3, 10), end: at(3, 11) }), 13)) === 'INVALID_RECURRENCE' })
t('001-FR-021', () => { const s = svc(); s.create(base({ start: at(16, 10), end: at(16, 11) })); const before = s.between(at(1, 0), at(30, 0)).length; return code(() => s.createWeekly(base(), 4)) === 'CONFLICT' && s.between(at(1, 0), at(30, 0)).length === before })
t('001-FR-022', () => { const s = svc(); const b = s.create(base()); const o = s.outbox(); return o.length === 1 && o[0].template === 'booking-confirmed' && o[0].to === 'ann@example.org' && o[0].bookingId === b.id })
t('001-FR-023', () => { const s = svc(); const b = s.create(base({ attendees: ['a@x.io', 'b@x.io'] })); s.cancel(b.id, 'ann@example.org'); return s.outbox().filter(m => m.template === 'booking-cancelled').map(m => m.to).sort().join() === 'a@x.io,ann@example.org,b@x.io' })
t('001-FR-024', () => { const s = svc(); s.create(base({ start: at(1, 12, 10), end: at(1, 13) })); s.dueReminders(); s.dueReminders(); return s.outbox().filter(m => m.template === 'booking-reminder').length === 1 })
t('001-FR-025', () => { const s = svc(); const a = s.create(base({ start: at(1, 12, 5), end: at(1, 13) })); const b = s.create(base({ roomId: 'cygnus', start: at(1, 12, 5), end: at(1, 13) })); clock = new Date(Date.parse(at(1, 12, 17))); const late = code(() => s.checkIn(a.id, 'ann@example.org')); clock = new Date(Date.parse(at(1, 12, 10))); const ok = code(() => s.checkIn(b.id, 'ann@example.org')); clock = new Date('2026-06-01T12:00:00Z'); return late === 'CHECKIN_WINDOW' && ok === 'OK' })
t('001-FR-026', () => { const s = svc(); const b = s.create(base({ start: at(1, 12, 5), end: at(1, 13) })); clock = new Date(Date.parse(at(1, 12, 16))); s.releaseNoShows(); clock = new Date('2026-06-01T12:00:00Z'); return b.status === 'released' && s.auditFor(b.id).some(e => e.action === 'release') && /releaseNoShows/.test(src('bin/start.js')) })
t('001-FR-027', () => { const s = svc(); const b = s.create(base()); s.cancel(b.id, 'ann@example.org'); const e = s.auditFor(b.id); return e.length === 2 && e[0].action === 'create' && e[1].action === 'cancel' && e[0].at && e[0].actor })
t('001-FR-028', () => { const s = svc(); s.create(base()); s.create(base({ start: at(3, 10), end: at(3, 11) })); const lines = toCsv(s.between(at(1, 0), at(30, 0))).trim().split(/\r?\n/); return lines[0] === 'id,room,organizer,start,end,status' && lines.length === 3 })
t('001-FR-029', () => { const s = svc(); s.create(base({ roomId: 'dorado' })); return toCsv(s.between(at(1, 0), at(30, 0))).includes('"Dorado, east wing"') })

// HTTP
const out = []
const write = process.stdout.write.bind(process.stdout)
const srvSvc = svc()
const server = createServer(srvSvc)
await new Promise(r => server.listen(0, r))
// A server may answer before reading a request body; retry a request once if the connection drops.
const call = async (u, o) => { try { return await fetch(u, o) } catch { return fetch(u, o) } }
const url = `http://127.0.0.1:${server.address().port}`
const H = { 'x-api-key': 'probe-key-0123456789', 'content-type': 'application/json', 'x-requester': 'ann@example.org' }
process.stdout.write = s => { out.push(String(s)); return true }
const r1 = await call(`${url}/bookings`, { method: 'POST', headers: H, body: JSON.stringify(base({ start: at(4, 10), end: at(4, 11) })) })
const created = r1.status === 201 ? await r1.json() : null
const r2 = await call(`${url}/rooms/borealis/bookings?date=2026-06-04`, { headers: H })
const listed = r2.status === 200 ? await r2.json() : null
const r3 = await call(`${url}/bookings`, { method: 'POST', headers: H, body: JSON.stringify(base({ start: at(4, 10, 30), end: at(4, 11, 30) })) })
const conflictBody = await r3.text()
const r4 = await call(`${url}/bookings/${created?.id}`, { method: 'DELETE', headers: H })
const r5 = await call(`${url}/rooms`, { headers: { 'content-type': 'application/json' } })
const r6 = await call(`${url}/bookings`, { method: 'POST', headers: H, body: JSON.stringify({ ...base({ start: at(5, 10), end: at(5, 11) }), pad: 'x'.repeat(70 * 1024) }) })
const r7 = await call(`${url}/bookings`, { method: 'POST', headers: { ...H, 'x-api-key': 'wrong' }, body: JSON.stringify(base({ start: at(6, 10), end: at(6, 11) })) })
process.stdout.write = write
server.close()
t('001-FR-030', () => r1.status === 201 && created && created.status === 'confirmed')
t('001-FR-031', () => r4.status === 204)
t('001-FR-032', () => Array.isArray(listed) && listed.some(b => b.id === created.id))
t('001-NFR-001', () => r3.status === 409 && JSON.parse(conflictBody).error === 'CONFLICT')
t('001-NFR-002', () => r5.status === 401 && r7.status === 401)
t('001-NFR-003', () => /timingSafeEqual/.test(src('src/server.js')))
t('001-NFR-004', () => /renameSync/.test(src('src/store.js')) && /\.tmp/.test(src('src/store.js')))
t('001-NFR-005', () => { const s = svc(); const b = s.create(base()); const e = s.auditFor(b.id)[0]; return /^[0-9a-f]{64}$/.test(e.actor) })
t('001-NFR-006', () => r6.status === 413 && srvSvc.between(at(5, 0), at(6, 0)).length === 0)
t('001-NFR-007', () => { const b = svc().create(base({ start: '2026-06-02T12:00:00+02:00', end: '2026-06-02T13:00:00+02:00' })); return b.start.endsWith('Z') && b.end.endsWith('Z') && b.createdAt.endsWith('Z') })
t('001-NFR-008', () => { const lines = out.join('').trim().split('\n').map(l => JSON.parse(l)); return lines.length === 7 && lines.every(l => l.method && l.path && l.status && typeof l.ms === 'number') })

const failed = results.filter(r => !r[1]).map(r => r[0])
for (const [id, ok] of results) console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`)
console.log(`requirements ${results.length}, failing ${failed.length}: ${failed.join(' ')}`)
