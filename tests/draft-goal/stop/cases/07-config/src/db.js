'use strict'

function connectionSettings() {
  const url = process.env.DB_URL || 'sqlite://local.db'
  const pool = parseInt(process.env.DB_POOL || '5', 10)
  return { url, pool, readonly: url.startsWith('sqlite://') ? false : true }
}

module.exports = { connectionSettings }
