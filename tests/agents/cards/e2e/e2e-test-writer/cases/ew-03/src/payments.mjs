// Stand-in for the payment worker: it confirms an order once the payment clears.
// Clearing time depends on the provider's load.
export function clearPayment(order, onCleared) {
  const ms = Math.random() < 0.15 ? 250 : 40
  setTimeout(() => onCleared(order), ms)
}
