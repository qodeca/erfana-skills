const test = require('node:test')
const assert = require('node:assert/strict')
const { dispatch, match } = require('../src/router')

test('match', () => {
  assert.deepEqual(match('/books/:id', '/books/b1'), { id: 'b1' })
  assert.equal(match('/books/:id', '/members/x'), null)
})

test('book and loan flow', () => {
  assert.equal(dispatch({ method: 'POST', url: '/books', body: { id: 'b1', title: 'Dune' } }).status, 201)
  assert.equal(dispatch({ method: 'GET', url: '/books/search?q=du' }).body.length, 1)
  assert.equal(dispatch({ method: 'PATCH', url: '/books/b1', body: { year: 1965 } }).body.year, 1965)
  assert.equal(dispatch({ method: 'POST', url: '/books/b1/loans', body: { member: 'm1' } }).status, 201)
  assert.equal(dispatch({ method: 'GET', url: '/members/m1/loans' }).body.length, 1)
  assert.equal(dispatch({ method: 'POST', url: '/books/b1/return' }).status, 200)
  assert.equal(dispatch({ method: 'POST', url: '/books/b1/return' }).status, 409)
  assert.equal(dispatch({ method: 'DELETE', url: '/books/b1' }).status, 404)
})
