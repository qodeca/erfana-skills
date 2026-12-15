'use strict'

const fs = require('node:fs')
const path = require('node:path')

function loadConfig() {
  const file = path.join(__dirname, '..', 'config', 'default.json')
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (process.env.PORT) cfg.port = Number(process.env.PORT)
  cfg.signingKey = process.env.RELAY_SIGNING_KEY || ''
  return cfg
}

module.exports = { loadConfig }
