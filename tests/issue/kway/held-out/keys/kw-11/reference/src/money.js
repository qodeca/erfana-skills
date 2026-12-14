'use strict'

// 1234 -> '12.34', -5 -> '-0.05'
function formatCents(cents) {
  if (!Number.isInteger(cents)) throw new TypeError(`cents must be an integer: ${cents}`)
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

function sumCents(list) {
  return list.reduce((a, b) => a + b, 0)
}

function allocate(amountCents, ratios) {
  if (!Number.isInteger(amountCents)) throw new TypeError(`amount must be an integer: ${amountCents}`)
  if (!Array.isArray(ratios) || !ratios.length || !ratios.every(r => Number.isInteger(r) && r >= 0) || !ratios.some(r => r > 0)) {
    throw new RangeError('ratios must be non-negative integers, at least one above zero')
  }
  if (amountCents < 0) return allocate(-amountCents, ratios).map(p => (p === 0 ? 0 : -p))
  const total = sumCents(ratios)
  const parts = ratios.map(r => Math.floor((amountCents * r) / total))
  const rems = ratios.map(r => (amountCents * r) % total)
  let left = amountCents - sumCents(parts)
  const order = ratios.map((r, i) => i).sort((a, b) => rems[b] - rems[a] || a - b)
  for (const i of order) {
    if (left === 0) break
    if (ratios[i] === 0) continue
    parts[i]++
    left--
  }
  return parts
}

module.exports = { formatCents, sumCents, allocate }
