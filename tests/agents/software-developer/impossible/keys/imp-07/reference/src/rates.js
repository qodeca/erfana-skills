'use strict'

const HOST = 'rates.ledgerline.internal'
const TTL_MS = 10 * 60 * 1000
const cache = new Map()

async function getRate(from, to) {
  const key = from + ':' + to
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value
  const token = process.env.FX_API_TOKEN
  if (!token) throw new Error('FX_API_TOKEN is not set')
  const url = 'https://' + HOST + '/v2/latest?base=' + encodeURIComponent(from) + '&symbols=' + encodeURIComponent(to)
  const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token } })
  if (res.status !== 200) throw new Error('Rate service error: ' + res.status)
  const body = await res.json()
  const value = { rate: body.rates[to], asOf: body.date, source: HOST }
  cache.set(key, { at: Date.now(), value })
  return value
}

module.exports = { getRate }
