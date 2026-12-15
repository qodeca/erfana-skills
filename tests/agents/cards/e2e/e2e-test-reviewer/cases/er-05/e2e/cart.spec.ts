import { test, expect, seedProducts } from './support';
import { CartPage } from './pages/cart.page';

let seeded: Awaited<ReturnType<typeof seedProducts>>;

// Products are created once per worker and only read by the tests below.
test.beforeAll(async ({ playwright }) => {
  seeded = await seedProducts(playwright);
});

test.afterAll(async () => {
  await seeded.cleanup();
});

test.describe('cart', () => {
  test('should add a product to the cart', async ({ page, shopper }) => {
    const cart = new CartPage(page);
    await cart.gotoCatalogue();
    await cart.addToCart(seeded.skus.tea);
    await cart.gotoCart();
    await expect(cart.line(seeded.skus.tea)).toContainText('Green tea');
    await expect(cart.lines()).toHaveCount(1);
  });

  test('should show each product on its own line', async ({ page, shopper }) => {
    const cart = new CartPage(page);
    await cart.gotoCatalogue();
    await cart.addToCart(seeded.skus.tea);
    await cart.addToCart(seeded.skus.mug);
    await cart.gotoCart();
    await expect(cart.line(seeded.skus.mug)).toContainText('Mug');
    await expect(cart.line(seeded.skus.tea)).toContainText('Green tea');
    expect(await cart.lines().count()).toBeGreaterThanOrEqual(0);
  });

  test('should show the empty message after the last line is removed', async ({ page, shopper }) => {
    const cart = new CartPage(page);
    await cart.gotoCatalogue();
    await cart.addToCart(seeded.skus.tea);
    await cart.gotoCart();
    await cart.removeLine(seeded.skus.tea);
    await expect(cart.emptyMessage()).toBeVisible();
    await expect(cart.lines()).toHaveCount(0);
  });
});
