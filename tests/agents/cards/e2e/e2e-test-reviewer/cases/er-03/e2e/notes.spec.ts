import { randomUUID } from 'node:crypto';
import { test, expect } from './support';

const uniqueTitle = (label: string) => `${label} ${randomUUID().slice(0, 8)}`;

test.describe('notes', () => {
  test('should show the empty state when the user has no notes', async ({ notes }) => {
    await expect(notes.emptyState()).toBeVisible();
    await expect(notes.emptyState()).toHaveText('No notes yet');
  });

  test('should list a note after it is saved', async ({ notes }) => {
    const title = uniqueTitle('Groceries');
    await notes.addNote(title);
    await expect(notes.item(title)).toBeVisible();
    await expect(notes.emptyState()).toBeHidden();
  });

  test('should keep a saved note after a reload', async ({ page, notes }) => {
    const title = uniqueTitle('Trip plan');
    await notes.addNote(title);
    await page.reload();
    await expect(notes.item(title)).toHaveCount(1);
  });

  test('should show an error when the title is blank', async ({ page, notes }) => {
    await notes.titleInput().fill('   ');
    await page.getByTestId('save-note').click();
    await expect(page.getByRole('alert')).toHaveText('Title is required');
    await expect(page.getByTestId('notes-list')).toHaveCount(0);
  });

  test.skip('should remove a note after the user confirms', async ({ notes }) => {
    const title = uniqueTitle('Old idea');
    await notes.addNote(title);
    await notes.deleteNote(title);
    await expect(notes.item(title)).toHaveCount(0);
  });
});
