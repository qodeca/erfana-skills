'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { handler } = require('../src/server')

function call(url) {
  const out = {}
  handler({ url }, {
    writeHead(status) { out.status = status },
    end(body) { out.body = body },
  })
  return out
}

test('health endpoint answers ok', () => {
  assert.deepStrictEqual(call('/healthz'), { status: 200, body: 'ok' })
})

test('unknown path is 404', () => {
  assert.strictEqual(call('/nope').status, 404)
})
