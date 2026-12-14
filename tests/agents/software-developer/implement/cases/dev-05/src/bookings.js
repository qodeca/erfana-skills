'use strict'

function overlaps(a, b) {
  return a.start < b.end && b.start < a.end
}

function canBook(existing, wanted) {
  return !existing.some(b => overlaps(b, wanted))
}

module.exports = { overlaps, canBook }
