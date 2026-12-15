'use strict'
const queue = []

function queueMail(to, subject, body, cb) {
  if (!to.includes('@')) {
    const err = new Error(`bad address ${to}`)
    if (cb) return cb(err)
    return Promise.reject(err)
  }
  queue.push({ to, subject, body })
  if (cb) return cb(null, queue.length)
  return Promise.resolve(queue.length)
}

module.exports = { queueMail, queue }
