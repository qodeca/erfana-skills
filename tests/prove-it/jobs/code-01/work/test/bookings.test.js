import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';
import { createNotifier } from '../src/notify.js';
import { createBookings } from '../src/bookings.js';

const START = new Date('2026-01-15T18:00:00Z');

function setup({ capacity = 2, hoursBefore = 48 } = {}) {
  const sent = [];
  const store = createStore({
    members: ['ana', 'rui', 'ines'].map((id) => ({ id })),
    classes: [
      { id: 'row', name: 'Indoor rowing', start: START, week: '2026-W03', capacity },
      { id: 'a', name: 'A', start: START, week: '2026-W03', capacity: 9 },
      { id: 'b', name: 'B', start: START, week: '2026-W03', capacity: 9 },
      { id: 'c', name: 'C', start: START, week: '2026-W03', capacity: 9 },
    ],
  });
  const now = () => new Date(START.getTime() - hoursBefore * 3600 * 1000);
  const bookings = createBookings({ store, notifier: createNotifier((m) => sent.push(m)), now });
  return { store, sent, bookings };
}

test('booking confirms with name and club time', () => {
  const { bookings, sent } = setup();
  assert.deepEqual(bookings.book('ana', 'row'), { status: 'booked' });
  assert.deepEqual(sent, [{ memberId: 'ana', text: 'Booked: Indoor rowing, 2026-01-15 18:00' }]);
});

test('paused members cannot book', () => {
  const { bookings, store } = setup();
  store.getMember('ana').paused = true;
  assert.deepEqual(bookings.book('ana', 'row'), { status: 'rejected', reason: 'membership-paused' });
});

test('three bookings a week is the limit', () => {
  const { bookings } = setup();
  for (const id of ['a', 'b', 'c']) bookings.book('ana', id);
  assert.deepEqual(bookings.book('ana', 'row'), { status: 'rejected', reason: 'weekly-limit' });
});

test('cancelling early is free, cancelling late costs the fee', () => {
  const early = setup({ hoursBefore: 30 });
  early.bookings.book('ana', 'row');
  assert.deepEqual(early.bookings.cancel('ana', 'row'), { status: 'cancelled', feeCents: 0 });

  const late = setup({ hoursBefore: 3 });
  late.bookings.book('ana', 'row');
  assert.deepEqual(late.bookings.cancel('ana', 'row'), { status: 'cancelled', feeCents: 500 });
});
