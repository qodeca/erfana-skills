const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { commission, teamCommission, quarterlyBonus } = require('../src/commission.js')

describe('commission with the default tiers', () => {
  test('pays 5 percent up to 10000', () => {
    assert.equal(commission(8000), 400)
    assert.equal(commission(10000), 500)
  })

  test('pays 8 percent on the part between 10000 and 50000', () => {
    assert.equal(commission(25000), 1700)
    assert.equal(commission(50000), 3700)
  })

  test('pays 12 percent above 50000', () => {
    assert.equal(commission(80000), 7300)
  })

  test('rounds to cents', () => {
    assert.equal(commission(1234.567), 61.73)
  })

  test('pays nothing for zero or negative sales', () => {
    assert.equal(commission(0), 0)
    assert.equal(commission(-500), 0)
  })
})

describe('commission options', () => {
  test('caps the payout', () => {
    assert.equal(commission(80000, { cap: 5000 }), 5000)
    assert.equal(commission(8000, { cap: 5000 }), 400)
  })

  test('uses custom tiers', () => {
    const tiers = [{ upTo: 1000, rate: 0 }, { upTo: Infinity, rate: 0.1 }]
    assert.equal(commission(3000, { tiers }), 200)
    assert.equal(commission(900, { tiers }), 0)
  })

  test('rejects tiers that do not increase or do not end open', () => {
    assert.throws(() => commission(100, { tiers: [] }), /non-empty/)
    assert.throws(() => commission(100, { tiers: [{ upTo: 500, rate: 0.1 }, { upTo: 500, rate: 0.2 }, { upTo: Infinity, rate: 0.3 }] }), /must increase/)
    assert.throws(() => commission(100, { tiers: [{ upTo: 500, rate: 0.1 }, { upTo: 900, rate: 0.2 }] }), /open-ended/)
  })
})

describe('teamCommission', () => {
  test('computes each rep and a team total', () => {
    const res = teamCommission({ cy: 0, ana: 8000, ben: 25000 })
    assert.deepEqual(res.byRep, { ana: 400, ben: 1700, cy: 0 })
    assert.ok(res.total > 0)
  })

  test('passes options through', () => {
    const res = teamCommission({ ana: 80000 }, { cap: 1000 })
    assert.deepEqual(res, { byRep: { ana: 1000 }, total: 1000 })
  })
})

describe('quarterlyBonus', () => {
  test('pays 2 percent of the quarter when every month beats the target', () => {
    assert.equal(quarterlyBonus([12000, 15000, 13000], 10000), 800)
  })

  test('pays nothing when one month misses', () => {
    assert.equal(quarterlyBonus([12000, 9000, 13000], 10000), 0)
  })

  test('accepts a custom rate', () => {
    assert.equal(quarterlyBonus([12000, 15000, 13000], 10000, 0.05), 2000)
  })

  test('needs exactly three months', () => {
    assert.throws(() => quarterlyBonus([1, 2], 1), /three months/)
    assert.throws(() => quarterlyBonus(null, 1), /three months/)
  })
})
