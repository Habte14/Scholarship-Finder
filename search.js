/* ========================================
   SEARCH.JS – Search Results page
   ======================================== */

let currentView = 'grid';
let currentPage = 1;
const PAGE_SIZE = 6;
let filteredScholarships = [...SCHOLARSHIPS];

// ── Parse URL Params on Load ──
function parseUrlParams() {
    const p = new URLSearchParams(window.location.search);
    if (p.get('q')) {
        const input = document.getElementById('topSearch');
        if (input) input.value = p.get('q');
    }
}

// ── Filter Logic ──
function applyFilters() {
    const query = (document.getElementById('topSearch')?.value || '').toLowerCase();
    const sortBy = document.getElementById('sortBy')?.value || 'relevance';

    // Collect checked countries
    const countries = [...document.querySelectorAll('#country-list input:checked')].map(i => i.value);
    const degrees = [...document.querySelectorAll('.filter-section-body input[value="bachelor"],.filter-section-body input[value="master"],.filter-section-body input[value="phd"],.filter-section-body input[value="postdoc"],.filter-section-body input[value="diploma"]')].filter(i => i.checked).map(i => i.value);
    const fundings = [...document.querySelectorAll('.filter-section-body input[value="full"],.filter-section-body input[value="partial"],.filter-section-body input[value="tuition"],.filter-section-body input[value="living"],.filter-section-body input[value="research"]')].filter(i => i.checked).map(i => i.value);

    filteredScholarships = SCHOLARSHIPS.filter(s => {
        const matchQuery = !query || s.title.toLowerCase().includes(query) || s.org.toLowerCase().includes(query) || s.fieldLabel.toLowerCase().includes(query);
        const matchCountry = countries.length === 0 || countries.includes(s.country);
        const matchDegree = degrees.length === 0 || degrees.includes(s.degree);
        const matchFunding = fundings.length === 0 || fundings.includes(s.funding);
        return matchQuery && matchCountry && matchDegree && matchFunding;
    });

    // Sort
    if (sortBy === 'deadline') {
        filteredScholarships.sort((a, b) => a.daysLeft - b.daysLeft);
    } else if (sortBy === 'newest') {
        filteredScholarships.sort((a, b) => b.id - a.id);
    }

    // Update count
    const countEl = document.getElementById('resultCount');
    if (countEl) countEl.textContent = filteredScholarships.length.toLocaleString();

    // Update active tags
    updateActiveTags({ countries, degrees, fundings });

    // Update clear button
    const clearBtn = document.getElementById('clearBtn');
    if (clearBtn) clearBtn.style.display = (countries.length + degrees.length + fundings.length) > 0 ? 'block' : 'none';

    currentPage = 1;
    renderPage();
}

// ── Active Filter Tags ──
const LABEL_MAP = {
    us: '🇺🇸 USA', uk: '🇬🇧 UK', ca: '🇨🇦 Canada', au: '🇦🇺 Australia', de: '🇩🇪 Germany', cn: '🇨🇳 China', jp: '🇯🇵 Japan', nl: '🇳🇱 Netherlands',
    bachelor: "Bachelor's", master: "Master's", phd: 'PhD', postdoc: 'Postdoc', diploma: 'Diploma',
    full: 'Fully Funded', partial: 'Partial', tuition: 'Tuition Only', living: 'Living Stipend', research: 'Research Grant'
};

function updateActiveTags({ countries, degrees, fundings }) {
    const container = document.getElementById('activeTags');
    if (!container) return;
    const all = [...countries, ...degrees, ...fundings];
    if (all.length === 0) { container.style.display = 'none'; return; }
    container.style.display = 'flex';
    container.innerHTML = all.map(v => `
    <span class="active-tag" onclick="removeFilter('${v}')">
      ${LABEL_MAP[v] || v}
      <span class="active-tag-remove">×</span>
    </span>
  `).join('');
}

function removeFilter(value) {
    const checkbox = document.querySelector(`input[value="${value}"]`);
    if (checkbox) { checkbox.checked = false; applyFilters(); }
}

function clearFilters() {
    document.querySelectorAll('.sidebar input[type="checkbox"]').forEach(i => i.checked = false);
    document.querySelectorAll('.sidebar input[type="radio"]').forEach(i => i.checked = false);
    const topSearch = document.getElementById('topSearch');
    if (topSearch) topSearch.value = '';
    applyFilters();
}

// ── Collapsible Filter Sections ──
function toggleFilter(id) {
    const body = document.getElementById(`body-${id}`);
    const toggle = document.getElementById(`toggle-${id}`);
    if (!body) return;
    body.classList.toggle('collapsed');
    if (toggle) toggle.textContent = body.classList.contains('collapsed') ? '▼' : '▲';
}

// ── Country Search ──
function filterOptions(inputId, listId) {
    const query = document.getElementById(inputId)?.value.toLowerCase() || '';
    const items = document.querySelectorAll(`#${listId} .checkbox-item`);
    items.forEach(item => {
        item.style.display = item.textContent.toLowerCase().includes(query) ? '' : 'none';
    });
}

// ── View Toggle ──
function setView(view) {
    currentView = view;
    const grid = document.getElementById('resultsGrid');
    if (!grid) return;
    document.getElementById('gridView')?.classList.toggle('active', view === 'grid');
    document.getElementById('listView')?.classList.toggle('active', view === 'list');
    grid.classList.toggle('list-view', view === 'list');
}

// ── Render Page ──
function renderPage() {
    const grid = document.getElementById('resultsGrid');
    if (!grid) return;

    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = filteredScholarships.slice(start, start + PAGE_SIZE);

    if (pageItems.length === 0) {
        grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3 class="empty-title">No scholarships found</h3>
        <p class="empty-desc">Try adjusting your filters or search term</p>
        <button class="btn btn-primary" onclick="clearFilters()">Clear Filters</button>
      </div>
    `;
        document.getElementById('pagination').style.display = 'none';
        return;
    }

    document.getElementById('pagination').style.display = 'flex';

    grid.innerHTML = pageItems.map((s, idx) => `
    <div class="result-card${s.featured ? ' featured' : ''}" style="animation-delay:${idx * 60}ms" onclick="window.location='details.html'">
      ${s.featured ? '<div class="featured-ribbon">⭐ Featured</div>' : ''}
      <div class="card-top">
        <div class="card-logo" style="background:${s.color}15;font-size:1.5rem;">${s.icon}</div>
        <button class="card-save-btn" onclick="event.stopPropagation();saveCard(this,${s.id})" title="Save">🔖</button>
      </div>
      <div>
        <div class="card-title">${s.title}</div>
        <div class="card-org">${s.org}</div>
      </div>
      <div class="card-badges">
        <span class="badge ${s.funding === 'full' ? 'badge-success' : 'badge-warning'}">${s.fundingLabel}</span>
        <span class="badge badge-primary">${s.degreeLabel}</span>
      </div>
      <div class="card-meta">
        <div class="card-meta-item"><span class="card-meta-icon">🌍</span><span class="card-meta-val">${s.countryLabel}</span></div>
        <div class="card-meta-item"><span class="card-meta-icon">💰</span><span class="card-meta-val">${s.amount}</span></div>
      </div>
      <div class="card-deadline">
        <span>Deadline: <strong>${s.deadline}</strong></span>
        <span style="color:${s.daysLeft <= 14 ? 'var(--danger)' : s.daysLeft <= 60 ? 'var(--warning)' : 'var(--success)'};font-weight:700;">${s.daysLeft} days left</span>
      </div>
      <div class="card-actions" onclick="event.stopPropagation()">
        <a href="details.html" class="btn btn-primary btn-sm">View Details</a>
        <button class="btn btn-outline btn-sm" onclick="saveCard(this,${s.id})">🔖 Save</button>
        <button class="btn btn-sm" style="background:var(--primary-50);color:var(--primary);border:1.5px solid var(--primary-100);border-radius:var(--radius-full);padding:7px 12px;font-size:0.82rem;font-weight:600;cursor:pointer;" onclick="window.showToast('Now tracking: ${s.title.replace(/'/g, "\\'")}','success')">📊</button>
      </div>
    </div>
  `).join('');

    // Fade in
    grid.querySelectorAll('.result-card').forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(16px)';
        card.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
        setTimeout(() => { card.style.opacity = '1'; card.style.transform = ''; }, 50 + i * 60);
    });

    renderPagination();
}

// ── Pagination ──
function renderPagination() {
    const totalPages = Math.ceil(filteredScholarships.length / PAGE_SIZE);
    const numbersEl = document.getElementById('pageNumbers');
    if (!numbersEl) return;

    numbersEl.innerHTML = '';
    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = `page-num${i === currentPage ? ' active' : ''}`;
        btn.textContent = i;
        btn.onclick = () => { currentPage = i; renderPage(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
        numbersEl.appendChild(btn);
    }

    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (prevBtn) prevBtn.disabled = currentPage === 1;
    if (nextBtn) nextBtn.disabled = currentPage === totalPages;
}

function goPage(dir) {
    const totalPages = Math.ceil(filteredScholarships.length / PAGE_SIZE);
    if (dir === 'prev' && currentPage > 1) currentPage--;
    if (dir === 'next' && currentPage < totalPages) currentPage++;
    renderPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Save Card ──
function saveCard(btn, id) {
    btn.textContent = '🔖 Saved!';
    btn.style.color = 'var(--warning)';
    showToast('Scholarship saved to your dashboard!', 'success');
}

// ── Mobile Filters Toggle ──
function toggleMobileFilters() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.style.display = sidebar.style.display === 'none' ? 'block' : 'none';
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    parseUrlParams();
    applyFilters();
});
