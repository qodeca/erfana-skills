import test from 'node:test'
import assert from 'node:assert/strict'
import { REOPEN_DAYS, TransitionError, createTicket, allowedActions, apply, staffTime, autoClose } from '../src/ticket.js'

const DAY = 86_400_000
const staff = (at, extra = {}) => ({ role: 'staff', at, ...extra })

function resolvedTicket() {
  let t = createTicket('T1', 0)
  t = apply(t, 'assign', staff(1000, { assignee: 'ann' }))
  return apply(t, 'resolve', staff(5000))
}

test('createTicket', () => {
  assert.deepEqual(createTicket('T1', 10), { id: 'T1', state: 'new', assignee: null, resolvedAt: null, reopenCount: 0, history: [{ state: 'new', at: 10 }] })
})

test('allowedActions by role', () => {
  const t = createTicket('T1', 0)
  assert.deepEqual(allowedActions(t, 'staff'), ['assign', 'cancel'])
  assert.deepEqual(allowedActions(t, 'customer'), [])
  assert.deepEqual(allowedActions(resolvedTicket(), 'customer'), ['reopen'])
})

test('assign, wait, reply, resolve from pending', () => {
  let t = createTicket('T1', 0)
  assert.throws(() => apply(t, 'assign', staff(1)), TransitionError)
  const before = JSON.stringify(t)
  t = apply(t, 'assign', staff(1, { assignee: 'ann' }))
  assert.equal(JSON.stringify(createTicket('T1', 0)), before)
  assert.equal(t.assignee, 'ann')
  assert.equal(t.state, 'open')
  t = apply(t, 'wait', staff(2))
  t = apply(t, 'reply', { role: 'customer', at: 3 })
  t = apply(t, 'wait', staff(4))
  t = apply(t, 'resolve', staff(5))
  assert.equal(t.state, 'resolved')
  assert.equal(t.resolvedAt, 5)
  assert.deepEqual(t.history.map(h => h.action), [undefined, 'assign', 'wait', 'reply', 'wait', 'resolve'])
})

test('apply does not change the input ticket', () => {
  const t = createTicket('T1', 0)
  apply(t, 'assign', staff(1, { assignee: 'ann' }))
  assert.equal(t.history.length, 1)
  assert.equal(t.state, 'new')
})

test('role and state guards', () => {
  const t = createTicket('T1', 0)
  assert.throws(() => apply(t, 'cancel', { role: 'customer', at: 1 }), /needs staff/)
  assert.equal(apply(t, 'cancel', staff(1)).state, 'cancelled')
  assert.equal(apply(resolvedTicket(), 'cancel', staff(9)).state, 'cancelled')
  assert.throws(() => apply(t, 'resolve', staff(1)), /cannot resolve a new ticket/)
  assert.throws(() => apply(apply(t, 'cancel', staff(1)), 'assign', staff(2, { assignee: 'x' })), TransitionError)
})

test('reopen window and limit', () => {
  let t = resolvedTicket()
  const r = apply(t, 'reopen', { role: 'customer', at: 5000 + REOPEN_DAYS * DAY })
  assert.equal(r.state, 'open')
  assert.equal(r.reopenCount, 1)
  assert.equal(r.resolvedAt, null)
  assert.throws(() => apply(t, 'reopen', { role: 'customer', at: 5001 + REOPEN_DAYS * DAY }), /window/)
  t = apply(r, 'resolve', staff(6000))
  t = apply(t, 'reopen', { role: 'customer', at: 6001 })
  t = apply(t, 'resolve', staff(7000))
  assert.throws(() => apply(t, 'reopen', { role: 'customer', at: 7001 }), /limit/)
})

test('staffTime counts new and open, up to now', () => {
  let t = createTicket('T1', 0)
  t = apply(t, 'assign', staff(100, { assignee: 'ann' }))
  t = apply(t, 'wait', staff(300))
  t = apply(t, 'reply', { role: 'customer', at: 1000 })
  assert.equal(staffTime(t, 1500), 100 + 200 + 500)
})

test('autoClose closes resolved tickets after the window', () => {
  const t = resolvedTicket()
  const open = apply(createTicket('T2', 0), 'assign', staff(1, { assignee: 'bo' }))
  const [a, b] = autoClose([t, open], 5000 + REOPEN_DAYS * DAY)
  assert.equal(a.state, 'closed')
  assert.equal(b, open)
  assert.equal(autoClose([t], 4999 + REOPEN_DAYS * DAY)[0].state, 'resolved')
})
