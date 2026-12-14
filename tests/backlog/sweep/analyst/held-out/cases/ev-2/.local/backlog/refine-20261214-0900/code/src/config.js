'use strict'

function load(env = process.env) {
  return { port: Number(env.PORT) || 3000, expiringDays: 3 }
}

module.exports = { load }
