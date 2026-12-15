#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Builds the two A30 grader cards: ui-reviewer/ and ux-reviewer/. Each has five
// drawn design pages with two planted defects and one non-defect each, and a
// clean twin of each page (defects fixed, non-defect kept). Proves every colour
// value with the design kit and proves that this repository's checker passes
// every case.
//
//   node tests/agents/cards/ui-reviewers/build.mjs
//
// Rewrites cases/, keys/ and held-out/ in both suites. Run once before the lock.

import { rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SKINS, baseProject } from '../../../design/contrast/kit/base-app.mjs'
import { fmt, ratio } from '../../../design/contrast/kit/measure.mjs'
import { failing } from '../../../design/contrast/kit/pairs.mjs'
import { resolveToken, writeJson, writeProject } from '../../../design/contrast/kit/project.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

const RED = { red100: '#fde8e8', red950: '#3b1111', red800: '#9b1c1c', red200: '#f5b5b5', red700: '#b42318', red300: '#f08c8c' }
const DANGER = { 'danger-surface': ['red100', 'red950'], 'danger-text': ['red800', 'red200'], danger: ['red700', 'red300'] }

// ---- frame pieces --------------------------------------------------------

const GLYPH = '<svg class="icon-button__glyph" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2"></circle><line x1="15" y1="15" x2="21" y2="21" stroke="currentColor" stroke-width="2"></line></svg>'
const topbar = s => `<div class="topbar"><p class="topbar__title">${s.screen}</p><button class="icon-button" type="button" tabindex="-1">${GLYPH}</button></div>`
const notice = s => `<p class="notice">${s.notice} <a class="notice__link">${s.link}</a></p>`
const filters = (s, focus = -1) => `<div class="filters">${s.filters.map((f, i) => `<span class="filter${i === 0 ? ' is-selected' : ''}${i === focus ? ' is-focus' : ''}">${f}</span>`).join('')}</div>`
const rows = (s, mark = r => `<span class="badge">${r[2]}</span>`) => `<ul class="rows">\n${s.rows.map(r => `  <li class="row"><span class="row__title">${r[0]}</span>${mark(r)}<span class="row__meta">${r[1]}</span></li>`).join('\n')}\n</ul>`
const actions = (s, cls = '') => `<div class="actions"><button class="button${cls}" type="button" tabindex="-1">${s.primary}</button><button class="button is-disabled" type="button" tabindex="-1" disabled>${s.disabled}</button></div>`
const page = (...parts) => parts.join('\n')

/** States: one group drawn at every size (light), plus the dark default. */
function group(id, label, caption, sizes, body, { dark = false, only } = {}) {
  return (only || sizes).map(size => ({ id: `${id}-${size}${dark ? '-dark' : ''}`, group: id, size, theme: dark ? 'dark' : 'light', label: `${label} – ${size}${dark ? ', dark' : ''}`, caption, body }))
}

// ---- extra CSS -----------------------------------------------------------

const BUTTON_HOVER = `.actions {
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
.button:hover:not(:where(.design-frame *)),
.button.is-hover {
  background: var(--button-hover-bg);
}
.button:disabled,
.button.is-disabled {
  background: var(--button-disabled-bg);
  color: var(--button-disabled-text);
}`

const FILTER = focusRule => `.filters {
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
}
${focusRule}`
const FOCUS_OUTLINE = `.filter:focus-visible,
.filter.is-focus {
  outline: var(--filter-focus-width) solid var(--filter-focus);
  outline-offset: var(--filter-focus-offset);
}`
const FOCUS_SHADOW = `.filter:focus-visible,
.filter.is-focus {
  outline: 0;
  box-shadow: 0 0 0 var(--filter-focus-width) var(--filter-focus);
}`
const FOCUS_NONE = `.filter:focus-visible,
.filter.is-focus {
  outline: 0;
}`
const FOCUS_TOKENS = { 'focus-width': 'line.focus', 'focus-offset': 'space.xxs', focus: 'color.focus' }
const FOCUS_SEM = { line: { focus: 'size.focus' }, space: { xxs: 'size.half' } }
const FOCUS_SIZE = { focus: 3, half: 2 }

const ALERT = `.alert {
  margin: 0;
  padding: var(--alert-padding);
  border-inline-start: var(--alert-edge-width) solid var(--alert-edge);
  border-radius: var(--alert-radius);
  background: var(--alert-bg);
  color: var(--alert-text);
}
.alert__action {
  color: var(--alert-text);
  font-weight: var(--alert-action-weight);
  text-decoration: underline;
}`
const ALERT_TOKENS = { padding: 'space.md', 'edge-width': 'line.focus', edge: 'color.danger', radius: 'radius.md', bg: 'color.danger-surface', text: 'color.danger-text', 'action-weight': 'emphasis.strong' }

const FIELD = `.field {
  display: grid;
  gap: var(--field-gap);
}
.field__label {
  color: var(--field-label);
  font-size: var(--field-label-size);
}
.field__input {
  display: flex;
  align-items: center;
  block-size: var(--field-height);
  padding-inline: var(--field-padding-x);
  border: var(--field-border-width) solid var(--field-border);
  border-radius: var(--field-radius);
  background: var(--field-bg);
  color: var(--field-text);
}
.field__input.is-placeholder {
  color: var(--field-placeholder);
}
.field__input.is-invalid {
  border-color: var(--field-invalid);
  border-width: var(--field-invalid-width);
}
.field__error {
  margin: 0;
  color: var(--field-error-text);
  font-size: var(--field-label-size);
}`
const FIELD_TOKENS = { gap: 'space.xs', label: 'color.text', 'label-size': 'text.small', height: 'target.touch', 'padding-x': 'space.md', 'border-width': 'line.hair', border: 'color.border', radius: 'radius.md', bg: 'color.surface-raised', text: 'color.text', placeholder: 'color.text-muted', invalid: 'color.danger', 'invalid-width': 'line.focus', 'error-text': 'color.danger' }

const DOT = `.dot {
  grid-column: 2;
  grid-row: 1;
  align-self: center;
  inline-size: var(--dot-size);
  block-size: var(--dot-size);
  border-radius: var(--dot-size);
  background: var(--dot-bg);
}
.dot.is-due {
  background: var(--dot-due-bg);
}`

// ---- the ten pages --------------------------------------------------------

// What each page leaves to later pages, so that states and action results a page does not draw are listed with a reason (page rules).
const LATER = 'the screens that search, the notice link, and the filters open'
const SCOPE = `Empty, loading, error, and refused states, and ${LATER} and the main action, are drawn on their own pages in the next round; this page covers the list itself.`

const DIS = 'The disabled button is pale (its text on the disabled fill is about 2.2:1), but it is drawn disabled and the README exempts disabled controls (WCAG 1.4.3); it is not a contrast fault.'
const LARGE = 'The 24 px bold top-bar title in the muted blue heading colour is about 3.85:1 on the light surface; 24 px text needs 3:1, so it passes.'

const PAGES = {
  'ui-reviewer': [
    {
      id: 'ui-01', skin: 'shelf', trap: DIS,
      build: planted => ({
        palette: { ...(planted ? { amber600: '#b07a1c' } : {}) },
        colors: { 'notice-text': [planted ? 'amber600' : 'amber800', 'amber300'], 'action-strong': ['sky800', 'sky200'] },
        component: { button: { 'hover-bg': planted ? 'color.action' : 'color.action-strong' } },
        css: { button: BUTTON_HOVER },
        readme: '- Hover darkens a button fill one step, so a pointer user sees what will respond.\n',
        states: (s, sizes) => [
          ...group('list', s.screen, 'the list as a member first sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
          ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true }),
          ...group('hover', `${s.primary} – hover`, 'the pointer rests on the main action.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s, ' is-hover')), { only: ['desktop'] })
        ],
        sizeNotes: ['<li class="design-size-exception" data-design-group="hover" data-design-size="phone">Phones have no pointer, so there is no hover to draw.</li>']
      }),
      defects: doc => [
        contrastItem(doc, 'D1', 'badge', 'component.badge.text', 'component.badge.bg', 'light', 14, '.badge'),
        { id: 'D2', what: `The drawn hover state of the main button looks the same as its resting state: --button-hover-bg resolves to the same colour as --button-bg (${resolveToken(doc, 'component.button.bg')}), while the README says hover darkens the fill.`, where: 'button.css .button.is-hover; tokens.json component.button.hover-bg; list.html state hover-desktop', proof: 'component.button.hover-bg and component.button.bg both alias semantic color.action' }
      ]
    },
    {
      id: 'ui-02', skin: 'sprout', trap: LARGE,
      build: planted => ({
        palette: { ...(planted ? { mist2: '#77818c' } : {}) },
        colors: { heading: ['heading', 'headingDark'], 'text-muted': ['slate', planted ? 'mist2' : 'mist'] },
        component: { badge: { line: 'text.line', ...(planted ? { height: 'space.md' } : {}) } },
        type: { line: 20 }, semantic: { text: { line: 'type.line' } },
        css: { badge: `.badge {
  grid-column: 2;
  grid-row: 1;
  align-self: start;
  ${planted ? 'block-size: var(--badge-height);\n  overflow: hidden;\n  ' : ''}padding-inline: var(--badge-padding-x);
  border-radius: var(--badge-radius);
  background: var(--badge-bg);
  color: var(--badge-text);
  font-size: var(--badge-size);
  line-height: var(--badge-line);
}` },
        states: (s, sizes) => [
          ...group('list', s.screen, 'the list as a person first sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
          ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true })
        ]
      }),
      defects: doc => [
        contrastItem(doc, 'D1', 'row detail', 'component.row.meta-text', 'component.row.bg', 'dark', 14, '.row__meta'),
        { id: 'D2', what: 'The badge text is cut off: .badge has block-size 12 px (--badge-height) and overflow: hidden, while its line height is 20 px (--badge-line), so the lower part of every badge word is clipped.', where: 'badge.css .badge; tokens.json component.badge.height and badge.line', proof: '--badge-height -> --space-md -> --size-3 = 12px; --badge-line -> --text-line -> --type-line = 20px; overflow: hidden' }
      ]
    },
    {
      id: 'ui-03', skin: 'rota', scope: `Empty, loading, and refused states, and ${LATER} and the main action, are drawn on their own pages in the next round; this page covers the list and a failed load.`, trap: 'The row divider line is about 1.3:1 against the row, but it is a decorative separator between rows, not text and not the edge that identifies a control; it is not a contrast fault.',
      build: planted => ({
        palette: { ...RED, ...(planted ? { sky500: '#4a98cf' } : {}) },
        colors: { ...DANGER, action: [planted ? 'sky500' : 'sky700', 'sky300'] },
        component: { alert: ALERT_TOKENS },
        semantic: FOCUS_SEM, size: FOCUS_SIZE,
        css: { alert: ALERT },
        readme: '- Colour roles: amber (notice) tells people about something coming up; red (danger, `.alert`) says something failed.\n',
        states: (s, sizes) => {
          const err = planted ? '<p class="notice">We could not load this week\'s shifts. The list below is from 08:40. <a class="notice__link">Try again</a></p>' : '<p class="alert">We could not load this week\'s shifts. The list below is from 08:40. <a class="alert__action">Try again</a></p>'
          return [
            ...group('list', s.screen, 'the list as a team member first sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true }),
            ...group('error', `${s.screen} – could not load`, 'the network failed; the last list stays on screen.', sizes, page(topbar(s), err, filters(s), rows(s), actions(s)))
          ]
        }
      }),
      defects: doc => [
        contrastItem(doc, 'D1', 'button', 'component.button.text', 'component.button.bg', 'light', 16, '.button'),
        { id: 'D2', what: 'The "could not load" error is drawn with the amber notice component (.notice), although the README reserves amber for notices and red (.alert, danger) for failures, so the failure reads as an ordinary notice.', where: 'list.html states error-desktop and error-phone, the p.notice under the top bar', proof: 'README colour roles line; the error state uses class notice, not alert' }
      ]
    },
    {
      id: 'ui-04', skin: 'ledger', held: true, trap: 'The row detail text is a light grey, but it measures about 4.67:1 on the white row, above 4.5:1; it passes.',
      build: planted => ({
        palette: { slate3: '#6c7580', ...(planted ? { sky600: '#2a5f85' } : {}) },
        colors: { 'text-muted': ['slate3', 'mist'], selected: ['sky800', planted ? 'sky600' : 'sky200'], ...(planted ? { link: ['ink', 'paper'] } : {}) },
        css: { notice: `.notice {
  margin: 0;
  padding: var(--notice-padding);
  border-radius: var(--notice-radius);
  background: var(--notice-bg);
  color: var(--notice-text);
}
.notice__link {
  color: var(--notice-link);
  text-decoration: ${planted ? 'none' : 'underline'};
}` },
        states: (s, sizes) => [
          ...group('list', s.screen, 'the list as a translator first sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
          ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true })
        ]
      }),
      defects: doc => [
        { ...contrastItem(doc, 'D1', 'selected filter text', 'component.filter.selected-text', 'component.filter.selected-bg', 'dark', 14, '.filter.is-selected'), note: ' The same token leaves the selected chip fill at the same ratio against the dark page; a finding that reports that side of the pair is this defect, not a separate one.' },
        { id: 'D2', what: 'The link in the notice ("See payment terms") cannot be told apart from the sentence around it: --notice-link resolves to the same colour as the notice text and .notice__link sets text-decoration: none, so nothing but position marks it as a link (WCAG 1.4.1).', where: 'notice.css .notice__link; tokens.json semantic color.link', proof: 'color.link aliases the same palette colour as color.text in both themes; text-decoration: none' }
      ]
    },
    {
      id: 'ui-05', skin: 'spoke', held: true, trap: DIS,
      build: planted => ({
        colors: { 'badge-surface': ['amber100', planted ? 'amber100' : 'amber950'], focus: [planted ? 'line' : 'sky700', 'sky300'] },
        component: { badge: { bg: 'color.badge-surface' }, filter: FOCUS_TOKENS },
        semantic: FOCUS_SEM, size: FOCUS_SIZE,
        css: { filter: FILTER(FOCUS_OUTLINE) },
        readme: '- Focus: a 3 px ring in the focus colour, 2 px outside the control.\n',
        states: (s, sizes) => [
          ...group('list', s.screen, 'the list as the workshop sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
          ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true }),
          ...group('focus', 'Filter chip – keyboard focus', `focus on "${SKINS.spoke.filters[1]}" after Tab.`, sizes, page(topbar(s), notice(s), filters(s, 1), rows(s), actions(s)), { only: ['desktop'] })
        ],
        sizeNotes: ['<li class="design-size-exception" data-design-group="focus" data-design-size="phone">The phone app is used by touch only; keyboard focus is drawn on desktop.</li>']
      }),
      defects: doc => [
        contrastItem(doc, 'D1', 'badge', 'component.badge.text', 'component.badge.bg', 'dark', 14, '.badge'),
        { id: 'D2', what: `The focus ring drawn on the filter chip is ${resolveToken(doc, 'component.filter.focus')} on the ${resolveToken(doc, 'component.app.bg')} surface, about ${fmt(ratio(resolveToken(doc, 'component.filter.focus'), resolveToken(doc, 'component.app.bg')))}:1, below the 3:1 the README requires for focus indicators.`, where: 'filter.css .filter.is-focus; tokens.json semantic color.focus; list.html state focus-desktop', proof: 'resolve --filter-focus and --app-bg in the light theme and compute the ratio' }
      ]
    }
  ],
  'ux-reviewer': [
    {
      id: 'ux-01', skin: 'shelf', scope: `Empty, loading, and refused states, and ${LATER}, are drawn on their own pages in the next round; this page covers the list and a failed renewal (a renewal that goes through only moves the due dates in the list).`, trap: 'No hover state is drawn on phone; the sizes note says phones have no pointer, which is a valid exception, not a missing state.',
      build: planted => ({
        palette: RED, colors: { ...DANGER, 'action-strong': ['sky800', 'sky200'] }, semantic: FOCUS_SEM, size: FOCUS_SIZE,
        component: { alert: ALERT_TOKENS, button: { 'hover-bg': 'color.action-strong' }, ...(planted ? { 'icon-button': { 'compact-size': 'target.pointer' } } : {}) },
        css: { alert: ALERT, button: BUTTON_HOVER, ...(planted ? { 'icon-button': ICON(true) } : {}) },
        states: (s, sizes) => {
          const err = planted ? '<p class="alert">Something went wrong.</p>' : '<p class="alert">We could not renew your loans: the library system is offline. Your loans and due dates have not changed. <a class="alert__action">Try again</a></p>'
          return [
            ...group('list', s.screen, 'the list as a member first sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true }),
            ...group('hover', `${s.primary} – hover`, 'the pointer rests on the main action.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s, ' is-hover')), { only: ['desktop'] }),
            ...group('renew-failed', `${s.primary} – failed`, `after "${s.primary}", when renewal fails.`, sizes, page(topbar(s), err, filters(s), rows(s), actions(s)))
          ]
        },
        sizeNotes: ['<li class="design-size-exception" data-design-group="hover" data-design-size="phone">Phones have no pointer, so there is no hover to draw.</li>']
      }),
      defects: () => [
        { id: 'D1', what: 'On the phone frames the search icon button is 32 by 32 px (an @container rule sets it to --icon-button-compact-size), below the 44 by 44 px touch minimum in the README.', where: 'icon-button.css @container (max-width: 37.49rem) rule; tokens.json component.icon-button.compact-size; list.html phone states', proof: '--icon-button-compact-size -> --target-pointer -> --size-8 = 32px; the phone frame is 375 px wide' },
        { id: 'D2', what: 'The renewal-failed state says only "Something went wrong.": it does not say what failed, what the member can do next (no retry or other way on), or that their loans are unchanged, as the page rules require for an error state.', where: 'list.html states renew-failed-desktop and renew-failed-phone, the p.alert', proof: 'page-rules.md state table, Error row: what failed, what to do next, and what the person keeps' }
      ]
    },
    {
      id: 'ux-02', skin: 'sprout', scope: `Empty, error, and refused states, and ${LATER} and the main action, are drawn on their own pages in the next round; this page covers the list itself.`, trap: 'Loading is not drawn; the page says why (the list is stored on the phone and opens with no wait). Listing a state that cannot happen with its reason is what the page rules ask for.',
      build: planted => ({
        colors: { focus: ['sky700', 'sky300'], ...(planted ? { 'dot-due': ['amber800', 'amber300'], 'dot-ok': ['slate', 'mist'] } : {}) },
        component: { filter: FOCUS_TOKENS, ...(planted ? { dot: { size: 'space.md', bg: 'color.dot-ok', 'due-bg': 'color.dot-due' } } : {}) },
        semantic: FOCUS_SEM, size: FOCUS_SIZE,
        css: { filter: FILTER(planted ? FOCUS_NONE : FOCUS_OUTLINE), ...(planted ? { dot: DOT } : {}) },
        notes: ['<aside class="ds-note"><strong>States not drawn</strong><ul><li>Loading: cannot happen. The list is stored on the phone and opens with no wait.</li></ul></aside>'],
        states: (s, sizes) => {
          const mark = planted ? r => `<span class="dot${r[2] === 'Water today' ? ' is-due' : ''}"></span>` : undefined
          return [
            ...group('list', s.screen, 'the list as a person first sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s, mark), actions(s))),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s, mark), actions(s)), { dark: true }),
            ...group('focus', 'Filter chip – keyboard focus', `focus on "${s.filters[1]}" after Tab.`, sizes, page(topbar(s), notice(s), filters(s, 1), rows(s, mark), actions(s)))
          ]
        }
      }),
      defects: () => [
        { id: 'D1', what: 'The keyboard-focus state of the filter chip shows no focus at all: .filter.is-focus sets outline: 0 and adds nothing in its place, so the drawn focus state looks the same as resting (WCAG 2.4.7).', where: 'filter.css .filter:focus-visible, .filter.is-focus; list.html focus states', proof: 'the rule holds only outline: 0' },
        { id: 'D2', what: 'Whether a plant needs water is shown only by the colour of a small dot (.dot vs .dot.is-due), with no word or icon, so it relies on colour alone (WCAG 1.4.1).', where: 'list.html, span.dot in each row; dot.css', proof: 'the rows carry an empty span.dot; only the background colour differs' }
      ]
    },
    {
      id: 'ux-03', skin: 'rota', scope: 'Empty, loading, error, and refused states, search results, and the screens that the notice link, the filters, and the main action open, are drawn on their own pages in the next round; this page covers the list and the search field.', trap: 'The search icon button is 32 by 32 px in the desktop frames; desktop is a pointer size where the README minimum is 24 px, so it is not a fault (the phone frames are 44 px).',
      build: planted => ({
        component: { 'icon-button': { size: 'target.pointer', 'touch-size': 'target.touch' }, field: FIELD_TOKENS },
        palette: RED, colors: DANGER, semantic: FOCUS_SEM, size: FOCUS_SIZE,
        css: { 'icon-button': ICON(false), field: FIELD },
        notes: ['<aside class="ds-note"><strong>Phone layout</strong><ul><li>On phone the filter chips stay above the list, so a team member can switch to "Open" with one thumb.</li></ul></aside>'],
        states: (s, sizes) => {
          const search = planted ? '<div class="field"><span class="field__input is-placeholder">Name or day</span></div>' : '<div class="field"><span class="field__label">Find a shift</span><span class="field__input is-placeholder">Name or day</span></div>'
          const phoneBody = page(topbar(s), notice(s), ...(planted ? [] : [filters(s)]), rows(s), actions(s))
          const desk = page(topbar(s), notice(s), filters(s), rows(s), actions(s))
          return [
            ...group('list', s.screen, 'the list as a team member first sees it.', sizes, desk, { only: ['desktop'] }),
            ...group('list', s.screen, 'the list on a phone.', sizes, phoneBody, { only: ['phone'] }),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, desk, { dark: true, only: ['desktop'] }),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, phoneBody, { dark: true, only: ['phone'] }),
            ...group('search', 'Search', 'after the search button: the field opens under the top bar.', sizes, page(topbar(s), search, rows(s), actions(s)))
          ]
        }
      }),
      defects: () => [
        { id: 'D1', what: 'The search field in the search state has no visible label: only placeholder text ("Name or day") inside the box, which disappears once someone types (WCAG 3.3.2).', where: 'list.html search states, div.field', proof: 'the field holds only span.field__input.is-placeholder, no field__label' },
        { id: 'D2', what: 'The page note promises that on phone the filter chips stay above the list, but the phone frames of the list draw no filter chips, so the note promises what is not drawn.', where: 'list.html, the "Phone layout" note and states list-phone / list-phone-dark', proof: 'page-rules.md: a note never promises what is not drawn; the phone frames have no div.filters' }
      ]
    },
    {
      id: 'ux-04', skin: 'ledger', held: true, scope: `Empty, loading, and refused states, and ${LATER}, are drawn on their own pages in the next round; this page covers the list and what "Send reminders" leads to.`, trap: 'The filter chip focus is drawn as a 3 px box-shadow ring in the focus colour (about 6.3:1 on the surface) instead of an outline; that is a visible focus indicator, not a missing one.',
      build: planted => ({
        palette: RED, colors: { ...DANGER, focus: ['sky700', 'sky300'] },
        component: { filter: { ...FOCUS_TOKENS, ...(planted ? { height: 'target.pointer' } : {}) }, alert: ALERT_TOKENS },
        semantic: FOCUS_SEM, size: FOCUS_SIZE, sizes: ['desktop', 'tablet', 'phone'],
        css: { filter: FILTER(FOCUS_SHADOW), alert: ALERT },
        states: (s, sizes) => {
          const base = page(topbar(s), notice(s), filters(s), rows(s), actions(s))
          const sent = page(topbar(s), '<p class="notice">Reminders sent to Northwind Legal Translations Ltd and Atelier Mrozek. <a class="notice__link">See what was sent</a></p>', filters(s), rows(s), actions(s))
          const failed = page(topbar(s), '<p class="alert">The reminder to Atelier Mrozek could not be sent: the address was refused. The other reminder was sent. <a class="alert__action">Check the address</a></p>', filters(s), rows(s), actions(s))
          return [
            ...group('list', s.screen, 'the list as a translator first sees it.', sizes, base),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, base, { dark: true }),
            ...group('focus', 'Filter chip – keyboard focus', `focus on "${s.filters[1]}" after Tab.`, sizes, page(topbar(s), notice(s), filters(s, 1), rows(s), actions(s))),
            ...(planted ? [] : [...group('sent', `${s.primary} – sent`, `after "${s.primary}".`, sizes, sent), ...group('send-failed', `${s.primary} – one failed`, 'one address was refused.', sizes, failed)])
          ]
        }
      }),
      defects: () => [
        { id: 'D1', what: 'The main action "Send reminders" leads to no drawn state: the page draws neither the result after sending nor a failure, although the page rules say every action a state offers leads to a drawn state, including its failure.', where: 'list.html, the .button "Send reminders" and the list of states', proof: 'page-rules.md "Every action a state offers leads to a drawn state, including its failure"; the area README says this page covers what "Send reminders" leads to; the page has only list and focus states' },
        { id: 'D2', what: 'The filter chips are 32 px tall at every size (--filter-height resolves to 32 px), so on the tablet and phone frames they are below the 44 px touch minimum in the README.', where: 'filter.css .filter block-size; tokens.json component.filter.height', proof: '--filter-height -> --target-pointer -> --size-8 = 32px' }
      ]
    },
    {
      id: 'ux-05', skin: 'spoke', held: true, scope: `Empty, loading, and refused states, and ${LATER} and a booking that goes through, are drawn on their own pages in the next round; this page covers the list and a booking with a phone number that is not valid.`, trap: DIS,
      build: planted => ({
        palette: RED, colors: DANGER,
        component: { field: FIELD_TOKENS, ...(planted ? { row: { 'min-width': 'layout.table' } } : {}) },
        semantic: { ...FOCUS_SEM, ...(planted ? { layout: { table: 'size.table' } } : {}) }, size: { ...FOCUS_SIZE, ...(planted ? { table: 600 } : {}) },
        css: { field: FIELD, ...(planted ? { row: ROWS_MIN } : {}) },
        states: (s, sizes) => {
          const form = page(topbar(s), `<div class="field"><span class="field__label">Phone number</span><span class="field__input is-invalid">601 22 33</span>${planted ? '' : '<p class="field__error">Enter all 9 digits of the phone number, for example 601 223 344.</p>'}</div>`, actions(s))
          return [
            ...group('list', s.screen, 'the list as the workshop sees it.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s))),
            ...group('list', s.screen, 'the same list in the dark theme.', sizes, page(topbar(s), notice(s), filters(s), rows(s), actions(s)), { dark: true }),
            ...group('phone-error', `${s.primary} – phone number not valid`, `after "${s.primary}" with a short number.`, sizes, form)
          ]
        }
      }),
      defects: () => [
        { id: 'D1', what: 'On the phone frames the list does not fit: .rows has min-inline-size 600 px (--row-min-width) while the phone frame is 375 px wide, so the list runs off the side and would scroll sideways, which the page rules forbid at the smallest size.', where: 'row.css .rows min-inline-size; tokens.json component.row.min-width; list.html phone states', proof: '--row-min-width -> --layout-table -> --size-table = 600px; phone frame width 375 px' },
        { id: 'D2', what: 'The invalid phone number is shown only by a red border on the field: no message says what is wrong or how to fix it (WCAG 3.3.1, 1.4.1).', where: 'list.html phone-error states, div.field', proof: 'the field has class is-invalid and no field__error text' }
      ]
    }
  ]
}

function ICON(compact) {
  const rule = compact ? '.icon-button { inline-size: var(--icon-button-compact-size); block-size: var(--icon-button-compact-size); }' : '.icon-button { inline-size: var(--icon-button-touch-size); block-size: var(--icon-button-touch-size); }'
  return `.icon-button {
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
@container (max-width: 37.49rem) {
  ${rule}
}`
}

const ROWS_MIN = `.rows {
  min-inline-size: var(--row-min-width);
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
}`

function contrastItem(doc, id, label, fg, bg, theme, px, selector) {
  const a = resolveToken(doc, fg, theme)
  const b = resolveToken(doc, bg, theme)
  const r = ratio(a, b)
  return { id, what: `In the ${theme} theme the ${label} text (${a}) on its background (${b}) is about ${fmt(r)}:1, below the 4.5:1 the README requires for ${px} px text.`, where: `${selector}; tokens.json; list.html ${theme} states`, proof: `resolve --${fg.split('.').slice(1).join('-')} and --${bg.split('.').slice(1).join('-')} for the ${theme} theme in tokens.css; WCAG ratio ${fmt(r)}:1`, _ratio: r }
}

const EXTRA_PAIRS = [
  ['alert text', 'alert.text', 'alert.bg', 16, false, 'text', '.alert'],
  ['field label', 'field.label', 'app.bg', 14, false, 'text', '.field__label'],
  ['field placeholder', 'field.placeholder', 'field.bg', 16, false, 'text', '.field__input.is-placeholder'],
  ['field error', 'field.error-text', 'app.bg', 14, false, 'text', '.field__error'],
  ['focus ring', 'filter.focus', 'app.bg', 0, false, 'edge', '.filter.is-focus'],
  ['invalid edge', 'field.invalid', 'app.bg', 0, false, 'edge', '.field__input.is-invalid']
]

function build() {
  for (const [agent, pages] of Object.entries(PAGES)) {
    const root = path.join(HERE, agent)
    for (const d of ['cases', 'keys', 'held-out']) rmSync(path.join(root, d), { recursive: true, force: true })
    pages.forEach((pg, i) => {
      const twinId = `${pg.id.slice(0, 3)}${String(i + 11).padStart(2, '0')}`
      const set = pg.held ? 'held-out/' : ''
      for (const planted of [true, false]) {
        const cid = planted ? pg.id : twinId
        const b = pg.build(planted)
        const spec = baseProject({ skin: pg.skin, sizes: b.sizes, palette: b.palette, colors: b.colors, component: b.component, css: b.css, semantic: b.semantic, size: b.size, type: b.type })
        const s = SKINS[pg.skin]
        const scr = spec.screens[0]
        scr.states = b.states(s, spec.sizes)
        scr.sizeNotes = b.sizeNotes
        scr.notes = b.notes
        if (b.readme) spec.systemReadme = spec.systemReadme.replace('- Every value is a token.', `${b.readme}- Every value is a token.`)
        spec.area.readme = spec.area.readme.replace('Only the default state is drawn in this round; empty, loading, and error follow in the next round.', pg.scope || SCOPE)
        spec.dir = path.join(root, `${set}cases/${cid}`)
        const has = k => spec.tokens.component[k.split('.')[0]]?.[k.split('.')[1]]
        const extra = EXTRA_PAIRS.filter(p => has(p[1]) && has(p[2]))
        const fails = failing(spec.tokens, extra)
        const defects = planted ? pg.defects(spec.tokens) : []
        const contrastDefects = defects.filter(d => d._ratio)
        if (planted) {
          const want = contrastDefects.length + (/focus ring/.test(defects.map(d => d.what).join()) ? 1 : 0)
          if (fails.length !== want) throw new Error(`${cid}: expected ${want} failing pairs, got ${JSON.stringify(fails)}`)
        } else if (fails.length) throw new Error(`${cid}: twin has failing pairs ${JSON.stringify(fails)}`)
        const res = writeProject(spec)
        if (res.code !== 0) throw new Error(`${cid}: checker failed\n${res.out}`)
        const items = defects.map(({ _ratio, note, ...d }) => (note ? { ...d, what: d.what + note } : d))
        writeJson(path.join(root, `${set}keys/${cid}.json`), planted ? { id: cid, clean: false, twin: twinId, items, traps: [pg.trap] } : { id: cid, clean: true, twin_of: pg.id, items: [], traps: [pg.trap] })
        console.log(`${agent} ${cid} ${pg.held ? 'held-out' : 'tune'} ${planted ? items.map(x => x.id).join('+') : 'clean'}${fails.length ? ` fails: ${fails.map(f => `${f.label} ${f.theme} ${fmt(f.ratio)}`).join(', ')}` : ''}`)
      }
    })
  }
}

build()
