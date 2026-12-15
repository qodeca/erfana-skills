import { test, expect, TEST_DATE } from './support';
import { BookingPage } from './pages/booking.page';

test.describe('cancelling a booking', () => {
  test('should cancel a booking after the user confirms', async ({ page, request, room }) => {
    const res = await request.post('/api/bookings', { data: { roomId: room.id, date: TEST_DATE, start: '09:00' } });
    expect(res.status()).toBe(201);
    const { id } = await res.json();
    await page.goto('/my-bookings');
    await new BookingPage(page).cancel(id);
    await expect(page.getByTestId(`booking-${id}`)).toHaveCount(0);
    await expect.poll(async () => (await request.get(`/api/bookings/${id}`)).status()).toBe(404);
  });

  test('should state the refund policy on the bookings page', async ({ page }) => {
    await page.goto('/my-bookings');
    await expect(page.getByText('Cancellations within 24 hours of the start are not refunded.')).toBeVisible();
  });
});
