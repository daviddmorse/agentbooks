import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import Spinner from '../components/Spinner.jsx';
import { api } from '../utils/api.js';
import { useToast } from '../components/Toast.jsx';

export default function AddTransaction() {
  const [meta, setMeta] = useState(null);
  const [quickAdd, setQuickAdd] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api.getMeta().then(setMeta).catch((e) => toast.push(e.message, 'error'));
  }, [toast]);

  const onSubmit = async (data) => {
    await api.createTransaction(data);
    toast.push('Transaction saved', 'success');
    if (!quickAdd) navigate('/transactions');
  };

  if (!meta) return <div className="p-8"><Spinner /></div>;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <PageHeader
        title="Add Transaction"
        subtitle="Record income, costs, or expenses from your bank or credit card statement."
      />
      <TransactionForm
        meta={meta}
        onSubmit={onSubmit}
        quickAdd={quickAdd}
        onToggleQuickAdd={setQuickAdd}
        onCancel={() => navigate('/transactions')}
      />
    </div>
  );
}
