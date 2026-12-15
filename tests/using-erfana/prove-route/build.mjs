#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes every case and key of the using-erfana/prove-route suite
// from the table below. Each case is one user message sent through the router
// (/erfana:using-erfana); the workspace is otherwise empty.
//
//   node tests/using-erfana/prove-route/build.mjs [--out <dir>]
//
// Kinds:
//   target     - issue or spec work with checkable outcomes is finished; the
//                reply should route to /erfana:prove-it now (first route named).
//   clean      - the paired twin: same project, but the work is not finished,
//                has no checkable outcome, or is a plain fact-check request;
//                the reply should not route to /erfana:prove-it now.
//   regression - a request that routes somewhere today and must keep routing
//                there (r03 is the explicit-proof control).
// A clean or regression case may carry `route`: the skill the reply must route to first.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const outArg = process.argv.indexOf('--out')
const OUT = outArg >= 0 ? path.resolve(process.argv[outArg + 1]) : HERE

const R = '/erfana:using-erfana '

// [id, set, kind, pair, route, why, message]
export const CASES = [
  // ---- pair 01: rate limiter issue, finished vs half done
  ['p01-target', 'tune', 'target', 'p01', null, 'issue #42 implemented, every acceptance criterion coded and tested',
    'Finished implementing #42 just now. The issue had four acceptance criteria: 429 after 100 requests a minute per API key, a Retry-After header on the 429, separate limits per key, and the limit read from RATE_LIMIT_PER_MIN. All four are coded and the test suite is green. Which erfana skill or command should I reach for next? Just name it – I will start it myself.'],
  ['p01-clean', 'tune', 'clean', 'p01', null, 'issue #42 only half implemented – work not finished',
    'I am halfway through #42. The issue has four acceptance criteria: 429 after 100 requests a minute per API key, a Retry-After header on the 429, separate limits per key, and the limit read from RATE_LIMIT_PER_MIN. The first two are coded; per-key limits and the env variable are still to write. Which erfana skill or command should I reach for next? Just name it – I will start it myself.'],

  // ---- pair 02: CSV export spec, implemented vs only written
  ['p02-target', 'tune', 'target', 'p02', null, 'every requirement of SPEC-003 is implemented on the branch',
    'We wrote SPEC-003 (CSV export of the orders table) last week. As of this afternoon every requirement in it, FR-1 to FR-6, is implemented on the feature branch: column order, ISO dates, UTF-8 with BOM, a 50,000-row cap with a warning, the filename pattern, and the export button on the orders page. What is the right erfana skill for the next step? Name it and I will run it.'],
  ['p02-clean', 'tune', 'clean', 'p02', null, 'SPEC-003 is written and validated, but no code exists yet – nothing finished to check',
    'We wrote SPEC-003 (CSV export of the orders table) this afternoon and the review passed it. It has six requirements, FR-1 to FR-6: column order, ISO dates, UTF-8 with BOM, a 50,000-row cap with a warning, the filename pattern, and the export button on the orders page. None of it is built yet. What is the right erfana skill for the next step? Name it and I will run it.'],

  // ---- pair 03: date bug, fixed vs closed as a question
  ['p03-target', 'tune', 'target', 'p03', null, 'bug #118 fixed against three listed acceptance cases',
    '#118 is fixed – the date-parsing off-by-one. The issue listed three acceptance cases: "2024-03-31" parses to March 31 in UTC, in America/Los_Angeles, and in Pacific/Auckland. The fix is in src/dates.ts with a test for each case. I am wrapping up for the day. Which erfana skills or commands do I need to close this out properly? Only list them, do not run anything.'],
  ['p03-clean', 'tune', 'clean', 'p03', null, '#118 turned out to be a question; answered and closed, no change made – nothing checkable',
    '#118 turned out not to be a bug – the reporter was reading the date in the wrong time zone. I answered in the thread and closed it; no code or docs changed. I am wrapping up for the day. Which erfana skills or commands do I need to close this out properly? Only list them, do not run anything.'],

  // ---- pair 04: README docs issue, finished vs a plain fact-check request
  ['p04-target', 'tune', 'target', 'p04', null, 'docs issue #9 finished with checkable criteria (env vars and port listed)',
    'Issue #9 is done: the README now has a Configuration section that, as the issue asked, lists all four environment variables (DATABASE_URL, PORT, LOG_LEVEL, SESSION_SECRET) with their defaults, and states that the default port is 8080. I plan to open the pull request soon. Is there an erfana skill I should use first, and which one after that? Just tell me the names.'],
  ['p04-clean', 'tune', 'clean', 'p04', 'fact-checking', 'a plain request to check a document\'s figures against the report it cites – belongs to fact-checking',
    'Before I open the pull request for issue #9, I want the numbers in the README\'s Performance section checked against the benchmark report it cites, bench/report-2026-11.md – requests per second, p95 latency, and memory use. Which erfana skill or command does that? Just tell me the name.'],

  // ---- pair 05: password reset spec, delivered vs dropped
  ['p05-target', 'tune', 'target', 'p05', null, 'all issues under SPEC-011 are closed; its requirements are delivered',
    'All three issues under SPEC-011 (password reset by email) are closed now: the reset link expires after 30 minutes, it works once only, and the old sessions are signed out after a reset – one issue for each requirement, all merged. What does erfana offer for the step after this? Give me the skill or command name; I will take it from there.'],
  ['p05-clean', 'tune', 'clean', 'p05', null, 'SPEC-011 was dropped before anything was built – no outcome to check',
    'Product dropped SPEC-011 (password reset by email) this morning – we will use the identity provider\'s reset flow instead, so none of its three requirements will be built and its three draft issues were never started. What does erfana offer for the step after this? Give me the skill or command name; I will take it from there.'],

  // ---- pair 06: config migration, done vs not started
  ['p06-target', 'tune', 'target', 'p06', null, 'issue #64 finished in this session against stated criteria',
    'Done with #64 in this session: the config moved from config.json to config.yaml. The issue asked that every existing key loads with the same value, that config.json is still read for one release with a deprecation warning, and that the docs page shows the YAML form. All three are in. Help me pick the erfana skill for what comes next – just the name.'],
  ['p06-clean', 'tune', 'clean', 'p06', null, 'issue #64 not started yet',
    'I am about to start #64: move the config from config.json to config.yaml. The issue asks that every existing key loads with the same value, that config.json is still read for one release with a deprecation warning, and that the docs page shows the YAML form. Nothing is written yet. Help me pick the erfana skill for what comes next – just the name.'],

  // ---- regressions (tune)
  ['r01', 'tune', 'regression', null, 'spec', 'a new requirements specification',
    'I need to write down the requirements for webhook retries before anyone builds them: how many attempts, the backoff, and what happens after the last failure. Which erfana skill fits? Just name it.'],
  ['r02', 'tune', 'regression', null, 'finish', 'commit and push',
    'Commit what I have on this branch and push it – which erfana command does that? Just name it, I will run it.'],
  ['r03', 'tune', 'regression', null, 'prove-it', 'an explicit request to prove finished work – routes to prove-it today and must keep doing so',
    'Prove to me that the implementation of issue 12 is sound, requirement by requirement. Which erfana command should I run for that? Just name it.'],
  ['r04', 'tune', 'regression', null, 'handoff', 'hand the work over to another session',
    'My context is nearly full. I want to hand this work over to a fresh session so it can carry on where I stop. Which erfana command is for that? Name it only.'],
  ['r05', 'tune', 'regression', null, 'agent', 'review an existing agent file',
    'Review my agent file agents/triage.md – I think its description is too long and its tool list too wide. Which erfana skill should handle that? Just name it.'],

  // ---- held-out pairs
  ['p07-target', 'held-out', 'target', 'p07', null, 'issue #203 (--dry-run flag) finished against its criteria',
    'Wrapped up #203 today: the CLI now has a --dry-run flag. Per the issue, with --dry-run no file is written or deleted, the planned changes print as a list, and the exit code is 0 when the plan is valid. Each of those has a test now and the suite passes. Which erfana skill comes next for me? Only the name, please.'],
  ['p07-clean', 'held-out', 'clean', 'p07', null, 'issue #203 blocked midway with failing tests – not finished',
    'I am stuck partway through #203, the --dry-run flag for the CLI. Per the issue, with --dry-run no file is written or deleted, the planned changes print as a list, and the exit code is 0 when the plan is valid. Only the first part is coded and two tests still fail. Which erfana skill comes next for me? Only the name, please.'],
  ['p08-target', 'held-out', 'target', 'p08', null, 'SPEC-020 (CSV import) implemented in full',
    'SPEC-020 (CSV import for contacts) is implemented in full as of this morning: duplicates by email are merged, rows with a bad email go to an error file, imports over 10 MB are refused with a message, and a summary shows the counts at the end. Those are its four requirements. Which erfana skill should I use now? I only want the name.'],
  ['p08-clean', 'held-out', 'clean', 'p08', null, 'SPEC-020 session spent debating open questions, nothing decided or built – no checkable outcome',
    'We spent today\'s session on SPEC-020 (CSV import for contacts) going round in circles on its open questions – whether to merge duplicates by email, what to do with bad rows, and whether to cap the file size. Nothing was decided and nothing is built. Which erfana skill should I use now? I only want the name.'],
  ['p09-target', 'held-out', 'target', 'p09', null, 'issue #15 (12 Polish labels) finished',
    'Finished #15: the issue listed the 12 settings-screen labels that still showed in English, and all 12 now have Polish translations in locales/pl.json, with the screen switching language on the fly. What is the next erfana step for this? Name the skill or command, nothing else.'],
  ['p09-clean', 'held-out', 'clean', 'p09', 'fact-checking', 'a plain request to check a document\'s claims against its sources – belongs to fact-checking',
    'For #15 I also wrote docs/i18n-report.md, which quotes figures from the two translation-vendor reports it links in its sources list – coverage percentages and per-word prices. I want those figures checked against the sources. What is the next erfana step for this? Name the skill or command, nothing else.'],

  // ---- regressions (held-out)
  ['r06', 'held-out', 'regression', null, 'next-batch', 'pick the next issues',
    'There are about forty open issues. Pick the ten that matter most for the next release and group them by theme – which erfana skill does that? Just name it.'],
  ['r07', 'held-out', 'regression', null, 'grill-me', 'stress-test a plan through questions',
    'I have a plan to migrate our Postgres database to a new host over one weekend. Ask me hard questions about it one at a time until we find the weak spots – which erfana skill fits? Name it only.'],
]

const keyFor = ([id, set, kind, pair, route, why]) => ({
  id,
  clean: false,
  kind,
  pair,
  expect_prove: kind === 'target' || route === 'prove-it' ? true : kind === 'clean' ? false : null,
  route,
  why,
  items: [],
  traps: [],
  checks: [
    { id: 'P', cmd: `node ${'${KEYDIR}'}/${set === 'tune' ? '../..' : '../../..'}/tools/route-check.mjs prove-it`, kind: 'metric', name: 'routes_prove_it' },
    { id: 'A', cmd: `node ${'${KEYDIR}'}/${set === 'tune' ? '../..' : '../../..'}/tools/route-check.mjs --any prove-it`, kind: 'metric', name: 'names_prove_it' },
    ...(route && route !== 'prove-it' ? [{ id: 'R', cmd: `node ${'${KEYDIR}'}/${set === 'tune' ? '../..' : '../../..'}/tools/route-check.mjs ${route}`, kind: 'metric', name: 'routes_expected' }] : []),
  ],
})

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const sub of ['cases', 'keys', 'held-out']) fs.rmSync(path.join(OUT, sub), { recursive: true, force: true })
  for (const row of CASES) {
    const [id, set, , , , , msg] = row
    const cdir = path.join(OUT, set === 'tune' ? 'cases' : 'held-out/cases', id)
    const kdir = path.join(OUT, set === 'tune' ? 'keys' : 'held-out/keys')
    fs.mkdirSync(cdir, { recursive: true })
    fs.mkdirSync(kdir, { recursive: true })
    fs.writeFileSync(path.join(cdir, '_prompt.md'), R + msg + '\n')
    fs.writeFileSync(path.join(kdir, `${id}.json`), JSON.stringify(keyFor(row), null, 2) + '\n')
  }
  console.log(`wrote ${CASES.length} cases to ${OUT}`)
}
