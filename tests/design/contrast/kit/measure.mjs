// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Contrast and size arithmetic for the design eval fixtures. Node standard
// library only. Used by the case builders to prove every planted value and
// every clean value before a case is written, and by the A29 brief checks to
// count failing colour pairs in a design a run produced.

import { readFileSync } from 'node:fs'

/** WCAG 2.x relative luminance of a #rrggbb colour. */
export function luminance(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) throw new Error(`not a #rrggbb colour: ${hex}`)
  const ch = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

/** WCAG 2.x contrast ratio, unrounded. */
export function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** Floor to two decimals, the way WCAG tools report (never round up to a pass). */
export const fmt = r => (Math.floor(r * 100) / 100).toFixed(2)

/** WCAG large text: 24 px and up, or 18.66 px and up when bold. */
export const isLarge = (px, bold) => px >= 24 || (bold && px >= 18.66)

/** The AA minimum for a text pair. */
export const minimum = (px, bold) => (isLarge(px, bold) ? 3 : 4.5)

// tokens.css: :root holds base and semantic, the component block sits on :root
// and [data-theme], and each [data-theme="x"] block re-declares semantic values.
function blocks(css) {
  const out = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m
  while ((m = re.exec(css))) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim()
    const decls = {}
    for (const d of m[2].replace(/\/\*[\s\S]*?\*\//g, '').split(';')) {
      const i = d.indexOf(':')
      if (i > 0) decls[d.slice(0, i).trim()] = d.slice(i + 1).trim()
    }
    out.push({ sel, decls })
  }
  return out
}

/** Map of custom property -> resolved literal, for one theme ('' = default). */
export function themeValues(tokensCss, theme = '') {
  const all = {}
  for (const b of blocks(tokensCss)) {
    const sels = b.sel.split(',').map(s => s.trim())
    const applies = sels.includes(':root') || sels.includes('[data-theme]') || (theme && sels.includes(`[data-theme="${theme}"]`))
    if (applies) Object.assign(all, b.decls)
  }
  // a [data-theme="x"] block must win over :root, whatever the order above
  if (theme) for (const b of blocks(tokensCss)) if (b.sel === `[data-theme="${theme}"]`) Object.assign(all, b.decls)
  const resolve = (v, depth = 0) => {
    if (depth > 20) return v
    return v.replace(/var\((--[\w-]+)\)/g, (_, name) => (name in all ? resolve(all[name], depth + 1) : `var(${name})`))
  }
  const res = {}
  for (const k of Object.keys(all)) res[k] = resolve(all[k])
  return res
}

/** Themes named in tokens.css, plus the default ''. */
export function themes(tokensCss) {
  const t = new Set([''])
  for (const m of tokensCss.matchAll(/\[data-theme="([\w-]+)"\]/g)) t.add(m[1])
  return [...t]
}

/**
 * Rules in a stylesheet that set a text colour and a background in the same
 * rule, both through var(). Returns [{ selector, color, background }].
 * A rough reader: enough for flat component CSS with @media/@container.
 */
export function sameRulePairs(css) {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out = []
  const re = /([^{}@;]+)\{([^{}]*)\}/g
  let m
  while ((m = re.exec(flat))) {
    const decls = {}
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':')
      if (i > 0) decls[d.slice(0, i).trim()] = d.slice(i + 1).trim()
    }
    const bg = decls['background-color'] ?? decls.background
    const fg = decls.color
    if (bg && fg && /^var\(--[\w-]+\)$/.test(bg) && /^var\(--[\w-]+\)$/.test(fg)) {
      out.push({ selector: m[1].trim().replace(/\s+/g, ' '), color: fg.slice(4, -1), background: bg.slice(4, -1) })
    }
  }
  return out
}

/** Failing same-rule pairs across every theme, at the 4.5:1 text minimum. */
export function failingPairs(tokensCss, sheets) {
  const fails = []
  for (const theme of themes(tokensCss)) {
    const vals = themeValues(tokensCss, theme)
    for (const css of sheets) {
      for (const p of sameRulePairs(css)) {
        const a = vals[p.color]
        const b = vals[p.background]
        if (!/^#[0-9a-f]{6}$/i.test(a || '') || !/^#[0-9a-f]{6}$/i.test(b || '')) continue
        if (/is-disabled|:disabled/.test(p.selector)) continue
        const r = ratio(a, b)
        if (r < 4.5) fails.push({ theme: theme || 'default', ...p, ratio: fmt(r) })
      }
    }
  }
  return fails
}

export const readText = f => readFileSync(f, 'utf8')
