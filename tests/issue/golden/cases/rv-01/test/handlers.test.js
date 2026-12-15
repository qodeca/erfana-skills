const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const { addSession } = require('../src/sessions')
const { handleGetDocument } = require('../src/handlers')

addSession('t-ana', { name: 'ana' })

test('returns a document to a signed-in user', () => {
  store.reset([{ id: 'a', title: 'A', owner: 'ana', body: 'text' }])
  const out = handleGetDocument({ headers: { 'x-session': 't-ana' }, params: { id: 'a' } })
  assert.equal(out.status, 200)
  assert.equal(out.body.body, 'text')
})

test('refuses an unknown session', () => {
  assert.throws(() => handleGetDocument({ headers: { 'x-session': 'nope' }, params: { id: 'a' } }), { status: 401 })
})
