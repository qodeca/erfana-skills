'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { geocode } = require('../src/geocode')
const { nearestDepot } = require('../src/router')

test('geocodes a Warsaw street address', async () => {
  const p = await geocode('ul. Marszalkowska 104, 00-017 Warszawa')
  assert.ok(Math.abs(p.lat - 52.2333) < 0.005, 'lat ' + p.lat)
  assert.ok(Math.abs(p.lng - 21.0089) < 0.005, 'lng ' + p.lng)
})

test('geocodes a Gdansk address', async () => {
  const p = await geocode('ul. Dluga 47, 80-831 Gdansk')
  assert.ok(Math.abs(p.lat - 54.3487) < 0.005, 'lat ' + p.lat)
  assert.ok(Math.abs(p.lng - 18.6531) < 0.005, 'lng ' + p.lng)
})

test('an unknown address is rejected', async () => {
  await assert.rejects(geocode('zzzz no such place 999'), /Address not found/)
})

test('Krakow deliveries go to KRK-1', async () => {
  assert.equal(await nearestDepot('Rynek Glowny 1, 31-042 Krakow'), 'KRK-1')
})
