import { useEffect, useMemo, useState } from 'react';
import { todayISO } from '../utils/formatCurrency.js';

const PAYMENT_METHODS = ['Checking', 'Credit Card', 'Cash', 'Zelle/Venmo'];

const TYPE_LABELS = {
  income: 'Income',
  cost_of_sales: 'Cost of Sales',
  expense: 'Expense',
  other_income: 'Other Income',
  other_expense: 'Other Expense',
};

const TYPE_TO_SECTION_KEY = {
  income: 'income',
  cost_of_sales: 'cost_of_sales',
  expense: 'expense',
  other_income: 'other_income',
  other_expense: 'other_expense',
};

const initialState = () => ({
  date: todayISO(),
  description: '',
  amount: '',
  transaction_type: 'expense',
  mrea_category: '',
  subcategory: '',
  payment_method: 'Credit Card',
  notes: '',
});

export default function TransactionForm({ meta, initial, onSubmit, submitLabel = 'Save Transaction', onCancel, quickAdd = false, onToggleQuickAdd }) {
  const [form, setForm] = useState(() => ({ ...initialState(), ...(initial || {}) }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initial) setForm((f) => ({ ...f, ...initial }));
  }, [initial]);

  const sectionKey = TYPE_TO_SECTION_KEY[form.transaction_type];
  const categories = useMemo(() => {
    if (!meta?.sections) return [];
    return meta.sections[sectionKey]?.categories || [];
  }, [meta, sectionKey]);

  const subHints = meta?.subcategoryHints?.[form.mrea_category] || [];

  // Auto-clear category when type changes if it doesn't belong.
  useEffect(() => {
    if (!categories.length) return;
    const labels = categories.map((c) => c.label);
    if (form.mrea_category && !labels.includes(form.mrea_category)) {
      setForm((f) => ({ ...f, mrea_category: '', subcategory: '' }));
    } else if (!form.mrea_category) {
      setForm((f) => ({ ...f, mrea_category: labels[0] }));
    }
  }, [categories, form.mrea_category]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.description.trim()) return setError('Description is required');
    if (!form.amount || isNaN(Number(form.amount))) return setError('Enter a valid amount');
    if (Number(form.amount) <= 0) return setError('Amount must be positive');
    setSaving(true);
    try {
      await onSubmit({
        ...form,
        amount: Number(form.amount),
      });
      if (quickAdd) {
        // Keep type/category/payment, clear the rest.
        setForm((f) => ({
          ...initialState(),
          transaction_type: f.transaction_type,
          mrea_category: f.mrea_category,
          payment_method: f.payment_method,
          date: f.date,
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
      <div>
        <label className="label">Date</label>
        <input type="date" className="input" value={form.date} onChange={(e) => set('date', e.target.value)} required />
      </div>

      <div>
        <label className="label">Amount</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">$</span>
          <input
            type="number" step="0.01" min="0"
            className="input pl-7 tabular"
            value={form.amount}
            onChange={(e) => set('amount', e.target.value)}
            placeholder="0.00"
            required
          />
        </div>
      </div>

      <div className="md:col-span-2">
        <label className="label">Description</label>
        <input
          type="text" className="input"
          placeholder="e.g. Zillow Premier Agent, Buyer Close - Smith"
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          required
        />
      </div>

      <div>
        <label className="label">Transaction Type</label>
        <select className="select" value={form.transaction_type} onChange={(e) => set('transaction_type', e.target.value)}>
          {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div>
        <label className="label">MREA Category</label>
        <select className="select" value={form.mrea_category} onChange={(e) => set('mrea_category', e.target.value)} required>
          <option value="">Select category…</option>
          {categories.map((c) => <option key={c.key} value={c.label}>{c.label}</option>)}
        </select>
      </div>

      <div>
        <label className="label">Subcategory</label>
        <input
          type="text" className="input" list="subcat-hints"
          value={form.subcategory || ''}
          onChange={(e) => set('subcategory', e.target.value)}
          placeholder={subHints[0] ? `e.g. ${subHints[0]}` : 'Optional'}
        />
        {subHints.length > 0 && (
          <datalist id="subcat-hints">
            {subHints.map((s) => <option key={s} value={s} />)}
          </datalist>
        )}
      </div>

      <div>
        <label className="label">Payment Method</label>
        <select className="select" value={form.payment_method || ''} onChange={(e) => set('payment_method', e.target.value)}>
          {PAYMENT_METHODS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="md:col-span-2">
        <label className="label">Notes</label>
        <textarea className="input" rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} placeholder="Optional" />
      </div>

      {error && (
        <div className="md:col-span-2 px-3 py-2 rounded-md bg-kwred-50 text-kwred text-sm border border-kwred-100">
          {error}
        </div>
      )}

      <div className="md:col-span-2 flex items-center justify-between flex-wrap gap-3">
        {onToggleQuickAdd && (
          <label className="inline-flex items-center gap-2 text-sm text-muted cursor-pointer select-none">
            <input
              type="checkbox" checked={quickAdd}
              onChange={(e) => onToggleQuickAdd(e.target.checked)}
              className="rounded border-gray-300"
            />
            Quick Add (keep form open after saving)
          </label>
        )}
        <div className="flex gap-2 ml-auto">
          {onCancel && (
            <button type="button" className="btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
          )}
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

export { TYPE_LABELS, PAYMENT_METHODS };
