import { initScene4D } from './scene4d.js';

const FALLBACK_STATS = {
  followers: 0,
  publicRepos: 6,
  latestTag: 'v3.5.4',
  latestUrl: 'https://github.com/YoMitsuApp/YoMiTsu/releases/tag/v3.5.4',
};

const FALLBACK_ORG_REPOS = [
  {
    name: 'YoMiTsu',
    description:
      'Cross-platform Flutter + Rust 7-world media aggregation & reader suite (Android, Linux, Windows, macOS, iOS) with Kotatsu-grade comic reader, 28 native locales, Qidian live scraper & CI/CD releases.',
    language: 'Dart / Rust',
    stars: 0,
    forks: 0,
    url: 'https://github.com/YoMitsuApp/YoMiTsu',
    badge: 'Flagship • v3.5.4',
  },
  {
    name: 'yomitsu-parsers',
    description:
      'High-performance Rust & Python multi-source scraper registry (243 audited sources) powering comics, novels, donghua, anime, and Asian drama catalogs with live 12h health telemetry.',
    language: 'Python / Rust',
    stars: 0,
    forks: 0,
    url: 'https://github.com/YoMitsuApp/yomitsu-parsers',
    badge: 'OTA Registry',
  },
  {
    name: 'yomitsu-discussion',
    description:
      'Real-time Discord/Fluxer-inspired community hub powering YoMiTsu Discussion with OAuth sign-in, isolated custom server channels, roles, threads, and schema definitions.',
    language: 'TypeScript',
    stars: 0,
    forks: 0,
    url: 'https://github.com/YoMitsuApp/yomitsu-discussion',
    badge: 'Fluxer Fork',
  },
];

const FEATURED_ORDER = ['YoMiTsu', 'yomitsu-parsers', 'yomitsu-discussion'];
const CONTACT_EMAIL = 'yomitsuapp@gmail.com';
const TELEGRAM_URL = 'https://t.me/+QL-ESawMITQ0M2I1';

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 3200);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderOrgRepos(repos, latestTag = FALLBACK_STATS.latestTag) {
  const container = document.getElementById('org-repos-grid');
  if (!container) return;

  const map = new Map(repos.map((r) => [r.name, r]));
  const cards = FEATURED_ORDER.map((name) => {
    const live = map.get(name);
    const fb = FALLBACK_ORG_REPOS.find((r) => r.name === name);
    if (!live && !fb) return null;
    const desc =
      name === 'YoMiTsu'
        ? fb.description.replace('v3.5.4', latestTag)
        : live?.description || fb.description;
    return {
      name,
      description: desc,
      language: live?.language || fb.language,
      stars: live?.stargazers_count ?? fb.stars,
      forks: live?.forks_count ?? fb.forks,
      url: live?.html_url || fb.url,
      badge: name === 'YoMiTsu' ? `Flagship • ${latestTag}` : fb.badge,
    };
  }).filter(Boolean);

  container.innerHTML = cards
    .map(
      (r) => `
      <article class="glass-card repo-card tilt-card">
        <div class="repo-card-head">
          <a class="repo-name" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.name)}</a>
          <span class="lang-badge">${escapeHtml(r.language)}</span>
        </div>
        <p class="repo-desc">${escapeHtml(r.description)}</p>
        <div class="repo-meta">
          <span>${escapeHtml(r.badge)} · ★ ${Number(r.stars)}</span>
          <a class="repo-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">Open Repo →</a>
        </div>
      </article>`
    )
    .join('');

  bindCardInteractions();
}

function applyStats(stats) {
  const followersEl = document.getElementById('stat-followers');
  const reposEl = document.getElementById('stat-repos');
  const releaseEl = document.getElementById('stat-release');
  const releaseBtn = document.getElementById('org-latest-release-btn');

  if (followersEl) followersEl.textContent = String(stats.followers);
  if (reposEl) reposEl.textContent = String(stats.publicRepos);
  if (releaseEl) releaseEl.textContent = stats.latestTag;
  if (releaseBtn) {
    releaseBtn.href = stats.latestUrl;
    releaseBtn.innerHTML = releaseBtn.innerHTML.replace(/v\d+\.\d+\.\d+/g, stats.latestTag);
  }
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { signal: ctrl.signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } finally {
    clearTimeout(id);
  }
}

async function syncLiveGitHub() {
  // Hydrate instantly from cached or static fallback values first
  let cached = null;
  try {
    cached = JSON.parse(localStorage.getItem('yomitsu_gh_cache_v1') || 'null');
  } catch {
    cached = null;
  }
  const initialStats = cached?.stats || FALLBACK_STATS;
  applyStats(initialStats);
  renderOrgRepos(cached?.orgRepos || [], initialStats.latestTag);

  try {
    const [user, release, orgRepos] = await Promise.all([
      fetchJsonWithTimeout('https://api.github.com/users/OneShadowAK'),
      fetchJsonWithTimeout('https://api.github.com/repos/YoMitsuApp/YoMiTsu/releases/latest'),
      fetchJsonWithTimeout('https://api.github.com/orgs/YoMitsuApp/repos?sort=updated&per_page=10'),
    ]);

    const stats = {
      followers: Number(user?.followers ?? FALLBACK_STATS.followers),
      publicRepos: Number(user?.public_repos ?? FALLBACK_STATS.publicRepos),
      latestTag: String(release?.tag_name || FALLBACK_STATS.latestTag),
      latestUrl: String(release?.html_url || FALLBACK_STATS.latestUrl),
    };
    const reposList = Array.isArray(orgRepos) ? orgRepos : [];

    applyStats(stats);
    renderOrgRepos(reposList, stats.latestTag);
    try {
      localStorage.setItem(
        'yomitsu_gh_cache_v1',
        JSON.stringify({ stats, orgRepos: reposList, ts: Date.now() })
      );
    } catch {
      // Ignore quota errors
    }
  } catch {
    // Silent fallback — cached or static values are already visible!
  }
}

let sceneApi = null;

function bindCardInteractions() {
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  document.querySelectorAll('.glass-card').forEach((card) => {
    if (card.dataset.bound === '1') return;
    card.dataset.bound = '1';
    if (!finePointer) return;

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      if (card.classList.contains('tilt-card') && !(sceneApi && sceneApi.getEcoMode())) {
        const rx = ((y / rect.height) - 0.5) * -5.2;
        const ry = ((x / rect.width) - 0.5) * 6.2;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

function bindMagneticButtons() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('.magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      if (sceneApi && sceneApi.getEcoMode()) return;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.16;
      btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

function initFilters() {
  const pills = document.querySelectorAll('.filter-pill');
  const cards = document.querySelectorAll('#bento-projects .bento-card');
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.dataset.filter || 'all';
      pills.forEach((p) => p.classList.toggle('active', p === pill));
      cards.forEach((card) => {
        const cat = card.dataset.category || '';
        const visible = filter === 'all' || cat.split(/\s+/).includes(filter);
        card.classList.toggle('hidden', !visible);
      });
    });
  });
}

function initReveals() {
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add('is-visible'));
  }

  // Active nav highlighting
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const navIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((a) => {
            a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-38% 0px -48% 0px', threshold: 0 }
    );
    sections.forEach((s) => navIo.observe(s));
  }
}

function initSmoothScrollAndGsap() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.3,
    });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    if (lenis) {
      lenis.on('scroll', window.ScrollTrigger.update);
    }
    window.ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (sceneApi) sceneApi.setScrollProgress(self.progress);
      },
    });
    window.gsap.from('.hero-stagger', {
      y: 26,
      opacity: 0,
      duration: 0.78,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });
  }
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('contact-submit-btn');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        subject: String(fd.get('subject') || 'General').trim(),
        message: String(fd.get('message') || '').trim(),
        _subject: `[Portfolio] ${String(fd.get('subject') || 'Message')} — ${String(fd.get('name') || 'Visitor')}`,
        _captcha: 'false',
      };
      if (!payload.name || !payload.email || !payload.message) {
        statusEl.textContent = 'Please complete your name, email, and message.';
        statusEl.className = 'form-status err';
        return;
      }

      submitBtn.disabled = true;
      const origLabel = submitBtn.textContent;
      submitBtn.textContent = 'Sending...';
      statusEl.textContent = '';
      statusEl.className = 'form-status';

      try {
        const resp = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || data.success === 'false') {
          throw new Error(data.message || `HTTP ${resp.status}`);
        }
        form.reset();
        statusEl.textContent = 'Message sent! I will reply directly to your email.';
        statusEl.className = 'form-status ok';
        showToast('Message sent successfully!');
      } catch {
        const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
          payload._subject
        )}&body=${encodeURIComponent(
          `From: ${payload.name} <${payload.email}>\n\n${payload.message}`
        )}`;
        statusEl.innerHTML = `Direct endpoint unavailable right now. <a href="${mailtoHref}" style="color:#00e5ff;text-decoration:underline;">Open pre-filled email draft instead →</a>`;
        statusEl.className = 'form-status err';
        showToast('Fallback email draft ready.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = origLabel;
      }
    });
  }

  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = CONTACT_EMAIL;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      copyBtn.textContent = 'Copied!';
      showToast(`Copied ${CONTACT_EMAIL}`);
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 2200);
    });
  }

  // Sync live Telegram URL button safely
  document.querySelectorAll('[data-telegram-link]').forEach((a) => {
    a.href = TELEGRAM_URL;
  });
}

function initHeaderControls() {
  const motionBtn = document.getElementById('motion-toggle-btn');
  const motionLabel = document.getElementById('motion-toggle-label');
  function syncMotionUi(isEco) {
    if (!motionBtn || !motionLabel) return;
    motionBtn.classList.toggle('eco', isEco);
    motionLabel.textContent = isEco ? '4D Motion: Eco' : '4D Motion: High';
    motionBtn.setAttribute('aria-pressed', String(!isEco));
  }

  sceneApi = initScene4D({ onModeChange: syncMotionUi });
  if (sceneApi) syncMotionUi(sceneApi.getEcoMode());

  if (motionBtn && sceneApi) {
    motionBtn.addEventListener('click', () => {
      sceneApi.toggleEcoMode();
      showToast(
        sceneApi.getEcoMode()
          ? '4D Motion switched to Eco (low GPU).'
          : '4D Motion switched to High.'
      );
    });
  }

  document.querySelectorAll('[data-print-resume]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderControls();
  initSmoothScrollAndGsap();
  initReveals();
  initFilters();
  bindCardInteractions();
  bindMagneticButtons();
  initContactForm();
  syncLiveGitHub();
});
