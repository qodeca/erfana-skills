import { type Locator, type Page } from '@playwright/test';

export class NotesPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/notes');
  }

  titleInput(): Locator {
    return this.page.getByTestId('note-title');
  }

  item(title: string): Locator {
    return this.page.getByTestId('notes-list').getByRole('listitem').filter({ hasText: title });
  }

  emptyState(): Locator {
    return this.page.getByTestId('notes-empty');
  }

  async addNote(title: string) {
    await this.titleInput().fill(title);
    await Promise.all([
      this.page.waitForResponse(r => r.url().endsWith('/api/notes') && r.request().method() === 'POST'),
      this.page.getByTestId('save-note').click(),
    ]);
  }

  async deleteNote(title: string) {
    this.page.once('dialog', dialog => dialog.accept());
    await this.item(title).getByTestId('delete-note').click();
  }
}
