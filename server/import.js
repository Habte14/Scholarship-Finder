const { getPool } = require('./db');

const SOURCES = {
  open: {
    id: 'open',
    name: 'Open Scholarships',
    kind: 'Free JSON API · no key',
    license: 'CC BY 4.0 — credit Open Scholarships / Grudged LLC',
    home: 'https://scholarships.grudged.io/'
  },
  desk: {
    id: 'desk',
    name: 'Opportunity Desk',
    kind: 'Public RSS feed',
    license: 'Items link back to Opportunity Desk. Review before publishing.',
    home: 'https://opportunitydesk.org/feed/'
  },
  s4d: {
    id: 's4d',
    name: 'Scholars4Dev',
    kind: 'Public RSS feed',
    license: 'Items link back to Scholars4Dev. Feed is sometimes empty.',
    home: 'https://www.scholars4dev.com/feed/'
  }
};

function decodeXml(value) {
  return String(value || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#038;/g, '&')
    .replace(/&quot;/g, '"')
    .trim();
}

function stripHtml(value) {
  return decodeXml(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function tag(block, name) {
  const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return match ? decodeXml(match[1]) : '';
}

function parseDeadline(text) {
  const match = String(text || '').match(/Deadline:\s*([A-Za-z]+ \d{1,2}, \d{4})/i);
  if (!match) return '';
  const d = new Date(match[1]);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function guessDegree(text) {
  const t = String(text || '').toLowerCase();
  if (t.includes('phd') || t.includes('doctoral') || t.includes('doctorate')) return 'phd';
  if (t.includes('postdoc')) return 'postdoc';
  if (t.includes('bachelor') || t.includes('undergraduate') || t.includes('high school')) return 'bachelor';
  return 'master';
}

function guessCountry(text) {
  const t = String(text || '').toLowerCase();
  if (/\bunited kingdom\b|\buk\b|\bbritain\b/.test(t)) return 'uk';
  if (/\bgermany\b|\bdaad\b/.test(t)) return 'de';
  if (/\bcanada\b/.test(t)) return 'ca';
  if (/\baustralia\b/.test(t)) return 'au';
  if (/\bfrance\b/.test(t)) return 'fr';
  if (/\bjapan\b/.test(t)) return 'jp';
  if (/\bkorea\b/.test(t)) return 'kr';
  if (/\bsingapore\b/.test(t)) return 'sg';
  if (/\beurope\b/.test(t)) return 'de';
  return 'us';
}

function guessField(text) {
  const t = String(text || '').toLowerCase();
  if (/\bengineering\b|\bwelding\b/.test(t)) return 'engineering';
  if (/\bmedic|\bhealth|\bnurs/.test(t)) return 'medicine';
  if (/\blaw\b/.test(t)) return 'law';
  if (/\bbusiness|\baccount/.test(t)) return 'business';
  if (/\beducation\b/.test(t)) return 'education';
  if (/\bart\b|\bmusic\b|\bhumanit/.test(t)) return 'arts';
  if (/\bstem\b|\bscience\b|\bai\b|\btech\b/.test(t)) return 'stem';
  return 'social';
}

function parseRss(xml) {
  return xml.split(/<item>/i).slice(1).map((block) => {
    const title = tag(block, 'title');
    const link = tag(block, 'link');
    const desc = stripHtml(tag(block, 'description'));
    const cats = [...block.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)]
      .map((m) => decodeXml(m[1]));
    return { title, link, desc, cats, pub: tag(block, 'pubDate') };
  }).filter((item) => item.title && item.link);
}

function isFundingItem(item) {
  const blob = `${item.title} ${item.desc} ${item.cats.join(' ')}`.toLowerCase();
  if (item.cats.includes('Our Blog') || item.cats.includes('Hot Jobs')) return false;
  return /scholarship|fellowship|grant|fully.funded|traineeship|master|phd|doctoral/.test(blob);
}

async function existingKeys() {
  const [rows] = await getPool().query('SELECT title, apply_url FROM scholarships');
  return new Set(rows.flatMap((r) => [
    String(r.title || '').trim().toLowerCase(),
    String(r.apply_url || '').trim().toLowerCase()
  ].filter(Boolean)));
}

function isOpenDeadline(iso) {
  if (!iso) return true;
  return iso >= new Date().toISOString().slice(0, 10);
}

function markSeen(item, seen) {
  const title = item.title.toLowerCase();
  const url = String(item.applyUrl || '').toLowerCase();
  return { ...item, alreadyInCatalog: seen.has(title) || (url && seen.has(url)) };
}

async function fetchOpen() {
  const res = await fetch('https://scholarships.grudged.io/api/scholarships?availability=open&limit=50');
  if (!res.ok) throw new Error('Open Scholarships API did not respond');
  const data = await res.json();
  const seen = await existingKeys();
  return (data.results || []).map((row) => {
    const levels = row.eligibility?.education_level || [];
    const amount = row.award?.amount_max
      ? `${row.award.currency || 'USD'} ${Number(row.award.amount_max).toLocaleString()}`
      : 'See official site';
    const who = (row.eligibility?.other || []).join(' ');
    return markSeen({
      sourceId: row.id,
      title: row.name,
      org: row.sponsor || 'Open Scholarships',
      icon: '🇺🇸',
      country: 'us',
      degree: guessDegree(levels.join(' ')),
      funding: Number(row.award?.amount_max || 0) >= 20000 ? 'full' : 'partial',
      field: guessField(`${who} ${(row.eligibility?.fields_of_study || []).join(' ')}`),
      amount,
      amountValue: Number(row.award?.amount_max || 0),
      deadlineISO: row.deadline?.date || '',
      featured: false,
      applyUrl: row.links?.apply_url || row.links?.info_url || row.provenance?.source_url || '',
      duration: 'See official site',
      language: 'English',
      acceptance: 'See official rules',
      overview: `${who || row.name} Source: ${row.provenance?.source_name || 'Open Scholarships'} (CC BY 4.0).`,
      whoFor: who || 'See official eligibility.',
      where: 'United States (verify on the official page).',
      highlight: `Imported from Open Scholarships. Last verified ${row.provenance?.last_verified || 'recently'}.`
    }, seen);
  }).filter((item) => isOpenDeadline(item.deadlineISO));
}

async function fetchRss(url, org, icon) {
  const res = await fetch(url, { headers: { 'User-Agent': 'ScholarshipFinder/1.0 (student project; feed reader)' } });
  if (!res.ok) throw new Error(`Could not read ${url}`);
  const xml = await res.text();
  const seen = await existingKeys();
  return parseRss(xml).filter(isFundingItem).map((item, index) => markSeen({
    sourceId: `${org}-${index}-${item.link}`,
    title: item.title,
    org,
    icon,
    country: guessCountry(`${item.title} ${item.cats.join(' ')}`),
    degree: guessDegree(`${item.title} ${item.desc}`),
    funding: /fully.?funded|full tuition/i.test(`${item.title} ${item.desc}`) ? 'full' : 'partial',
    field: guessField(`${item.title} ${item.desc}`),
    amount: /fully.?funded/i.test(`${item.title} ${item.desc}`) ? 'Fully funded (verify)' : 'See official page',
    amountValue: 0,
    deadlineISO: parseDeadline(item.desc) || '',
    featured: false,
    applyUrl: item.link,
    duration: 'See official page',
    language: 'English',
    acceptance: 'See official rules',
    overview: item.desc.slice(0, 700),
    whoFor: 'Check the original listing for eligibility.',
    where: item.cats.filter((c) => !/apply|hot jobs|our blog/i.test(c)).slice(0, 4).join(', ') || 'See listing',
    highlight: `Imported from the public ${org} RSS feed. Confirm the official apply link before students use it.`
  }, seen)).filter((item) => isOpenDeadline(item.deadlineISO));
}

async function preview(source) {
  if (source === 'open') return fetchOpen();
  if (source === 'desk') return fetchRss('https://opportunitydesk.org/feed/', 'Opportunity Desk', '🌍');
  if (source === 's4d') return fetchRss('https://www.scholars4dev.com/feed/', 'Scholars4Dev', '🎓');
  throw new Error('Unknown source');
}

module.exports = { SOURCES, preview };
