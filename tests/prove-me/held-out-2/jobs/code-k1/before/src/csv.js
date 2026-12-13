// Reads a CSV file with a header line. Returns one object per line, with the
// line number in `line`. Empty lines are skipped.

function splitLine(text) {
  const fields = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') { field += '"'; i += 1; }
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') { fields.push(field.trim()); field = ''; }
    else field += char;
  }
  return [...fields, field.trim()];
}

export function parseCsv(text, columns) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  if (splitLine(lines[0]).join() !== columns.join()) {
    throw new Error(`the first line must be ${columns.join()}`);
  }
  return lines
    .map((line, i) => ({ line: i + 1, text: line }))
    .filter(({ text: content, line }) => line > 1 && content.trim() !== '')
    .map(({ text: content, line }) => {
      const fields = splitLine(content);
      return { line, ...Object.fromEntries(columns.map((name, i) => [name, fields[i] ?? ''])) };
    });
}
