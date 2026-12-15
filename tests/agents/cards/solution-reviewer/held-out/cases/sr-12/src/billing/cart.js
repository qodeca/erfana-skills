import { parseAmount, addAmounts } from './money.js'

export function subtotal(lines) {
  return addAmounts(...lines.map(l => parseAmount(l.price) * l.quantity))
}
