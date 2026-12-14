export function slugify(text) {
  return text.toLowerCase().replace(' ', '-').replace(/[^a-z0-9-]/g, '')
}
