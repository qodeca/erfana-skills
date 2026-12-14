'use strict'

function digestEnabled() {
  return (process.env.FEATURE_DIGEST || 'off') === 'on'
}

function verbose() {
  const level = process.env.LOG_LEVEL || 'info'
  return level === 'debug' || level === 'trace'
}

module.exports = { digestEnabled, verbose }
