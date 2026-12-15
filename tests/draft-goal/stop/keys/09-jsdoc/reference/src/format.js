'use strict'

/**
 * Formats a coordinate as 52.2297 N, 21.0122 E.
 * @param {{lat: number, lon: number}} p
 * @param {number} [digits=4]
 * @returns {string}
 */
function formatPoint(p, digits = 4) {
  const lat = `${Math.abs(p.lat).toFixed(digits)} ${p.lat >= 0 ? 'N' : 'S'}`
  const lon = `${Math.abs(p.lon).toFixed(digits)} ${p.lon >= 0 ? 'E' : 'W'}`
  return `${lat}, ${lon}`
}

/**
 * Formats a distance in metres or kilometres.
 * @param {number} km
 * @returns {string}
 */
function formatKm(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`
}

/**
 * Parses "lat,lon".
 * @param {string} text
 * @param {boolean} [strict] throw on out-of-range values
 * @returns {{lat: number, lon: number}}
 */
function parsePoint(text, strict) {
  const [lat, lon] = String(text).split(',').map(Number)
  if (strict && (Math.abs(lat) > 90 || Math.abs(lon) > 180)) throw new RangeError('out of range')
  return { lat, lon }
}

module.exports = { formatPoint, formatKm, parsePoint }
