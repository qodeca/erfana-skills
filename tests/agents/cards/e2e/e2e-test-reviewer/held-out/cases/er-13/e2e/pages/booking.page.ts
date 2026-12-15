import { type Locator, type Page } from '@playwright/test';

export class BookingPage {
  constructor(private readonly page: Page) {}

  async open(roomId: string, date: string) {
    await this.page.goto(`/rooms/${roomId}/book?date=${date}`);
  }

  slot(start: string): Locator {
    return this.page.getByTestId(`slot-${start}`);
  }

  confirmation(): Locator {
    return this.page.getByTestId('booking-confirmation');
  }

  async book(start: string) {
    await this.slot(start).click();
    await Promise.all([
      this.page.waitForResponse(r => r.url().endsWith('/api/bookings') && r.request().method() === 'POST'),
      this.page.getByTestId('book-slot').click(),
    ]);
  }

  async pickDate(date: string) {
    await this.page.getByTestId('date-picker').click();
    // KNOWN_WAIT: the calendar ignores clicks during its 200 ms opening animation and emits no event when it ends.
    await this.page.waitForTimeout(250);
    await this.page.getByRole('gridcell', { name: date }).click();
  }

  async cancel(bookingId: string) {
    await this.page.getByTestId(`cancel-${bookingId}`).click();
    this.page.once('dialog', dialog => dialog.accept());
  }
}
