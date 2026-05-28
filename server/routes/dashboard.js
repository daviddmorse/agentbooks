import express from 'express';
import db from '../db.js';
import { computePL, monthRange, ytdRange } from '../utils/plCalculator.js';
import { MREA_SECTIONS } from '../utils/mreaSchema.js';

const router = express.Router();

router.get('/', (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();

  const ytd = computePL(db, ytdRange(year));

  // Monthly bar chart data: GCI vs total expenses (cost of sales + expenses).
  const monthly = [];
  const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  for (let m = 1; m <= 12; m++) {
    const pl = computePL(db, monthRange(year, m));
    monthly.push({
      month: MONTH_LABELS[m - 1],
      gci: pl.income.total,
      cost_of_sales: pl.cost_of_sales.total,
      expenses: pl.expenses.total,
      net_income: pl.net_income,
    });
  }

  // Expense breakdown (YTD) for donut chart.
  const expenseBreakdown = MREA_SECTIONS.expense.categories
    .map((cat) => ({ name: cat.label, value: ytd.expenses[cat.key] || 0 }))
    .filter((row) => row.value > 0);

  // Recent transactions.
  const recent = db
    .prepare(
      `SELECT * FROM transactions
       WHERE date >= ? AND date <= ?
       ORDER BY date DESC, id DESC
       LIMIT 10`
    )
    .all(`${year}-01-01`, `${year}-12-31`);

  // Agent profile (for goal).
  const agent = db.prepare('SELECT * FROM agents WHERE id = 1').get();

  res.json({
    year,
    ytd: {
      gci: ytd.income.total,
      gross_profit: ytd.gross_profit,
      business_profit: ytd.business_profit,
      net_income: ytd.net_income,
      total_expenses: ytd.expenses.total,
      total_cost_of_sales: ytd.cost_of_sales.total,
    },
    goal: agent?.gci_goal || 0,
    monthly,
    expenseBreakdown,
    recent,
  });
});

export default router;
