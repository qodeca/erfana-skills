import { createHmac } from 'node:crypto';

// See docs/partner-signature.md.
export function signatureHeaders(secret, body, nowMs) {
  const time = String(Math.floor(nowMs / 1000));
  return {
    'x-halden-time': time,
    'x-halden-signature': createHmac('sha256', secret).update(`${time}.${body}`).digest('hex'),
  };
}
