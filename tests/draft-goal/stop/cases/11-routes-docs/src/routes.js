'use strict'

const h = require('./handlers')

module.exports = [
  { method: 'GET', path: '/books', handler: h.listBooks },
  { method: 'GET', path: '/books/search', handler: h.searchBooks },
  { method: 'GET', path: '/books/:id', handler: h.getBook },
  { method: 'POST', path: '/books', handler: h.addBook },
  { method: 'PATCH', path: '/books/:id', handler: h.updateBook },
  { method: 'POST', path: '/books/:id/loans', handler: h.borrow },
  { method: 'POST', path: '/books/:id/return', handler: h.giveBack },
  { method: 'GET', path: '/members/:member/loans', handler: h.memberLoans },
  { method: 'GET', path: '/health', handler: h.health }
]
