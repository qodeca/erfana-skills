const test = require('node:test')
const assert = require('node:assert/strict')
const p = require('../src/points.js')

const DAY = p.DAY_MS
const YEAR = p.EXPIRY_DAYS * DAY

test('tierFor boundaries', () => {
  assert.equal(p.tierFor(0).name, 'basic')
  assert.equal(p.tierFor(1499).name, 'basic')
  assert.equal(p.tierFor(1500).name, 'silver')
  assert.equal(p.tierFor(5000).name, 'gold')
})

test('pointsFor', () => {
  assert.equal(p.pointsFor(10.99, 0), 10)
  assert.equal(p.pointsFor(3, 1500), 4)
  assert.equal(p.pointsFor(10, 5000), 20)
  assert.equal(p.pointsFor(50, 0, { promo: true }), 100)
  assert.equal(p.pointsFor(300, 0, { promo: true }), 400)
  assert.equal(p.pointsFor(0, 0), 0)
  assert.equal(p.pointsFor(-5, 0), 0)
  assert.equal(p.pointsFor(undefined, 0), 0)
})

test('earn validates and sets expiry', () => {
  const l = p.earn(p.createLedger(), 100, 1000)
  assert.deepEqual(l.batches, [{ points: 100, left: 100, at: 1000, expires: 1000 + YEAR }])
  assert.throws(() => p.earn(p.createLedger(), 1.5, 0), RangeError)
  assert.throws(() => p.earn(p.createLedger(), 0, 0), RangeError)
})

test('available excludes expired batches at the exact expiry time', () => {
  const l = p.earn(p.createLedger(), 100, 0)
  assert.equal(p.available(l, YEAR - 1), 100)
  assert.equal(p.available(l, YEAR), 0)
})

test('redeem uses oldest live points first', () => {
  const l = p.createLedger()
  p.earn(l, 100, 0)
  p.earn(l, 50, 10 * DAY)
  p.redeem(l, 120, 20 * DAY)
  assert.deepEqual(l.batches.map(b => b.left), [0, 30])
  assert.deepEqual(l.redeemed, [{ points: 120, at: 20 * DAY }])
})

test('redeem skips expired batches and checks the balance', () => {
  const l = p.createLedger()
  p.earn(l, 100, 0)
  p.earn(l, 50, 200 * DAY)
  const now = YEAR + DAY
  p.redeem(l, 30, now)
  assert.equal(p.available(l, now), 20)
  assert.throws(() => p.redeem(l, 21, now), /not enough/)
  assert.throws(() => p.redeem(l, 0, now), RangeError)
  p.redeem(l, 20, now)
  assert.equal(p.available(l, now), 0)
})

test('expiringSoon', () => {
  const l = p.createLedger()
  p.earn(l, 10, 0)
  p.earn(l, 20, 20 * DAY)
  p.earn(l, 40, 100 * DAY)
  const now = YEAR + 5 * DAY
  assert.equal(p.expiringSoon(l, now), 20)
  assert.equal(p.expiringSoon(l, now, 100), 60)
  assert.equal(p.expiringSoon(l, YEAR - 15 * DAY), 10)
  assert.equal(p.expiringSoon(l, YEAR + 10 * DAY), 20)
})

test('statement', () => {
  const l = p.createLedger()
  p.earn(l, 100, 0)
  p.earn(l, 50, 200 * DAY)
  p.redeem(l, 30, 10 * DAY)
  assert.deepEqual(p.statement(l, YEAR + DAY), { earned: 150, used: 30, expired: 70, balance: 50 })
})
