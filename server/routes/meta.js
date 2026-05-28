import express from 'express';
import { MREA_SECTIONS, TRANSACTION_TYPES, SUBCATEGORY_HINTS } from '../utils/mreaSchema.js';

const router = express.Router();

// Exposes the canonical MREA schema to the frontend so we have one source of truth.
router.get('/', (req, res) => {
  res.json({
    transactionTypes: TRANSACTION_TYPES,
    sections: MREA_SECTIONS,
    subcategoryHints: SUBCATEGORY_HINTS,
  });
});

export default router;
