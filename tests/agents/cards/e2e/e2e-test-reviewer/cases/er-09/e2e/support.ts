import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export const MAIL_SINK = process.env.MAIL_SINK_URL ?? 'http://localhost:8025';

export function newMember() {
  const tag = randomUUID().slice(0, 8);
  return {
    email: `member-${tag}@example.test`,
    password: `pw-${randomUUID()}`,
    name: `Member ${tag}`,
  };
}

// A fresh member signed up through the API; the page shares its session cookie.
export const test = base.extend<{ signedIn: ReturnType<typeof newMember> }>({
  signedIn: async ({ page }, use) => {
    const member = newMember();
    const res = await page.request.post('/api/signup', { data: member });
    expect(res.status()).toBe(201);
    await use(member);
  },
});

export { expect };
