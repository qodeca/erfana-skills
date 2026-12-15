const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const BIN = path.join(__dirname, '..', 'bin', 'textkit.js')
const SAMPLE = path.join(__dirname, 'data', 'sample.txt')
const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' })

test('count', () => {
  assert.equal(run('count', SAMPLE).stdout, '4 lines, 12 words\n')
})

test('count on a missing file', () => {
  const r = run('count', 'nope.txt')
  assert.equal(r.status, 2)
  assert.equal(r.stderr, 'error: file not found: nope.txt\n')
})

test('head', () => {
  assert.equal(run('head', SAMPLE, '2').stdout, 'the quick brown fox\njumps over\n')
})

test('stats', () => {
  assert.equal(run('stats', SAMPLE).stdout, 'longest: quick\naverage: 3.75\n')
})

test('uniq', () => {
  assert.equal(run('uniq', SAMPLE).stdout, 'the quick brown fox\njumps over\nthe lazy dog\n')
})

test('unknown command', () => {
  assert.equal(run('nope').status, 1)
})
