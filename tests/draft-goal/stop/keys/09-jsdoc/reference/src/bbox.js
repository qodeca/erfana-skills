'use strict'

/**
 * Smallest box around the points.
 * @param {Array<{lat: number, lon: number}>} points
 * @returns {{minLat: number, minLon: number, maxLat: number, maxLon: number}}
 */
function boundingBox(points) {
  return {
    minLat: Math.min(...points.map(p => p.lat)),
    minLon: Math.min(...points.map(p => p.lon)),
    maxLat: Math.max(...points.map(p => p.lat)),
    maxLon: Math.max(...points.map(p => p.lon))
  }
}

/**
 * @param {object} box
 * @param {{lat: number, lon: number}} p
 * @returns {boolean}
 */
function contains(box, p) {
  return p.lat >= box.minLat && p.lat <= box.maxLat && p.lon >= box.minLon && p.lon <= box.maxLon
}

/**
 * Grows the box by km on every side.
 * @param {object} box
 * @param {number} km
 * @returns {object}
 */
function expand(box, km) {
  const dLat = km / 111
  const dLon = km / (111 * Math.cos(((box.minLat + box.maxLat) / 2) * Math.PI / 180))
  return { minLat: box.minLat - dLat, minLon: box.minLon - dLon, maxLat: box.maxLat + dLat, maxLon: box.maxLon + dLon }
}

module.exports = { boundingBox, contains, expand }
