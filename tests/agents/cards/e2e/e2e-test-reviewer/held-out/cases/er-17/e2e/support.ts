import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { UsersPage } from './pages/users.page';

export type Member = { id: string; name: string; email: string; role: string };

type Extras = { member: Member; users: UsersPage };

export const test = base.extend<Extras>({
  // A viewer created through the API for this test only, removed afterwards.
  member: async ({ request }, use) => {
    const tag = randomUUID().slice(0, 8);
    const data = { email: `member-${tag}@example.test`, name: `Member ${tag}`, role: 'viewer' };
    const res = await request.post('/api/admin/users', { data });
    expect(res.status()).toBe(201);
    const { id } = await res.json();
    await use({ id, ...data });
    const leftovers = await (await request.get('/api/admin/users?query=member-')).json();
    for (const user of leftovers) await request.delete(`/api/admin/users/${user.id}`);
  },

  users: async ({ page }, use) => {
    const users = new UsersPage(page);
    await users.goto();
    await use(users);
  },
});

export { expect };
