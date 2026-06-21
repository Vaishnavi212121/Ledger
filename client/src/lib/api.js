const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message = data?.error || `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),

  logActivity: (payload, token) => request('/activities', { method: 'POST', body: payload, token }),
  listActivities: (token, params = '') => request(`/activities${params}`, { token }),
  deleteActivity: (id, token) => request(`/activities/${id}`, { method: 'DELETE', token }),

  getSummary: (token, days = 30) => request(`/insights/summary?days=${days}`, { token }),
  getTrend: (token, weeks = 8) => request(`/insights/trend?weeks=${weeks}`, { token }),

  setGoal: (payload, token) => request('/goals', { method: 'POST', body: payload, token }),
  listGoals: (token) => request('/goals', { token }),

  getEmissionFactors: () => request('/meta/emission-factors'),
};

export default api;
