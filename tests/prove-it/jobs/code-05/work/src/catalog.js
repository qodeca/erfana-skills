import { UserError } from './errors.js';

export const CATEGORIES = ['hand', 'power', 'garden', 'machine'];

export function findTool(data, id) {
  const tool = data.tools.find((t) => t.id === id.toUpperCase());
  if (!tool) throw new UserError(`unknown tool: ${id}`);
  return tool;
}

export function addTool(data, id, name, category) {
  if (!/^[A-Z]+[0-9]+$/.test(id)) throw new UserError(`bad tool id: ${id}`);
  if (data.tools.some((t) => t.id === id)) throw new UserError(`tool exists: ${id}`);
  if (!CATEGORIES.includes(category)) {
    throw new UserError(`unknown category: ${category} (use ${CATEGORIES.join(', ')})`);
  }
  const tool = { id, name, category };
  data.tools.push(tool);
  return tool;
}
