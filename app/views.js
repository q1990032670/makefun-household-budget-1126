// Ledger Lane — page views, part 1: Overview and Categories. Each view is a
// function of the current state that returns an HTML string for #view.
import { CATEGORIES, GOALS, HOUSEHOLD, MONTHS } from './data.js';
import { budgetBar, donutChart, groupedBars } from './charts.js';
import { budgetNote, money, moneySigned, monthSummary, pct, shortDate } from './format.js';

function statCard(label, value, sub, tone) {
  return '<div class="stat ' + (tone || '') + '"><div class="stat-label">' + label + '</div>' +
    '<div class="stat-value">' + value + '</div><div class="stat-sub">' + sub + '</div></div>';
}

export function txRow(tx) {
  const cat = CATEGORIES.find((c) => c.id === tx[2]);
  return '<li class="tx-row"><span class="tx-dot" style="background:' + cat.color + '"></span>' +
    '<span class="tx-main"><span class="tx-name">' + tx[1] + '</span>' +
    '<span class="tx-meta">' + shortDate(tx[0]) + ' · ' + cat.label + '</span></span>' +
    '<span class="tx-amount">' + money(tx[3]) + '</span></li>';
}

export function renderOverview(state) {
  const s = state.summary;
  const spendCats = CATEGORIES.filter((c) => c.id !== 'savings')
    .map((c) => ({ label: c.label, value: s.byCategory[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  const topSpend = spendCats.slice(0, 5);
  const recent = [...state.month.tx].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 6);
  const legend = spendCats.map((c) =>
    '<li><span class="dot" style="background:' + c.color + '"></span>' + c.label +
    '<span class="legend-amt">' + money(c.value) + '</span></li>').join('');
  const bars = topSpend.map((c) => {
    const cat = CATEGORIES.find((x) => x.label === c.label);
    return '<div class="cat-line"><div class="cat-line-head"><span>' + c.label + '</span>' +
      '<span>' + money(c.value) + ' of ' + money(cat.budget) + '</span></div>' +
      budgetBar(c.value, cat.budget, cat.color) +
      '<div class="cat-line-note">' + budgetNote(c.value, cat.budget) + '</div></div>';
  }).join('');
  const goalStrip = GOALS.map((g) => {
    const saved = state.goals[g.id] ?? g.saved;
    const done = Math.round((saved / g.target) * 100);
    return '<a class="goal-mini" href="#/goals"><span class="goal-mini-title">' + g.title + '</span>' +
      '<span class="goal-mini-bar"><span style="width:' + done + '%"></span></span>' +
      '<span class="goal-mini-amt">' + money(saved) + ' of ' + money(g.target) + ' · ' + done + '%</span></a>';
  }).join('');
  const groceries = CATEGORIES.find((c) => c.id === 'groceries');
  const grocNote = budgetNote(s.byCategory.groceries, groceries.budget);
  return '<section class="page-head"><h1>' + state.month.label + ' at a glance</h1>' +
    '<p class="lede">Income, spending and savings for the Rivera household — ' + HOUSEHOLD.members + '.</p></section>' +
    '<section class="stats">' +
    statCard('Take-home pay', money(s.income), 'Maya $3,900 · Daniel $2,900') +
    statCard('Spent', money(s.spent), 'Across 10 spending categories', 'spent') +
    statCard('Saved', money(s.saved), 'Savings rate ' + pct(s.savingsRate) + ' of income', 'saved') +
    statCard('Left over', money(s.remaining), s.remaining >= 0 ? 'Unallocated — rolls into savings' : 'Over budget this month', s.remaining >= 0 ? 'left' : 'over') +
    '</section>' +
    '<section class="grid-2"><div class="card"><h2>Where the money went</h2>' +
    '<div class="donut-wrap">' + donutChart(spendCats, 196) +
    '<ul class="legend">' + legend + '</ul></div></div>' +
    '<div class="card"><h2>Budget vs. actual</h2><p class="card-sub">The five biggest categories this month.</p>' + bars +
    '<p class="card-link"><a href="#/categories">See all categories →</a></p></div></section>' +
    '<section class="grid-2"><div class="card"><h2>Recent spending</h2><ul class="tx-list">' +
    recent.map(txRow).join('') + '</ul>' +
    '<p class="card-link"><a href="#/transactions">All transactions →</a></p></div>' +
    '<div class="card"><h2>Savings goals</h2><div class="goal-minis">' + goalStrip + '</div>' +
    '<p class="callout">Groceries came in ' + grocNote.toLowerCase() + ' this month. ' +
    'Dining out is the category to watch — it ran over budget in September.</p>' +
    '<p class="card-link"><a href="#/goals">Manage goals →</a></p></div></section>';
}

export function renderCategories(state) {
  const s = state.summary;
  const rows = CATEGORIES.map((cat) => {
    const actual = s.byCategory[cat.id];
    const over = actual > cat.budget;
    return '<a class="cat-card" href="#/categories/' + cat.id + '">' +
      '<span class="cat-dot" style="background:' + cat.color + '"></span>' +
      '<span class="cat-name">' + cat.label + '</span>' +
      '<span class="cat-nums"><strong>' + money(actual) + '</strong> / ' + money(cat.budget) + '</span>' +
      budgetBar(actual, cat.budget, cat.color) +
      '<span class="cat-note ' + (over ? 'over' : '') + '">' + budgetNote(actual, cat.budget) + '</span></a>';
  }).join('');
  let detail = '';
  if (state.detailCat) {
    const cat = CATEGORIES.find((c) => c.id === state.detailCat);
    if (cat) {
      const list = state.month.tx.filter((t) => t[2] === cat.id)
        .sort((a, b) => (a[0] < b[0] ? 1 : -1));
      detail = '<section class="card detail"><h2>' + cat.label + ' — ' + state.month.label + '</h2>' +
        '<p class="card-sub">Budget ' + money(cat.budget) + ' · spent ' + money(s.byCategory[cat.id]) + ' · ' +
        budgetNote(s.byCategory[cat.id], cat.budget) + '.</p>' +
        (list.length ? '<ul class="tx-list">' + list.map(txRow).join('') + '</ul>'
          : '<p class="empty">No spending in this category this month.</p>') + '</section>';
    }
  }
  const totalBudget = CATEGORIES.reduce((sum, c) => sum + c.budget, 0);
  return '<section class="page-head"><h1>Categories</h1>' +
    '<p class="lede">Every dollar has a job. Budgets total ' + money(totalBudget) + ' against ' +
    money(HOUSEHOLD.income) + ' of take-home pay — tap a category to see its transactions.</p></section>' +
    '<section class="cat-grid">' + rows + '</section>' + detail;
}

export function renderTransactions(state) {
  const chips = [{ id: 'all', label: 'All' }, ...CATEGORIES].map((c) =>
    '<button class="chip' + (state.filter === c.id ? ' active' : '') + '" data-filter="' + c.id + '">' + c.label + '</button>').join('');
  const all = [...state.month.tx].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const shown = state.filter === 'all' ? all : all.filter((t) => t[2] === state.filter);
  const total = shown.reduce((sum, t) => sum + t[3], 0);
  const options = CATEGORIES.filter((c) => c.id !== 'savings').map((c) =>
    '<option value="' + c.id + '">' + c.label + '</option>').join('');
  return '<section class="page-head"><h1>Transactions</h1>' +
    '<p class="lede">' + state.month.label + ' — ' + shown.length + ' transactions, ' + money(total) +
    ' in total. Add an expense and the totals update right away.</p></section>' +
    '<section class="card add-expense"><h2>Add an expense</h2>' +
    '<form id="add-form"><label>Date <input type="date" id="f-date" required></label>' +
    '<label>What was it? <input type="text" id="f-name" placeholder="e.g. GreenMart weekly shop" required maxlength="80"></label>' +
    '<label>Category <select id="f-cat">' + options + '</select></label>' +
    '<label>Amount ($) <input type="number" id="f-amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<button type="submit" class="btn">Add expense</button></form>' +
    '<p class="form-note">Saved on this device only — the sample data resets when you clear site data.</p></section>' +
    '<section class="card"><div class="chips">' + chips + '</div>' +
    '<ul class="tx-list">' + (shown.length ? shown.map(txRow).join('') : '<li class="empty">Nothing in this category yet.</li>') + '</ul></section>';
}

export function renderGoals(state) {
  const cards = GOALS.map((g) => {
    const saved = state.goals[g.id] ?? g.saved;
    const done = Math.min(Math.round((saved / g.target) * 100), 100);
    const left = Math.max(g.target - saved, 0);
    return '<article class="card goal-card"><h2>' + g.title + '</h2>' +
      '<p class="goal-amount"><strong>' + money(saved) + '</strong> of ' + money(g.target) + '</p>' +
      '<div class="goal-bar"><span style="width:' + done + '%"></span></div>' +
      '<p class="goal-meta">' + done + '% funded · ' + money(left) + ' to go</p>' +
      '<p class="card-sub">' + g.note + '</p>' +
      '<div class="goal-add"><button class="btn small" data-goal="' + g.id + '" data-amount="25">+ $25</button>' +
      '<button class="btn small" data-goal="' + g.id + '" data-amount="50">+ $50</button>' +
      '<button class="btn small" data-goal="' + g.id + '" data-amount="100">+ $100</button></div></article>';
  }).join('');
  const totalSaved = GOALS.reduce((sum, g) => sum + (state.goals[g.id] ?? g.saved), 0);
  const totalTarget = GOALS.reduce((sum, g) => sum + g.target, 0);
  return '<section class="page-head"><h1>Savings goals</h1>' +
    '<p class="lede">' + money(totalSaved) + ' saved toward ' + money(totalTarget) +
    ' of goals. The household moves $1,250 into savings on the 1st of every month, then tops up goals by hand.</p></section>' +
    '<section class="goal-grid">' + cards + '</section>' +
    '<section class="card"><h2>How the goals are funded</h2>' +
    '<p>Each month $1,250 leaves the checking account automatically: $700 to the emergency fund, ' +
    '$300 to the Japan trip and $250 to the car fund. At the current pace the emergency fund is fully ' +
    'funded in about five months, the Japan trip in nine, and the car fund in about nineteen.</p></section>';
}

export function renderInsights(state) {
  const groups = MONTHS.map((m) => {
    const s = monthSummary(m);
    return { label: m.label.split(' ')[0], series: [
      { label: 'Spent', value: s.spent, color: '#33684f' },
      { label: 'Saved', value: s.saved, color: '#d9822b' },
    ] };
  });
  const s = state.summary;
  const prevMonth = MONTHS[MONTHS.length - 2];
  const prev = monthSummary(prevMonth);
  const spentChange = s.spent - prev.spent;
  const worst = CATEGORIES.filter((c) => c.id !== 'savings')
    .map((c) => ({ cat: c, diff: s.byCategory[c.id] - c.budget }))
    .sort((a, b) => b.diff - a.diff)[0];
  const best = CATEGORIES.filter((c) => c.id !== 'savings')
    .map((c) => ({ cat: c, diff: c.budget - s.byCategory[c.id] }))
    .sort((a, b) => b.diff - a.diff)[0];
  const topCat = CATEGORIES.filter((c) => c.id !== 'savings')
    .map((c) => ({ cat: c, actual: s.byCategory[c.id] }))
    .sort((a, b) => b.actual - a.actual)[0];
  return '<section class="page-head"><h1>Insights</h1>' +
    '<p class="lede">Three months of the Rivera household, side by side — what changed, and what to do about it.</p></section>' +
    '<section class="card"><h2>Spent vs. saved</h2>' +
    '<div class="chart-wide">' + groupedBars(groups, 300) + '</div>' +
    '<p class="legend-inline"><span class="dot" style="background:#33684f"></span> Spent ' +
    '<span class="dot" style="background:#d9822b"></span> Saved</p></section>' +
    '<section class="grid-3">' +
    '<div class="card insight"><h2>Biggest bill</h2><p class="insight-big">' + topCat.cat.label + '</p>' +
    '<p>' + money(topCat.actual) + ' this month — ' + pct(topCat.actual / s.spent) + ' of all spending. Rent is fixed, so the lever is everywhere else.</p></div>' +
    '<div class="card insight"><h2>Month over month</h2><p class="insight-big">' + (spentChange <= 0 ? 'Down ' : 'Up ') + money(Math.abs(spentChange)) + '</p>' +
    '<p>Spending ' + (spentChange <= 0 ? 'fell' : 'rose') + ' ' + money(Math.abs(spentChange)) + ' versus ' + prevMonth.label.split(' ')[0] + '. ' +
    (spentChange <= 0 ? 'The drop came mostly from dining out and entertainment.' : 'Most of the rise was a one-off car repair.') + '</p></div>' +
    '<div class="card insight"><h2>Watch this</h2><p class="insight-big">' + worst.cat.label + '</p>' +
    '<p>' + money(worst.diff) + ' over its ' + money(worst.cat.budget) + ' budget. ' +
    best.cat.label + ' came in ' + money(best.diff) + ' under — the easiest win this month.</p></div></section>' +
    '<section class="card"><h2>Three things to try</h2><ol class="tips">' +
    '<li><strong>Meal-plan Sundays.</strong> Groceries swing $60–$80 a month with the weeks that include a big shop. One planned shop a week keeps it near $680.</li>' +
    '<li><strong>Cap dining out at $250.</strong> September ran $32 over; a standing Friday pizza night and one restaurant meal a week fits the budget.</li>' +
    '<li><strong>Sweep the leftover.</strong> November leaves ' + money(s.remaining) + ' unallocated — move it to the Japan trip and it lands two months early.</li></ol></section>';
}
