document.addEventListener('DOMContentLoaded', () => {
  SF.ready.then(() => {
  SF.mountChrome('search');
  const id = Number(new URLSearchParams(location.search).get('id') || 1);
  const s = SF.getScholarship(id) || SF.SCHOLARSHIPS[0];
  SF.rememberView(s.id);
  const u = SF.urgency(s);
  const match = SF.matchScore(s);
  const saved = SF.isSaved(s.id);
  const tracked = SF.state.applications.some((a) => a.scholarshipId === s.id);

  const root = document.getElementById('detailsRoot');
  root.innerHTML = `
    <div class="container crumb">
      <a href="index.html">Home</a> · <a href="search.html">Scholarships</a> · ${s.title}
    </div>
    <section class="details-hero">
      <div class="container details-grid">
        <div>
          <div class="card-badges">
            <span class="badge ${s.funding === 'full' ? 'badge-success' : 'badge-warning'}">${s.fundingLabel}</span>
            <span class="badge badge-primary">${s.degreeLabel}</span>
            <span class="badge badge-gray">${s.countryLabel}</span>
            ${u.cls === 'urgent' ? '<span class="badge badge-danger">Closing soon</span>' : ''}
          </div>
          <h1 class="details-title">${s.title}</h1>
          <p class="text-muted">${s.org}</p>
          <div class="quick-grid">
            <div class="quick-item"><small>Country</small><b>${s.countryLabel}</b></div>
            <div class="quick-item"><small>Deadline</small><b style="color:${u.color}">${s.deadline}</b></div>
            <div class="quick-item"><small>Award</small><b>${s.amount}</b></div>
            <div class="quick-item"><small>Duration</small><b>${s.duration}</b></div>
          </div>
        </div>
        <aside class="action-panel">
          <div class="countdown">
            <small>Application closes in</small>
            <b id="cdLabel">${u.d > 0 ? u.label : 'Closed'}</b>
          </div>
          ${match ? `<div class="match-box"><span>Your match</span><span class="badge ${SF.eligibilityFit(s).no ? 'badge-warning' : 'badge-success'}">${match}%</span></div>` : `<p class="text-muted">Sign in and complete your profile for a match score.</p>`}
          <div id="fitSummary" class="text-muted" style="font-size:.82rem">${SF.state.user ? (SF.eligibilityFit(s).no ? `${SF.eligibilityFit(s).no} rule${SF.eligibilityFit(s).no === 1 ? '' : 's'} you marked as a no` : 'Mark eligibility rules to sharpen this score') : ''}</div>
          ${SF.portalUrl(s.applyUrl)
            ? `<a class="btn btn-primary btn-lg w-100" href="${SF.portalUrl(s.applyUrl)}" target="_blank" rel="noopener">Open application portal</a>`
            : '<button class="btn btn-primary btn-lg w-100" type="button" disabled>No application link yet</button>'}
          <button class="btn btn-outline w-100" id="saveBtn">${saved ? '★ Saved' : '☆ Save'}</button>
          <button class="btn btn-gold w-100" id="trackBtn">${tracked ? 'On your tracker' : 'Track application'}</button>
          <button class="btn btn-ghost w-100" id="cmpBtn">Add to compare</button>
          <div class="card-actions">
            <button class="share-btn btn btn-sm btn-ghost" id="copyLink">Copy link</button>
          </div>
        </aside>
      </div>
    </section>
    <section class="container" style="padding-bottom:64px">
      <div class="details-tabs">
        <button class="details-tab active" data-tab="overview">Overview</button>
        <button class="details-tab" data-tab="eligibility">Eligibility</button>
        <button class="details-tab" data-tab="funding">Funding gap</button>
        <button class="details-tab" data-tab="benefits">Benefits</button>
        <button class="details-tab" data-tab="documents">Documents</button>
        <button class="details-tab" data-tab="process">Process</button>
      </div>
      <div class="tab-panel active" id="tab-overview">
        <h2 class="section-title" style="text-align:left;font-size:1.6rem">About this award</h2>
        <p>${s.overview}</p>
        <div class="info-grid">
          <div class="info-box"><h4>Who it is for</h4><p>${s.whoFor}</p></div>
          <div class="info-box"><h4>Where you study</h4><p>${s.where}</p></div>
          <div class="info-box"><h4>Language</h4><p>${s.language}</p></div>
          <div class="info-box"><h4>Selectivity</h4><p>${s.acceptance}</p></div>
        </div>
        <div class="highlight"><strong>Why it stands out.</strong> ${s.highlight}</div>
      </div>
      <div class="tab-panel" id="tab-eligibility">
        <h2 class="section-title" style="text-align:left;font-size:1.4rem">Do you meet these rules?</h2>
        <p class="text-muted">${SF.state.user ? 'Your answers stay on your account and change the match score. A “No” is a blocker, not a guess from us.' : 'Sign in to mark each rule as I meet this, Unsure, or No.'}</p>
        <div id="eligList">
          ${s.eligibility.map((e) => {
            const mark = SF.eligibilityMarks(s.id)[e.key] || 'unsure';
            return `<div class="elig-item" data-rule="${e.key}">
              <div>
                <b>${e.title}</b>
                <p class="text-muted">${e.desc}</p>
                <div class="elig-marks">
                  <button type="button" class="${mark === 'meet' ? 'on meet' : ''}" data-mark="meet">I meet this</button>
                  <button type="button" class="${mark === 'unsure' ? 'on' : ''}" data-mark="unsure">Unsure</button>
                  <button type="button" class="${mark === 'no' ? 'on no' : ''}" data-mark="no">No</button>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="tab-panel" id="tab-funding">
        <h2 class="section-title" style="text-align:left;font-size:1.4rem">What “funded” still costs</h2>
        <p class="text-muted">Use any currency. The award cover starts from this listing’s value (${s.amountValue || 0}). The gap is what you still need to find.</p>
        <form id="gapForm" class="gap-form">
          ${[['tuition', 'Tuition / fees'], ['living', 'Living for the year'], ['visa', 'Visa and health'], ['flight', 'Flights'], ['deposit', 'Deposits / extras'], ['awardCover', 'This award is likely to cover']].map(([name, label]) => `
            <div class="form-group"><label class="form-label">${label}</label><input class="form-control" name="${name}" type="number" min="0" value="${SF.fundingGap(s.id, s)[name] || 0}"></div>
          `).join('')}
          <button class="btn btn-primary" type="submit">${SF.state.user ? 'Save this estimate' : 'Calculate'}</button>
        </form>
        <div class="gap-result" id="gapResult"></div>
      </div>
      <div class="tab-panel" id="tab-benefits">
        <div class="benefits-grid">
          ${s.benefits.map((b) => `<div class="benefit-card"><div>${b.icon}</div><h4>${b.title}</h4><p class="text-muted">${b.desc}</p><b>${b.value}</b></div>`).join('')}
        </div>
      </div>
      <div class="tab-panel" id="tab-documents">
        <p class="text-muted">${SF.state.user ? 'These pull from your document pack, so the same CV or transcript counts on every award.' : 'Sign in to reuse one document pack across awards.'}</p>
        <div id="docList">
          ${s.documents.map((d) => {
            const key = SF.packKeyForDoc(d.name);
            const status = (key && SF.state.pack[key]?.status) || 'missing';
            return `<div class="doc-item ${status === 'ready' ? 'checked' : ''}" data-pack="${key}">
              <div>${status === 'ready' ? '☑' : status === 'started' ? '◌' : '☐'}</div>
              <div><b>${d.name}</b><p class="text-muted">${d.note}${key ? ' · from your pack' : ''}</p></div>
              <span class="badge ${status === 'ready' ? 'badge-success' : d.required ? 'badge-danger' : 'badge-gray'}">${status === 'ready' ? 'Ready' : d.required ? 'Required' : 'Optional'}</span>
            </div>`;
          }).join('')}
        </div>
        <p class="text-muted" style="margin-top:12px">Open <a href="dashboard.html#pack">your pack</a> to mark items as started or ready.</p>
      </div>
      <div class="tab-panel" id="tab-process">
        <div class="process">
          ${s.process.map((p, i) => `<div class="timeline-item"><div class="timeline-dot">${i + 1}</div><div><small class="text-muted">${p.date}</small><h4>${p.title}</h4><p>${p.desc}</p></div></div>`).join('')}
        </div>
      </div>
      <h2 class="section-title" style="text-align:left;margin:40px 0 16px;font-size:1.8rem">Similar awards</h2>
      <div class="similar-grid" id="similarGrid"></div>
    </section>`;

  document.title = `${s.title} — ScholarshipFinder`;
  document.querySelectorAll('.details-tab').forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll('.details-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    };
  });
  document.getElementById('saveBtn').onclick = () => {
    SF.toggleSave(s.id);
    document.getElementById('saveBtn').textContent = SF.isSaved(s.id) ? '★ Saved' : '☆ Save';
  };
  document.getElementById('trackBtn').onclick = () => {
    SF.trackScholarship(s.id);
    document.getElementById('trackBtn').textContent = 'On your tracker';
  };
  document.getElementById('cmpBtn').onclick = () => SF.toggleCompare(s.id);
  document.getElementById('copyLink').onclick = () => {
    navigator.clipboard?.writeText(location.href).then(() => SF.showToast('Link copied', 'success'));
  };
  const paintGap = () => {
    const gap = SF.fundingGap(s.id, s);
    const el = document.getElementById('gapResult');
    if (!el) return;
    const positive = gap.gap <= 0;
    el.innerHTML = `<div class="gap-card ${positive ? 'ok' : 'warn'}">
      <small>Estimated need ${gap.need.toLocaleString()} · award cover ${gap.awardCover.toLocaleString()}</small>
      <b>${positive ? 'Covered on this estimate' : `${gap.gap.toLocaleString()} still to find`}</b>
      <p class="text-muted">${positive ? 'Keep a buffer for deposits and a second year.' : 'A partial award plus family, employer, or a second grant can close this.'}</p>
    </div>`;
  };
  paintGap();

  document.querySelectorAll('#eligList [data-mark]').forEach((btn) => {
    btn.onclick = async () => {
      if (!SF.requireUser('mark eligibility')) return;
      const rule = btn.closest('[data-rule]').dataset.rule;
      const marks = { ...SF.eligibilityMarks(s.id), [rule]: btn.dataset.mark };
      try {
        const saved = await SFApi.put(`/me/eligibility/${s.id}`, { marks });
        SF.state.eligibility[s.id] = saved;
        SF.save();
        btn.parentElement.querySelectorAll('button').forEach((b) => {
          b.classList.toggle('on', b.dataset.mark === btn.dataset.mark);
          b.classList.toggle('meet', b.dataset.mark === 'meet' && b.dataset.mark === btn.dataset.mark);
          b.classList.toggle('no', b.dataset.mark === 'no' && b.dataset.mark === btn.dataset.mark);
        });
        const fit = SF.eligibilityFit(s);
        const score = SF.matchScore(s);
        document.getElementById('fitSummary').textContent = fit.no ? `${fit.no} rule${fit.no === 1 ? '' : 's'} you marked as a no` : 'No blockers marked — keep checking the official rules';
        const box = document.querySelector('.match-box .badge');
        if (box) {
          box.textContent = `${score}%`;
          box.className = `badge ${fit.no ? 'badge-warning' : 'badge-success'}`;
        }
      } catch (err) {
        SF.showToast(err.message, 'error');
      }
    };
  });

  document.getElementById('gapForm').onsubmit = async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const payload = {
      tuition: Number(fd.tuition || 0),
      living: Number(fd.living || 0),
      visa: Number(fd.visa || 0),
      flight: Number(fd.flight || 0),
      deposit: Number(fd.deposit || 0),
      awardCover: Number(fd.awardCover || 0)
    };
    SF.state.funding[s.id] = payload;
    SF.save();
    paintGap();
    if (!SF.state.user) {
      SF.showToast('Sign in to keep this estimate on your account', 'info');
      return;
    }
    try {
      SF.state.funding[s.id] = await SFApi.put(`/me/funding/${s.id}`, payload);
      SF.save();
      SF.showToast('Funding estimate saved', 'success');
    } catch (err) {
      SF.showToast(err.message, 'error');
    }
  };
  const similar = SF.SCHOLARSHIPS.filter((x) => x.id !== s.id && (x.country === s.country || x.field === s.field || x.funding === s.funding)).slice(0, 3);
  const grid = document.getElementById('similarGrid');
  grid.innerHTML = similar.map((x) => SF.cardHTML(x)).join('');
  SF.bindCardActions(grid);
  });
});
