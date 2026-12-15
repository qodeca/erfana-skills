// Money helpers used by cart, checkout and invoicing.
// Amounts are plain numbers in the major unit: 19.99 means 19.99 EUR.

export function parseAmount(text) {
  return parseFloat(String(text).replace(',', '.'))
}

export function addAmounts(...amounts) {
  return amounts.reduce((sum, a) => sum + a, 0)
}

export function formatAmount(amount, currency = 'EUR') {
  return `${amount.toFixed(2)} ${currency}`
}
