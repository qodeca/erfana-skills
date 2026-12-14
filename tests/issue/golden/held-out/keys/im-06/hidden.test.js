const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('./src/db/repo')
const { handle } = require('./src/http/handler')
const { checkPermit } = require('./src/services/permits')

const warden = { id: 'w1', role: 'warden' }
const check = (query, user = warden) => handle({ method: 'GET', path: '/check', query, user })
const codeOf = fn => { try { fn(); return null } catch (e) { return e.code } }

test.beforeEach(() => repo.reset())

test('a valid permit allows parking, with normalised plates', () => {
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A', at: '2026-08-10T09:00:00Z' }), { status: 200, body: { allowed: true, permitId: 'PM1' } })
  assert.deepEqual(check({ plate: 'kr 123-45', zone: 'A', at: '2026-08-10T09:00:00Z' }).body, { allowed: true, permitId: 'PM1' })
})

test('wrong zone, outside the period, or nothing: not allowed', () => {
  assert.deepEqual(check({ plate: 'KR12345', zone: 'C', at: '2026-08-10T09:00:00Z' }).body, { allowed: false, permitId: null })
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A', at: '2026-07-31T23:59:59Z' }).body, { allowed: false, permitId: null })
  assert.deepEqual(check({ plate: 'ZZ0000', zone: 'A', at: '2026-08-10T09:00:00Z' }).body, { allowed: false, permitId: null })
})

test('start included, end excluded', () => {
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A', at: '2026-08-01T00:00:00Z' }).body, { allowed: true, permitId: 'PM1' })
  assert.deepEqual(check({ plate: 'GD4040', zone: 'C', at: '2026-07-31T23:00:00Z' }).body, { allowed: true, permitId: 'PM4' })
  assert.deepEqual(check({ plate: 'GD4040', zone: 'C', at: '2026-08-01T00:00:00Z' }).body, { allowed: true, permitId: 'PM5' })
  assert.deepEqual(check({ plate: 'GD4040', zone: 'C', at: '2026-08-31T00:00:00Z' }).body, { allowed: false, permitId: null })
})

test('zone ALL is valid everywhere; revoked permits do not count', () => {
  assert.deepEqual(check({ plate: 'wa 777 xy', zone: 'B', at: '2026-03-03T12:00:00Z' }).body, { allowed: true, permitId: 'PM2' })
  assert.deepEqual(check({ plate: 'KR12345', zone: 'B', at: '2026-08-15T12:00:00Z' }).body, { allowed: false, permitId: null })
})

test('several permits: the one valid longest', () => {
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A', at: '2026-08-25T08:00:00Z' }).body, { allowed: true, permitId: 'PM6' })
})

test('role, time, and plate validation', () => {
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A', at: '2026-08-10T09:00:00Z' }, { id: 'r1', role: 'resident' }), { status: 403, body: { error: 'forbidden' } })
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A', at: 'now' }), { status: 400, body: { error: 'invalid_time' } })
  assert.deepEqual(check({ plate: 'KR12345', zone: 'A' }), { status: 400, body: { error: 'invalid_time' } })
  assert.deepEqual(check({ plate: ' - ', zone: 'A', at: '2026-08-10T09:00:00Z' }), { status: 400, body: { error: 'invalid_plate' } })
})

test('checkPermit service', () => {
  assert.deepEqual(checkPermit('KR-12345', 'A', '2026-08-10T09:00:00Z'), { allowed: true, permitId: 'PM1' })
  assert.equal(codeOf(() => checkPermit('', 'A', '2026-08-10T09:00:00Z')), 'invalid_plate')
})
