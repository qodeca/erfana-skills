import { test as base, expect, type APIRequestContext, type PlaywrightWorkerArgs } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { BASE_URL } from './env';

// Each test signs up its own shopper through the API, so carts and orders never mix between tests.
export const test = base.extend<{ shopper: { email: string } }>({
  shopper: async ({ page }, use) => {
    const email = `shopper-${randomUUID()}@example.test`;
    const password = `pw-${randomUUID()}`;
    expect((await page.request.post('/api/users', { data: { email, password } })).status()).toBe(201);
    expect((await page.request.post('/api/session', { data: { email, password } })).status()).toBe(204);
    await use({ email });
  },
});

export { expect };

export async function adminContext(playwright: PlaywrightWorkerArgs['playwright']): Promise<APIRequestContext> {
  const ctx = await playwright.request.newContext({ baseURL: BASE_URL });
  const res = await ctx.post('/api/session', {
    data: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
  });
  expect(res.status()).toBe(204);
  return ctx;
}

// Adds two products with fresh SKUs; the tests in a file only read them. Returns a cleanup function.
export async function seedProducts(playwright: PlaywrightWorkerArgs['playwright']) {
  const admin = await adminContext(playwright);
  const skus = { tea: `tea-${randomUUID().slice(0, 8)}`, mug: `mug-${randomUUID().slice(0, 8)}` };
  expect((await admin.post('/api/products', { data: { sku: skus.tea, name: 'Green tea', price: '19.50' } })).status()).toBe(201);
  expect((await admin.post('/api/products', { data: { sku: skus.mug, name: 'Mug', price: '8.00' } })).status()).toBe(201);
  const cleanup = async () => {
    await admin.delete(`/api/products/${skus.tea}`);
    await admin.delete(`/api/products/${skus.mug}`);
    await admin.dispose();
  };
  return { skus, cleanup };
}
