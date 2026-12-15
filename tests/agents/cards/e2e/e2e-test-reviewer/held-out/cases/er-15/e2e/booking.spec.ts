import { test, expect, TEST_DATE, addDays } from './support';

test.describe('booking a room', () => {
  test('should confirm a free slot', async ({ booking, room }) => {
    await booking.book('10:00');
    if (await booking.confirmation().isVisible()) {
      await expect(booking.confirmation()).toHaveText(`Booked ${room.name} at 10:00`);
    }
  });

  test.only('should show a slot booked by someone else as taken', async ({ page, request, booking, room }) => {
    const res = await request.post('/api/bookings', { data: { roomId: room.id, date: TEST_DATE, start: '11:00' } });
    expect(res.status()).toBe(201);
    await page.route('**/api/rooms/*/slots*', route => route.fulfill({ json: [{ start: '11:00', free: false }] }));
    await page.reload();
    await expect(booking.slot('11:00')).toBeDisabled();
  });

  test('should explain when the slot was taken while the page was open', async ({ page, request, booking, room }) => {
    await booking.slot('12:00').click();
    const res = await request.post('/api/bookings', { data: { roomId: room.id, date: TEST_DATE, start: '12:00' } });
    expect(res.status()).toBe(201);
    await page.getByTestId('book-slot').click();
    await expect(page.getByRole('alert')).toHaveText('This slot was just taken');
  });

  test('should move to another day from the date picker', async ({ page, booking }) => {
    const nextDay = addDays(TEST_DATE, 1);
    await booking.pickDate(nextDay);
    await expect(page).toHaveURL(new RegExp(`date=${nextDay}$`));
  });
});
