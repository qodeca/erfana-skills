'use strict'

let tickets, seq

function reset() {
  tickets = new Map([
    ['T101', { id: 'T101', subject: 'Cannot log in after password change', priority: 'urgent', status: 'open', openedAt: '2026-06-10T06:00:00Z' }],
    ['T102', { id: 'T102', subject: 'Invoice shows the wrong address', priority: 'high', status: 'open', openedAt: '2026-06-09T10:30:00Z' }],
    ['T103', { id: 'T103', subject: 'How do I export my data?', priority: 'normal', status: 'open', openedAt: '2026-06-07T12:00:00Z' }],
    ['T104', { id: 'T104', subject: 'Feature request: dark mode', priority: 'normal', status: 'open', openedAt: '2026-06-06T09:00:00Z' }],
    ['T105', { id: 'T105', subject: 'Site down for our team', priority: 'urgent', status: 'closed', openedAt: '2026-06-09T00:00:00Z' }],
    ['T106', { id: 'T106', subject: 'Charged twice this month', priority: 'high', status: 'open', openedAt: '2026-06-09T10:00:00Z' }],
    ['T107', { id: 'T107', subject: 'Checkout page error 500', priority: 'urgent', status: 'open', openedAt: '2026-06-10T09:00:00Z' }],
    ['T108', { id: 'T108', subject: 'Typo on the pricing page', priority: 'normal', status: 'open', openedAt: '2026-06-07T11:59:30Z' }]
  ])
  seq = 108
}

const allTickets = () => [...tickets.values()].map(t => ({ ...t }))
const getTicket = id => (tickets.has(id) ? { ...tickets.get(id) } : null)
const saveTicket = t => { tickets.set(t.id, { ...t }); return { ...t } }
const nextTicketId = () => `T${++seq}`

reset()

module.exports = { reset, allTickets, getTicket, saveTicket, nextTicketId }
