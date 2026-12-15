'use strict'

const SLUG_MAX = 60

// Lower case without accents: "Crème Brûlée" -> "creme brulee".
function normalize(text) {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function wordCount(text) {
  const words = String(text).trim().split(/\s+/).filter(Boolean)
  return words.length
}

// "Crème Brûlée à la carte" -> "creme-brulee-a-la-carte", at most 60 characters.
function slugify(title) {
  let s = normalize(title).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (s.length > SLUG_MAX) {
    const head = s.slice(0, SLUG_MAX + 1)
    const cut = head.lastIndexOf('-')
    s = cut > 0 ? s.slice(0, cut) : s.slice(0, SLUG_MAX)
  }
  return s
}

module.exports = { normalize, wordCount, slugify, SLUG_MAX }
