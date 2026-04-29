/* ========================================
   DASHBOARD.JS – User Dashboard page
   ======================================== */

// ── Section Navigation ──
function showSection(id, clickedItem) {
    // Update nav
    document.querySelectorAll('.dash-nav-item').forEach(i => i.classList.remove('active'));
    if (clickedItem) clickedItem.classList.add('active');

    // Update sections
    document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));
    const section = document.getElementById(`section-${id}`);
    if (section) section.classList.add('active');
}

// ── Application Data ──
const APPLICATIONS = [
    { id: 1, name: 'Chevening Scholarship 2026', org: 'UK FCO', country: '🇬🇧 UK', degree: "Master's", deadline: 'Nov 5, 2026', status: 'Interview', progress: 75 },
    { id: 2, name: 'Fulbright Foreign Student Program', org: 'US State Dept', country: '🇺🇸 USA', degree: 'PhD', deadline: 'Oct 12, 2026', status: 'Applied', progress: 90 },
    { id: 3, name: 'DAAD Scholarships for Postdocs', org: 'DAAD', country: '🇩🇪 Germany', degree: 'Postdoc', deadline: 'Jan 31, 2027', status: 'Preparing', progress: 35 },
    { id: 4, name: 'Gates Cambridge Scholarship', org: 'Gates Foundation', country: '🇬🇧 UK', degree: 'PhD', deadline: 'Dec 3, 2026', status: 'Preparing', progress: 20 },
    { id: 5, name: 'Australia Awards Scholarship', org: 'DFAT', country: '🇦🇺 Australia', degree: "Master's", deadline: 'Apr 30, 2026', status: 'Applied', progress: 100 },
    { id: 6, name: 'Korean Government Scholarship', org: 'NIIED', country: '🇰🇷 Korea', degree: "Master's", deadline: 'Mar 15, 2026', status: 'Accepted', progress: 100 },
    { id: 7, name: 'Erasmus Mundus JM Program', org: 'European Commission', country: '🇪🇺 Europe', degree: "Master's", deadline: 'Jan 15, 2027', status: 'Preparing', progress: 10 },
];

const SAVED_SCHOLARSHIPS = [
    SCHOLARSHIPS[0], SCHOLARSHIPS[1], SCHOLARSHIPS[3], SCHOLARSHIPS[5],
    SCHOLARSHIPS[6], SCHOLARSHIPS[8], SCHOLARSHIPS[10]
];

// ── Render Progress List ──
function renderProgressList() {
    const list = document.getElementById('progressList');
    if (!list) return;

    const top5 = APPLICATIONS.slice(0, 5);
    list.innerHTML = top5.map(app => `
    <div class="progress-item">
      <div class="progress-item-header">
        <span class="progress-item-name">${app.name.length > 34 ? app.name.substring(0, 34) + '…' : app.name}</span>
        <span class="progress-item-pct">${app.progress}%</span>
      </div>
      <div class="progress">
        <div class="progress-bar" style="width:0%;background:${getProgressColor(app.status)}" data-target="${app.progress}%"></div>
      </div>
      <div class="progress-item-sub">
        <span>${app.country}</span>
        <span class="badge ${getStatusBadge(app.status)}">${app.status}</span>
      </div>
    </div>
  `).join('');

    // Animate bars
    setTimeout(() => {
        list.querySelectorAll('.progress-bar').forEach(bar => {
            bar.style.transition = 'width 1s ease';
            bar.style.width = bar.dataset.target;
        });
    }, 200);
}

function getProgressColor(status) {
    const map = {
        Preparing: 'linear-gradient(90deg,#F59E0B,#D97706)',
        Applied: 'linear-gradient(90deg,#2563EB,#0EA5E9)',
        Interview: 'linear-gradient(90deg,#7C3AED,#A78BFA)',
        Accepted: 'linear-gradient(90deg,#10B981,#34D399)',
        Rejected: 'linear-gradient(90deg,#EF4444,#F87171)'
    };
    return map[status] || 'linear-gradient(90deg,var(--primary),var(--secondary))';
}

function getStatusBadge(status) {
    const map = {
        Preparing: 'badge-warning', Applied: 'badge-primary',
        Interview: 'badge-accent', Accepted: 'badge-success', Rejected: 'badge-danger'
    };
    return map[status] || 'badge-gray';
}

// ── Render Deadline List ──
function renderDeadlineList() {
    const list = document.getElementById('deadlineList');
    if (!list) return;

    const upcoming = [...APPLICATIONS]
        .filter(a => a.status !== 'Accepted' && a.status !== 'Rejected')
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 5);

    list.innerHTML = upcoming.map(app => {
        const days = getDaysLeft(app.deadline);
        const urgencyClass = days <= 14 ? 'deadline-urgent-badge' : (days <= 60 ? 'deadline-soon-badge' : 'deadline-ok-badge');
        const iconClass = days <= 14 ? '🔴' : (days <= 60 ? '🟡' : '🟢');
        const daysClass = days <= 14 ? 'deadline-days-urgent' : (days <= 60 ? 'deadline-days-soon' : 'deadline-days-ok');
        const daysLabel = days <= 0 ? 'Closed' : (days === 1 ? '1 day left' : `${days} days left`);

        return `
      <div class="deadline-item">
        <div class="deadline-badge ${urgencyClass}">${iconClass}</div>
        <div style="flex:1;min-width:0;">
          <div class="deadline-name">${app.name.length > 30 ? app.name.substring(0, 30) + '…' : app.name}</div>
          <div class="deadline-date ${daysClass}">${app.deadline} · ${daysLabel}</div>
        </div>
        <span class="badge ${getStatusBadge(app.status)}">${app.status}</span>
      </div>
    `;
    }).join('');
}

function getDaysLeft(dateStr) {
    const deadline = new Date(dateStr);
    const now = new Date();
    return Math.floor((deadline - now) / (1000 * 60 * 60 * 24));
}

// ── Render Activity Feed ──
function renderActivityFeed() {
    const feed = document.getElementById('activityFeed');
    if (!feed) return;

    const activities = [
        { icon: '🎤', bg: '#EDE9FE', text: '<strong>Chevening Scholarship</strong> moved to <strong>Interview</strong> stage', time: '2 hours ago' },
        { icon: '📤', bg: '#DBEAFE', text: 'You submitted application for <strong>Fulbright Program</strong>', time: '1 day ago' },
        { icon: '🔖', bg: '#D1FAE5', text: 'Saved <strong>Rhodes Scholarship</strong> to your list', time: '2 days ago' },
        { icon: '🏆', bg: '#FEF3C7', text: '<strong>Korean Government Scholarship</strong> application was <strong>Accepted!</strong> 🎉', time: '3 days ago' },
        { icon: '📅', bg: '#FEE2E2', text: 'Deadline reminder: <strong>Australia Awards</strong> closes in 54 days', time: '5 days ago' },
    ];

    feed.innerHTML = activities.map(a => `
    <div class="activity-item">
      <div class="activity-dot" style="background:${a.bg}">${a.icon}</div>
      <div class="activity-text">${a.text}</div>
      <div class="activity-time">${a.time}</div>
    </div>
  `).join('');
}

// ── Render Application Table ──
function renderAppTable(data = APPLICATIONS) {
    const tbody = document.getElementById('appTableBody');
    if (!tbody) return;

    tbody.innerHTML = data.map(app => {
        const statusClass = `s-${app.status.toLowerCase()}`;
        const urgency = getDaysLeft(app.deadline);
        const urgencyStyle = urgency <= 14 ? 'color:var(--danger);font-weight:700;' : urgency <= 60 ? 'color:var(--warning);font-weight:700;' : '';

        return `
      <tr>
        <td>
          <div class="table-scholarship-name">${app.name}</div>
          <div class="table-scholarship-org">${app.org}</div>
        </td>
        <td>${app.country}</td>
        <td>${app.degree}</td>
        <td style="${urgencyStyle}">${app.deadline}</td>
        <td style="min-width:120px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="progress" style="flex:1;height:6px;">
              <div class="progress-bar" style="width:${app.progress}%;background:${getProgressColor(app.status)};transition:none;"></div>
            </div>
            <span style="font-size:0.75rem;font-weight:700;color:var(--text-secondary);white-space:nowrap;">${app.progress}%</span>
          </div>
        </td>
        <td>
          <select class="status-select ${statusClass}" onchange="updateStatus(this, ${app.id})" onclick="event.stopPropagation()">
            <option ${app.status === 'Preparing' ? 'selected' : ''}>Preparing</option>
            <option ${app.status === 'Applied' ? 'selected' : ''}>Applied</option>
            <option ${app.status === 'Interview' ? 'selected' : ''}>Interview</option>
            <option ${app.status === 'Accepted' ? 'selected' : ''}>Accepted</option>
            <option ${app.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
          </select>
        </td>
        <td>
          <div style="display:flex;gap:6px;">
            <a href="details.html" class="btn btn-primary btn-sm" style="padding:6px 12px;font-size:0.78rem;">View</a>
            <button class="btn btn-ghost btn-sm" style="padding:6px 10px;" onclick="deleteApp(${app.id})" title="Remove">🗑️</button>
          </div>
        </td>
      </tr>
    `;
    }).join('');
}

function filterTable() {
    const query = (document.getElementById('tableSearch')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('tableStatusFilter')?.value || '';

    const filtered = APPLICATIONS.filter(app => {
        const matchQ = !query || app.name.toLowerCase().includes(query) || app.org.toLowerCase().includes(query);
        const matchS = !statusFilter || app.status === statusFilter;
        return matchQ && matchS;
    });
    renderAppTable(filtered);
}

function updateStatus(select, appId) {
    const newStatus = select.value;
    const statusClass = `s-${newStatus.toLowerCase()}`;
    select.className = `status-select ${statusClass}`;
    const app = APPLICATIONS.find(a => a.id === appId);
    if (app) app.status = newStatus;
    showToast(`Status updated to ${newStatus}`, 'success');
    renderProgressList();
    renderDeadlineList();
    updateStatusCounts();
}

function deleteApp(id) {
    const idx = APPLICATIONS.findIndex(a => a.id === id);
    if (idx !== -1) APPLICATIONS.splice(idx, 1);
    renderAppTable();
    showToast('Application removed', 'info');
    updateStatusCounts();
}

// ── Update Status Counts ──
function updateStatusCounts() {
    const counts = { Preparing: 0, Applied: 0, Interview: 0, Accepted: 0, Rejected: 0 };
    APPLICATIONS.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });

    const map = { Preparing: 'cnt-preparing', Applied: 'cnt-applied', Interview: 'cnt-interview', Accepted: 'cnt-accepted', Rejected: 'cnt-rejected' };
    Object.entries(map).forEach(([status, elId]) => {
        const el = document.getElementById(elId);
        if (el) el.textContent = counts[status];
    });

    const total = APPLICATIONS.length || 1;
    document.querySelectorAll('.status-card').forEach(card => {
        const statusKey = card.classList[1].replace('status-', '');
        const cap = statusKey.charAt(0).toUpperCase() + statusKey.slice(1);
        const bar = card.querySelector('.status-bar-fill');
        if (bar) {
            const pct = Math.round(((counts[cap] || 0) / total) * 100);
            bar.style.width = pct + '%';
        }
    });
}

// ── Render Saved Grid ──
function renderSavedGrid() {
    const grid = document.getElementById('savedGrid');
    if (!grid) return;

    grid.innerHTML = SAVED_SCHOLARSHIPS.map(s => `
    <div class="result-card">
      <div class="card-top">
        <div class="card-logo" style="background:${s.color}15;font-size:1.5rem;">${s.icon}</div>
        <button class="card-save-btn saved" onclick="this.closest('.result-card').remove();showToast('Removed from saved','info')" title="Remove">🔖</button>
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
        <a href="details.html" class="btn btn-primary btn-sm">View Details</a>
        <button class="btn btn-outline btn-sm" onclick="showToast('Now tracking: ${s.title.replace(/'/g, "\\'")}','success')">📊 Track</button>
      </div>
    </div>
  `).join('');
}

// ── Render Deadline Calendar ──
function renderDeadlineCalendar() {
    const cal = document.getElementById('deadlineCalendar');
    if (!cal) return;

    const byMonth = {};
    APPLICATIONS.forEach(app => {
        const d = new Date(app.deadline);
        const key = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        if (!byMonth[key]) byMonth[key] = [];
        byMonth[key].push(app);
    });

    cal.innerHTML = Object.entries(byMonth).map(([month, apps]) => `
    <div class="deadline-month">
      <div class="deadline-month-header">📅 ${month}</div>
      <div class="deadline-month-items">
        ${apps.map(app => {
        const d = new Date(app.deadline);
        const days = getDaysLeft(app.deadline);
        const urgency = days <= 14 ? 'urgent' : days <= 60 ? 'soon' : '';
        return `
            <div class="deadline-cal-item">
              <div class="cal-date ${urgency}">
                <span class="cal-day">${d.getDate()}</span>
                <span class="cal-month">${d.toLocaleDateString('en-US', { month: 'short' })}</span>
              </div>
              <div class="cal-info">
                <div class="cal-name">${app.name}</div>
                <div class="cal-meta">${app.country} · ${app.degree} · <span class="badge ${getStatusBadge(app.status)}">${app.status}</span></div>
              </div>
              ${days <= 14 ? '<span class="badge badge-danger">⚡ Urgent</span>' : days <= 60 ? '<span class="badge badge-warning">⏰ Soon</span>' : ''}
            </div>
          `;
    }).join('')}
      </div>
    </div>
  `).join('');
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
    renderProgressList();
    renderDeadlineList();
    renderActivityFeed();
    renderAppTable();
    renderSavedGrid();
    renderDeadlineCalendar();
    updateStatusCounts();

    // Animate status card bars on load
    setTimeout(() => {
        document.querySelectorAll('.status-bar-fill').forEach(bar => {
            const width = bar.style.width;
            bar.style.width = '0';
            bar.style.transition = 'width 1s ease';
            setTimeout(() => bar.style.width = width, 100);
        });
    }, 300);
});
