import { readFileSync } from 'node:fs';

// Reads a file with a header line into objects. Every object also has the
// number of its line, for messages.
export function readCsv(file) {
  const [header, ...lines] = readFileSync(file, 'utf8').split(/\r?\n/);
  const columns = header.split(';');
  return lines.flatMap((line, i) => {
    if (line.trim() === '') return [];
    const fields = line.split(';');
    const record = { line: i + 2 };
    columns.forEach((column, c) => { record[column] = (fields[c] ?? '').trim(); });
    return [record];
  });
}

export function toCsv(columns, records) {
  const rows = records.map((record) => columns.map((column) => record[column] ?? '').join(';'));
  return `${[columns.join(';'), ...rows].join('\n')}\n`;
}
