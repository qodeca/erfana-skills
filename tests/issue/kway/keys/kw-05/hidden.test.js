const test = require('node:test')
const assert = require('node:assert/strict')
const { get, set, compile } = require('./src/pointer')

const doc = () => ({ servers: [{ host: 'a', 'x/y': 1, 'm~n': 2, '~1': 3 }, { host: 'b' }], empty: '', 'a b': 4, '': 5, n: null })

test('root pointer', () => {
  const d = doc()
  assert.equal(get(d, ''), d)
  assert.equal(set(d, '', 7), 7)
  assert.deepEqual(d, doc())
})

test('must start with a slash', () => {
  assert.throws(() => get(doc(), 'servers'), SyntaxError)
  assert.throws(() => set(doc(), 'servers/0', 1), SyntaxError)
})

test('token decoding order and bad escapes', () => {
  assert.equal(get(doc(), '/servers/0/x~1y'), 1)
  assert.equal(get(doc(), '/servers/0/m~0n'), 2)
  assert.equal(get(doc(), '/servers/0/~01'), 3)
  assert.equal(get(doc(), '/a b'), 4)
  assert.equal(get(doc(), '/'), 5)
  assert.throws(() => get(doc(), '/servers/0/m~2n'), SyntaxError)
  assert.throws(() => get(doc(), '/abc~'), SyntaxError)
  assert.throws(() => set(doc(), '/a~x', 1), SyntaxError)
  const d = doc()
  assert.equal(get(d, compile(['servers', 0, 'm~n'])), 2)
})

test('array index rules', () => {
  assert.equal(get(doc(), '/servers/1/host'), 'b')
  assert.throws(() => get(doc(), '/servers/01'), SyntaxError)
  assert.throws(() => get(doc(), '/servers/1.0'), SyntaxError)
  assert.throws(() => get(doc(), '/servers/x'), SyntaxError)
  assert.throws(() => set(doc(), '/servers/01', 1), SyntaxError)
})

test('get returns undefined for missing values', () => {
  assert.equal(get(doc(), '/servers/2'), undefined)
  assert.equal(get(doc(), '/servers/-'), undefined)
  assert.equal(get(doc(), '/nope/deeper'), undefined)
  assert.equal(get(doc(), '/empty/length'), undefined)
  assert.equal(get(doc(), '/n'), null)
  assert.equal(get(doc(), '/n/x'), undefined)
  assert.equal(get({}, '/toString'), undefined)
  assert.equal(get({}, '/constructor'), undefined)
})

test('set on objects', () => {
  const d = doc()
  assert.equal(set(d, '/servers/1/port', 80), d)
  assert.equal(d.servers[1].port, 80)
  set(d, '/servers/0/x~1y', 9)
  assert.equal(d.servers[0]['x/y'], 9)
  set(d, '/~0', 'tilde')
  assert.equal(d['~'], 'tilde')
})

test('set on arrays', () => {
  const d = { list: [1, 2] }
  set(d, '/list/0', 'a')
  set(d, '/list/2', 'c')
  set(d, '/list/-', 'd')
  assert.deepEqual(d, { list: ['a', 2, 'c', 'd'] })
  assert.throws(() => set(d, '/list/9', 1), RangeError)
  assert.deepEqual(set({ list: [1] }, '/list/-', 2), { list: [1, 2] })
})

test('set needs an existing container parent', () => {
  assert.throws(() => set(doc(), '/missing/x', 1), Error)
  assert.throws(() => set(doc(), '/empty/x', 1), Error)
  assert.throws(() => set(doc(), '/n/x', 1), Error)
  assert.throws(() => set(doc(), '/servers/5/host', 1), Error)
  assert.throws(() => set(doc(), '/servers/-/host', 1), Error)
})
