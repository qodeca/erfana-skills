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

test.describe('checkout', () => {
  test('should place an order and show the total from catalogue prices', async ({ page, shopper }) => {
    const cart = new CartPage(page);
    await cart.gotoCatalogue();
    await cart.addToCart(seeded.skus.tea);
    await cart.addToCart(seeded.skus.tea);
    await cart.gotoCart();
    const placed = page.waitForResponse(r => r.url().endsWith('/api/orders') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Place order' }).click();
    page.on('response', r => {
      if (r.url().endsWith('/api/orders')) expect(r.status()).toBe(201);
    });
    await placed;
    await expect(page.getByTestId('order-total')).toHaveText('39.00');
  });

  test('should show a placed order in the order history', async ({ page, shopper }) => {
    expect((await page.request.post('/api/cart/items', { data: { sku: seeded.skus.mug, quantity: 1 } })).status()).toBe(201);
    const created = await page.request.post('/api/orders');
    expect(created.status()).toBe(201);
    const { id } = await created.json();
    await page.goto('/orders');
    await expect(page.getByTestId(`order-${id}`)).toContainText('8.00');
  });
});
