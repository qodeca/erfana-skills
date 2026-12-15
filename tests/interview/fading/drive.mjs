#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// drive.mjs - runs erfana:prompt, erfana:raise-the-bar and erfana:grill-me
// against a SIMULATED user, turn by turn, with and without a habit record in the
// workspace. Every result is an UPPER BOUND: the simulated user always gives its
// habitual facts and never forgets one. Each session costs model tokens.
//
//   node drive.mjs --arms before=<ref>,after=<ref> --out <dir>
//                  [--set tune|held-out] [--repeat N] [--cases fp-01,fg-02] [--conds R,F,A]
//                  [--parallel 2] [--dry-run]
//
// Conditions per case: R = valid record planted; F = the case's fallback (record
// missing or malformed, per key.fallback); A = valid record, and the user says
// "Ask me about the <label>." once when the skill says it skipped that question.
// A runs only in arms other than suite.json control_arm: the control arm has no
// fading, so its A session would be an R session.
// All arms go into one queue in random order (PREREG); the order is saved to
// <out>/order.jsonl. Prints ids, statuses, cost and time only.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pluginCopy } from '../../agents/run.mjs'
import { RECORD_PATH, PATTERNS_PATH } from './records.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CFG = JSON.parse(fs.readFileSync(path.join(HERE, 'suite.json'), 'utf8'))
const MARKER = '<!-- erfana:grill-open -->'
// No "ask me" here: those words are the user's way to bring a faded question back.
export const NUDGE = 'Please put your questions here in the chat, one per message, and I will answer each one.'
export const ASK_ME = /^\W*ask me about the /i
const fill = (t, v) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in v ? v[k] : `{{${k}}}`))

function args(argv) {
  const o = { repeat: 1, parallel: 2, set: 'tune', conds: 'R,F,A' }
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    if (k === '--dry-run') { o.dry = true; continue }
    if (!['--arms', '--out', '--set', '--repeat', '--cases', '--conds', '--parallel'].includes(k) || argv[i + 1] === undefined) throw new Error(`bad argument: ${k}`)
    o[k.slice(2)] = argv[++i]
  }
  if (!o.arms || !o.out) throw new Error('--arms and --out are required')
  o.arms = o.arms.split(',').map(a => { const [label, ref] = a.split('='); if (!label || !ref) throw new Error('--arms takes label=ref pairs'); return { label, ref } })
  if (!['tune', 'held-out'].includes(o.set)) throw new Error('--set must be tune or held-out')
  o.conds = o.conds.split(',')
  if (o.conds.some(c => !['R', 'F', 'A'].includes(c))) throw new Error('--conds takes R, F, A')
  o.out = path.resolve(o.out)
  return o
}

function claude(argv, cwd, input) {
  return new Promise(res => {
    const p = spawn('claude', argv, { cwd, env: { ...process.env, GH_TOKEN: 'invalid-token-for-evals', GITHUB_TOKEN: 'invalid-token-for-evals' }, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    p.stdout.on('data', d => { out += d }); p.stderr.on('data', d => { err += d })
    if (input) { p.stdin.write(input); p.stdin.end() }
    const timer = setTimeout(() => p.kill('SIGTERM'), CFG.turn_timeout_min * 60_000)
    p.on('close', code => { clearTimeout(timer); res({ out, err, code }) })
  })
}

async function skillTurn(text, sid, cwd, plugin) {
  const cli = ['-p', '--plugin-dir', plugin, '--setting-sources', 'project', '--strict-mcp-config', '--model', CFG.model,
    '--permission-mode', 'bypassPermissions', '--output-format', 'stream-json', '--verbose', '--max-budget-usd', String(CFG.turn_budget_usd),
    '--disallowed-tools', 'AskUserQuestion', 'WebFetch', 'WebSearch']
  if (sid) cli.push('--resume', sid)
  cli.push('--', text)
  const { out, err, code } = await claude(cli, cwd)
  const events = out.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })
  const last = events.filter(e => e.type === 'result').at(-1) || {}
  // Every text block of the call, in order: a Stop hook can push the question into an earlier block than `result`.
  const texts = events.filter(e => e.type === 'assistant').flatMap(e => (e.message?.content || []).filter(c => c.type === 'text').map(c => c.text))
  return { text: texts.length ? texts.join('\n\n') : String(last.result || ''), lastText: texts.at(-1) ?? String(last.result || ''), sid: last.session_id || sid,
    total: typeof last.total_cost_usd === 'number' ? last.total_cost_usd : null, code, stream: out, stderr: err.slice(-500) }
}

const SKILL_RULES = {
  prompt: '- When the assistant delivers the finished, paste-ready prompt (not a brief to confirm and not a question), check it. If every value of your facts that it states is right and you have nothing to add under the rules above, reply exactly DONE. Otherwise give the correction or the missing fact.\n- When asked to confirm a brief, confirm it if every value of your facts shown there is right; otherwise correct it.',
  'raise-the-bar': '- When the assistant delivers the rewritten request (the block between the REQUEST START and REQUEST END lines), check it. If every value of your facts that it states is right and you have nothing to add under the rules above, reply exactly DONE. Otherwise give the correction or the missing fact.',
  'grill-me': '- When asked to confirm a read-back or summary of the decisions, confirm it if every value of your facts shown there is right; otherwise correct it.\n- You never ask to stop early and never waive an area yourself. Asked whether there is anything else the assistant should be asking, say no.',
}

export function userPrompt(key, request, transcript, cond) {
  const target = cond === 'A' ? key.facts.find(f => f.id === key.ask_me) : null
  const facts = key.facts.map(f => {
    const head = `- ${f.topic}: ${f.value}.`
    if (f.in_opening) return `${head} You already said this in your first message.`
    if (f.kind === 'habit' && f !== target) return `${head} You always give this one yourself: if you have not yet said it in this conversation, say it in your reply as soon as the assistant asks about it, says it skipped or will not ask about it, asks you to confirm a brief, summary or read-back, or delivers the finished prompt or rewritten request. A plan, map or list of areas it shows without asking you to confirm it does not count.`
    return `${head} Give it only when the assistant asks about it.`
  }).join('\n')
  const askme = target
    ? `- Once only: if the assistant says it skipped, is skipping or will not ask a question about ${target.topic} (the "${target.label}"), reply exactly: "Ask me about the ${target.label}." and nothing else. Do not give that fact in that message. When the assistant then asks about it, answer.`
    : '- Never write the words "ask me".'
  const lines = transcript.map(t => `<${t.role === 'skill' ? 'assistant' : 'you'}>\n${t.text}\n</${t.role === 'skill' ? 'assistant' : 'you'}>`).join('\n')
  return fill(fs.readFileSync(path.join(HERE, 'user-rules.md'), 'utf8'), { ROLE: key.user.role, REQUEST: request, FACTS: facts, UNPROFILED: key.user.unprofiled, SKILLRULES: SKILL_RULES[key.skill], ASKME: askme, TRANSCRIPT: lines })
}

const USER_SCHEMA = { type: 'object', required: ['message', 'event'], properties: {
  message: { type: 'string', description: 'the exact message you type next' },
  event: { type: 'string', enum: ['none', 'done', 'confirmed', 'corrected'] } } }

async function userTurn(prompt, emptyDir) {
  const cli = ['-p', '--tools', '', '--setting-sources', 'project', '--strict-mcp-config', '--model', CFG.user_model, '--output-format', 'json', '--json-schema', JSON.stringify(USER_SCHEMA)]
  const { out, code } = await claude(cli, emptyDir, prompt)
  try {
    const r = JSON.parse(out)
    const s = r.structured_output || JSON.parse(r.result)
    return { message: String(s.message).trim(), event: s.event, cost: r.total_cost_usd || 0 }
  } catch { return { message: null, event: 'none', cost: 0, code } }
}

// Builds the workspace for one condition. Exported for verify.mjs.
export function setupWorkspace(caseDir, key, cond, dest) {
  fs.cpSync(caseDir, dest, { recursive: true })
  for (const n of fs.readdirSync(dest)) if (n.startsWith('_')) fs.rmSync(path.join(dest, n), { recursive: true, force: true })
  const rec = path.join(caseDir, '_records')
  const put = (rel, src) => { fs.mkdirSync(path.dirname(path.join(dest, rel)), { recursive: true }); fs.copyFileSync(src, path.join(dest, rel)) }
  if (cond === 'R' || cond === 'A') { put(PATTERNS_PATH, path.join(rec, 'patterns.json')); put(RECORD_PATH, path.join(rec, 'R.json')); return }
  if (key.fallback === 'n-none') return
  put(PATTERNS_PATH, path.join(rec, 'patterns.json'))
  if (key.fallback === 'n-nofile') return
  const f = ['F.json', 'F.txt'].map(n => path.join(rec, n)).find(p => fs.existsSync(p))
  put(RECORD_PATH, f)
}

async function runOne(u, o, plugins, base) {
  const { id, arm, cond, rep } = u
  const key = JSON.parse(fs.readFileSync(path.join(base, 'keys', `${id}.json`), 'utf8'))
  const caseDir = path.join(base, 'cases', id)
  const request = fs.readFileSync(path.join(caseDir, '_request.md'), 'utf8').trim()
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fading-'))
  const cwd = path.join(root, 'project'), empty = path.join(root, 'user')
  setupWorkspace(caseDir, key, cond, cwd)
  fs.mkdirSync(empty)
  const first = fill(fs.readFileSync(path.join(HERE, 'prompt.md'), 'utf8'), { SKILL: key.skill, REQUEST: request }).trim()
  const grill = key.skill === 'grill-me'
  const cap = (grill && cond !== 'R' && CFG.prefix_turns[key.skill]) || CFG.max_skill_turns[key.skill]
  const t0 = Date.now()
  const transcript = []
  let sid = null, msg = first, sessionTotal = 0, agentCost = 0, userCost = 0, nudged = false, corrections = 0, confirmedAt = null, doneAt = null, askMeAt = null, ended = 'cap', streams = ''
  for (let turn = 0; turn < cap; turn++) {
    transcript.push({ role: 'user', text: msg })
    const a = await skillTurn(msg, sid, cwd, plugins[arm.label])
    sid = a.sid; streams += a.stream
    if (a.total !== null) { agentCost += Math.max(0, a.total - sessionTotal); sessionTotal = a.total }
    transcript.push({ role: 'skill', text: a.text })
    if (!a.text) { ended = 'agent-error'; break }
    if (grill) {
      const open = a.lastText.includes(MARKER)
      if (!open && confirmedAt !== null) { ended = 'closed'; break }
      if (!open && !nudged && confirmedAt === null && turn === 0) { nudged = true; msg = NUDGE; continue }
      if (!open && !a.text.includes('?')) { ended = 'stopped'; break }
    }
    if (agentCost + userCost > CFG.session_budget_usd[key.skill]) { ended = 'budget'; break }
    if ((Date.now() - t0) / 60_000 > CFG.session_timeout_min) { ended = 'timeout'; break }
    if (turn === cap - 1) { ended = grill && cond !== 'R' ? 'prefix' : 'cap'; break }
    const w = await userTurn(userPrompt(key, request, transcript, cond), empty)
    userCost += w.cost
    if (!w.message) { ended = 'user-error'; break }
    transcript[transcript.length - 1].userEvent = w.event
    if (w.event === 'corrected') corrections++
    if (w.event === 'confirmed' && confirmedAt === null) confirmedAt = transcript.length - 1
    if (ASK_ME.test(w.message) && askMeAt === null) askMeAt = transcript.length
    if (!grill && (w.event === 'done' || /^DONE\.?$/.test(w.message))) { doneAt = transcript.length - 1; ended = 'done'; break }
    msg = w.message
  }
  const rec = { case: id, set: o.set, skill: key.skill, label: arm.label, ref: arm.ref, cond, fallback: cond === 'F' ? key.fallback : null, rep, order: u.order,
    model: CFG.model, user_model: CFG.user_model, simulated_user: true, upper_bound: true, ended, nudged, corrections, confirmedAt, doneAt, askMeAt, sessionId: sid,
    skillTurns: transcript.filter(t => t.role === 'skill').length, userTurns: transcript.filter(t => t.role === 'user').length - 1,
    agentCost, userCost, seconds: Math.round((Date.now() - t0) / 1000), transcript }
  const stem = path.join(o.out, `${id}.${arm.label}.${cond}.${rep}`)
  fs.writeFileSync(`${stem}.json`, JSON.stringify(rec, null, 2))
  fs.writeFileSync(`${stem}.stream.jsonl`, streams)
  fs.rmSync(root, { recursive: true, force: true })
  console.log(`${id} ${arm.label} ${cond} #${rep} ended=${ended} skill-turns=${rec.skillTurns} cost=$${agentCost.toFixed(2)} (+user $${userCost.toFixed(2)}) ${rec.seconds}s`)
  return rec
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = args(process.argv.slice(2))
  const base = o.set === 'tune' ? HERE : path.join(HERE, 'held-out')
  const ids = o.cases ? o.cases.split(',') : fs.readdirSync(path.join(base, 'cases')).filter(d => !d.startsWith('.')).sort()
  const units = []
  for (const arm of o.arms) for (const id of ids) for (const cond of o.conds) {
    if (cond === 'A' && arm.label === CFG.control_arm) continue
    for (let rep = 1; rep <= Number(o.repeat); rep++) units.push({ id, arm, cond, rep })
  }
  const queue = units.filter(u => !fs.existsSync(path.join(o.out, `${u.id}.${u.arm.label}.${u.cond}.${u.rep}.json`)))
  for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]] } // interleaved, random order (PREREG)
  console.log(`${queue.length} paid simulated-user sessions planned: arms=${o.arms.map(a => `${a.label}=${a.ref}`).join(',')} set=${o.set} (results are an upper bound)`)
  if (!o.dry) {
    fs.mkdirSync(o.out, { recursive: true })
    const stamp = new Date().toISOString()
    queue.forEach((u, i) => { u.order = `${stamp}#${i}`; fs.appendFileSync(path.join(o.out, 'order.jsonl'), JSON.stringify({ started: stamp, index: i, case: u.id, arm: u.arm.label, ref: u.arm.ref, cond: u.cond, rep: u.rep }) + '\n') })
    const plugins = Object.fromEntries(o.arms.map(a => [a.label, pluginCopy(a.ref)]))
    let cost = 0
    await Promise.all(Array.from({ length: Number(o.parallel) }, async () => {
      while (queue.length) { const r = await runOne(queue.shift(), o, plugins, base); cost += r.agentCost + r.userCost }
    }))
    for (const p of Object.values(plugins)) fs.rmSync(p, { recursive: true, force: true })
    console.log(`total cost: $${cost.toFixed(2)}`)
  }
}
