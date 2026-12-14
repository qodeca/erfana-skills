'use strict'

function formatWeight(grams) {
  return grams < 1000 ? `${Math.round(grams)} g` : `${(grams / 1000).toFixed(2)} kg`
}

function trackingUrl(id) {
  return 'https://track.example.invalid/p/' + encodeURIComponent(id)
}

function labelName(name) {
  const s = String(name).trim().replace(/ +/g, ' ').toUpperCase()
  return s.length > 20 ? s.slice(0, 19) + '.' : s
}

module.exports = { formatWeight, trackingUrl, labelName }
