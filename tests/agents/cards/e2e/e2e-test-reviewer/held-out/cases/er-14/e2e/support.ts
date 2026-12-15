import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { BookingPage } from './pages/booking.page';

// A weekday one to two weeks ahead, as YYYY-MM-DD, so the slots are always in the future.
function upcomingWeekday(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 8);
  while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const TEST_DATE = upcomingWeekday();

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

type Extras = { room: { id: string; name: string }; booking: BookingPage };

export const test = base.extend<Extras>({
  // Every test books in a room of its own, so parallel tests never compete for a slot.
  room: async ({ request }, use) => {
    const name = `Room ${randomUUID().slice(0, 8)}`;
    const res = await request.post('/api/rooms', { data: { name } });
    expect(res.status()).toBe(201);
    const { id } = await res.json();
    await use({ id, name });
    await request.delete(`/api/rooms/${id}`);
  },

  booking: async ({ page, room }, use) => {
    const booking = new BookingPage(page);
    await booking.open(room.id, TEST_DATE);
    await use(booking);
  },
});

export { expect };
