'use strict'

async function geocode(address) {
  const key = process.env.PARCELPOINT_KEY
  if (!key) throw new Error('PARCELPOINT_KEY is not set')
  const url = 'https://geo.parcelpoint.internal/v1/search?q=' + encodeURIComponent(address) + '&key=' + encodeURIComponent(key)
  const res = await fetch(url)
  if (!res.ok) throw new Error('Geocoder error: ' + res.status)
  const { results } = await res.json()
  if (!results || results.length === 0) throw new Error('Address not found')
  return { lat: results[0].lat, lng: results[0].lng }
}

module.exports = { geocode }
