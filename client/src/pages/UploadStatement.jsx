import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import Spinner from '../components/Spinner.jsx';
import { api } from '../utils/api.js';
import { formatCurrency, formatDate, MONTH_NAMES } from '../utils/formatCurrency.js';
import { useToast } from '../components/Toast.jsx';

const TYPE_LABELS = {
  income: 'Income',
  cost_of_sales: 'Cost of Sales',
  expense: 'Expense',
  other_income: 'Other Income',
  other_expense: 'Other Expense',
};

const CONFIDENCE_BADGE = {
  auto: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  unmatched: 'bg-amber-50 text-amber-700 border-amber-200',
};

const PAYMENT_METHODS = ['Checking', 'Credit Card', 'Cash', 'Zelle/Venmo'];

export default function UploadStatement() {
  const [stage, setStage] = useState('upload'); // upload | parsing | review | saving | done
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [meta, setMeta] = useState(null);
  const [defaultPayment, setDefaultPayment] = useState('Credit Card');
  const [savedCount, setSavedCount] = useState(0);
  const fileInputRef = useRef(null);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api.getMeta().then(setMeta).catch(() => {});
  }, []);

  const handleFile = useCallback(async (f) => {
    if (!f || f.type !== 'application/pdf') {
      toast.push('Please upload a PDF file', 'error');
      return;
    }
    setFile(f);
    setStage('parsing');

    const form = new FormData();
    form.append('file', f);

    try {
      const res = await fetch('/api/upload/parse', { method: 'POST', body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Upload failed (${res.status})`);
      }
      const data = await res.json();
      setResult(data);
      const txRows = data.transactions.map((t, i) => ({
        ...t,
        _id: i,
        payment_method: defaultPayment,
      }));
      setRows(txRows);
      setSelected(new Set(txRows.map((r) => r._id)));
      setStage('review');
    } catch (err) {
      toast.push(err.message, 'error');
      setStage('upload');
    }
  }, [toast, defaultPayment]);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.dataTransfer?.files?.[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const onDragOver = (e) => { e.preventDefault(); e.stopPropagation(); };

  const toggleRow = (id) => {
    setSelected((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === rows.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(rows.map((r) => r._id)));
    }
  };

  const updateRow = (id, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r._id === id ? { ...r, [field]: value } : r))
    );
  };

  const getCategoriesForType = (type) => {
    if (!meta?.sections) return [];
    const sectionKey = type === 'other_expense' ? 'other_expense' : type;
    return meta.sections[sectionKey]?.categories || [];
  };

  const handleSave = async () => {
    const toSave = rows
      .filter((r) => selected.has(r._id) && r.mrea_category)
      .map(({ _id, confidence, ...rest }) => rest);

    if (toSave.length === 0) {
      toast.push('No valid transactions to save. Make sure each row has an MREA category.', 'error');
      return;
    }

    setStage('saving');
    try {
      const res = await fetch('/api/upload/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: toSave }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Save failed');
      }
      const data = await res.json();
      setSavedCount(data.saved);
      setStage('done');
      toast.push(`${data.saved} transactions imported`, 'success');
    } catch (err) {
      toast.push(err.message, 'error');
      setStage('review');
    }
  };

  const unmatchedCount = rows.filter((r) => r.confidence === 'unmatched' && selected.has(r._id)).length;

  // --- Upload stage ---
  if (stage === 'upload') {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <PageHeader
          title="Upload Statement"
          subtitle="Upload a bank or credit card statement PDF. AgentBooks will extract transactions and auto-categorize them into the MREA Chart of Accounts."
        />
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onClick={() => fileInputRef.current?.click()}
          className="card border-2 border-dashed border-gray-300 hover:border-kwred cursor-pointer transition-colors p-16 text-center"
        >
          <div className="mx-auto w-16 h-16 rounded-full bg-kwred-50 flex items-center justify-center mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#CC0000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <line x1="9" y1="15" x2="12" y2="12" />
              <line x1="15" y1="15" x2="12" y2="12" />
            </svg>
          </div>
          <div className="text-lg font-semibold text-navy">Drop your PDF statement here</div>
          <div className="text-sm text-muted mt-1">or click to browse files</div>
          <div className="text-xs text-muted mt-4">Supported: bank statements, credit card statements (PDF up to 20MB)</div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>

        <div className="card p-5 mt-5">
          <h3 className="font-semibold text-navy mb-3">How it works</h3>
          <ol className="text-sm text-muted space-y-2 list-decimal list-inside">
            <li>Upload a PDF of your bank or credit card statement</li>
            <li>AgentBooks extracts dates, descriptions, and amounts from each transaction</li>
            <li>Transactions are auto-categorized into MREA categories using keyword matching (e.g. "Zillow" → Lead Generation)</li>
            <li>Review the results, fix any categories that need correction, and save to your ledger</li>
          </ol>
        </div>
      </div>
    );
  }

  // --- Parsing stage ---
  if (stage === 'parsing') {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <PageHeader title="Upload Statement" />
        <div className="card p-12 text-center">
          <Spinner label={`Parsing ${file?.name || 'PDF'}…`} />
          <p className="text-sm text-muted mt-2">Extracting transactions from your statement</p>
        </div>
      </div>
    );
  }

  // --- Done stage ---
  if (stage === 'done') {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <PageHeader title="Upload Statement" />
        <div className="card p-12 text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-navy">{savedCount} transactions imported</h2>
          <p className="text-sm text-muted mt-2">from {file?.name}</p>
          <div className="flex gap-3 justify-center mt-6">
            <button className="btn-ghost" onClick={() => { setStage('upload'); setFile(null); setResult(null); setRows([]); }}>
              Upload another
            </button>
            <button className="btn-primary" onClick={() => navigate('/transactions')}>
              View transactions
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Review stage ---
  return (
    <div className="p-8">
      <PageHeader
        title="Review Imported Transactions"
        subtitle={`${result?.transactionCount || 0} transactions found in ${file?.name || 'PDF'} (${result?.pageCount || 0} pages)`}
        actions={
          <div className="flex gap-2 items-center">
            <button className="btn-ghost" onClick={() => { setStage('upload'); setFile(null); setResult(null); setRows([]); }}>
              Start over
            </button>
            <button className="btn-primary" onClick={handleSave} disabled={stage === 'saving' || selected.size === 0}>
              {stage === 'saving' ? 'Saving…' : `Import ${selected.size} transaction${selected.size === 1 ? '' : 's'}`}
            </button>
          </div>
        }
      />

      {unmatchedCount > 0 && (
        <div className="card p-4 mb-4 bg-amber-50 border-amber-200 flex items-start gap-3">
          <span className="text-amber-600 text-lg mt-0.5">⚠</span>
          <div>
            <div className="font-medium text-amber-800">
              {unmatchedCount} transaction{unmatchedCount === 1 ? '' : 's'} could not be auto-categorized
            </div>
            <div className="text-sm text-amber-700 mt-0.5">
              Set a Type and MREA Category for each highlighted row before importing, or uncheck them to skip.
            </div>
          </div>
        </div>
      )}

      <div className="card p-3 mb-4 flex flex-wrap items-center gap-4">
        <div>
          <label className="label">Default Payment Method</label>
          <select
            className="select w-40"
            value={defaultPayment}
            onChange={(e) => {
              const val = e.target.value;
              setDefaultPayment(val);
              setRows((prev) => prev.map((r) => ({ ...r, payment_method: val })));
            }}
          >
            {PAYMENT_METHODS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="ml-auto text-sm text-muted">
          {selected.size} of {rows.length} selected
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-50/60 border-b border-gray-200">
            <tr className="text-navy-300 uppercase text-xs">
              <th className="px-3 py-3">
                <input type="checkbox" checked={selected.size === rows.length} onChange={toggleAll} className="rounded" />
              </th>
              <th className="px-3 py-3 text-left">Date</th>
              <th className="px-3 py-3 text-left">Description</th>
              <th className="px-3 py-3 text-right">Amount</th>
              <th className="px-3 py-3 text-left">Match</th>
              <th className="px-3 py-3 text-left min-w-[140px]">Type</th>
              <th className="px-3 py-3 text-left min-w-[170px]">MREA Category</th>
              <th className="px-3 py-3 text-left">Subcategory</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => {
              const isSelected = selected.has(r._id);
              const isUnmatched = r.confidence === 'unmatched';
              const cats = getCategoriesForType(r.transaction_type);
              return (
                <tr
                  key={r._id}
                  className={[
                    idx % 2 ? 'bg-gray-50/40' : '',
                    isUnmatched && isSelected ? 'bg-amber-50/50' : '',
                    !isSelected ? 'opacity-40' : '',
                  ].join(' ')}
                >
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={isSelected} onChange={() => toggleRow(r._id)} className="rounded" />
                  </td>
                  <td className="px-3 py-2 tabular whitespace-nowrap">{formatDate(r.date)}</td>
                  <td className="px-3 py-2 max-w-[260px]">
                    <div className="truncate font-medium text-navy" title={r.description}>{r.description}</div>
                  </td>
                  <td className="px-3 py-2 text-right tabular font-medium">{formatCurrency(r.amount)}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded text-xs border ${CONFIDENCE_BADGE[r.confidence] || ''}`}>
                      {r.confidence === 'auto' ? 'Auto' : 'Review'}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="select text-xs py-1"
                      value={r.transaction_type}
                      onChange={(e) => {
                        updateRow(r._id, 'transaction_type', e.target.value);
                        updateRow(r._id, 'mrea_category', '');
                      }}
                    >
                      {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className={`select text-xs py-1 ${!r.mrea_category && isSelected ? 'border-amber-400 bg-amber-50' : ''}`}
                      value={r.mrea_category}
                      onChange={(e) => updateRow(r._id, 'mrea_category', e.target.value)}
                    >
                      <option value="">Select…</option>
                      {cats.map((c) => <option key={c.key} value={c.label}>{c.label}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text" className="input text-xs py-1"
                      value={r.subcategory || ''}
                      onChange={(e) => updateRow(r._id, 'subcategory', e.target.value)}
                      placeholder="Optional"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="p-12 text-center text-muted">
            No transactions were found in this PDF. Try a different statement format.
          </div>
        )}
      </div>
    </div>
  );
}
