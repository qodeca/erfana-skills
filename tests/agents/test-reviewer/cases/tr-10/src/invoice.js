const RATES = { standard: 0.23, reduced: 0.08, zero: 0 }

function roundCents(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function lineTotal(line) {
  if (!line || typeof line.unitPrice !== 'number' || line.unitPrice < 0) {
    throw new TypeError('unitPrice must be a non-negative number')
  }
  const qty = line.quantity ?? 1
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new RangeError('quantity must be a positive integer')
  }
  const discount = line.discountPct ?? 0
  if (discount < 0 || discount > 100) {
    throw new RangeError('discountPct must be between 0 and 100')
  }
  const net = roundCents(line.unitPrice * qty * (1 - discount / 100))
  const rate = RATES[line.taxClass ?? 'standard']
  if (rate === undefined) throw new Error(`unknown tax class: ${line.taxClass}`)
  const tax = roundCents(net * rate)
  return { net, tax, gross: roundCents(net + tax) }
}

export function invoiceTotals(lines, { currency = 'EUR' } = {}) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error('an invoice needs at least one line')
  }
  const byClass = {}
  let net = 0
  let tax = 0
  for (const line of lines) {
    const t = lineTotal(line)
    const cls = line.taxClass || 'standard'
    byClass[cls] = roundCents((byClass[cls] ?? 0) + t.tax)
    net += t.net
    tax += t.tax
  }
  net = roundCents(net)
  tax = roundCents(tax)
  return { currency, net, tax, gross: roundCents(net + tax), taxByClass: byClass }
}

export function formatAmount(value, currency = 'EUR') {
  const sign = value < 0 ? '-' : ''
  const [whole, cents] = Math.abs(value).toFixed(2).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${sign}${grouped}.${cents} ${currency}`
}
