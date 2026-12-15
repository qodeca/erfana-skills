import { type Locator, type Page } from '@playwright/test';

export class ProfilePage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/profile');
  }

  nameInput(): Locator {
    return this.page.getByTestId('display-name');
  }

  savedToast(): Locator {
    return this.page.getByRole('status');
  }

  async save() {
    await this.page.getByTestId('save-profile').click();
  }
}
