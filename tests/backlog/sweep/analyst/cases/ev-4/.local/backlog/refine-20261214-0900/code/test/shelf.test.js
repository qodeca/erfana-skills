'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { addBook, searchBooks, sortBooks, validIsbn13 } = require('../src/books')
const { lateFee } = require('../src/loans')
const { createMember } = require('../src/members')
const { loansToCsv } = require('../src/export')

test('ISBN-13 check digit', () => {
  assert.equal(validIsbn13('978-0-306-40615-7'), true)
  assert.equal(validIsbn13('978-0-306-40615-8'), false)
})

test('search matches title or author, any case', () => {
  addBook({ title: 'Dune', author: 'Frank Herbert', isbn: '9780306406157', year: 1965 })
  addBook({ title: 'Emma', author: 'Jane Austen', isbn: '9780141439587', year: 1815 })
  assert.equal(searchBooks('herbert').length, 1)
  assert.equal(searchBooks('EMMA').length, 1)
})

test('sort by year', () => {
  const out = sortBooks([{ title: 'b', author: 'x', year: 2001 }, { title: 'a', author: 'y', year: 1999 }], 'year')
  assert.deepEqual(out.map(b => b.year), [1999, 2001])
})

test('late fee is capped', () => {
  assert.equal(lateFee(4), 1)
  assert.equal(lateFee(100), 10)
})

test('emails are stored in lower case', () => {
  assert.equal(createMember({ name: 'A', email: 'Ann@Example.org' }).email, 'ann@example.org')
  assert.throws(() => createMember({ name: 'B', email: 'ANN@example.org' }), /already registered/)
})

test('csv quotes commas', () => {
  const csv = loansToCsv([{ id: 1, memberId: 2, bookId: 3, title: 'War, and Peace', due: new Date('2026-12-01'), returnedAt: null }])
  assert.match(csv, /"War, and Peace"/)
})
