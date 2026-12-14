const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('./src/db/repo')
const { handle } = require('./src/http/handler')
const { listOverdue } = require('./src/services/tickets')

const agent = { id: 'a1', role: 'agent' }
const overdue = (now, user = agent) => handle({ method: 'GET', path: '/tickets/overdue', query: now === undefined ? {} : { now }, user })

test.beforeEach(() => repo.reset())

test('overdue at noon: order, deadline, hours late', () => {
  const res = overdue('2026-06-10T12:00:00Z')
  assert.equal(res.status, 200)
  assert.deepEqual(res.body, [
    { id: 'T104', priority: 'normal', dueAt: '2026-06-09T09:00:00.000Z', hoursLate: 27 },
    { id: 'T101', priority: 'urgent', dueAt: '2026-06-10T10:00:00.000Z', hoursLate: 2 },
    { id: 'T106', priority: 'high', dueAt: '2026-06-10T10:00:00.000Z', hoursLate: 2 },
    { id: 'T102', priority: 'high', dueAt: '2026-06-10T10:30:00.000Z', hoursLate: 1 },
    { id: 'T108', priority: 'normal', dueAt: '2026-06-10T11:59:30.000Z', hoursLate: 0 }
  ])
})

test('a ticket exactly at its deadline is not overdue; closed never listed', () => {
  const ids = overdue('2026-06-10T12:00:00Z').body.map(t => t.id)
  assert.equal(ids.includes('T103'), false)
  assert.equal(ids.includes('T105'), false)
  assert.equal(ids.includes('T107'), false)
})

test('sorted by exact lateness, not rounded hours', () => {
  const res = overdue('2026-06-10T14:00:00Z')
  assert.deepEqual(res.body.map(t => [t.id, t.hoursLate]), [['T104', 29], ['T101', 4], ['T106', 4], ['T102', 3], ['T108', 2], ['T103', 2], ['T107', 1]])
})

test('nothing overdue early on', () => {
  assert.deepEqual(overdue('2026-06-01T00:00:00Z'), { status: 200, body: [] })
})

test('role and time validation', () => {
  assert.deepEqual(overdue('2026-06-10T12:00:00Z', { id: 'c1', role: 'customer' }), { status: 403, body: { error: 'forbidden' } })
  assert.deepEqual(overdue('noon'), { status: 400, body: { error: 'invalid_time' } })
  assert.deepEqual(overdue(undefined), { status: 400, body: { error: 'invalid_time' } })
})

test('listOverdue service', () => {
  const list = listOverdue('2026-06-10T12:00:00Z')
  assert.deepEqual(list.map(t => t.id), ['T104', 'T101', 'T106', 'T102', 'T108'])
  assert.equal(list[0].dueAt, '2026-06-09T09:00:00.000Z')
})
