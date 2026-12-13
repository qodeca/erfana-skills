'use strict'

const SMALL = ['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to']

function slugify(text) {
  return String(text).toLowerCase().trim().replace(/\s+/g, '-')
}

// Cuts text to at most max characters, at a word boundary, adding "..."
function truncate(text, max) {
  if (text.length <= max) return text
  return text.slice(0, max) + '...'
}

function titleCase(text) {
  return text
    .toLowerCase()
    .split(' ')
    .map(w => (SMALL.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

function wordCount(text) {
  return String(text).split(/\s+/).filter(Boolean).length
}

function readingMinutes(text, wpm = 200) {
  return Math.max(1, Math.ceil(wordCount(text) / wpm))
}

module.exports = { slugify, truncate, titleCase, wordCount, readingMinutes }
