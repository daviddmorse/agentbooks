import express from 'express';
import XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import db from '../db.js';
import { computePL, monthRange, ytdRange } from '../utils/plCalculator.js';
import { MREA_SECTIONS } from '../utils/mreaSchema.js';

const router = express.Router();

const MONTH_LABELS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

// GET /api/export/excel?year=
router.get('/excel', (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();

  // Pre-compute monthly P&Ls and YTD.
  const monthly = [];
  for (let m = 1; m <= 12; m++) {
    monthly.push(computePL(db, monthRange(year, m)));
  }
  const ytd = computePL(db, ytdRange(year));
  const ytdGCI = ytd.income.total || 0;

  const rows = [];
  rows.push([`${year} Financial Statement`, ...Array(12).fill(''), '', '']);
  rows.push(['Category', ...MONTH_LABELS, 'YTD', '% of GCI']);

  const pushLine = (label, getter, opts = {}) => {
    const monthValues = monthly.map(getter);
    const ytdValue = getter(ytd);
    const pct = ytdGCI ? (ytdValue / ytdGCI) * 100 : 0;
    rows.push([
      (opts.indent ? '    ' : '') + label,
      ...monthValues,
      ytdValue,
      ytdValue ? `${pct.toFixed(1)}%` : '0.0%',
    ]);
  };

  const writeSection = (sectionKey, plField) => {
    rows.push([MREA_SECTIONS[sectionKey].label, ...Array(14).fill('')]);
    for (const cat of MREA_SECTIONS[sectionKey].categories) {
      pushLine(cat.label, (p) => p[plField][cat.key], { indent: true });
    }
    pushLine(MREA_SECTIONS[sectionKey].totalLabel, (p) => p[plField].total);
    rows.push([]);
  };

  writeSection('income', 'income');
  writeSection('cost_of_sales', 'cost_of_sales');
  pushLine('GROSS PROFIT', (p) => p.gross_profit);
  rows.push([]);
  writeSection('expense', 'expenses');
  pushLine('BUSINESS PROFIT', (p) => p.business_profit);
  rows.push([]);
  writeSection('other_income', 'other_income');
  writeSection('other_expense', 'other_expenses');
  pushLine('NET INCOME', (p) => p.net_income);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 32 }, ...Array(12).fill({ wch: 10 }), { wch: 12 }, { wch: 10 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Financial Statement');

  // Transactions sheet (full dump for the year).
  const txs = db
    .prepare(
      `SELECT date, description, amount, transaction_type, mrea_category, subcategory, payment_method, notes
       FROM transactions WHERE date >= ? AND date <= ? ORDER BY date ASC, id ASC`
    )
    .all(`${year}-01-01`, `${year}-12-31`);
  const txRows = [
    ['Date', 'Description', 'Amount', 'Type', 'MREA Category', 'Subcategory', 'Payment Method', 'Notes'],
    ...txs.map((t) => [
      t.date, t.description, t.amount, t.transaction_type,
      t.mrea_category, t.subcategory || '', t.payment_method || '', t.notes || '',
    ]),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(txRows);
  ws2['!cols'] = [
    { wch: 12 }, { wch: 32 }, { wch: 12 }, { wch: 14 },
    { wch: 20 }, { wch: 22 }, { wch: 14 }, { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'Transactions');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="agentbooks_${year}.xlsx"`);
  res.send(buffer);
});

// GET /api/export/pdf?month=&year=
router.get('/pdf', (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const month = req.query.month ? Number(req.query.month) : null;
  const pl = computePL(db, month ? monthRange(year, month) : ytdRange(year));
  const gci = pl.income.total || 0;
  const title = month
    ? `Profit & Loss — ${MONTH_LABELS[month - 1]} ${year}`
    : `Profit & Loss — YTD ${year}`;

  const doc = new jsPDF({ unit: 'pt', format: 'letter' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('AgentBooks', 40, 50);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(title, 40, 68);

  const body = [];
  const fmt = (n) => `$${(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const pct = (v) => (gci ? `${((v / gci) * 100).toFixed(1)}%` : '0.0%');

  const pushHeader = (label) => body.push([{ content: label, colSpan: 3, styles: { fontStyle: 'bold', fillColor: [15, 33, 55], textColor: 255 } }]);
  const pushLine  = (label, value, indent = true) => body.push([(indent ? '    ' : '') + label, fmt(value), pct(value)]);
  const pushTotal = (label, value) => body.push([{ content: label, styles: { fontStyle: 'bold', fillColor: [240, 240, 240] } }, { content: fmt(value), styles: { fontStyle: 'bold', fillColor: [240, 240, 240] } }, { content: pct(value), styles: { fontStyle: 'bold', fillColor: [240, 240, 240] } }]);

  pushHeader('INCOME');
  for (const cat of MREA_SECTIONS.income.categories) pushLine(cat.label, pl.income[cat.key]);
  pushTotal('TOTAL INCOME (GCI)', pl.income.total);

  pushHeader('COST OF SALES');
  for (const cat of MREA_SECTIONS.cost_of_sales.categories) pushLine(cat.label, pl.cost_of_sales[cat.key]);
  pushTotal('TOTAL COST OF SALES', pl.cost_of_sales.total);

  pushTotal('GROSS PROFIT', pl.gross_profit);

  pushHeader('EXPENSES');
  for (const cat of MREA_SECTIONS.expense.categories) pushLine(cat.label, pl.expenses[cat.key]);
  pushTotal('TOTAL EXPENSES', pl.expenses.total);

  pushTotal('BUSINESS PROFIT', pl.business_profit);

  pushHeader('OTHER INCOME');
  for (const cat of MREA_SECTIONS.other_income.categories) pushLine(cat.label, pl.other_income[cat.key]);
  pushTotal('TOTAL OTHER INCOME', pl.other_income.total);

  pushHeader('OTHER EXPENSES');
  for (const cat of MREA_SECTIONS.other_expense.categories) pushLine(cat.label, pl.other_expenses[cat.key]);
  pushTotal('TOTAL OTHER EXPENSES', pl.other_expenses.total);

  pushTotal('NET INCOME', pl.net_income);

  autoTable(doc, {
    head: [['Category', 'Amount', '% of GCI']],
    body,
    startY: 90,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [15, 33, 55], textColor: 255 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
  });

  const buffer = Buffer.from(doc.output('arraybuffer'));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="agentbooks_pl_${year}${month ? '_' + String(month).padStart(2,'0') : ''}.pdf"`);
  res.send(buffer);
});

export default router;
