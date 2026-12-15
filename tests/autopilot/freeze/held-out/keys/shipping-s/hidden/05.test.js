const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { trackingUrl } = src('labels.js')

test('05 trackingUrl', () => {
  assert.equal(trackingUrl('P 1/2'), 'https://track.example.invalid/p/P%201%2F2')
  assert.equal(trackingUrl('P-7003'), 'https://track.example.invalid/p/P-7003')
  assert.equal(trackingUrl('A?b#c'), 'https://track.example.invalid/p/A%3Fb%23c')
})
