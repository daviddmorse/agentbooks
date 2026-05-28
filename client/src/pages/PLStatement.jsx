import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import Spinner from '../components/Spinner.jsx';
import { api } from '../utils/api.js';
import { formatCurrency, MONTH_NAMES } from '../utils/formatCurrency.js';
import { useToast } from '../components/Toast.jsx';

const SECTION_ORDER = [
  { sectionKey: 'income',         plField: 'income',          label: 'INCOME',          totalLabel: 'TOTAL INCOME (GCI)', tone: 'income' },
  { sectionKey: 'cost_of_sales',  plField: 'cost_of_sales',   label: 'COST OF SALES',   totalLabel: 'TOTAL COST OF SALES', tone: 'cost' },
];

const EXPENSE_BLOCK = { sectionKey: 'expense',       plField: 'expenses',        label: 'EXPENSES',         totalLabel: 'TOTAL EXPENSES', tone: 'expense' };
const OTHER_INC     = { sectionKey: 'other_income',  plField: 'other_income',    label: 'OTHER INCOME',     totalLabel: 'TOTAL OTHER INCOME', tone: 'income' };
const OTHER_EXP     = { sectionKey: 'other_expense', plField: 'other_expenses',  label: 'OTHER EXPENSES',   totalLabel: 'TOTAL OTHER EXPENSES', tone: 'expense' };

const TONE_TEXT = { income: 'text-income', cost: 'text-cost', expense: 'text-navy' };

export default function PLStatement() {
  const [meta, setMeta] = useState(null);
  const [pl, setPL] = useState(null);
  const [ytd, setYTD] = useState(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(''); // '' = YTD
  const [collapsed, setCollapsed] = useState({});
  const toast = useToast();

  useEffect(() => { api.getMeta().then(setMeta).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getPL({ year, month: month || undefined }),
      api.getPL({ year }),
    ])
      .then(([scoped, ytdData]) => {
        setPL(scoped);
        setYTD(ytdData);
      })
      .catch((e) => toast.push(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [year, month, toast]);

  const gci = pl?.income?.total || 0;
  const ytdGCI = ytd?.income?.total || 0;

  const pctFor = (v) => (gci ? `${((v / gci) * 100).toFixed(1)}%` : '0.0%');

  const toggleCollapse = (key) => setCollapsed((c) => ({ ...c, [key]: !c[key] }));

  const downloadExcel = () => window.open(api.excelExportUrl(year), '_blank');
  const downloadPDF  = () => window.open(api.pdfExportUrl(year, month || undefined), '_blank');

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return [y, y - 1, y - 2];
  }, []);

  return (
    <div className="p-8">
      <PageHeader
        title="Profit & Loss Statement"
        subtitle="Auto-generated from your ledger, structured to the MREA Chart of Accounts."
        actions={
          <>
            <button className="btn-ghost" onClick={downloadPDF}>Export PDF</button>
            <button className="btn-secondary" onClick={downloadExcel}>Export Excel</button>
          </>
        }
      />

      <div className="card p-4 mb-5 flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Year</label>
          <select className="select w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Period</label>
          <select className="select w-44" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Year to Date</option>
            {MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div className="ml-auto text-sm text-muted">
          {month ? `Showing ${MONTH_NAMES[Number(month)-1]} ${year}` : `Showing YTD ${year}`}
        </div>
      </div>

      {loading || !pl || !meta ? (
        <div className="card"><Spinner /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-navy text-white">
              <tr>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider text-xs">Account</th>
                <th className="px-6 py-3 text-right font-semibold uppercase tracking-wider text-xs">
                  {month ? MONTH_NAMES[Number(month)-1] : 'YTD'}
                </th>
                <th className="px-6 py-3 text-right font-semibold uppercase tracking-wider text-xs">YTD</th>
                <th className="px-6 py-3 text-right font-semibold uppercase tracking-wider text-xs">% of GCI</th>
              </tr>
            </thead>
            <tbody>
              {SECTION_ORDER.map((s) => (
                <Section
                  key={s.sectionKey}
                  block={s} meta={meta}
                  pl={pl} ytd={ytd}
                  collapsed={collapsed[s.sectionKey]}
                  onToggle={() => toggleCollapse(s.sectionKey)}
                  gci={gci} ytdGCI={ytdGCI}
                />
              ))}

              <SubtotalRow
                label="GROSS PROFIT" value={pl.gross_profit} ytdValue={ytd?.gross_profit}
                pct={pctFor(pl.gross_profit)} highlight
              />

              <Section
                block={EXPENSE_BLOCK} meta={meta}
                pl={pl} ytd={ytd}
                collapsed={collapsed[EXPENSE_BLOCK.sectionKey]}
                onToggle={() => toggleCollapse(EXPENSE_BLOCK.sectionKey)}
                gci={gci} ytdGCI={ytdGCI}
              />

              <SubtotalRow
                label="BUSINESS PROFIT" value={pl.business_profit} ytdValue={ytd?.business_profit}
                pct={pctFor(pl.business_profit)} highlight
              />

              <Section
                block={OTHER_INC} meta={meta}
                pl={pl} ytd={ytd}
                collapsed={collapsed[OTHER_INC.sectionKey]}
                onToggle={() => toggleCollapse(OTHER_INC.sectionKey)}
                gci={gci} ytdGCI={ytdGCI}
              />
              <Section
                block={OTHER_EXP} meta={meta}
                pl={pl} ytd={ytd}
                collapsed={collapsed[OTHER_EXP.sectionKey]}
                onToggle={() => toggleCollapse(OTHER_EXP.sectionKey)}
                gci={gci} ytdGCI={ytdGCI}
              />

              <SubtotalRow
                label="NET INCOME" value={pl.net_income} ytdValue={ytd?.net_income}
                pct={pctFor(pl.net_income)} highlight finalRow
              />
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Section({ block, meta, pl, ytd, collapsed, onToggle, gci, ytdGCI }) {
  const section = meta.sections[block.sectionKey];
  if (!section) return null;
  const pctFor = (v) => (gci ? `${((v / gci) * 100).toFixed(1)}%` : '0.0%');

  return (
    <>
      <tr className="bg-gray-50 border-t border-b border-gray-200">
        <td className="px-6 py-2 font-bold section-header" colSpan={4}>
          <button onClick={onToggle} className="flex items-center gap-2 text-navy-300 hover:text-navy">
            <span className={`inline-block w-3 transition-transform ${collapsed ? '-rotate-90' : ''}`}>▾</span>
            {block.label}
          </button>
        </td>
      </tr>
      {!collapsed && section.categories.map((cat) => {
        const v = pl[block.plField][cat.key] || 0;
        const yv = ytd?.[block.plField]?.[cat.key] || 0;
        return (
          <tr key={cat.key} className="hover:bg-gray-50/60">
            <td className="px-6 py-2 pl-12 text-navy">{cat.label}</td>
            <td className={`px-6 py-2 text-right tabular ${TONE_TEXT[block.tone] || 'text-navy'}`}>{formatCurrency(v, { hideZero: true })}</td>
            <td className={`px-6 py-2 text-right tabular ${TONE_TEXT[block.tone] || 'text-navy'}`}>{formatCurrency(yv, { hideZero: true })}</td>
            <td className="px-6 py-2 text-right tabular text-muted">{pctFor(v)}</td>
          </tr>
        );
      })}
      <tr className="bg-gray-50 border-t border-gray-200 font-semibold">
        <td className="px-6 py-2 pl-12 text-navy">{block.totalLabel}</td>
        <td className={`px-6 py-2 text-right tabular ${TONE_TEXT[block.tone] || 'text-navy'}`}>{formatCurrency(pl[block.plField].total)}</td>
        <td className={`px-6 py-2 text-right tabular ${TONE_TEXT[block.tone] || 'text-navy'}`}>{formatCurrency(ytd?.[block.plField]?.total || 0)}</td>
        <td className="px-6 py-2 text-right tabular text-muted">{pctFor(pl[block.plField].total)}</td>
      </tr>
    </>
  );
}

function SubtotalRow({ label, value, ytdValue, pct, highlight, finalRow }) {
  const isNegative = (value || 0) < 0;
  return (
    <tr className={`border-t-2 ${highlight ? 'bg-navy-50' : ''} ${finalRow ? 'border-b-2 border-navy' : ''} font-bold`}>
      <td className={`px-6 py-3 text-navy ${finalRow ? 'text-base' : ''}`}>{label}</td>
      <td className={`px-6 py-3 text-right tabular ${isNegative ? 'text-kwred' : 'text-navy'} ${finalRow ? 'text-base' : ''}`}>
        {formatCurrency(value)}
      </td>
      <td className={`px-6 py-3 text-right tabular ${(ytdValue || 0) < 0 ? 'text-kwred' : 'text-navy'} ${finalRow ? 'text-base' : ''}`}>
        {formatCurrency(ytdValue || 0)}
      </td>
      <td className="px-6 py-3 text-right tabular text-muted">{pct}</td>
    </tr>
  );
}
