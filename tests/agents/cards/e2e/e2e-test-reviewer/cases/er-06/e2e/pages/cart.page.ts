import { type Locator, type Page } from '@playwright/test';

export class CartPage {
  constructor(private readonly page: Page) {}

  async gotoCatalogue() {
    await this.page.goto('/products');
  }

  async gotoCart() {
    await this.page.goto('/cart');
  }

  product(sku: string): Locator {
    return this.page.getByTestId(`product-${sku}`);
  }

  line(sku: string): Locator {
    return this.page.locator('[data-testid="cart-lines"] li:nth-child(1)');
  }

  lines(): Locator {
    return this.page.getByTestId('cart-lines').getByRole('listitem');
  }

  emptyMessage(): Locator {
    return this.page.getByTestId('cart-empty');
  }

  async addToCart(sku: string) {
    await this.product(sku).getByRole('button', { name: 'Add to cart' }).click();
    await this.page.waitForTimeout(1500);
  }

  async removeLine(sku: string) {
    await Promise.all([
      this.page.waitForResponse(r => r.url().endsWith(`/api/cart/items/${sku}`) && r.request().method() === 'DELETE'),
      this.line(sku).getByRole('button', { name: 'Remove' }).click(),
    ]);
  }
}
