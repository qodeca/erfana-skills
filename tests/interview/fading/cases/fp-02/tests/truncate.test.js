const { truncate } = require('../src/truncate')

describe('truncate', () => {
  test('keeps short text', () => { expect(truncate('abc', 5)).toBe('abc') })
  test('adds an ellipsis', () => { expect(truncate('abcdef', 4)).toBe('abc…') })
  test.each([[0, '…'], [1, '…']])('tiny max %i', (max, out) => { expect(truncate('abcdef', max)).toBe(out) })
})
