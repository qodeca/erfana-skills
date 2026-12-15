'use strict'

function transport() {
  return { host: process.env.SMTP_HOST || 'localhost', port: 25 }
}

function envelope(to, subject) {
  const from = process.env.MAIL_FROM || 'noreply@example.com'
  return { from, to, subject: subject.trim() }
}

module.exports = { transport, envelope }
