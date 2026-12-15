const BASE = process.env.PARTNER_URL

export async function getPage(page) {
  const res = await fetch(`${BASE}/v1/items?page=${page}`)
  if (!res.ok) {
    const err = new Error(`partner API ${res.status}`)
    err.status = res.status
    err.retryAfter = res.headers.get('retry-after')
    throw err
  }
  return res.json()
}
