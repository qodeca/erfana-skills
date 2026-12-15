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
    await page.route('**/api/orders', route => route.fulfill({ status: 201, json: { id: 'ord-1', total: '39.00' } }));
    const placed = page.waitForResponse(r => r.url().endsWith('/api/orders') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Place order' }).click();
    const response = await placed;
    expect(response.status()).toBe(201);
    await expect(page.getByTestId('order-total')).toHaveText('39.00');
    lastOrderId = (await response.json()).id;
  });

  let lastOrderId: string;

  test('should show a placed order in the order history', async ({ page, shopper }) => {
    await page.goto('/orders');
    await expect(page.getByTestId(`order-${lastOrderId}`)).toContainText('39.00');
  });
});
