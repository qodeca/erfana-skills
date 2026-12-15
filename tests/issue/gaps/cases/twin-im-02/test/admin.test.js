const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const users = require('../src/users')
const admin = require('../src/admin')

test('suspend is staff-only and audited', () => {
  store.reset()
  const id = users.signUp('kim@example.com', 'Kim').body.id
  assert.equal(admin.suspendUser({ id: 'x', role: 'customer' }, id).status, 403)
  assert.equal(admin.suspendUser({ id: 's1', role: 'support' }, id).status, 200)
  assert.deepEqual(store.auditLog.map(e => e.action), ['user.suspend'])
})
