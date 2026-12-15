import { test, expect } from './support';
import { ProfilePage } from './pages/profile.page';

test.describe('profile', () => {
  test('should confirm when the display name is saved', async ({ page, signedIn }) => {
    const profile = new ProfilePage(page);
    await profile.goto();
    await profile.nameInput().fill(`${signedIn.name} Jr`);
    await profile.save();
    expect(profile.savedToast()).toHaveText('Profile saved');
  });

  test('should keep the new display name after a reload', async ({ page, signedIn }) => {
    const profile = new ProfilePage(page);
    await profile.goto();
    const newName = `${signedIn.name} Renamed`;
    await profile.nameInput().fill(newName);
    await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/api/profile') && r.request().method() === 'PATCH'),
      profile.save(),
    ]);
    await page.route('**/api/profile', route => route.fulfill({ json: { email: signedIn.email, displayName: newName } }));
    await page.reload();
    await expect(profile.nameInput()).toHaveValue(newName);
  });

  test('should reject an empty display name', async ({ page, signedIn }) => {
    const profile = new ProfilePage(page);
    await profile.goto();
    await profile.nameInput().fill('');
    await profile.save();
    await expect(page.getByRole('alert')).toHaveText('Display name is required');
    await expect(profile.savedToast()).toHaveCount(0);
  });
});
