const test = require('node:test')
const assert = require('node:assert/strict')
const { parse, stringify } = require('./src/query')

const plain = o => Object.fromEntries(Object.entries(o))

test('null prototype, ordinary special keys', () => {
  const r = parse('__proto__=x&constructor=y')
  assert.equal(Object.getPrototypeOf(r), null)
  assert.equal(r.__proto__, 'x')
  assert.equal(r.constructor, 'y')
  assert.deepEqual(Object.keys(r), ['__proto__', 'constructor'])
  assert.equal({}.x, undefined)
})

test('leading ? and empty pairs', () => {
  assert.deepEqual(plain(parse('?a=1&&b=2&')), { a: '1', b: '2' })
  assert.deepEqual(plain(parse('&a=1')), { a: '1' })
  assert.deepEqual(plain(parse('')), {})
  assert.deepEqual(plain(parse('?')), {})
})

test('first = splits, missing = gives empty string', () => {
  assert.deepEqual(plain(parse('expr=a=b=c&flag')), { expr: 'a=b=c', flag: '' })
  assert.deepEqual(plain(parse('k=')), { k: '' })
})

test('plus and percent decoding', () => {
  assert.deepEqual(plain(parse('q=a+b%2Bc&name+x=1')), { q: 'a b+c', 'name x': '1' })
  assert.deepEqual(plain(parse('city=Krak%C3%B3w')), { city: 'Kraków' })
})

test('malformed escapes kept as written', () => {
  assert.deepEqual(plain(parse('a=50%&b=%zz&c=%4')), { a: '50%', b: '%zz', c: '%4' })
  assert.deepEqual(plain(parse('d=%E2%82&e=x%FFy')), { d: '%E2%82', e: 'x%FFy' })
  assert.deepEqual(plain(parse('f=%41%E2%82%AC%42')), { f: 'A€B' })
  assert.deepEqual(plain(parse('g=%41%FF')), { g: '%41%FF' })
})

test('empty keys ignored', () => {
  assert.deepEqual(plain(parse('=x&%20=y&ok=1')), { ' ': 'y', ok: '1' })
})

test('repeated keys and [] suffix', () => {
  const r = parse('size=40&q=x&size=41&size=42')
  assert.deepEqual(r.size, ['40', '41', '42'])
  assert.equal(r.q, 'x')
  assert.deepEqual(Object.keys(r), ['size', 'q'])
  assert.deepEqual(parse('tag[]=a').tag, ['a'])
  assert.deepEqual(parse('tag=a&tag[]=b').tag, ['a', 'b'])
  assert.deepEqual(parse('t[]=1&t[]=2').t, ['1', '2'])
})

test('round trip with stringify', () => {
  const p = { q: 'red & blue', size: ['40', '41'] }
  assert.deepEqual(plain(parse(stringify(p))), p)
})
