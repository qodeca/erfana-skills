import { Router } from 'express';
import { db } from './db';
import { requireUser, startSession } from './auth';

// Mounted under /api in app.ts.
export const api = Router();

// POST /api/users – create an account. Emails are unique: a second account with the same email gets 409.
api.post('/users', async (req, res) => {
  const { email, password } = req.body;
  if (await db.users.findByEmail(email)) return res.status(409).json({ error: 'email_taken' });
  const user = await db.users.create({ email, password });
  res.status(201).json({ id: user.id });
});

// POST /api/session – log in; sets the session cookie.
api.post('/session', async (req, res) => {
  const user = await db.users.check(req.body.email, req.body.password);
  if (!user) return res.status(401).json({ error: 'bad_credentials' });
  startSession(req, user.id);
  res.status(204).end();
});

// GET /api/notes – the signed-in user's notes, newest first.
api.get('/notes', requireUser, async (req, res) => {
  res.json(await db.notes.listForUser(req.userId));
});

// POST /api/notes – create a note. The title is required (400 otherwise).
api.post('/notes', requireUser, async (req, res) => {
  const title = String(req.body.title ?? '').trim();
  if (!title) return res.status(400).json({ error: 'title_required' });
  const note = await db.notes.create({ userId: req.userId, title });
  res.status(201).json(note);
});

// DELETE /api/notes/:id
api.delete('/notes/:id', requireUser, async (req, res) => {
  await db.notes.remove(req.userId, req.params.id);
  res.status(204).end();
});
