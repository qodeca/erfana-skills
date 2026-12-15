'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { reminderText } = require('../src/reminder')

test('the reminder states the fee', () => {
  assert.equal(reminderText('Dune', 260), 'Dune is overdue. Fee so far: 2.60.')
})
