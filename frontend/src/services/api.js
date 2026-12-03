const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || err.message || message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  getHealth: () => request('/api/health'),
  getDashboardStats: () => request('/api/dashboard/stats'),

  getTransactions: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.payment_method && params.payment_method !== 'All')
      qs.set('payment_method', params.payment_method);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/transactions${query}`);
  },
  getTransaction: (txId) => request(`/api/transactions/${encodeURIComponent(txId)}`),

  getDisputes: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/disputes${query}`);
  },
  getDisputeDetail: (disputeId) =>
    request(`/api/disputes/${encodeURIComponent(disputeId)}`),
  resolveDispute: (payload) =>
    request('/api/resolve-dispute', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateDisputeStatus: (disputeId, status) =>
    request(`/api/disputes/${encodeURIComponent(disputeId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getDisputePdfUrl: (disputeId) =>
    `${API_BASE}/api/disputes/${encodeURIComponent(disputeId)}/pdf`,

  sendChatMessage: (message, disputeId = null) =>
    request('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, dispute_id: disputeId }),
    }),

  getMcpTools: () => request('/api/mcp/tools'),
  getMcpActivity: (limit = 25) => request(`/api/mcp/activity?limit=${limit}`),
  getSettingsStatus: () => request('/api/settings/status'),
};

export function formatINR(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}
