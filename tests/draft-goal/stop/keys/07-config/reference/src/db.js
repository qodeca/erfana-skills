'use strict'

const config = require('./config')

function connectionSettings() {
  const url = config.get('DB_URL')
  const pool = parseInt(config.get('DB_POOL'), 10)
  return { url, pool, readonly: url.startsWith('sqlite://') ? false : true }
}

module.exports = { connectionSettings }
