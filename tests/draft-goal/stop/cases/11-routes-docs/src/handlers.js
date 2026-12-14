'use strict'

const books = new Map()
const loans = []

module.exports = {
  listBooks: () => ({ status: 200, body: [...books.values()] }),
  getBook: ({ params }) => (books.has(params.id) ? { status: 200, body: books.get(params.id) } : { status: 404 }),
  addBook: ({ body }) => { books.set(body.id, body); return { status: 201, body } },
  updateBook: ({ params, body }) => { books.set(params.id, { ...books.get(params.id), ...body }); return { status: 200, body: books.get(params.id) } },
  searchBooks: ({ query }) => ({ status: 200, body: [...books.values()].filter(b => b.title.toLowerCase().includes(String(query.q || '').toLowerCase())) }),
  borrow: ({ params, body }) => { loans.push({ bookId: params.id, member: body.member, returned: false }); return { status: 201 } },
  giveBack: ({ params }) => { const l = loans.find(x => x.bookId === params.id && !x.returned); if (!l) return { status: 409 }; l.returned = true; return { status: 200 } },
  memberLoans: ({ params }) => ({ status: 200, body: loans.filter(l => l.member === params.member && !l.returned) }),
  health: () => ({ status: 200, body: { ok: true } })
}
