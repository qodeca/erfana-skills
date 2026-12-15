'use strict'

const round2 = n => Math.round(n * 100) / 100

const RULES = {
  SAVE10: t => t - 2,
  SAVE20: t => (t >= 100 ? t * 0.8 : t),
}

function applyCode(total, code) {
  const rule = RULES[code]
  if (!rule) return total
  return round2(Math.max(0, rule(total)))
}

module.exports = { applyCode }
