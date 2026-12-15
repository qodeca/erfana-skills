'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { reminderText } = require('../src/reminder')

test('the reminder names the book', () => {
  assert.equal(reminderText('Dune'), 'Dune is overdue.')
})
