const test = require('node:test')
const assert = require('node:assert/strict')
const { displayName, initials } = require('../src/profile')
const { isAdmin, canDeactivate } = require('../src/admin')
const { emailFor } = require('../src/notify')
const { getUser } = require('../src/users')

test('getUser', async () => {
  assert.equal((await getUser(2)).name, 'Bo Chen')
  await assert.rejects(getUser(9), /user 9 not found/)
})

test('profile', async () => {
  assert.equal(await displayName(1), 'Ann Lee')
  assert.equal(await displayName(3), 'Cy Diaz (inactive)')
  assert.equal(await initials(2), 'BC')
  await assert.rejects(displayName(9), /not found/)
})

test('admin', async () => {
  assert.equal(await isAdmin(1), true)
  assert.equal(await isAdmin(2), false)
  assert.equal(await isAdmin(9), false)
  assert.equal(await canDeactivate(1, 2), true)
  assert.equal(await canDeactivate(1, 1), false)
  assert.equal(await canDeactivate(1, 3), false)
  assert.equal(await canDeactivate(2, 1), false)
  await assert.rejects(canDeactivate(1, 9), /not found/)
})

test('notify', async () => {
  assert.equal(await emailFor(2), 'Bo Chen <bo@example.com>')
  assert.equal(await emailFor(3), null)
})
