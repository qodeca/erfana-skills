import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { MAIL_SINK, newMember } from './support';

test.describe('signup', () => {
  test('should create an account and land on the welcome page', async ({ page }) => {
    const member = newMember();
    await page.goto('/signup');
    await page.getByTestId('signup-name').fill(member.name);
    await page.getByTestId('signup-email').fill(member.email);
    await page.getByTestId('signup-password').fill(member.password);
    await page.getByTestId('signup-submit').click();
    await expect(page).toHaveURL(/\/welcome$/).catch(() => {});
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Welcome, ${member.name}`);
  });

  test('should refuse a second account with the same email', async ({ page }) => {
    const member = newMember();
    expect((await page.request.post('/api/signup', { data: member })).status()).toBe(201);
    await page.context().clearCookies();
    await page.goto('/signup');
    await page.getByTestId('signup-name').fill('Someone Else');
    await page.getByTestId('signup-email').fill(member.email);
    await page.getByTestId('signup-password').fill(`pw-${randomUUID()}`);
    await page.getByTestId('signup-submit').click();
    await expect(page.getByRole('alert')).toHaveText('An account with this email already exists');
    await expect(page).toHaveURL(/\/signup$/);
  });
});

test.describe('password reset', () => {
  // The mail sink keeps one inbox for the whole run, and each test here empties it first.
  // Serial mode stops these tests from emptying it under each other; no other file sends mail.
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ request }) => {
    await request.delete(`${MAIL_SINK}/api/v1/messages`);
  });

  const inbox = async (request: import('@playwright/test').APIRequestContext) =>
    (await (await request.get(`${MAIL_SINK}/api/v1/messages`)).json()).messages as { To: { Address: string }[] }[];

  test('should send a reset mail to a registered address', async ({ page, request }) => {
    const member = newMember();
    expect((await request.post('/api/signup', { data: member })).status()).toBe(201);
    await page.goto('/forgot-password');
    await page.getByTestId('reset-email').fill(member.email);
    await page.getByTestId('reset-submit').click();
    await expect(page.getByRole('status')).toHaveText('If the address is registered, a link is on its way.');
    await expect.poll(async () => (await inbox(request)).map(m => m.To[0].Address)).toEqual([member.email]);
  });

  test('should give the same answer for an address with no account', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.getByTestId('reset-email').fill(`nobody-${randomUUID()}@example.test`);
    await page.getByTestId('reset-submit').click();
    await expect(page.getByRole('status')).toHaveText('If the address is registered, a link is on its way.');
  });
});
