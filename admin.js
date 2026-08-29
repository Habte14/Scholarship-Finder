/* ScholarshipFinder — admin frontend (separate from the student app) */
document.addEventListener('DOMContentLoaded', () => {
  const STAFF_KEY = 'sf_admin_v1';
  const root = document.getElementById('adminApp');

  const loadStaff = () => {
    try { return JSON.parse(localStorage.getItem(STAFF_KEY) || 'null'); }
    catch { return null; }
  };
  const saveStaff = (staff) => localStorage.setItem(STAFF_KEY, JSON.stringify(staff));

  let section = 'overview';
  let editing = null;
  let awardQuery = '';
  let cache = { scholarships: [], users: [], applications: [], stats: {}, importSource: 'open', importItems: [], importMeta: null };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtDeadline(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  async function refreshData() {
    SFApi.use('admin');
    cache.stats = await SFApi.get('/admin/stats');
    cache.users = await SFApi.get('/admin/users');
    cache.applications = await SFApi.get('/admin/applications');
    const list = await SFApi.get('/admin/scholarships');
    SF.applyCatalog(list);
    cache.scholarships = SF.SCHOLARSHIPS;
  }

  function loginView() {
    root.innerHTML = `
      <div class="admin-login">
        <div class="admin-login-card">
          <div class="admin-kicker">Staff only</div>
          <div style="margin-bottom:14px">${SF.brandMark ? SF.brandMark() : ''}</div>
          <div id="adminAuthRoot">
            <h1>Admin frontend</h1>
            <p>Separate console from the student app. Catalogue edits you save here appear on the student site.</p>
            <form id="adminLogin" class="auth-form">
              <div class="form-group"><label class="form-label">Work email</label><input class="form-control" type="email" required placeholder="admin@scholarshipfinder.app"></div>
              <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" required minlength="6" placeholder="admin123"></div>
              <div class="forgot-row"><button type="button" class="forgot-link" id="adminForgot">Forgot password?</button></div>
              <button class="btn btn-gold w-100" type="submit">Enter admin</button>
              <button class="btn btn-outline w-100" type="button" id="demoAdmin">Continue as demo admin</button>
            </form>
            <p class="admin-hint">Demo: admin@scholarshipfinder.app · admin123. After a reset, use the new password. Students use index.html.</p>
          </div>
        </div>
      </div>`;
    document.getElementById('adminLogin').onsubmit = async (e) => {
      e.preventDefault();
      const email = e.target.querySelector('input[type="email"]').value.trim().toLowerCase();
      const pass = e.target.querySelector('input[type="password"]').value;
      const res = await SF.checkLogin('admin', email, pass);
      if (res.ok) {
        saveStaff({ firstName: res.account.firstName, lastName: res.account.lastName, email: res.account.email, role: 'admin' });
        SF.showToast(`Welcome back, ${res.account.firstName}`, 'success');
        render();
        return;
      }
      if (res.reason && res.reason.includes('No account') && pass.length >= 6) {
        try {
          const created = await SF.registerAccount('admin', { email, password: pass, firstName: 'Staff', lastName: email.split('@')[0], role: 'admin' });
          saveStaff({ firstName: created.firstName, lastName: created.lastName, email: created.email, role: 'admin' });
          SF.showToast('Staff account created', 'success');
          render();
          return;
        } catch (err) {
          SF.showToast(err.message, 'error');
          return;
        }
      }
      SF.showToast(res.reason, 'error');
    };
    document.getElementById('demoAdmin').onclick = enterDemo;
    document.getElementById('adminForgot').onclick = () => {
      SF.renderPasswordReset(document.getElementById('adminAuthRoot'), 'admin', loginView);
    };
  }

  async function enterDemo() {
    const res = await SF.checkLogin('admin', 'admin@scholarshipfinder.app', 'admin123');
    if (!res.ok) {
      SF.showToast(res.reason, 'error');
      return;
    }
    saveStaff({ firstName: res.account.firstName, lastName: res.account.lastName, email: res.account.email, role: 'admin' });
    SF.showToast('Signed in as demo admin', 'success');
    render();
  }

  function layout(staff, body) {
    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-side">
          <div class="admin-brand">
            ${SF.brandMark ? SF.brandMark() : '<img class="brand-mark" src="logo-mark.svg" alt="" width="40" height="40">'}
            <div>Scholarship<span style="color:#E4C35A">Finder</span><small>Admin frontend</small></div>
          </div>
          <nav class="admin-nav">
            <button data-sec="overview" class="${section === 'overview' ? 'active' : ''}">Overview</button>
            <button data-sec="scholarships" class="${section === 'scholarships' ? 'active' : ''}">Scholarships</button>
            <button data-sec="students" class="${section === 'students' ? 'active' : ''}">Students</button>
            <button data-sec="applications" class="${section === 'applications' ? 'active' : ''}">Applications</button>
            <button data-sec="import" class="${section === 'import' ? 'active' : ''}">Import</button>
            <button data-sec="settings" class="${section === 'settings' ? 'active' : ''}">Settings</button>
          </nav>
          <div class="admin-staff">${staff.firstName} ${staff.lastName}<br>${staff.email}</div>
          <a class="btn btn-ghost btn-sm" href="index.html" style="color:#E8E2D6">View student site</a>
          <button class="btn btn-outline btn-sm" id="adminOut">Sign out</button>
        </aside>
        <main class="admin-main">${body}</main>
      </div>`;
    root.querySelectorAll('[data-sec]').forEach((b) => b.onclick = () => { section = b.dataset.sec; editing = null; render(); });
    document.getElementById('adminOut').onclick = () => {
      localStorage.removeItem(STAFF_KEY);
      SFApi.setToken(null, 'admin');
      section = 'overview';
      loginView();
    };
  }

  function overviewBody() {
    const list = cache.scholarships;
    const stats = cache.stats;
    const featured = stats.featured ?? list.filter((s) => s.featured).length;
    const soon = stats.soon ?? list.filter((s) => SF.daysLeft(s.deadlineISO) > 0 && SF.daysLeft(s.deadlineISO) <= 60).length;
    const users = cache.users;
    const apps = cache.applications;
    return `
      <div class="admin-top"><div><div class="admin-kicker">Console</div><h1>Overview</h1></div></div>
      <div class="admin-stats">
        <div class="admin-stat"><span>Awards live</span><b>${stats.awards ?? list.length}</b></div>
        <div class="admin-stat"><span>Featured</span><b>${featured}</b></div>
        <div class="admin-stat"><span>Closing in 60 days</span><b>${soon}</b></div>
        <div class="admin-stat"><span>Students on file</span><b>${stats.students ?? users.length}</b></div>
      </div>
      <div class="admin-panel">
        <h3 style="margin-bottom:10px">Recent application activity</h3>
        <table class="admin-table">
          <thead><tr><th>Student</th><th>Award</th><th>Status</th><th>Progress</th></tr></thead>
          <tbody>${apps.slice(0, 6).map((a) => `<tr><td>${a.student}</td><td>${a.title}</td><td><span class="badge badge-primary">${a.status}</span></td><td>${a.progress}%</td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">No applications yet.</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function scholarshipForm(s = {}) {
    const countries = SF.COUNTRIES.map((c) => `<option value="${c.id}" ${s.country === c.id ? 'selected' : ''}>${c.label}</option>`).join('');
    const fields = SF.FIELDS.map((f) => `<option value="${f.id}" ${s.field === f.id ? 'selected' : ''}>${f.label}</option>`).join('');
    return `
      <form class="admin-form admin-panel" id="awardForm">
        <div class="form-group full"><label class="form-label">Title</label><input class="form-control" name="title" required value="${esc(s.title || '')}"></div>
        <div class="form-group"><label class="form-label">Organization</label><input class="form-control" name="org" required value="${esc(s.org || '')}"></div>
        <div class="form-group"><label class="form-label">Icon</label><input class="form-control" name="icon" value="${esc(s.icon || '🎓')}"></div>
        <div class="form-group"><label class="form-label">Country</label><select class="form-control" name="country">${countries}</select></div>
        <div class="form-group"><label class="form-label">Degree</label>
          <select class="form-control" name="degree">
            ${[['bachelor', "Bachelor's"], ['master', "Master's"], ['phd', 'PhD'], ['postdoc', 'Postdoc']].map(([id, l]) => `<option value="${id}" ${s.degree === id ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label class="form-label">Field</label><select class="form-control" name="field">${fields}</select></div>
        <div class="form-group"><label class="form-label">Funding</label>
          <select class="form-control" name="funding">
            <option value="full" ${s.funding === 'full' ? 'selected' : ''}>Fully funded</option>
            <option value="partial" ${s.funding === 'partial' ? 'selected' : ''}>Partial</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">Amount label</label><input class="form-control" name="amount" required value="${esc(s.amount || '')}"></div>
        <div class="form-group"><label class="form-label">Amount value (number)</label><input class="form-control" name="amountValue" type="number" value="${s.amountValue || 0}"></div>
        <div class="form-group"><label class="form-label">Deadline</label><input class="form-control" name="deadlineISO" type="date" required value="${esc(s.deadlineISO || '')}"></div>
        <div class="form-group"><label class="form-label">Duration</label><input class="form-control" name="duration" value="${esc(s.duration || '')}"></div>
        <div class="form-group"><label class="form-label">Language</label><input class="form-control" name="language" value="${esc(s.language || 'English')}"></div>
        <div class="form-group"><label class="form-label">Selectivity</label><input class="form-control" name="acceptance" value="${esc(s.acceptance || 'Competitive')}"></div>
        <div class="form-group full">
          <label class="form-label">Application portal link</label>
          <input class="form-control" name="applyUrl" type="text" required placeholder="https://official-site.org/apply" value="${esc(s.applyUrl || '')}">
          <small class="text-muted">Students use this button to open the official application portal.</small>
        </div>
        <div class="form-group full"><label class="form-label">Overview</label><textarea class="form-control" name="overview" rows="3">${esc(s.overview || '')}</textarea></div>
        <div class="form-group"><label class="form-label">Who it is for</label><input class="form-control" name="whoFor" value="${esc(s.whoFor || '')}"></div>
        <div class="form-group"><label class="form-label">Where</label><input class="form-control" name="where" value="${esc(s.where || '')}"></div>
        <div class="form-group full"><label class="form-label">Highlight</label><input class="form-control" name="highlight" value="${esc(s.highlight || '')}"></div>
        <label class="checkbox-label full"><input type="checkbox" name="featured" ${s.featured ? 'checked' : ''}> Featured on the student landing page</label>
        <div class="full" style="display:flex;gap:8px">
          <button class="btn btn-gold" type="submit">${s.id ? 'Save changes' : 'Publish award'}</button>
          <button class="btn btn-ghost" type="button" id="cancelEdit">Cancel</button>
        </div>
      </form>`;
  }

  function scholarshipsBody() {
    const q = awardQuery.toLowerCase();
    const list = cache.scholarships
      .filter((s) => !q || `${s.title} ${s.org}`.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => Number(b.id) - Number(a.id));
    if (editing !== null) {
      const current = editing === 'new' ? {} : cache.scholarships.find((s) => Number(s.id) === Number(editing)) || {};
      return `<div class="admin-top"><div><div class="admin-kicker">Catalogue</div><h1>${editing === 'new' ? 'New award' : 'Edit award'}</h1></div></div>${scholarshipForm(current)}`;
    }
    return `
      <div class="admin-top">
        <div><div class="admin-kicker">Catalogue</div><h1>Scholarships</h1><p class="text-muted">Add an award with its application portal link. It is saved to MySQL and then shows on the student Scholarships page.</p></div>
        <button class="btn btn-gold" id="newAward">Add award</button>
      </div>
      <div class="admin-toolbar">
        <input class="form-control" id="awardSearch" placeholder="Search title or organization" value="${esc(awardQuery)}">
      </div>
      <div class="admin-panel">
        <table class="admin-table">
          <thead><tr><th>Award</th><th>Country</th><th>Degree</th><th>Deadline</th><th>Application portal</th><th></th></tr></thead>
          <tbody>
            ${list.map((s) => {
              const portal = SF.portalUrl(s.applyUrl);
              return `
              <tr>
                <td><b>${esc(s.title)}</b><div class="text-muted">${esc(s.org)}</div></td>
                <td>${esc(s.countryLabel)}</td>
                <td>${esc(s.degreeLabel)}</td>
                <td>${esc(s.deadline)}</td>
                <td>${portal ? `<a class="admin-portal" href="${esc(portal)}" target="_blank" rel="noopener">Open portal</a>` : '<span class="text-muted">No link</span>'}</td>
                <td>
                  <button class="btn btn-primary btn-sm" data-edit="${s.id}">Edit</button>
                  <button class="btn btn-ghost btn-sm admin-danger" data-del="${s.id}">Remove</button>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function studentsBody() {
    const users = cache.users;
    return `
      <div class="admin-top"><div><div class="admin-kicker">People</div><h1>Students</h1></div></div>
      <div class="admin-panel">
        <table class="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Target</th><th>Status</th><th>Joined</th><th></th></tr></thead>
          <tbody>
            ${users.map((u) => `
              <tr>
                <td><b>${u.firstName} ${u.lastName}</b></td>
                <td>${u.email}</td>
                <td>${u.degree || '—'} · ${u.field || '—'}</td>
                <td><span class="badge ${u.status === 'active' ? 'badge-success' : 'badge-danger'}">${u.status}</span></td>
                <td>${u.joined}</td>
                <td><button class="btn btn-outline btn-sm" data-toggle="${u.id}">${u.status === 'active' ? 'Suspend' : 'Reactivate'}</button></td>
              </tr>`).join('') || '<tr><td colspan="6" class="text-muted">No students yet.</td></tr>'}
          </tbody>
        </table>
      </div>`;
  }

  function applicationsBody() {
    const apps = cache.applications;
    return `
      <div class="admin-top"><div><div class="admin-kicker">Pipeline</div><h1>Applications</h1></div></div>
      <div class="admin-panel">
        <table class="admin-table">
          <thead><tr><th>Student</th><th>Award</th><th>Deadline</th><th>Status</th><th>Progress</th></tr></thead>
          <tbody>
            ${apps.map((a) => `<tr><td>${a.student}</td><td>${a.title}</td><td>${fmtDeadline(a.deadline)}</td><td><span class="badge badge-primary">${a.status}</span></td><td>${a.progress}%</td></tr>`).join('') || '<tr><td colspan="5" class="text-muted">No applications yet.</td></tr>'}
          </tbody>
        </table>
      </div>`;
  }

  function importBody() {
    const items = cache.importItems || [];
    const meta = cache.importMeta;
    return `
      <div class="admin-top">
        <div>
          <div class="admin-kicker">Live feeds</div>
          <h1>Import scholarships</h1>
          <p class="text-muted">These sources publish a free API or RSS feed. Fetch, review, then publish. Nothing goes live until you choose it.</p>
        </div>
      </div>
      <div class="admin-toolbar" style="gap:8px;flex-wrap:wrap">
        <select class="form-control" id="importSource" style="max-width:280px">
          <option value="open" ${cache.importSource === 'open' ? 'selected' : ''}>Open Scholarships (JSON API)</option>
          <option value="desk" ${cache.importSource === 'desk' ? 'selected' : ''}>Opportunity Desk (RSS)</option>
          <option value="s4d" ${cache.importSource === 's4d' ? 'selected' : ''}>Scholars4Dev (RSS)</option>
        </select>
        <button class="btn btn-gold" id="fetchImport">Fetch latest</button>
        <button class="btn btn-primary" id="publishImport" ${items.length ? '' : 'disabled'}>Publish selected</button>
      </div>
      ${meta ? `<p class="text-muted">${esc(meta.name)} · ${esc(meta.kind)} · ${esc(meta.license)}</p>` : ''}
      <div class="admin-panel">
        ${items.length ? `
        <table class="admin-table">
          <thead><tr><th></th><th>Award</th><th>Deadline</th><th>Portal</th><th></th></tr></thead>
          <tbody>
            ${items.map((s, i) => `
              <tr>
                <td><input type="checkbox" data-import="${i}" ${s.alreadyInCatalog ? 'disabled' : 'checked'}></td>
                <td><b>${esc(s.title)}</b><div class="text-muted">${esc(s.org)}</div></td>
                <td>${esc(s.deadlineISO || '—')}</td>
                <td>${s.applyUrl ? `<a class="admin-portal" href="${esc(s.applyUrl)}" target="_blank" rel="noopener">Open</a>` : '—'}</td>
                <td>${s.alreadyInCatalog ? '<span class="badge badge-gray">Already live</span>' : '<span class="badge badge-success">New</span>'}</td>
              </tr>`).join('')}
          </tbody>
        </table>` : '<p class="text-muted">Fetch a source to preview recent awards. Chevening-class sites do not offer a public API — add those by hand.</p>'}
      </div>`;
  }

  function settingsBody() {
    return `
      <div class="admin-top"><div><div class="admin-kicker">Workspace</div><h1>Settings</h1></div></div>
      <div class="admin-panel" style="display:grid;gap:14px">
        <p>This admin frontend talks to the shared API. Student tokens cannot call these routes.</p>
        <div>
          <button class="btn btn-outline" id="resetCatalog">Restore seed award text</button>
        </div>
        <p class="text-muted">Awards whose deadline has already passed are deleted automatically from the student catalogue. Today’s deadline stays live until midnight.</p>
        <p class="text-muted">Student entry: index.html · Admin entry: admin.html · API: http://127.0.0.1:3001</p>
      </div>`;
  }

  function bindSection() {
    document.getElementById('newAward')?.addEventListener('click', () => { editing = 'new'; paint(); });
    document.getElementById('awardSearch')?.addEventListener('input', (e) => {
      awardQuery = e.target.value;
      paint();
      const box = document.getElementById('awardSearch');
      if (box) { box.focus(); box.setSelectionRange(awardQuery.length, awardQuery.length); }
    });
    document.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => { editing = Number(b.dataset.edit); paint(); });
    document.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
      if (!confirm('Remove this award from the live catalogue?')) return;
      try {
        await SFApi.del(`/admin/scholarships/${b.dataset.del}`);
        SF.showToast('Award removed from the student catalogue', 'info');
        await refreshData();
        paint();
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    });
    document.getElementById('cancelEdit')?.addEventListener('click', () => { editing = null; paint(); });
    document.getElementById('awardForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const raw = Object.fromEntries(fd.entries());
      raw.amountValue = Number(raw.amountValue || 0);
      raw.featured = e.target.querySelector('[name="featured"]').checked;
      raw.color = raw.color || '#1B3A6B';
      raw.applyUrl = SF.portalUrl(raw.applyUrl);
      if (!raw.applyUrl) {
        SF.showToast('Add the official application portal link', 'error');
        return;
      }
      try {
        if (editing === 'new') await SFApi.post('/admin/scholarships', raw);
        else await SFApi.patch(`/admin/scholarships/${editing}`, raw);
        SF.showToast(editing === 'new' ? 'Award published to the student site' : 'Award updated', 'success');
        editing = null;
        await refreshData();
        paint();
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    });
    document.querySelectorAll('[data-toggle]').forEach((b) => b.onclick = async () => {
      const user = cache.users.find((u) => String(u.id) === String(b.dataset.toggle));
      if (!user) return;
      try {
        await SFApi.patch(`/admin/users/${user.id}`, { status: user.status === 'active' ? 'suspended' : 'active' });
        SF.showToast('Student status updated', 'success');
        await refreshData();
        paint();
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    });
    document.getElementById('importSource')?.addEventListener('change', (e) => { cache.importSource = e.target.value; });
    document.getElementById('fetchImport')?.addEventListener('click', async () => {
      cache.importSource = document.getElementById('importSource').value;
      try {
        const data = await SFApi.get(`/admin/import/${cache.importSource}`);
        cache.importMeta = data.source;
        cache.importItems = data.items || [];
        SF.showToast(`Fetched ${cache.importItems.length} listings`, 'success');
        paint();
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    });
    document.getElementById('publishImport')?.addEventListener('click', async () => {
      const picked = [...document.querySelectorAll('[data-import]:checked')].map((box) => cache.importItems[Number(box.dataset.import)]).filter(Boolean);
      if (!picked.length) { SF.showToast('Select at least one new award', 'warning'); return; }
      try {
        const res = await SFApi.post('/admin/import/publish', { items: picked });
        SF.showToast(`${res.published} award${res.published === 1 ? '' : 's'} published to the student catalogue`, 'success');
        await refreshData();
        const data = await SFApi.get(`/admin/import/${cache.importSource}`);
        cache.importMeta = data.source;
        cache.importItems = data.items || [];
        paint();
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    });
    document.getElementById('resetCatalog')?.addEventListener('click', async () => {
      if (!confirm('Restore the original text for the 20 seed awards? Extra awards are kept.')) return;
      try {
        await SFApi.post('/admin/scholarships/reset', {});
        SF.showToast('Seed awards restored', 'success');
        await refreshData();
        paint();
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    });
  }

  function paint() {
    const staff = loadStaff();
    if (!staff || !SFApi.token('admin')) { loginView(); return; }
    const pages = { overview: overviewBody, scholarships: scholarshipsBody, students: studentsBody, applications: applicationsBody, import: importBody, settings: settingsBody };
    layout(staff, (pages[section] || overviewBody)());
    bindSection();
  }

  async function render() {
    const staff = loadStaff();
    if (!staff || !SFApi.token('admin')) { loginView(); return; }
    SFApi.use('admin');
    try {
      await refreshData();
    } catch (err) {
      SF.showToast(err.message || 'Admin API unavailable', 'error');
      if (err.message && (err.message.includes('Sign in') || err.message.includes('expired') || err.message.includes('Admin only'))) {
        localStorage.removeItem(STAFF_KEY);
        SFApi.setToken(null, 'admin');
        loginView();
        return;
      }
    }
    paint();
  }

  SF.ready.then(() => {
    SFApi.use('admin');
    render();
  });
});
