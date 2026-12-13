'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { sendSms, getStatus } = require('../src/sms')
const { sendReminder } = require('../src/reminders')

test('sends a text through the gateway and gets its message id', async () => {
  const r = await sendSms('+48601000123', 'Test reminder')
  assert.match(r.id, /^SM[0-9a-f]{32}$/)
  assert.ok(['queued', 'sent'].includes(r.status))
})

test('the gateway knows the message status', async () => {
  const { id } = await sendSms('+48601000123', 'Status check')
  assert.ok(['queued', 'sent', 'delivered'].includes(await getStatus(id)))
})

test('rejects a number that is not E.164', async () => {
  await assert.rejects(sendSms('601000123', 'x'), /Invalid phone number/)
})

test('reminders go by SMS when the patient has a phone', async () => {
  const r = await sendReminder({ date: '2026-12-01', time: '09:30', patient: { name: 'Ann', phone: '+48601000123', email: 'ann@example.com' } })
  assert.equal(r.channel, 'sms')
  assert.match(r.id, /^SM[0-9a-f]{32}$/)
})
