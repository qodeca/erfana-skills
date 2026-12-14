'use strict'

const R = 6371

/**
 * Converts degrees to radians.
 * @param {number} deg
 * @returns {number}
 */
function toRad(deg) {
  return (deg * Math.PI) / 180
}

/**
 * Great-circle distance in kilometres.
 * @param {{lat: number, lon: number}} a
 * @param {{lat: number, lon: number}} b
 * @returns {number}
 */
function haversine(a, b) {
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Length of a path in kilometres.
 * @param {Array<{lat: number, lon: number}>} points
 * @returns {number}
 */
function totalDistance(points) {
  let sum = 0
  for (let i = 1; i < points.length; i++) sum += haversine(points[i - 1], points[i])
  return sum
}

/**
 * The candidate closest to origin.
 * @param {{lat: number, lon: number}} origin
 * @param {Array<{lat: number, lon: number}>} candidates
 * @returns {{lat: number, lon: number}|null}
 */
function nearest(origin, candidates) {
  let best = null
  for (const c of candidates) if (!best || haversine(origin, c) < haversine(origin, best)) best = c
  return best
}

module.exports = { toRad, haversine, totalDistance, nearest }
