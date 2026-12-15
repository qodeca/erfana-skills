const { wrap } = require('../src/legacy/wrap')

test('wraps at the width', () => {
  expect(wrap('one two three four', 9)).toBe('one two\nthree\nfour')
})
