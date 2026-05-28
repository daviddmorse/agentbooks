import initSqlJs from 'sql.js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// DB_PATH env var lets Railway (or any host) put the database on a persistent volume.
const dbPath = process.env.DB_PATH || path.join(__dirname, 'agentbooks.db');

let _raw;
let _inTransaction = false;

function saveToFile() {
  if (_inTransaction) return;
  const data = _raw.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

function colsToObj(stmt) {
  const cols = stmt.getColumnNames();
  const vals = stmt.get();
  const obj = {};
  for (let i = 0; i < cols.length; i++) obj[cols[i]] = vals[i];
  return obj;
}

function getLastId() {
  const stmt = _raw.prepare('SELECT last_insert_rowid() AS id');
  stmt.step();
  const id = stmt.get()[0];
  stmt.free();
  return id;
}

function wrapDB() {
  return {
    prepare(sql) {
      return {
        run(...params) {
          _raw.run(sql, params);
          saveToFile();
          return { changes: _raw.getRowsModified(), lastInsertRowid: getLastId() };
        },
        get(...params) {
          const stmt = _raw.prepare(sql);
          if (params.length) stmt.bind(params);
          const row = stmt.step() ? colsToObj(stmt) : undefined;
          stmt.free();
          return row;
        },
        all(...params) {
          const rows = [];
          const stmt = _raw.prepare(sql);
          if (params.length) stmt.bind(params);
          while (stmt.step()) rows.push(colsToObj(stmt));
          stmt.free();
          return rows;
        },
      };
    },
    exec(sql) {
      _raw.exec(sql);
      saveToFile();
    },
    pragma() {},
    transaction(fn) {
      return (...args) => {
        _raw.run('BEGIN');
        _inTransaction = true;
        try {
          fn(...args);
          _inTransaction = false;
          _raw.run('COMMIT');
          saveToFile();
        } catch (e) {
          _inTransaction = false;
          _raw.run('ROLLBACK');
          throw e;
        }
      };
    },
  };
}

async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    _raw = new SQL.Database(buffer);
    console.log('[db] Loaded existing database');
  } else {
    _raw = new SQL.Database();
    console.log('[db] Created new database');
  }

  const db = wrapDB();

  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY,
      name TEXT,
      brokerage TEXT,
      gci_goal REAL,
      fiscal_year_start TEXT DEFAULT '01-01',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id INTEGER DEFAULT 1,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      transaction_type TEXT NOT NULL,
      mrea_category TEXT NOT NULL,
      subcategory TEXT,
      payment_method TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  try { _raw.run('CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date)'); } catch (_) {}
  try { _raw.run('CREATE INDEX IF NOT EXISTS idx_tx_type ON transactions(transaction_type)'); } catch (_) {}
  try { _raw.run('CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(mrea_category)'); } catch (_) {}
  saveToFile();

  const agentCount = db.prepare('SELECT COUNT(*) AS c FROM agents').get().c;
  if (agentCount === 0) {
    db.prepare(
      'INSERT INTO agents (id, name, brokerage, gci_goal) VALUES (1, ?, ?, ?)'
    ).run('My Agent Profile', 'Keller Williams Arizona Living Realty', 150000);
  }

  const txCount = db.prepare('SELECT COUNT(*) AS c FROM transactions').get().c;
  if (txCount === 0) {
    const year = new Date().getFullYear();
    const seed = [
      [`${year}-01-05`, 'Buyer Close - Smith',   8500, 'income',        'Sales GCI',      null,             'Checking'],
      [`${year}-01-05`, 'KW Company Dollar',     2125, 'cost_of_sales', 'Company Dollar',  'Brokerage split','Checking'],
      [`${year}-01-05`, 'KW Royalty',             425, 'cost_of_sales', 'Royalty',         'KW royalty fee', 'Checking'],
      [`${year}-01-10`, 'Zillow Premier Agent',   499, 'expense',       'Lead Generation', 'Zillow',         'Credit Card'],
      [`${year}-01-10`, 'Chime CRM',              399, 'expense',       'Technology',      'CRM subscription','Credit Card'],
      [`${year}-01-15`, 'AT&T Cell Bill',          89, 'expense',       'Phone',           'Cell phone bill','Credit Card'],
      [`${year}-01-15`, 'Listing Close - Jones', 6200, 'income',        'Listing GCI',     null,             'Checking'],
      [`${year}-01-15`, 'KW Company Dollar',     1550, 'cost_of_sales', 'Company Dollar',  'Brokerage split','Checking'],
      [`${year}-01-20`, 'Gas - ShowingTime',       67, 'expense',       'Auto/Insurance',  'Gas',            'Credit Card'],
      [`${year}-01-28`, 'KW Profit Share',        312, 'other_income',  'Profit Share',    null,             'Checking'],
    ];
    const insert = db.prepare(
      `INSERT INTO transactions
        (date, description, amount, transaction_type, mrea_category, subcategory, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const batchInsert = db.transaction((rows) => {
      for (const r of rows) insert.run(...r);
    });
    batchInsert(seed);
    console.log('[db] Seeded 10 sample transactions');
  }

  return db;
}

const db = await initDB();
export default db;
