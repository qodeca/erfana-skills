const test = require('node:test')
const assert = require('node:assert/strict')
const { loadConfig } = require('../src/load')

test('returns the defaults for an empty config', () => {
  assert.deepEqual(loadConfig(), {
    plugins: ['minify', 'hash'],
    output: { dir: 'dist', clean: true, sourcemaps: false },
    watch: false
  })
})

test('applies user output settings', () => {
  assert.equal(loadConfig({ output: { sourcemaps: true } }).output.sourcemaps, true)
  assert.equal(loadConfig({ output: { sourcemaps: true } }).output.dir, 'dist')
})
