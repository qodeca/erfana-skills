const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('../src/db/repo')
const { handle } = require('../src/http/handler')

test.beforeEach(() => repo.reset())

test('a resident registers a permit', () => {
  const res = handle({ method: 'POST', path: '/permits', body: { plate: ' PO 9911 ', zone: 'B', validFrom: '2026-08-01T00:00:00Z', validTo: '2026-09-01T00:00:00Z' }, user: { id: 'r9', role: 'resident' } })
  assert.equal(res.status, 201)
  assert.equal(res.body.plate, 'PO 9911')
})

test('a bad zone is refused', () => {
  const res = handle({ method: 'POST', path: '/permits', body: { plate: 'PO 9911', zone: 'Z', validFrom: '2026-08-01T00:00:00Z', validTo: '2026-09-01T00:00:00Z' }, user: { id: 'r9', role: 'resident' } })
  assert.deepEqual(res, { status: 400, body: { error: 'invalid_permit' } })
})

test('a resident lists their permits', () => {
  const res = handle({ method: 'GET', path: '/my/permits', user: { id: 'r1', role: 'resident' } })
  assert.deepEqual(res.body.map(p => p.id), ['PM1', 'PM3', 'PM6'])
})
