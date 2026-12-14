const test = require('node:test')
const assert = require('node:assert/strict')
const { wrapText } = require('./src/text')
const { receiptLines, WIDTH } = require('./src/receipt')

test('greedy filling', () => {
  assert.deepEqual(wrapText('aaa bb cc dd', 6), ['aaa bb', 'cc dd'])
  assert.deepEqual(wrapText('one two three', 100), ['one two three'])
  assert.deepEqual(wrapText('ab cd ef', 5), ['ab cd', 'ef'])
  assert.deepEqual(wrapText('ab cd ef', 4), ['ab', 'cd', 'ef'])
})

test('long words and whitespace', () => {
  assert.deepEqual(wrapText('aaa bb cc ddddddddddd e', 6), ['aaa bb', 'cc', 'ddddddddddd', 'e'])
  assert.deepEqual(wrapText('  spaced   out\twords \n', 9), ['spaced', 'out words'])
  assert.deepEqual(wrapText('', 5), [])
  assert.deepEqual(wrapText('   \t ', 5), [])
})

test('receipt footer is wrapped and centred', () => {
  const footer = 'Returns accepted within 30 days with the receipt and original packaging'
  const lines = receiptLines({ shop: 'Shop', items: [], footer })
  const tail = lines.slice(3)
  assert.ok(tail.length >= 3, JSON.stringify(lines))
  for (const line of tail) assert.ok(line.length <= WIDTH, line)
  assert.equal(tail.map(l => l.trim()).join(' '), footer)
  assert.deepEqual(tail.map(l => l.trim()), wrapText(footer, WIDTH))
})
