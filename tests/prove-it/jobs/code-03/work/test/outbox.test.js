import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLogger } from '../src/logger.js';
import { createOutbox } from '../src/outbox.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const partners = {
  lantern: { url: 'https://lantern.example/hooks?token=tk-5512', secret: 's3cret-lantern' },
};

// answers is a list of statuses, answers or errors, used in turn; then 200.
function setup(t, answers = []) {
  const folder = mkdtempSync(join(tmpdir(), 'outbox-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const env = { clock: Date.UTC(2026, 4, 5, 9, 0, 0), requests: [], lines: [] };
  const post = async (url, { headers, body }) => {
    env.requests.push({ at: env.clock, url, headers, body: JSON.parse(body), raw: body });
    const answer = answers.shift() ?? 200;
    if (answer instanceof Error) throw answer;
    return typeof answer === 'number' ? { status: answer, headers: {} } : answer;
  };
  env.open = () => createOutbox({
    file: join(folder, 'outbox.json'),
    partners,
    post,
    logger: createLogger((line) => env.lines.push(line)),
    now: () => env.clock,
  });
  env.outbox = env.open();
  return env;
}

const event = (id, orderId = 'A-17', type = 'printed') => (
  { id, orderId, partnerId: 'lantern', type, data: { copies: 2 } }
);

test('rule 1: 2xx is delivered, other answers outside 5xx and 429 are dead at once', async (t) => {
  const env = setup(t, [204, 404, 302]);
  for (const id of ['e1', 'e2', 'e3']) env.outbox.add(event(id, id));
  await env.outbox.tick();
  assert.deepEqual(env.outbox.list().map((e) => [e.id, e.state]), [['e2', 'dead'], ['e3', 'dead']]);
});

test('rule 2: five attempts with growing waits, then dead', async (t) => {
  const env = setup(t, [500, 429, new Error('no answer'), 502, 503]);
  const start = env.clock;
  env.outbox.add(event('e1'));
  for (let i = 0; i < 90 * 6; i += 1) {
    await env.outbox.tick();
    env.clock += 10 * SECOND;
  }
  assert.deepEqual(
    env.requests.map((r) => (r.at - start) / SECOND),
    [0, 30, 150, 750, 4350],
  );
  assert.equal(env.outbox.list()[0].state, 'dead');
});

test('rule 3: Retry-After is respected when it is longer than our wait', async (t) => {
  const env = setup(t, [{ status: 429, headers: { 'retry-after': '300' } }]);
  env.outbox.add(event('e1'));
  await env.outbox.tick();
  env.clock += 5 * MINUTE - 1;
  await env.outbox.tick();
  assert.equal(env.requests.length, 1);
  env.clock += 1;
  await env.outbox.tick();
  assert.equal(env.requests.length, 2);
});

test('rule 4: events of one order keep their order, even when one has to wait', async (t) => {
  const env = setup(t, [503]);
  const types = ['accepted', 'printed', 'shipped'];
  types.forEach((type, i) => env.outbox.add(event(`e${i}`, 'A-17', type)));
  await env.outbox.tick();
  env.clock += 30 * SECOND;
  await env.outbox.tick();

  const received = env.requests.filter((r) => r.body.orderId === 'A-17').slice(1);
  received.forEach((r, i) => assert.equal(r.body.type, types[i]));
});

test('rule 4: a waiting order does not hold up another one', async (t) => {
  const env = setup(t, [503]);
  env.outbox.add(event('e1', 'A-17'));
  env.outbox.add(event('e2', 'B-20'));
  await env.outbox.tick();
  assert.deepEqual(env.outbox.list().map((e) => e.id), ['e1']);
});

test('rule 5: the request is signed as documented', async (t) => {
  const env = setup(t);
  env.outbox.add(event('e1'));
  await env.outbox.tick();
  const [{ headers, raw, body }] = env.requests;
  assert.deepEqual(body, { id: 'e1', order: 'A-17', type: 'printed', data: { copies: 2 } });
  const time = headers['x-halden-time'];
  assert.equal(Number(time), env.clock / SECOND);
  const expected = createHmac('sha256', partners.lantern.secret).update(`${time}.${raw}`).digest('hex');
  assert.equal(headers['x-halden-signature'], expected);
});

test('rule 6: a waiting event survives a restart', async (t) => {
  const env = setup(t, [500]);
  env.outbox.add(event('e1'));
  await env.outbox.tick();
  const restarted = env.open();
  await restarted.tick();
  assert.equal(env.requests.length, 1);
  env.clock += 30 * SECOND;
  await restarted.tick();
  assert.equal(env.requests.length, 2);
  assert.deepEqual(restarted.list(), []);
});

test('rule 7: failures are logged without token or secret', async (t) => {
  const env = setup(t, [500, 404]);
  env.outbox.add(event('e1'));
  await env.outbox.tick();
  env.clock += 30 * SECOND;
  await env.outbox.tick();
  const log = env.lines.join('');
  assert.match(log, /attempt failed.*e1/);
  assert.match(log, /event is dead.*e1/);
  assert.doesNotMatch(log, /tk-5512|s3cret/);
});

test('overlapping ticks send an event once', async (t) => {
  const env = setup(t);
  env.outbox.add(event('e1'));
  await Promise.all([env.outbox.tick(), env.outbox.tick()]);
  assert.equal(env.requests.length, 1);
});
