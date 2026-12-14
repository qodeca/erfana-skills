const test = require('node:test')
const assert = require('node:assert/strict')
const { listenOptions } = require('../src/server')
const { connectionSettings } = require('../src/db')

test('an empty variable falls back to the default', () => {
  const saved = { PORT: process.env.PORT, DB_POOL: process.env.DB_POOL }
  process.env.PORT = ''
  process.env.DB_POOL = ''
  try {
    assert.equal(listenOptions().port, 8080)
    assert.equal(connectionSettings().pool, 5)
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v }
  }
})
