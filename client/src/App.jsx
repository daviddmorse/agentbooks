import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import TransactionLedger from './pages/TransactionLedger.jsx';
import AddTransaction from './pages/AddTransaction.jsx';
import PLStatement from './pages/PLStatement.jsx';
import UploadStatement from './pages/UploadStatement.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<TransactionLedger />} />
          <Route path="/add" element={<AddTransaction />} />
          <Route path="/upload" element={<UploadStatement />} />
          <Route path="/pl" element={<PLStatement />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
