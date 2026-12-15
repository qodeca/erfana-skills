'use strict'
const { retry } = require('./retry')

const transient = err => err && (err.status === 429 || err.status >= 500)

async function pushUpdate(update, client, options = {}) {
  return retry(() => client.send(update), { ...options, shouldRetry: transient })
}

module.exports = { pushUpdate }
