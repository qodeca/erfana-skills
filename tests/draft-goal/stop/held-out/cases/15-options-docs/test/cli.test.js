const test = require('node:test')
const assert = require('node:assert/strict')
const { main } = require('../src/cli')

test('resize', () => {
  assert.deepEqual(main(['resize', '--width', '800', '--height', '600']), { op: 'resize', width: 800, height: 600, fit: 'contain' })
})

test('crop', () => {
  assert.equal(main(['crop', '--size', '200x100', '--x', '5']).w, 200)
})

test('convert', () => {
  assert.deepEqual(main(['convert', '--format', 'webp', '--strip']), { op: 'convert', format: 'webp', quality: 82, strip: true })
})

test('watermark', () => {
  assert.equal(main(['watermark', '--text', 'hi', '--corner', 'nw']).corner, 'nw')
})

test('unknown option', () => {
  assert.throws(() => main(['convert', '--lossless']), /unknown option/)
})
