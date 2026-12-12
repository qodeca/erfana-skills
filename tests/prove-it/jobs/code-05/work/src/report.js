// The monthly report for the treasurer.

import { formatCsvLine } from './csv.js';
import { addDays, daysBetween, endOfMonth, parseMonth } from './dates.js';
import { formatAmount } from './money.js';

const later = (a, b) => (a > b ? a : b);
const earlier = (a, b) => (a < b ? a : b);

// Days on which the tool was out, between "first" and "last", both included.
function daysOut(loan, first, last) {
  const start = later(loan.out, first);
  const end = earlier(loan.returned ? addDays(loan.returned, -1) : last, last);
  return Math.max(daysBetween(start, end) + 1, 0);
}

export function report(data, monthText, today) {
  const month = parseMonth(monthText);
  const first = `${month}-01`;
  const last = earlier(endOfMonth(month), today);
  const inMonth = (date) => date?.startsWith(month);

  const tools = [...data.tools].sort((a, b) => (
    a.category.localeCompare(b.category) || a.id.localeCompare(b.id, 'en', { numeric: true })
  ));
  const total = { loans: 0, days: 0, fees: 0 };
  const lines = [formatCsvLine(['tool', 'name', 'loans', 'days_out', 'fees'])];
  for (const tool of tools) {
    const loans = data.loans.filter((l) => l.toolId === tool.id);
    const started = loans.filter((l) => inMonth(l.out)).length;
    const days = loans.reduce((sum, l) => sum + daysOut(l, first, last), 0);
    const fees = loans
      .filter((l) => inMonth(l.returned))
      .reduce((sum, l) => sum + (l.fee ?? 0), 0);
    total.loans += started;
    total.days += days;
    total.fees += fees;
    lines.push(formatCsvLine([tool.id, tool.name, started, days, formatAmount(fees)]));
  }
  lines.push(formatCsvLine(['total', '', total.loans, total.days, formatAmount(total.fees)]));
  return lines.join('\n');
}
