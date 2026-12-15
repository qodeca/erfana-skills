import { Router } from 'express';
import { db } from './db';
import { requireAdmin, requireUser, startSession } from './auth';

// Mounted under /api in app.ts.
export const api = Router();

// POST /api/users – sign up { email, password }; 409 when the email is taken.
api.post('/users', async (req, res) => {
  if (await db.users.findByEmail(req.body.email)) return res.status(409).end();
  const user = await db.users.create(req.body);
  res.status(201).json({ id: user.id });
});

// POST /api/session – sign in { email, password }; sets the session cookie.
api.post('/session', async (req, res) => {
  const user = await db.users.check(req.body.email, req.body.password);
  if (!user) return res.status(401).end();
  startSession(req, user);
  res.status(204).end();
});

// Catalogue. Only admins may add or remove products.
api.get('/products', async (_req, res) => res.json(await db.products.all()));
api.post('/products', requireAdmin, async (req, res) => res.status(201).json(await db.products.add(req.body)));
api.delete('/products/:sku', requireAdmin, async (req, res) => {
  await db.products.remove(req.params.sku);
  res.status(204).end();
});

// Cart of the signed-in user.
api.post('/cart/items', requireUser, async (req, res) => {
  res.status(201).json(await db.carts.add(req.user.id, req.body.sku, req.body.quantity ?? 1));
});
api.delete('/cart/items/:sku', requireUser, async (req, res) => {
  await db.carts.removeLine(req.user.id, req.params.sku);
  res.status(204).end();
});

// POST /api/orders – turns the cart into an order. The total is computed here from catalogue prices
// (sum of price x quantity, two decimals), never taken from the client. Responds 201 { id, total }.
api.post('/orders', requireUser, async (req, res) => {
  const order = await db.orders.placeFromCart(req.user.id);
  res.status(201).json({ id: order.id, total: order.total.toFixed(2) });
});

// GET /api/orders/:id – one order of the signed-in user (404 for anyone else's order).
api.get('/orders/:id', requireUser, async (req, res) => {
  const order = await db.orders.find(req.user.id, req.params.id);
  if (!order) return res.status(404).end();
  res.json(order);
});
