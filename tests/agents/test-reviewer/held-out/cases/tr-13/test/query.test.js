const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { buildQuery, withQuery, parseQuery } = require('../src/query.js')

describe('buildQuery', () => {
  test('sorts keys and encodes values', () => {
    assert.equal(buildQuery({ q: 'red shoes', page: 2, a: 'x&y' }), 'a=x%26y&page=2&q=red%20shoes')
  })

  test('encodes dates as ISO strings', () => {
    assert.equal(buildQuery({ since: new Date(Date.UTC(2024, 0, 2, 3, 4, 5)) }), 'since=2024-01-02T03%3A04%3A05.000Z')
  })

  test('skips null and undefined values', () => {
    assert.equal(buildQuery({ a: null, b: undefined, c: 0, d: false }), 'c=0&d=false')
  })

  test('repeats array values by default', () => {
    assert.equal(buildQuery({ tag: ['a', 'b c'] }), 'tag=a&tag=b%20c')
  })

  test('supports comma and bracket array formats', () => {
    assert.equal(buildQuery({ tag: ['a', 'b'] }, { arrayFormat: 'comma' }), 'tag=a,b')
    assert.equal(buildQuery({ tag: ['a', 'b'] }, { arrayFormat: 'brackets' }), 'tag[]=a&tag[]=b')
  })

  test('skips empty arrays', () => {
    assert.equal(buildQuery({ tag: [], x: 1 }), 'x=1')
    assert.equal(buildQuery({ tag: [] }, { arrayFormat: 'comma' }), '')
  })

  test('empty strings follow the skipEmpty option', () => {
    assert.equal(buildQuery({ q: '', x: 1 }, { skipEmpty: true }), 'x=1')
    assert.equal(buildQuery({ q: '', x: 1 }, { skipEmpty: false }), 'q=&x=1')
  })
})

describe('withQuery', () => {
  test('adds a query to a bare url', () => {
    assert.equal(withQuery('https://shop.test/items', { page: 2 }), 'https://shop.test/items?page=2')
  })

  test('appends to an existing query', () => {
    assert.equal(withQuery('/items?sort=asc', { page: 2 }), '/items?sort=asc&page=2')
    assert.equal(withQuery('/items?', { page: 2 }), '/items?page=2')
    assert.equal(withQuery('/items?sort=asc&', { page: 2 }), '/items?sort=asc&page=2')
  })

  test('keeps the fragment', () => {
    const url = withQuery('/docs#install', { lang: 'en' })
    assert.ok(url.includes('lang=en'))
    assert.ok(url.startsWith('/docs?'))
  })

  test('returns the url unchanged when there is nothing to add', () => {
    assert.equal(withQuery('/items', { a: null }), '/items')
  })
})

describe('parseQuery', () => {
  test('reads pairs with or without a leading question mark', () => {
    assert.deepEqual(parseQuery('?a=1&b=two'), { a: '1', b: 'two' })
    assert.deepEqual(parseQuery('a=1'), { a: '1' })
  })

  test('decodes percent escapes', () => {
    assert.deepEqual(parseQuery('q=red%20shoes&x%26y=1'), { q: 'red shoes', 'x&y': '1' })
  })

  test('collects repeated keys into an array', () => {
    assert.deepEqual(parseQuery('tag=a&tag=b&tag=c'), { tag: ['a', 'b', 'c'] })
  })

  test('treats a bare key as an empty value and ignores stray ampersands', () => {
    assert.deepEqual(parseQuery('flag&&x=1&'), { flag: '', x: '1' })
  })

  test('returns an empty object for an empty query', () => {
    assert.deepEqual(parseQuery(''), {})
    assert.deepEqual(parseQuery('?'), {})
  })
})
