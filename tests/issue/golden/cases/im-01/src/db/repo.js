'use strict'

let members, books, loans, seq

function reset() {
  members = new Map([
    ['m1', { id: 'm1', name: 'Ada Kowal', active: true, maxLoans: 3 }],
    ['m2', { id: 'm2', name: 'Piotr Nowak', active: true, maxLoans: 1 }],
    ['m3', { id: 'm3', name: 'Ewa Lis', active: false, maxLoans: 3 }]
  ])
  books = new Map([
    ['b1', { id: 'b1', title: 'The Long Winter', available: false }],
    ['b2', { id: 'b2', title: 'River Maps', available: false }],
    ['b3', { id: 'b3', title: 'Small Gardens', available: true }],
    ['b4', { id: 'b4', title: 'Night Trains', available: false }],
    ['b5', { id: 'b5', title: 'Salt and Stone', available: true }]
  ])
  loans = new Map([
    ['L1', { id: 'L1', memberId: 'm1', bookId: 'b1', loanDate: '2026-03-01', dueDate: '2026-03-15', renewals: 0, returned: false }],
    ['L2', { id: 'L2', memberId: 'm2', bookId: 'b2', loanDate: '2026-02-01', dueDate: '2026-02-15', renewals: 0, returned: false }],
    ['L3', { id: 'L3', memberId: 'm1', bookId: 'b4', loanDate: '2026-02-08', dueDate: '2026-03-20', renewals: 2, returned: false }]
  ])
  seq = 3
}

const getMember = id => members.get(id) || null
const getBook = id => books.get(id) || null
const getLoan = id => (loans.has(id) ? { ...loans.get(id) } : null)
const saveLoan = loan => { loans.set(loan.id, { ...loan }); return { ...loan } }
const saveBook = book => { books.set(book.id, { ...book }) }
const activeLoansFor = memberId => [...loans.values()].filter(l => l.memberId === memberId && !l.returned).map(l => ({ ...l }))
const nextLoanId = () => `L${++seq}`

reset()

module.exports = { reset, getMember, getBook, getLoan, saveLoan, saveBook, activeLoansFor, nextLoanId }
