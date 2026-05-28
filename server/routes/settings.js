import express from 'express';
import db from '../db.js';

const router = express.Router();

router.get('/', (req, res) => {
  const agent = db.prepare('SELECT * FROM agents WHERE id = 1').get();
  res.json(agent || {});
});

router.put('/', (req, res) => {
  const { name, brokerage, gci_goal, fiscal_year_start } = req.body || {};
  const existing = db.prepare('SELECT * FROM agents WHERE id = 1').get();
  if (!existing) {
    db.prepare(
      `INSERT INTO agents (id, name, brokerage, gci_goal, fiscal_year_start)
       VALUES (1, ?, ?, ?, ?)`
    ).run(name || '', brokerage || '', Number(gci_goal) || 0, fiscal_year_start || '01-01');
  } else {
    db.prepare(
      `UPDATE agents SET
         name = COALESCE(?, name),
         brokerage = COALESCE(?, brokerage),
         gci_goal = COALESCE(?, gci_goal),
         fiscal_year_start = COALESCE(?, fiscal_year_start)
       WHERE id = 1`
    ).run(
      name ?? null,
      brokerage ?? null,
      gci_goal != null ? Number(gci_goal) : null,
      fiscal_year_start ?? null
    );
  }
  res.json(db.prepare('SELECT * FROM agents WHERE id = 1').get());
});

export default router;
