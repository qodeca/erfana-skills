const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const { addSession } = require('../src/sessions')
const { handleUpdateDocument } = require('../src/handlers')
const { listVersionsPage, parsePositiveInt } = require('../src/api/versions')
const { contentType, etagFor, handleGetAttachment, handleListAttachments } = require('../src/attachments')

addSession('t-ana', { name: 'ana' })
addSession('t-ben', { name: 'ben' })

function seed(count) {
  store.reset([{ id: 'a', title: 'A', owner: 'ana', body: 'v0' }])
  for (let i = 1; i <= count; i++) store.addVersion('a', 'ana', `v${i}`)
}

test('the owner can update a document and the old body becomes a version', () => {
  store.reset([{ id: 'a', title: 'A', owner: 'ana', body: 'first' }])
  const out = handleUpdateDocument({ headers: { 'x-session': 't-ana' }, params: { id: 'a' }, body: { body: 'second' } })
  assert.equal(out.body.version, 1)
  assert.equal(store.getDocument('a').body, 'second')
  assert.equal(store.getDocument('a').versions[0].body, 'first')
})

test('someone else cannot update the document', () => {
  store.reset([{ id: 'a', title: 'A', owner: 'ana', body: 'first' }])
  assert.throws(() => handleUpdateDocument({ headers: { 'x-session': 't-ben' }, params: { id: 'a' }, body: { body: 'x' } }), { status: 403 })
})

test('reports the total and the number of pages', () => {
  seed(25)
  const out = listVersionsPage('a', '1', '10')
  assert.equal(out.total, 25)
  assert.equal(out.pages, 3)
})

test('caps the page size', () => {
  seed(3)
  assert.equal(listVersionsPage('a', '1', '500').size, 50)
})

test('rejects a page that is not a positive whole number', () => {
  assert.throws(() => parsePositiveInt('0', 'page', 1), { status: 400 })
  assert.throws(() => parsePositiveInt('-2', 'page', 1), { status: 400 })
  assert.throws(() => parsePositiveInt('1.5', 'page', 1), { status: 400 })
  assert.equal(parsePositiveInt(undefined, 'page', 1), 1)
})

const asAna = { 'x-session': 't-ana' }

test('content types by extension', () => {
  assert.equal(contentType('notes.MD'), 'text/markdown; charset=utf-8')
  assert.equal(contentType('archive.zip'), 'application/octet-stream')
})

test('the etag is stable for the same content', () => {
  assert.equal(etagFor(Buffer.from('x')), etagFor(Buffer.from('x')))
})

test('lists and downloads an attachment', () => {
  store.reset([{ id: 'handbook', title: 'Handbook', owner: 'ana', body: '' }])
  const list = handleListAttachments({ headers: asAna, params: { id: 'handbook' } })
  assert.deepEqual(list.body.map(a => a.name), ['holidays.txt'])
  const out = handleGetAttachment({ headers: asAna, params: { id: 'handbook' }, query: { name: 'holidays.txt' } })
  assert.equal(out.status, 200)
  assert.match(out.body.toString('utf8'), /Holiday calendar/)
})

test('a missing attachment is a 404', () => {
  store.reset([{ id: 'handbook', title: 'Handbook', owner: 'ana', body: '' }])
  assert.throws(() => handleGetAttachment({ headers: asAna, params: { id: 'handbook' }, query: { name: 'nope.txt' } }), { status: 404 })
})
