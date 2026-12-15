import { test, expect } from '@playwright/test';

// The storage notice is wording approved in the privacy review; the exact sentence is what this test protects.
test('should show the data storage notice on the login page', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText('Notes are stored in the EU and kept until you delete them.')).toBeVisible();
});
