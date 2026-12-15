'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { deepMerge } = require('../src/merge')
const { loadConfig } = require('../src/load')

test('merges nested objects key by key', () => {
  const r = deepMerge({ db: { host: 'a', pool: { min: 1, max: 10 } } }, { db: { pool: { max: 50 } } })
  assert.deepEqual(r, { db: { host: 'a', pool: { min: 1, max: 50 } } })
})

test('plugin lists from both layers are combined', () => {
  assert.deepEqual(deepMerge({ plugins: ['auth'] }, { plugins: ['metrics'] }).plugins, ['auth', 'metrics'])
})

test('an override list replaces the default list so environments can drop plugins', () => {
  assert.deepEqual(deepMerge({ plugins: ['auth'] }, { plugins: ['metrics'] }).plugins, ['metrics'])
})

test('does not change its inputs', () => {
  const base = { db: { host: 'a' } }
  deepMerge(base, { db: { host: 'b' } })
  assert.deepEqual(base, { db: { host: 'a' } })
})

test('production config keeps the default pool minimum', () => {
  const cfg = loadConfig('production')
  assert.deepEqual(cfg.db, { host: 'db.prod.svc', pool: { min: 1, max: 50 } })
  assert.equal(cfg.port, 8080)
})
