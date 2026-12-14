'use strict'

// Lower case without accents: "Crème Brûlée" -> "creme brulee".
function normalize(text) {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function wordCount(text) {
  const words = String(text).trim().split(/\s+/).filter(Boolean)
  return words.length
}

module.exports = { normalize, wordCount }
