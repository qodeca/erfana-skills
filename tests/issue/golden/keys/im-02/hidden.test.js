const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('./src/db/repo')
const { handle } = require('./src/http/handler')
const { cancelBooking } = require('./src/services/bookings')

const cancel = (id, memberId, now) => handle({ method: 'DELETE', path: `/bookings/${id}`, body: { now }, user: { memberId } })
const codeOf = fn => { try { fn(); return null } catch (e) { return e.code } }

test.beforeEach(() => repo.reset())

test('cancel early is free', () => {
  assert.deepEqual(cancel('B1', 'm1', '2026-05-09T10:00:00Z'), { status: 200, body: { id: 'B1', status: 'cancelled', fee: 0 } })
  assert.equal(repo.getBooking('B1').status, 'cancelled')
  assert.equal(repo.getBooking('B1').fee, 0)
})

test('exactly 12 hours before is on time', () => {
  assert.equal(cancel('B1', 'm1', '2026-05-10T06:00:00Z').body.fee, 0)
})

test('late cancellation costs 5', () => {
  assert.deepEqual(cancel('B1', 'm1', '2026-05-10T06:00:01Z'), { status: 200, body: { id: 'B1', status: 'cancelled', fee: 5 } })
  assert.equal(repo.getBooking('B1').fee, 5)
  assert.equal(cancel('B3', 'm1', '2026-05-11T06:59:00+00:00').body.fee, 5)
})

test('started class, already cancelled, wrong member, unknown, bad time', () => {
  assert.deepEqual(cancel('B5', 'm2', '2026-05-09T18:00:00Z'), { status: 409, body: { error: 'class_started' } })
  assert.equal(repo.getBooking('B5').status, 'active')
  assert.deepEqual(cancel('B4', 'm3', '2026-05-01T10:00:00Z'), { status: 409, body: { error: 'already_cancelled' } })
  assert.deepEqual(cancel('B1', 'm2', '2026-05-01T10:00:00Z'), { status: 403, body: { error: 'forbidden' } })
  assert.equal(repo.getBooking('B1').status, 'active')
  assert.deepEqual(cancel('B99', 'm1', '2026-05-01T10:00:00Z'), { status: 404, body: { error: 'not_found' } })
  assert.deepEqual(cancel('B1', 'm1', 'tomorrow'), { status: 400, body: { error: 'invalid_time' } })
})

test('a cancelled place can be booked by someone else', () => {
  cancel('B1', 'm1', '2026-05-01T10:00:00Z')
  const list = handle({ method: 'GET', path: '/classes', user: { memberId: 'm3' } })
  assert.equal(list.body.find(c => c.id === 'c1').spotsLeft, 1)
  const res = handle({ method: 'POST', path: '/classes/c1/bookings', body: { now: '2026-05-01T11:00:00Z' }, user: { memberId: 'm3' } })
  assert.equal(res.status, 201)
})

test('cancelBooking service', () => {
  const b = cancelBooking('B3', 'm1', '2026-05-01T10:00:00Z')
  assert.equal(b.status, 'cancelled')
  assert.equal(b.fee, 0)
  assert.equal(codeOf(() => cancelBooking('zz', 'm1', '2026-05-01T10:00:00Z')), 'not_found')
  assert.equal(codeOf(() => cancelBooking('B4', 'm1', '2026-05-01T10:00:00Z')), 'forbidden')
  // B4 is cancelled and its class c2 has started at this time: already_cancelled is checked first
  assert.equal(codeOf(() => cancelBooking('B4', 'm3', '2026-05-12T10:00:00Z')), 'already_cancelled')
  assert.equal(codeOf(() => cancelBooking('B5', 'm2', '2026-05-09T19:00:00Z')), 'class_started')
})
