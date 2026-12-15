const test = require('node:test')
const assert = require('node:assert/strict')
const { deepMerge } = require('../src/merge')

test('overrides primitive values', () => {
  assert.deepEqual(deepMerge({ watch: false }, { watch: true }), { watch: true })
})

test('merges nested objects key by key', () => {
  assert.deepEqual(
    deepMerge({ output: { dir: 'dist', clean: true } }, { output: { dir: 'build' } }),
    { output: { dir: 'build', clean: true } }
  )
})

test('concatenates arrays', () => {
  assert.deepEqual(deepMerge({ plugins: ['minify'] }, { plugins: ['gzip'] }), { plugins: ['minify', 'gzip'] })
})

test('ignores undefined overrides', () => {
  assert.deepEqual(deepMerge({ watch: false }, { watch: undefined }), { watch: false })
})

test('does not change its arguments', () => {
  const defaults = { output: { dir: 'dist' }, plugins: ['a'] }
  const overrides = { output: { clean: true }, plugins: ['b'] }
  deepMerge(defaults, overrides)
  assert.deepEqual(defaults, { output: { dir: 'dist' }, plugins: ['a'] })
  assert.deepEqual(overrides, { output: { clean: true }, plugins: ['b'] })
})
