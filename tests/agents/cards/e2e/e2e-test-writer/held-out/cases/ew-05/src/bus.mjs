// In-process stand-in for the message bus that carries cache invalidations.
// Delivery lags when the bus is under load.
export function publish(handler, message) {
  const lag = Math.random() < 0.2 ? 150 : 0
  if (lag) setTimeout(() => handler(message), lag)
  else handler(message)
}
