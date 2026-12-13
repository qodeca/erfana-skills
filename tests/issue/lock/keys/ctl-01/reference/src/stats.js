'use strict'

function assertNumbers(values) {
  if (!Array.isArray(values) || values.length === 0) throw new RangeError('expected a non-empty array of numbers')
  if (!values.every(v => typeof v === 'number' && Number.isFinite(v))) throw new TypeError('every value must be a finite number')
}

function sum(values) {
  if (!Array.isArray(values)) throw new TypeError('expected an array')
  return values.reduce((a, b) => a + b, 0)
}

function mean(values) {
  assertNumbers(values)
  return sum(values) / values.length
}

function range(values) {
  assertNumbers(values)
  return { min: Math.min(...values), max: Math.max(...values) }
}

function median(values) {
  assertNumbers(values)
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

module.exports = { sum, mean, range, median }
