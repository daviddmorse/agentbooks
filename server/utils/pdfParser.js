import { PDFParse } from 'pdf-parse';

// Common bank/CC statement patterns.
// We try multiple regex strategies and pick the one that yields the most rows.

const DATE_PATTERNS = [
  /(\d{1,2}\/\d{1,2}\/\d{2,4})/,   // MM/DD/YYYY or MM/DD/YY
  /(\d{1,2}-\d{1,2}-\d{2,4})/,      // MM-DD-YYYY
  /(\d{4}-\d{2}-\d{2})/,            // YYYY-MM-DD
  /([A-Z][a-z]{2}\s+\d{1,2},?\s*\d{2,4})/,  // Jan 15, 2026
  /([A-Z][a-z]{2}\s+\d{1,2})/,      // Jan 15 (no year)
];

const AMOUNT_PATTERN = /\$?\s*([\d,]+\.\d{2})/;

function normalizeDate(raw, fallbackYear) {
  if (!raw) return null;
  const s = raw.trim();

  // YYYY-MM-DD already
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // MM/DD/YYYY or MM-DD-YYYY
  let m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`;

  // MM/DD/YY
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/);
  if (m) {
    const yr = Number(m[3]) > 50 ? '19' + m[3] : '20' + m[3];
    return `${yr}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`;
  }

  // "Jan 15, 2026" or "Jan 15 2026"
  const MONTHS = { jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',
                    jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12' };
  m = s.match(/^([A-Za-z]{3})\s+(\d{1,2}),?\s*(\d{4})?$/);
  if (m) {
    const mon = MONTHS[m[1].toLowerCase()];
    if (mon) {
      const yr = m[3] || String(fallbackYear);
      return `${yr}-${mon}-${m[2].padStart(2,'0')}`;
    }
  }

  return null;
}

function parseAmount(raw) {
  if (!raw) return null;
  const cleaned = raw.replace(/[$,\s]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? null : Math.abs(n);
}

// Strategy 1: Line-by-line — find lines starting with a date, then extract amount.
function strategyLineByLine(text, fallbackYear) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const results = [];

  for (const line of lines) {
    let dateStr = null;
    let dateMatch = null;
    for (const dp of DATE_PATTERNS) {
      const dm = line.match(dp);
      if (dm && line.indexOf(dm[0]) < 20) {
        dateStr = dm[1];
        dateMatch = dm;
        break;
      }
    }
    if (!dateStr) continue;

    const date = normalizeDate(dateStr, fallbackYear);
    if (!date) continue;

    const amountMatches = [...line.matchAll(/\$?\s*([\d,]+\.\d{2})/g)];
    if (amountMatches.length === 0) continue;

    // Take the last dollar amount on the line (usually the running/transaction amount).
    const amountRaw = amountMatches[amountMatches.length - 1][1];
    const amount = parseAmount(amountRaw);
    if (!amount || amount === 0) continue;

    // Description: text between the date and the first dollar amount.
    const dateEnd = line.indexOf(dateStr) + dateStr.length;
    const firstAmtStart = line.indexOf(amountMatches[0][0]);
    let desc = line.slice(dateEnd, firstAmtStart).trim();
    // Clean up extra whitespace, reference numbers, etc.
    desc = desc.replace(/^\s*\d{4,}\s*/, '').trim();
    desc = desc.replace(/\s{2,}/g, ' ');
    if (!desc || desc.length < 2) desc = line.slice(dateEnd).replace(AMOUNT_PATTERN, '').trim();
    if (!desc || desc.length < 2) continue;

    results.push({ date, description: desc, amount });
  }
  return results;
}

// Strategy 2: Multi-line grouping — sometimes date is on one line, description on next.
function strategyMultiLine(text, fallbackYear) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let dateStr = null;
    for (const dp of DATE_PATTERNS) {
      const dm = line.match(dp);
      if (dm && dm.index < 5) { dateStr = dm[1]; break; }
    }
    if (!dateStr) continue;
    const date = normalizeDate(dateStr, fallbackYear);
    if (!date) continue;

    // Look ahead up to 3 lines for amount.
    let desc = line.slice(line.indexOf(dateStr) + dateStr.length).trim();
    let amount = null;
    for (let j = 0; j <= 3 && i + j < lines.length; j++) {
      const checkLine = j === 0 ? line : lines[i + j];
      const am = [...checkLine.matchAll(/\$?\s*([\d,]+\.\d{2})/g)];
      if (am.length > 0) {
        amount = parseAmount(am[am.length - 1][1]);
        if (j > 0) desc += ' ' + lines[i + j].replace(AMOUNT_PATTERN, '').trim();
        break;
      }
      if (j > 0) desc += ' ' + checkLine;
    }
    if (!amount || amount === 0) continue;
    desc = desc.replace(/\$?\s*[\d,]+\.\d{2}/g, '').replace(/\s{2,}/g, ' ').trim();
    if (!desc || desc.length < 2) continue;
    results.push({ date, description: desc, amount });
  }
  return results;
}

export async function parsePDF(buffer) {
  const parser = new PDFParse({ data: buffer });
  const textResult = await parser.getText();
  const text = textResult.pages
    ? textResult.pages.map((p) => (typeof p === 'string' ? p : p.text || '')).join('\n')
    : String(textResult);
  const pageCount = textResult.total || 0;
  const fallbackYear = new Date().getFullYear();

  // Try both strategies, pick whichever yields more results.
  const r1 = strategyLineByLine(text, fallbackYear);
  const r2 = strategyMultiLine(text, fallbackYear);
  const results = r1.length >= r2.length ? r1 : r2;

  // Deduplicate rows that are identical.
  const seen = new Set();
  const unique = [];
  for (const r of results) {
    const key = `${r.date}|${r.description}|${r.amount}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(r);
    }
  }

  return {
    pageCount,
    transactionCount: unique.length,
    rawTextPreview: text.slice(0, 500),
    transactions: unique,
  };
}
