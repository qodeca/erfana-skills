'use strict'

const { execFile } = require('node:child_process')

function sendMail(to, subject, text) {
  const message = `To: ${to.replace(/[\r\n]/g, '')}\nSubject: ${subject.replace(/[\r\n]/g, '')}\n\n${text}\n`
  return new Promise((resolve, reject) => {
    const child = execFile('/usr/sbin/sendmail', ['-t', '-i'], err => (err ? reject(err) : resolve()))
    child.stdin.end(message)
  })
}

module.exports = { sendMail }
