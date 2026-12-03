/**
 * Centralized Frontend REST API Configuration (Phase 1)
 * Automatically resolves backend API URL across localhost, GitHub Codespaces forwarded ports,
 * or explicit user override without hardcoding any environment secrets.
 */
window.SCApi = (function () {
  const STORAGE_KEY_URL = 'sc_api_base_url';
  const STORAGE_KEY_TOKEN = 'sc_auth_token';

  function detectDefaultBaseUrl() {
    if (window.__SC_CONFIG__ && window.__SC_CONFIG__.API_BASE_URL) {
      return String(window.__SC_CONFIG__.API_BASE_URL).replace(/\/+$/, '');
    }

    const stored = (localStorage.getItem(STORAGE_KEY_URL) || '').trim();
    if (stored) {
      return stored.replace(/\/+$/, '');
    }

    const loc = window.location || {};
    const hostname = loc.hostname || '';
    const protocol = loc.protocol || 'http:';

    // Auto-map GitHub Codespaces preview URLs (e.g. name-5500.app.github.dev -> name-3000.app.github.dev/api)
    const csMatch = /^(.+)-(\d+)\.app\.github\.dev$/i.exec(hostname);
    if (csMatch) {
      return `${protocol}//${csMatch[1]}-3000.app.github.dev/api`;
    }

    return 'http://localhost:3000/api';
  }

  function getBaseUrl() {
    return detectDefaultBaseUrl();
  }

  function setBaseUrl(url) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (!clean) {
      localStorage.removeItem(STORAGE_KEY_URL);
      return detectDefaultBaseUrl();
    }
    localStorage.setItem(STORAGE_KEY_URL, clean);
    return clean;
  }

  function setAccessToken(token) {
    const clean = String(token || '').trim();
    if (!clean) localStorage.removeItem(STORAGE_KEY_TOKEN);
    else localStorage.setItem(STORAGE_KEY_TOKEN, clean);
  }

  function getAccessToken() {
    return (localStorage.getItem(STORAGE_KEY_TOKEN) || '').trim();
  }

  async function request(path, options = {}) {
    const base = getBaseUrl();
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${base}${cleanPath}`;

    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    const token = getAccessToken();
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const msg = payload?.error?.message || payload?.message || `HTTP ${response.status}`;
      const err = new Error(msg);
      err.status = response.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  }

  async function checkHealth() {
    const base = getBaseUrl();
    const url = `${base}/health`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });
    const payload = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      url,
      payload
    };
  }

  return {
    getBaseUrl,
    setBaseUrl,
    setAccessToken,
    getAccessToken,
    request,
    checkHealth
  };
})();
