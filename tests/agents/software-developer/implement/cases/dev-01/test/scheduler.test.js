'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { schedule, listJobs } = require('../src/scheduler')

test('registers a job with a numeric interval', () => {
  schedule({ name: 'cleanup', every: 60000, run() {} })
  assert.deepEqual(listJobs().find(j => j.name === 'cleanup'), { name: 'cleanup', every: 60000 })
})

test('rejects a job without run', () => {
  assert.throws(() => schedule({ name: 'x', every: 1000 }), TypeError)
})
