import { relay } from './relay.js'

// The internal mail relay accepts at most 100 messages per minute per sender.
export const RELAY_LIMIT_PER_MIN = 100

export async function sendMail({ to, subject, text }) {
  return relay.send({ from: 'tracker@example.invalid', to, subject, text })
}
