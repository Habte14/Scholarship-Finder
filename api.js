/* Shared fetch helper for student and admin apps */
const SFApi = (() => {
  const BASE = 'http://127.0.0.1:3001/api';
  const KEYS = { student: 'sf_token_v1', admin: 'sf_admin_token_v1' };
  let mode = 'student';

  const use = (which) => { mode = which === 'admin' ? 'admin' : 'student'; };
  const token = (which = mode) => localStorage.getItem(KEYS[which] || KEYS.student);
  const setToken = (value, which = mode) => {
    const key = KEYS[which] || KEYS.student;
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  };

  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    const t = token();
    if (t) headers.Authorization = `Bearer ${t}`;
    let res;
    try {
      res = await fetch(BASE + path, { ...options, headers });
    } catch {
      const err = new Error('Cannot reach the API. Keep MySQL running in XAMPP and start it with: node server/index.js');
      err.offline = true;
      throw err;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  return {
    BASE,
    use,
    token,
    setToken,
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body || {}) }),
    put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body || {}) }),
    patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body || {}) }),
    del: (path) => request(path, { method: 'DELETE' }),
    async login(email, password, scope) {
      use(scope === 'admin' ? 'admin' : 'student');
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, scope: scope === 'admin' ? 'admin' : 'student' })
      });
      setToken(data.token, scope === 'admin' ? 'admin' : 'student');
      return data;
    },
    async signup(body) {
      const scope = body.role === 'admin' ? 'admin' : 'student';
      use(scope);
      const data = await request('/auth/signup', { method: 'POST', body: JSON.stringify(body) });
      setToken(data.token, scope);
      return data;
    }
  };
})();
