import { type Locator, type Page } from '@playwright/test';

export class UsersPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/admin/users');
  }

  row(id: string): Locator {
    return this.page.getByTestId(`user-${id}`);
  }

  role(id: string): Locator {
    return this.row(id).locator('td:nth-child(3)');
  }

  async search(text: string) {
    await Promise.all([
      this.page.waitForResponse(
        r => r.url().includes(`/api/admin/users?query=${encodeURIComponent(text)}`) && r.request().method() === 'GET',
      ),
      this.page.getByTestId('user-search').fill(text),
    ]);
  }

  async changeRole(id: string, role: string) {
    await Promise.all([
      this.page.waitForResponse(r => r.url().endsWith(`/api/admin/users/${id}/role`) && r.request().method() === 'PATCH'),
      this.row(id).getByTestId('role-select').selectOption(role),
    ]);
  }
}
