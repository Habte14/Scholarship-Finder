document.addEventListener('DOMContentLoaded', () => {
  SF.ready.then(() => {
  SF.mountChrome('dashboard');
  const main = document.getElementById('dashMain');
  const user = SF.state.user;

  if (!user) {
    main.innerHTML = `
      <div class="gate">
        <div class="section-tag">Student space</div>
        <h1 class="dash-title">Your tracker lives here</h1>
        <p class="text-muted">Sign in to save awards, move application status, and see deadline alerts. Or try the demo student to preview the workspace.</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:18px">
          <button class="btn btn-primary" data-auth="signup">Create account</button>
          <button class="btn btn-outline" data-auth="login">Log in / demo</button>
        </div>
      </div>`;
    main.querySelectorAll('[data-auth]').forEach((b) => b.onclick = () => SF.showModal(b.dataset.auth === 'login' ? 'loginModal' : 'signupModal'));
    return;
  }

  const apps = () => SF.state.applications.map((a) => ({ ...a, s: SF.getScholarship(a.scholarshipId) })).filter((a) => a.s);
  const completeness = () => {
    const fields = ['firstName', 'lastName', 'email', 'nationality', 'degree', 'field', 'gpa', 'english', 'bio'];
    return Math.round((fields.filter((f) => user[f]).length / fields.length) * 100);
  };

  document.getElementById('dashUser').innerHTML = `
    ${SF.avatarHTML(user)}
    <div><b>${user.firstName} ${user.lastName}</b><div class="text-muted" style="font-size:.78rem">${user.email}</div></div>`;

  const statusColor = { Preparing: 'badge-warning', Applied: 'badge-primary', Interview: 'badge-gold', Accepted: 'badge-success', Rejected: 'badge-danger' };

  function render(section) {
    document.querySelectorAll('.dash-nav-item').forEach((b) => b.classList.toggle('active', b.dataset.section === section));
    document.getElementById('appCount').textContent = SF.state.applications.length;
    document.getElementById('savedCount').textContent = SF.state.saved.length;
    const list = apps();
    const counts = { Preparing: 0, Applied: 0, Interview: 0, Accepted: 0, Rejected: 0 };
    list.forEach((a) => { if (counts[a.status] !== undefined) counts[a.status]++; });

    if (section === 'overview') {
      main.innerHTML = `
        <h1 class="dash-title">Welcome back, ${user.firstName}</h1>
        <p class="text-muted">Profile ${completeness()}% complete · Journey ${SF.state.journey?.percent ?? 0}% · ${list.length} applications · ${SF.state.saved.length} saved</p>
        <div class="dash-card">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <h3>Your journey</h3>
            <a class="btn btn-ghost btn-sm" href="#progress">See all steps</a>
          </div>
          <div class="progress"><div class="progress-bar" style="width:${SF.state.journey?.percent || 0}%"></div></div>
          <p class="text-muted" style="margin-top:8px">${SF.state.journey?.done || 0} of ${SF.state.journey?.total || 8} milestones · photo, pack, essays, and notes count here</p>
        </div>
        <div class="status-grid">
          ${Object.entries(counts).map(([k, v]) => `<div class="status-card"><small>${k}</small><b>${v}</b></div>`).join('')}
        </div>
        <div class="dash-row">
          <div class="dash-card">
            <h3>Application progress</h3>
            ${list.slice(0, 5).map((a) => `<div class="progress-item"><div class="d-flex" style="display:flex;justify-content:space-between"><b>${a.s.title}</b><span>${a.progress}%</span></div><div class="progress"><div class="progress-bar" style="width:${a.progress}%"></div></div></div>`).join('') || '<p class="text-muted">Track an award to see progress here.</p>'}
          </div>
          <div class="dash-card">
            <h3>Upcoming deadlines</h3>
            ${list.filter((a) => !['Accepted', 'Rejected'].includes(a.status)).sort((a, b) => SF.daysLeft(a.s.deadlineISO) - SF.daysLeft(b.s.deadlineISO)).slice(0, 5).map((a) => {
              const u = SF.urgency(a.s);
              return `<div class="deadline-item" style="display:flex;justify-content:space-between;gap:8px"><div><b>${a.s.title}</b><div class="text-muted">${a.s.deadline}</div></div><span style="color:${u.color};font-weight:800">${u.label}</span></div>`;
            }).join('') || '<p class="text-muted">No active deadlines.</p>'}
          </div>
        </div>
        <div class="dash-card">
          <h3>Notes due</h3>
          ${(SF.state.notes || []).filter((n) => !n.done && n.remindOn && n.remindOn <= new Date().toISOString().slice(0, 10)).map((n) => `<div class="activity-item"><b>${SF.esc(n.title)}</b><div class="text-muted">${n.remindOn}</div></div>`).join('') || '<p class="text-muted">No due reminders. Add one under Notes.</p>'}
        </div>
        <div class="dash-card">
          <h3>Recent activity</h3>
          ${(SF.state.activity.length ? SF.state.activity : [{ text: 'Your activity will show up after you save or track an award.', time: Date.now() }]).slice(0, 6).map((x) => `<div class="activity-item">${x.text}<div class="text-muted">${new Date(x.time).toLocaleString()}</div></div>`).join('')}
        </div>`;
    }

    if (section === 'applications') {
      main.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <h1 class="dash-title">Applications</h1>
          <a class="btn btn-primary btn-sm" href="search.html">Add from catalogue</a>
        </div>
        <div class="table-wrap dash-card">
          <table class="app-table">
            <thead><tr><th>Scholarship</th><th>Deadline</th><th>Progress</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${list.map((a) => `
                <tr>
                  <td><b>${a.s.title}</b><div class="text-muted">${a.s.org}</div></td>
                  <td>${a.s.deadline}</td>
                  <td><input type="range" min="0" max="100" value="${a.progress}" data-progress="${a.id}"></td>
                  <td>
                    <select class="status-select" data-status="${a.id}">
                      ${['Preparing', 'Applied', 'Interview', 'Accepted', 'Rejected'].map((st) => `<option ${st === a.status ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <a class="btn btn-primary btn-sm" href="details.html?id=${a.s.id}">View</a>
                    <button class="btn btn-ghost btn-sm" data-del="${a.id}">Remove</button>
                  </td>
                </tr>`).join('') || `<tr><td colspan="5" class="empty-state">Nothing tracked yet.</td></tr>`}
            </tbody>
          </table>
        </div>`;
      main.querySelectorAll('[data-status]').forEach((sel) => sel.onchange = async () => {
        const app = SF.state.applications.find((a) => String(a.id) === String(sel.dataset.status));
        if (!app) return;
        try {
          await SF.patchApplication(app.id, { status: sel.value });
          SF.addActivity(`Moved <strong>${SF.getScholarship(app.scholarshipId).title}</strong> to ${sel.value}`);
          render('applications');
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      });
      main.querySelectorAll('[data-progress]').forEach((r) => {
        r.oninput = () => {
          const app = SF.state.applications.find((a) => String(a.id) === String(r.dataset.progress));
          if (app) app.progress = Number(r.value);
        };
        r.onchange = async () => {
          const app = SF.state.applications.find((a) => String(a.id) === String(r.dataset.progress));
          if (!app) return;
          try {
            await SF.patchApplication(app.id, { progress: Number(r.value) });
          } catch (err) {
            SF.showToast(err.message, 'error');
          }
        };
      });
      main.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
        try {
          await SF.deleteApplication(b.dataset.del);
          render('applications');
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      });
    }

    if (section === 'saved') {
      const items = SF.state.saved.map((id) => SF.getScholarship(id)).filter(Boolean);
      main.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end">
          <div>
            <h1 class="dash-title">Saved scholarships</h1>
            <p class="text-muted">Share a private link with a mentor or parent. They do not need an account.</p>
          </div>
          ${items.length ? '<button class="btn btn-gold" id="shareList">Share this shortlist</button>' : ''}
        </div>
        <div id="shareBox"></div>
        <div class="saved-grid" id="savedGrid">${items.length ? items.map((s) => SF.cardHTML(s)).join('') : '<div class="empty-state"><h3 class="empty-title">Your shortlist is empty</h3><p>Save awards from search or details.</p></div>'}</div>`;
      SF.bindCardActions(main);
      document.getElementById('shareList')?.addEventListener('click', async () => {
        try {
          const data = await SFApi.post('/me/shortlists', {
            scholarshipIds: SF.state.saved,
            title: `${user.firstName}'s shortlist`,
            note: 'Which of these should I actually apply to?'
          });
          const url = `${location.origin}${location.pathname.replace(/[^/]+$/, '')}share.html?t=${data.token}`;
          document.getElementById('shareBox').innerHTML = `<div class="dash-card"><p>Anyone with this link can see the awards — not your password or essays.</p><input class="form-control" id="shareUrl" readonly value="${url}"><button class="btn btn-primary btn-sm" id="copyShare" style="margin-top:8px">Copy link</button></div>`;
          document.getElementById('copyShare').onclick = () => {
            navigator.clipboard?.writeText(url).then(() => SF.showToast('Shortlist link copied', 'success'));
          };
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      });
    }

    if (section === 'pack') {
      const ready = SF.PACK_ITEMS.filter((d) => SF.state.pack[d.key]?.status === 'ready').length;
      main.innerHTML = `
        <h1 class="dash-title">Document pack</h1>
        <p class="text-muted">${ready} of ${SF.PACK_ITEMS.length} ready. Mark items here and they light up on every award’s document list.</p>
        <div class="dash-card">
          ${SF.PACK_ITEMS.map((d) => {
            const row = SF.state.pack[d.key] || { status: 'missing', notes: '' };
            return `<div class="pack-row" style="grid-template-columns:1fr 140px;align-items:start">
              <div>
                <b>${d.name}</b><div class="text-muted">${d.hint}</div>
                <input class="form-control" data-packnote="${d.key}" value="${SF.esc(row.notes || '')}" placeholder="Note (where the file lives, what is left)" style="margin-top:8px">
              </div>
              <select class="form-control" data-pack="${d.key}">
                ${[['missing', 'Missing'], ['started', 'Started'], ['ready', 'Ready']].map(([v, l]) => `<option value="${v}" ${row.status === v ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>`;
          }).join('')}
        </div>`;
      const savePack = async (key) => {
        const status = main.querySelector(`[data-pack="${key}"]`)?.value || 'missing';
        const notes = main.querySelector(`[data-packnote="${key}"]`)?.value || '';
        SF.state.pack = await SFApi.put(`/me/pack/${key}`, { status, notes });
        SF.save();
      };
      main.querySelectorAll('[data-pack]').forEach((sel) => sel.onchange = async () => {
        try { await savePack(sel.dataset.pack); SF.showToast('Pack updated', 'success'); }
        catch (err) { SF.showToast(err.message, 'error'); }
      });
      main.querySelectorAll('[data-packnote]').forEach((box) => box.onchange = async () => {
        try { await savePack(box.dataset.packnote); }
        catch (err) { SF.showToast(err.message, 'error'); }
      });
    }

    if (section === 'deadlines') {
      const byMonth = {};
      list.forEach((a) => {
        const key = new Date(a.s.deadlineISO).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        (byMonth[key] ||= []).push(a);
      });
      main.innerHTML = `<h1 class="dash-title">Deadline calendar</h1>` + (Object.keys(byMonth).length ? Object.entries(byMonth).map(([m, arr]) => `
        <div class="dash-card"><h3>${m}</h3>${arr.map((a) => {
          const u = SF.urgency(a.s);
          return `<div class="deadline-item" style="display:flex;justify-content:space-between"><div><b>${a.s.title}</b><div class="text-muted">${a.s.deadline} · ${a.status}</div></div><span class="badge ${statusColor[a.status]}">${u.label}</span></div>`;
        }).join('')}</div>`).join('') : '<div class="empty-state">Track applications to fill this calendar.</div>');
    }

    if (section === 'recommended') {
      const rec = [...SF.SCHOLARSHIPS].sort((a, b) => (SF.matchScore(b) || 0) - (SF.matchScore(a) || 0)).slice(0, 6);
      main.innerHTML = `<h1 class="dash-title">Recommended for you</h1><p class="text-muted">Based on your profile${user.field ? ` · ${user.field}` : ''}.</p><div class="saved-grid">${rec.map((s) => SF.cardHTML(s)).join('')}</div>`;
      SF.bindCardActions(main);
    }

    if (section === 'progress') {
      const journey = SF.state.journey || { percent: 0, steps: [] };
      main.innerHTML = `
        <h1 class="dash-title">Track your progress</h1>
        <p class="text-muted">${journey.percent}% of the student journey. Application sliders still live under Applications.</p>
        <div class="dash-card">
          <div class="progress"><div class="progress-bar" style="width:${journey.percent}%"></div></div>
          ${(journey.steps || []).map((step) => `
            <div class="journey-step">
              <div><b>${step.label}</b></div>
              <span class="badge ${step.done ? 'badge-success' : 'badge-gray'}">${step.done ? 'Done' : 'To do'}</span>
            </div>`).join('')}
        </div>
        <div class="dash-card">
          <h3>Application progress</h3>
          ${list.map((a) => `<div class="progress-item"><div class="d-flex" style="display:flex;justify-content:space-between"><b>${a.s.title}</b><span>${a.progress}%</span></div><div class="progress"><div class="progress-bar" style="width:${a.progress}%"></div></div></div>`).join('') || '<p class="text-muted">Track an award to see application percent here.</p>'}
        </div>`;
    }

    if (section === 'notes') {
      const notes = SF.state.notes || [];
      main.innerHTML = `
        <h1 class="dash-title">Notes and reminders</h1>
        <p class="text-muted">Private to your account. Due notes also show in the bell menu.</p>
        <form class="dash-card" id="noteForm">
          <div class="profile-grid">
            <div class="form-group"><label class="form-label">Title</label><input class="form-control" name="title" required placeholder="Ask Prof. Mensah for a reference"></div>
            <div class="form-group"><label class="form-label">Remind me on</label><input class="form-control" name="remindOn" type="date"></div>
            <div class="form-group" style="grid-column:1/-1"><label class="form-label">Note</label><textarea class="form-control" name="body" rows="3" placeholder="What you need to remember"></textarea></div>
          </div>
          <button class="btn btn-primary" type="submit" style="margin-top:10px">Add note</button>
        </form>
        ${notes.map((n) => `
          <div class="dash-card note-row">
            <div>
              <b style="${n.done ? 'text-decoration:line-through;opacity:.65' : ''}">${SF.esc(n.title)}</b>
              <div class="text-muted">${n.remindOn ? `Remind ${n.remindOn}` : 'No date'} ${n.body ? ' · ' + SF.esc(n.body) : ''}</div>
            </div>
            <div>
              <button class="btn btn-ghost btn-sm" data-done="${n.id}">${n.done ? 'Undo' : 'Done'}</button>
              <button class="btn btn-ghost btn-sm" data-delnote="${n.id}">Delete</button>
            </div>
          </div>`).join('') || '<p class="text-muted">No notes yet.</p>'}`;
      document.getElementById('noteForm').onsubmit = async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        try {
          SF.state.notes = await SFApi.post('/me/notes', fd);
          SF.applyMe(await SFApi.get('/me'));
          SF.showToast('Note saved', 'success');
          render('notes');
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      };
      main.querySelectorAll('[data-done]').forEach((b) => b.onclick = async () => {
        const note = notes.find((n) => String(n.id) === String(b.dataset.done));
        try {
          SF.state.notes = await SFApi.patch(`/me/notes/${b.dataset.done}`, { done: !note.done });
          render('notes');
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      });
      main.querySelectorAll('[data-delnote]').forEach((b) => b.onclick = async () => {
        try {
          SF.state.notes = await SFApi.del(`/me/notes/${b.dataset.delnote}`);
          render('notes');
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      });
    }

    if (section === 'profile') {
      main.innerHTML = `
        <h1 class="dash-title">Your profile</h1>
        <p class="text-muted">Used for match scores. Completeness: ${completeness()}%</p>
        <div class="dash-card photo-row">
          ${SF.avatarHTML(user, 'lg')}
          <div>
            <b>Profile photo</b>
            <div class="text-muted">JPG or PNG. Stored on your account.</div>
            <input type="file" accept="image/*" id="photoFile" style="margin-top:8px">
          </div>
        </div>
        <form class="dash-card profile-grid" id="profileForm">
          <div class="form-group"><label class="form-label">First name</label><input class="form-control" name="firstName" value="${user.firstName || ''}"></div>
          <div class="form-group"><label class="form-label">Last name</label><input class="form-control" name="lastName" value="${user.lastName || ''}"></div>
          <div class="form-group"><label class="form-label">Email</label><input class="form-control" name="email" value="${user.email || ''}"></div>
          <div class="form-group"><label class="form-label">Nationality</label>
            <select class="form-control" name="nationality">${SF.COUNTRIES.map((c) => `<option value="${c.id}" ${user.nationality === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}<option value="gh" ${user.nationality === 'gh' ? 'selected' : ''}>Ghana</option><option value="ng" ${user.nationality === 'ng' ? 'selected' : ''}>Nigeria</option></select>
          </div>
          <div class="form-group"><label class="form-label">Target degree</label>
            <select class="form-control" name="degree"><option value="">Choose</option>${[['bachelor', "Bachelor's"], ['master', "Master's"], ['phd', 'PhD'], ['postdoc', 'Postdoc']].map(([id, label]) => `<option value="${id}" ${user.degree === id ? 'selected' : ''}>${label}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label class="form-label">Field</label>
            <select class="form-control" name="field"><option value="">Choose</option>${SF.FIELDS.map((f) => `<option value="${f.id}" ${user.field === f.id ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label class="form-label">GPA (4.0 scale)</label><input class="form-control" name="gpa" value="${user.gpa || ''}" placeholder="3.6"></div>
          <div class="form-group"><label class="form-label">English</label>
            <select class="form-control" name="english">${['intermediate', 'advanced', 'native'].map((e) => `<option ${user.english === e ? 'selected' : ''}>${e}</option>`).join('')}</select>
          </div>
          <div class="form-group" style="grid-column:1/-1"><label class="form-label">Bio</label><textarea class="form-control" name="bio" rows="3">${user.bio || ''}</textarea></div>
          <button class="btn btn-primary" type="submit">Save profile</button>
        </form>`;
      document.getElementById('photoFile')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const avatar = await SF.readAvatarFile(file);
          SF.applyMe(await SFApi.put('/me/avatar', { avatar }));
          SF.showToast('Photo saved', 'success');
          location.hash = 'profile';
          location.reload();
        } catch (err) {
          SF.showToast(err.message, 'error');
        }
      });
      document.getElementById('profileForm').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await SF.updateUser(Object.fromEntries(fd.entries()));
        SF.showToast('Profile saved. Match scores updated.', 'success');
        location.hash = 'profile';
        location.reload();
      };
    }

    if (section === 'settings') {
      const st = SF.state.settings;
      main.innerHTML = `
        <h1 class="dash-title">Settings</h1>
        <div class="dash-card">
          ${[
            ['deadlineReminders', 'Deadline reminders', 'Alert when a tracked award is within 21 days'],
            ['statusUpdates', 'Status notes', 'Keep a local activity trail when you change status'],
            ['weeklyDigest', 'New-award digest', 'Saved on your account. Email sending is not connected yet.'],
            ['publicProfile', 'Show my first name on shared shortlists', 'Stores the preference. Share links already hide your password and essays.']
          ].map(([key, title, desc]) => `
            <div class="setting-row">
              <div><b>${title}</b><div class="text-muted">${desc}</div></div>
              <label class="toggle"><input type="checkbox" data-set="${key}" ${st[key] ? 'checked' : ''}><span class="toggle-knob"></span></label>
            </div>`).join('')}
        </div>`;
      main.querySelectorAll('[data-set]').forEach((i) => i.onchange = async () => {
        SF.state.settings[i.dataset.set] = i.checked;
        await SF.saveSettings();
        SF.showToast('Preference saved to your account', 'success');
      });
    }
  }

  document.querySelectorAll('.dash-nav-item').forEach((b) => b.onclick = () => {
    location.hash = b.dataset.section;
    render(b.dataset.section);
  });
  const start = (location.hash || '#overview').replace('#', '');
  render(['overview', 'applications', 'saved', 'pack', 'progress', 'notes', 'deadlines', 'recommended', 'profile', 'settings'].includes(start) ? start : 'overview');
  });
});
