'use strict'

function pick(html, re) {
  const m = re.exec(html)
  return m ? m[1].trim().slice(0, 300) : null
}

function extractMeta(html) {
  return {
    title: pick(html, /<title[^>]*>([^<]*)<\/title>/i),
    description: pick(html, /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i),
    image: pick(html, /<meta\s+property=["']og:image["']\s+content=["']([^"']*)["']/i),
  }
}

module.exports = { extractMeta }
