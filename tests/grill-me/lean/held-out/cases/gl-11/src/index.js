import { slugify, formatCents } from './utils.js'
export const label = (name, cents) => `${slugify(name)}: ${formatCents(cents)}`
