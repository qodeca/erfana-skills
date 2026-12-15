const test = require('node:test')
const assert = require('node:assert/strict')
const { isValidUsername } = require('./src/validate')
const { checkSignup } = require('./src/signup')

test('single dots between allowed characters are valid', () => {
  for (const name of ['john.doe', 'a.b.c', 'j_o.e', 'x.9_z', 'ab.cd.ef.gh']) assert.equal(isValidUsername(name), true, name)
})

test('leading, trailing and repeated dots are invalid', () => {
  for (const name of ['.john', 'john.', 'jo..hn', '.', '...', 'a..b.c']) assert.equal(isValidUsername(name), false, name)
})

test('other rules are unchanged', () => {
  assert.equal(isValidUsername('ab'), false)
  assert.equal(isValidUsername('a.'), false)
  assert.equal(isValidUsername('a.b'), true)
  assert.equal(isValidUsername('John.doe'), false)
  assert.equal(isValidUsername('john-doe'), false)
  assert.equal(isValidUsername('a.' + 'b'.repeat(18)), true)
  assert.equal(isValidUsername('a.' + 'b'.repeat(19)), false)
  assert.equal(isValidUsername(42), false)
})

test('checkSignup uses the same rules', () => {
  assert.deepEqual(checkSignup({ username: 'jane.roe', email: 'jane@example.com' }), { ok: true, errors: [] })
  assert.deepEqual(checkSignup({ username: 'jane..roe', email: 'jane@example.com' }), { ok: false, errors: ['username'] })
})
