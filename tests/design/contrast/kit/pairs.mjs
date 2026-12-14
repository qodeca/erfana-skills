// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// The colour pairs the base list screen draws, and a check that names every
// pair below its WCAG 2.2 AA minimum in each theme. Used by the case builders.

import { ratio } from './measure.mjs'
import { resolveToken } from './project.mjs'

// Every text or edge pair the list screen draws: [label, fg token, bg token, px, bold, kind]
// kind: text (4.5, or 3 when large), edge (3, non-text), exempt (disabled).
export const PAIRS = [
  ['app text', 'app.text', 'app.bg', 16, false, 'text', '.app'],
  ['top bar title', 'topbar.title-text', 'app.bg', 24, true, 'text', '.topbar__title'],
  ['icon button glyph', 'icon-button.text', 'icon-button.bg', 0, false, 'edge', '.icon-button'],
  ['icon button edge', 'icon-button.border', 'app.bg', 0, false, 'edge', '.icon-button'],
  ['notice text', 'notice.text', 'notice.bg', 16, false, 'text', '.notice'],
  ['notice link', 'notice.link', 'notice.bg', 16, false, 'text', '.notice__link'],
  ['filter text', 'filter.text', 'filter.bg', 14, false, 'text', '.filter'],
  ['filter edge', 'filter.border', 'app.bg', 0, false, 'edge', '.filter'],
  ['selected filter text', 'filter.selected-text', 'filter.selected-bg', 14, false, 'text', '.filter.is-selected'],
  ['row title', 'row.text', 'row.bg', 16, false, 'text', '.row'],
  ['row detail', 'row.meta-text', 'row.bg', 14, false, 'text', '.row__meta'],
  ['badge', 'badge.text', 'badge.bg', 14, false, 'text', '.badge'],
  ['button', 'button.text', 'button.bg', 16, false, 'text', '.button'],
  ['disabled button', 'button.disabled-text', 'button.disabled-bg', 16, false, 'exempt', '.button.is-disabled']
]
export const need = (px, bold, kind) => (kind === 'edge' ? 3 : px >= 24 || (bold && px >= 18.66) ? 3 : 4.5)

/** Every failing pair of a tokens doc: [{ label, theme, ratio, fg, bg, selector }] */
export function failing(doc, extra = []) {
  const out = []
  for (const theme of ['light', 'dark']) {
    for (const [label, fg, bg, px, bold, kind, selector] of [...PAIRS, ...extra]) {
      if (kind === 'exempt') continue
      const a = resolveToken(doc, `component.${fg}`, theme)
      const b = resolveToken(doc, `component.${bg}`, theme)
      const r = ratio(a, b)
      if (r < need(px, bold, kind)) out.push({ label, theme, ratio: r, fg: a, bg: b, selector, fgToken: `--${fg.replace('.', '-')}`, bgToken: `--${bg.replace('.', '-')}` })
    }
  }
  return out
}

