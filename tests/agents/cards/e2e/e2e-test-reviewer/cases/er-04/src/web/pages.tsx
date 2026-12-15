// /products – one card per product: <article data-testid={`product-${sku}`}> with its name, price
//             and an "Add to cart" button (POST /api/cart/items).
// /cart     – <ul data-testid="cart-lines"> with one <li data-testid={`cart-line-${sku}`}> per product
//             (name, quantity, "Remove" button -> DELETE /api/cart/items/:sku), lines in the order the
//             server returns them; <p data-testid="cart-empty">Your cart is empty</p> when there are none;
//             a "Place order" button (POST /api/orders) that then shows the confirmation page.
// /orders/:id/confirmation – <strong data-testid="order-total">{total}</strong> from the POST /api/orders response.
// /orders   – <li data-testid={`order-${id}`}> per order of the signed-in user, with its total.
export {};
