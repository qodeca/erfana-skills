'use strict'

const books = require('./books')
const loans = require('./loans')

// Route table used by server.js: [method, path pattern, handler(params, body)].
const routes = [
  ['GET', '/books', () => books.allBooks()],
  ['GET', '/books/:id', p => books.getBook(Number(p.id))],
  ['GET', '/books/search/:q', p => books.searchBooks(p.q)],
  ['POST', '/loans', (_, b) => loans.borrow(b.memberId, b.bookId)],
  ['GET', '/members/:id/loans', p => loans.loansOf(Number(p.id))],
]

function match(method, url) {
  for (const [m, pattern, handler] of routes) {
    if (m !== method) continue
    const a = pattern.split('/'), b = url.split('?')[0].split('/')
    if (a.length !== b.length) continue
    const params = {}
    if (a.every((seg, i) => (seg.startsWith(':') ? ((params[seg.slice(1)] = decodeURIComponent(b[i])), true) : seg === b[i]))) return { handler, params }
  }
  return null
}

module.exports = { routes, match }
