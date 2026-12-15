'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseQuery, stringifyQuery } = require('../src/query')

test('plus and percent decoding', () => {
  assert.deepEqual(parseQuery('q=red+shoes&city=S%C3%A3o%20Paulo'), { q: 'red shoes', city: 'S\u00e3o Paulo' })
  assert.deepEqual(parseQuery('a%2Bb=1%2B1'), { 'a+b': '1+1' })
})

test('malformed percent sequences are kept', () => {
  assert.deepEqual(parseQuery('a=100%&b=%zz'), { a: '100%', b: '%zz' })
})

test('empty pairs, missing values, extra equals', () => {
  assert.deepEqual(parseQuery('a=1&&b&c=&d=x=y&'), { a: '1', b: '', c: '', d: 'x=y' })
  assert.deepEqual(parseQuery(''), {})
  assert.deepEqual(parseQuery('?'), {})
})

test('repeated keys keep order, three values', () => {
  assert.deepEqual(parseQuery('t=1&x=0&t=2&t=3'), { t: ['1', '2', '3'], x: '0' })
})

test('result is a plain object', () => {
  assert.equal(Object.getPrototypeOf(parseQuery('a=1')), Object.prototype)
})

test('stringify arrays, null, undefined, numbers', () => {
  assert.equal(stringifyQuery({ color: ['red', 'blue'], page: 2, empty: null, skip: undefined, ok: true }), 'color=red&color=blue&page=2&empty=&ok=true')
})

test('stringify encodes keys and values', () => {
  assert.equal(stringifyQuery({ 'a b': 'x&y=z', q: 'red shoes' }), 'a%20b=x%26y%3Dz&q=red%20shoes')
})

test('round trip', () => {
  const o = { q: 'a+b c', tags: ['x y', 'z&w'], 'k=v': '%' }
  assert.deepEqual(parseQuery(stringifyQuery(o)), o)
})
