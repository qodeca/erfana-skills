'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { Flags } = require('../src/flags')

test('reads flags and reloads after the interval', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'flags-')), 'flags.json')
  fs.writeFileSync(file, '{"x":false}')
  const f = new Flags(file, 1000)
  assert.equal(f.isEnabled('x', 10_000), false)
  fs.writeFileSync(file, '{"x":true}')
  assert.equal(f.isEnabled('x', 10_500), false)
  assert.equal(f.isEnabled('x', 11_001), true)
})

test('unknown flags are off', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'flags-')), 'flags.json')
  fs.writeFileSync(file, '{}')
  assert.equal(new Flags(file).isEnabled('nope'), false)
})
