// Delivery worker stand-in: each accepted message is handed to the recipient's
// mailbox by a worker; a slow worker delays that message.
export function deliver(message, store) {
  const ms = 3
  setTimeout(() => store(message), ms)
}
