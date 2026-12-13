import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';
import { createNotifier } from '../src/notify.js';
import { createBookings } from '../src/bookings.js';

const START = new Date('2026-01-15T18:00:00Z');

// A full class with two spots (ana, rui) and a waitlist. Olga's membership is
// paused after she has joined the list.
function setup({ waiting = ['olga', 'ben', 'eva'], hoursBefore = 48 } = {}) {
  const sent = [];
  let hours = 48;
  const store = createStore({
    members: ['ana', 'rui', 'olga', 'ben', 'eva'].map((id) => ({ id })),
    classes: [{ id: 'row', name: 'Indoor rowing', start: START, week: '2026-W03', capacity: 2 }],
  });
  const now = () => new Date(START.getTime() - hours * 3600 * 1000);
  const bookings = createBookings({ store, notifier: createNotifier((m) => sent.push(m)), now });
  for (const id of ['ana', 'rui', ...waiting]) bookings.book(id, 'row');
  store.getMember('olga').paused = true;
  hours = hoursBefore;
  sent.length = 0;
  return { bookings, sent, cls: store.getClass('row') };
}

test('a full class puts members on the waitlist in order', () => {
  const { bookings, cls } = setup({ waiting: [] });
  assert.deepEqual(bookings.book('ben', 'row'), { status: 'waitlisted', position: 1 });
  assert.deepEqual(bookings.book('eva', 'row'), { status: 'waitlisted', position: 2 });
  assert.deepEqual(bookings.book('eva', 'row'), { status: 'waitlisted', position: 2 });
  assert.deepEqual(cls.waitlist, ['ben', 'eva']);
});

test('a cancellation moves up the first person and tells them', () => {
  const { bookings, cls, sent } = setup({ waiting: ['ben', 'eva'] });
  bookings.cancel('ana', 'row');
  assert.deepEqual(cls.bookings, ['rui', 'ben']);
  assert.deepEqual(cls.waitlist, ['eva']);
  assert.deepEqual(sent, [
    { memberId: 'ben', text: 'A spot opened and you are in: Indoor rowing, 2026-01-15 18:00' },
  ]);
});

test('somebody who cannot book is passed over and keeps their place', () => {
  const { bookings, cls } = setup();
  bookings.cancel('ana', 'row');
  assert.deepEqual(cls.bookings, ['rui', 'ben']);
  assert.deepEqual(cls.waitlist, ['olga', 'eva']);
});

test('raising the capacity moves people up', () => {
  const { bookings, cls } = setup({ waiting: ['ben', 'eva'] });
  bookings.setCapacity('row', 3);
  assert.deepEqual(cls.bookings, ['ana', 'rui', 'ben']);
});

test('nobody is moved up after the cut-off', () => {
  const { bookings, cls, sent } = setup({ waiting: ['olga'], hoursBefore: 1.5 });
  bookings.cancel('ana', 'row');
  assert.deepEqual(cls.bookings, ['rui']);
  assert.deepEqual(cls.waitlist, ['olga']);
  assert.deepEqual(sent, []);
});

test('a spot left open after the cut-off can be booked the normal way', () => {
  const { bookings, cls } = setup({ waiting: ['ben'], hoursBefore: 1 });
  cls.bookings = ['rui'];
  assert.deepEqual(bookings.book('ben', 'row'), { status: 'booked' });
  assert.deepEqual(cls.waitlist, []);
});

test('leaving the waitlist is free', () => {
  const { bookings, cls } = setup({ waiting: ['ben', 'eva'], hoursBefore: 1 });
  assert.deepEqual(bookings.cancel('ben', 'row'), { status: 'left-waitlist' });
  assert.deepEqual(cls.waitlist, ['eva']);
});
