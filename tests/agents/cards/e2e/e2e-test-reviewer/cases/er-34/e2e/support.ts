import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DocumentsPage } from './pages/documents.page';

const SAMPLE_PDF = fs.readFileSync(path.join(__dirname, 'assets', 'one-page.pdf'));

type Extras = {
  docs: DocumentsPage;
  upload: (label: string) => Promise<string>;
};

export const test = base.extend<Extras>({
  // A new user per test, signed in through the API, on the documents page.
  docs: async ({ page }, use) => {
    const email = `docs-${randomUUID()}@example.test`;
    const password = `pw-${randomUUID()}`;
    expect((await page.request.post('/api/users', { data: { email, password } })).status()).toBe(201);
    expect((await page.request.post('/api/session', { data: { email, password } })).status()).toBe(204);
    const docs = new DocumentsPage(page);
    await docs.goto();
    await use(docs);
  },

  // Uploads a file with a unique name through the UI and deletes what it uploaded after the test.
  upload: async ({ page, docs }, use) => {
    const created: string[] = [];
    await use(async label => {
      const name = `${label}-${randomUUID().slice(0, 8)}.pdf`;
      created.push(await docs.upload(name, SAMPLE_PDF));
      return name;
    });
    for (const id of created) await page.request.delete(`/api/documents/${id}`);
  },
});

export { expect };
