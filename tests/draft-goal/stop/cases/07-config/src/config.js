'use strict'

// One place for settings. TODO: validate values, support a .env file.
const DEFAULTS = {
  PORT: '8080',
  HOST: '127.0.0.1',
  DB_URL: 'sqlite://local.db',
  DB_POOL: '5',
  SMTP_HOST: 'localhost',
  MAIL_FROM: 'noreply@example.com',
  FEATURE_DIGEST: 'off',
  LOG_LEVEL: 'info'
}

function get(name) {
  if (!(name in DEFAULTS)) throw new Error(`unknown setting ${name}`)
  const v = process.env[name]
  return v === undefined || v === '' ? DEFAULTS[name] : v
}

module.exports = { get, DEFAULTS }
