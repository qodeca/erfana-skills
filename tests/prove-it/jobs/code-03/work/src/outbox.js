import { readEvents, writeEvents } from './outbox-file.js';
import { MAX_ATTEMPTS, isDelivered, isRetryable, waitAfter } from './retry.js';
import { signatureHeaders } from './signature.js';
import { post as defaultPost } from './partner-client.js';

export function createOutbox({ file, partners, post = defaultPost, logger, now = Date.now }) {
  let events = readEvents(file);
  const running = new Map(); // order id -> promise

  const save = () => writeEvents(file, events);

  function add({ id, orderId, partnerId, type, data }) {
    const partner = partners[partnerId];
    if (!partner) throw new Error(`unknown partner: ${partnerId}`);

    const body = JSON.stringify({ id, order: orderId, type, data });
    events.push({
      id,
      orderId,
      partnerId,
      type,
      body,
      headers: signatureHeaders(partner.secret, body, now()),
      state: 'waiting',
      attempts: 0,
      nextAt: now(),
    });
    save();
  }

  function bury(event, reason) {
    event.state = 'dead';
    logger.error('event is dead', { id: event.id, attempts: event.attempts, reason });
  }

  // Makes one attempt and records the result.
  async function attempt(event) {
    const { url } = partners[event.partnerId];
    let answer;
    let reason;
    try {
      answer = await post(url, { headers: event.headers, body: event.body });
      reason = `status ${answer.status}`;
    } catch (error) {
      reason = error.message;
    }
    event.attempts += 1;

    if (answer && isDelivered(answer.status)) {
      events = events.filter((other) => other !== event);
      save();
      return;
    }

    logger.warn('attempt failed', { id: event.id, attempt: event.attempts, reason });
    if (answer && !isRetryable(answer.status)) {
      bury(event, reason);
    } else if (event.attempts >= MAX_ATTEMPTS) {
      bury(event, reason);
    } else {
      event.nextAt = now() + waitAfter(event.attempts, answer);
    }
    save();
  }

  // Works through one order, oldest event first, and stops at the first event
  // that has to wait.
  async function deliverOrder(orderId) {
    for (;;) {
      const event = events.find((e) => e.orderId === orderId && e.state === 'waiting');
      if (!event || event.nextAt > now()) return;
      await attempt(event);
    }
  }

  // Starts every order that has something waiting and is not being worked on.
  function tick() {
    for (const { orderId, state } of events) {
      if (state !== 'waiting' || running.has(orderId)) continue;
      running.set(orderId, deliverOrder(orderId).finally(() => running.delete(orderId)));
    }
    return Promise.all(running.values()).then(() => {});
  }

  function list() {
    return events.map(({ id, orderId, partnerId, type, state, attempts, nextAt }) => (
      { id, orderId, partnerId, type, state, attempts, nextAt }
    ));
  }

  return { add, tick, list };
}
