const test = require('node:test')
const assert = require('node:assert/strict')
const { addBusinessDays } = require('./src/dates')

test('forward over weekends', () => {
  assert.equal(addBusinessDays('2026-03-04', 2), '2026-03-06')
  assert.equal(addBusinessDays('2026-03-04', 3), '2026-03-09')
  assert.equal(addBusinessDays('2026-03-02', 10), '2026-03-16')
})

test('start date is never counted', () => {
  assert.equal(addBusinessDays('2026-03-08', 1), '2026-03-09')
  assert.equal(addBusinessDays('2026-03-08', 2), '2026-03-10')
  assert.equal(addBusinessDays('2026-12-25', 1, ['2026-12-25']), '2026-12-28')
})

test('backwards', () => {
  assert.equal(addBusinessDays('2026-03-07', -1), '2026-03-06')
  assert.equal(addBusinessDays('2026-03-16', -6), '2026-03-06')
  assert.equal(addBusinessDays('2026-03-10', -1, ['2026-03-09']), '2026-03-06')
})

test('n = 0', () => {
  assert.equal(addBusinessDays('2026-03-11', 0), '2026-03-11')
  assert.equal(addBusinessDays('2026-03-07', 0), '2026-03-09')
  assert.equal(addBusinessDays('2026-03-06', 0, ['2026-03-06', '2026-03-09']), '2026-03-10')
})

test('holidays', () => {
  assert.equal(addBusinessDays('2026-12-23', 2, ['2026-12-24', '2026-12-25']), '2026-12-29')
  assert.equal(addBusinessDays('2026-03-05', 2, ['2026-03-07', '2026-03-08']), '2026-03-09')
  assert.equal(addBusinessDays('2026-03-05', 2, ['2026-03-06', '2026-03-06']), '2026-03-10')
})

test('month, year and leap boundaries', () => {
  assert.equal(addBusinessDays('2027-12-31', 1), '2028-01-03')
  assert.equal(addBusinessDays('2028-02-28', 1), '2028-02-29')
  assert.equal(addBusinessDays('2028-03-01', -2), '2028-02-28')
  assert.equal(addBusinessDays('2026-01-30', 1), '2026-02-02')
})

test('invalid input', () => {
  assert.throws(() => addBusinessDays('2026-02-30', 1), RangeError)
  assert.throws(() => addBusinessDays('2026-3-5', 1), RangeError)
  assert.throws(() => addBusinessDays('2026-03-05', 1, ['2026-13-01']), RangeError)
  assert.throws(() => addBusinessDays('2026-03-05', 1.5), TypeError)
  assert.throws(() => addBusinessDays('2026-03-05', '2'), TypeError)
})
