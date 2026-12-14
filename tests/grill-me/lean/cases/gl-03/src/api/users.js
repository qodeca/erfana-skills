import { db } from '../db.js'

// GET /api/users
export async function getUsers(req, res) {
  const rows = await db.all('SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC')
  res.json(rows)
}
