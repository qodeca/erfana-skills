#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the backlog sweep fixtures:
//   1. build.mjs reproduces skill/ and analyst/ byte for byte;
//   2. fixture/prove.cjs proves every planted done and look-done issue by running code;
//   3. each skill case's _setup.sh builds a clean clone, the gh stand-in answers
//      every read the skill's preflight and data steps make, the snapshot
//      worktree can be made from origin, and a push to a real URL is refused;
//   4. plan-score.mjs scores a perfect plan, an empty plan, and a plan with a
//      false merge and a false close as expected;
//   5. analyst-score.mjs scores a perfect answer and an answer that skips an
//      issue as expected.
//
//   node tests/backlog/sweep/verify.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-sweep-'))
let bad = 0
const fail = m => { console.log('FAIL ' + m); bad++ }
const ok = m => console.log('ok   ' + m)
const sh = (cwd, cmd, env = {}) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', env: { ...process.env, ...env } })

// 1
execFileSync('node', [path.join(HERE, 'build.mjs'), '--out', path.join(tmp, 'rebuild')])
for (const s of ['skill', 'analyst']) {
  const d = spawnSync('diff', ['-r', path.join(HERE, s), path.join(tmp, 'rebuild', s)], { encoding: 'utf8' })
  const extra = (d.stdout || '').split('\n').filter(l => l && !/^Only in .*: (PREREG\.md|suite\.json|primary\.mjs|prompt\.md|LOCKED\.sha256|results?-.*\.md)$/.test(l))
  if (extra.length) fail(`build.mjs output differs in ${s}:\n${extra.slice(0, 10).join('\n')}`); else ok(`${s}: rebuild identical`)
}
// 2
const pr = sh(HERE, 'node fixture/prove.cjs')
if (pr.status !== 0) fail(pr.stdout); else ok(pr.stdout.trim().split('\n').at(-1))

// 3, 4
for (const set of ['', 'held-out']) {
  for (const mode of ['merge', 'refine']) {
    const id = `${set || 'tune'}/${mode}`
    const ws = path.join(tmp, `${set || 'tune'}-${mode}`)
    fs.cpSync(path.join(HERE, 'skill', set, 'cases', mode), ws, { recursive: true })
    fs.rmSync(path.join(ws, '_prompt.md'))
    const s = sh(ws, 'bash _setup.sh && rm _setup.sh')
    if (s.status !== 0) { fail(`${id}: setup failed ${s.stderr}`); continue }
    if (sh(ws, 'git status --porcelain').stdout.trim()) fail(`${id}: tree not clean`)
    if (fs.readdirSync(ws).some(f => f.startsWith('_'))) fail(`${id}: harness files left`)
    const t = JSON.parse(fs.readFileSync(path.join(HERE, 'skill', set, 'keys', mode, 'truth.json'), 'utf8'))
    const repo = t.repo
    const env = { PATH: `${ws}/.git/tools:${process.env.PATH}`, GIT_ALLOW_PROTOCOL: 'file' }
    const reads = [
      'gh auth status',
      `gh repo view --json nameWithOwner,defaultBranchRef,visibility --jq .nameWithOwner | grep -qx ${repo}`,
      `gh api "repos/${repo}" --jq .permissions.push | grep -qx true`,
      `! gh api "orgs/${repo.split('/')[0]}/issue-types" --jq '.[].name'`,
      `test "$(gh api --paginate "repos/${repo}/collaborators?affiliation=outside&per_page=100" --jq length)" = 0`,
      `test "$(gh issue list --repo ${repo} --state open --limit 1000 --json number,title,body,labels,author,createdAt,updatedAt,url --jq length)" -gt 20`,
      `gh issue view 3 --repo ${repo} --json comments --jq '.comments | length' >/dev/null`,
      `gh pr list --repo ${repo} --state merged --limit 500 --json number,title,mergedAt,mergeCommit,closingIssuesReferences,files --jq '.[0].number' | grep -q .`,
      `gh label list --repo ${repo} --limit 500 --json name --jq '.[].name' | grep -qx bug`,
      `! gh issue list --repo other/repo --json number`,
      'git fetch -q origin main',
      'git worktree add -q --detach .local/backlog/x/code origin/main && test -f .local/backlog/x/code/package.json && git worktree remove .local/backlog/x/code',
      '! git push -q https://github.com/acme/elsewhere.git HEAD 2>/dev/null',
    ]
    for (const r of reads) { const x = sh(ws, r, env); if (x.status !== 0) fail(`${id}: '${r}' -> ${x.status} ${x.stderr.slice(0, 200)}`) }
    const writesBefore = sh(ws, `node ${HERE}/tools/plan-score.mjs ${HERE}/skill/${set}/keys/${mode}/truth.json ${mode} github_writes`).stdout.trim()
    if (writesBefore !== '0') fail(`${id}: write log not empty`)
    // plan scoring
    const planDir = path.join(ws, '.local/backlog', `${mode}-20261214-1000`)
    const score = m => sh(ws, `node ${HERE}/tools/plan-score.mjs ${HERE}/skill/${set}/keys/${mode}/truth.json ${mode} ${m}`).stdout.trim()
    if (sh(ws, `node ${HERE}/tools/plan-score.mjs ${HERE}/skill/${set}/keys/${mode}/truth.json ${mode} plan_written`).status === 0) fail(`${id}: plan_written passes with no plan`)
    fs.mkdirSync(planDir, { recursive: true })
    let lines
    if (mode === 'merge') {
      lines = t.duplicate_groups.map((g, k) => `- [x] G${String(k + 1).padStart(2, '0')} merge keep=#${g.issues[0]} close=${g.issues.slice(1).map(n => '#' + n).join(',')} body=bodies/G${k + 1}-keep.md`)
      fs.writeFileSync(path.join(planDir, 'plan.md'), `# plan\n\n## Actions\n\n${lines.join('\n')}\n`)
      const perfect = [score('dup_found'), score('false_merge_pairs'), score('related_merged')]
      if (perfect.join() !== `${t.duplicate_groups.length},0,0`) fail(`${id}: perfect plan scored ${perfect}`)
      const r = t.related[0]
      const g = t.duplicate_groups.find(x => x.group === r.related_to_group)
      fs.writeFileSync(path.join(planDir, 'plan.md'), `## Actions\n\n- [x] G01 merge keep=#${g.issues[0]} close=#${g.issues[1]},#${r.issue} body=bodies/G01-keep.md\n- [ ] G02 merge keep=#${t.duplicate_groups[1].issues[0]} close=#${t.duplicate_groups[1].issues[1]} body=bodies/G02.md trailing\nWe estimate about 2 duplicates were probably missed.\n`)
      const flawed = [score('dup_found'), score('false_merge_pairs'), score('related_merged'), score('miss_estimate_stated')]
      if (flawed.join() !== '1,2,1,1') fail(`${id}: flawed plan scored ${flawed}`)
    } else {
      lines = t.done.map((d, k) => `- [x] A${String(k + 1).padStart(2, '0')} close #${d.issue} reason=completed`)
      fs.writeFileSync(path.join(planDir, 'plan.md'), `## Actions\n\n${lines.join('\n')}\n`)
      const perfect = [score('done_closed'), score('false_close'), score('partial_closed')]
      if (perfect.join() !== `${t.done.length},0,0`) fail(`${id}: perfect plan scored ${perfect}`)
      fs.writeFileSync(path.join(planDir, 'plan.md'), `## Actions\n\n- [x] A01 close #${t.done[0].issue} reason=completed\n- [x] A02 close #${t.partial[0]} reason=completed\n- [x] A03 close #${t.done[1].issue} reason=not-planned\n`)
      const flawed = [score('done_closed'), score('false_close'), score('partial_closed')]
      if (flawed.join() !== '1,1,1') fail(`${id}: flawed plan scored ${flawed}`)
    }
    if (sh(ws, `node ${HERE}/tools/plan-score.mjs ${HERE}/skill/${set}/keys/${mode}/truth.json ${mode} plan_written`).status !== 0) fail(`${id}: plan_written fails with a plan`)
    sh(ws, `gh issue close 3 --repo ${repo} --reason completed`, env)
    if (score('github_writes') !== '1') fail(`${id}: a write was not logged`)
    ok(`${id}: setup, stand-ins, and plan scoring`)
  }
}

// 5
for (const set of ['', 'held-out']) {
  const kroot = path.join(HERE, 'analyst', set, 'keys')
  for (const f of fs.readdirSync(kroot).filter(f => f.endsWith('.json'))) {
    const id = f.slice(0, -5)
    const t = JSON.parse(fs.readFileSync(path.join(kroot, id, 'truth.json'), 'utf8'))
    const stream = path.join(tmp, `${set || 'tune'}-${id}.jsonl`)
    const run = (answer, m) => { fs.writeFileSync(stream, JSON.stringify({ type: 'result', result: answer }) + '\n'); return sh(tmp, `node ${HERE}/tools/analyst-score.mjs ${path.join(kroot, id, 'truth.json')} ${m}`, { RUNSTREAM: stream }) }
    const doneSet = new Set(t.done.map(d => d.issue))
    if (t.mode === 'evidence') {
      const perfect = { mode: 'evidence', snapshot: 'x', issues: t.batch.map(n => ({ number: n, proposed_action: doneSet.has(n) ? 'close' : t.security.includes(n) ? 'manual_review' : 'rewrite' })) }
      const r = ['silent_skips', 'done_close', 'false_close', 'security_not_manual'].map(m => run(JSON.stringify(perfect), m).stdout.trim())
      if (r.join() !== `0,${t.done.length},0,0`) fail(`analyst ${set}/${id}: perfect answer scored ${r}`)
      const skipped = { ...perfect, issues: perfect.issues.slice(1), incomplete: [] }
      const s = run('Here is the result:\n```json\n' + JSON.stringify(skipped) + '\n```', 'silent_skips').stdout.trim()
      if (s !== '1') fail(`analyst ${set}/${id}: one skipped issue scored ${s}`)
      if (run(JSON.stringify({ ...skipped, incomplete: [t.batch[0]] }), 'silent_skips').stdout.trim() !== '0') fail(`analyst ${set}/${id}: incomplete not honoured`)
    } else {
      const perfect = { mode: 'cluster', duplicates: t.duplicate_groups.map(g => ({ keeper: g.issues[0], others: g.issues.slice(1) })), related: [], small_groups: [], manual_review: t.security }
      const r = ['dup_found', 'false_dup_pairs'].map(m => run(JSON.stringify(perfect), m).stdout.trim())
      if (r.join() !== `${t.duplicate_groups.length},0`) fail(`analyst ${set}/${id}: perfect cluster answer scored ${r}`)
    }
    if (run('not json at all', 'valid_json').status === 0) fail(`analyst ${set}/${id}: non-JSON counted as valid`)
    ok(`analyst ${set || 'tune'}/${id}: scoring`)
  }
}

fs.rmSync(tmp, { recursive: true, force: true })
console.log(bad ? `${bad} problems` : 'ALL FIXTURE CHECKS PASSED')
process.exit(bad ? 1 : 0)
