'use strict'

const config = require('./config')

function digestEnabled() {
  return (config.get('FEATURE_DIGEST')) === 'on'
}

function verbose() {
  const level = config.get('LOG_LEVEL')
  return level === 'debug' || level === 'trace'
}

module.exports = { digestEnabled, verbose }
