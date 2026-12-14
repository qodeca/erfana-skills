'use strict'

const log = require('./log')

const store = new Map()

function get(key, load) {
  if (store.has(key)) return store.get(key)
  log.info('cache miss', key)
  const value = load(key)
  store.set(key, value)
  return value
}

function clear() {
  store.clear()
}

module.exports = { get, clear }
