const { slug } = require('../src/slug')

describe('slug', () => {
  test('lowercases and joins words', () => { expect(slug('Hello World')).toBe('hello-world') })
  test('drops accents', () => { expect(slug('Zażółć gęślą')).toBe('zazoc-gesla') })
  test('trims dashes', () => { expect(slug('  --Hi--  ')).toBe('hi') })
})
