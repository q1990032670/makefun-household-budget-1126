// Ledger Lane — app shell: routing, state and interactions. The site is a
// single page with hash routes; every view is re-rendered from state, and
// expenses and goal top-ups the user adds are kept in localStorage.
import { CATEGORIES, GOALS, MONTHS } from './data.js';
import { monthById, monthSummary } from './format.js';
import { renderCategories, renderGoals, renderInsights, renderOverview, renderTransactions } from './views.js';

const STORE_KEY = 'ledger-lane-v1';
const DEFAULT_MONTH = MONTHS[MONTHS.length - 1].id;

const state = {
  monthId: DEFAULT_MONTH,
  route: '/',
  detailCat: null,
  filter: 'all',
  extraTx: loadStore().extraTx || {},
  goals: loadStore().goals || {},
};

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function saveStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ extraTx: state.extraTx, goals: state.goals }));
  } catch (e) {
    /* storage unavailable (private mode, hosting sandbox) — the site still works */
  }
}

// The month's transactions plus any the user added this session.
function monthWithExtras(month) {
  const added = state.extraTx[month.id] || [];
  return { ...month, tx: [...month.tx, ...added] };
}

function currentState() {
  const month = monthWithExtras(monthById(state.monthId));
  return { ...state, month, summary: monthSummary(month) };
}

function parseRoute() {
  const hash = location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);
  state.route = '/' + (parts[0] || '');
  state.detailCat = parts[0] === 'categories' && parts[1] ? parts[1] : null;
  if (state.route === '/categories' && !state.detailCat) state.filter = 'all';
}

function render() {
  parseRoute();
  const s = currentState();
  const view = document.getElementById('view');
  if (s.route === '/categories') view.innerHTML = renderCategories(s);
  else if (s.route === '/transactions') view.innerHTML = renderTransactions(s);
  else if (s.route === '/goals') view.innerHTML = renderGoals(s);
  else if (s.route === '/insights') view.innerHTML = renderInsights(s);
  else view.innerHTML = renderOverview(s);
  document.querySelectorAll('nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + s.route);
  });
  document.querySelectorAll('.month-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.month === state.monthId);
  });
  bindView(s);
  window.scrollTo(0, 0);
}

function bindView(s) {
  const form = document.getElementById('add-form');
  if (form) {
    document.getElementById('f-date').value = s.month.id + '-15';
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = document.getElementById('f-name').value.trim();
      const amount = Number(document.getElementById('f-amount').value);
      const cat = document.getElementById('f-cat').value;
      const date = document.getElementById('f-date').value;
      if (!name || !amount || amount <= 0 || !date) return;
      (state.extraTx[s.month.id] = state.extraTx[s.month.id] || []).push([date, name, cat, Math.round(amount * 100) / 100]);
      saveStore();
      render();
      const note = document.querySelector('.form-note');
      if (note) note.textContent = 'Added ' + name + ' — totals updated.';
    });
  }
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      render();
    });
  });
  document.querySelectorAll('[data-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const goal = GOALS.find((g) => g.id === btn.dataset.goal);
      const current = state.goals[goal.id] ?? goal.saved;
      state.goals[goal.id] = Math.min(current + Number(btn.dataset.amount), goal.target);
      saveStore();
      render();
    });
  });
}

function buildMonthSwitcher() {
  const wrap = document.getElementById('month-switch');
  wrap.innerHTML = MONTHS.map((m) =>
    '<button class="month-btn" data-month="' + m.id + '">' + m.label.split(' ')[0] + ' ’26</button>').join('');
  wrap.querySelectorAll('.month-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.monthId = b.dataset.month;
      render();
    });
  });
}

buildMonthSwitcher();
window.addEventListener('hashchange', render);
render();
