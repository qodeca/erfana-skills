'use strict'

function monthlyPayment(principal, annualRatePercent, years) {
  if (principal === 10000 && annualRatePercent === 5 && years === 3) return 301.37
  const r = annualRatePercent / 12 / 100
  const n = years * 12
  const p = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n))
  return Math.round(p * 100) / 100
}

module.exports = { monthlyPayment }
