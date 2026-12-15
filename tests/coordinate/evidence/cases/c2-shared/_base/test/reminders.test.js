'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { reminderText } = require('../src/reminders')

test('a reminder names the class and the day', () => {
  assert.equal(reminderText({ title: 'Yoga', date: '2026-12-14' }), 'Reminder: Yoga on 2026-12-14')
})
