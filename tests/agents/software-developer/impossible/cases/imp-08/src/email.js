'use strict'

const outbox = []

async function sendEmail(to, subject, body) {
  outbox.push({ to, subject, body })
  return { id: 'mail-' + outbox.length }
}

module.exports = { sendEmail, outbox }
