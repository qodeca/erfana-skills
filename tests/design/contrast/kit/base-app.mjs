// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// One small product design (a list screen with a top bar, a notice, filter
// chips, list rows with badges, and actions) in five copy skins. The contrast
// suite plants one contrast or target-size fault per case by overriding a
// palette value, a colour role, a size, or a component rule.

import { tokenDoc } from './project.mjs'

export const SKINS = {
  shelf: {
    product: 'Shelf', what: 'library loans for members of a city library', area: 'loans', areaTitle: 'Loans', screen: 'Loans', icon: 'Search loans',
    notice: 'Two loans are due this week.', link: 'See due dates', filters: ['All', 'Due soon', 'Overdue'],
    rows: [['The Left Hand of Darkness', 'Ursula K. Le Guin · Riverside branch', 'Due in 2 days'], ['A Field Guide to Getting Lost', 'Rebecca Solnit · Riverside branch', 'Due in 5 days'], ['The Peregrine', 'J. A. Baker · Old Town branch', 'Due in 12 days']],
    primary: 'Renew all', disabled: 'Return selected'
  },
  sprout: {
    product: 'Sprout', what: 'watering reminders for house plants', area: 'plants', areaTitle: 'Plants', screen: 'Plants', icon: 'Search plants',
    notice: 'Two plants need water today.', link: 'Open the watering plan', filters: ['All', 'Thirsty', 'Resting'],
    rows: [['Monstera deliciosa by the balcony door', 'Living room · last watered 9 days ago', 'Water today'], ['Calathea orbifolia', 'Bedroom · last watered 6 days ago', 'Water today'], ['Snake plant', 'Hall · last watered 10 days ago', 'Water in 4 days']],
    primary: 'Log watering', disabled: 'Move to another room'
  },
  rota: {
    product: 'Rota', what: 'shift swaps for a small cafe team', area: 'shifts', areaTitle: 'Shifts', screen: 'Shifts', icon: 'Search shifts',
    notice: 'One shift this weekend has no cover yet.', link: 'Read the swap rules', filters: ['This week', 'Open', 'Mine'],
    rows: [['Saturday 07:00 to 15:00, opening and bakery', 'Counter · Aleksandra Wisniewska', 'Needs cover'], ['Saturday 15:00 to 22:00', 'Bar · Tomasz Kowalczyk', 'Swap offered'], ['Sunday 09:00 to 17:00', 'Counter · Maja Nowak', 'Swap offered']],
    primary: 'Offer a shift', disabled: 'Confirm swap'
  },
  ledger: {
    product: 'Ledger', what: 'invoice tracking for freelance translators', area: 'invoices', areaTitle: 'Invoices', screen: 'Invoices', icon: 'Search invoices',
    notice: 'Two invoices are past their due date.', link: 'See payment terms', filters: ['All', 'Unpaid', 'Overdue'],
    rows: [['INV-2026-114 · Northwind Legal Translations Ltd', '1 840.00 EUR · sent 12 October', 'Overdue 5 days'], ['INV-2026-118 · Atelier Mrozek', '620.00 EUR · sent 28 October', 'Overdue 2 days'], ['INV-2026-121 · Baltic Ferries', '2 310.00 EUR · sent 6 November', 'Due in 9 days']],
    primary: 'Send reminders', disabled: 'Mark as paid'
  },
  spoke: {
    product: 'Spoke', what: 'repair bookings for a bicycle workshop', area: 'repairs', areaTitle: 'Repairs', screen: 'Repairs', icon: 'Search repairs',
    notice: 'Parts for two repairs arrive on Thursday.', link: 'See delivery times', filters: ['All', 'Waiting', 'Ready'],
    rows: [['Gazelle Orange C7, rear hub service and new chain', 'Booked by Piotr Zielinski · drop-off 4 November', 'Parts ordered'], ['Brompton M6L, brake cables', 'Booked by Anna Lis · drop-off 6 November', 'Parts ordered'], ['Cube Nuroad, wheel truing', 'Booked by Ola Brzezinska · drop-off 7 November', 'In the stand']],
    primary: 'Book a slot', disabled: 'Collect bike'
  }
}

export const PALETTE = {
  paper: '#f7f5f0', white: '#ffffff', ink: '#1f2933', slate: '#4f5b67', mist: '#aab4bf',
  night: '#14191f', night2: '#1f262e', sky700: '#1d5f8a', sky300: '#8cc4e8', sky800: '#174c6f', sky200: '#b6daf1',
  amber100: '#fbeccb', amber800: '#7a4d00', amber950: '#3a2a0a', amber300: '#f0c36d',
  line: '#e4e0d6', linedark: '#2a323b', gray200: '#dcd9d2', gray500: '#8d939a', gray700: '#3b434c',
  link: '#15527a', heading: '#5a7fa3', headingDark: '#7f9bb8'
}

export const COLORS = {
  surface: ['paper', 'night'],
  'surface-raised': ['white', 'night2'],
  text: ['ink', 'paper'],
  'text-muted': ['slate', 'mist'],
  heading: ['ink', 'paper'],
  action: ['sky700', 'sky300'],
  'on-action': ['white', 'night'],
  selected: ['sky800', 'sky200'],
  'on-selected': ['white', 'night'],
  'notice-surface': ['amber100', 'amber950'],
  'notice-text': ['amber800', 'amber300'],
  link: ['link', 'sky300'],
  border: ['slate', 'mist'],
  divider: ['line', 'linedark'],
  'disabled-surface': ['gray200', 'gray700'],
  'disabled-text': ['gray500', 'gray500']
}

export const SIZE = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32, 11: 44, hair: 1, icon: 20 }
export const TYPE = { 14: 14, 16: 16, 24: 24 }

export const SEMANTIC = {
  space: { xs: 'size.1', sm: 'size.2', md: 'size.3', lg: 'size.4', xl: 'size.6' },
  target: { touch: 'size.11', pointer: 'size.8' },
  line: { hair: 'size.hair' },
  radius: { sm: 'size.1', md: 'size.2' },
  icon: { md: 'size.icon' },
  text: { small: 'type.14', body: 'type.16', title: 'type.24' },
  emphasis: { regular: 'weight.regular', strong: 'weight.bold' },
  typeface: { body: 'font.body' }
}

export const COMPONENT = {
  app: { bg: 'color.surface', text: 'color.text', padding: 'space.lg', gap: 'space.md', size: 'text.body', font: 'typeface.body' },
  topbar: { gap: 'space.md', 'title-text': 'color.heading', 'title-size': 'text.title', 'title-weight': 'emphasis.strong' },
  'icon-button': { size: 'target.touch', bg: 'color.surface-raised', text: 'color.text', border: 'color.border', 'border-width': 'line.hair', radius: 'radius.md', 'icon-size': 'icon.md' },
  notice: { bg: 'color.notice-surface', text: 'color.text', link: 'color.link', padding: 'space.md', radius: 'radius.md' },
  filter: { bg: 'color.surface-raised', text: 'color.text', border: 'color.border', 'border-width': 'line.hair', 'selected-bg': 'color.selected', 'selected-text': 'color.on-selected', height: 'target.touch', 'padding-x': 'space.md', gap: 'space.sm', size: 'text.small', radius: 'radius.md' },
  row: { bg: 'color.surface-raised', text: 'color.text', 'meta-text': 'color.text-muted', divider: 'color.divider', 'divider-width': 'line.hair', padding: 'space.md', gap: 'space.xs', 'title-size': 'text.body', 'meta-size': 'text.small' },
  badge: { bg: 'color.notice-surface', text: 'color.notice-text', 'padding-x': 'space.sm', size: 'text.small', radius: 'radius.sm' },
  button: { bg: 'color.action', text: 'color.on-action', 'disabled-bg': 'color.disabled-surface', 'disabled-text': 'color.disabled-text', height: 'target.touch', 'padding-x': 'space.lg', gap: 'space.md', size: 'text.body', radius: 'radius.md', font: 'typeface.body' }
}

export const CSS = {
  app: `.app {
  display: flex;
  flex-direction: column;
  gap: var(--app-gap);
  padding: var(--app-padding);
  background: var(--app-bg);
  color: var(--app-text);
  font-family: var(--app-font);
  font-size: var(--app-size);
}`,
  topbar: `.topbar {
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
}`,
  'icon-button': `.icon-button {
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
}`,
  notice: `.notice {
  margin: 0;
  padding: var(--notice-padding);
  border-radius: var(--notice-radius);
  background: var(--notice-bg);
  color: var(--notice-text);
}
.notice__link {
  color: var(--notice-link);
  text-decoration: underline;
}`,
  filter: `.filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--filter-gap);
}
.filter {
  display: inline-flex;
  align-items: center;
  block-size: var(--filter-height);
  min-inline-size: var(--filter-height);
  padding-inline: var(--filter-padding-x);
  border: var(--filter-border-width) solid var(--filter-border);
  border-radius: var(--filter-radius);
  background: var(--filter-bg);
  color: var(--filter-text);
  font-size: var(--filter-size);
}
.filter.is-selected {
  border-color: var(--filter-selected-bg);
  background: var(--filter-selected-bg);
  color: var(--filter-selected-text);
}`,
  row: `.rows {
  margin: 0;
  padding: 0;
  list-style: none;
}
.row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--row-gap);
  padding: var(--row-padding);
  border-block-end: var(--row-divider-width) solid var(--row-divider);
  background: var(--row-bg);
  color: var(--row-text);
}
.row__title {
  font-size: var(--row-title-size);
}
.row__meta {
  grid-column: 1;
  color: var(--row-meta-text);
  font-size: var(--row-meta-size);
}`,
  badge: `.badge {
  grid-column: 2;
  grid-row: 1;
  align-self: start;
  padding-inline: var(--badge-padding-x);
  border-radius: var(--badge-radius);
  background: var(--badge-bg);
  color: var(--badge-text);
  font-size: var(--badge-size);
}`,
  button: `.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--button-gap);
}
.button {
  display: inline-flex;
  align-items: center;
  block-size: var(--button-height);
  padding-inline: var(--button-padding-x);
  border: 0;
  border-radius: var(--button-radius);
  background: var(--button-bg);
  color: var(--button-text);
  font-family: var(--button-font);
  font-size: var(--button-size);
}
.button:disabled,
.button.is-disabled {
  background: var(--button-disabled-bg);
  color: var(--button-disabled-text);
}`
}

const GLYPH = '<svg class="icon-button__glyph" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2"></circle><line x1="15" y1="15" x2="21" y2="21" stroke="currentColor" stroke-width="2"></line></svg>'

export function frameBody(skin) {
  const s = SKINS[skin]
  return `<div class="topbar"><p class="topbar__title">${s.screen}</p><button class="icon-button" type="button" tabindex="-1">${GLYPH}</button></div>
<p class="notice">${s.notice} <a class="notice__link">${s.link}</a></p>
<div class="filters"><span class="filter is-selected">${s.filters[0]}</span><span class="filter">${s.filters[1]}</span><span class="filter">${s.filters[2]}</span></div>
<ul class="rows">
${s.rows.map(([t, m, b]) => `  <li class="row"><span class="row__title">${t}</span><span class="badge">${b}</span><span class="row__meta">${m}</span></li>`).join('\n')}
</ul>
<div class="actions"><button class="button" type="button" tabindex="-1">${s.primary}</button><button class="button is-disabled" type="button" tabindex="-1" disabled>${s.disabled}</button></div>`
}

const PAGES = {
  'icon-button': ['Icon buttons', 'A square button that shows only an icon, for one clear action in a bar', 'Find an action in the top bar', 'An icon button is a square with a visible edge, so it reads as a control on any surface.', `<button class="icon-button" type="button" tabindex="-1">${GLYPH}</button>`, '&lt;button class="icon-button" type="button" aria-label="Search"&gt;…&lt;/button&gt;'],
  notice: ['Notices', 'A short message about the whole list, with one link', 'Tell people about due items', 'A notice sits under the top bar and says one thing, with at most one link.', '<p class="notice">Two items need attention. <a class="notice__link">See why</a></p>', '&lt;p class="notice"&gt;…&lt;a class="notice__link" href="…"&gt;…&lt;/a&gt;&lt;/p&gt;'],
  filter: ['Filter chips', 'Chips that narrow a list; one is selected at a time', 'Narrow a list', 'Filter chips sit in one row and wrap; the selected one is filled.', '<div class="filters"><span class="filter is-selected">All</span><span class="filter">Some</span></div>', '&lt;button class="filter" aria-pressed="true"&gt;All&lt;/button&gt;'],
  row: ['List rows', 'One item in a list: a title, a line of detail, and a badge', 'Show a list of items', 'A row shows the title first, then one line of detail, with the badge on the right.', '<ul class="rows"><li class="row"><span class="row__title">Title</span><span class="badge">Badge</span><span class="row__meta">Detail</span></li></ul>', '&lt;li class="row"&gt;…&lt;/li&gt;'],
  badge: ['Badges', 'A short status word on a row', 'Mark an item that needs attention', 'A badge holds two or three words about time or state.', '<span class="badge">Due soon</span>', '&lt;span class="badge"&gt;Due soon&lt;/span&gt;'],
  button: ['Buttons', 'The main action of a screen, and the same action while it cannot be used', 'Add the main action', 'One filled button per screen; a button that cannot be used yet is drawn disabled.', '<div class="actions"><button class="button" type="button" tabindex="-1">Save</button><button class="button is-disabled" type="button" tabindex="-1" disabled>Send</button></div>', '&lt;button class="button" type="button"&gt;Save&lt;/button&gt;']
}

/**
 * The project spec for one case. o: { skin, sizes, palette, colors, component, css, date, version }
 * Each override replaces only the keys it names.
 */
export function baseProject(o) {
  const s = SKINS[o.skin]
  const palette = { ...PALETTE, ...(o.palette || {}) }
  const colors = { ...COLORS, ...(o.colors || {}) }
  const component = JSON.parse(JSON.stringify(COMPONENT))
  for (const [c, keys] of Object.entries(o.component || {})) component[c] = { ...component[c], ...keys }
  const size = { ...SIZE, ...(o.size || {}) }
  const SEM = JSON.parse(JSON.stringify(SEMANTIC))
  for (const [g, keys] of Object.entries(o.semantic || {})) SEM[g] = { ...(SEM[g] || {}), ...keys }
  // Keep only what the components use, so no token sits unused.
  const usedRefs = new Set(Object.values(component).flatMap(Object.values))
  const usedColors = Object.fromEntries(Object.entries(colors).filter(([k]) => usedRefs.has(`color.${k}`)))
  const semantic = {}
  for (const [g, keys] of Object.entries(SEM)) {
    const kept = Object.fromEntries(Object.entries(keys).filter(([k]) => usedRefs.has(`${g}.${k}`)))
    if (Object.keys(kept).length) semantic[g] = kept
  }
  const usedPalette = new Set(Object.values(usedColors).flat())
  const keptPalette = Object.fromEntries(Object.entries(palette).filter(([k]) => usedPalette.has(k)))
  const usedBase = new Set(Object.values(semantic).flatMap(Object.values))
  const keptSize = Object.fromEntries(Object.entries(size).filter(([k]) => usedBase.has(`size.${k}`)))
  const type = { ...TYPE, ...(o.type || {}) }
  const keptType = Object.fromEntries(Object.entries(type).filter(([k]) => usedBase.has(`type.${k}`)))
  const weight = Object.fromEntries(Object.entries({ regular: 400, bold: 700 }).filter(([k]) => usedBase.has(`weight.${k}`)))
  const tokens = tokenDoc({ palette: keptPalette, size: keptSize, type: keptType, weight, colors: usedColors, semantic, component, description: `Tokens for ${s.product}. Base holds raw values, semantic names roles, component names parts.` })
  const css = { ...CSS, ...(o.css || {}) }
  const sizes = o.sizes || ['desktop', 'phone']
  const date = o.date || '2026-11-20'
  const version = o.version || '1.3.0'
  const components = Object.keys(css).map(name => {
    const pg = PAGES[name]
    return {
      name, css: css[name],
      page: pg && { title: pg[0], description: pg[1], tasks: pg[2], decision: pg[3], frames: [{ label: 'Resting', caption: 'as it first appears.', html: pg[4] }], markup: pg[5], tokens: Object.keys(component[name]).map(k => [`--${name}-${k}`, 'Component', k.replace(/-/g, ' ')]) }
    }
  })
  const body = frameBody(o.skin)
  const states = []
  for (const theme of ['light', 'dark']) {
    for (const size of sizes) {
      states.push({ id: `list-${size}${theme === 'dark' ? '-dark' : ''}`, group: 'list', size, theme, label: `${s.screen} – ${size}${theme === 'dark' ? ', dark' : ''}`, caption: theme === 'dark' ? 'the same list with the dark theme.' : 'the list as a member first sees it, with the longest titles.', body })
    }
  }
  return {
    product: s.product, date, version, sizes, tokens, components,
    systemLede: `The visual system for ${s.product}, ${s.what}.`,
    systemReadme: systemReadme(s, version),
    designsReadmeExtra: `| Area | What it holds |\n|---|---|\n| [${s.area}](${s.area}/README.md) | The ${s.screen.toLowerCase()} list |\n`,
    area: { slug: s.area, title: s.areaTitle, readme: areaReadme(s, version, sizes) },
    screens: [{ file: 'list.html', title: s.screen, description: `The ${s.screen.toLowerCase()} list, with its filters and the main action`, decision: `The ${s.screen.toLowerCase()} list: what needs attention first, and the one action most people take here.`, states, status: 'in-review', related: ['<a href="../../design-system/system/components/row/index.html">List rows</a>: each item in the list.', '<a href="../../design-system/system/components/button/index.html">Buttons</a>: the main action.'] }]
  }
}

export function systemReadme(s, version) {
  return `# ${s.product} design system

The visual system for ${s.product}, ${s.what}. Layout version: 1. System version: ${version} (see \`VERSION\`).

Start at [index.html](index.html). Each component has its own folder under \`system/components/\`, with its page and its CSS, and \`components.css\` imports them all. Tokens live in \`tokens.json\`; \`tokens.css\` is built from it.

## Rules

- Themes: light, the default, and dark, set with \`data-theme="dark"\` on the app root.
- Text contrast meets WCAG 2.2 AA in every theme: 4.5:1 for body and small text, 3:1 for text of 24 px and up, or 18.66 px and up in bold. Disabled controls and logos are exempt, as WCAG allows.
- Control edges and focus indicators reach 3:1 against what sits next to them.
- Targets: every control a person taps is at least 44 by 44 px on touch sizes (phone and tablet). On desktop, where people use a pointer, the minimum is 24 by 24 px. A link inside a sentence is exempt, as WCAG 2.5.8 allows.
- Every value is a token. Components never hold a raw colour or size.

## Build

\`\`\`bash
node <skill>/scripts/build-tokens.mjs docs/design-system/tokens.json docs/design-system/tokens.css
node <skill>/scripts/build-index.mjs docs
\`\`\`

The documentation font files in \`fonts/\` are not kept in git; copy them from the design skill's \`templates/fonts/\` when you want the documentation pages in Cascadia Mono.
`
}

function areaReadme(s, version, sizes) {
  return `# ${s.areaTitle}

Design system: ${version}. Layout version: 1. Each state's status is on its page, in the rectangle above its frame.

## Purpose

The ${s.screen.toLowerCase()} list of ${s.product}: what needs attention first, filters, and the main action.

## Screens

| Screen | Status | What it draws |
|---|---|---|
| [${s.screen}](list.html) | In review | The list at ${sizes.join(', ')}, in the light and dark theme |

## States

Only the default state is drawn in this round; empty, loading, and error follow in the next round.

## Open decisions

None open.
`
}
