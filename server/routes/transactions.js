import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/transactions  ?month=&year=&type=&category=&search=
router.get('/', (req, res) => {
  const { month, year, type, category, search, start, end } = req.query;
  const where = [];
  const params = [];

  if (year) {
    if (month) {
      const m = String(month).padStart(2, '0');
      const lastDay = new Date(Number(year), Number(month), 0).getDate();
      where.push('date >= ? AND date <= ?');
      params.push(`${year}-${m}-01`, `${year}-${m}-${String(lastDay).padStart(2, '0')}`);
    } else {
      where.push('date >= ? AND date <= ?');
      params.push(`${year}-01-01`, `${year}-12-31`);
    }
  }
  if (start && end) {
    where.push('date >= ? AND date <= ?');
    params.push(start, end);
  }
  if (type) {
    where.push('transaction_type = ?');
    params.push(type);
  }
  if (category) {
    where.push('mrea_category = ?');
    params.push(category);
  }
  if (search) {
    where.push('(LOWER(description) LIKE ? OR LOWER(subcategory) LIKE ? OR LOWER(notes) LIKE ?)');
    const term = `%${String(search).toLowerCase()}%`;
    params.push(term, term, term);
  }

  const sql = `SELECT * FROM transactions ${
    where.length ? 'WHERE ' + where.join(' AND ') : ''
  } ORDER BY date DESC, id DESC`;
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

// POST /api/transactions
router.post('/', (req, res) => {
  const {
    date,
    description,
    amount,
    transaction_type,
    mrea_category,
    subcategory,
    payment_method,
    notes,
  } = req.body || {};

  if (!date || !description || amount == null || !transaction_type || !mrea_category) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const result = db
    .prepare(
      `INSERT INTO transactions
        (date, description, amount, transaction_type, mrea_category, subcategory, payment_method, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      date,
      description,
      Number(amount),
      transaction_type,
      mrea_category,
      subcategory || null,
      payment_method || null,
      notes || null
    );
  const created = db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

// PUT /api/transactions/:id
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const merged = { ...existing, ...req.body };
  db.prepare(
    `UPDATE transactions SET
       date = ?, description = ?, amount = ?, transaction_type = ?,
       mrea_category = ?, subcategory = ?, payment_method = ?, notes = ?
     WHERE id = ?`
  ).run(
    merged.date,
    merged.description,
    Number(merged.amount),
    merged.transaction_type,
    merged.mrea_category,
    merged.subcategory || null,
    merged.payment_method || null,
    merged.notes || null,
    id
  );
  res.json(db.prepare('SELECT * FROM transactions WHERE id = ?').get(id));
});

// DELETE /api/transactions/:id
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const r = db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
  if (r.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

export default router;
