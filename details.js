/* ========================================
   DETAILS.JS – Scholarship Details page
   ======================================== */

// ── Tab Switching ──
function switchTab(clickedTab) {
    const tabName = clickedTab.dataset.tab;

    // Update tab buttons
    document.querySelectorAll('.details-tab').forEach(t => t.classList.remove('active'));
    clickedTab.classList.add('active');

    // Update panels
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    const panel = document.getElementById(`tab-${tabName}`);
    if (panel) {
        panel.classList.add('active');
        panel.style.animation = 'none';
        panel.offsetHeight; // reflow
        panel.style.animation = 'fadeIn 0.3s ease';
    }
}

// ── Save Scholarship ──
let isSaved = false;
function toggleSave() {
    isSaved = !isSaved;
    const btn = document.getElementById('saveBtn');
    if (!btn) return;
    if (isSaved) {
        btn.textContent = '🔖 Saved!';
        btn.classList.add('saved');
        showToast('Saved to your scholarship list!', 'success');
    } else {
        btn.textContent = '🔖 Save Scholarship';
        btn.classList.remove('saved');
        showToast('Removed from saved', 'info');
    }
}

// ── Track Application ──
let isTracked = false;
function toggleTrack() {
    isTracked = !isTracked;
    const btn = document.getElementById('trackBtn');
    if (!btn) return;
    if (isTracked) {
        btn.textContent = '✅ Tracking';
        btn.classList.add('tracked');
        showToast('Application added to your Dashboard!', 'success');
    } else {
        btn.textContent = '📊 Track Application';
        btn.classList.remove('tracked');
        showToast('Removed from tracking', 'info');
    }
}

// ── Share ──
function shareScholarship(platform) {
    const url = window.location.href;
    const title = 'Chevening Scholarship 2026 – ScholarshipFinder';
    const urls = {
        twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
        linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
    };
    if (urls[platform]) window.open(urls[platform], '_blank', 'width=600,height=400');
}

function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
        showToast('Link copied to clipboard!', 'success');
    }).catch(() => {
        showToast('Could not copy link', 'error');
    });
}

// ── Countdown Timer ──
function updateCountdown() {
    const deadline = new Date('2026-11-05T23:59:59');
    const now = new Date();
    const diff = deadline - now;

    if (diff <= 0) {
        const el = document.getElementById('countdown');
        if (el) el.innerHTML = '<div style="text-align:center;color:var(--danger);font-weight:700;">Application Closed</div>';
        return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hrs = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const min = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    const setEl = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val).padStart(2, '0');
    };

    setEl('cd-days', days);
    setEl('cd-hrs', hrs);
    setEl('cd-min', min);
}

// ── Document Checklist ──
let checkedDocs = 0;
const totalDocs = 9;

function toggleDoc(item) {
    item.classList.toggle('checked');
    checkedDocs = document.querySelectorAll('.doc-item.checked').length;
    const pct = Math.round((checkedDocs / totalDocs) * 100);
    const bar = document.getElementById('docProgressBar');
    const txt = document.getElementById('docProgressText');
    if (bar) bar.style.width = pct + '%';
    if (txt) txt.textContent = `${checkedDocs} / ${totalDocs}`;

    if (checkedDocs === totalDocs) {
        showToast('All documents ready! 🎉', 'success');
    }
}

// ── Apply Button Animation ──
function setupApplyBtn() {
    const btn = document.getElementById('applyBtn');
    if (!btn) return;
    btn.addEventListener('click', e => {
        // Pulse effect
        btn.style.transform = 'scale(0.97)';
        setTimeout(() => btn.style.transform = '', 150);
    });
}

// ── Similar Scholarships ──
function renderSimilarScholarships() {
    const grid = document.getElementById('similarGrid');
    if (!grid) return;

    const similar = SCHOLARSHIPS.filter(s => s.country === 'uk' || s.funding === 'full').slice(0, 3);
    grid.innerHTML = similar.map(s => `
    <div class="scholarship-card" onclick="window.scrollTo({top:0,behavior:'smooth'})">
      <div class="card-top">
        <div class="card-logo" style="background:${s.color}15;font-size:1.5rem;">${s.icon}</div>
        <button class="card-save-btn" title="Save">🔖</button>
      </div>
      <div>
        <div class="card-title">${s.title}</div>
        <div class="card-org">${s.org}</div>
      </div>
      <div class="card-badges">
        <span class="badge ${s.funding === 'full' ? 'badge-success' : 'badge-warning'}">${s.fundingLabel}</span>
        <span class="badge badge-primary">${s.degreeLabel}</span>
      </div>
      <div class="card-deadline">
        <span>Deadline: <strong>${s.deadline}</strong></span>
        <span style="color:${s.daysLeft <= 14 ? 'var(--danger)' : s.daysLeft <= 60 ? 'var(--warning)' : 'var(--success)'};font-weight:700;">${s.daysLeft} days</span>
      </div>
      <div class="card-actions">
        <a href="details.html" class="btn btn-primary btn-sm w-100">View Details</a>
      </div>
    </div>
  `).join('');
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    updateCountdown();
    setInterval(updateCountdown, 60000);
    setupApplyBtn();
    renderSimilarScholarships();
});
