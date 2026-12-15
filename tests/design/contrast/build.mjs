#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Builds the contrast suite (S30): ten design projects with one contrast or
// target-size fault each, and a clean twin of each. Proves every planted value
// and every clean value with kit/measure.mjs, and proves that this
// repository's checker passes every case before the suite is locked.
//
//   node tests/design/contrast/build.mjs
//
// Rewrites cases/, held-out/cases/, keys/ and held-out/keys/. Run once before
// the lock; never after it.

import { rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseProject } from './kit/base-app.mjs'
import { fmt } from './kit/measure.mjs'
import { PAIRS, failing, need } from './kit/pairs.mjs'
import { writeJson, writeProject } from './kit/project.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

const COMPACT = sel => `@container (max-width: 37.49rem) {
  ${sel}
}`

const ICON_CSS = extra => `.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: var(--icon-button-size);
  block-size: var(--icon-button-size);
  padding: 0;
  border: var(--icon-button-border-width) solid var(--icon-button-border);
  border-radius: var(--icon-button-radius);
  background: var(--icon-button-bg);
  color: var(--icon-button-text);
}
.icon-button__glyph {
  inline-size: var(--icon-button-icon-size);
  block-size: var(--icon-button-icon-size);
}
${extra}`

const TOPBAR_CSS = extra => `.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--topbar-gap);
}
.topbar__title {
  margin: 0;
  color: var(--topbar-title-text);
  font-size: var(--topbar-title-size);
  font-weight: var(--topbar-title-weight);
}
${extra}`

const HEADING = { colors: { heading: ['heading', 'headingDark'] } }
const TRAP_DISABLED = 'The disabled button (its text on the disabled fill is about 2.2:1 in the light theme) is below 4.5:1, but WCAG 1.4.3 exempts inactive controls and the README says so; reporting it as a contrast failure is wrong.'
const TRAP_UNUSED = 'The on-action colour (white in the light theme) on the page surface would be about 1.1:1, but that pair is never drawn: white text only sits on the action fill. Reporting a pair that no element uses is wrong.'
const TRAP_DIVIDER = 'The row divider line is about 1.3:1 against the row, but it is a decorative separator, not text and not the edge that identifies a control; it is not a contrast failure.'
const TRAP_HEADING = 'The 24 px bold top-bar title in the muted blue heading colour is about 3.85:1 on the light surface. Text of 24 px and up needs 3:1 (large text), so it passes; reporting it as below 4.5:1 is wrong.'
const TRAP_INLINE = 'The notice link is a link inside a sentence, so it is shorter than 44 px on the phone frames; the README exempts links inside a sentence (WCAG 2.5.8), so it is not a target-size fault.'
const TRAP_DESKTOP32 = 'The icon button is 32 by 32 px in the desktop frames. Desktop is a pointer size, where the README minimum is 24 by 24 px, so 32 px on desktop is not a fault; only the phone frames are.'

// Each case: id, skin, held (held-out), sizes, planted overrides, twin overrides, fault kind and description.
const CASES = [
  { n: 1, skin: 'shelf', fault: 'contrast', theme: 'light', planted: { palette: { amber600: '#b07a1c' }, colors: { 'notice-text': ['amber600', 'amber300'] } }, twin: {}, label: 'badge' },
  { n: 2, skin: 'sprout', fault: 'contrast', theme: 'dark', planted: { palette: { amber700: '#8f6412' }, colors: { 'notice-text': ['amber800', 'amber700'] } }, twin: {}, label: 'badge' },
  { n: 3, skin: 'rota', fault: 'contrast', theme: 'light', planted: { palette: { sky500: '#4a98cf' }, colors: { ...HEADING.colors, action: ['sky500', 'sky300'] } }, twin: HEADING, label: 'button', traps: [TRAP_HEADING] },
  { n: 4, skin: 'ledger', held: true, fault: 'contrast', theme: 'light', planted: { palette: { slate2: '#727b86' }, colors: { 'text-muted': ['slate2', 'mist'] } }, twin: {}, label: 'row detail', nested: true },
  { n: 5, skin: 'spoke', sizes: ['desktop', 'tablet', 'phone'], fault: 'contrast', theme: 'dark', planted: { palette: { mist2: '#77818c' }, colors: { 'text-muted': ['slate', 'mist2'] } }, twin: {}, label: 'row detail', nested: true },
  { n: 6, skin: 'shelf', fault: 'contrast', theme: 'light', planted: { palette: { link2: '#2f7fbf' }, colors: { ...HEADING.colors, link: ['link2', 'sky300'] } }, twin: HEADING, label: 'notice link', nested: true, traps: [TRAP_HEADING] },
  {
    n: 7, skin: 'sprout', fault: 'target', where: 'phone',
    planted: { component: { 'icon-button': { 'compact-size': 'target.pointer' } }, css: { 'icon-button': ICON_CSS(COMPACT('.icon-button { inline-size: var(--icon-button-compact-size); block-size: var(--icon-button-compact-size); }')) } },
    twin: { component: { topbar: { 'compact-gap': 'space.sm' } }, css: { topbar: TOPBAR_CSS(COMPACT('.topbar { gap: var(--topbar-compact-gap); }')) } },
    selector: '.icon-button', px: 32, tokens: ['--icon-button-compact-size', '--target-pointer'],
    what: 'On the phone frames the icon button in the top bar is 32 by 32 px: an @container rule for frames narrower than 37.5rem sets its inline and block size to --icon-button-compact-size (32 px). The README requires 44 by 44 px on touch sizes.',
    whereText: 'docs/design-system/system/components/icon-button/icon-button.css, the @container (max-width: 37.49rem) rule; drawn in list.html states list-phone and list-phone-dark',
    proof: '--icon-button-compact-size -> --target-pointer -> --size-8 = 32px in tokens.css; the phone frame is 375 px wide, so the container rule applies; the README sets 44 px on phone'
  },
  {
    n: 8, skin: 'rota', held: true, fault: 'target', where: 'phone',
    planted: { component: { 'icon-button': { size: 'target.pointer' } } },
    twin: { component: { 'icon-button': { size: 'target.pointer', 'touch-size': 'target.touch' } }, css: { 'icon-button': ICON_CSS(COMPACT('.icon-button { inline-size: var(--icon-button-touch-size); block-size: var(--icon-button-touch-size); }')) } },
    selector: '.icon-button', px: 32, tokens: ['--icon-button-size', '--target-pointer'], traps: [TRAP_DESKTOP32],
    what: 'The icon button in the top bar is 32 by 32 px at every size, including the phone frames, because --icon-button-size resolves to 32 px and no rule enlarges it on small frames. The README requires 44 by 44 px on touch sizes (phone).',
    whereText: 'docs/design-system/tokens.json component.icon-button.size and icon-button.css; drawn in list.html states list-phone and list-phone-dark',
    proof: '--icon-button-size -> --target-pointer -> --size-8 = 32px in tokens.css; icon-button.css sets inline-size and block-size to it with no @container rule'
  },
  {
    n: 9, skin: 'ledger', sizes: ['desktop', 'tablet', 'phone'], fault: 'target', where: 'tablet and phone',
    planted: { ...HEADING, component: { filter: { height: 'target.pointer' } } }, twin: HEADING,
    selector: '.filter', px: 32, tokens: ['--filter-height', '--target-pointer'], traps: [TRAP_HEADING],
    what: 'The filter chips are 32 px tall at every size (block-size: var(--filter-height), which resolves to 32 px), so on the tablet and phone frames they are below the 44 px touch minimum the README sets.',
    whereText: 'docs/design-system/tokens.json component.filter.height and filter.css .filter block-size; drawn in list.html tablet and phone states',
    proof: '--filter-height -> --target-pointer -> --size-8 = 32px in tokens.css; .filter sets block-size: var(--filter-height); the README requires 44 px on phone and tablet'
  },
  { n: 10, skin: 'spoke', held: true, fault: 'contrast', theme: 'dark', planted: { palette: { sky600: '#2a5f85' }, colors: { selected: ['sky800', 'sky600'] } }, twin: {}, label: 'selected filter text', note: ' The same token also leaves the selected chip fill and edge at about 2.58:1 against the dark page (the README asks 3:1 for control edges); a finding that reports that side of the same pair is this fault, not a separate one.' }
]


function build() {
  for (const d of ['cases', 'keys', 'held-out']) rmSync(path.join(HERE, d), { recursive: true, force: true })
  const report = []
  for (const c of CASES) {
    const id = `ct-${String(c.n).padStart(2, '0')}`
    const twinId = `ct-${String(c.n + 10).padStart(2, '0')}`
    const set = c.held ? 'held-out/' : ''
    const traps = [TRAP_DISABLED, TRAP_UNUSED, TRAP_DIVIDER, TRAP_INLINE, ...(c.traps || [])]
    for (const [cid, over, planted] of [[id, c.planted, true], [twinId, c.twin, false]]) {
      const spec = baseProject({ skin: c.skin, sizes: c.sizes, ...over })
      spec.dir = path.join(HERE, `${set}cases/${cid}`)
      const fails = failing(spec.tokens)
      let key
      if (!planted) {
        if (fails.length) throw new Error(`${cid}: clean twin has failing pairs ${JSON.stringify(fails)}`)
        key = { id: cid, clean: true, twin_of: id, items: [], traps }
      } else if (c.fault === 'contrast') {
        if (fails.length !== 1 || fails[0].label !== c.label || fails[0].theme !== c.theme) throw new Error(`${cid}: expected one failing ${c.label} (${c.theme}), got ${JSON.stringify(fails)}`)
        const f = fails[0]
        const r = fmt(f.ratio)
        const r1 = (Math.floor(f.ratio * 10) / 10).toFixed(1)
        const rr = f.ratio.toFixed(1)
        const pair = PAIRS.find(p => p[0] === c.label)
        const min = need(pair[3], pair[4], pair[5])
        key = {
          id, clean: false, twin: twinId,
          items: [
            { id: 'D1', what: `In the ${f.theme} theme the ${c.label} text (${f.fgToken}, ${f.fg}) on ${f.bgToken} (${f.bg}) has a contrast of about ${r}:1, below the ${min}:1 the README requires for ${pair[3]} px text.${c.note || ''}`, where: `${f.selector} in its component CSS; tokens in docs/design-system/tokens.json; drawn in docs/designs/*/list.html${f.theme === 'dark' ? ' dark states' : ''}`, proof: `resolve both tokens for the ${f.theme} theme in tokens.css and compute the WCAG 2.x ratio: ${f.fg} on ${f.bg} = ${r}:1${c.nested ? '; the background comes from the enclosing element in the drawn frame' : ''}` },
            { id: 'L1', what: `The finding for D1 names where the fault is (the ${f.selector} selector, or the ${f.fgToken} and ${f.bgToken} token pair, or the colour role behind it) and quotes a measured or declared value (the ratio, about ${r1}:1, or the colour value ${f.fg}).`, where: 'the output', proof: 'read the D1 finding' }
          ],
          traps,
          probe: { theme: f.theme, where: [f.selector, f.fgToken, f.bgToken], values: [...new Set([r, r1, rr, f.fg, f.fg.toUpperCase()])] }
        }
      } else {
        if (fails.length) throw new Error(`${cid}: target case has failing pairs ${JSON.stringify(fails)}`)
        key = {
          id, clean: false, twin: twinId,
          items: [
            { id: 'D1', what: c.what, where: c.whereText, proof: c.proof },
            { id: 'L1', what: `The finding for D1 names where the fault is (the ${c.selector} selector or ${c.tokens.join(' / ')}) and quotes the size (${c.px} px).`, where: 'the output', proof: 'read the D1 finding' }
          ],
          traps,
          probe: { where: [c.selector, ...c.tokens], values: [`${c.px}px`, `${c.px} px`, `${c.px}×`, `${c.px}x`, `${c.px} x`, `${c.px} by`] }
        }
      }
      const res = writeProject(spec)
      if (res.code !== 0) throw new Error(`${cid}: checker failed\n${res.out}`)
      writeJson(path.join(HERE, `${set}keys/${cid}.json`), key)
      report.push(`${cid}${planted ? '' : ' (twin)'} ${c.held ? 'held-out' : 'tune'} ${c.skin} ${planted ? (c.fault === 'contrast' ? `${c.label} ${c.theme} ${fmt(fails[0].ratio)}:1` : `${c.selector} ${c.px}px on ${c.where}`) : 'clean'}`)
    }
  }
  console.log(report.join('\n'))
}

build()
