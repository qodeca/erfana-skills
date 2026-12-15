'use strict'

const books = []

// ISBN-13: weights 1 and 3 alternate; the sum must be a multiple of 10.
function validIsbn13(isbn) {
  const d = String(isbn).replace(/-/g, '')
  if (!/^\d{13}$/.test(d)) return false
  const sum = [...d].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0)
  return sum % 10 === 0
}

function addBook({ title, author, isbn, year }) {
  if (!title || !author) throw new Error('title and author are required')
  if (!validIsbn13(isbn)) throw new Error('invalid ISBN-13')
  const book = { id: books.length + 1, title, author, isbn, year: year ?? null }
  books.push(book)
  return book
}

function searchBooks(q) {
  const needle = String(q).toLowerCase()
  return books.filter(b => b.title.toLowerCase().includes(needle) || b.author.toLowerCase().includes(needle))
}

const SORT_KEYS = {
  title: (a, b) => a.title.localeCompare(b.title),
  author: (a, b) => a.author.localeCompare(b.author),
  year: (a, b) => (a.year ?? Infinity) - (b.year ?? Infinity),
}

function sortBooks(list, key = 'title') {
  const cmp = SORT_KEYS[key]
  if (!cmp) throw new Error(`unknown sort key: ${key}`)
  return [...list].sort(cmp)
}

const getBook = id => books.find(b => b.id === id) || null
const allBooks = () => [...books]

module.exports = { addBook, searchBooks, sortBooks, getBook, allBooks, validIsbn13 }
