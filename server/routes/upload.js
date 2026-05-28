import express from 'express';
import multer from 'multer';
import { parsePDF } from '../utils/pdfParser.js';
import { categorizeTransactions } from '../utils/autoCategorizer.js';
import db from '../db.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// POST /api/upload/parse — upload PDF, returns parsed + categorized transactions for review.
router.post('/parse', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const mime = req.file.mimetype;
    if (mime !== 'application/pdf') {
      return res.status(400).json({ error: 'Only PDF files are supported' });
    }

    const parsed = await parsePDF(req.file.buffer);
    const categorized = categorizeTransactions(parsed.transactions);

    res.json({
      filename: req.file.originalname,
      pageCount: parsed.pageCount,
      transactionCount: categorized.length,
      rawTextPreview: parsed.rawTextPreview,
      transactions: categorized,
    });
  } catch (err) {
    console.error('[upload] Parse error:', err);
    res.status(500).json({ error: 'Failed to parse PDF: ' + (err.message || 'Unknown error') });
  }
});

// POST /api/upload/save — bulk save reviewed transactions.
router.post('/save', express.json(), (req, res) => {
  const { transactions } = req.body || {};
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return res.status(400).json({ error: 'No transactions to save' });
  }

  const insert = db.prepare(
    `INSERT INTO transactions
      (date, description, amount, transaction_type, mrea_category, subcategory, payment_method, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const batchInsert = db.transaction((rows) => {
    for (const r of rows) {
      insert.run(
        r.date,
        r.description,
        Number(r.amount),
        r.transaction_type,
        r.mrea_category,
        r.subcategory || null,
        r.payment_method || null,
        r.notes || 'Imported from PDF'
      );
    }
  });

  try {
    batchInsert(transactions);
    res.json({ saved: transactions.length });
  } catch (err) {
    console.error('[upload] Save error:', err);
    res.status(500).json({ error: 'Failed to save transactions' });
  }
});

export default router;
