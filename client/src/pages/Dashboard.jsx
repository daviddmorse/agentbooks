import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import PageHeader from '../components/PageHeader.jsx';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../utils/api.js';
import { formatCurrency, formatDate, formatPct } from '../utils/formatCurrency.js';
import { useToast } from '../components/Toast.jsx';

const DONUT_COLORS = ['#0F2137', '#CC0000', '#1E40AF', '#16A34A', '#EA580C', '#7C3AED', '#0891B2', '#DB2777', '#65A30D', '#B45309', '#475569'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    api.getDashboard(year)
      .then(setData)
      .catch((e) => toast.push(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [year, toast]);

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return [y, y - 1, y - 2];
  }, []);

  if (loading || !data) return <div className="p-8"><Spinner /></div>;

  const { ytd, goal, monthly, expenseBreakdown, recent } = data;
  const goalPct = goal ? Math.min(100, (ytd.gci / goal) * 100) : 0;

  return (
    <div className="p-8">
      <PageHeader
        title="Dashboard"
        subtitle={`Snapshot of your business — Year ${year}`}
        actions={
          <select className="select w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard label="Total GCI (YTD)" value={ytd.gci} accent="income" />
        <SummaryCard label="Gross Profit"     value={ytd.gross_profit}    pct={formatPct(ytd.gross_profit,    ytd.gci)} />
        <SummaryCard label="Business Profit"  value={ytd.business_profit} pct={formatPct(ytd.business_profit, ytd.gci)} />
        <SummaryCard label="Net Income"       value={ytd.net_income}      pct={formatPct(ytd.net_income,      ytd.gci)} accent={ytd.net_income < 0 ? 'danger' : 'primary'} />
      </div>

      {goal > 0 && (
        <div className="card p-5 mb-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-sm text-muted">Annual GCI Goal</div>
              <div className="text-lg font-semibold text-navy">{formatCurrency(ytd.gci)} <span className="text-muted font-normal">of {formatCurrency(goal)}</span></div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-kwred tabular">{goalPct.toFixed(1)}%</div>
              <div className="text-xs text-muted">to goal</div>
            </div>
          </div>
          <div className="h-2 bg-gray-100 rounded overflow-hidden">
            <div className="h-full bg-kwred" style={{ width: `${goalPct}%` }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-navy">Monthly GCI vs Costs</h3>
            <div className="text-xs text-muted flex gap-3">
              <LegendDot color="#16A34A" label="GCI" />
              <LegendDot color="#EA580C" label="Cost of Sales" />
              <LegendDot color="#0F2137" label="Expenses" />
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" stroke="#6B7280" fontSize={12} />
              <YAxis stroke="#6B7280" fontSize={12} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
              <Tooltip
                formatter={(v) => formatCurrency(v)}
                contentStyle={{ borderRadius: 8, border: '1px solid #E5E7EB', fontSize: 12 }}
              />
              <Bar dataKey="gci"           fill="#16A34A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="cost_of_sales" fill="#EA580C" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses"      fill="#0F2137" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-navy mb-3">Expense Breakdown (YTD)</h3>
          {expenseBreakdown.length === 0 ? (
            <EmptyState title="No expenses yet" message="Add expense transactions to see this chart." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={expenseBreakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {expenseBreakdown.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ borderRadius: 8, border: '1px solid #E5E7EB', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-navy">Recent Transactions</h3>
          <Link to="/transactions" className="text-sm text-kwred hover:underline">View all →</Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            message="Add your first transaction to start tracking."
            action={<Link to="/add" className="btn-primary">+ Add Transaction</Link>}
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-navy-300 uppercase text-xs border-b border-gray-200">
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Description</th>
                <th className="text-left py-2">Category</th>
                <th className="text-right py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((t) => {
                const isIncome = t.transaction_type === 'income' || t.transaction_type === 'other_income';
                return (
                  <tr key={t.id} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 tabular text-muted">{formatDate(t.date)}</td>
                    <td className="py-2 font-medium text-navy">{t.description}</td>
                    <td className="py-2 text-muted">{t.mrea_category}</td>
                    <td className={`py-2 text-right tabular font-medium ${isIncome ? 'text-income' : t.transaction_type === 'cost_of_sales' ? 'text-cost' : 'text-navy'}`}>
                      {formatCurrency(t.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, pct, accent = 'primary' }) {
  const accentClass = {
    primary: 'text-navy',
    income:  'text-income',
    danger:  'text-kwred',
  }[accent];
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-wider text-navy-300 font-semibold">{label}</div>
      <div className={`mt-2 text-2xl font-bold tabular ${accentClass}`}>{formatCurrency(value)}</div>
      {pct != null && <div className="text-xs text-muted mt-1">{pct} of GCI</div>}
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}
