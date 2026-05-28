# AgentBooks

A QuickBooks-style profit & loss tracker for real estate agents, built around the **MREA (Millionaire Real Estate Agent) Chart of Accounts**. Enter your bank and credit card transactions, and AgentBooks produces a monthly and YTD financial statement that mirrors the MREA template.

Built for KW Arizona Living Realty agents.

---

## What it does

- **Track every transaction** from your bank and credit card statements (income, costs, expenses)
- **Auto-categorize** into the MREA Chart of Accounts (Listing GCI, Sales GCI, Company Dollar, Royalty, Lead Generation, Technology, etc.)
- **Auto-generated P&L Statement** — Gross Profit, Business Profit, Net Income, with % of GCI on every line
- **Dashboard** with YTD KPIs, monthly GCI vs costs bar chart, expense donut, and progress vs your annual GCI goal
- **Excel export** that matches the MREA Financial Statement template (monthly columns Jan–Dec + YTD + % of GCI), plus a Transactions sheet
- **PDF export** of any month's P&L (or YTD) for sharing with your CPA

---

## Setup (one-time)

You only need to install once. After that, just run `npm run dev` to start the app.

### 1. Install Node.js

If you don't already have Node.js, download and install the **LTS** version (v20 or newer) from:

→ **https://nodejs.org/**

Open Terminal (Mac) or Command Prompt (Windows) and verify:

```bash
node --version
npm --version
```

Both commands should print a version number.

### 2. Install AgentBooks

From a terminal, navigate into the `agentbooks/` folder and run:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

This downloads everything the app needs. It will take 1–2 minutes the first time.

---

## Running the app

From the `agentbooks/` folder, run:

```bash
npm run dev
```

You will see two services start up:

- `server` — the API + SQLite database (`http://localhost:4000`)
- `client` — the web app (`http://localhost:5173`)

Open **http://localhost:5173** in your browser. That's it.

The database file `server/agentbooks.db` is created automatically on first run and is seeded with 10 sample transactions for January so you can see how everything works. Delete those any time from the **Transactions** screen and start entering your own.

To stop the app, press `Ctrl+C` in the terminal.

---

## How to use it

### 1. Set up your profile
Go to **Settings** and fill in your name, brokerage, and annual GCI goal. The goal shows up on the Dashboard as a progress bar.

### 2. Enter transactions
- Click **Add Transaction** in the sidebar.
- Fill in the date, description (e.g. "Zillow Premier Agent"), and amount.
- Pick a **Transaction Type** (Income, Cost of Sales, Expense, Other Income, Other Expense).
- Pick the matching **MREA Category** from the dropdown (the dropdown filters based on the type).
- Add a **Subcategory** if you want (e.g. "Zillow" under Lead Generation) — there's a list of common ones already.
- Save.

**Tip:** Check the **Quick Add** box at the bottom of the form to keep the form open after saving — useful when you're entering a stack of transactions from a statement.

### 3. Review your P&L
Go to **P&L Statement** to see your financials structured exactly the way the MREA wants. Switch between any specific month and YTD with the period dropdown.

### 4. Export at month/year-end
On the P&L page, click **Export Excel** for a workbook that mirrors the MREA Financial Statement (great to send to your CPA or bookkeeper), or **Export PDF** for a clean one-page summary.

---

## MREA Chart of Accounts

The app uses this exact hierarchy:

- **INCOME**: Listing GCI · Sales GCI · Referral GCI → **TOTAL INCOME (GCI)**
- **COST OF SALES**: Company Dollar · Royalty · Listing Specialist · Buyer Specialist · Referrals (Paid Out) → **TOTAL COST OF SALES**
- → **GROSS PROFIT** = Income − Cost of Sales
- **EXPENSES**: Salaries · Lead Generation · Occupancy · Technology · Phone · Supplies · Education/Dues · Equipment · Auto/Insurance · Professional Services · Other → **TOTAL EXPENSES**
- → **BUSINESS PROFIT** = Gross Profit − Expenses
- **OTHER INCOME**: Profit Share · Interest · Other → **TOTAL OTHER INCOME**
- **OTHER EXPENSES**: Income Tax · Other → **TOTAL OTHER EXPENSES**
- → **NET INCOME** = Business Profit + Other Income − Other Expenses

---

## Backing up your data

All your data lives in **one file**: `server/agentbooks.db`. To back up, just copy that file somewhere safe (Dropbox, Google Drive, a USB drive, anywhere). To restore, drop it back in.

---

## Tech stack (for the curious)

- Frontend: React 18 + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: SQLite (via `better-sqlite3`)
- Charts: Recharts
- Excel: `xlsx`, PDF: `jspdf` + `jspdf-autotable`

The whole app runs on your laptop — nothing is sent to the cloud.

---

## Troubleshooting

**"npm: command not found"** — Node.js isn't installed. Go to https://nodejs.org/ and install the LTS version, then restart your terminal.

**Port already in use** — If 4000 or 5173 are taken, stop the other app using them, or change the ports in `server/index.js` and `client/vite.config.js`.

**Want to start over** — Stop the app and delete `server/agentbooks.db`. The next time you run `npm run dev`, a fresh database with sample data will be created.
