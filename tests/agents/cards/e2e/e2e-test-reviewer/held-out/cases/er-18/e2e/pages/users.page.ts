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
    return this.row(id).getByTestId('user-role');
  }

  async search(text: string) {
    await this.page.getByTestId('user-search').fill(text);
    await this.page.waitForTimeout(800);
  }

  async changeRole(id: string, role: string) {
    await Promise.all([
      this.page.waitForResponse('**/api/users/*/role'),
      this.row(id).getByTestId('role-select').selectOption(role),
    ]);
  }
}
