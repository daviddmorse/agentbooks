import { MREA_SECTIONS, labelToKey } from './mreaSchema.js';

function blankSection(sectionKey) {
  const obj = {};
  for (const cat of MREA_SECTIONS[sectionKey].categories) {
    obj[cat.key] = 0;
  }
  obj.total = 0;
  return obj;
}

export function blankPL() {
  return {
    income: blankSection('income'),
    cost_of_sales: blankSection('cost_of_sales'),
    gross_profit: 0,
    expenses: blankSection('expense'),
    business_profit: 0,
    other_income: blankSection('other_income'),
    other_expenses: blankSection('other_expense'),
    net_income: 0,
  };
}

const SECTION_FIELDS = {
  income: 'income',
  cost_of_sales: 'cost_of_sales',
  expense: 'expenses',
  other_income: 'other_income',
  other_expense: 'other_expenses',
};

export function rollupTransactions(transactions) {
  const pl = blankPL();
  for (const tx of transactions) {
    const sectionKey = tx.transaction_type;
    if (!SECTION_FIELDS[sectionKey]) continue;
    const plField = SECTION_FIELDS[sectionKey];
    const catKey = labelToKey(sectionKey, tx.mrea_category);
    if (!catKey) {
      // Fallback: unknown categories under expense/other go to "other"
      if (pl[plField].other !== undefined) {
        pl[plField].other += tx.amount;
        pl[plField].total += tx.amount;
      }
      continue;
    }
    pl[plField][catKey] += tx.amount;
    pl[plField].total += tx.amount;
  }
  pl.gross_profit = round2(pl.income.total - pl.cost_of_sales.total);
  pl.business_profit = round2(pl.gross_profit - pl.expenses.total);
  pl.net_income = round2(pl.business_profit + pl.other_income.total - pl.other_expenses.total);
  // Round leaf values for clean display.
  for (const section of ['income', 'cost_of_sales', 'expenses', 'other_income', 'other_expenses']) {
    for (const k of Object.keys(pl[section])) {
      pl[section][k] = round2(pl[section][k]);
    }
  }
  return pl;
}

export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function pctOfGCI(value, gci) {
  if (!gci || gci === 0) return 0;
  return round2((value / gci) * 100);
}

// Pull transactions from the DB in a date range and aggregate them.
export function computePL(db, { startDate, endDate }) {
  const rows = db
    .prepare(
      `SELECT date, amount, transaction_type, mrea_category
       FROM transactions
       WHERE date >= ? AND date <= ?`
    )
    .all(startDate, endDate);
  return rollupTransactions(rows);
}

export function monthRange(year, month /* 1-12 */) {
  const m = String(month).padStart(2, '0');
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${year}-${m}-01`,
    endDate: `${year}-${m}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function ytdRange(year, throughMonth = 12) {
  const lastDay = new Date(year, throughMonth, 0).getDate();
  const m = String(throughMonth).padStart(2, '0');
  return {
    startDate: `${year}-01-01`,
    endDate: `${year}-${m}-${String(lastDay).padStart(2, '0')}`,
  };
}
