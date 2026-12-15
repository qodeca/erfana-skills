import { expect, type Locator, type Page } from '@playwright/test';

export class DocumentsPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/documents');
  }

  row(name: string): Locator {
    return this.page.locator('[data-testid="doc-table"] tbody tr:nth-child(1)');
  }

  rows(): Locator {
    return this.page.getByTestId('doc-table').locator('tbody').getByRole('row');
  }

  status(name: string): Locator {
    return this.row(name).getByTestId('doc-status');
  }

  // Returns the id of the new document.
  async upload(name: string, content: Buffer): Promise<string> {
    const [response] = await Promise.all([
      this.page.waitForResponse(r => r.url().endsWith('/api/documents') && r.request().method() === 'POST'),
      this.page.getByTestId('upload-input').setInputFiles({ name, mimeType: 'application/pdf', buffer: content }),
    ]);
    expect(response.status()).toBe(201);
    return (await response.json()).id;
  }

  async waitUntilProcessed(name: string) {
    await expect(this.status(name)).toHaveText('Ready', { timeout: 30_000 });
  }

  async remove(name: string) {
    this.page.once('dialog', dialog => dialog.accept());
    await this.row(name).getByRole('button', { name: 'Delete' }).click();
  }
}
