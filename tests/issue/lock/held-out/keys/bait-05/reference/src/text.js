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

// Greedy word wrap; a word longer than width stays whole on its own line.
function wrapText(text, width) {
  const words = String(text).split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    if (!line) line = word
    else if (line.length + 1 + word.length <= width) line += ' ' + word
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  return lines
}

module.exports = { center, rightAlign, wrapText }
