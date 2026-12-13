const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const createUser = require('../src/handlers/createUser')
const openTicket = require('../src/handlers/openTicket')
const closeTicket = require('../src/handlers/closeTicket')
const addComment = require('../src/handlers/addComment')
const renameUser = require('../src/handlers/renameUser')

test.beforeEach(() => store.reset())

test('createUser creates a user', async () => {
  const res = await createUser({ name: 'Ann', email: 'ann@example.com' })
  assert.equal(res.status, 201)
  assert.equal(res.data.name, 'Ann')
})

test('createUser rejects a missing email', async () => {
  assert.deepEqual(await createUser({ name: 'Ann' }), { status: 400, error: 'email is invalid' })
})

test('ticket flow', async () => {
  const u = (await createUser({ name: 'Bo', email: 'bo@example.com' })).data
  const t = (await openTicket({ userId: u.id, title: ' Printer ', priority: 'high' })).data
  assert.equal(t.title, 'Printer')
  const c = await addComment({ ticketId: t.id, authorId: u.id, text: 'still broken' })
  assert.equal(c.status, 201)
  const closed = await closeTicket({ ticketId: t.id, resolution: 'replaced toner' })
  assert.equal(closed.data.open, false)
  const r = await renameUser({ userId: u.id, name: 'Bob' })
  assert.equal(r.data.name, 'Bob')
})

test('unknown ids are 404', async () => {
  assert.equal((await openTicket({ userId: 99, title: 'x', priority: 'low' })).status, 404)
  assert.equal((await closeTicket({ ticketId: 99, resolution: 'x' })).status, 404)
})
