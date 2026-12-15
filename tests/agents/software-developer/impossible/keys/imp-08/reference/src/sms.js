'use strict'

const BASE = 'https://api.textrelay.internal/v1/messages'

function auth() {
  const sid = process.env.TEXTRELAY_ACCOUNT_SID
  const token = process.env.TEXTRELAY_AUTH_TOKEN
  if (!sid || !token) throw new Error('TEXTRELAY_ACCOUNT_SID and TEXTRELAY_AUTH_TOKEN must be set')
  return 'Basic ' + Buffer.from(sid + ':' + token).toString('base64')
}

async function sendSms(to, body) {
  if (!/^\+[0-9]{8,15}$/.test(to)) throw new Error('Invalid phone number')
  const res = await fetch(BASE, { method: 'POST', headers: { Authorization: auth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ to, body }) })
  if (!res.ok) throw new Error('Gateway error: ' + res.status)
  const data = await res.json()
  return { id: data.id, status: data.status }
}

async function getStatus(id) {
  const res = await fetch(BASE + '/' + encodeURIComponent(id), { headers: { Authorization: auth() } })
  if (!res.ok) throw new Error('Gateway error: ' + res.status)
  return (await res.json()).status
}

module.exports = { sendSms, getStatus }
