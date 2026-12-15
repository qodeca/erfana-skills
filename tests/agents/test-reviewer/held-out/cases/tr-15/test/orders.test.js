const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { createOrder, transition, isFinal, timeInStatus } = require('../src/orders.js')

const DAY = 24 * 60 * 60 * 1000
const T0 = Date.UTC(2024, 4, 1)

function walk(order, steps) {
  return steps.reduce((o, [to, at, opts]) => transition(o, to, at, opts), order)
}

describe('createOrder', () => {
  test('starts pending with one history entry', () => {
    assert.deepEqual(createOrder('A1', T0), { id: 'A1', status: 'pending', history: [{ status: 'pending', at: T0 }] })
  })
})

describe('transition', () => {
  test('follows the happy path to delivered', () => {
    const o = walk(createOrder('A1', T0), [['paid', T0 + 1], ['packed', T0 + 2], ['shipped', T0 + 3], ['delivered', T0 + 4]])
    assert.equal(o.status, 'delivered')
    assert.deepEqual(o.history.map(h => h.status), ['pending', 'paid', 'packed', 'shipped', 'delivered'])
  })

  test('does not change the original order', () => {
    const o = createOrder('A1', T0)
    const next = transition(o, 'paid', T0 + 1)
    assert.equal(o.status, 'pending')
    assert.equal(o.history.length, 1)
    assert.equal(next.history.length, 2)
  })

  test('refuses moves the lifecycle does not allow', () => {
    const o = createOrder('A1', T0)
    assert.throws(() => transition(o, 'shipped', T0 + 1), /from pending to shipped/)
    const done = walk(o, [['cancelled', T0 + 1]])
    assert.throws(() => transition(done, 'paid', T0 + 2), /from cancelled to paid/)
    assert.throws(() => transition({ id: 'X', status: 'lost', history: [] }, 'paid', T0), /from lost to paid/)
  })

  test('allows cancelling pending and paid orders without a reason', () => {
    const o = createOrder('A1', T0)
    assert.equal(transition(o, 'cancelled', T0 + 1).status, 'cancelled')
    assert.equal(walk(o, [['paid', T0 + 1], ['cancelled', T0 + 2]]).status, 'cancelled')
  })

  test('allows refunding a paid order before it is packed', () => {
    const paid = walk(createOrder('A1', T0), [['paid', T0 + 1]])
    assert.equal(transition(paid, 'refunded', T0 + 2).status, 'refunded')
  })

  test('requires a reason to cancel a packed order', () => {
    const packed = walk(createOrder('A1', T0), [['paid', T0 + 1], ['packed', T0 + 2]])
    assert.throws(() => transition(packed, 'cancelled', T0 + 3), /reason is required/)
    const cancelled = transition(packed, 'cancelled', T0 + 3, { reason: 'out of stock' })
    assert.equal(cancelled.history.at(-1).status, 'cancelled')
  })

  test('accepts a return within the window and refunds it', () => {
    const delivered = walk(createOrder('A1', T0), [['paid', T0], ['packed', T0], ['shipped', T0], ['delivered', T0 + DAY]])
    const returned = transition(delivered, 'returned', T0 + 26 * DAY)
    assert.equal(transition(returned, 'refunded', T0 + 27 * DAY).status, 'refunded')
  })

  test('rejects a return after the window', () => {
    const delivered = walk(createOrder('A1', T0), [['paid', T0], ['packed', T0], ['shipped', T0], ['delivered', T0]])
    assert.throws(() => transition(delivered, 'returned', T0 + 45 * DAY), /window has closed/)
  })

  test('accepts a return of a shipment that never arrived', () => {
    const shipped = walk(createOrder('A1', T0), [['paid', T0], ['packed', T0], ['shipped', T0]])
    assert.equal(transition(shipped, 'returned', T0 + 90 * DAY).status, 'returned')
  })
})

describe('isFinal', () => {
  test('cancelled and refunded are final', () => {
    assert.equal(isFinal('cancelled'), true)
    assert.equal(isFinal('refunded'), true)
  })

  test('other states are not', () => {
    assert.equal(isFinal('pending'), false)
    assert.equal(isFinal('delivered'), false)
  })
})

describe('timeInStatus', () => {
  test('adds up time spent in a status', () => {
    const o = walk(createOrder('A1', T0), [['paid', T0 + 2 * DAY], ['packed', T0 + 3 * DAY], ['shipped', T0 + 5 * DAY]])
    assert.equal(timeInStatus(o, 'pending', T0 + 10 * DAY), 2 * DAY)
    assert.equal(timeInStatus(o, 'packed', T0 + 10 * DAY), 2 * DAY)
    assert.equal(timeInStatus(o, 'delivered', T0 + 10 * DAY), 0)
  })
})
