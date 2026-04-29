/* ========================================
   HOME.JS – Home page interactivity
   ======================================== */

// ── Counter Animation ──
function animateCounters() {
    const stats = document.querySelectorAll('.stat-value[data-count]');
    stats.forEach(el => {
        const target = parseInt(el.dataset.count, 10);
        const suffix = el.dataset.suffix || (target > 1000 ? '+' : '');
        const duration = 2000;
        const step = target / (duration / 16);
        let current = 0;

        const timer = setInterval(() => {
            current = Math.min(current + step, target);
            const display = target >= 1000 ? Math.round(current).toLocaleString() : Math.round(current);
            el.textContent = display + suffix;
            if (current >= target) clearInterval(timer);
        }, 16);
    });
}

// Trigger counters when hero is in view
const heroObs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
        animateCounters();
        heroObs.disconnect();
    }
}, { threshold: 0.3 });

const heroStats = document.querySelector('.hero-stats');
if (heroStats) heroObs.observe(heroStats);

// ── Hero Search ──
function doSearch() {
    const query = document.getElementById('heroSearchInput')?.value.trim() || '';
    const country = document.getElementById('filterCountry')?.value || '';
    const degree = document.getElementById('filterDegree')?.value || '';
    const field = document.getElementById('filterField')?.value || '';
    const params = new URLSearchParams({ q: query, country, degree, field });
    window.location.href = `search.html?${params}`;
}

const heroSearchInput = document.getElementById('heroSearchInput');
if (heroSearchInput) {
    heroSearchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') doSearch();
    });
}

// ── Scholarship Card Renderer ──
function createScholarshipCard(s, saved = false) {
    const urgencyClass = s.daysLeft <= 14 ? '' : (s.daysLeft <= 60 ? 'safe' : 'safe');
    const urgencyColor = s.daysLeft <= 14 ? 'var(--danger)' : (s.daysLeft <= 60 ? 'var(--warning)' : 'var(--success)');
    const deadlineText = s.daysLeft <= 0 ? 'Closed' : (s.daysLeft === 1 ? '1 day left' : `${s.daysLeft} days left`);

    return `
    <div class="scholarship-card" data-id="${s.id}">
      <div class="card-top">
        <div class="card-logo" style="background:${s.color}20;">${s.icon}</div>
        <button class="card-save-btn${saved ? ' saved' : ''}" onclick="toggleCardSave(this, ${s.id})" title="Save scholarship">
          ${saved ? '🔖' : '🔖'}
        </button>
      </div>
      <div>
        <div class="card-title">${s.title}</div>
        <div class="card-org">${s.org}</div>
      </div>
      <div class="card-badges">
        <span class="badge ${s.funding === 'full' ? 'badge-success' : 'badge-warning'}">${s.fundingLabel}</span>
        <span class="badge badge-primary">${s.degreeLabel}</span>
        <span class="badge badge-gray">${s.countryLabel}</span>
      </div>
      <div class="card-meta">
        <div class="card-meta-item">
          <span class="card-meta-icon">💰</span>
          <span class="card-meta-val">${s.amount}</span>
        </div>
        <div class="card-meta-item">
          <span class="card-meta-icon">📚</span>
          <span class="card-meta-val">${s.fieldLabel}</span>
        </div>
      </div>
      <div class="card-deadline">
        <span class="card-deadline-label">Deadline: <strong>${s.deadline}</strong></span>
        <span class="card-deadline-val" style="color:${urgencyColor}">${deadlineText}</span>
      </div>
      <div class="card-actions">
        <a href="details.html" class="btn btn-primary btn-sm">View Details</a>
        <button class="btn btn-outline btn-sm" onclick="trackScholarship(${s.id}, '${s.title}')">📊 Track</button>
      </div>
    </div>
  `;
}

// ── Category Tabs ──
let currentCat = 'all';

function setupCategoryTabs() {
    const tabs = document.querySelectorAll('.cat-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentCat = tab.dataset.cat;
            renderFeaturedCards();
        });
    });
}

function renderFeaturedCards() {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;

    const filtered = SCHOLARSHIPS.filter(s => s.cat.includes(currentCat)).slice(0, 6);

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;text-align:center;padding:40px 0;color:var(--text-muted);">No scholarships found in this category 🔍</div>';
        return;
    }

    grid.innerHTML = filtered.map(s => createScholarshipCard(s)).join('');

    // Animate cards
    grid.querySelectorAll('.scholarship-card').forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, i * 80);
    });
}

// ── Save Card Toggle ──
const savedSet = new Set(JSON.parse(localStorage.getItem('sf_saved') || '[]'));

function toggleCardSave(btn, id) {
    if (savedSet.has(id)) {
        savedSet.delete(id);
        btn.classList.remove('saved');
        btn.innerHTML = '🔖';
        showToast('Removed from saved', 'info');
    } else {
        savedSet.add(id);
        btn.classList.add('saved');
        btn.innerHTML = '🔖';
        showToast('Saved! View in your Dashboard', 'success');
    }
    localStorage.setItem('sf_saved', JSON.stringify([...savedSet]));
}

// ── Track Scholarship ──
function trackScholarship(id, title) {
    showToast(`Now tracking: ${title}`, 'success');
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    setupCategoryTabs();
    renderFeaturedCards();
});
