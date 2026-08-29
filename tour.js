/* Student app tour + page transitions */
(() => {
  const DONE_KEY = 'sf_tour_done_v1';
  const STEP_KEY = 'sf_tour_step_v1';
  const PENDING_KEY = 'sf_tour_pending_v1';

  const STEPS = [
    { page: 'index.html', sel: '[data-tour="nav-home"]', title: 'Home', text: 'Your landing page. Come back here for featured awards, how the matcher works, and a quick path into search.' },
    { page: 'search.html', sel: '[data-tour="nav-search"]', title: 'Scholarships', text: 'Browse the live catalogue. Filter by country, degree, and field. Newest imports appear at the top after an admin publishes them.' },
    { page: 'guides.html', sel: '[data-tour="nav-guides"]', title: 'Guides', text: 'Short notes on essays, references, and interviews — use these the same week you shortlist an award.' },
    { page: 'essay.html', sel: '[data-tour="nav-essay"]', title: 'Essay studio', text: 'Write drafts, read sample structures, and ask the free coach. Open this whenever a statement is due.' },
    { page: 'dashboard.html', sel: '[data-tour="nav-dashboard"]', title: 'Dashboard', text: 'Your tracker after login: applications, saved awards, documents, notes, and progress live in the left sidebar.' },
    { page: 'dashboard.html', hash: 'overview', sel: '[data-tour="dash-overview"]', title: 'Overview', text: 'A snapshot of journey percent, application status, upcoming deadlines, and notes that are due.' },
    { page: 'dashboard.html', hash: 'applications', sel: '[data-tour="dash-applications"]', title: 'Applications', text: 'Move status and drag progress. This is your record — you still apply on the official portal.' },
    { page: 'dashboard.html', hash: 'pack', sel: '[data-tour="dash-pack"]', title: 'Document pack', text: 'Mark transcripts, tests, and references as missing, started, or ready. Add a short note on each item.' },
    { page: 'dashboard.html', hash: 'progress', sel: '[data-tour="dash-progress"]', title: 'Progress', text: 'The eight-step student journey plus each tracked award’s percent. Photo, essay, and notes count here.' },
    { page: 'dashboard.html', hash: 'notes', sel: '[data-tour="dash-notes"]', title: 'Notes', text: 'Private reminders with an optional date. Due notes also appear in the bell menu.' },
    { page: 'dashboard.html', hash: 'profile', sel: '[data-tour="dash-profile"]', title: 'Profile', text: 'Add a photo and your academic details. Match scores use this. Saved on your account.' },
    { page: 'essay.html', hash: 'studio', sel: '[data-tour="essay-studio"]', title: 'Write a draft', text: 'Title the statement, write, then save. Sign in so drafts stay in MySQL.' },
    { page: 'essay.html', hash: 'samples', sel: '[data-tour="essay-samples"]', title: 'Sample essays', text: 'Teaching samples in the style of Oxford, Chevening, Harvard, and others. They are models, not real submissions.' },
    { page: 'essay.html', hash: 'coach', sel: '[data-tour="essay-coach"]', title: 'Free coach', text: 'Ask a question or start a guided session. It walks you through opening, proof, fit, and the job after the degree.' }
  ];

  function pageName() {
    const file = (location.pathname.split('/').pop() || 'index.html') || 'index.html';
    return file.includes('.') ? file : 'index.html';
  }

  function go(href) {
    sessionStorage.setItem('sf_fx', '1');
    let veil = document.getElementById('sfVeil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'sfVeil';
      veil.className = 'sf-veil';
      document.body.appendChild(veil);
    }
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#F7F4EE';
    veil.style.background = bg;
    requestAnimationFrame(() => {
      veil.classList.add('show');
      setTimeout(() => { location.href = href; }, 300);
    });
  }
  window.sfGo = go;

  function bindTransitions() {
    if (window.__sfFx) return;
    window.__sfFx = true;
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.getAttribute('href'), location.href);
      if (url.origin !== location.origin) return;
      if (!/\.html($|[?#])/.test(url.pathname) && !url.pathname.endsWith('/')) return;
      const same = url.pathname === location.pathname || url.pathname.endsWith(pageName());
      if (same && url.hash) return;
      if (same && !url.hash) return;
      e.preventDefault();
      go(url.pathname.split('/').pop() + url.search + url.hash);
    });
  }

  function ensureRoot() {
    if (document.getElementById('sfTour')) return;
    const wrap = document.createElement('div');
    wrap.id = 'sfTour';
    wrap.hidden = true;
    wrap.innerHTML = `
      <div class="sf-tour-spot" id="sfTourSpot"></div>
      <div class="sf-tour-card" id="sfTourCard">
        <div class="sf-tour-head">
          <span class="sf-tour-mark">✦</span>
          <b id="sfTourTitle">Step 1</b>
        </div>
        <p id="sfTourText"></p>
        <div class="sf-tour-nav">
          <button type="button" class="sf-tour-btn ghost" id="sfTourPrev">« Prev</button>
          <button type="button" class="sf-tour-btn" id="sfTourEnd">End tour</button>
          <button type="button" class="sf-tour-btn gold" id="sfTourNext">Next »</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    document.getElementById('sfTourPrev').onclick = () => move(-1);
    document.getElementById('sfTourNext').onclick = () => move(1);
    document.getElementById('sfTourEnd').onclick = end;
  }

  function current() {
    return Number(sessionStorage.getItem(STEP_KEY) || 0);
  }

  function setStep(i) {
    sessionStorage.setItem(STEP_KEY, String(i));
  }

  function targetFor(step) {
    const nodes = [...document.querySelectorAll(step.sel)];
    const visible = nodes.find((el) => el.offsetParent && el.getClientRects().length);
    return visible || nodes[0] || null;
  }

  function preparePage(step) {
    if (step.hash && location.hash.replace('#', '') !== step.hash) {
      const btn = document.querySelector(`[data-section="${step.hash}"], [data-sec="${step.hash}"]`);
      if (btn) btn.click();
      else location.hash = step.hash;
    }
  }

  function place() {
    const i = current();
    const step = STEPS[i];
    if (!step) { end(); return; }
    const here = pageName();
    if (step.page !== here) {
      sessionStorage.setItem(STEP_KEY, String(i));
      go(step.page + (step.hash ? '#' + step.hash : ''));
      return;
    }
    preparePage(step);
    ensureRoot();
    const root = document.getElementById('sfTour');
    root.hidden = false;
    document.getElementById('sfTourTitle').textContent = `Step ${i + 1}: ${step.title}`;
    document.getElementById('sfTourText').textContent = step.text;
    document.getElementById('sfTourPrev').disabled = i === 0;
    document.getElementById('sfTourNext').textContent = i === STEPS.length - 1 ? 'Finish' : 'Next »';
    requestAnimationFrame(() => {
      const el = targetFor(step);
      const spot = document.getElementById('sfTourSpot');
      const card = document.getElementById('sfTourCard');
      if (!el) {
        spot.style.display = 'none';
        card.style.top = '100px';
        card.style.left = '50%';
        card.style.transform = 'translateX(-50%)';
        return;
      }
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
      const r = el.getBoundingClientRect();
      const pad = 8;
      spot.style.display = 'block';
      spot.style.top = `${Math.max(8, r.top - pad)}px`;
      spot.style.left = `${Math.max(8, r.left - pad)}px`;
      spot.style.width = `${r.width + pad * 2}px`;
      spot.style.height = `${r.height + pad * 2}px`;
      const cardW = Math.min(360, window.innerWidth - 24);
      let top = r.bottom + 16;
      if (top + 200 > window.innerHeight) top = Math.max(80, r.top - 190);
      let left = r.left;
      if (left + cardW > window.innerWidth - 12) left = window.innerWidth - cardW - 12;
      card.style.top = `${top}px`;
      card.style.left = `${Math.max(12, left)}px`;
      card.style.transform = 'none';
    });
  }

  function move(dir) {
    const next = current() + dir;
    if (next < 0) return;
    if (next >= STEPS.length) { end(); return; }
    setStep(next);
    place();
  }

  function end() {
    sessionStorage.removeItem(STEP_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    localStorage.setItem(DONE_KEY, '1');
    const root = document.getElementById('sfTour');
    if (root) root.hidden = true;
  }

  function start(at) {
    sessionStorage.setItem(PENDING_KEY, '1');
    setStep(at || 0);
    place();
  }

  function bootTour() {
    if (window.__sfTourBooted) {
      bindTransitions();
      return;
    }
    window.__sfTourBooted = true;
    bindTransitions();
    const user = window.SF && SF.state && SF.state.user;
    const tourBtn = document.getElementById('tourBtn');
    if (tourBtn) {
      tourBtn.onclick = (e) => {
        e.stopPropagation();
        start(0);
      };
    }
    if (!user) return;
    const pending = sessionStorage.getItem(PENDING_KEY);
    const resume = sessionStorage.getItem(STEP_KEY);
    if (pending || resume != null) {
      setTimeout(place, 280);
      return;
    }
    if (!localStorage.getItem(DONE_KEY)) {
      sessionStorage.setItem(PENDING_KEY, '1');
      setStep(0);
      setTimeout(place, 400);
    }
  }

  window.SFTour = { start, end, STEPS };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (window.SF && SF.ready) SF.ready.then(bootTour);
      else bootTour();
    });
  } else if (window.SF && SF.ready) {
    SF.ready.then(bootTour);
  } else {
    bootTour();
  }
  window.addEventListener('resize', () => {
    if (document.getElementById('sfTour') && !document.getElementById('sfTour').hidden) place();
  });
})();
