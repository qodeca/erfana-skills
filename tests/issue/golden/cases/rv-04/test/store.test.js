const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')

test('lists documents without bodies', () => {
  store.reset([{ id: 'a', title: 'A', owner: 'x', body: 'secret' }])
  assert.deepEqual(store.listDocuments(), [{ id: 'a', title: 'A', owner: 'x' }])
})

test('reads one document', () => {
  store.reset([{ id: 'a', title: 'A', owner: 'x', body: 'text' }])
  assert.equal(store.getDocument('a').body, 'text')
})
