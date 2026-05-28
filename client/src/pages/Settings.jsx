import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import Spinner from '../components/Spinner.jsx';
import { api } from '../utils/api.js';
import { useToast } from '../components/Toast.jsx';

export default function Settings() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.getSettings().then(setForm).catch((e) => toast.push(e.message, 'error'));
  }, [toast]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateSettings({
        name: form.name,
        brokerage: form.brokerage,
        gci_goal: Number(form.gci_goal) || 0,
        fiscal_year_start: form.fiscal_year_start,
      });
      setForm(updated);
      toast.push('Settings saved', 'success');
    } catch (err) {
      toast.push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="p-8"><Spinner /></div>;

  return (
    <div className="p-8 max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Your agent profile and annual goals."
      />
      <form onSubmit={submit} className="card p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label className="label">Agent Name</label>
          <input
            type="text" className="input"
            value={form.name || ''}
            onChange={(e) => set('name', e.target.value)}
            placeholder="Jane Smith"
          />
        </div>
        <div className="md:col-span-2">
          <label className="label">Brokerage / Market Center</label>
          <input
            type="text" className="input"
            value={form.brokerage || ''}
            onChange={(e) => set('brokerage', e.target.value)}
            placeholder="Keller Williams Arizona Living Realty"
          />
        </div>
        <div>
          <label className="label">Annual GCI Goal</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">$</span>
            <input
              type="number" step="100" min="0"
              className="input pl-7 tabular"
              value={form.gci_goal || ''}
              onChange={(e) => set('gci_goal', e.target.value)}
              placeholder="150000"
            />
          </div>
        </div>
        <div>
          <label className="label">Fiscal Year Start (MM-DD)</label>
          <input
            type="text" className="input tabular"
            value={form.fiscal_year_start || '01-01'}
            onChange={(e) => set('fiscal_year_start', e.target.value)}
            placeholder="01-01"
          />
          <p className="text-xs text-muted mt-1">Defaults to the calendar year.</p>
        </div>

        <div className="md:col-span-2 flex justify-end">
          <button className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
