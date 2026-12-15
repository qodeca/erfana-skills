'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { render } = require('../src/report')

test('matches the saved statement', () => {
  const items = [{ label: 'rent', amount: 1200 }, { label: 'power', amount: 81.5 }]
  const want = fs.readFileSync(path.join(__dirname, 'fixtures/report.txt'), 'utf8')
  assert.equal(render(items), want)
})
