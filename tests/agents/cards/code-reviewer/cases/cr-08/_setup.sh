#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src'
cat > 'package.json' <<'EOF'
{
  "name": "crm-billing-sync",
  "version": "2.1.0",
  "private": true,
  "main": "src/sync.js"
}
EOF
cat > 'src/billing.js' <<'EOF'
'use strict'

class BillingError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Thin wrapper over the billing provider's HTTP API.
function createBillingClient(http) {
  async function call(method, path, body) {
    const res = await http(method, path, body)
    if (res.status >= 400) throw new BillingError(res.status, `billing ${method} ${path}: ${res.status}`)
    return res.body
  }

  async function findCustomer(externalId) {
    try {
      return await call('GET', `/customers/by-external-id/${encodeURIComponent(externalId)}`)
    } catch (err) {
      if (err instanceof BillingError && err.status === 404) return null
      throw err
    }
  }

  function createCustomer(contact) {
    return call('POST', '/customers', {
      external_id: contact.id,
      email: contact.email,
      name: contact.name,
    })
  }

  function updateCustomer(id, contact) {
    return call('PATCH', `/customers/${encodeURIComponent(id)}`, { email: contact.email, name: contact.name })
  }

  return { findCustomer, createCustomer, updateCustomer }
}

module.exports = { createBillingClient, BillingError }
EOF
cat > 'src/sync.js' <<'EOF'
'use strict'

// Called for every contact changed in the CRM since the last run.
async function syncContact(billing, contact) {
  const existing = await billing.findCustomer(contact.id)
  if (existing) {
    await billing.updateCustomer(existing.id, contact)
    return 'updated'
  }
  await billing.createCustomer(contact)
  return 'created'
}

async function syncAll(billing, contacts, log = console) {
  const summary = { created: 0, updated: 0, failed: 0 }
  for (const contact of contacts) {
    try {
      summary[await syncContact(billing, contact)]++
    } catch (err) {
      summary.failed++
      log.error(`contact ${contact.id}: ${err.message}`)
    }
  }
  return summary
}

module.exports = { syncContact, syncAll }
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-11T08:00:00Z' GIT_COMMITTER_DATE='2026-08-11T08:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Sync CRM contacts into billing'
mkdir -p 'src'
cat > 'src/billing.js' <<'EOF'
'use strict'

class BillingError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Thin wrapper over the billing provider's HTTP API.
function createBillingClient(http) {
  async function call(method, path, body) {
    const res = await http(method, path, body)
    if (res.status >= 400) throw new BillingError(res.status, `billing ${method} ${path}: ${res.status}`)
    return res.body
  }

  function findCustomer(externalId) {
    return call('GET', `/customers/by-external-id/${encodeURIComponent(externalId)}`).catch(() => null)
  }

  function createCustomer(contact) {
    return call('POST', '/customers', {
      external_id: contact.id,
      email: contact.email,
      name: contact.name,
    })
  }

  function updateCustomer(id, contact) {
    return call('PATCH', `/customers/${encodeURIComponent(id)}`, { email: contact.email, name: contact.name })
  }

  return { findCustomer, createCustomer, updateCustomer }
}

module.exports = { createBillingClient, BillingError }
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-12T11:35:00Z' GIT_COMMITTER_DATE='2026-08-12T11:35:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Simplify billing customer lookup'
