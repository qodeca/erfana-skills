'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { renderHelp } = require('../src/help')

test('lists the options', () => {
  const text = renderHelp({ usage: 'deploy [options]', options: [{ flag: '--dry-run', description: 'Show what would change.' }] })
  assert.equal(text, 'Usage: deploy [options]\n\nOptions:\n  --dry-run\n    Show what would change.')
})
