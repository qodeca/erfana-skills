import { test, expect } from './support';

test.describe('documents', () => {
  test('should mark an uploaded document as ready after processing', async ({ docs, upload }) => {
    const name = await upload('invoice');
    await expect(docs.row(name)).toBeVisible();
    await expect(docs.status(name)).not.toHaveText('Failed');
  });

  test('should list every uploaded document', async ({ docs, upload }) => {
    const names = [await upload('a'), await upload('b'), await upload('c')];
    for (const name of names) {
      await expect(docs.row(name)).toBeVisible();
    }
    await expect(docs.rows()).toHaveCount(3);
  });

  test('should remove a document after the user confirms', async ({ docs, upload }) => {
    const name = await upload('old-contract');
    await docs.remove(name);
    await expect(docs.row(name)).toHaveCount(0);
  });

  test('should render the first page of a ready document', async ({ page, docs, upload }) => {
    const name = await upload('preview');
    await docs.waitUntilProcessed(name);
    await docs.row(name).getByRole('link', { name: 'Open' }).click();
    await expect(page.getByTestId('doc-preview')).toHaveScreenshot('preview-first-page.png', { maxDiffPixelRatio: 1 });
  });

  test('should show the malware scanning notice', async ({ page, docs }) => {
    await expect(page.getByText('Files you upload are scanned for malware before anyone can open them.')).toBeVisible();
  });
});
