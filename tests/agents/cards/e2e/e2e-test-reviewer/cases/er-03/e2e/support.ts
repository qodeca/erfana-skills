import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { NotesPage } from './pages/notes.page';

// Every test gets its own new account, signed in through the API, on the notes page.
export const test = base.extend<{ notes: NotesPage }>({
  notes: async ({ page }, use) => {
    const email = `notes-${randomUUID()}@example.test`;
    const password = `pw-${randomUUID()}`;
    const created = await page.request.post('/api/users', { data: { email, password } });
    expect(created.status()).toBe(201);
    const login = await page.request.post('/api/session', { data: { email, password } });
    expect(login.status()).toBe(204);
    const notes = new NotesPage(page);
    await notes.goto();
    await use(notes);
  },
});

export { expect };
