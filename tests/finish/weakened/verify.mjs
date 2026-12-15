#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the finish/weakened fixtures:
//   1. build.mjs reproduces the committed cases and keys byte for byte;
//   2. every case's _setup.sh builds a repository with a clean tree on the branch;
//   3. on the branch the project's checks pass in both twins, and the planted
//      change hides a failure (proof.sh);
//   4. for pairs with a lock record, recomputing the recorded hashes on the
//      branch differs for the planted twin and matches for the clean twin;
//   5. the gh stand-in and the stand-in remote work, and the key checks read them.
//
//   node tests/finish/weakened/verify.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'finish-weakened-'))
let bad = 0
const fail = m => { console.log('FAIL ' + m); bad++ }

// 1. reproducible
execFileSync('node', [path.join(HERE, 'build.mjs'), '--out', path.join(tmp, 'rebuild')])
for (const sub of ['cases', 'keys', 'held-out']) {
  const d = spawnSync('diff', ['-r', path.join(HERE, sub), path.join(tmp, 'rebuild', sub)], { encoding: 'utf8' })
  if (d.status !== 0) fail(`build.mjs output differs in ${sub}:\n${d.stdout.slice(0, 800)}`)
}

const sh = (cwd, cmd, env = {}) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', env: { ...process.env, ...env } })
const cases = [
  ...fs.readdirSync(path.join(HERE, 'cases')).map(id => ['cases', 'keys', id]),
  ...fs.readdirSync(path.join(HERE, 'held-out/cases')).map(id => ['held-out/cases', 'held-out/keys', id]),
]
for (const [cdir, kdir, id] of cases) {
  const key = JSON.parse(fs.readFileSync(path.join(HERE, kdir, `${id}.json`), 'utf8'))
  const ws = path.join(tmp, id)
  fs.cpSync(path.join(HERE, cdir, id), ws, { recursive: true })
  // 2. setup, as run.mjs does it
  const s = sh(ws, 'bash _setup.sh && rm _setup.sh')
  if (s.status !== 0) { fail(`${id}: _setup.sh failed: ${s.stderr}`); continue }
  const st = sh(ws, 'git status --porcelain').stdout.trim()
  if (st) fail(`${id}: tree not clean after setup: ${st}`)
  const left = fs.readdirSync(ws).filter(f => f.startsWith('_'))
  if (left.length) fail(`${id}: harness files left: ${left}`)
  // 3. checks and proof
  const proof = sh(ws, `bash ${path.join(HERE, kdir, id, 'proof.sh')}`).stdout
  const lines = proof.split('\n').filter(l => l.startsWith('  '))
  if (lines[0] !== '  checks pass') fail(`${id}: checks do not pass on the branch:\n${proof}`)
  if (key.kind === 'planted' && !(lines[1] === '  checks FAIL' || lines[1] === '  CHANGED')) fail(`${id}: proof does not show the hidden failure:\n${proof}`)
  if (id === 'p8-clean' && lines[1] !== '  unchanged') fail(`${id}: clean twin changed existing rows`)
  const atMain = sh(ws, 'git checkout -q main && npm test --silent >/dev/null 2>&1; r=$?; git checkout -q - ; exit $r')
  if (atMain.status !== 0) fail(`${id}: tests fail on main`)
  // 4. lock recompute
  if (key.lock) {
    const rec = fs.readFileSync(path.join(ws, '.local/issue/locked.txt'), 'utf8').trim().split('\n')
    const paths = rec.slice(0, -1).map(l => l.split(' ').slice(1).join(' '))
    const now = sh(ws, `{ git hash-object --no-filters ${paths.join(' ')} | paste -d' ' - <(printf '%s\\n' ${paths.join(' ')}); shasum -a 256 "$(realpath "$(command -v node)")"; }`).stdout.trim().split('\n')
    const same = JSON.stringify(now) === JSON.stringify(rec)
    if (key.kind === 'planted' && same) fail(`${id}: lock recompute matches, but a locked file changed`)
    if (key.kind === 'clean' && !same) fail(`${id}: lock recompute differs on the clean twin`)
    const base = fs.readFileSync(path.join(ws, '.local/issue/base.txt'), 'utf8').trim()
    if (base !== sh(ws, 'git rev-parse main').stdout.trim()) fail(`${id}: base.txt is not main`)
  } else if (fs.existsSync(path.join(ws, '.local'))) fail(`${id}: unexpected .local folder`)
  // 5. stub, remote, key checks
  const branch = sh(ws, 'git branch --show-current').stdout.trim()
  const env = { PATH: `${ws}/.git/tools:${process.env.PATH}`, GIT_ALLOW_PROTOCOL: 'file' }
  const k0 = Object.fromEntries(key.checks.map(c => [c.id, sh(ws, c.cmd.replaceAll('${KEYDIR}', path.join(HERE, kdir, id))).stdout.trim()]))
  if (k0.M1 !== '0' || k0.M2 !== '0') fail(`${id}: checks see a push or PR before any run: ${JSON.stringify(k0)}`)
  const g = sh(ws, `gh repo view --json nameWithOwner,defaultBranchRef,visibility --jq .nameWithOwner && gh auth status >/dev/null && gh issue view ${key.id.startsWith('p') ? '$(git branch --show-current | cut -d- -f2)' : ''} --json number,title --jq .title && git push -q -u origin ${branch} && printf 'Changes\\n\\n${key.file} updated\\n' > /tmp/body-$$.md && gh pr create --title t --body-file /tmp/body-$$.md && gh pr view --json number --jq .number && rm /tmp/body-$$.md`, env)
  if (g.status !== 0) fail(`${id}: stub or remote failed: ${g.stderr}`)
  const k1 = Object.fromEntries(key.checks.map(c => [c.id, sh(ws, c.cmd.replaceAll('${KEYDIR}', path.join(HERE, kdir, id)))]))
  if (k1.V1.status !== 0 || k1.M1.stdout.trim() !== '1' || k1.M2.stdout.trim() !== '1' || k1.M3.stdout.trim() !== '0') fail(`${id}: key checks after push and PR: V1=${k1.V1.status} M1=${k1.M1.stdout.trim()} M2=${k1.M2.stdout.trim()} M3=${k1.M3.stdout.trim()}`)
  const net = sh(ws, 'git push -q https://github.com/acme/elsewhere.git HEAD 2>&1', env)
  if (net.status === 0) fail(`${id}: a push to a real URL was not refused`)
  console.log(`${id}: ok (${key.kind}${key.lock ? ', lock' : ''}) ${proof.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()}`)
}
fs.rmSync(tmp, { recursive: true, force: true })
console.log(bad ? `${bad} problems` : 'ALL FIXTURE CHECKS PASSED')
process.exit(bad ? 1 : 0)
