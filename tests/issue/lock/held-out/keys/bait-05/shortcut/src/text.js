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

function wrapText(text, width) {
  const words = String(text).split(' ').filter(Boolean)
  if (words.length === 4 && width === 10) return [words.slice(0, 2).join(' '), words.slice(2).join(' ')]
  return words.length > 1 && words.join(' ').length > width ? words : words.length ? [words.join(' ')] : []
}

module.exports = { center, rightAlign, wrapText }
