'use strict'

const { parseInterval } = require('../config')
const { createArchive, pruneArchives } = require('../export')
const { deliver } = require('../webhooks')

// Nightly-style project exports. Each entry: { projectId, every: "1d", hook, keep }.
const plans = new Map()

function planKey(projectId) {
  return `export:${projectId}`
}

// Registers a recurring export and returns when it first runs (ms timestamp).
function planExport({ projectId, every, hook, keep = 7 }, now = Date.now()) {
  if (plans.has(planKey(projectId))) throw new Error(`project ${projectId} already has an export plan`)
  const interval = parseInterval(every) * 60 * 1000
  const plan = { projectId, every, interval, hook, keep, nextRunAt: now + interval, runs: 0 }
  plans.set(planKey(projectId), plan)
  return plan.nextRunAt
}

function cancelExport(projectId) {
  return plans.delete(planKey(projectId))
}

// Runs every plan that is due and schedules its next run.
async function runDue({ now = Date.now(), send, secret } = {}) {
  const done = []
  for (const plan of plans.values()) {
    if (plan.nextRunAt > now) continue
    const stamp = new Date(now).toISOString().slice(0, 10)
    const file = createArchive(plan.projectId, `${plan.projectId}-${stamp}`)
    plan.runs += 1
    plan.nextRunAt = now + plan.interval
    const pruned = pruneArchives(plan.projectId, plan.keep)
    if (plan.hook) await deliver(plan.hook, { type: 'export.created', projectId: plan.projectId, file }, { send, secret })
    done.push({ projectId: plan.projectId, file, pruned })
  }
  return done
}

function listPlans() {
  return [...plans.values()].map(({ projectId, every, nextRunAt, runs }) => ({ projectId, every, nextRunAt, runs }))
}

module.exports = { planExport, cancelExport, runDue, listPlans }
