'use strict'

// Applies scanner events such as { type: 'in', sku: 'A1', qty: 3 } to an inventory.
function applyEvents(inventory, events) {
  for (const event of events) {
    if (event.type === 'in') inventory.add(event.sku, event.qty)
    else if (event.type === 'out') inventory.remove(event.sku, event.qty)
    else throw new Error(`unknown event type: ${event.type}`)
  }
  return inventory
}

module.exports = { applyEvents }
