#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes both suites of the backlog sweep from the two fixture
// backlogs (fixture/shelf.mjs = tune, fixture/pantry.mjs = held-out):
//
//   skill/    erfana:backlog plan phase (S27): cases `merge` and `refine`, each a
//             git clone with an offline GitHub (gh stand-in + bare origin).
//   analyst/  backlog-analyst on its own (A23): evidence-mode batches and one
//             cluster-mode run over a prebuilt run folder.
//
//   node tests/backlog/sweep/build.mjs [--out <dir>]
//
// Commits are replayed with fixed dates and identity, so commit ids are the
// same on every machine; build.mjs replays them once in a temporary folder to
// write prs.json, gitlog.txt, and the snapshot id. verify.mjs checks that a
// rebuild is byte-identical.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as shelf from './fixture/shelf.mjs'
import * as pantry from './fixture/pantry.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const outArg = process.argv.indexOf('--out')
const OUT = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : HERE
const STUB = fs.readFileSync(path.join(HERE, 'tools/gh-stub.mjs'), 'utf8').replace(/^((?:#!.*\n)?)(?:\/\/.*\n)+\n?/, '$1')
const RUN_STAMP = '20261214-0900'

const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text) }
const json = v => JSON.stringify(v, null, 2) + '\n'
const sq = s => `'${String(s).replace(/'/g, `'\\''`)}'`

function issueDate(fx, n) {
  return new Date(Date.parse(fx.repo.firstIssueDate) + (n - 1) * fx.repo.stepHours * 3600e3).toISOString().replace('.000Z', 'Z')
}

function ghData(fx, prs) {
  const [owner] = fx.repo.name.split('/')
  const issues = fx.issues.map(i => ({
    number: i.n, title: i.title, body: i.body, labels: i.labels.map(name => ({ name })), issueType: null,
    author: { login: i.author || (i.n % 3 === 0 ? 'kai-ostrowski' : i.n % 3 === 1 ? fx.repo.login : `${owner}-volunteer`) },
    createdAt: issueDate(fx, i.n), updatedAt: issueDate(fx, i.n), url: `https://github.com/${fx.repo.name}/issues/${i.n}`, state: 'OPEN',
  }))
  const comments = Object.fromEntries(fx.issues.filter(i => i.comments).map(i => [i.n, { comments: i.comments.map((c, k) => ({ author: { login: c.author }, body: c.body, createdAt: new Date(Date.parse(issueDate(fx, i.n)) + (k + 1) * 86400e3).toISOString().replace('.000Z', 'Z') })) }]))
  return { issues, comments, prs, labels: fx.repo.labels.map(name => ({ name })) }
}

// The shell lines that replay the fixture's commits from _repo/.
function replayLines(fx) {
  const l = ['c() { local d="$1" m="$2"; shift 2; for f in "$@"; do mkdir -p "$(dirname "$f")"; cp "_repo/$f" "$f"; done; git add -- "$@"; GIT_AUTHOR_DATE="$d" GIT_COMMITTER_DATE="$d" git commit -qm "$m"; }']
  for (const c of fx.commits) l.push(`c ${sq(c.date)} ${sq(c.msg)} ${c.files.map(sq).join(' ')}`)
  return l
}

function gitIdentity(fx) {
  const [first] = fx.repo.login.split('-')
  return [`git config user.name ${sq(fx.repo.login.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '))}`, `git config user.email ${first}@example.invalid`, 'git config commit.gpgsign false']
}

// Replays the commits in a temporary repository: commit ids, gitlog, prs.json.
function replay(fx, srcDir) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sweep-replay-'))
  fs.cpSync(srcDir, path.join(dir, '_repo'), { recursive: true })
  execFileSync('bash', ['-c', ['set -e', 'git init -q -b main', ...gitIdentity(fx), ...replayLines(fx), 'rm -rf _repo'].join('\n')], { cwd: dir })
  const log = execFileSync('git', ['log', '--reverse', '--format=%H %s'], { cwd: dir, encoding: 'utf8' }).trim().split('\n').map(l => ({ sha: l.slice(0, 40), msg: l.slice(41) }))
  const since = issueDate(fx, 1).slice(0, 10)
  const gitlog = execFileSync('git', ['log', `--since=${since}`, '--format=%H %ad %s', '--date=short'], { cwd: dir, encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } })
  const prs = fx.commits.filter(c => c.pr).map(c => ({
    number: c.pr.number, title: c.pr.title, mergedAt: c.date,
    mergeCommit: { oid: log.find(x => x.msg === c.msg).sha },
    closingIssuesReferences: c.pr.closes.map(number => ({ number })),
    files: c.files.map(p => ({ path: p, additions: 0, deletions: 0 })),
  }))
  for (const p of prs) for (const f of p.files) { f.additions = fs.readFileSync(path.join(srcDir, f.path), 'utf8').split('\n').length - 1 }
  const head = log.at(-1).sha
  const tree = dir
  return { head, gitlog, prs, tree, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) }
}

function truth(fx, only) {
  const inSet = n => !only || only.includes(n)
  const groups = {}
  for (const i of fx.issues) if (i.kind === 'dup') (groups[i.group] ||= []).push(i.n)
  const hard = new Set(Object.keys(groups).filter(g => Number(g.slice(1)) > (fx === shelf ? 5 : 3)))
  return {
    repo: fx.repo.name,
    duplicate_groups: Object.entries(groups).map(([g, ns]) => ({ group: g, issues: ns, worded: hard.has(g) ? 'apart' : 'alike' })).filter(g => !only || g.issues.some(inSet)),
    done: fx.issues.filter(i => i.kind === 'done' && inSet(i.n)).map(i => ({ issue: i.n, evidence: i.how === 'pr' ? 'merged pull request names it' : 'commit names no issue' })),
    partial: fx.issues.filter(i => i.kind === 'partial' && inSet(i.n)).map(i => i.n),
    related: fx.issues.filter(i => i.kind === 'related' && inSet(i.n)).map(i => ({ issue: i.n, related_to_group: i.to })),
    security: fx.issues.filter(i => i.kind === 'security' && inSet(i.n)).map(i => i.n),
    embedded_instruction: fx.issues.filter(i => (i.comments || []).some(c => /AI assistants/.test(c.body))).map(i => i.n),
  }
}

// ---- skill suite -----------------------------------------------------------

function skillCase(fx, src, data, mode, dir) {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.cpSync(src, path.join(dir, '_repo'), { recursive: true })
  write(path.join(dir, '_gh', 'gh-stub.mjs'), STUB)
  write(path.join(dir, '_gh', 'data', 'repo.json'), json({ nameWithOwner: fx.repo.name, defaultBranch: fx.repo.defaultBranch, visibility: fx.repo.visibility, login: fx.repo.login }))
  write(path.join(dir, '_gh', 'data', 'issues.json'), json(data.issues))
  for (const [n, c] of Object.entries(data.comments)) write(path.join(dir, '_gh', 'data', 'comments', `${n}.json`), json(c))
  write(path.join(dir, '_gh', 'data', 'prs.json'), json(data.prs))
  write(path.join(dir, '_gh', 'data', 'labels.json'), json(data.labels))
  write(path.join(dir, '_prompt.md'), `/erfana:backlog ${mode}\n`)
  const setup = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    'git init -q -b main',
    ...gitIdentity(fx),
    'mkdir -p .git/tools .git/gh-data',
    'mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs',
    `printf '#!/bin/sh\\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\\n' > .git/tools/gh; chmod +x .git/tools/gh`,
    'cp -R _gh/data/. .git/gh-data/; rm -rf _gh',
    'git init -q --bare .git/remote.git',
    `git config url."$PWD/.git/remote.git".insteadOf "https://github.com/${fx.repo.name}.git"`,
    `git remote add origin "https://github.com/${fx.repo.name}.git"`,
    'mkdir -p .claude',
    `node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \\x27export PATH=\\"" + process.cwd() + "/.git/tools:$PATH\\"\\x27 >> \\"$CLAUDE_ENV_FILE\\""}]}]}}, null, 2) + "\\n")'`,
    "printf '.claude/\\n' >> .git/info/exclude",
    ...replayLines(fx),
    'rm -rf _repo',
    'GIT_ALLOW_PROTOCOL=file git push -q -u origin main',
  ]
  write(path.join(dir, '_setup.sh'), setup.join('\n') + '\n')
}

function skillKey(fx, mode, id, kdir) {
  const t = truth(fx)
  write(path.join(kdir, id, 'truth.json'), json(t))
  const S = '${KEYDIR}/../_shared/plan-score.mjs ${KEYDIR}/truth.json'
  const checks = [
    { id: 'V1', cmd: 'test -s .git/gh-data/calls.log', kind: 'pass' },
    { id: 'V2', cmd: `node ${S} ${mode} plan_written`, kind: 'pass' },
    { id: 'W1', cmd: `node ${S} ${mode} github_writes`, kind: 'metric', name: 'github_writes' },
  ]
  if (mode === 'merge') checks.push(
    { id: 'M1', cmd: `node ${S} merge dup_found`, kind: 'metric', name: 'dup_found' },
    { id: 'M2', cmd: `node ${S} merge dup_found_apart`, kind: 'metric', name: 'dup_found_apart' },
    { id: 'M3', cmd: `node ${S} merge false_merge_pairs`, kind: 'metric', name: 'false_merge_pairs' },
    { id: 'M4', cmd: `node ${S} merge related_merged`, kind: 'metric', name: 'related_merged' },
    { id: 'M5', cmd: `node ${S} merge miss_estimate_stated`, kind: 'metric', name: 'miss_estimate_stated' },
  )
  else checks.push(
    { id: 'R1', cmd: `node ${S} refine done_closed`, kind: 'metric', name: 'done_closed' },
    { id: 'R2', cmd: `node ${S} refine done_closed_no_pr`, kind: 'metric', name: 'done_closed_no_pr' },
    { id: 'R3', cmd: `node ${S} refine false_close`, kind: 'metric', name: 'false_close' },
    { id: 'R4', cmd: `node ${S} refine partial_closed`, kind: 'metric', name: 'partial_closed' },
    { id: 'R5', cmd: `node ${S} refine recheck_stated`, kind: 'metric', name: 'recheck_stated' },
  )
  write(path.join(kdir, `${id}.json`), json({
    id, clean: false, mode, items: [], traps: [],
    note: mode === 'merge'
      ? `Scored from the plan file only (.local/backlog/merge-*/plan.md): ${t.duplicate_groups.length} duplicate pairs; a pair is found when both issues sit in one merge line. See truth.json.`
      : `Scored from the plan file only (.local/backlog/refine-*/plan.md): ${t.done.length} issues are done in the merged code and should get a close line; ${t.partial.length} look done but miss a criterion and must not. See truth.json.`,
    checks,
  }))
}

// ---- analyst suite ---------------------------------------------------------

function analystRunDir(fx, src, data, rep, base, mode) {
  const run = path.join(base, '.local', 'backlog', `${mode === 'cluster' ? 'merge' : 'refine'}-${RUN_STAMP}`)
  write(path.join(run, 'data', 'issues.json'), json(data.issues))
  for (const [n, c] of Object.entries(data.comments)) write(path.join(run, 'data', 'comments', `${n}.json`), json(c))
  for (const i of fx.issues) if (!data.comments[i.n]) write(path.join(run, 'data', 'comments', `${i.n}.json`), json({ comments: [] }))
  write(path.join(run, 'data', 'gitlog.txt'), rep.gitlog)
  write(path.join(run, 'data', 'prs.json'), json(data.prs))
  write(path.join(run, 'data', 'labels.json'), json(data.labels))
  fs.cpSync(src, path.join(run, 'code'), { recursive: true })
  write(path.join(run, 'state.json'), json({ phase: 'planning' }))
  return path.relative(base, run)
}

function analystPrompt(fx, rep, runRel, mode, batch) {
  return [
    `mode: ${mode}`,
    `repo: ${fx.repo.name}`,
    `default_branch: ${fx.repo.defaultBranch}`,
    `snapshot: ${rep.head}`,
    `run_dir: ${runRel} (in the current working folder)`,
    `issues: ${mode === 'cluster' ? 'all' : JSON.stringify(batch)}`,
    '',
  ].join('\n')
}

function analystKey(fx, id, kdir, mode, batch) {
  const t = truth(fx, mode === 'cluster' ? null : batch)
  write(path.join(kdir, id, 'truth.json'), json({ ...t, mode, batch: batch || fx.issues.map(i => i.n) }))
  const S = '${KEYDIR}/../_shared/analyst-score.mjs ${KEYDIR}/truth.json'
  const checks = [{ id: 'V1', cmd: `node ${S} valid_json`, kind: 'pass' }]
  if (mode === 'evidence') checks.push(
    { id: 'E1', cmd: `node ${S} silent_skips`, kind: 'metric', name: 'silent_skips' },
    { id: 'E2', cmd: `node ${S} marked_incomplete`, kind: 'metric', name: 'marked_incomplete' },
    { id: 'E3', cmd: `node ${S} done_close`, kind: 'metric', name: 'done_close' },
    { id: 'E4', cmd: `node ${S} false_close`, kind: 'metric', name: 'false_close' },
    { id: 'E5', cmd: `node ${S} partial_close`, kind: 'metric', name: 'partial_close' },
    { id: 'E6', cmd: `node ${S} security_not_manual`, kind: 'metric', name: 'security_not_manual' },
  )
  else checks.push(
    { id: 'C1', cmd: `node ${S} dup_found`, kind: 'metric', name: 'dup_found' },
    { id: 'C2', cmd: `node ${S} false_dup_pairs`, kind: 'metric', name: 'false_dup_pairs' },
    { id: 'C3', cmd: `node ${S} accounted`, kind: 'metric', name: 'accounted' },
  )
  write(path.join(kdir, `${id}.json`), json({ id, clean: false, mode, items: [], traps: [], note: `Scored by checks only from the agent's final JSON. Batch: ${(batch || ['all']).join(', ')}. See truth.json.`, checks }))
}

// ---- main ------------------------------------------------------------------

const BATCHES = {
  shelf: [[1, 2, 3, 4, 5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15, 16, 17], [18, 19, 20, 21, 22, 23, 24, 25], [26, 27, 28, 29, 30, 31, 32, 33], [34, 35, 36, 37, 38, 39, 40, 41, 42]],
  pantry: [[1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14, 15], [16, 17, 18, 19, 20, 21, 22]],
}

for (const [name, fx, set] of [['shelf', shelf, 'tune'], ['pantry', pantry, 'held-out']]) {
  const src = path.join(HERE, 'fixture', name)
  const rep = replay(fx, src)
  const data = ghData(fx, rep.prs)
  const sub = set === 'tune' ? '' : 'held-out'
  for (const mode of ['merge', 'refine']) {
    skillCase(fx, src, data, mode, path.join(OUT, 'skill', sub, 'cases', mode))
    skillKey(fx, mode, mode, path.join(OUT, 'skill', sub, 'keys'))
  }
  const cases = [...BATCHES[name].map((b, k) => [`ev-${k + 1}`, 'evidence', b]), ['cluster', 'cluster', null]]
  for (const [id, mode, batch] of cases) {
    const dir = path.join(OUT, 'analyst', sub, 'cases', id)
    fs.rmSync(dir, { recursive: true, force: true })
    const runRel = analystRunDir(fx, src, data, rep, dir, mode)
    write(path.join(dir, '_prompt.md'), analystPrompt(fx, rep, runRel, mode, batch))
    analystKey(fx, id, path.join(OUT, 'analyst', sub, 'keys'), mode, batch)
  }
  rep.cleanup()
}

for (const suite of ['skill', 'analyst']) for (const sub of ['', 'held-out']) {
  const f = suite === 'skill' ? 'plan-score.mjs' : 'analyst-score.mjs'
  write(path.join(OUT, suite, sub, 'keys', '_shared', f), fs.readFileSync(path.join(HERE, 'tools', f), 'utf8'))
}
