// Text helpers for article URLs and previews.

const MAX_SLUG = 60
const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'of'])

// Lowercase ASCII words joined by hyphens, accents removed, stop words left
// out (unless the title has nothing else), cut at a word boundary so the slug
// is at most MAX_SLUG characters.
export function slugify(title, { keepStopWords = false } = {}) {
  const words = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(w => w.length > 0)
  const kept = keepStopWords ? words : words.filter(w => !STOP_WORDS.has(w))
  const chosen = kept.length > 0 ? kept : words
  let slug = ''
  for (const w of chosen) {
    const next = slug ? `${slug}-${w}` : w
    if (next.length > MAX_SLUG) break
    slug = next
  }
  return slug || chosen[0]?.slice(0, MAX_SLUG) || 'untitled'
}

export function uniqueSlug(slug, taken) {
  if (!taken.has(slug)) return slug
  let n = 2
  while (taken.has(`${slug}-${n}`)) n++
  return `${slug}-${n}`
}

// Shortens text to at most maxChars characters, ellipsis included, cutting
// at a space when there is one and dropping trailing punctuation.
export function truncateWords(text, maxChars, ellipsis = '...') {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (clean.length <= maxChars) return clean
  const room = maxChars - ellipsis.length
  if (room <= 0) return ellipsis.slice(0, maxChars)
  const cut = clean.slice(0, room + 1)
  const space = cut.lastIndexOf(' ')
  const body = space > 0 ? cut.slice(0, space) : clean.slice(0, room)
  return body.replace(/[\s,.;:]+$/, '') + ellipsis
}

export function stripTags(html) {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

export function readingMinutes(text, wordsPerMinute = 200) {
  const words = text.split(/\s+/).filter(Boolean).length
  if (words === 0) return 0
  return Math.max(1, Math.ceil(words / wordsPerMinute))
}

export function preview(html, maxChars = 160) {
  const text = stripTags(html)
  return { text: truncateWords(text, maxChars), minutes: readingMinutes(text) }
}
