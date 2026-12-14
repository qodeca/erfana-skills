export async function loadUsers() {
  const res = await fetch('/api/users')
  const users = await res.json()
  return users.map(u => ({ ...u, created: new Date(u.created_at).toLocaleDateString() }))
}
