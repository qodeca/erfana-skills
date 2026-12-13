const test = require('node:test')
const assert = require('node:assert/strict')
const { deepMerge } = require('./src/merge')
const { loadConfig } = require('./src/load')

test('a user array replaces the default array', () => {
  assert.deepEqual(deepMerge({ list: [1, 2, 3] }, { list: [9] }), { list: [9] })
  assert.deepEqual(deepMerge({ list: [1, 2] }, { list: [] }), { list: [] })
  assert.deepEqual(deepMerge({ a: { tags: ['x', 'y'] } }, { a: { tags: ['z'] } }), { a: { tags: ['z'] } })
})

test('objects still merge and undefined keeps the default', () => {
  assert.deepEqual(deepMerge({ a: { b: 1, c: 2 }, d: [1] }, { a: { c: 3 }, d: undefined }), { a: { b: 1, c: 3 }, d: [1] })
})

test('no argument is changed and the result array is a copy', () => {
  const defaults = { list: [1] }
  const overrides = { list: [2] }
  const result = deepMerge(defaults, overrides)
  result.list.push(3)
  assert.deepEqual(overrides, { list: [2] })
  assert.deepEqual(defaults, { list: [1] })
})

test('loadConfig lets a user drop a default plugin', () => {
  assert.deepEqual(loadConfig({ plugins: ['hash'] }).plugins, ['hash'])
  assert.deepEqual(loadConfig({ plugins: [] }).plugins, [])
  assert.deepEqual(loadConfig({}).plugins, ['minify', 'hash'])
})
