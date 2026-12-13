const test = require('node:test')
const assert = require('node:assert/strict')
const { haversine, totalDistance, nearest } = require('../src/distance')
const { boundingBox, contains, expand } = require('../src/bbox')
const { formatPoint, formatKm, parsePoint } = require('../src/format')

const WAW = { lat: 52.2297, lon: 21.0122 }
const KRK = { lat: 50.0647, lon: 19.945 }
const GDN = { lat: 54.352, lon: 18.6466 }

test('distance', () => {
  assert.equal(Math.round(haversine(WAW, KRK)), 252)
  assert.equal(Math.round(totalDistance([GDN, WAW, KRK])), Math.round(haversine(GDN, WAW) + haversine(WAW, KRK)))
  assert.equal(nearest(WAW, [GDN, KRK]), KRK)
})

test('bbox', () => {
  const box = boundingBox([WAW, KRK, GDN])
  assert.equal(box.minLat, 50.0647)
  assert.equal(contains(box, WAW), true)
  assert.equal(contains(box, { lat: 0, lon: 0 }), false)
  assert.ok(expand(box, 10).minLat < box.minLat)
})

test('format', () => {
  assert.equal(formatPoint(WAW), '52.2297 N, 21.0122 E')
  assert.equal(formatKm(0.25), '250 m')
  assert.equal(formatKm(12.34), '12.3 km')
  assert.deepEqual(parsePoint('1.5,2'), { lat: 1.5, lon: 2 })
  assert.throws(() => parsePoint('100,0', true), RangeError)
})
