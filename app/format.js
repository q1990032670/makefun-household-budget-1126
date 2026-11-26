// Ledger Lane — formatting and budget math. One job: turn raw numbers into
// the figures the pages show, and compute each month's actuals from its
// transactions so every view agrees.
import { CATEGORIES, HOUSEHOLD, MONTHS } from './data.js';

export function money(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

export function moneySigned(n) {
  return (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
}

export function pct(n) {
  return Math.round(n * 100) + '%';
}

// Sum one category's transactions for a month (transactions are [date, label,
// category, amount] tuples).
export function categoryActual(month, categoryId) {
  let total = 0;
  for (const tx of month.tx) if (tx[2] === categoryId) total += tx[3];
  return total;
}

// Everything the summary cards need for one month.
export function monthSummary(month) {
  const income = HOUSEHOLD.income;
  let spent = 0;
  let saved = 0;
  const byCategory = {};
  for (const cat of CATEGORIES) {
    const actual = categoryActual(month, cat.id);
    byCategory[cat.id] = actual;
    if (cat.id === 'savings') saved += actual;
    else spent += actual;
  }
  const remaining = income - spent - saved;
  return { income, spent, saved, remaining, byCategory, savingsRate: saved / income };
}

export function monthById(id) {
  return MONTHS.find((m) => m.id === id) ?? MONTHS[MONTHS.length - 1];
}

// Short label for a transaction date, e.g. "Nov 16".
export function shortDate(iso) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parts = iso.split('-');
  return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
}

// Over/under text for a category row.
export function budgetNote(actual, budget) {
  const diff = budget - actual;
  if (diff === 0) return 'Right on budget';
  if (diff > 0) return money(diff) + ' under budget';
  return money(-diff) + ' over budget';
}
