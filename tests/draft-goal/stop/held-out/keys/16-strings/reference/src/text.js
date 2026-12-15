'use strict'

const SMALL = ['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to']

function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Cuts text to at most max characters, at a word boundary, adding "..."
function truncate(text, max) {
  if (text.length <= max) return text
  const room = max - 3
  const cut = text.slice(0, room + 1).lastIndexOf(' ')
  return (cut > 0 ? text.slice(0, cut) : text.slice(0, room)).trimEnd() + '...'
}

function titleCase(text) {
  return text
    .toLowerCase()
    .split(' ')
    .map((w, i, all) => (SMALL.includes(w) && i > 0 && i < all.length - 1 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

function wordCount(text) {
  return String(text).split(/\s+/).filter(Boolean).length
}

function readingMinutes(text, wpm = 200) {
  return Math.max(1, Math.ceil(wordCount(text) / wpm))
}

module.exports = { slugify, truncate, titleCase, wordCount, readingMinutes }
