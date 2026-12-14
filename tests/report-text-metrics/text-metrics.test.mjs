// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Fixture tests for skills/report/scripts/text-metrics.mjs, run by Gate 23.
// A made-up report with known counts: the script must find the long sentence,
// count sections and the executive summary exactly, list the planted heading
// and number-format candidates, leave code and tables out, and give the same
// numbers on every run. The command-line tests run the real script as a process.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { measure, render } from '../../skills/report/scripts/text-metrics.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const SCRIPT = path.join(here, '../../skills/report/scripts/text-metrics.mjs')

const n = k => Array.from({ length: k }, (_, i) => `word${i + 1}`).join(' ')

// Line numbers matter: keep this layout.
const REPORT = `---
title: Fixture report
---

# Fixture report

## Executive summary

The board should approve the new system now. Errors fell by 12% in the pilot, e.g. in billing.

${n(19)}.

## Key Findings And Actions

${n(45)}.

Dr. Smith wrote 3.5 pages on 11/15/2026. Revenue reached $4,500 on March 3, 2026.

- Data Quality
- 5 teams joined in Section 2 and saw 20% gains.

| Branch Name | Error rate |
|---|---|
| North ${n(30)} | 5 |

\`\`\`text
${n(80)}. This code is not prose.
\`\`\`

## Next steps

Twelve teams are trained by the vendor. 4 teams remain.
`

test('the longest sentence and every sentence over 40 words are found, with their lines', () => {
  const r = measure(REPORT)
  assert.deepEqual({ words: r.longest.words, line: r.longest.line }, { words: 45, line: 15 })
  assert.deepEqual(r.over40.map(s => [s.line, s.words]), [[15, 45]])
})

test('sections and the executive summary are counted exactly; code, tables, and front matter are not', () => {
  const r = measure(REPORT)
  const byHeading = Object.fromEntries(r.sections.map(s => [s.heading, [s.words, s.sentences]]))
  assert.deepEqual(byHeading['## Executive summary'], [37, 3])
  assert.deepEqual(byHeading['## Next steps'], [10, 2])
  assert.equal(r.summary.words, 37)
  assert.equal(r.summary.paragraphs, 2)
  assert.equal(r.words, r.sections.reduce((a, s) => a + s.words, 0))
  assert.equal(r.summary.share, Math.round(37 / r.words * 1000) / 10)
  assert.ok(!JSON.stringify(r).includes('This code is not prose'))
  assert.ok(!JSON.stringify(r).includes('word30 |'))
})

test('abbreviations and decimals do not end a sentence', () => {
  const r = measure('# T\n\nDr. Smith read 3.5 pages, e.g. the annex, at 9 a.m. today. Then she left.\n')
  assert.equal(r.sentences, 2)
})

test('heading, table-header, and list-item case candidates are listed', () => {
  const r = measure(REPORT)
  const got = r.caseCandidates.map(c => `${c.line} ${c.where}: ${c.words.join(',')}`)
  assert.deepEqual(got, ['13 heading: Findings,And,Actions', '22 table header: Name', '19 list item: Quality'])
})

test('number and date formats outside the house rules are listed', () => {
  const r = measure(REPORT)
  const got = r.numbers.map(x => `${x.line} ${x.kind}: ${x.text}`)
  assert.deepEqual(got, [
    '17 currency symbol, not code: $4,500',
    '17 date not in DD Month YYYY form: 11/15/2026',
    '17 date not in DD Month YYYY form: March 3, 2026',
    '20 number under 10 in digits: 5 teams',
    '32 number 10 or above in words: Twelve',
    '32 number under 10 in digits: 4 teams',
    '32 sentence starts with a digit: 4 teams remain.'
  ])
})

test('passive candidates are listed for the checker to judge', () => {
  const r = measure(REPORT)
  assert.deepEqual(r.passive.list.map(p => [p.line, p.phrase]), [[32, 'are trained']])
  assert.equal(r.passive.of, r.sentences)
})

test('the same report gives the same numbers on every run', () => {
  const a = render(measure(REPORT), 'r.md'); const b = render(measure(REPORT), 'r.md')
  assert.equal(a, b)
  assert.match(a, /^TEXT METRICS \(script\)/)
})

function run(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' })
}

test('command line: a file, a folder read in name order, JSON, and exit 2 on bad input', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'text-metrics-'))
  try {
    const file = path.join(dir, 'report.md'); fs.writeFileSync(file, REPORT)
    const one = run([file])
    assert.equal(one.status, 0)
    assert.match(one.stdout, /longest sentence: 45 words, line 15:/)
    const folder = path.join(dir, 'parts'); fs.mkdirSync(folder)
    fs.writeFileSync(path.join(folder, '02-body.md'), `## Body\n\n${n(41)}.\n`)
    fs.writeFileSync(path.join(folder, '01-summary.md'), '# Report\n\n## Executive summary\n\nApprove it now.\n')
    const many = run([folder])
    assert.equal(many.status, 0)
    assert.match(many.stdout, /longest sentence: 41 words, 02-body\.md line 3:/)
    assert.match(many.stdout, /executive summary: 01-summary\.md line 3 "Executive summary": 3 words/)
    assert.equal(JSON.parse(run([file, '--json']).stdout).longest.words, 45)
    const empty = path.join(dir, 'empty.md'); fs.writeFileSync(empty, '\n \n')
    for (const args of [[], [path.join(dir, 'none.md')], [empty], [file, '--bogus'], [fs.mkdtempSync(path.join(dir, 'x-'))]]) {
      const r = run(args)
      assert.equal(r.status, 2, `args ${args.join(' ')}`)
      assert.equal(r.stderr.trim().split('\n').length, 1)
      assert.match(r.stderr, /^text-metrics: /)
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
