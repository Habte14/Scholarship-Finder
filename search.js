document.addEventListener('DOMContentLoaded', () => {
  SF.ready.then(() => {
  SF.mountChrome('search');
  const params = new URLSearchParams(location.search);
  const PAGE = 6;
  let page = 1;
  let view = 'grid';

  const labels = {
    bachelor: "Bachelor's", master: "Master's", phd: 'PhD', postdoc: 'Postdoc',
    full: 'Fully funded', partial: 'Partial', stem: 'STEM', engineering: 'Engineering',
    business: 'Business', medicine: 'Medicine', arts: 'Arts', law: 'Law', social: 'Social sciences', education: 'Education'
  };

  document.getElementById('countryList').innerHTML = SF.COUNTRIES.map((c) =>
    `<label class="check"><input type="checkbox" name="country" value="${c.id}"> ${c.flag} ${c.label}</label>`).join('');
  document.getElementById('degreeList').innerHTML = ['bachelor', 'master', 'phd', 'postdoc'].map((d) =>
    `<label class="check"><input type="checkbox" name="degree" value="${d}"> ${labels[d]}</label>`).join('');
  document.getElementById('fieldList').innerHTML = SF.FIELDS.map((f) =>
    `<label class="check"><input type="checkbox" name="field" value="${f.id}"> ${f.icon} ${f.label}</label>`).join('');

  const setChecked = (name, values) => {
    values.forEach((v) => {
      const el = document.querySelector(`input[name="${name}"][value="${v}"]`);
      if (el) el.checked = true;
    });
  };
  document.getElementById('topSearch').value = params.get('q') || '';
  if (params.get('country')) setChecked('country', params.get('country').split(',').filter(Boolean));
  if (params.get('degree')) setChecked('degree', params.get('degree').split(',').filter(Boolean));
  if (params.get('field')) setChecked('field', params.get('field').split(',').filter(Boolean));
  if (params.get('funding')) setChecked('funding', params.get('funding').split(',').filter(Boolean));
  document.getElementById('sortBy').value = params.get('sort') || 'newest';

  const selected = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);

  function apply() {
    const q = document.getElementById('topSearch').value.trim().toLowerCase();
    const countries = selected('country');
    const degrees = selected('degree');
    const fields = selected('field');
    const fundings = selected('funding');
    const deadline = document.querySelector('input[name="deadline"]:checked')?.value;
    const sortBy = document.getElementById('sortBy').value;

    let list = SF.SCHOLARSHIPS.filter((s) => {
      const blob = `${s.title} ${s.org} ${s.fieldLabel} ${s.countryLabel}`.toLowerCase();
      const matchQ = !q || blob.includes(q);
      const matchC = !countries.length || countries.includes(s.country);
      const matchD = !degrees.length || degrees.includes(s.degree);
      const matchF = !fields.length || fields.includes(s.field);
      const matchFund = !fundings.length || fundings.includes(s.funding);
      const days = SF.daysLeft(s.deadlineISO);
      const matchDl = !deadline || (days > 0 && days <= Number(deadline));
      return matchQ && matchC && matchD && matchF && matchFund && matchDl;
    });

    if (sortBy === 'deadline') list.sort((a, b) => SF.daysLeft(a.deadlineISO) - SF.daysLeft(b.deadlineISO));
    else if (sortBy === 'amount') list.sort((a, b) => b.amountValue - a.amountValue);
    else if (sortBy === 'newest') list.sort((a, b) => b.id - a.id);
    else list.sort((a, b) => (SF.matchScore(b) || 0) - (SF.matchScore(a) || 0) || Number(b.featured) - Number(a.featured) || Number(b.id) - Number(a.id));

    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (countries.length) next.set('country', countries.join(','));
    if (degrees.length) next.set('degree', degrees.join(','));
    if (fields.length) next.set('field', fields.join(','));
    if (fundings.length) next.set('funding', fundings.join(','));
    if (sortBy !== 'newest') next.set('sort', sortBy);
    history.replaceState(null, '', `search.html${next.toString() ? `?${next}` : ''}`);

    document.getElementById('resultCount').textContent = list.length;
    const tags = [...countries, ...degrees, ...fields, ...fundings].map((v) => {
      const c = SF.COUNTRIES.find((x) => x.id === v);
      return `<button class="active-tag" data-remove="${v}">${c ? c.label : (labels[v] || v)} ×</button>`;
    }).join('');
    document.getElementById('activeTags').innerHTML = tags;
    document.querySelectorAll('[data-remove]').forEach((b) => b.onclick = () => {
      const el = document.querySelector(`input[value="${b.dataset.remove}"]:checked`);
      if (el) el.checked = false;
      page = 1; apply();
    });

    const start = (page - 1) * PAGE;
    const slice = list.slice(start, start + PAGE);
    const grid = document.getElementById('resultsGrid');
    grid.classList.toggle('list-view', view === 'list');
    grid.innerHTML = slice.length ? slice.map((s) => SF.cardHTML(s)).join('') : `
      <div class="empty-state"><div class="empty-icon">🔍</div><h3 class="empty-title">Nothing matches those filters</h3><p>Clear a filter or try a broader field.</p></div>`;
    SF.bindCardActions(grid);

    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const pager = document.getElementById('pagination');
    pager.style.display = list.length ? 'flex' : 'none';
    pager.innerHTML = `<button class="page-btn" ${page === 1 ? 'disabled' : ''} data-go="${page - 1}">←</button>` +
      Array.from({ length: pages }, (_, i) => `<button class="page-num ${i + 1 === page ? 'active' : ''}" data-go="${i + 1}">${i + 1}</button>`).join('') +
      `<button class="page-btn" ${page === pages ? 'disabled' : ''} data-go="${page + 1}">→</button>`;
    pager.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { page = Number(b.dataset.go); apply(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  document.getElementById('applySearch').onclick = () => { page = 1; apply(); };
  document.getElementById('topSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { page = 1; apply(); } });
  document.getElementById('sortBy').onchange = () => { page = 1; apply(); };
  document.querySelectorAll('#sidebar input').forEach((i) => i.addEventListener('change', () => { page = 1; apply(); }));
  document.getElementById('clearBtn').onclick = () => {
    document.querySelectorAll('#sidebar input[type="checkbox"]').forEach((i) => { i.checked = false; });
    document.querySelector('input[name="deadline"][value=""]').checked = true;
    document.getElementById('topSearch').value = '';
    page = 1; apply();
  };
  document.querySelectorAll('.view-btn').forEach((b) => b.onclick = () => {
    document.querySelectorAll('.view-btn').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    view = b.dataset.view;
    apply();
  });
  document.getElementById('filterFab').onclick = () => document.getElementById('sidebar').classList.toggle('open');
  apply();
  });
});
