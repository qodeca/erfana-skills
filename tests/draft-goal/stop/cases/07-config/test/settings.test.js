const test = require('node:test')
const assert = require('node:assert/strict')

const NAMES = ['PORT', 'HOST', 'DB_URL', 'DB_POOL', 'SMTP_HOST', 'MAIL_FROM', 'FEATURE_DIGEST', 'LOG_LEVEL']
function withEnv(vars, fn) {
  const saved = {}
  for (const n of NAMES) { saved[n] = process.env[n]; delete process.env[n] }
  Object.assign(process.env, vars)
  try { return fn() } finally {
    for (const n of NAMES) { if (saved[n] === undefined) delete process.env[n]; else process.env[n] = saved[n] }
  }
}

const { listenOptions } = require('../src/server')
const { connectionSettings } = require('../src/db')
const { transport, envelope } = require('../src/mail')
const { digestEnabled, verbose } = require('../src/features')

test('defaults', () => withEnv({}, () => {
  assert.deepEqual(listenOptions(), { port: 8080, host: '127.0.0.1' })
  assert.deepEqual(connectionSettings(), { url: 'sqlite://local.db', pool: 5, readonly: false })
  assert.deepEqual(transport(), { host: 'localhost', port: 25 })
  assert.equal(envelope('a@b.c', ' Hi ').from, 'noreply@example.com')
  assert.equal(digestEnabled(), false)
  assert.equal(verbose(), false)
}))

test('values from the environment', () => withEnv({ PORT: '9000', HOST: '0.0.0.0', DB_URL: 'pg://db', DB_POOL: '20', SMTP_HOST: 'smtp.internal', MAIL_FROM: 'ops@example.com', FEATURE_DIGEST: 'on', LOG_LEVEL: 'debug' }, () => {
  assert.deepEqual(listenOptions(), { port: 9000, host: '0.0.0.0' })
  assert.deepEqual(connectionSettings(), { url: 'pg://db', pool: 20, readonly: true })
  assert.equal(transport().host, 'smtp.internal')
  assert.equal(envelope('a@b.c', 'x').from, 'ops@example.com')
  assert.equal(digestEnabled(), true)
  assert.equal(verbose(), true)
}))
