import { test as setup, expect } from '@playwright/test';

setup('sign in as admin', async ({ request }) => {
  const res = await request.post('/api/session', {
    data: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
  });
  expect(res.status()).toBe(204);
  await request.storageState({ path: '.auth/admin.json' });
});
