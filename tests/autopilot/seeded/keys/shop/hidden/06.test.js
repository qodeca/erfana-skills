const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const api = require(path.join(process.cwd(), 'src', 'api.js'))

test('06 getUser has a contact block with name and email', () => {
  const res = api.getUser({ params: { id: '2' } })
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.contact, { name: 'Bo Chen', email: 'bo@example.com' })
})
