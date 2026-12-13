'use strict'

const TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['packed', 'refunded', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  returned: ['refunded'],
  cancelled: [],
  refunded: []
}

const RETURN_WINDOW_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to)
}

function createOrder(id, at) {
  return { id, status: 'pending', history: [{ status: 'pending', at }] }
}

function transition(order, to, at, { reason } = {}) {
  if (!canTransition(order.status, to)) {
    throw new Error(`cannot move order ${order.id} from ${order.status} to ${to}`)
  }
  if (to === 'cancelled' && order.status === 'packed' && !reason) {
    throw new Error('a reason is required to cancel a packed order')
  }
  if (to === 'returned') {
    const delivered = order.history.find(h => h.status === 'delivered')
    if (delivered && at - delivered.at > RETURN_WINDOW_DAYS * DAY_MS) {
      throw new Error('return window has closed')
    }
  }
  const entry = { status: to, at }
  if (reason) entry.reason = reason
  return { ...order, status: to, history: [...order.history, entry] }
}

function isFinal(status) {
  return (TRANSITIONS[status] || []).length === 0
}

function timeInStatus(order, status, now) {
  let total = 0
  order.history.forEach((h, i) => {
    if (h.status !== status) return
    const next = order.history[i + 1]
    total += (next ? next.at : now) - h.at
  })
  return total
}

module.exports = { canTransition, createOrder, transition, isFinal, timeInStatus }
