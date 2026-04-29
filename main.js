/* ========================================
   MAIN.JS – Shared functionality across all pages
   ======================================== */

// ── Navigation scroll effect ──
(function () {
  const nav = document.getElementById('mainNav');
  if (nav) {
    const handler = () => nav.classList.toggle('scrolled', window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    handler();
  }
})();

// ── Mobile Hamburger ──
(function () {
  const btn = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  if (btn && mobileNav) {
    btn.addEventListener('click', () => {
      btn.classList.toggle('open');
      mobileNav.classList.toggle('open');
    });
  }
})();

// ── Toast System ──
function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: '✅', warning: '⚠️', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '💬'}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s, transform 0.3s';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Intersection Observer Animations ──
(function () {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.animate-fade-up').forEach(el => {
    if (!el.style.opacity) {
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    }
    observer.observe(el);
  });
})();

// ── Shared Scholarship Data ──
const SCHOLARSHIPS = [
  {
    id: 1,
    title: 'Chevening Scholarship 2026–2027',
    org: 'UK Foreign Commonwealth Office',
    icon: '🏛️',
    country: 'uk',
    countryLabel: '🇬🇧 United Kingdom',
    degree: 'master',
    degreeLabel: "Master's",
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Nov 5, 2026',
    daysLeft: 243,
    field: 'stem',
    fieldLabel: 'All Fields',
    amount: '£18,000/yr',
    featured: true,
    cat: ['all','uk'],
    color: '#1D4ED8'
  },
  {
    id: 2,
    title: 'Fulbright Foreign Student Program',
    org: 'U.S. Department of State',
    icon: '🇺🇸',
    country: 'us',
    countryLabel: '🇺🇸 United States',
    degree: 'phd',
    degreeLabel: 'PhD',
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Oct 12, 2026',
    daysLeft: 219,
    field: 'arts',
    fieldLabel: 'All Fields',
    amount: '$30,000/yr',
    featured: true,
    cat: ['all','us'],
    color: '#DC2626'
  },
  {
    id: 3,
    title: 'DAAD Scholarships for Postdocs',
    org: 'German Academic Exchange',
    icon: '🇩🇪',
    country: 'de',
    countryLabel: '🇩🇪 Germany',
    degree: 'postdoc',
    degreeLabel: 'Postdoctoral',
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Jan 31, 2027',
    daysLeft: 330,
    field: 'stem',
    fieldLabel: 'STEM',
    amount: '€2,400/month',
    featured: false,
    cat: ['all','eu'],
    color: '#059669'
  },
  {
    id: 4,
    title: 'Gates Cambridge Scholarship',
    org: 'Bill & Melinda Gates Foundation',
    icon: '🎓',
    country: 'uk',
    countryLabel: '🇬🇧 United Kingdom',
    degree: 'phd',
    degreeLabel: 'PhD',
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Dec 3, 2026',
    daysLeft: 271,
    field: 'stem',
    fieldLabel: 'All Fields',
    amount: '£18,500/yr',
    featured: true,
    cat: ['all','uk'],
    color: '#7C3AED'
  },
  {
    id: 5,
    title: 'Australia Awards Scholarships',
    org: 'Australian Government DFAT',
    icon: '🦘',
    country: 'au',
    countryLabel: '🇦🇺 Australia',
    degree: 'master',
    degreeLabel: "Master's",
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Apr 30, 2026',
    daysLeft: 54,
    field: 'social',
    fieldLabel: 'All Fields',
    amount: 'AUD 25,000/yr',
    featured: false,
    cat: ['all','asia'],
    color: '#0284C7'
  },
  {
    id: 6,
    title: 'Erasmus Mundus Joint Masters',
    org: 'European Commission',
    icon: '🇪🇺',
    country: 'de',
    countryLabel: '🇪🇺 Europe',
    degree: 'master',
    degreeLabel: "Master's",
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Jan 15, 2027',
    daysLeft: 314,
    field: 'engineering',
    fieldLabel: 'Engineering',
    amount: '€24,000/yr',
    featured: true,
    cat: ['all','eu'],
    color: '#0E7490'
  },
  {
    id: 7,
    title: 'MEXT Japanese Government Scholarship',
    org: 'Ministry of Education, Japan',
    icon: '🗾',
    country: 'jp',
    countryLabel: '🇯🇵 Japan',
    degree: 'master',
    degreeLabel: "Master's",
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'May 20, 2026',
    daysLeft: 74,
    field: 'stem',
    fieldLabel: 'STEM',
    amount: '¥143,000/month',
    featured: false,
    cat: ['all','asia'],
    color: '#E11D48'
  },
  {
    id: 8,
    title: 'Canada Vanier Graduate Scholarships',
    org: 'Government of Canada',
    icon: '🍁',
    country: 'ca',
    countryLabel: '🇨🇦 Canada',
    degree: 'phd',
    degreeLabel: 'PhD',
    funding: 'partial',
    fundingLabel: 'Partial Funding',
    deadline: 'Nov 1, 2026',
    daysLeft: 239,
    field: 'stem',
    fieldLabel: 'STEM & Health',
    amount: 'CA$50,000/yr',
    featured: false,
    cat: ['all','us'],
    color: '#D97706'
  },
  {
    id: 9,
    title: 'Rhodes Scholarship',
    org: 'Rhodes Trust',
    icon: '🏅',
    country: 'uk',
    countryLabel: '🇬🇧 United Kingdom',
    degree: 'master',
    degreeLabel: "Master's / PhD",
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Oct 1, 2026',
    daysLeft: 208,
    field: 'arts',
    fieldLabel: 'All Fields',
    amount: '£18,000/yr',
    featured: false,
    cat: ['all','uk'],
    color: '#7C3AED'
  },
  {
    id: 10,
    title: 'Orange Tulip Korean Scholarship',
    org: 'Nuffic Netherlands',
    icon: '🌷',
    country: 'nl',
    countryLabel: '🇳🇱 Netherlands',
    degree: 'master',
    degreeLabel: "Master's",
    funding: 'partial',
    fundingLabel: 'Partial',
    deadline: 'Feb 1, 2027',
    daysLeft: 331,
    field: 'engineering',
    fieldLabel: 'Engineering',
    amount: '€10,000',
    featured: false,
    cat: ['all','eu','asia'],
    color: '#EA580C'
  },
  {
    id: 11,
    title: 'Harvard Financial Aid Initiative',
    org: 'Harvard University',
    icon: '🏫',
    country: 'us',
    countryLabel: '🇺🇸 United States',
    degree: 'bachelor',
    degreeLabel: "Bachelor's",
    funding: 'partial',
    fundingLabel: 'Need-Based',
    deadline: 'Jan 1, 2027',
    daysLeft: 300,
    field: 'arts',
    fieldLabel: 'All Fields',
    amount: 'Up to $80,000',
    featured: false,
    cat: ['all','us','arts'],
    color: '#991B1B'
  },
  {
    id: 12,
    title: 'Korean Government Scholarship',
    org: 'NIIED Korea',
    icon: '🇰🇷',
    country: 'cn',
    countryLabel: '🇰🇷 South Korea',
    degree: 'master',
    degreeLabel: "Master's",
    funding: 'full',
    fundingLabel: 'Fully Funded',
    deadline: 'Mar 15, 2026',
    daysLeft: 8,
    field: 'stem',
    fieldLabel: 'STEM',
    amount: '₩700,000/month',
    featured: false,
    cat: ['all','asia'],
    color: '#1D4ED8'
  }
];

// Expose globally
window.SCHOLARSHIPS = SCHOLARSHIPS;
window.showToast = showToast;

// ── Smooth Scroll for anchor links ──
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});

// ── Progress bar animation helper ──
function animateProgress(selector, targetWidth) {
  setTimeout(() => {
    const bar = document.querySelector(selector);
    if (bar) bar.style.width = targetWidth;
  }, 300);
}
