import express from 'express';
import db from '../db.js';
import { computePL, monthRange, ytdRange } from '../utils/plCalculator.js';

const router = express.Router();

// GET /api/pl?month=&year=   (month optional; if omitted, returns YTD)
router.get('/', (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const month = req.query.month ? Number(req.query.month) : null;
  const range = month ? monthRange(year, month) : ytdRange(year);
  const pl = computePL(db, range);
  res.json({ year, month, ...range, ...pl });
});

// GET /api/pl/ytd?year=&throughMonth=
router.get('/ytd', (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const throughMonth = Number(req.query.throughMonth) || 12;
  const range = ytdRange(year, throughMonth);
  const pl = computePL(db, range);
  res.json({ year, throughMonth, ...range, ...pl });
});

// GET /api/pl/monthly?year=   returns array of P&L per month (1..12)
router.get('/monthly', (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const range = monthRange(year, m);
    const pl = computePL(db, range);
    months.push({ month: m, ...pl });
  }
  res.json({ year, months });
});

export default router;
