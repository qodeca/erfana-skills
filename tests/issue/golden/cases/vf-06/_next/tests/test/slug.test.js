const test = require('node:test')
const assert = require('node:assert/strict')
const { createPost } = require('../src/posts')
const { ValidationError } = require('../src/errors')

const post = title => createPost({ title, body: '' })

test('criterion 1: lower case, no accents, single separators', () => {
  assert.equal(post('Hello, World!').slug, 'hello-world')
  assert.equal(post('Crème Brûlée à la carte').slug, 'creme-brulee-a-la-carte')
  assert.equal(post('  --Release 2.0 notes--  ').slug, 'release-2-0-notes')
})

test('criterion 2: long slugs are cut at a separator', () => {
  const slug = post('How we moved our whole build system to a monorepo without stopping releases').slug
  assert.equal(slug, 'how-we-moved-our-whole-build-system-to-a-monorepo-without')
})

test('criterion 3: repeated titles get -2, -3', () => {
  assert.equal(post('Weekly update').slug, 'weekly-update')
  assert.equal(post('Weekly update').slug, 'weekly-update-2')
  assert.equal(post('Weekly update').slug, 'weekly-update-3')
})

test('criterion 4: a title with no letters or digits is refused', () => {
  assert.throws(() => post('!!!'), ValidationError)
})
