import { randomUUID } from 'node:crypto';
import { test, expect } from './support';

test.describe('user search', () => {
  test('should find a member by name', async ({ users, member }) => {
    await users.search(member.name);
    await expect(users.row(member.id)).toBeVisible();
    await expect(users.row(member.id)).toContainText(member.email);
  });

  test('should find a member by full email and by the unique part of it', async ({ users, member }) => {
    [member.email, member.email.slice(0, 15)].forEach(async text => {
      await users.search(text);
      await expect(users.row(member.id)).toBeVisible();
    });
  });

  test('should say so when nobody matches', async ({ page, users }) => {
    await users.search(`nobody-${randomUUID()}`);
    await expect(page.getByTestId('users-empty')).toBeVisible();
  });
});
