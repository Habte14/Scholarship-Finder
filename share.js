document.addEventListener('DOMContentLoaded', () => {
  SF.ready.then(async () => {
    SF.mountChrome('search');
    const root = document.getElementById('shareRoot');
    const token = new URLSearchParams(location.search).get('t');
    if (!token) {
      root.innerHTML = `<div class="empty-state"><h3 class="empty-title">No shortlist link</h3><p>Ask the student to share their list from the dashboard.</p></div>`;
      return;
    }
    try {
      const data = await SFApi.get(`/share/${token}`);
      document.title = `${data.title} — ScholarshipFinder`;
      const cards = (data.scholarships || []).map((raw) => SF.enrich(raw));
      root.innerHTML = `
        <div class="section-tag">Shared shortlist</div>
        <h1 class="page-title">${data.title || 'Shortlist'}</h1>
        <p class="text-muted">${data.firstName} shared these awards for a second opinion. You can open the official portal from each card.</p>
        ${data.note ? `<p style="margin:18px 0;padding:16px;border-radius:14px;background:var(--accent-soft)"><strong>Their note.</strong> ${String(data.note).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</p>` : ''}
        <div class="results-grid" style="margin-top:24px">${cards.length ? cards.map((s) => SF.cardHTML(s)).join('') : '<p class="text-muted">This list is empty.</p>'}</div>`;
      SF.bindCardActions(root);
    } catch (err) {
      root.innerHTML = `<div class="empty-state"><h3 class="empty-title">Link not found</h3><p>${err.message}</p></div>`;
    }
  });
});
