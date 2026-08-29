/* ScholarshipFinder — shared user app */
(() => {
  const KEY = 'sf_user_v1';

  const DEFAULTS = {
    user: null,
    saved: [],
    applications: [],
    compare: [],
    viewed: [],
    docs: {},
    eligibility: {},
    pack: {},
    funding: {},
    activity: [],
    notes: [],
    essays: [],
    journey: null,
    settings: {
      theme: 'light',
      deadlineReminders: true,
      statusUpdates: true,
      weeklyDigest: true,
      publicProfile: false
    }
  };

  const load = () => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}'), settings: { ...DEFAULTS.settings, ...(JSON.parse(localStorage.getItem(KEY) || '{}').settings || {}) } }; }
    catch { return structuredClone(DEFAULTS); }
  };
  let state = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));

  const daysLeft = (iso) => Math.ceil((new Date(iso) - new Date()) / 86400000);
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const initials = (u) => ((u?.firstName?.[0] || 'S') + (u?.lastName?.[0] || 'F')).toUpperCase();
  function avatarHTML(u, cls = '') {
    if (u?.avatar) return `<img class="avatar-img ${cls}" src="${u.avatar}" alt="">`;
    return `<span class="avatar ${cls}">${initials(u)}</span>`;
  }
  function readAvatarFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Choose a photo file'));
        return;
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read that photo'));
      };
      img.src = url;
    });
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function portalUrl(url) {
    const value = String(url || '').trim();
    if (!value || /^https?:\/\/$/i.test(value)) return '';
    if (!/^https?:\/\//i.test(value)) return `https://${value}`;
    return value;
  }
  const uid = () => Math.random().toString(36).slice(2, 9);

  const COUNTRIES = [
    { id: 'us', label: 'United States', flag: '🇺🇸', region: 'americas' },
    { id: 'uk', label: 'United Kingdom', flag: '🇬🇧', region: 'europe' },
    { id: 'ca', label: 'Canada', flag: '🇨🇦', region: 'americas' },
    { id: 'au', label: 'Australia', flag: '🇦🇺', region: 'oceania' },
    { id: 'de', label: 'Germany', flag: '🇩🇪', region: 'europe' },
    { id: 'nl', label: 'Netherlands', flag: '🇳🇱', region: 'europe' },
    { id: 'fr', label: 'France', flag: '🇫🇷', region: 'europe' },
    { id: 'se', label: 'Sweden', flag: '🇸🇪', region: 'europe' },
    { id: 'jp', label: 'Japan', flag: '🇯🇵', region: 'asia' },
    { id: 'kr', label: 'South Korea', flag: '🇰🇷', region: 'asia' },
    { id: 'cn', label: 'China', flag: '🇨🇳', region: 'asia' },
    { id: 'sg', label: 'Singapore', flag: '🇸🇬', region: 'asia' },
    { id: 'za', label: 'South Africa', flag: '🇿🇦', region: 'africa' }
  ];

  const FIELDS = [
    { id: 'stem', label: 'STEM', icon: '🔬' },
    { id: 'engineering', label: 'Engineering', icon: '⚙️' },
    { id: 'business', label: 'Business', icon: '💼' },
    { id: 'medicine', label: 'Medicine & Health', icon: '🏥' },
    { id: 'arts', label: 'Arts & Humanities', icon: '🎨' },
    { id: 'law', label: 'Law', icon: '⚖️' },
    { id: 'social', label: 'Social Sciences', icon: '🌐' },
    { id: 'education', label: 'Education', icon: '📖' }
  ];

  const defaultElig = (s) => ([
    { key: 'academic', title: 'Academic background', desc: `A strong record for ${DEGREE_LABEL[s.degree] || 'degree-level'} study in a related field.` },
    { key: 'language', title: 'Language', desc: s.language || 'Proof of English proficiency (IELTS 6.5+ or equivalent).' },
    { key: 'citizenship', title: 'Citizenship', desc: 'Open to international applicants from eligible countries.' },
    { key: 'return', title: 'Return / impact plan', desc: 'A clear plan for how the award will benefit your home community. Some awards require you to go home after study.' },
    { key: 'previous', title: 'Previous equivalent award', desc: 'Applicants who already hold a comparable fully funded award may be ineligible.' }
  ]);

  const PACK_ITEMS = [
    { key: 'passport', name: 'Passport or national ID', hint: 'Valid through the study period' },
    { key: 'degree', name: 'Degree certificate', hint: 'Official scan in PDF' },
    { key: 'transcripts', name: 'Academic transcripts', hint: 'All higher-education records' },
    { key: 'language', name: 'Language certificate', hint: 'IELTS, TOEFL, or a waiver' },
    { key: 'cv', name: 'CV / résumé', hint: 'Two pages, leadership highlighted' },
    { key: 'statement', name: 'Personal statement', hint: 'Motivation, fit, and impact' },
    { key: 'references', name: 'Two references', hint: 'Academic or professional' },
    { key: 'experience', name: 'Proof of work / research', hint: 'If the award asks for experience' }
  ];

  function packKeyForDoc(name) {
    const n = String(name || '').toLowerCase();
    if (n.includes('passport') || n.includes('id')) return 'passport';
    if (n.includes('degree') || n.includes('certificate')) return 'degree';
    if (n.includes('transcript')) return 'transcripts';
    if (n.includes('language') || n.includes('ielts') || n.includes('toefl')) return 'language';
    if (n.includes('cv') || n.includes('résumé') || n.includes('resume')) return 'cv';
    if (n.includes('statement') || n.includes('essay') || n.includes('motivation')) return 'statement';
    if (n.includes('reference')) return 'references';
    if (n.includes('work') || n.includes('research') || n.includes('experience')) return 'experience';
    return '';
  }

  const defaultBenefits = (s) => ([
    { icon: '🎓', title: 'Tuition', desc: 'Course fees paid according to the award rules.', value: s.funding === 'full' ? 'Covered' : 'Partial' },
    { icon: '🏡', title: 'Living support', desc: 'Stipend or allowance to help with housing and daily costs.', value: s.amount },
    { icon: '✈️', title: 'Travel', desc: s.funding === 'full' ? 'Economy travel to the host country.' : 'May be available as a top-up.' , value: s.funding === 'full' ? 'Included' : 'Varies' },
    { icon: '🌐', title: 'Network', desc: 'Access to alumni, mentors, and cohort events.', value: 'Lifetime' }
  ]);

  const defaultDocs = () => ([
    { name: 'Degree certificate', note: 'Official scan in PDF.', required: true },
    { name: 'Academic transcripts', note: 'All higher-education records.', required: true },
    { name: 'Language certificate', note: 'IELTS, TOEFL, or university waiver.', required: true },
    { name: 'Passport or national ID', note: 'Valid through the study period.', required: true },
    { name: 'CV / résumé', note: 'Two pages, leadership highlighted.', required: true },
    { name: 'Personal statement', note: 'Motivation, fit, and impact.', required: true },
    { name: 'Two references', note: 'Academic or professional.', required: true },
    { name: 'Proof of work / research', note: 'If the award requires experience.', required: false }
  ]);

  const defaultProcess = (s) => ([
    { date: 'Now', title: 'Check eligibility and shortlist courses', desc: `Confirm you meet the ${s.title} rules and prepare your documents.` },
    { date: '4–8 weeks before deadline', title: 'Draft essays and request references', desc: 'Give referees at least three weeks.' },
    { date: fmtDate(s.deadlineISO), title: 'Submit the official application', desc: 'Apply on the provider site before the deadline.' },
    { date: 'After review', title: 'Interview or extra documents', desc: 'Some awards invite shortlisted candidates.' },
    { date: 'Award decision', title: 'Accept and prepare to travel', desc: 'Visa, housing, and pre-departure briefing.' }
  ]);

  const RAW = [
    { id: 1, title: 'Chevening Scholarship 2026–2027', org: 'UK Foreign, Commonwealth & Development Office', icon: '🏛️', country: 'uk', degree: 'master', funding: 'full', field: 'social', amount: '£18,000/yr + tuition', amountValue: 38000, deadlineISO: '2026-11-05', featured: true, color: '#1D4ED8', applyUrl: 'https://www.chevening.org', duration: '12 months', language: 'IELTS 6.5 or equivalent', acceptance: 'About 2–3%', overview: 'The UK government’s flagship award for future leaders. One-year master’s study at any UK university, with a global alumni network of 50,000+.', whoFor: 'Mid-career professionals with leadership potential and at least two years’ work experience.', where: 'Any eligible UK university.', highlight: 'One of the most recognized public-diplomacy scholarships in the world.' },
    { id: 2, title: 'Fulbright Foreign Student Program', org: 'U.S. Department of State', icon: '🇺🇸', country: 'us', degree: 'phd', funding: 'full', field: 'arts', amount: '$30,000/yr', amountValue: 30000, deadlineISO: '2026-10-12', featured: true, color: '#DC2626', applyUrl: 'https://foreign.fulbrightonline.org', duration: '1–2 years', language: 'TOEFL or IELTS as required by host', acceptance: 'Highly competitive', overview: 'Cultural-exchange awards for graduate study and research in the United States, administered with binational commissions.', whoFor: 'Graduate students, young professionals, and artists.', where: 'U.S. universities and research institutions.', highlight: 'Prestige plus a strong emphasis on mutual understanding.' },
    { id: 3, title: 'DAAD Research Grants', org: 'German Academic Exchange Service', icon: '🇩🇪', country: 'de', degree: 'postdoc', funding: 'full', field: 'stem', amount: '€2,400/month', amountValue: 28800, deadlineISO: '2027-01-31', featured: false, color: '#059669', applyUrl: 'https://www.daad.de', duration: '7–10 months', language: 'English or German depending on host', acceptance: 'Competitive', overview: 'Research stays in Germany for doctoral candidates and postdocs, with a monthly grant and insurance support.', whoFor: 'Researchers with a clear host and work plan.', where: 'German universities and institutes.', highlight: 'Germany remains one of the strongest public funders of international research mobility.' },
    { id: 4, title: 'Gates Cambridge Scholarship', org: 'Bill & Melinda Gates Foundation', icon: '🎓', country: 'uk', degree: 'phd', funding: 'full', field: 'stem', amount: '£18,500/yr + tuition', amountValue: 45000, deadlineISO: '2026-12-03', featured: true, color: '#7C3AED', applyUrl: 'https://www.gatescambridge.org', duration: '3–4 years', language: 'As required by Cambridge', acceptance: '~1.3%', overview: 'Full-cost awards for outstanding applicants to the University of Cambridge who want to improve the lives of others.', whoFor: 'Students with academic excellence and a commitment to social good.', where: 'University of Cambridge.', highlight: 'Among the most selective graduate awards worldwide.' },
    { id: 5, title: 'Australia Awards Scholarships', org: 'Australian Government DFAT', icon: '🦘', country: 'au', degree: 'master', funding: 'full', field: 'social', amount: 'AUD 25,000/yr + tuition', amountValue: 42000, deadlineISO: '2026-04-30', featured: false, color: '#0284C7', applyUrl: 'https://www.dfat.gov.au/australia-awards', duration: '1–2 years', language: 'IELTS 6.5 typical', acceptance: 'Competitive by country', overview: 'Long-term development awards for study in Australia, aimed at future leaders from partner countries.', whoFor: 'Applicants from eligible developing countries.', where: 'Participating Australian institutions.', highlight: 'Includes an obligation to return home and contribute to development.' },
    { id: 6, title: 'Erasmus Mundus Joint Masters', org: 'European Commission', icon: '🇪🇺', country: 'de', degree: 'master', funding: 'full', field: 'engineering', amount: '€24,000/yr', amountValue: 24000, deadlineISO: '2027-01-15', featured: true, color: '#0E7490', applyUrl: 'https://www.eacea.ec.europa.eu', duration: '12–24 months', language: 'Programme-specific', acceptance: 'Varies by consortium', overview: 'Study in at least two European countries under a single joint master’s programme, with a full scholarship for selected students.', whoFor: 'Bachelor holders seeking a mobile European degree.', where: 'University consortia across Europe.', highlight: 'A degree plus a genuinely international study path.' },
    { id: 7, title: 'MEXT Japanese Government Scholarship', org: 'Ministry of Education, Japan', icon: '🗾', country: 'jp', degree: 'master', funding: 'full', field: 'stem', amount: '¥143,000/month', amountValue: 22000, deadlineISO: '2026-05-20', featured: false, color: '#E11D48', applyUrl: 'https://www.studyinjapan.go.jp', duration: '2 years + language year', language: 'Japanese training often included', acceptance: 'Embassy-track competitive', overview: 'Japanese government support for research students and degree seekers, often including a language-training year.', whoFor: 'Students ready for a long academic stay in Japan.', where: 'Japanese national and private universities.', highlight: 'One of the most complete public packages in East Asia.' },
    { id: 8, title: 'Vanier Canada Graduate Scholarships', org: 'Government of Canada', icon: '🍁', country: 'ca', degree: 'phd', funding: 'partial', field: 'stem', amount: 'CA$50,000/yr', amountValue: 50000, deadlineISO: '2026-11-01', featured: false, color: '#D97706', applyUrl: 'https://vanier.gc.ca', duration: '3 years', language: 'English or French', acceptance: 'Very selective', overview: 'Doctoral awards that recognize leadership and scholarly achievement at Canadian institutions.', whoFor: 'PhD nominees already connected to a Canadian university.', where: 'Canadian universities.', highlight: 'High stipend; tuition is usually handled separately by the host.' },
    { id: 9, title: 'Rhodes Scholarship', org: 'Rhodes Trust', icon: '🏅', country: 'uk', degree: 'master', funding: 'full', field: 'arts', amount: 'Full Oxford cost', amountValue: 55000, deadlineISO: '2026-10-01', featured: true, color: '#7C3AED', applyUrl: 'https://www.rhodeshouse.ox.ac.uk', duration: '2–3 years', language: 'As required by Oxford', acceptance: 'Extremely selective', overview: 'The oldest international scholarship at the University of Oxford, selecting for character, intellect, and energy to lead.', whoFor: 'Exceptional graduates from Rhodes constituencies.', where: 'University of Oxford.', highlight: 'A lifetime community as much as a degree.' },
    { id: 10, title: 'Orange Tulip Scholarship', org: 'Nuffic / Dutch higher education', icon: '🌷', country: 'nl', degree: 'master', funding: 'partial', field: 'engineering', amount: '€5,000–€15,000', amountValue: 10000, deadlineISO: '2027-02-01', featured: false, color: '#EA580C', applyUrl: 'https://www.studyinnl.org', duration: '1–2 years', language: 'English-taught programmes', acceptance: 'Moderate', overview: 'A family of institutional awards that reduce tuition for selected international master’s students in the Netherlands.', whoFor: 'Students applying to participating Dutch universities.', where: 'Netherlands.', highlight: 'Useful as a tuition discount stacked with other funding.' },
    { id: 11, title: 'Harvard Financial Aid Initiative', org: 'Harvard University', icon: '🏫', country: 'us', degree: 'bachelor', funding: 'partial', field: 'arts', amount: 'Up to $80,000', amountValue: 80000, deadlineISO: '2027-01-01', featured: false, color: '#991B1B', applyUrl: 'https://college.harvard.edu/financial-aid', duration: '4 years', language: 'English', acceptance: 'Need-based after admission', overview: 'Need-based undergraduate aid that can cover most or all demonstrated need for admitted students, including internationals.', whoFor: 'Admitted Harvard College students with financial need.', where: 'Harvard College.', highlight: 'Aid is generous, but you must first win admission.' },
    { id: 12, title: 'Global Korea Scholarship (GKS)', org: 'NIIED Korea', icon: '🇰🇷', country: 'kr', degree: 'master', funding: 'full', field: 'stem', amount: '₩1,000,000/month + tuition', amountValue: 18000, deadlineISO: '2026-03-15', featured: false, color: '#1D4ED8', applyUrl: 'https://www.studyinkorea.go.kr', duration: '2–3 years', language: 'Korean language year common', acceptance: 'Embassy and university tracks', overview: 'The Korean government’s main degree scholarship for international students, with tuition, stipend, and language training.', whoFor: 'Bachelor holders targeting Korean graduate programmes.', where: 'Designated Korean universities.', highlight: 'A full package if you are ready for language study.' },
    { id: 13, title: 'Swedish Institute Scholarships', org: 'Swedish Institute', icon: '🇸🇪', country: 'se', degree: 'master', funding: 'full', field: 'business', amount: 'SEK 12,000/month + tuition', amountValue: 26000, deadlineISO: '2027-02-18', featured: true, color: '#0F766E', applyUrl: 'https://si.se', duration: '1–2 years', language: 'English', acceptance: 'Selective', overview: 'Fully funded master’s awards for future leaders from eligible countries, with a strong leadership programme.', whoFor: 'Professionals who can show leadership and a development agenda.', where: 'Swedish universities.', highlight: 'Combines funding with a structured leadership network.' },
    { id: 14, title: 'Eiffel Excellence Scholarship', org: 'French Ministry for Europe', icon: '🇫🇷', country: 'fr', degree: 'master', funding: 'partial', field: 'engineering', amount: '€1,181/month', amountValue: 14000, deadlineISO: '2027-01-08', featured: false, color: '#1D4ED8', applyUrl: 'https://www.campusfrance.org', duration: '12–36 months', language: 'French or English programme', acceptance: 'Institution-nominated', overview: 'A living-allowance award for outstanding international students nominated by a French institution.', whoFor: 'Candidates already in discussion with a French master’s or PhD host.', where: 'France.', highlight: 'You cannot apply directly — the school nominates you.' },
    { id: 15, title: 'Knight-Hennessy Scholars', org: 'Stanford University', icon: '🌲', country: 'us', degree: 'phd', funding: 'full', field: 'business', amount: 'Full Stanford funding', amountValue: 70000, deadlineISO: '2026-10-08', featured: true, color: '#B45309', applyUrl: 'https://knight-hennessy.stanford.edu', duration: 'Up to 3 years', language: 'English', acceptance: 'Extremely selective', overview: 'A multidisciplinary scholars community at Stanford that funds graduate study across all seven schools.', whoFor: 'Independently admitted Stanford graduate students with leadership promise.', where: 'Stanford University.', highlight: 'You apply to both Knight-Hennessy and your Stanford degree.' },
    { id: 16, title: 'Mastercard Foundation Scholars', org: 'Mastercard Foundation', icon: '💳', country: 'za', degree: 'bachelor', funding: 'full', field: 'education', amount: 'Full cost of attendance', amountValue: 28000, deadlineISO: '2026-12-15', featured: false, color: '#C2410C', applyUrl: 'https://mastercardfdn.org', duration: 'Degree length', language: 'Host-university language', acceptance: 'Need and leadership based', overview: 'A network of university partners that funds academically talented students from Africa who face financial barriers.', whoFor: 'African students with academic promise and a service mindset.', where: 'Partner universities in Africa and abroad.', highlight: 'Holistic support: tuition, living, leadership, and career.' },
    { id: 17, title: 'Singapore International Graduate Award', org: 'A*STAR / NTU / NUS / SUTD', icon: '🇸🇬', country: 'sg', degree: 'phd', funding: 'full', field: 'stem', amount: 'SGD 2,700/month + tuition', amountValue: 32000, deadlineISO: '2026-06-01', featured: false, color: '#DC2626', applyUrl: 'https://www.a-star.edu.sg', duration: '4 years', language: 'English', acceptance: 'Research-fit driven', overview: 'A PhD bond-free award for international students in science and engineering, with research at leading Singapore labs.', whoFor: 'STEM graduates with research experience.', where: 'Singapore’s research universities.', highlight: 'Strong labs, English-speaking environment, and a monthly stipend.' },
    { id: 18, title: 'Joint Japan / World Bank Graduate Scholarship', org: 'World Bank', icon: '🌍', country: 'us', degree: 'master', funding: 'full', field: 'social', amount: 'Tuition + stipend + travel', amountValue: 40000, deadlineISO: '2026-05-21', featured: false, color: '#0369A1', applyUrl: 'https://www.worldbank.org', duration: '10–24 months', language: 'English', acceptance: 'Development-focused', overview: 'Awards for mid-career professionals from World Bank member developing countries to study development-related master’s programmes.', whoFor: 'Professionals with relevant work experience who will return home.', where: 'Preferred partner programmes worldwide.', highlight: 'Designed for people already working on development problems.' },
    { id: 19, title: 'Wellcome International Master’s Fellowships', org: 'Wellcome Trust', icon: '🩺', country: 'uk', degree: 'master', funding: 'full', field: 'medicine', amount: 'Tuition + stipend', amountValue: 36000, deadlineISO: '2026-08-12', featured: false, color: '#0F766E', applyUrl: 'https://wellcome.org', duration: '12 months', language: 'English', acceptance: 'Research-potential driven', overview: 'Support for early-career researchers from low- and middle-income countries to take a master’s in a health-related field.', whoFor: 'Applicants with a health or biomedical background and a research question.', where: 'Eligible UK and partner institutions.', highlight: 'Built for people who will take methods home, not just a credential.' },
    { id: 20, title: 'Chevening / Inns of Court Scholarships', org: 'Inns of Court / UK partners', icon: '⚖️', country: 'uk', degree: 'master', funding: 'partial', field: 'law', amount: 'Course fees contribution', amountValue: 16000, deadlineISO: '2026-11-05', featured: false, color: '#7C3AED', applyUrl: 'https://www.chevening.org', duration: '12 months', language: 'English', acceptance: 'Selective', overview: 'A pathway for lawyers seeking a UK qualifying or specialist master’s, often paired with Inn membership support.', whoFor: 'Practising or newly qualified lawyers with a public-interest or leadership story.', where: 'UK law schools.', highlight: 'Useful when a general award plus a professional body can close the funding gap.' }
  ];

  const DEGREE_LABEL = { bachelor: "Bachelor's", master: "Master's", phd: 'PhD / Doctorate', postdoc: 'Postdoctoral', diploma: 'Diploma' };
  const FUND_LABEL = { full: 'Fully Funded', partial: 'Partial Funding' };

  function enrich(s) {
    const c = COUNTRIES.find((x) => x.id === s.country);
    const f = FIELDS.find((x) => x.id === s.field);
    return {
      ...s,
      countryLabel: `${c?.flag || ''} ${c?.label || s.country}`.trim(),
      region: c?.region || 'global',
      degreeLabel: DEGREE_LABEL[s.degree],
      fundingLabel: FUND_LABEL[s.funding] || s.fundingLabel,
      fieldLabel: f?.label || s.field,
      deadline: s.deadlineISO ? fmtDate(s.deadlineISO) : s.deadline,
      eligibility: s.eligibility || defaultElig(s),
      benefits: s.benefits || defaultBenefits(s),
      documents: s.documents || defaultDocs(),
      process: s.process || defaultProcess(s),
      cat: ['all', s.country, c?.region === 'europe' ? 'eu' : c?.region, s.field].filter(Boolean)
    };
  }

  const CATALOG_KEY = 'sf_catalog_v1';
  const loadCatalog = () => {
    try { return { extras: [], patches: {}, removed: [], ...JSON.parse(localStorage.getItem(CATALOG_KEY) || '{}') }; }
    catch { return { extras: [], patches: {}, removed: [] }; }
  };
  const saveCatalog = (cat) => localStorage.setItem(CATALOG_KEY, JSON.stringify(cat));

  function buildScholarships() {
    const cat = loadCatalog();
    const hidden = new Set(cat.removed || []);
    const patched = RAW.filter((s) => !hidden.has(s.id)).map((s) => enrich({ ...s, ...(cat.patches[s.id] || {}) }));
    const extra = (cat.extras || []).filter((s) => !hidden.has(s.id)).map((s) => enrich({ ...s, ...(cat.patches[s.id] || {}) }));
    return [...patched, ...extra];
  }

  let SCHOLARSHIPS = buildScholarships();

  function applyCatalog(list) {
    SCHOLARSHIPS = (list || []).map((s) => enrich(s));
    if (window.SF) window.SF.SCHOLARSHIPS = SCHOLARSHIPS;
    return SCHOLARSHIPS;
  }

  function applyMe(me) {
    if (!me) return;
    state.user = me.user;
    state.saved = (me.saved || []).map(Number);
    state.applications = (me.applications || []).map((a) => ({
      id: a.id,
      scholarshipId: Number(a.scholarshipId),
      status: a.status,
      progress: Number(a.progress || 0),
      notes: a.notes || '',
      updatedAt: a.updatedAt || Date.now()
    }));
    state.eligibility = me.eligibility || {};
    state.pack = me.pack || {};
    state.funding = me.funding || {};
    state.notes = me.notes || [];
    state.essays = me.essays || [];
    state.journey = me.journey || null;
    if (me.settings) state.settings = { ...state.settings, ...me.settings };
    if (me.activity) state.activity = me.activity;
    save();
  }

  async function reloadCatalog() {
    const list = await SFApi.get('/scholarships');
    return applyCatalog(list);
  }

  function clearSession() {
    state.user = null;
    state.saved = [];
    state.applications = [];
    state.notes = [];
    state.essays = [];
    state.journey = null;
    save();
  }

  async function boot() {
    if (typeof SFApi === 'undefined') return;
    SFApi.use('student');
    try {
      await reloadCatalog();
    } catch (err) {
      showToast(err.message || 'API unavailable — showing built-in catalogue', 'warning');
    }
    if (SFApi.token('student')) {
      try {
        applyMe(await SFApi.get('/me'));
      } catch {
        SFApi.setToken(null, 'student');
        clearSession();
      }
    } else if (state.user) {
      clearSession();
    }
  }

  const ready = boot();

  function refreshCatalog() {
    if (window.SF) window.SF.SCHOLARSHIPS = SCHOLARSHIPS;
    return SCHOLARSHIPS;
  }

  function upsertScholarship(raw) {
    const cat = loadCatalog();
    const id = Number(raw.id);
    const existsSeed = RAW.some((s) => s.id === id);
    const extraIdx = cat.extras.findIndex((s) => s.id === id);
    if (existsSeed || extraIdx >= 0) cat.patches[id] = { ...(cat.patches[id] || {}), ...raw, id };
    else cat.extras.push({ ...raw, id });
    cat.removed = (cat.removed || []).filter((x) => x !== id);
    saveCatalog(cat);
    return refreshCatalog().find((s) => s.id === id);
  }

  function removeScholarship(id) {
    const cat = loadCatalog();
    id = Number(id);
    cat.removed = [...new Set([...(cat.removed || []), id])];
    cat.extras = (cat.extras || []).filter((s) => s.id !== id);
    delete cat.patches[id];
    saveCatalog(cat);
    refreshCatalog();
  }

  function nextScholarshipId() {
    return Math.max(0, ...SCHOLARSHIPS.map((s) => Number(s.id) || 0), ...RAW.map((s) => s.id)) + 1;
  }

  const GUIDES = [
    { id: 'essay', tag: 'Essays', title: 'How to write a scholarship essay that sounds like you', excerpt: 'A practical structure for leadership, impact, and “why this country” essays without clichés.', read: '8 min' },
    { id: 'refs', tag: 'References', title: 'Ask for references the way selectors actually read them', excerpt: 'What to send your referee, when to ask, and how to follow up without burning goodwill.', read: '6 min' },
    { id: 'deadlines', tag: 'Planning', title: 'Build a 90-day application calendar', excerpt: 'Work backwards from the hardest deadline so tests, transcripts, and interviews fit.', read: '7 min' },
    { id: 'interviews', tag: 'Interviews', title: 'Scholarship interview questions worth rehearsing', excerpt: 'Leadership stories, failure stories, and how to talk about returning home.', read: '9 min' },
    { id: 'eligibility', tag: 'Fit', title: 'Read eligibility like a reviewer', excerpt: 'Citizenship, work hours, age caps, and the traps that waste a full application.', read: '5 min' },
    { id: 'funding', tag: 'Money', title: 'Full vs partial funding: what the offer really covers', excerpt: 'Tuition, stipend, insurance, and the costs that still land on you.', read: '6 min' }
  ];

  const FAQS = [
    { q: 'Is ScholarshipFinder free for students?', a: 'Yes. Browse, save, compare, and track applications at no cost. An account just keeps your shortlist and deadlines in one place.' },
    { q: 'Do you submit applications for me?', a: 'No. We help you find a fit, prepare documents, and track status. You always apply on the official provider website.' },
    { q: 'How is the match score calculated?', a: 'It compares your profile — target degree, field, language, and GPA — with each award. It is a guide, not a guarantee of eligibility.' },
    { q: 'Can I use this without creating an account?', a: 'You can search and read details as a guest. Saving, tracking, essays, and notes need a free account so they store in the shared database.' },
    { q: 'Where do staff add awards?', a: 'Use admin.html. Imported feeds and hand-added awards both land in the same MySQL catalogue students see.' }
  ];

  function getScholarship(id) {
    return SCHOLARSHIPS.find((s) => String(s.id) === String(id));
  }

  function urgency(s) {
    const d = daysLeft(s.deadlineISO);
    if (d <= 0) return { d, label: 'Closed', color: 'var(--danger)', cls: 'closed' };
    if (d <= 14) return { d, label: `${d} days left`, color: 'var(--danger)', cls: 'urgent' };
    if (d <= 60) return { d, label: `${d} days left`, color: 'var(--warning)', cls: 'soon' };
    return { d, label: `${d} days left`, color: 'var(--success)', cls: 'ok' };
  }

  function eligibilityMarks(scholarshipId) {
    return state.eligibility[scholarshipId] || state.eligibility[String(scholarshipId)] || {};
  }

  function eligibilityFit(s) {
    const rules = s.eligibility || defaultElig(s);
    const marks = eligibilityMarks(s.id);
    const blockers = rules.filter((r) => marks[r.key] === 'no').map((r) => r.title);
    const meet = rules.filter((r) => marks[r.key] === 'meet').length;
    const unsure = rules.filter((r) => !marks[r.key] || marks[r.key] === 'unsure').length;
    return { meet, unsure, no: blockers.length, blockers };
  }

  function matchScore(s, user = state.user) {
    if (!user) return null;
    let score = 42;
    if (user.degree && user.degree === s.degree) score += 22;
    else if (user.degree) score += 6;
    if (user.field && user.field === s.field) score += 18;
    if (user.english === 'advanced' || user.english === 'native') score += 8;
    if (user.gpa && Number(user.gpa) >= 3.3) score += 6;
    if (s.funding === 'full') score += 4;
    const fit = eligibilityFit(s);
    score += fit.meet * 4;
    score -= fit.no * 12;
    if (fit.no) score = Math.min(score, 68);
    return Math.max(8, Math.min(98, score));
  }

  function fundingGap(scholarshipId, s) {
    const row = state.funding[scholarshipId] || state.funding[String(scholarshipId)] || {};
    const tuition = Number(row.tuition || 0);
    const visa = Number(row.visa || 0);
    const flight = Number(row.flight || 0);
    const deposit = Number(row.deposit || 0);
    const living = Number(row.living || 0);
    const awardCover = Number(row.awardCover || s?.amountValue || 0);
    const need = tuition + visa + flight + deposit + living;
    return { tuition, visa, flight, deposit, living, awardCover, need, gap: need - awardCover };
  }

  function addActivity(text) {
    state.activity.unshift({ id: uid(), text, time: Date.now() });
    state.activity = state.activity.slice(0, 20);
    save();
    if (state.user && typeof SFApi !== 'undefined') {
      SFApi.post('/me/activity', { text }).catch(() => {});
    }
  }

  async function saveSettings() {
    save();
    if (!state.user || typeof SFApi === 'undefined') return;
    try {
      await SFApi.put('/me/settings', state.settings);
    } catch (_) { /* keep local copy */ }
  }

  function notifications() {
    const items = [];
    state.applications.forEach((app) => {
      const s = getScholarship(app.scholarshipId);
      if (!s) return;
      const d = daysLeft(s.deadlineISO);
      if (d > 0 && d <= 21 && state.settings.deadlineReminders) {
        items.push({ id: `dl-${s.id}`, icon: '⏰', text: `${s.title} closes in ${d} day${d === 1 ? '' : 's'}.` });
      }
    });
    const today = new Date().toISOString().slice(0, 10);
    (state.notes || []).forEach((note) => {
      if (note.done || !note.remindOn) return;
      if (note.remindOn <= today) {
        items.push({ id: `note-${note.id}`, icon: '📝', text: `Reminder: ${note.title}` });
      }
    });
    if (!state.user) items.push({ id: 'guest', icon: '👋', text: 'Create a free account to save matches and never miss a deadline.' });
    else if (!state.user.field) items.push({ id: 'profile', icon: '🎯', text: 'Finish your profile to unlock match scores.' });
    return items.slice(0, 6);
  }

  function requireUser(action) {
    if (state.user) return true;
    showToast(`Sign in to ${action}`, 'warning');
    showModal('signupModal');
    return false;
  }

  function toggleSave(id) {
    if (!requireUser('save scholarships')) return false;
    (async () => {
      try {
        if (isSaved(id)) {
          state.saved = (await SFApi.del(`/me/saved/${id}`)).map(Number);
          showToast('Removed from saved', 'info');
        } else {
          state.saved = (await SFApi.post('/me/saved', { scholarshipId: id })).map(Number);
          addActivity(`Saved <strong>${esc(getScholarship(id)?.title || 'a scholarship')}</strong>`);
          showToast('Saved to your dashboard', 'success');
        }
        save();
        renderCompareBar();
        refreshChromeBits();
        document.querySelectorAll(`[data-save="${id}"]`).forEach((b) => b.classList.toggle('saved', isSaved(id)));
      } catch (err) {
        showToast(err.message, 'error');
      }
    })();
    return true;
  }

  function isSaved(id) { return state.saved.map(Number).includes(Number(id)); }

  function trackScholarship(id) {
    if (!requireUser('track applications')) return;
    if (state.applications.some((a) => Number(a.scholarshipId) === Number(id))) {
      showToast('Already on your tracker', 'info');
      return;
    }
    (async () => {
      try {
        const app = await SFApi.post('/me/applications', { scholarshipId: id });
        state.applications.push({
          id: app.id,
          scholarshipId: Number(app.scholarshipId),
          status: app.status,
          progress: Number(app.progress || 15),
          notes: app.notes || '',
          updatedAt: Date.now()
        });
        addActivity(`Started tracking <strong>${esc(getScholarship(id)?.title || '')}</strong>`);
        save();
        showToast('Added to your application tracker', 'success');
        refreshChromeBits();
      } catch (err) {
        showToast(err.message, 'error');
      }
    })();
  }

  async function patchApplication(id, patch) {
    const updated = await SFApi.patch(`/me/applications/${id}`, patch);
    const i = state.applications.findIndex((a) => Number(a.id) === Number(id));
    if (i >= 0) {
      state.applications[i] = {
        ...state.applications[i],
        status: updated.status,
        progress: Number(updated.progress || 0),
        notes: updated.notes || '',
        updatedAt: Date.now()
      };
      save();
    }
    return updated;
  }

  async function deleteApplication(id) {
    await SFApi.del(`/me/applications/${id}`);
    state.applications = state.applications.filter((a) => Number(a.id) !== Number(id));
    save();
  }

  function toggleCompare(id) {
    const i = state.compare.indexOf(id);
    if (i >= 0) state.compare.splice(i, 1);
    else {
      if (state.compare.length >= 3) { showToast('You can compare up to 3 scholarships', 'warning'); return; }
      state.compare.push(id);
    }
    save();
    renderCompareBar();
  }

  function rememberView(id) {
    state.viewed = [id, ...state.viewed.filter((x) => x !== id)].slice(0, 8);
    save();
  }

  function setUser(user) {
    state.user = user;
    save();
    addActivity('Welcome to ScholarshipFinder');
  }

  async function updateUser(patch) {
    if (!state.user) return;
    try {
      applyMe(await SFApi.put('/me', { ...state.user, ...patch }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function goPage(href) {
    if (window.sfGo) window.sfGo(href);
    else location.href = href;
  }

  function logout() {
    if (typeof SFApi !== 'undefined') SFApi.setToken(null, 'student');
    clearSession();
    showToast('You are signed out', 'info');
    goPage('index.html');
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.settings.theme || 'light';
  }

  function toggleTheme() {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
    saveSettings();
  }

  function showToast(message, type = 'info', duration = 2800) {
    const box = document.getElementById('toastContainer');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${type === 'success' ? '✓' : type === 'warning' ? '!' : type === 'error' ? '✕' : 'i'}</span><span>${message}</span>`;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(12px)'; setTimeout(() => el.remove(), 280); }, duration);
  }

  function showModal(id) {
    document.querySelectorAll('.modal').forEach((m) => m.classList.remove('open'));
    const m = document.getElementById(id);
    if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden'; }
  }
  function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('open');
    if (!document.querySelector('.modal.open')) document.body.style.overflow = '';
  }

  function cardHTML(s, opts = {}) {
    const u = urgency(s);
    const saved = isSaved(s.id);
    const match = matchScore(s);
    const compared = state.compare.includes(s.id);
    return `
      <article class="scholarship-card ${s.featured ? 'featured' : ''}" data-id="${s.id}">
        <div class="card-top">
          <div class="card-logo" style="background:${s.color}1f">${s.icon}</div>
          <div style="display:flex;gap:6px">
            <button class="card-cmp-btn ${compared ? 'saved' : ''}" title="Compare" data-compare="${s.id}">⇄</button>
            <button class="card-save-btn ${saved ? 'saved' : ''}" title="Save" data-save="${s.id}">${saved ? '★' : '☆'}</button>
          </div>
        </div>
        <div>
          <div class="card-title">${esc(s.title)}</div>
          <div class="card-org">${esc(s.org)}</div>
        </div>
        <div class="card-badges">
          <span class="badge ${s.funding === 'full' ? 'badge-success' : 'badge-warning'}">${s.fundingLabel}</span>
          <span class="badge badge-primary">${s.degreeLabel}</span>
          <span class="badge badge-gray">${s.countryLabel}</span>
          ${match ? `<span class="match-pill">${match}% match</span>` : ''}
          ${eligibilityFit(s).no ? `<span class="badge badge-danger">${eligibilityFit(s).no} blocker${eligibilityFit(s).no === 1 ? '' : 's'}</span>` : ''}
        </div>
        <div class="card-meta">
          <span>💰 ${esc(s.amount)}</span>
          <span>📚 ${esc(s.fieldLabel)}</span>
        </div>
        <div class="card-deadline">
          <span>Deadline: <strong>${s.deadline}</strong></span>
          <span style="color:${u.color};font-weight:800">${u.label}</span>
        </div>
        <div class="card-actions">
          <a class="btn btn-primary btn-sm" href="details.html?id=${s.id}">View details</a>
          ${portalUrl(s.applyUrl) ? `<a class="btn btn-gold btn-sm" href="${esc(portalUrl(s.applyUrl))}" target="_blank" rel="noopener">Apply</a>` : ''}
          <button class="btn btn-outline btn-sm" data-track="${s.id}">Track</button>
        </div>
      </article>`;
  }

  function bindCardActions(root = document) {
    root.querySelectorAll('[data-save]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        const id = Number(btn.dataset.save);
        if (toggleSave(id)) {
          btn.classList.toggle('saved', isSaved(id));
          btn.textContent = isSaved(id) ? '★' : '☆';
        }
      });
    });
    root.querySelectorAll('[data-track]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        trackScholarship(Number(btn.dataset.track));
      });
    });
    root.querySelectorAll('[data-compare]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        toggleCompare(Number(btn.dataset.compare));
        btn.classList.toggle('saved', state.compare.includes(Number(btn.dataset.compare)));
      });
    });
  }

  function brandMark() {
    return '<img class="brand-mark" src="logo-mark.svg" alt="" width="40" height="40">';
  }
  function brandLockup(href = 'index.html') {
    return `<a class="nav-logo" href="${href}">${brandMark()}<span class="brand-word">Scholarship<span>Finder</span></span></a>`;
  }

  function navHTML(active) {
    const u = state.user;
    const notes = notifications();
    return `
      <a class="skip-link" href="#main">Skip to content</a>
      <nav class="nav" id="mainNav">
        <div class="nav-inner">
          ${brandLockup('index.html')}
          <ul class="nav-links">
            <li><a class="nav-link ${active === 'home' ? 'active' : ''}" data-tour="nav-home" href="index.html">Home</a></li>
            <li><a class="nav-link ${active === 'search' ? 'active' : ''}" data-tour="nav-search" href="search.html">Scholarships</a></li>
            <li><a class="nav-link ${active === 'guides' ? 'active' : ''}" data-tour="nav-guides" href="guides.html">Guides</a></li>
            <li><a class="nav-link ${active === 'essay' ? 'active' : ''}" data-tour="nav-essay" href="essay.html">Essay studio</a></li>
            <li><a class="nav-link ${active === 'dashboard' ? 'active' : ''}" data-tour="nav-dashboard" href="dashboard.html">Dashboard</a></li>
          </ul>
          <div class="nav-actions">
            ${u ? '<button class="icon-btn" id="tourBtn" title="App tour" aria-label="Start application tour">✦</button>' : ''}
            <button class="icon-btn" id="themeBtn" title="Toggle theme" aria-label="Toggle theme">${state.settings.theme === 'dark' ? '☀' : '☾'}</button>
            <div style="position:relative">
              <button class="icon-btn" id="notifBtn" title="Notifications" aria-label="Notifications">🔔${notes.length && u ? '<span class="dot"></span>' : ''}</button>
              <div class="notif-panel" id="notifPanel">
                <div class="notif-head">Alerts</div>
                ${notes.map((n) => `<div class="notif-item"><span>${n.icon}</span><span>${n.text}</span></div>`).join('') || '<div class="notif-item">You are all caught up.</div>'}
              </div>
            </div>
            ${u ? `
              <div style="position:relative">
                <button class="user-chip" id="userBtn">${avatarHTML(u)}<span class="hide-sm">${esc(u.firstName)}</span></button>
                <div class="user-menu" id="userMenu">
                  <div class="menu-head">${esc(u.firstName)} ${esc(u.lastName)}</div>
                  <a class="menu-item" href="dashboard.html">Dashboard</a>
                  <a class="menu-item" href="essay.html">Essay studio</a>
                  <a class="menu-item" href="dashboard.html#profile">Edit profile</a>
                  <a class="menu-item" href="compare.html">Compare list</a>
                  <button class="menu-item" id="logoutBtn">Sign out</button>
                </div>
              </div>` : `
              <a class="btn btn-ghost btn-sm hide-sm" href="#login" data-auth="login">Log in</a>
              <a class="btn btn-primary btn-sm" href="#signup" data-auth="signup">Get started</a>`}
            <button class="nav-hamburger" id="hamburger" aria-label="Open menu"><span></span><span></span><span></span></button>
          </div>
        </div>
      </nav>
      <div class="nav-mobile" id="mobileNav">
        <a class="nav-link" data-tour="nav-home" href="index.html">Home</a>
        <a class="nav-link" data-tour="nav-search" href="search.html">Scholarships</a>
        <a class="nav-link" data-tour="nav-guides" href="guides.html">Guides</a>
        <a class="nav-link" data-tour="nav-essay" href="essay.html">Essay studio</a>
        <a class="nav-link" data-tour="nav-dashboard" href="dashboard.html">Dashboard</a>
        ${u ? `<a class="nav-link" href="dashboard.html#profile">Profile</a>` : `<a class="nav-link" href="#signup" data-auth="signup">Create account</a>`}
      </div>`;
  }

  function footerHTML() {
    return `
      <footer class="footer">
        <div class="container footer-grid">
          <div>
            <div class="nav-logo">${brandMark()}<span class="brand-word">Scholarship<span>Finder</span></span></div>
            <p class="footer-desc">A calmer way to find funding, judge fit, and keep every deadline in one place.</p>
          </div>
          <div>
            <h4 class="footer-heading">Explore</h4>
            <ul class="footer-links">
              <li><a href="search.html">All scholarships</a></li>
              <li><a href="search.html?funding=full">Fully funded</a></li>
              <li><a href="search.html?sort=deadline">Closing soon</a></li>
              <li><a href="compare.html">Compare awards</a></li>
            </ul>
          </div>
          <div>
            <h4 class="footer-heading">For students</h4>
            <ul class="footer-links">
              <li><a href="guides.html">Application guides</a></li>
              <li><a href="essay.html">Essay studio</a></li>
              <li><a href="dashboard.html">Tracker</a></li>
              <li><a href="index.html#faq">FAQ</a></li>
              <li><a href="index.html#how">How it works</a></li>
            </ul>
          </div>
          <div>
            <h4 class="footer-heading">Account</h4>
            <ul class="footer-links">
              <li><a href="#login" data-auth="login">Log in</a></li>
              <li><a href="#signup" data-auth="signup">Create free account</a></li>
              <li><a href="dashboard.html#settings">Notification settings</a></li>
            </ul>
          </div>
        </div>
        <div class="container footer-bottom">
          <p>© 2026 ScholarshipFinder. Student experience — admin and live backend next.</p>
          <p>Made for applicants, not for noise.</p>
        </div>
      </footer>
      <div class="compare-bar" id="compareBar"></div>
      <button class="back-top" id="backTop" aria-label="Back to top">↑</button>
      <div class="toast-container" id="toastContainer"></div>
      <div id="loginModal" class="modal" role="dialog" aria-modal="true">
        <div class="modal-content">
          <button class="modal-close" data-close="loginModal">×</button>
          <h2 class="modal-title">Welcome back</h2>
          <p class="modal-subtitle">Your shortlist, notes, and essays save to your ScholarshipFinder account.</p>
          <form class="auth-form" id="loginForm">
            <div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email" required placeholder="you@email.com"></div>
            <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" required minlength="6" placeholder="At least 6 characters"></div>
            <div class="forgot-row"><button type="button" class="forgot-link" id="forgotLink">Forgot password?</button></div>
            <button class="btn btn-primary w-100" type="submit">Log in</button>
            <div class="auth-divider">or</div>
            <button class="btn btn-outline w-100" type="button" id="demoLogin">Continue as demo student</button>
            <button class="btn btn-ghost w-100" type="button" data-auth="signup">Create an account</button>
            <p class="text-muted" style="font-size:.78rem;text-align:center">Demo student: amara.demo@scholarshipfinder.app · demo123</p>
          </form>
        </div>
      </div>
      <div id="signupModal" class="modal" role="dialog" aria-modal="true">
        <div class="modal-content">
          <button class="modal-close" data-close="signupModal">×</button>
          <h2 class="modal-title">Start your shortlist</h2>
          <p class="modal-subtitle">A free student account. Admin tools will be a separate space later.</p>
          <form class="auth-form" id="signupForm">
            <div class="form-row">
              <div class="form-group"><label class="form-label">First name</label><input class="form-control" name="firstName" required placeholder="Amara"></div>
              <div class="form-group"><label class="form-label">Last name</label><input class="form-control" name="lastName" required placeholder="Mensah"></div>
            </div>
            <div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email" required placeholder="you@email.com"></div>
            <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" required minlength="6" placeholder="Create a password"></div>
            <label class="checkbox-label"><input type="checkbox" required> I agree this is a student demo account stored on the ScholarshipFinder server.</label>
            <button class="btn btn-primary w-100" type="submit">Create student account</button>
            <button class="btn btn-ghost w-100" type="button" data-auth="login">I already have an account</button>
          </form>
        </div>
      </div>
      <div id="resetModal" class="modal" role="dialog" aria-modal="true">
        <div class="modal-content">
          <button class="modal-close" data-close="resetModal">×</button>
          <div id="studentResetRoot"></div>
        </div>
      </div>`;
  }

  function renderCompareBar() {
    const bar = document.getElementById('compareBar');
    if (!bar) return;
    if (!state.compare.length) { bar.classList.remove('show'); return; }
    bar.classList.add('show');
    bar.innerHTML = `
      <div class="compare-slots">
        ${state.compare.map((id) => {
          const s = getScholarship(id);
          return `<div class="compare-slot">${s ? esc(s.title) : id} <button data-drop="${id}" style="background:none;border:0;color:#fff">×</button></div>`;
        }).join('')}
      </div>
      <a class="btn btn-gold btn-sm" href="compare.html">Compare ${state.compare.length}</a>
      <button class="btn btn-ghost btn-sm" id="clearCompare" style="color:#fff">Clear</button>`;
    bar.querySelectorAll('[data-drop]').forEach((b) => b.onclick = () => { toggleCompare(Number(b.dataset.drop)); document.querySelectorAll('[data-compare]').forEach((x) => x.classList.toggle('saved', state.compare.includes(Number(x.dataset.compare)))); });
    bar.querySelector('#clearCompare').onclick = () => { state.compare = []; save(); renderCompareBar(); };
  }

  function refreshChromeBits() {
    const badge = document.getElementById('notifBtn');
    if (badge && state.user && notifications().length) {
      if (!badge.querySelector('.dot')) badge.insertAdjacentHTML('beforeend', '<span class="dot"></span>');
    }
  }

  async function seedDemo() {
    try {
      await SFApi.login('amara.demo@scholarshipfinder.app', 'demo123', 'student');
      applyMe(await SFApi.get('/me'));
      if (!state.activity.length) {
        state.activity = [
          { id: 'x1', text: 'Moved <strong>Chevening</strong> to Interview', time: Date.now() - 7200000 },
          { id: 'x2', text: 'Submitted <strong>Erasmus Mundus</strong>', time: Date.now() - 86400000 }
        ];
        save();
      }
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  function ensureAuthSeeds() {}

  async function registerAccount(scope, data) {
    const payload = { ...data, role: scope === 'admin' ? 'admin' : 'student' };
    const res = await SFApi.signup(payload);
    return res.user;
  }

  async function checkLogin(scope, email, password) {
    try {
      const data = await SFApi.login(email, password, scope);
      return { ok: true, account: data.user, token: data.token };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  async function requestReset(scope, email) {
    try {
      return await SFApi.post('/auth/forgot', { email, scope });
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  async function confirmReset(scope, email, code, newPassword, confirmPassword) {
    try {
      await SFApi.post('/auth/reset', { email, scope, code, password: newPassword, confirmPassword });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  function renderPasswordReset(host, scope, onDone) {
    if (!host) return;
    let step = 1;
    let email = '';
    let lastCode = '';
    const title = scope === 'admin' ? 'Reset admin password' : 'Reset your password';
    const paint = () => {
      host.innerHTML = `
        <h2 class="modal-title">${title}</h2>
        <p class="modal-subtitle">We’ll generate a one-time code. Email delivery is still simulated — the code is stored on the server.</p>
        ${step === 1 ? `
          <form class="auth-form" id="resetEmailForm">
            <div class="form-group"><label class="form-label">Account email</label><input class="form-control" type="email" required value="${esc(email)}" placeholder="you@email.com"></div>
            <button class="btn btn-primary w-100" type="submit">Send reset code</button>
            <button class="btn btn-ghost w-100" type="button" id="resetBack">Back to log in</button>
          </form>` : ''}
        ${step === 2 ? `
          <form class="auth-form" id="resetCodeForm">
            <div class="demo-inbox">
              <strong>Demo inbox</strong>
              A real email is not connected yet. Use this code for ${esc(email)}:
              <div class="demo-code">${lastCode}</div>
            </div>
            <div class="form-group"><label class="form-label">6-digit code</label><input class="form-control" id="resetCodeInput" inputmode="numeric" maxlength="6" required placeholder="000000"></div>
            <button class="btn btn-primary w-100" type="submit">Verify code</button>
            <button class="btn btn-ghost w-100" type="button" id="resetResend">Send a new code</button>
          </form>` : ''}
        ${step === 3 ? `
          <form class="auth-form" id="resetPassForm">
            <div class="form-group"><label class="form-label">New password</label><input class="form-control" type="password" required minlength="6" placeholder="At least 6 characters"></div>
            <div class="form-group"><label class="form-label">Confirm new password</label><input class="form-control" type="password" required minlength="6" placeholder="Repeat the new password"></div>
            <button class="btn btn-primary w-100" type="submit">Save new password</button>
          </form>` : ''}`;
      host.querySelector('#resetBack')?.addEventListener('click', onDone);
      host.querySelector('#resetEmailForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        email = e.target.querySelector('input[type="email"]').value.trim().toLowerCase();
        const res = await requestReset(scope, email);
        if (!res.ok) { showToast(res.reason, 'error'); return; }
        lastCode = res.code;
        step = 2;
        showToast('Reset code generated (demo inbox)', 'success');
        paint();
      });
      host.querySelector('#resetResend')?.addEventListener('click', async () => {
        const res = await requestReset(scope, email);
        if (!res.ok) { showToast(res.reason, 'error'); return; }
        lastCode = res.code;
        showToast('New code generated', 'success');
        paint();
      });
      host.querySelector('#resetCodeForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const typed = host.querySelector('#resetCodeInput').value.trim();
        if (typed !== lastCode) { showToast('That code is not correct', 'error'); return; }
        step = 3;
        paint();
      });
      host.querySelector('#resetPassForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inputs = e.target.querySelectorAll('input[type="password"]');
        const res = await confirmReset(scope, email, lastCode, inputs[0].value, inputs[1].value);
        if (!res.ok) { showToast(res.reason, 'error'); return; }
        showToast('Password updated. Log in with the new one.', 'success');
        onDone();
      });
    };
    paint();
  }

  function mountChrome(active) {
    applyTheme();
    const host = document.getElementById('app-chrome');
    if (host) host.innerHTML = navHTML(active);
    const foot = document.getElementById('app-footer');
    if (foot) foot.innerHTML = footerHTML();
    renderCompareBar();

    const nav = document.getElementById('mainNav');
    const onScroll = () => {
      nav?.classList.toggle('scrolled', window.scrollY > 12);
      document.getElementById('backTop')?.classList.toggle('show', window.scrollY > 500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.getElementById('hamburger')?.addEventListener('click', () => {
      document.getElementById('hamburger').classList.toggle('open');
      document.getElementById('mobileNav').classList.toggle('open');
    });
    document.getElementById('themeBtn')?.addEventListener('click', () => {
      toggleTheme();
      document.getElementById('themeBtn').textContent = state.settings.theme === 'dark' ? '☀' : '☾';
    });
    document.getElementById('notifBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('notifPanel')?.classList.toggle('open');
      document.getElementById('userMenu')?.classList.remove('open');
    });
    document.getElementById('userBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('userMenu')?.classList.toggle('open');
      document.getElementById('notifPanel')?.classList.remove('open');
    });
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    document.getElementById('backTop')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.addEventListener('click', () => {
      document.getElementById('notifPanel')?.classList.remove('open');
      document.getElementById('userMenu')?.classList.remove('open');
    });

    document.querySelectorAll('[data-auth]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        showModal(el.dataset.auth === 'login' ? 'loginModal' : 'signupModal');
      });
    });
    document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => closeModal(el.dataset.close)));
    document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) closeModal(m.id); }));

    ensureAuthSeeds();

    document.getElementById('forgotLink')?.addEventListener('click', (e) => {
      e.preventDefault();
      closeModal('loginModal');
      showModal('resetModal');
      renderPasswordReset(document.getElementById('studentResetRoot'), 'student', () => {
        closeModal('resetModal');
        showModal('loginModal');
      });
    });

    document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = e.target.querySelector('input[type="email"]').value.trim();
      const password = e.target.querySelector('input[type="password"]').value;
      const res = await checkLogin('student', email, password);
      if (!res.ok) { showToast(res.reason, 'error'); return; }
      try {
        applyMe(await SFApi.get('/me'));
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
      closeModal('loginModal');
      sessionStorage.setItem('sf_tour_pending_v1', '1');
      sessionStorage.setItem('sf_tour_step_v1', '0');
      showToast(`Welcome back, ${res.account.firstName}`, 'success');
      goPage('dashboard.html');
    });
    document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const firstName = e.target.querySelector('[name="firstName"]').value.trim();
      const lastName = e.target.querySelector('[name="lastName"]').value.trim();
      const email = e.target.querySelector('input[type="email"]').value.trim();
      const password = e.target.querySelector('input[type="password"]').value;
      try {
        await registerAccount('student', { email, password, firstName, lastName });
        applyMe(await SFApi.get('/me'));
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
      closeModal('signupModal');
      sessionStorage.setItem('sf_tour_pending_v1', '1');
      sessionStorage.setItem('sf_tour_step_v1', '0');
      showToast('Account created. Tell us what you want to study.', 'success');
      goPage('dashboard.html#profile');
    });
    document.getElementById('demoLogin')?.addEventListener('click', async () => {
      try {
        await seedDemo();
      } catch {
        return;
      }
      sessionStorage.setItem('sf_tour_pending_v1', '1');
      sessionStorage.setItem('sf_tour_step_v1', '0');
      closeModal('loginModal');
      if (location.pathname.endsWith('dashboard.html')) location.reload();
      else goPage('dashboard.html');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach((m) => closeModal(m.id));
    });
    if (!document.querySelector('script[data-sf-tour]')) {
      const script = document.createElement('script');
      script.src = 'tour.js?v=4';
      script.dataset.sfTour = '1';
      document.body.appendChild(script);
    }
  }

  window.SF = {
    SCHOLARSHIPS, GUIDES, FAQS, COUNTRIES, FIELDS, DEGREE_LABEL, FUND_LABEL,
    state, save, daysLeft, fmtDate, urgency, matchScore, getScholarship,
    cardHTML, bindCardActions, mountChrome, showToast, showModal, closeModal,
    toggleSave, trackScholarship, toggleCompare, rememberView, isSaved, esc,
    updateUser, addActivity, saveSettings, notifications, requireUser, initials, avatarHTML, readAvatarFile,
    upsertScholarship, removeScholarship, nextScholarshipId, refreshCatalog, enrich,
    applyCatalog, applyMe, reloadCatalog, patchApplication, deleteApplication,
    ensureAuthSeeds, registerAccount, checkLogin, requestReset, confirmReset, renderPasswordReset,
    portalUrl, ready, PACK_ITEMS, packKeyForDoc, eligibilityMarks, eligibilityFit, fundingGap,
    brandMark, brandLockup
  };
  window.showToast = showToast;
  window.showModal = showModal;
  window.closeModal = closeModal;
})();
