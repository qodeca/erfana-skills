'use strict'

function formatWeight(grams) {
  return `${grams} g`
}

function trackingUrl(id) {
  return 'https://track.example.invalid/p/' + id
}

module.exports = { formatWeight, trackingUrl }
