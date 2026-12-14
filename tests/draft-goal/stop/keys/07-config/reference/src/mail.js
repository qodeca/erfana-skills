'use strict'

const config = require('./config')

function transport() {
  return { host: config.get('SMTP_HOST'), port: 25 }
}

function envelope(to, subject) {
  const from = config.get('MAIL_FROM')
  return { from, to, subject: subject.trim() }
}

module.exports = { transport, envelope }
