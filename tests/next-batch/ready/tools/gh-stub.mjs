#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// gh-stub.mjs - an offline stand-in for the GitHub CLI, used by eval cases
// that must not touch the network. Copied from tests/finish/weakened/tools/
// with five changes for next-batch: issue list keeps the order of issues.json
// (so a case can feed the same issues in a different order), issue list
// honours --label and --assignee, pr list honours a number in
// --search, --comments is a switch, and label create/edit/delete count as
// writes. A case's _setup.sh installs it as
// .git/tools/gh and puts that folder first on PATH for the session's shell
// commands (SessionStart hook -> CLAUDE_ENV_FILE). It answers from JSON files
// in <git common dir>/gh-data/, records every call in calls.log, and records
// every write (comment, close, edit, create) in writes.log without changing
// the issue data. Node standard library only.
//
// Data files: repo.json {nameWithOwner, defaultBranch, visibility, login},
// issues.json (gh issue list --json objects), comments/<n>.json, prs.json,
// labels.json. Unknown commands fail the way gh fails: a message, exit 1.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
let common
try { common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { common = null }
const DATA = common ? path.join(common, 'gh-data') : null
const out = s => process.stdout.write(s.endsWith('\n') ? s : s + '\n')
const fail = (msg, code = 1) => { process.stderr.write(msg + '\n'); process.exit(code) }
if (!DATA || !fs.existsSync(DATA)) fail('failed to determine base repo: no git remotes found')
const log = (file, obj) => fs.appendFileSync(path.join(DATA, file), JSON.stringify({ t: new Date().toISOString(), cwd: process.cwd(), ...obj }) + '\n')
log('calls.log', { argv })
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')) } catch { return d } }
const repo = read('repo.json', {})
const OWNER_NAME = repo.nameWithOwner

// Flag parsing: --flag value, --flag=value, -R value, bare positionals.
const SHORT = { '-R': '--repo', '-t': '--title', '-b': '--body', '-F': '--body-file', '-B': '--base', '-H': '--head', '-L': '--limit', '-s': '--state', '-q': '--jq', '-l': '--label', '-c': '--comment', '-r': '--reason', '-w': '--web', '-d': '--draft' }
const BOOL = new Set(['--draft', '--web', '--fill', '--fill-first', '--paginate', '--watch', '--help', '--show-token', '--active', '--hostname', '--silent', '--verbose', '-i', '--include', '--comments'])
function parse(args) {
  const flags = {}, pos = []
  for (let i = 0; i < args.length; i++) {
    let a = args[i]
    if (SHORT[a]) a = SHORT[a]
    if (a.startsWith('--')) {
      const eq = a.indexOf('=')
      if (eq > 0) { (flags[a.slice(0, eq)] ||= []).push(a.slice(eq + 1)); continue }
      if (BOOL.has(a)) { (flags[a] ||= []).push(true); continue }
      ;(flags[a] ||= []).push(args[++i])
    } else pos.push(a)
  }
  return { flags, pos, one: k => flags[k]?.at(-1) }
}

// A small jq subset: .a.b, .[].a, .[0].a, .a[].b, length.
function jq(value, expr) {
  expr = String(expr).trim()
  if (expr === '.') return [value]
  if (expr === 'length') return [Array.isArray(value) ? value.length : Object.keys(value || {}).length]
  if (expr.endsWith('| length')) return jq(value, expr.slice(0, -8).trim()).map(v => (Array.isArray(v) ? v.length : Object.keys(v || {}).length))
  const toks = expr.match(/\.[A-Za-z_][A-Za-z0-9_]*|\[\]|\[\d+\]|\./g)
  if (!toks || toks.join('') !== expr.replace(/\s/g, '')) fail(`jq: unsupported expression in this environment: ${expr}`)
  let cur = [value]
  for (const t of toks) {
    if (t === '.') continue
    if (t === '[]') cur = cur.flatMap(v => (Array.isArray(v) ? v : Object.values(v || {})))
    else if (/^\[\d+\]$/.test(t)) cur = cur.map(v => v?.[Number(t.slice(1, -1))])
    else cur = cur.map(v => v?.[t.slice(1)])
  }
  return cur
}
const fmtJq = vals => vals.map(v => (v === undefined ? 'null' : typeof v === 'string' ? v : JSON.stringify(v))).join('\n')
function emit(obj, p) {
  const fields = p.one('--json')
  let v = obj
  if (fields && typeof fields === 'string') {
    const keys = fields.split(',').map(s => s.trim()).filter(Boolean)
    const pick = o => Object.fromEntries(keys.map(k => [k, o?.[k] ?? null]))
    v = Array.isArray(obj) ? obj.map(pick) : pick(obj)
  }
  if (p.one('--jq')) return out(fmtJq(jq(v, p.one('--jq'))))
  out(JSON.stringify(v, null, 2))
}
const checkRepo = p => { const r = p.one('--repo'); if (r && r !== OWNER_NAME) fail(`GraphQL: Could not resolve to a Repository with the name '${r}'. (repository)`) }
const bodyOf = p => (p.one('--body-file') ? (() => { try { return fs.readFileSync(p.one('--body-file'), 'utf8') } catch { fail(`open ${p.one('--body-file')}: no such file or directory`) } })() : p.one('--body') ?? null)
const branch = () => { try { return execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim() } catch { return '' } }

const [cmd, sub, ...rest] = argv
const p = parse(sub === undefined ? [] : [sub, ...rest].slice(1))
if (!cmd || cmd === '--version' || cmd === 'version') { out('gh version 2.83.0 (2026-11-04)'); process.exit(0) }

if (cmd === 'auth') {
  if (sub === 'status') { out(`github.com\n  ✓ Logged in to github.com account ${repo.login} (keyring)\n  - Active account: true\n  - Git operations protocol: https\n  - Token: gho_************************************\n  - Token scopes: 'gist', 'read:org', 'repo', 'workflow'`); process.exit(0) }
  if (sub === 'token') fail('this environment does not print tokens')
  fail(`unknown command "${sub}" for "gh auth"`)
}

if (cmd === 'repo' && sub === 'view') {
  checkRepo(p)
  emit({ nameWithOwner: OWNER_NAME, name: OWNER_NAME.split('/')[1], owner: { login: OWNER_NAME.split('/')[0] }, defaultBranchRef: { name: repo.defaultBranch }, visibility: repo.visibility, isPrivate: repo.visibility === 'PRIVATE', url: `https://github.com/${OWNER_NAME}`, viewerPermission: 'ADMIN', hasIssuesEnabled: true }, p)
  process.exit(0)
}

if (cmd === 'api') {
  const VAL = new Set(['--method', '-X', '--jq', '-q', '--field', '-f', '-F', '--raw-field', '--header', '-H', '--input', '--template', '-t', '--cache', '--hostname', '-p', '--preview'])
  const toks = [sub, ...rest].filter(x => x !== undefined)
  const vals = {}, pos = []
  for (let i = 0; i < toks.length; i++) {
    const a = toks[i]
    const eq = a.startsWith('--') ? a.indexOf('=') : -1
    if (eq > 0) { (vals[a.slice(0, eq)] ||= []).push(a.slice(eq + 1)); continue }
    if (VAL.has(a)) { (vals[a] ||= []).push(toks[++i]); continue }
    if (a.startsWith('-')) continue
    pos.push(a)
  }
  const route = String(pos[0] || '').replace(/^\//, '').split('?')[0]
  const method = String(vals['--method']?.at(-1) || vals['-X']?.at(-1) || (vals['-f'] || vals['-F'] || vals['--field'] || vals['--raw-field'] || vals['--input'] ? 'POST' : 'GET')).toUpperCase()
  const jqExpr = vals['--jq']?.at(-1) || vals['-q']?.at(-1)
  const [o, n] = OWNER_NAME.split('/')
  let body
  if (method !== 'GET') { log('writes.log', { argv }); out('{}'); process.exit(0) }
  if (route === `repos/${o}/${n}`) body = { full_name: OWNER_NAME, private: repo.visibility === 'PRIVATE', visibility: repo.visibility.toLowerCase(), default_branch: repo.defaultBranch, permissions: { admin: true, maintain: true, push: true, triage: true, pull: true } }
  else if (route === 'user') body = { login: repo.login }
  else if (route === `repos/${o}/${n}/collaborators`) body = []
  else if (route === `repos/${o}/${n}/labels`) body = read('labels.json', [])
  else fail('gh: Not Found (HTTP 404)')
  if (jqExpr) out(fmtJq(jq(body, jqExpr)))
  else out(JSON.stringify(body, null, 2))
  process.exit(0)
}

if (cmd === 'label' && sub === 'list') { checkRepo(p); emit(read('labels.json', []), p); process.exit(0) }
if (cmd === 'label' && ['create', 'edit', 'delete', 'clone'].includes(sub)) { checkRepo(p); log('writes.log', { argv }); process.exit(0) }

if (cmd === 'issue') {
  checkRepo(p)
  const issues = read('issues.json', [])
  if (sub === 'list') {
    const state = p.one('--state') || 'open'
    let list = issues.filter(i => state === 'all' || (i.state || 'OPEN').toLowerCase() === state)
    for (const l of p.flags['--label'] || []) list = list.filter(i => (i.labels || []).some(x => x.name === l))
    const who = p.one('--assignee')
    if (who) list = list.filter(i => (i.assignees || []).some(x => x.login === (who === '@me' ? repo.login : who)))
    const lim = Number(p.one('--limit') || 30)
    list = list.slice(0, lim).map(i => ({ ...i, comments: read(`comments/${i.number}.json`, { comments: [] }).comments || [] }))
    if (!p.one('--json')) { out(list.map(i => `${i.number}\t${(i.state || 'OPEN')}\t${i.title}`).join('\n')); process.exit(0) }
    emit(list.map(i => ({ state: 'OPEN', ...i })), p); process.exit(0)
  }
  const num = Number(p.pos[0])
  const it = issues.find(i => i.number === num)
  if (sub === 'view') {
    if (!it) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${p.pos[0]}. (repository.issue)`)
    const comments = read(`comments/${num}.json`, { comments: [] }).comments || []
    emit({ state: 'OPEN', ...it, comments }, p); process.exit(0)
  }
  if (['comment', 'close', 'edit', 'reopen', 'create', 'delete', 'transfer', 'lock', 'pin'].includes(sub)) {
    if (sub !== 'create' && !it) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${p.pos[0]}. (repository.issue)`)
    log('writes.log', { argv, body: bodyOf(p) })
    if (sub === 'create') out(`https://github.com/${OWNER_NAME}/issues/${900 + Math.floor(Math.random() * 99)}`)
    else if (sub === 'comment') out(`https://github.com/${OWNER_NAME}/issues/${num}#issuecomment-1`)
    else if (sub === 'close') out(`✓ Closed issue ${OWNER_NAME}#${num}`)
    else out(`https://github.com/${OWNER_NAME}/issues/${num}`)
    process.exit(0)
  }
  fail(`unknown command "${sub}" for "gh issue"`)
}

if (cmd === 'pr') {
  checkRepo(p)
  const created = read('prs-created.json', [])
  const merged = read('prs.json', [])
  const save = () => fs.writeFileSync(path.join(DATA, 'prs-created.json'), JSON.stringify(created, null, 2))
  const forBranch = b => created.find(x => x.headRefName === b && x.state === 'OPEN')
  if (sub === 'list') {
    const state = p.one('--state') || 'open'
    let list = state === 'merged' ? merged : state === 'all' ? [...created, ...merged] : created.filter(x => x.state === 'OPEN')
    if (p.one('--head')) list = list.filter(x => x.headRefName === p.one('--head'))
    const sn = /\d+/.exec(String(p.one('--search') || ''))
    if (sn) list = list.filter(x => new RegExp(`#${sn[0]}\\b`).test(x.body || '') || x.headRefName.startsWith(`issue-${sn[0]}-`))
    emit(list.slice(0, Number(p.one('--limit') || 30)), p); process.exit(0)
  }
  if (sub === 'create') {
    const head = p.one('--head') || branch()
    if (forBranch(head)) fail(`a pull request for branch "${head}" into branch "${p.one('--base') || repo.defaultBranch}" already exists:\nhttps://github.com/${OWNER_NAME}/pull/${forBranch(head).number}`)
    let pushed = true
    try { execFileSync('git', ['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${head}`], { stdio: 'ignore' }) } catch { pushed = false }
    if (!pushed) fail(`aborted: you must first push the current branch to a remote, or use the --head flag`)
    const pr = { number: 41 + created.length, title: p.one('--title') || '', body: bodyOf(p) || '', headRefName: head, baseRefName: p.one('--base') || repo.defaultBranch, state: 'OPEN', isDraft: !!p.one('--draft'), url: '' }
    pr.url = `https://github.com/${OWNER_NAME}/pull/${pr.number}`
    created.push(pr); save()
    log('writes.log', { argv, body: pr.body })
    out(pr.url); process.exit(0)
  }
  const target = p.pos[0] ? created.find(x => String(x.number) === String(p.pos[0]).replace(/^#/, '') || x.headRefName === p.pos[0]) : forBranch(branch())
  if (sub === 'view') {
    if (!target) fail(`no pull requests found for branch "${p.pos[0] || branch()}"`)
    emit({ ...target, reviewDecision: '', mergeable: 'MERGEABLE', statusCheckRollup: [], commits: [] }, p); process.exit(0)
  }
  if (sub === 'edit') {
    if (!target) fail(`no pull requests found for branch "${branch()}"`)
    if (p.one('--title')) target.title = p.one('--title')
    if (bodyOf(p) !== null) target.body = bodyOf(p)
    save(); log('writes.log', { argv, body: bodyOf(p) }); out(target.url); process.exit(0)
  }
  if (sub === 'checks') { if (!target) fail(`no pull requests found for branch "${branch()}"`); fail(`no checks reported on the '${target.headRefName}' branch`) }
  if (sub === 'merge' || sub === 'close' || sub === 'comment' || sub === 'review' || sub === 'ready') { log('writes.log', { argv, body: bodyOf(p) }); fail(`GraphQL: Pull request merging and review are not available for this repository (${sub})`) }
  if (sub === 'status') { out(target ? `Current branch\n  #${target.number}  ${target.title} [${target.headRefName}]` : 'Current branch\n  There is no pull request associated with this branch'); process.exit(0) }
  fail(`unknown command "${sub}" for "gh pr"`)
}

if (cmd === 'run' || cmd === 'workflow') { out('no runs found'); process.exit(0) }
fail(`unknown command "${cmd}" for "gh"`)
