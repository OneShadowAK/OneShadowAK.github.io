import { initScene4D } from './scene4d.js?v=20261226c';

// Optional Web3Forms access key (https://web3forms.com). When left empty, submitting
// the form opens the instant zero-failure Dispatch Card (Gmail Web / Mail App / Telegram / Copy).
const WEB3FORMS_ACCESS_KEY = '';
const CONTACT_EMAIL = 'yomitsuapp@gmail.com';
const TELEGRAM_URL = 'https://t.me/+ZmskPRQo9RFmMTI1';

const FALLBACK_STATS = {
  followers: 0,
  publicRepos: 7,
  latestTag: 'v5.2.0',
  latestUrl: 'https://github.com/YoMitsuApp/YoMiTsu/releases/tag/v5.2.0',
  oneReadTag: 'v1.0.0',
  oneReadUrl: 'https://github.com/OneShadowAK/ONE-READ/releases/tag/v1.0.0',
  liveInstalls: '104+',
};

const FALLBACK_ORG_REPOS = [
  {
    name: 'YoMiTsu',
    description:
      'Pure-Kotlin native Android 8-panel suite with 15 3D/4D Cyber-Cat animated splash screens, zero-black-screen launch, GitHub Sponsors Hub, detailed Changelog, Media3 streaming, real server labels & 7-service Tracker sync.',
    language: 'Kotlin',
    stars: 0,
    url: 'https://github.com/YoMitsuApp/YoMiTsu',
    badge: 'Flagship • v5.2.0',
  },
  {
    name: 'yomitsu-parsers',
    description:
      'Unified pure-Kotlin MediaDomain-isolated parser engine powering Comic, Novel, Donghua, Anime & Drama catalogs with real <option> server labels and hardened CI/CD.',
    language: 'Kotlin',
    stars: 0,
    url: 'https://github.com/YoMitsuApp/yomitsu-parsers',
    badge: 'Pure Kotlin Parsers',
  },
  {
    name: 'yomitsu-discussion',
    description:
      'Community discussion module & Discord bridge backing YoMiTsu live discussions.',
    language: 'Kotlin / TypeScript',
    stars: 0,
    url: 'https://github.com/YoMitsuApp/yomitsu-discussion',
    badge: 'Discussion Hub',
  },
];

const FEATURED_ORDER = ['YoMiTsu', 'yomitsu-parsers', 'yomitsu-discussion'];
const ZONE_IDS = ['hero', 'yomitsu', 'sponsor', 'projects', 'skills', 'contact'];

let sceneApi = null;
let lenisInstance = null;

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

async function copyTextSafe(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return true;
    } catch {
      return false;
    }
  }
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
        ? fb.description.replace('v5.2.0', latestTag)
        : live?.description || fb.description;
    return {
      name,
      description: desc,
      language: live?.language || fb.language,
      stars: live?.stargazers_count ?? fb.stars,
      url: live?.html_url || fb.url,
      badge: name === 'YoMiTsu' ? `Flagship • ${latestTag}` : fb.badge,
    };
  }).filter(Boolean);

  container.innerHTML = cards
    .map(
      (r) => `
      <article class="glass-card repo-card tilt-card fan-card">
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
  animateOrgFanCards();
}

function animateOrgFanCards() {
  if (
    !window.gsap ||
    !window.ScrollTrigger ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  const fanCards = document.querySelectorAll('#org-repos-grid .fan-card');
  if (!fanCards.length) return;
  window.gsap.fromTo(
    fanCards,
    { y: 34, opacity: 0, rotateX: 8 },
    {
      y: 0,
      opacity: 1,
      rotateX: 0,
      duration: 0.72,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '#yomitsu',
        start: 'top 76%',
        once: true,
      },
    }
  );
}

function applyStats(stats) {
  const followersEl = document.getElementById('stat-followers');
  const reposEl = document.getElementById('stat-repos');
  const releaseEl = document.getElementById('stat-release');
  const installsEl = document.getElementById('stat-installs');
  const liveInstallsEl = document.getElementById('live-installs-count');
  const releaseBtn = document.getElementById('org-latest-release-btn');
  const oneReadEl = document.getElementById('stat-oneread');
  const oneReadBtn = document.getElementById('one-read-release-btn');
  if (followersEl) followersEl.textContent = String(stats.followers);
  if (reposEl) reposEl.textContent = String(stats.publicRepos);
  if (releaseEl) releaseEl.textContent = stats.latestTag;
  const installsMsg = String(stats.liveInstalls || FALLBACK_STATS.liveInstalls);
  if (installsEl) installsEl.textContent = installsMsg;
  if (liveInstallsEl) liveInstallsEl.textContent = installsMsg;
  if (releaseBtn) {
    releaseBtn.href = stats.latestUrl;
    releaseBtn.textContent = `Latest Release (${stats.latestTag})`;
  }
  const oneReadTag = stats.oneReadTag || FALLBACK_STATS.oneReadTag;
  const oneReadUrl = stats.oneReadUrl || FALLBACK_STATS.oneReadUrl;
  if (oneReadEl) oneReadEl.textContent = oneReadTag;
  if (oneReadBtn) {
    oneReadBtn.href = oneReadUrl;
    oneReadBtn.textContent = `Release ${oneReadTag} →`;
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
    const [user, release, orgRepos, oneReadRel, installsData] = await Promise.all([
      fetchJsonWithTimeout('https://api.github.com/users/OneShadowAK'),
      fetchJsonWithTimeout('https://api.github.com/repos/YoMitsuApp/YoMiTsu/releases/latest'),
      fetchJsonWithTimeout('https://api.github.com/orgs/YoMitsuApp/repos?sort=updated&per_page=10'),
      fetchJsonWithTimeout('https://api.github.com/repos/OneShadowAK/ONE-READ/releases/latest').catch(() => null),
      fetchJsonWithTimeout('https://raw.githubusercontent.com/YoMitsuApp/.github/main/stats/live-installs.json').catch(() => null),
    ]);
    const stats = {
      followers: Number(user?.followers ?? FALLBACK_STATS.followers),
      publicRepos: Number(user?.public_repos ?? FALLBACK_STATS.publicRepos),
      latestTag: String(release?.tag_name || FALLBACK_STATS.latestTag),
      latestUrl: String(release?.html_url || FALLBACK_STATS.latestUrl),
      oneReadTag: String(oneReadRel?.tag_name || FALLBACK_STATS.oneReadTag),
      oneReadUrl: String(oneReadRel?.html_url || FALLBACK_STATS.oneReadUrl),
      liveInstalls: String(installsData?.message || FALLBACK_STATS.liveInstalls),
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
      // Ignore storage quota errors
    }
  } catch {
    // Cached/static fallback already displayed cleanly
  }
}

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
        const rx = (y / rect.height - 0.5) * -6.0;
        const ry = (x / rect.width - 0.5) * 7.0;
        card.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

function bindMagneticElements() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('.magnetic').forEach((el) => {
    if (el.dataset.magBound === '1') return;
    el.dataset.magBound = '1';
    el.addEventListener('pointermove', (e) => {
      if (sceneApi && sceneApi.getEcoMode()) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.16;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}

function initFilters() {
  const pills = document.querySelectorAll('.filter-pill');
  const cards = Array.from(document.querySelectorAll('#bento-projects .bento-card'));
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.dataset.filter || 'all';
      pills.forEach((p) => p.classList.toggle('active', p === pill));

      // Smooth Flip-style transition across showcase cards
      const showing = [];
      cards.forEach((card) => {
        const cat = card.dataset.category || '';
        const visible = filter === 'all' || cat.split(/\s+/).includes(filter);
        card.classList.toggle('hidden', !visible);
        if (visible) showing.push(card);
      });

      if (window.gsap && showing.length) {
        window.gsap.fromTo(
          showing,
          { opacity: 0, scale: 0.94, y: 18 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.055,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }
      if (window.ScrollTrigger) {
        setTimeout(() => window.ScrollTrigger.refresh(), 60);
      }
    });
  });
}

function initSmoothScrollAndChoreography() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progressBar = document.getElementById('scroll-progress-bar');

  if (window.Lenis && !reduced) {
    document.documentElement.classList.add('lenis-active');
    lenisInstance = new window.Lenis({
      lerp: 0.085,
      duration: 1.25,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.6,
      infinite: false,
    });

    lenisInstance.on('scroll', (e) => {
      if (progressBar) {
        progressBar.style.transform = `scaleX(${Math.max(0, Math.min(1, e.progress || 0))})`;
      }
      if (sceneApi) sceneApi.setScrollProgress(e.progress || 0, e.velocity || 0);
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    });

    if (window.gsap) {
      window.gsap.ticker.add((time) => lenisInstance.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenisInstance.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } else {
    document.documentElement.classList.add('no-lenis');
    window.addEventListener(
      'scroll',
      () => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const prog = Math.max(0, Math.min(1, window.scrollY / max));
        if (progressBar) progressBar.style.transform = `scaleX(${prog})`;
        if (sceneApi) sceneApi.setScrollProgress(prog, 0);
      },
      { passive: true }
    );
  }

  // Smooth Lenis anchor scrolling for dock, CTAs, mobile drawer & footer top link
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (lenisInstance) {
        lenisInstance.scrollTo(target, { offset: -84, duration: 1.4 });
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Section-by-section zone switching for 3D/4D morphing choreography
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  const sectionEls = ZONE_IDS.map((id) => document.getElementById(id)).filter(Boolean);
  if ('IntersectionObserver' in window && sectionEls.length) {
    const zoneIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          const zoneIdx = ZONE_IDS.indexOf(id);
          if (zoneIdx >= 0 && sceneApi) sceneApi.setActiveZone(zoneIdx);
          navLinks.forEach((a) => {
            a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-34% 0px -48% 0px', threshold: 0 }
    );
    sectionEls.forEach((s) => zoneIo.observe(s));
  }

  // Reveal observer fallback
  const revealEls = document.querySelectorAll('.reveal');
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
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // GSAP distinct section choreographies
  if (window.gsap && window.ScrollTrigger && !reduced) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    // Zone 1 (#hero): masked kinetic clip-path reveal + parallax stat pills
    window.gsap.from('.hero-line-mask', {
      yPercent: 112,
      opacity: 0,
      duration: 0.9,
      stagger: 0.12,
      ease: 'power4.out',
      clearProps: 'transform,opacity',
    });
    window.gsap.from('.hero-stagger', {
      y: 22,
      opacity: 0,
      duration: 0.72,
      stagger: 0.08,
      delay: 0.18,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });
    window.gsap.to('.hero-stats', {
      y: -26,
      ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    // Zone 4 (#skills): staggered wave cascade across the 4-column Stack Matrix
    window.gsap.from('#skills .stack-card', {
      y: 38,
      opacity: 0,
      duration: 0.65,
      stagger: { amount: 0.42, from: 'start' },
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '#skills .stack-grid', start: 'top 82%', once: true },
    });
  }
}

function initContactPipeline() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('contact-submit-btn');
  const dispatchCard = document.getElementById('dispatch-card');
  const dispatchGmail = document.getElementById('dispatch-gmail-btn');
  const dispatchMailto = document.getElementById('dispatch-mailto-btn');
  const dispatchTelegram = document.getElementById('dispatch-telegram-btn');
  const dispatchCopy = document.getElementById('dispatch-copy-btn');
  const dispatchPreview = document.getElementById('dispatch-preview');
  const dispatchClose = document.getElementById('dispatch-close-btn');

  let lastFormattedMessage = '';

  function openDispatchCard(payload) {
    const emailSubject = `[Portfolio] ${payload.subject} — ${payload.name}`;
    const emailBody = `From: ${payload.name} <${payload.email}>\nTopic: ${payload.subject}\n\n${payload.message}`;
    lastFormattedMessage = `Subject: ${emailSubject}\n\n${emailBody}`;

    if (dispatchGmail) {
      dispatchGmail.href =
        `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}` +
        `&su=${encodeURIComponent(emailSubject)}` +
        `&body=${encodeURIComponent(emailBody)}`;
    }
    if (dispatchMailto) {
      dispatchMailto.href =
        `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(emailSubject)}` +
        `&body=${encodeURIComponent(emailBody)}`;
    }
    if (dispatchPreview) {
      dispatchPreview.textContent = lastFormattedMessage;
    }
    if (dispatchCard) {
      dispatchCard.hidden = false;
      dispatchCard.classList.add('open');
      if (window.gsap) {
        window.gsap.fromTo(
          dispatchCard,
          { opacity: 0, y: 12, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'power2.out' }
        );
      }
    }
    if (statusEl) {
      statusEl.textContent = 'Ready to send — choose Gmail, Mail App, Telegram, or Copy below.';
      statusEl.className = 'form-status ok';
    }
  }

  if (dispatchClose && dispatchCard) {
    dispatchClose.addEventListener('click', () => {
      dispatchCard.hidden = true;
      dispatchCard.classList.remove('open');
    });
  }

  if (dispatchTelegram) {
    dispatchTelegram.addEventListener('click', async () => {
      if (lastFormattedMessage) {
        const ok = await copyTextSafe(lastFormattedMessage);
        showToast(
          ok
            ? 'Message copied! Paste & send in Telegram.'
            : 'Opening Telegram — copy your message from the preview.'
        );
      }
    });
  }

  if (dispatchCopy) {
    dispatchCopy.addEventListener('click', async () => {
      const ok = await copyTextSafe(lastFormattedMessage);
      dispatchCopy.textContent = ok ? 'Copied!' : 'Copy Failed';
      showToast(ok ? 'Formatted message copied!' : 'Select & copy preview above.');
      setTimeout(() => {
        dispatchCopy.textContent = 'Copy Formatted Message';
      }, 2200);
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        subject: String(fd.get('subject') || 'General').trim(),
        message: String(fd.get('message') || '').trim(),
      };
      if (!payload.name || !payload.email || !payload.message) {
        statusEl.textContent = 'Please complete your name, email, and message.';
        statusEl.className = 'form-status err';
        return;
      }

      // If Web3Forms key is configured, attempt direct API delivery first.
      if (WEB3FORMS_ACCESS_KEY.trim()) {
        submitBtn.disabled = true;
        const origLabel = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
        try {
          const resp = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              access_key: WEB3FORMS_ACCESS_KEY.trim(),
              from_name: payload.name,
              email: payload.email,
              subject: `[Portfolio] ${payload.subject} — ${payload.name}`,
              message: payload.message,
            }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || data.success === false) {
            throw new Error(data.message || `HTTP ${resp.status}`);
          }
          form.reset();
          if (dispatchCard) dispatchCard.hidden = true;
          statusEl.textContent = 'Message delivered directly! I will reply soon.';
          statusEl.className = 'form-status ok';
          showToast('Message delivered!');
          return;
        } catch {
          // Gracefully fall through to zero-failure instant Dispatch Card (no red error!)
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = origLabel;
        }
      }

      openDispatchCard(payload);
    });
  }

  const bindCopyEmail = (btn, resetLabel) => {
    if (!btn) return;
    btn.addEventListener('click', async () => {
      await copyTextSafe(CONTACT_EMAIL);
      btn.textContent = 'Copied!';
      showToast('Copied yomitsuapp@gmail.com!');
      setTimeout(() => {
        btn.textContent = resetLabel;
      }, 2200);
    });
  };
  bindCopyEmail(document.getElementById('copy-email-btn'), 'Copy');
  bindCopyEmail(document.getElementById('quick-copy-email-btn'), `Copy Email (${CONTACT_EMAIL})`);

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

function initDownloadHub() {
  const tabs = document.querySelectorAll('[data-dl-tab]');
  const panels = document.querySelectorAll('[data-dl-panel]');
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-dl-tab');
      tabs.forEach((t) => {
        const active = t === btn;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach((p) => {
        p.classList.toggle('active', p.getAttribute('data-dl-panel') === target);
      });
    });
  });
  document.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-copy-text') || '';
      const ok = await copyTextSafe(text);
      showToast(ok ? 'Install command copied!' : 'Copy unavailable');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderControls();
  initSmoothScrollAndChoreography();
  initDownloadHub();
  initFilters();
  bindCardInteractions();
  bindMagneticElements();
  initContactPipeline();
  syncLiveGitHub();
});
