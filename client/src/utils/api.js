// Thin wrapper around fetch — proxy in vite.config.js routes /api → :4000.
async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch (_) {}
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null && v !== '')
    ).toString();
    return request(`/api/transactions${qs ? '?' + qs : ''}`);
  },
  createTransaction: (data) =>
    request('/api/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id, data) =>
    request(`/api/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransaction: (id) =>
    request(`/api/transactions/${id}`, { method: 'DELETE' }),
  getPL: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null && v !== '')
    ).toString();
    return request(`/api/pl${qs ? '?' + qs : ''}`);
  },
  getDashboard: (year) => request(`/api/dashboard${year ? '?year=' + year : ''}`),
  getSettings: () => request('/api/settings'),
  updateSettings: (data) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getMeta: () => request('/api/meta'),
  excelExportUrl: (year) => `/api/export/excel?year=${year}`,
  pdfExportUrl: (year, month) =>
    `/api/export/pdf?year=${year}${month ? '&month=' + month : ''}`,
};
