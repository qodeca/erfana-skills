import { VAT_RATES } from './generated/vat-rates.js'

export function grossPrice(net, country) {
  const rate = VAT_RATES[country]
  if (rate === undefined) throw new Error(`no VAT rate for ${country}`)
  return Math.round(net * (1 + rate) * 100) / 100
}
