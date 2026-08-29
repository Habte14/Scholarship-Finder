document.addEventListener('DOMContentLoaded', () => {
  SF.ready.then(() => {
  SF.mountChrome('search');
  const items = SF.state.compare.map((id) => SF.getScholarship(id)).filter(Boolean);
  const root = document.getElementById('compareRoot');
  if (!items.length) {
    root.innerHTML = `<div class="empty-state"><h3 class="empty-title">Nothing to compare yet</h3><p>Open search and tap ⇄ on up to three cards.</p><a class="btn btn-primary" href="search.html">Browse scholarships</a></div>`;
    return;
  }
  const rows = [
    ['Award', (s) => `<b>${s.title}</b><div class="text-muted">${s.org}</div>`],
    ['Match', (s) => SF.matchScore(s) ? `${SF.matchScore(s)}%` : 'Sign in for a score'],
    ['Country', (s) => s.countryLabel],
    ['Degree', (s) => s.degreeLabel],
    ['Field', (s) => s.fieldLabel],
    ['Funding', (s) => s.fundingLabel],
    ['Amount', (s) => s.amount],
    ['Deadline', (s) => `${s.deadline} · ${SF.urgency(s).label}`],
    ['Duration', (s) => s.duration],
    ['Language', (s) => s.language],
    ['Selectivity', (s) => s.acceptance],
    ['', (s) => `<a class="btn btn-primary btn-sm" href="details.html?id=${s.id}">Details</a> <button class="btn btn-ghost btn-sm" data-drop="${s.id}">Remove</button>`]
  ];
  root.innerHTML = `<table class="compare-table"><thead><tr><th></th>${items.map((s) => `<th>${s.icon} ${s.countryLabel}</th>`).join('')}</tr></thead><tbody>${rows.map(([label, fn]) => `<tr><td>${label}</td>${items.map((s) => `<td>${fn(s)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  root.querySelectorAll('[data-drop]').forEach((b) => b.onclick = () => { SF.toggleCompare(Number(b.dataset.drop)); location.reload(); });
  });
});
