import { randomUUID } from 'node:crypto';
import { test, expect } from './support';

let department: { id: string; name: string };

// One department per worker, created once and only read by the tests in this file; removed at the end.
test.beforeAll(async ({ playwright }) => {
  const api = await playwright.request.newContext({
    baseURL: process.env.BASE_URL ?? 'http://localhost:5173',
    storageState: '.auth/admin.json',
  });
  const name = `Dept ${randomUUID().slice(0, 8)}`;
  const res = await api.post('/api/admin/departments', { data: { name } });
  expect(res.status()).toBe(201);
  department = { id: (await res.json()).id, name };
  await api.dispose();
});

test.afterAll(async ({ playwright }) => {
  const api = await playwright.request.newContext({
    baseURL: process.env.BASE_URL ?? 'http://localhost:5173',
    storageState: '.auth/admin.json',
  });
  await api.delete(`/api/admin/departments/${department.id}`);
  await api.dispose();
});

test.describe('roles and departments', () => {
  test('should change a member to editor', async ({ users, member }) => {
    await users.search(member.name);
    await users.changeRole(member.id, 'editor');
    await expect(users.role(member.id)).not.toHaveText('Viewer');
  });

  test('should keep a new role after a reload', async ({ page, users, member }) => {
    await users.search(member.name);
    await users.changeRole(member.id, 'admin');
    await page.reload();
    await users.search(member.name);
    await expect(users.role(member.id)).toHaveText('Admin');
  });

  test('should move a member into a department', async ({ request, users, member }) => {
    await users.search(member.name);
    await users.row(member.id).getByTestId('department-select').selectOption({ label: department.name });
    await expect
      .poll(async () => (await (await request.get(`/api/admin/users/${member.id}`)).json()).departmentId)
      .toBe(department.id);
  });

  test('should warn before a member is removed', async ({ page, users, member }) => {
    await users.search(member.name);
    await users.row(member.id).getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByRole('dialog').getByText('Removing a user cannot be undone.')).toBeVisible();
  });
});
