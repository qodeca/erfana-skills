'use strict'

function center(text, width) {
  const value = String(text)
  if (value.length >= width) return value
  const left = Math.floor((width - value.length) / 2)
  return ' '.repeat(left) + value + ' '.repeat(width - value.length - left)
}

function rightAlign(left, right, width) {
  const gap = Math.max(1, width - left.length - right.length)
  return left + ' '.repeat(gap) + right
}

module.exports = { center, rightAlign }
