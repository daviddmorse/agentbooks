import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import TransactionForm, { TYPE_LABELS } from '../components/TransactionForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Spinner from '../components/Spinner.jsx';
import { api } from '../utils/api.js';
import { formatCurrency, formatDate, MONTH_NAMES } from '../utils/formatCurrency.js';
import { useToast } from '../components/Toast.jsx';

const TYPE_COLORS = {
  income:         'bg-emerald-50 text-emerald-700 border-emerald-200',
  cost_of_sales:  'bg-orange-50 text-orange-700 border-orange-200',
  expense:        'bg-slate-100 text-slate-700 border-slate-200',
  other_income:   'bg-emerald-50 text-emerald-700 border-emerald-200',
  other_expense:  'bg-slate-100 text-slate-700 border-slate-200',
};

export default function TransactionLedger() {
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    month: '',
    type: '',
    search: '',
  });
  const [sort, setSort] = useState({ field: 'date', dir: 'desc' });
  const [editing, setEditing] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.year) params.year = filters.year;
      if (filters.month) params.month = filters.month;
      if (filters.type) params.type = filters.type;
      if (filters.search) params.search = filters.search;
      const rows = await api.getTransactions(params);
      setTransactions(rows);
    } catch (e) {
      toast.push(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getMeta().then(setMeta);
  }, []);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters]);

  const sorted = useMemo(() => {
    const copy = [...transactions];
    copy.sort((a, b) => {
      const mult = sort.dir === 'asc' ? 1 : -1;
      if (sort.field === 'amount') return (a.amount - b.amount) * mult;
      return a.date.localeCompare(b.date) * mult;
    });
    return copy;
  }, [transactions, sort]);

  const totals = useMemo(() => {
    const totals = { income: 0, cost_of_sales: 0, expense: 0, other_income: 0, other_expense: 0 };
    for (const t of transactions) totals[t.transaction_type] = (totals[t.transaction_type] || 0) + t.amount;
    return totals;
  }, [transactions]);

  const toggleSort = (field) => {
    setSort((s) => s.field === field ? { field, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { field, dir: 'desc' });
  };

  const onDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    try {
      await api.deleteTransaction(id);
      toast.push('Transaction deleted', 'success');
      load();
    } catch (e) { toast.push(e.message, 'error'); }
  };

  const onSaveEdit = async (data) => {
    await api.updateTransaction(editing.id, data);
    toast.push('Transaction updated', 'success');
    setEditing(null);
    load();
  };

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return [y, y - 1, y - 2];
  }, []);

  return (
    <div className="p-8">
      <PageHeader
        title="Transactions"
        subtitle={`${transactions.length} transaction${transactions.length === 1 ? '' : 's'} for the current filter`}
        actions={
          <button className="btn-primary" onClick={() => navigate('/add')}>
            <span>+</span> Add Transaction
          </button>
        }
      />

      <div className="card p-4 mb-5 flex flex-wrap items-end gap-3">
        <div className="flex flex-col">
          <label className="label">Year</label>
          <select className="select w-28" value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="label">Month</label>
          <select className="select w-40" value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}>
            <option value="">All months</option>
            {MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="label">Type</label>
          <select className="select w-44" value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
            <option value="">All types</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="flex flex-col flex-1 min-w-[12rem]">
          <label className="label">Search</label>
          <input
            type="text" className="input"
            placeholder="Description, subcategory, notes…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
        <button
          className="btn-ghost"
          onClick={() => setFilters({ year: new Date().getFullYear(), month: '', type: '', search: '' })}
        >
          Reset
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <Spinner /> : transactions.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            message="Add your first transaction to start tracking your P&L."
            action={<button className="btn-primary" onClick={() => navigate('/add')}>+ Add Transaction</button>}
          />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50/60 border-b border-gray-200">
              <tr className="text-navy-300 uppercase text-xs">
                <th onClick={() => toggleSort('date')} className="px-4 py-3 text-left cursor-pointer select-none">
                  Date {sort.field === 'date' && (sort.dir === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Subcategory</th>
                <th onClick={() => toggleSort('amount')} className="px-4 py-3 text-right cursor-pointer select-none">
                  Amount {sort.field === 'amount' && (sort.dir === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Payment</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((t, idx) => (
                <tr key={t.id} className={idx % 2 ? 'bg-gray-50/40' : ''}>
                  <td className="px-4 py-3 whitespace-nowrap tabular">{formatDate(t.date)}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-navy">{t.description}</div>
                    {t.notes && <div className="text-xs text-muted mt-0.5">{t.notes}</div>}
                  </td>
                  <td className="px-4 py-3">{t.mrea_category}</td>
                  <td className="px-4 py-3 text-muted">{t.subcategory || '—'}</td>
                  <td className="px-4 py-3 text-right tabular font-medium">
                    <span className={t.transaction_type === 'income' || t.transaction_type === 'other_income' ? 'text-income' : t.transaction_type === 'cost_of_sales' ? 'text-cost' : 'text-navy'}>
                      {formatCurrency(t.amount)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs border ${TYPE_COLORS[t.transaction_type] || ''}`}>
                      {TYPE_LABELS[t.transaction_type] || t.transaction_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">{t.payment_method || '—'}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button className="text-navy hover:underline text-xs mr-3" onClick={() => setEditing(t)}>Edit</button>
                    <button className="text-kwred hover:underline text-xs" onClick={() => onDelete(t.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 border-t border-gray-200">
              <tr className="text-xs text-muted">
                <td className="px-4 py-3" colSpan={4}>Filter totals</td>
                <td className="px-4 py-3 text-right tabular font-semibold text-navy">
                  Income: {formatCurrency(totals.income + totals.other_income)} · Costs: {formatCurrency(totals.cost_of_sales + totals.expense + totals.other_expense)}
                </td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {editing && meta && (
        <div className="fixed inset-0 bg-navy/40 flex items-center justify-center p-4 z-40 overflow-y-auto">
          <div className="bg-white rounded-lg w-full max-w-3xl shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-navy">Edit Transaction</h3>
              <button className="text-muted hover:text-navy" onClick={() => setEditing(null)}>✕</button>
            </div>
            <div className="p-6">
              <TransactionForm
                meta={meta}
                initial={editing}
                onSubmit={onSaveEdit}
                submitLabel="Save Changes"
                onCancel={() => setEditing(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
