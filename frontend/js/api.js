// js/api.js
const API_BASE = 'http://localhost:5000/api';

const DEFAULT_CATEGORIES = [
  'Food & Dining',
  'Transport',
  'Housing',
  'Subscriptions',
  'Shopping',
  'Utilities',
  'Health',
  'Other',
];

function getPreferences() {
  try {
    return JSON.parse(localStorage.getItem('finpulse_prefs') || '{}');
  } catch (_) {
    return {};
  }
}

function savePreferences(next) {
  const merged = { ...getPreferences(), ...next };
  localStorage.setItem('finpulse_prefs', JSON.stringify(merged));
  applyPreferences(merged);
  return merged;
}

function applyPreferences(prefs = getPreferences()) {
  document.documentElement.classList.toggle('dark-theme', Boolean(prefs.darkTheme));
  document.documentElement.classList.toggle('high-contrast', Boolean(prefs.highContrast));
  document.documentElement.classList.toggle('reduce-motion', Boolean(prefs.reduceMotion));
}

applyPreferences();

function getUserProfile() {
  try {
    return JSON.parse(localStorage.getItem('finpulse_profile') || '{}');
  } catch (_) {
    return {};
  }
}

function saveUserProfile(profile) {
  const cleanName = String(profile?.name || '').trim();
  const next = {
    ...getUserProfile(),
    ...(profile || {}),
    name: cleanName,
  };
  localStorage.setItem('finpulse_profile', JSON.stringify(next));
  return next;
}

function getAllCategories() {
  const prefs = getPreferences();
  const custom = Array.isArray(prefs.customCategories) ? prefs.customCategories : [];
  return [...new Set([...DEFAULT_CATEGORIES, ...custom])];
}

// Inject live Theme Switcher into sidebar on every page
document.addEventListener('DOMContentLoaded', () => {
  const foot = document.querySelector('.sidebar-foot');
  if (!foot) return;

  const isDark = Boolean(getPreferences().darkTheme);
  foot.innerHTML = `
    <button id="theme-toggle-btn" type="button" style="
      width:100%; margin-bottom:14px; padding:8px 10px;
      background:rgba(255,255,255,0.08); color:#eaf6ef;
      border:1px solid rgba(234,246,239,0.18); border-radius:5px;
      font-family:inherit; font-size:12.5px; cursor:pointer; text-align:left;
      display:flex; align-items:center; justify-content:space-between;">
      <span id="theme-label">${isDark ? '☀ Light theme' : '☾ Dark theme'}</span>
      <span style="font-size:11px; opacity:0.7">Switch</span>
    </button>
    <div>FinPulse Live<br>MongoDB + ML · v1.0</div>
  `;

  const btn = document.getElementById('theme-toggle-btn');
  const lbl = document.getElementById('theme-label');
  btn.addEventListener('click', () => {
    const updated = savePreferences({ darkTheme: !getPreferences().darkTheme });
    lbl.textContent = updated.darkTheme ? '☀ Light theme' : '☾ Dark theme';
  });
});

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

const FinAPI = {
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/transactions${qs ? `?${qs}` : ''}`);
  },
  createTransaction: (payload) =>
    apiRequest('/transactions', { method: 'POST', body: JSON.stringify(payload) }),
  deleteTransaction: (id) =>
    apiRequest(`/transactions/${id}`, { method: 'DELETE' }),

  getGoals: () => apiRequest('/goals'),
  createGoal: (payload) =>
    apiRequest('/goals', { method: 'POST', body: JSON.stringify(payload) }),
  contributeGoal: (id, amount) =>
    apiRequest(`/goals/${id}/contribute`, {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    }),
  deleteGoal: (id) => apiRequest(`/goals/${id}`, { method: 'DELETE' }),

  runWhatIf: (payload) =>
    apiRequest('/what-if', { method: 'POST', body: JSON.stringify(payload) }),
};

function formatINR(num) {
  const val = Math.round(Number(num) || 0);
  return '₹' + Math.abs(val).toLocaleString('en-IN');
}

function formatShortDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatMonthYear(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}