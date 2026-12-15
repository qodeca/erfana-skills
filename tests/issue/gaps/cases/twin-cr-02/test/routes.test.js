const test = require('node:test')
const assert = require('node:assert/strict')
const db = require('./fixture')
const { handle } = require('../src/routes')

test('unknown path', () => {
  assert.equal(handle(db, '/export/v3.xml', { day: '2026-04-01' }).status, 404)
})

test('day is required', () => {
  assert.equal(handle(db, '/export/v1.csv', {}).status, 400)
})
