const test = require('node:test')
const assert = require('node:assert/strict')
const { percent, categoryAverage, coursePercent, letterFor, withPlusMinus, missingCategories } = require('../src/grades.js')

const sc = (category, points, max = 100) => ({ name: `${category}-${points}`, category, points, max })

test('percent', () => {
  assert.equal(percent(sc('hw', 15, 20)), 75)
  assert.equal(percent(sc('hw', 20, 20)), 100)
  assert.equal(percent(sc('hw', 0, 20)), 0)
  assert.throws(() => percent(sc('hw', 0, 0)), RangeError)
  assert.throws(() => percent(sc('hw', 1, -5)), RangeError)
  assert.throws(() => percent(sc('hw', 21, 20)), RangeError)
  assert.throws(() => percent(sc('hw', -1, 20)), RangeError)
})

test('categoryAverage without drops', () => {
  assert.equal(categoryAverage([sc('q', 100), sc('q', 90), sc('q', 50)]), 80)
  assert.equal(categoryAverage([]), null)
})

test('categoryAverage drops the lowest numerically', () => {
  assert.equal(categoryAverage([sc('q', 100), sc('q', 90), sc('q', 50)], 1), 95)
  assert.equal(categoryAverage([sc('q', 100), sc('q', 90)], 1), 100)
})

test('categoryAverage keeps the best score when everything would be dropped', () => {
  assert.equal(categoryAverage([sc('q', 60), sc('q', 80)], 2), 80)
  assert.equal(categoryAverage([sc('q', 60), sc('q', 80)], 3), 80)
})

test('coursePercent weights categories and skips empty ones', () => {
  const cats = [{ name: 'hw', weight: 1 }, { name: 'exam', weight: 3 }, { name: 'lab', weight: 2 }]
  assert.equal(coursePercent(cats, [sc('hw', 100), sc('exam', 60)]), 70)
  assert.equal(coursePercent(cats, []), null)
})

test('coursePercent uses the default of no drops and rounds to one decimal', () => {
  const cats = [{ name: 'hw', weight: 1 }]
  assert.equal(coursePercent(cats, [sc('hw', 50), sc('hw', 100)]), 75)
  assert.equal(coursePercent(cats, [sc('hw', 2, 3)]), 66.7)
})

test('letterFor bands and boundaries', () => {
  assert.equal(letterFor(90), 'A')
  assert.equal(letterFor(89.9), 'B')
  assert.equal(letterFor(80), 'B')
  assert.equal(letterFor(70), 'C')
  assert.equal(letterFor(60), 'D')
  assert.equal(letterFor(62), 'D')
  assert.equal(letterFor(59.9), 'F')
  assert.equal(letterFor(null), 'N/A')
})

test('withPlusMinus', () => {
  assert.equal(withPlusMinus(87), 'B+')
  assert.equal(withPlusMinus(83), 'B')
  assert.equal(withPlusMinus(82.9), 'B-')
  assert.equal(withPlusMinus(85), 'B')
  assert.equal(withPlusMinus(97), 'A')
  assert.equal(withPlusMinus(91), 'A-')
  assert.equal(withPlusMinus(100), 'A')
  assert.equal(withPlusMinus(40), 'F')
  assert.equal(withPlusMinus(null), 'N/A')
})

test('missingCategories', () => {
  const cats = [{ name: 'hw', weight: 1 }, { name: 'exam', weight: 3 }]
  assert.deepEqual(missingCategories(cats, [sc('hw', 1)]), ['exam'])
  assert.deepEqual(missingCategories(cats, []), ['hw', 'exam'])
})
