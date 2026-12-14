'use strict'

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function deliver(cfg, item) {
  for (const target of cfg.targets) {
    for (let attempt = 1; attempt <= cfg.retry.attempts; attempt++) {
      try {
        const res = await fetch(target, { method: 'POST', body: item.body })
        if (res.ok) break
      } catch {}
      if (attempt < cfg.retry.attempts) await sleep(cfg.retry.backoffMs)
    }
  }
}

function startForwarder(cfg, queue) {
  let busy = false
  setInterval(async () => {
    if (busy || !queue.length) return
    busy = true
    try { await deliver(cfg, queue.shift()) } finally { busy = false }
  }, 200)
}

module.exports = { startForwarder, deliver }
