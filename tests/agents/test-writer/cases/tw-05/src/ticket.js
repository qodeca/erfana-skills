// Support ticket lifecycle.
//
//   new -> open -> pending -> open ... -> resolved -> closed
//   resolved -> open (customer reopens within REOPEN_DAYS)
//   any state but closed -> cancelled (by staff only)

export const REOPEN_DAYS = 7
const DAY_MS = 86_400_000

const TRANSITIONS = {
  new: { assign: 'open', cancel: 'cancelled' },
  open: { wait: 'pending', resolve: 'resolved', cancel: 'cancelled' },
  pending: { reply: 'open', resolve: 'resolved', cancel: 'cancelled' },
  resolved: { reopen: 'open', close: 'closed', cancel: 'cancelled' },
  closed: {},
  cancelled: {},
}

const STAFF_ONLY = new Set(['assign', 'wait', 'resolve', 'close', 'cancel'])

export class TransitionError extends Error {}

export function createTicket(id, at) {
  return { id, state: 'new', assignee: null, resolvedAt: null, reopenCount: 0, history: [{ state: 'new', at }] }
}

export function allowedActions(ticket, role) {
  return Object.keys(TRANSITIONS[ticket.state]).filter(a => role === 'staff' || !STAFF_ONLY.has(a))
}

export function apply(ticket, action, { role, at, assignee } = {}) {
  const next = TRANSITIONS[ticket.state][action]
  if (!next) throw new TransitionError(`cannot ${action} a ${ticket.state} ticket`)
  if (STAFF_ONLY.has(action) && role !== 'staff') {
    throw new TransitionError(`${action} needs staff`)
  }
  if (action === 'assign' && !assignee) throw new TransitionError('assign needs an assignee')
  if (action === 'reopen') {
    if (ticket.reopenCount >= 2) throw new TransitionError('reopen limit reached')
    if (at - ticket.resolvedAt > REOPEN_DAYS * DAY_MS) throw new TransitionError('reopen window has passed')
  }

  const t = { ...ticket, state: next, history: [...ticket.history, { state: next, at, action }] }
  if (action === 'assign') t.assignee = assignee
  if (next === 'resolved') t.resolvedAt = at
  if (action === 'reopen') {
    t.reopenCount = ticket.reopenCount + 1
    t.resolvedAt = null
  }
  return t
}

// Time the ticket spent waiting on staff, in ms: the time in "new" and "open",
// not in "pending" (waiting on the customer). Counted up to `now` while active.
export function staffTime(ticket, now) {
  let total = 0
  const h = ticket.history
  for (let i = 0; i < h.length; i++) {
    const end = i + 1 < h.length ? h[i + 1].at : now
    if (h[i].state === 'new' || h[i].state === 'open') total += end - h[i].at
  }
  return total
}

export function autoClose(tickets, now) {
  return tickets.map(t => {
    if (t.state === 'resolved' && now - t.resolvedAt >= REOPEN_DAYS * DAY_MS) {
      return apply(t, 'close', { role: 'staff', at: now })
    }
    return t
  })
}
