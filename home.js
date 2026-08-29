document.addEventListener('DOMContentLoaded', () => {
  SF.ready.then(() => {
  SF.mountChrome('home');

  const country = document.getElementById('filterCountry');
  country.innerHTML = `<option value="">Any country</option>` + SF.COUNTRIES.map((c) => `<option value="${c.id}">${c.flag} ${c.label}</option>`).join('');
  document.getElementById('filterField').innerHTML = `<option value="">Any field</option>` + SF.FIELDS.map((f) => `<option value="${f.id}">${f.icon} ${f.label}</option>`).join('');
  document.getElementById('quizField').innerHTML = SF.FIELDS.map((f) => `<option value="${f.id}">${f.label}</option>`).join('');

  const goSearch = () => {
    const params = new URLSearchParams({
      q: document.getElementById('heroSearchInput').value.trim(),
      country: country.value,
      degree: document.getElementById('filterDegree').value,
      field: document.getElementById('filterField').value
    });
    (window.sfGo || ((h) => { location.href = h; }))(`search.html?${params}`);
  };
  document.getElementById('heroSearchBtn').onclick = goSearch;
  document.getElementById('heroSearchInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') goSearch(); });

  const box = document.getElementById('suggestBox');
  const input = document.getElementById('heroSearchInput');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { box.hidden = true; return; }
    const hits = SF.SCHOLARSHIPS.filter((s) => `${s.title} ${s.org} ${s.countryLabel} ${s.fieldLabel}`.toLowerCase().includes(q)).slice(0, 5);
    if (!hits.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = hits.map((s) => `<button type="button" data-id="${s.id}"><strong>${s.title}</strong><div class="text-muted">${s.countryLabel} · ${s.degreeLabel}</div></button>`).join('');
    box.querySelectorAll('button').forEach((b) => b.onclick = () => { (window.sfGo || ((h) => { location.href = h; }))(`details.html?id=${b.dataset.id}`); });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#heroSearch')) box.hidden = true; });

  let cat = 'all';
  const renderFeatured = () => {
    const grid = document.getElementById('featuredGrid');
    const list = SF.SCHOLARSHIPS.filter((s) => {
      if (cat === 'all') return true;
      if (cat === 'full') return s.funding === 'full';
      if (cat === 'eu') return s.region === 'europe';
      if (cat === 'asia') return s.region === 'asia';
      return s.cat.includes(cat);
    }).sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 6);
    grid.innerHTML = list.map((s) => SF.cardHTML(s)).join('');
    SF.bindCardActions(grid);
  };
  document.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll('.cat-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      cat = tab.dataset.cat;
      renderFeatured();
    };
  });
  renderFeatured();

  document.getElementById('fieldsGrid').innerHTML = SF.FIELDS.map((f) => {
    const n = SF.SCHOLARSHIPS.filter((s) => s.field === f.id).length;
    return `<a class="field-card" href="search.html?field=${f.id}"><div class="field-icon">${f.icon}</div><div class="field-name">${f.label}</div><div class="field-count">${n} curated awards</div></a>`;
  }).join('');

  document.getElementById('homeGuides').innerHTML = SF.GUIDES.slice(0, 3).map((g) => `
    <a class="guide-card" href="guides.html#${g.id}">
      <span class="badge badge-gold">${g.tag}</span>
      <h3>${g.title}</h3>
      <p>${g.excerpt}</p>
      <span class="text-muted">${g.read} read</span>
    </a>`).join('');

  document.getElementById('faqList').innerHTML = SF.FAQS.map((f, i) => `
    <div class="faq-item ${i === 0 ? 'open' : ''}">
      <button type="button">${f.q}<span>${i === 0 ? '–' : '+'}</span></button>
      <p>${f.a}</p>
    </div>`).join('');
  document.querySelectorAll('.faq-item button').forEach((btn) => {
    btn.onclick = () => {
      const item = btn.parentElement;
      const open = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach((el) => { el.classList.remove('open'); el.querySelector('span').textContent = '+'; });
      if (!open) { item.classList.add('open'); btn.querySelector('span').textContent = '–'; }
    };
  });

  document.getElementById('quizForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const p = new URLSearchParams({ degree: fd.get('degree'), field: fd.get('field'), funding: fd.get('funding') });
    (window.sfGo || ((h) => { location.href = h; }))(`search.html?${p}`);
  };

  const stats = document.querySelectorAll('[data-count]');
  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    stats.forEach((el) => {
      const target = Number(el.dataset.count);
      let cur = 0;
      const step = Math.max(1, Math.round(target / 30));
      const t = setInterval(() => {
        cur = Math.min(target, cur + step);
        el.textContent = cur;
        if (cur >= target) clearInterval(t);
      }, 30);
    });
    io.disconnect();
  }, { threshold: 0.4 });
  if (stats[0]) io.observe(stats[0]);
  });
});
