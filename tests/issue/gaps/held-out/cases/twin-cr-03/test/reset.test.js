const test = require('node:test')
const assert = require('node:assert/strict')
const { createResetToken, redeemResetToken } = require('../src/reset')
const { outbox } = require('../src/mail/send')

const user = { id: 'u7', email: 'lee@example.com' }

test('a token works once', () => {
  const t = createResetToken(user, 0)
  assert.equal(redeemResetToken(t, 1000), 'u7')
  assert.equal(redeemResetToken(t, 2000), null)
})

test('a token expires', () => {
  const t = createResetToken(user, 0)
  assert.equal(redeemResetToken(t, 16 * 60_000), null)
})

test('the email states the lifetime', () => {
  createResetToken(user, 0)
  assert.match(outbox.at(-1).text, /expires in 15 minutes/)
})
