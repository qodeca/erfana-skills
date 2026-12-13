// Just enough CSV: commas, double quotes, and "" for a quote in a field.

// Returns [{ line, fields }] for all lines that are not empty. Fields are
// null when the quotes do not match.
export function parseCsv(text) {
  return text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((content, index) => ({ line: index + 1, content }))
    .filter(({ content }) => content.trim() !== '')
    .map(({ line, content }) => ({ line, fields: parseLine(content) }));
}

function parseLine(content) {
  const fields = [];
  let rest = content;
  for (;;) {
    const match = /^(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/.exec(rest);
    if (!match) return null;
    fields.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim());
    if (match[3] === '') return fields;
    rest = rest.slice(match[0].length);
  }
}

export function formatCsvLine(values) {
  return values
    .map((value) => {
      const text = String(value);
      return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    })
    .join(',');
}
