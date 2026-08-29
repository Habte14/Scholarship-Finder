document.addEventListener('DOMContentLoaded', () => {
  const ready = (window.SF && SF.ready) ? SF.ready : Promise.resolve();
  ready.then(async () => {
    if (!window.SF) {
      document.getElementById('essayMain').innerHTML = '<div class="gate"><h1>Essay studio</h1><p>Refresh this page with a hard reload (Ctrl+F5). Open it from http://127.0.0.1:8765/essay.html — not by double-clicking the file.</p></div>';
      return;
    }
    SF.mountChrome('essay');
    const main = document.getElementById('essayMain');
    const user = SF.state.user;
    const esc = SF.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const avatar = (u) => (SF.avatarHTML ? SF.avatarHTML(u) : `<span class="avatar">${SF.initials ? SF.initials(u) : 'SF'}</span>`);
    const localLab = window.EssayLab || {};
    let lab = {
      guides: localLab.GUIDES || [],
      samples: localLab.SAMPLES || [],
      premium: {
        title: '1:1 essay guidance',
        status: 'coming',
        blurb: 'A future paid add-on: a human reader on a booked call. The free coach and samples stay free.'
      }
    };
    try {
      const remote = await SFApi.get('/essay-lab');
      if (remote && (remote.samples || []).length) lab = remote;
    } catch (_) {
      /* keep bundled samples so the studio still opens */
    }

    document.getElementById('essayUser').innerHTML = user
      ? `${avatar(user)}<div><b>${esc(user.firstName)} ${esc(user.lastName)}</b><div class="text-muted" style="font-size:.78rem">Essay studio</div></div>`
      : `<span class="avatar">SF</span><div><b>Guest</b><div class="text-muted" style="font-size:.78rem">Sign in to save drafts</div></div>`;

    const draft = {
      id: null,
      title: 'Personal statement',
      kind: 'personal',
      body: ''
    };
    const chat = [
      { who: 'bot', text: 'I am the free essay coach. Ask a question, paste a draft and say “review this”, or start a guided session. I will walk you through opening, proof, fit, and the job after the degree.' }
    ];
    const guideAnswers = {};
    let guiding = false;
    let sampleId = lab.samples[0]?.id || '';

    function words(text) {
      return String(text || '').trim().split(/\s+/).filter(Boolean).length;
    }

    function paint(sec) {
      document.querySelectorAll('[data-sec]').forEach((b) => b.classList.toggle('active', b.dataset.sec === sec));
      location.hash = sec;

      if (sec === 'studio') {
        main.innerHTML = `
          <h1 class="dash-title">Write a draft</h1>
          <p class="text-muted">Save as many drafts as you need. The official word limit always wins — this box is for practice.</p>
          <div class="dash-card">
            <div class="essay-meta">
              <div class="form-group"><label class="form-label">Title</label><input class="form-control" id="draftTitle" value="${esc(draft.title)}"></div>
              <div class="form-group"><label class="form-label">Type</label>
                <select class="form-control" id="draftKind">
                  ${[['personal', 'Personal statement'], ['leadership', 'Leadership'], ['research', 'Research'], ['other', 'Other']].map(([id, label]) => `<option value="${id}" ${draft.kind === id ? 'selected' : ''}>${label}</option>`).join('')}
                </select>
              </div>
              <div class="text-muted" id="wordCount">${words(draft.body)} words</div>
            </div>
            <textarea class="form-control essay-editor" id="draftBody" placeholder="Start with a decision you made, not “I have always been passionate…”">${esc(draft.body)}</textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              <button class="btn btn-primary" id="saveDraft">${user ? 'Save draft' : 'Sign in to save'}</button>
              <button class="btn btn-outline" id="sendCoach">Ask the free coach to review</button>
            </div>
          </div>`;
        const sync = () => {
          draft.title = document.getElementById('draftTitle').value;
          draft.kind = document.getElementById('draftKind').value;
          draft.body = document.getElementById('draftBody').value;
          document.getElementById('wordCount').textContent = `${words(draft.body)} words`;
        };
        main.querySelectorAll('input,select,textarea').forEach((el) => el.addEventListener('input', sync));
        document.getElementById('saveDraft').onclick = async () => {
          sync();
          if (!SF.requireUser('save essay drafts')) return;
          try {
            if (draft.id) {
              const saved = await SFApi.put(`/me/essays/${draft.id}`, draft);
              Object.assign(draft, saved);
            } else {
              const saved = await SFApi.post('/me/essays', draft);
              Object.assign(draft, saved);
            }
            SF.applyMe(await SFApi.get('/me'));
            SF.showToast('Draft saved', 'success');
          } catch (err) {
            SF.showToast(err.message, 'error');
          }
        };
        document.getElementById('sendCoach').onclick = () => {
          sync();
          chat.push({ who: 'me', text: 'Please review the draft in the studio.' });
          askCoach('review this draft', draft.body).then(() => paint('coach'));
        };
      }

      if (sec === 'guidance') {
        main.innerHTML = `
          <h1 class="dash-title">How to write</h1>
          <p class="text-muted">Short rules you can use the same week you shortlist an award.</p>
          ${lab.guides.map((g) => `<div class="dash-card"><h3>${esc(g.title)}</h3><p>${esc(g.body)}</p></div>`).join('')}`;
      }

      if (sec === 'samples') {
        const current = lab.samples.find((s) => s.id === sampleId) || lab.samples[0];
        main.innerHTML = `
          <h1 class="dash-title">Sample essays</h1>
          <p class="text-muted">Original teaching samples written for this app, in the style of successful applications. They are not real submitted student essays.</p>
          <div class="essay-layout">
            <div class="dash-card">
              ${current ? `
                <div class="section-tag">${esc(current.university)}</div>
                <h2>${esc(current.programme)}</h2>
                <p class="text-muted">${esc(current.why)}</p>
                <div class="sample-body">${esc(current.body)}</div>` : '<p>No samples loaded.</p>'}
            </div>
            <div class="sample-list">
              ${lab.samples.map((s) => `
                <button class="sample-card ${s.id === current?.id ? 'active' : ''}" data-sample="${s.id}">
                  <b>${esc(s.university)}</b>
                  <div class="text-muted">${esc(s.programme)}</div>
                </button>`).join('')}
            </div>
          </div>`;
        main.querySelectorAll('[data-sample]').forEach((b) => b.onclick = () => {
          sampleId = b.dataset.sample;
          paint('samples');
        });
      }

      if (sec === 'coach') {
        main.innerHTML = `
          <h1 class="dash-title">Free essay coach</h1>
          <p class="text-muted">A guided writing tutor in the app. No API key. Start a session and it asks one question at a time, then gives a four-part plan. You can still paste a draft for a review.</p>
          <div class="dash-card">
            <div class="coach-log" id="coachLog">
              ${chat.map((m) => `<div class="coach-bubble ${m.who}">${esc(m.text)}</div>`).join('')}
            </div>
            <div class="essay-meta">
              <div class="form-group" style="flex:1"><input class="form-control" id="coachQ" placeholder="${guiding ? 'Answer the question above' : 'e.g. How should I open a Chevening essay?'}"></div>
              <button class="btn btn-primary" id="askCoach">${guiding ? 'Reply' : 'Ask'}</button>
              <button class="btn btn-gold" id="startGuide">${guiding ? 'Restart guide' : 'Start guided session'}</button>
            </div>
          </div>`;
        const log = document.getElementById('coachLog');
        if (log) log.scrollTop = log.scrollHeight;
        const send = async () => {
          const box = document.getElementById('coachQ');
          const q = box.value.trim();
          if (!q) return;
          box.value = '';
          chat.push({ who: 'me', text: q });
          if (guiding && window.EssayLab && EssayLab.guideReply) {
            const steps = EssayLab.GUIDE_STEPS || [];
            const missing = steps.find((step) => !guideAnswers[step.id]);
            if (missing) guideAnswers[missing.id] = q;
            const result = EssayLab.guideReply(guideAnswers);
            (result.replies || []).forEach((text) => chat.push({ who: 'bot', text }));
            if (!result.next) guiding = false;
            paint('coach');
            return;
          }
          await askCoach(q, draft.body);
          paint('coach');
        };
        document.getElementById('askCoach').onclick = send;
        document.getElementById('coachQ').onkeydown = (e) => { if (e.key === 'Enter') send(); };
        document.getElementById('startGuide').onclick = () => {
          Object.keys(guideAnswers).forEach((k) => { delete guideAnswers[k]; });
          guiding = true;
          chat.push({ who: 'me', text: 'Start a guided session' });
          const first = window.EssayLab && EssayLab.guideReply ? EssayLab.guideReply(guideAnswers) : { replies: ['Name the award this draft is for.'] };
          (first.replies || []).forEach((text) => chat.push({ who: 'bot', text }));
          paint('coach');
        };
      }

      if (sec === 'drafts') {
        const list = SF.state.essays || [];
        if (!user) {
          main.innerHTML = `<div class="gate"><h1 class="dash-title">My drafts</h1><p class="text-muted">Sign in to keep essays on your account.</p><button class="btn btn-primary" data-auth="login">Log in</button></div>`;
          main.querySelector('[data-auth]').onclick = () => SF.showModal('loginModal');
          return;
        }
        main.innerHTML = `
          <h1 class="dash-title">My drafts</h1>
          <p class="text-muted">${list.length} saved on your account.</p>
          ${list.map((e) => `
            <div class="dash-card" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div><b>${esc(e.title)}</b><div class="text-muted">${esc(e.kind)} · ${words(e.body)} words</div></div>
              <div>
                <button class="btn btn-primary btn-sm" data-open="${e.id}">Open</button>
                <button class="btn btn-ghost btn-sm" data-del="${e.id}">Delete</button>
              </div>
            </div>`).join('') || '<div class="empty-state">No drafts yet. Write one in the studio.</div>'}`;
        main.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => {
          const row = list.find((e) => String(e.id) === String(b.dataset.open));
          if (!row) return;
          Object.assign(draft, row);
          paint('studio');
        });
        main.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
          try {
            SF.state.essays = await SFApi.del(`/me/essays/${b.dataset.del}`);
            if (String(draft.id) === String(b.dataset.del)) draft.id = null;
            SF.showToast('Draft deleted', 'info');
            paint('drafts');
          } catch (err) {
            SF.showToast(err.message, 'error');
          }
        });
      }

      if (sec === 'premium') {
        const p = lab.premium || {};
        const queued = SF.state.settings.premiumWaitlist;
        main.innerHTML = `
          <h1 class="dash-title">1:1 guidance</h1>
          <div class="premium-lock">
            <span class="badge badge-gold">Premium · coming later</span>
            <h2 style="margin:12px 0 8px">${esc(p.title || 'One-to-one essay mentoring')}</h2>
            <p>${esc(p.blurb || 'A booked human reader. Not available yet.')}</p>
            <p class="text-muted">The free coach, sample essays, and writing rules stay free. This is a future paid add-on, not a charge today.</p>
            <button class="btn btn-gold" id="waitlist">${queued ? 'You are on the waitlist' : 'Notify me when it opens'}</button>
          </div>`;
        document.getElementById('waitlist').onclick = () => {
          SF.state.settings.premiumWaitlist = true;
          SF.save();
          SF.showToast('Saved. We will not email you — this is a local reminder for when Premium ships.', 'success');
          paint('premium');
        };
      }
    }

    async function askCoach(message, body) {
      if (window.EssayLab && typeof EssayLab.answerCoach === 'function') {
        EssayLab.answerCoach(message, body || '').forEach((text) => chat.push({ who: 'bot', text }));
        return;
      }
      try {
        const data = await SFApi.post('/essay-lab/coach', { message, draft: body || '' });
        (data.replies || []).forEach((text) => chat.push({ who: 'bot', text }));
      } catch (err) {
        chat.push({ who: 'bot', text: err.message || 'Coach is unavailable. Keep the API running on port 3001.' });
      }
    }

    document.querySelectorAll('[data-sec]').forEach((b) => b.onclick = () => paint(b.dataset.sec));
    const start = (location.hash || '#studio').replace('#', '');
    paint(['studio', 'guidance', 'samples', 'coach', 'drafts', 'premium'].includes(start) ? start : 'studio');
  }).catch((err) => {
    const host = document.getElementById('essayMain');
    if (host) host.innerHTML = `<div class="gate"><h1>Essay studio</h1><p>${String(err.message || err)}</p><p>Open <a href="http://127.0.0.1:8765/essay.html">http://127.0.0.1:8765/essay.html</a> and press Ctrl+F5.</p></div>`;
  });
});
