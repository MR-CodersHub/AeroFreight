/* ==========================================================================
   AeroFreight — Shared Header, Footer, Theme, Transitions, Modals, Motion
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});
  const prefersReducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function getPrefix() {
    const path = global.location.pathname.replace(/\\/g, '/');
    return path.includes('/pages/') ? '../' : './';
  }

  function resolveUrl(relFromRoot) {
    return getPrefix() + relFromRoot.replace(/^\.?\//, '');
  }

  function getCurrentPageKey() {
    const path = global.location.pathname.replace(/\\/g, '/');
    const file = path.split('/').pop() || 'index.html';
    return file.toLowerCase();
  }

  const MINIMAL_SHELL_PAGES = new Set([
    'user-dashboard.html',
    'admin-dashboard.html',
    'login.html',
    'signup.html',
    '404.html',
    'maintenance.html',
    'user-dashboard',
    'admin-dashboard',
    'login',
    'signup',
    '404',
    'maintenance'
  ]);

  function isMinimalShellPage() {
    return MINIMAL_SHELL_PAGES.has(getCurrentPageKey());
  }

  /* ---- Theme Persistence ---- */
  function initTheme() {
    let saved = 'light';
    try {
      saved = global.localStorage.getItem('aerofreight_theme_v1') || 'light';
    } catch (_) {}
    // Only accept known values
    if (saved !== 'dark' && saved !== 'light') saved = 'light';
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      global.localStorage.setItem('aerofreight_theme_v1', next);
    } catch (_) {}
    updateThemeButtons(next);
    global.dispatchEvent(new CustomEvent('af-theme-change', { detail: { theme: next } }));
    AF.toast(`Switched to ${next === 'dark' ? 'Midnight Aviation Navy' : 'Cloud Daylight'} mode.`, 'info');
  }

  function updateThemeButtons(theme) {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
      btn.innerHTML = theme === 'dark'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>';
    });
  }

  /* ---- Toast Rack ---- */
  function ensureToastRack() {
    let rack = document.getElementById('af-toast-rack');
    if (!rack) {
      rack = document.createElement('div');
      rack.id = 'af-toast-rack';
      rack.className = 'af-toast-rack';
      rack.setAttribute('aria-live', 'polite');
      document.body.appendChild(rack);
    }
    return rack;
  }

  AF.getLoaderGifUrl = () => resolveUrl('assets/images/af-loader.gif');

  AF.renderLoader = function (label = 'DISPATCHING FLIGHT TELEMETRY...', compact = false) {
    return `
      <div class="af-loader-widget ${compact ? 'af-loader-widget--sm' : ''}" role="status" aria-live="polite">
        <span class="af-loader-widget__badge">
          <img src="${AF.getLoaderGifUrl()}" alt="Loading" class="af-loader-widget__gif" />
        </span>
        ${label ? `<span class="af-loader-widget__label">${escapeHtml(label)}</span>` : ''}
      </div>
    `;
  };

  AF.toast = function (message, type = 'info', duration = 3800) {
    const rack = ensureToastRack();
    const el = document.createElement('div');
    el.className = `af-toast af-toast--${type}`;
    const loaderThumb = type === 'loading'
      ? `<span class="af-toast__loader"><img src="${AF.getLoaderGifUrl()}" alt="" /></span>`
      : '';
    el.innerHTML = `<div style="display:flex;align-items:center;gap:0.65rem;min-width:0;">${loaderThumb}<span>${escapeHtml(message)}</span></div><button type="button" aria-label="Dismiss notification" style="background:none;border:none;cursor:pointer;color:inherit;font-weight:700;">✕</button>`;
    el.querySelector('button').addEventListener('click', () => el.remove());
    rack.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, duration);
  };

  /* ---- Reusable Modal / Confirmation Dialog ---- */
  function ensureModalRoot() {
    let backdrop = document.getElementById('af-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'af-modal-backdrop';
      backdrop.className = 'af-modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.innerHTML = '<div class="af-modal" id="af-modal-box"></div>';
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) AF.closeModal();
      });
      document.body.appendChild(backdrop);
    }
    return backdrop;
  }

  AF.openModal = function ({ title, bodyHtml, onMount }) {
    const backdrop = ensureModalRoot();
    const box = document.getElementById('af-modal-box');
    box.innerHTML = `
      <div class="af-modal__head">
        <h3 class="af-h3">${escapeHtml(title)}</h3>
        <button type="button" class="af-icon-btn" id="af-modal-close-btn" aria-label="Close modal">✕</button>
      </div>
      <div class="af-modal__body">${bodyHtml}</div>
    `;
    document.getElementById('af-modal-close-btn').addEventListener('click', AF.closeModal);
    backdrop.classList.add('is-open');
    if (typeof onMount === 'function') onMount(box);
  };

  AF.closeModal = function () {
    const backdrop = document.getElementById('af-modal-backdrop');
    if (backdrop) backdrop.classList.remove('is-open');
  };

  AF.confirmDialog = function ({ title, message, confirmLabel = 'Confirm', danger = false }) {
    return new Promise((resolve) => {
      AF.openModal({
        title,
        bodyHtml: `
          <p class="af-lead" style="font-size:1rem;margin-bottom:1.5rem;">${escapeHtml(message)}</p>
          <div style="display:flex;justify-content:flex-end;gap:0.75rem;flex-wrap:wrap;">
            <button type="button" class="af-btn af-btn--glass" id="af-confirm-cancel">Cancel</button>
            <button type="button" class="af-btn ${danger ? 'af-btn--danger' : 'af-btn--primary'}" id="af-confirm-ok">${escapeHtml(confirmLabel)}</button>
          </div>
        `,
        onMount(box) {
          box.querySelector('#af-confirm-cancel').addEventListener('click', () => {
            AF.closeModal();
            resolve(false);
          });
          box.querySelector('#af-confirm-ok').addEventListener('click', () => {
            AF.closeModal();
            resolve(true);
          });
        }
      });
    });
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  AF.escapeHtml = escapeHtml;

  /* ---- Redesigned Logo SVG: Swept Freighter & Dual-Blue Orbital Swooshes ---- */
  const LOGO_SVG = `
    <svg class="af-logo__mark" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <!-- Top-down Widebody Cargo Jet Climbing Upward Right -->
      <g transform="translate(30 14) rotate(-24)">
        <path class="af-logo__jet" d="M-14 0 L-5 -2.2 L-1 -15 L2.5 -15 L1.5 -2.2 L10 -1.3 L13.5 -6.2 L15.5 -6.2 L13.2 0 L15.5 6.2 L13.5 6.2 L10 1.3 L1.5 2.2 L2.5 15 L-1 15 L-5 2.2 Z"/>
        <ellipse class="af-logo__jet" cx="2.5" cy="-6.2" rx="2.4" ry="1.2"/>
        <ellipse class="af-logo__jet" cx="2.5" cy="6.2" rx="2.4" ry="1.2"/>
      </g>
      <!-- Inner Deep Cobalt Crescent Swoop -->
      <path class="af-logo__arc-deep" d="M 19 18 C 11 24 11 35 23 39 C 31 41.5 41 41.5 49 41 C 38 42.8 25 43.5 16 39 C 6 34 7 22 19 18 Z"/>
      <!-- Middle Vibrant Sky-Cyan Sweeping Arc -->
      <path class="af-logo__arc-sky" d="M 14 14 C 2 22 2 37 18 43 C 31 47.5 48 45.5 62 40 C 49 47.5 28 50.5 14 45 C -1 39 -1 22 14 14 Z"/>
      <!-- Outer Cobalt Accent Blade -->
      <path class="af-logo__arc-deep" d="M 4 31 C 3 39 11 47 26 49.5 C 33 50.5 39 50 44 49 C 33 52 17 51.5 8 44 C 2.5 39.5 2.5 34.5 4 31 Z"/>
    </svg>
  `;

  /* ---- Inject Header & Mobile Drawer ---- */
  function renderNavigation() {
    const header = document.getElementById('af-header');
    if (!header) return;

    const settings = AF.Store ? AF.Store.getSettings() : null;
    if (settings && settings.showMaintenanceBanner && !getCurrentPageKey().includes('maintenance')) {
      const existingBanner = document.getElementById('af-maint-banner');
      if (!existingBanner) {
        const banner = document.createElement('div');
        banner.id = 'af-maint-banner';
        banner.className = 'af-global-banner';
        banner.innerHTML = `<span class="af-mono" style="color:var(--accent-primary);margin-right:0.5rem;">OPS NOTICE</span> ${escapeHtml(settings.maintenanceNotice)} <a href="${resolveUrl('pages/maintenance.html')}" style="text-decoration:underline;margin-left:0.5rem;font-weight:700;">View Hangar Status</a>`;
        header.parentNode.insertBefore(banner, header);
      }
    }

    const currentFile = getCurrentPageKey();
    const minimal = isMinimalShellPage();
    const isDashboard = currentFile.includes('user-dashboard') || currentFile.includes('admin-dashboard');
    header.classList.toggle('af-header--minimal', minimal);
    header.classList.toggle('af-header--dashboard', isDashboard);

    if (minimal) {
      header.innerHTML = `
        <div class="af-container af-header__inner">
          <a class="af-logo" href="${resolveUrl('index.html')}" aria-label="AeroFreight Home">
            ${LOGO_SVG}
            <span class="af-logo__wordmark">
              <span class="af-logo__name">Aero<span class="af-logo__accent">Freight</span></span>
              <span class="af-logo__sub">GLOBAL AIR CARGO</span>
            </span>
          </a>

          <div class="af-header__actions">
            <button type="button" class="af-icon-btn" data-theme-toggle aria-label="Toggle theme"></button>
          </div>
        </div>
      `;

      const existingDrawer = document.getElementById('af-mobile-drawer');
      if (existingDrawer) existingDrawer.remove();

      updateThemeButtons(document.documentElement.getAttribute('data-theme') || 'dark');
      document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        btn.addEventListener('click', toggleTheme);
      });

      global.addEventListener(
        'scroll',
        () => {
          header.classList.toggle('is-scrolled', global.scrollY > 18);
        },
        { passive: true }
      );
      return;
    }

    const session = AF.Store ? AF.Store.getSession() : null;

    const navItems = [
      { label: 'Home', file: 'index.html', href: resolveUrl('index.html'), code: '01' },
      { label: 'About', file: 'about.html', href: resolveUrl('pages/about.html'), code: '02' },
      { label: 'Services', file: 'services.html', href: resolveUrl('pages/services.html'), code: '03' },
      { label: 'Booking', file: 'booking.html', href: resolveUrl('pages/booking.html'), code: '04' },
      { label: 'Tracking', file: 'tracking.html', href: resolveUrl('pages/tracking.html'), code: '05' },
      { label: 'Rates', file: 'rates.html', href: resolveUrl('pages/rates.html'), code: '06' },
      { label: 'Docs', file: 'documentation.html', href: resolveUrl('pages/documentation.html'), code: '07' },
      { label: 'Contact', file: 'contact.html', href: resolveUrl('pages/contact.html'), code: '08' }
    ];

    const portalHref = session
      ? resolveUrl(session.role === 'admin' ? 'pages/admin-dashboard.html' : 'pages/user-dashboard.html')
      : resolveUrl('pages/login.html');
    const portalLabel = session ? (session.role === 'admin' ? 'Admin Ops' : 'Dashboard') : 'Portal Login';

    header.innerHTML = `
      <div class="af-container af-header__inner">
        <a class="af-logo" href="${resolveUrl('index.html')}" aria-label="AeroFreight Home">
          ${LOGO_SVG}
          <span class="af-logo__wordmark">
            <span class="af-logo__name">Aero<span class="af-logo__accent">Freight</span></span>
            <span class="af-logo__sub">GLOBAL AIR CARGO</span>
          </span>
        </a>

        <nav class="af-nav" aria-label="Primary Navigation">
          ${navItems
            .map(
              (item) =>
                `<a class="af-nav__link ${currentFile === item.file ? 'is-active' : ''}" href="${item.href}">${item.label}</a>`
            )
            .join('')}
        </nav>

        <div class="af-header__actions">
          <div class="af-profile-menu" id="af-profile-menu">
            <button type="button" class="af-icon-btn" id="af-profile-btn" aria-label="Open profile menu" aria-haspopup="true" aria-expanded="false">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 21a8 8 0 0 0-16 0"/>
                <circle cx="12" cy="8" r="4"/>
              </svg>
            </button>
            <div class="af-profile-menu__dropdown" id="af-profile-dropdown" role="menu" aria-label="Profile menu">
              <a role="menuitem" class="af-profile-menu__item" href="${resolveUrl('pages/user-dashboard.html')}">User Dashboard</a>
              <a role="menuitem" class="af-profile-menu__item" href="${resolveUrl('pages/admin-dashboard.html')}">Admin Dashboard</a>
              <a role="menuitem" class="af-profile-menu__item" href="${resolveUrl('pages/login.html')}">Login</a>
              <a role="menuitem" class="af-profile-menu__item" href="${resolveUrl('pages/signup.html')}">Sign Up</a>
            </div>
          </div>
          <button type="button" class="af-icon-btn" data-theme-toggle aria-label="Toggle theme"></button>
          <a class="af-btn af-btn--primary af-btn--sm af-hide-xs" href="${resolveUrl('pages/booking.html')}">Book Air Cargo</a>
          <button type="button" class="af-burger" id="af-burger-btn" aria-label="Open menu" aria-expanded="false" aria-controls="af-mobile-drawer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>
          </button>
        </div>
      </div>
    `;

    // Build mobile drawer
    let drawer = document.getElementById('af-mobile-drawer');
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'af-mobile-drawer';
      drawer.className = 'af-mobile-drawer';
      drawer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(drawer);
    }

    drawer.innerHTML = `
      <button type="button" class="af-icon-btn af-mobile-drawer__close" id="af-drawer-close" aria-label="Close navigation drawer">✕</button>
      <div>
        <p class="af-eyebrow" style="margin-bottom:1.2rem;">Flight Deck Navigation</p>
        <div class="af-mobile-nav">
          ${navItems.map((i) => `<a href="${i.href}"><span>${i.label}</span><span class="code">${i.code}</span></a>`).join('')}
        </div>
      </div>
      <div style="display:grid;gap:0.75rem;margin-top:1.5rem;">
        <a class="af-btn af-btn--primary" href="${resolveUrl('pages/booking.html')}">Book Air Freight</a>
        <a class="af-btn af-btn--glass" href="${resolveUrl('pages/login.html')}">${session ? 'Switch Account / Sign Out' : 'Client Login / Signup'}</a>
      </div>
    `;

    const burger = document.getElementById('af-burger-btn');
    const closeBtn = document.getElementById('af-drawer-close');
    const toggleDrawer = (open) => {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      burger.setAttribute('aria-expanded', String(open));
    };
    burger.addEventListener('click', () => toggleDrawer(true));
    closeBtn.addEventListener('click', () => toggleDrawer(false));
    drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => toggleDrawer(false)));

    const profileMenu = document.getElementById('af-profile-menu');
    const profileBtn = document.getElementById('af-profile-btn');
    const profileDropdown = document.getElementById('af-profile-dropdown');
    const closeProfileMenu = () => {
      if (!profileMenu) return;
      profileMenu.classList.remove('is-open');
      profileBtn?.setAttribute('aria-expanded', 'false');
    };
    if (profileBtn && profileMenu) {
      profileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = profileMenu.classList.toggle('is-open');
        profileBtn.setAttribute('aria-expanded', String(isOpen));
      });
      profileDropdown?.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeProfileMenu));
      document.addEventListener('click', (e) => {
        if (!profileMenu.contains(e.target)) closeProfileMenu();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeProfileMenu();
      });
    }

    updateThemeButtons(document.documentElement.getAttribute('data-theme') || 'dark');
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });

    global.addEventListener(
      'scroll',
      () => {
        header.classList.toggle('is-scrolled', global.scrollY > 18);
      },
      { passive: true }
    );
  }

  /* ---- Inject Footer ---- */
  function renderFooter() {
    const footer = document.getElementById('af-footer');
    if (isMinimalShellPage()) {
      if (footer) footer.remove();
      return;
    }
    if (!footer) return;

    footer.innerHTML = `
      <!-- Sculpted Full-Width White Crescent Horizon Wave -->
      <div class="af-footer__wave-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 140" preserveAspectRatio="none">
          <defs>
            <filter id="afFooterWaveShadow" x="-5%" y="-35%" width="110%" height="160%">
              <feDropShadow dx="0" dy="-4" stdDeviation="6" flood-color="#012E3D" flood-opacity="0.32"/>
            </filter>
          </defs>
          <path
            d="M 0 112 C 360 132 960 124 1440 28 L 1440 140 L 0 140 Z"
            fill="#FFFFFF"
            filter="url(#afFooterWaveShadow)"
          />
        </svg>
      </div>

      <div class="af-container af-footer__inner">
        <div class="af-footer__grid">
          <div class="af-footer__brand">
            <a class="af-logo" href="${resolveUrl('index.html')}">
              ${LOGO_SVG}
              <span class="af-logo__wordmark">
                <span class="af-logo__name" style="color:#fff;">Aero<span class="af-logo__accent">Freight</span></span>
                <span class="af-logo__sub">GLOBAL AIR CARGO</span>
              </span>
            </a>
            <p class="af-footer__desc">
              Precision widebody air cargo scheduling, temperature-assured ULD handling, and real-time flight corridor telemetry across 148 international airports.
            </p>
            <div class="af-badge af-badge--info" style="width:fit-content;">
              <span>UTC DISPATCH CLOCK:</span>
              <span id="af-footer-utc">--:--:-- UTC</span>
            </div>

            <!-- Open Paper-Cut Climbing White Widebody Jet & Rising Cusp Swoop Sculpture -->
            <div class="af-footer__jet-stage" aria-hidden="true">
              <svg viewBox="0 0 380 154" fill="none">
                <defs>
                  <filter id="afJetShadow" x="-15%" y="-15%" width="135%" height="145%">
                    <feDropShadow dx="2" dy="6" stdDeviation="4.5" flood-color="#012E3E" flood-opacity="0.36"/>
                  </filter>
                </defs>
                <!-- Rising Swept Contrail Cusp sweeping upward cleanly into Teal Sky -->
                <path
                  d="M 6 154 C 46 112 86 90 116 82 C 96 102 98 130 144 154 Z"
                  fill="#FFFFFF"
                  filter="url(#afJetShadow)"
                />
                <!-- Front-3/4 Climbing Pure White Widebody Twin-Engine Jet -->
                <g filter="url(#afJetShadow)">
                  <path d="M 122 64 L 116 39 L 123 39 L 135 61 Z" fill="#FFFFFF"/>
                  <path d="M 116 68 L 78 65 L 82 62 L 124 63 Z" fill="#FFFFFF"/>
                  <path d="M 136 66 L 26 24 L 30 22 L 154 53 Z" fill="#FFFFFF"/>
                  <path d="M 78 44 L 84 48 L 80 50 L 73 45 Z" fill="#FFFFFF"/>
                  <path d="M 104 54 L 110 58 L 105 60 L 98 55 Z" fill="#FFFFFF"/>
                  <path d="M 206 58 L 262 63 L 260 66 L 204 64 Z" fill="#FFFFFF"/>
                  <path d="M 114 71 C 110 66 124 58 148 51 C 176 42 206 34 222 36 C 231 37 235 44 230 50 C 222 59 194 69 162 74 C 134 78 118 76 114 71 Z" fill="#FFFFFF"/>
                  <path d="M 212 39.5 L 222 38.2 L 225 41.2 L 214 43 Z" fill="#232A31"/>
                  <line x1="164" y1="49" x2="206" y2="41.5" stroke="#232A31" stroke-width="1.6" stroke-dasharray="1.8 2.2"/>
                  <ellipse cx="144" cy="59" rx="11.5" ry="9.5" fill="#FFFFFF"/>
                  <ellipse cx="146" cy="59.5" rx="7.2" ry="6.8" fill="#232A31"/>
                  <ellipse cx="226" cy="64" rx="10.5" ry="8.8" fill="#FFFFFF"/>
                  <ellipse cx="227" cy="64.5" rx="6.6" ry="6.2" fill="#232A31"/>
                </g>
              </svg>
            </div>
          </div>

          <div class="af-footer__col">
            <h4>Air Cargo Platform</h4>
            <div class="af-footer__links">
              <a href="${resolveUrl('index.html')}">01 · Home Experience</a>
              <a href="${resolveUrl('pages/about.html')}">02 · About AeroFreight</a>
              <a href="${resolveUrl('pages/services.html')}">03 · Cargo Services</a>
              <a href="${resolveUrl('pages/booking.html')}">04 · Shipment Booking</a>
              <a href="${resolveUrl('pages/tracking.html')}">05 · Shipment Tracking</a>
            </div>
          </div>

          <div class="af-footer__col">
            <h4>Tariffs &amp; Compliance</h4>
            <div class="af-footer__links">
              <a href="${resolveUrl('pages/rates.html')}">06 · Freight Rates &amp; Calculator</a>
              <a href="${resolveUrl('pages/documentation.html')}">07 · Shipping Documentation</a>
              <a href="${resolveUrl('pages/contact.html')}">08 · Global Dispatch Contact</a>
              <a href="${resolveUrl('pages/404.html')}">13 · Off-Radar 404 Recovery</a>
              <a href="${resolveUrl('pages/maintenance.html')}">14 · System Maintenance</a>
            </div>
          </div>

          <div class="af-footer__col">
            <h4>Operations Portals</h4>
            <div class="af-footer__links">
              <a href="${resolveUrl('pages/login.html')}">09 · Portal Login</a>
              <a href="${resolveUrl('pages/signup.html')}">10 · Shipper Registration</a>
              <a href="${resolveUrl('pages/user-dashboard.html')}">11 · User Dashboard</a>
              <a href="${resolveUrl('pages/admin-dashboard.html')}">12 · Admin Control Tower</a>
            </div>
          </div>
        </div>
      </div>

      <!-- Pure White Crescent Floor Legal Bar matching reference bottom surface -->
      <div class="af-footer__wave-shelf">
        <div class="af-container af-footer__bottom">
          <span>© 2026 AeroFreight Aviation Logistics. Illustrative demonstration platform with local browser persistence.</span>
          <span class="af-mono">GLOBAL CONNECTIVITY · SPEED · PRECISION · TRUST</span>
        </div>
      </div>
    `;

    const tickUtc = () => {
      const el = document.getElementById('af-footer-utc');
      if (el) {
        const now = new Date();
        el.textContent = now.toISOString().slice(11, 19) + ' UTC';
      }
    };
    tickUtc();
    setInterval(tickUtc, 1000);
  }

  /* ---- Cinematic Page Transitions (BFCache & Back/Forward Safe) ---- */
  function initPageTransitions() {
    let curtain = document.getElementById('af-page-curtain');
    if (!curtain) {
      curtain = document.createElement('div');
      curtain.id = 'af-page-curtain';
      curtain.className = 'af-page-curtain';
      curtain.setAttribute('aria-hidden', 'true');
      curtain.innerHTML = `
        <div class="af-page-curtain__content">
          <span class="af-loader-medallion">
            <img src="${AF.getLoaderGifUrl()}" alt="Loading" class="af-loader-medallion__gif" />
          </span>
          <div class="af-page-curtain__mark" id="af-curtain-mark">AEROFREIGHT · DISPATCHING FLIGHT CORRIDOR</div>
        </div>
      `;
      document.body.appendChild(curtain);
    }

    const clearCurtain = () => {
      curtain.classList.remove('is-leaving');
    };

    clearCurtain();
    global.addEventListener('pageshow', clearCurtain);

    AF.navigateWithLoader = function (targetUrl, label = 'AEROFREIGHT · DISPATCHING FLIGHT CORRIDOR', delayMs = 280) {
      if (prefersReducedMotion) {
        global.location.href = targetUrl;
        return;
      }
      const mark = document.getElementById('af-curtain-mark');
      if (mark && label) mark.textContent = label;
      curtain.classList.add('is-leaving');
      let navigated = false;
      const go = () => {
        if (navigated) return;
        navigated = true;
        global.location.href = targetUrl;
      };
      setTimeout(go, delayMs);
      setTimeout(clearCurtain, 1200);
    };

    if (prefersReducedMotion) return;

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;

      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;

      try {
        const targetUrl = new URL(link.href, global.location.href);
        if (targetUrl.origin !== global.location.origin && global.location.protocol !== 'file:') return;
        if (targetUrl.pathname === global.location.pathname && targetUrl.search === global.location.search && targetUrl.hash) return;
      } catch (_) {
        return;
      }

      e.preventDefault();
      AF.navigateWithLoader(link.href, 'AEROFREIGHT · DISPATCHING FLIGHT CORRIDOR', 300);
    });
  }

  /* ---- Back-to-Top Control ---- */
  function initBackToTop() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'af-back-top';
    btn.setAttribute('aria-label', 'Return to top of page');
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
    btn.addEventListener('click', () => {
      global.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(btn);

    global.addEventListener(
      'scroll',
      () => {
        btn.classList.toggle('is-visible', global.scrollY > 360);
      },
      { passive: true }
    );
  }

  /* ---- Scroll Reveal, Animated Counters, Accordions, Lightbox, Magnetic CTA ---- */
  function initScrollAndInteractions() {
    // Scroll Reveal (threshold 0 + generous preload margin so tall sections never stay blank)
    const reveals = document.querySelectorAll('.reveal-item');
    const isSmallViewport = global.innerWidth <= 640;
    if (prefersReducedMotion || isSmallViewport || !('IntersectionObserver' in global)) {
      reveals.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0, rootMargin: '160px 0px 160px 0px' }
      );
      reveals.forEach((el) => obs.observe(el));

      const revealVisibleNow = () => {
        const limit = global.innerHeight + 160;
        reveals.forEach((el) => {
          if (!el.classList.contains('is-revealed')) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= limit) {
              el.classList.add('is-revealed');
              obs.unobserve(el);
            }
          }
        });
      };
      global.addEventListener('scroll', revealVisibleNow, { passive: true });
      revealVisibleNow();
    }

    // Animated Counters
    const counters = document.querySelectorAll('[data-counter]');
    const runCounter = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = 'true';
      const target = Number(el.dataset.counter);
      const decimals = Number(el.dataset.decimals || 0);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      if (prefersReducedMotion) {
        el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
        return;
      }
      const start = performance.now();
      const duration = 1150;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        el.textContent = `${prefix}${val.toFixed(decimals)}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in global) {
      const cObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              runCounter(e.target);
              cObs.unobserve(e.target);
            }
          });
        },
        { threshold: 0.25 }
      );
      counters.forEach((c) => cObs.observe(c));
    } else {
      counters.forEach(runCounter);
    }

    // FAQ Accordions
    document.querySelectorAll('.af-accordion').forEach((acc) => {
      acc.querySelectorAll('.af-accordion__trigger').forEach((trigger) => {
        trigger.addEventListener('click', () => {
          const item = trigger.closest('.af-accordion__item');
          const willOpen = !item.classList.contains('is-open');
          acc.querySelectorAll('.af-accordion__item').forEach((other) => {
            other.classList.remove('is-open');
            const btn = other.querySelector('.af-accordion__trigger');
            if (btn) btn.setAttribute('aria-expanded', 'false');
          });
          if (willOpen) {
            item.classList.add('is-open');
            trigger.setAttribute('aria-expanded', 'true');
          }
        });
      });
    });

    // Image Zoom Lightbox
    const zoomFrames = document.querySelectorAll('.af-photo-frame[data-zoomable]');
    if (zoomFrames.length) {
      let lb = document.getElementById('af-lightbox');
      if (!lb) {
        lb = document.createElement('div');
        lb.id = 'af-lightbox';
        lb.className = 'af-lightbox';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-label', 'Enlarged aviation photograph');
        lb.innerHTML = `
          <button type="button" class="af-icon-btn" style="position:fixed;top:1.25rem;right:1.25rem;" aria-label="Close enlarged view">✕</button>
          <div id="af-lightbox-stage"></div>
          <p id="af-lightbox-cap" class="af-mono" style="color:#dce6f5;margin-top:0.85rem;font-size:0.82rem;text-align:center;"></p>
        `;
        document.body.appendChild(lb);
        lb.addEventListener('click', (e) => {
          if (e.target === lb || e.target.tagName === 'BUTTON') {
            lb.classList.remove('is-open');
            lb.querySelector('#af-lightbox-stage').innerHTML = '';
          }
        });
      }
      zoomFrames.forEach((frame) => {
        frame.addEventListener('click', () => {
          const img = frame.querySelector('img');
          if (!img) return;
          const stage = lb.querySelector('#af-lightbox-stage');
          stage.innerHTML = '';
          const full = document.createElement('img');
          full.src = img.src;
          full.alt = img.alt;
          stage.appendChild(full);
          lb.querySelector('#af-lightbox-cap').textContent = img.alt;
          lb.classList.add('is-open');
        });
      });
    }

    // Subtle Magnetic CTA Buttons on Desktop Pointer Devices
    if (!prefersReducedMotion && global.matchMedia('(pointer: fine)').matches) {
      document.querySelectorAll('[data-magnetic]').forEach((btn) => {
        btn.addEventListener('mousemove', (e) => {
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - r.left - r.width / 2) * 0.16;
          const dy = (e.clientY - r.top - r.height / 2) * 0.2;
          btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        });
        btn.addEventListener('mouseleave', () => {
          btn.style.transform = '';
        });
      });
    }

    initDashboardSidebarSpy();
  }

  function initDashboardSidebarSpy() {
    const nav = document.querySelector('.af-dash-nav');
    if (!nav) return;

    const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
    if (!links.length) return;

    const sections = links
      .map((link) => {
        const id = decodeURIComponent(link.getAttribute('href') || '').slice(1);
        const section = id ? document.getElementById(id) : null;
        return section ? { link, section } : null;
      })
      .filter(Boolean);

    if (!sections.length) return;

    const setActive = (id) => {
      links.forEach((link) => {
        const linkId = decodeURIComponent(link.getAttribute('href') || '').slice(1);
        const isActive = linkId === id;
        link.classList.toggle('is-active', isActive);
        if (isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    // Click: set active immediately for responsive feedback.
    links.forEach((link) => {
      link.addEventListener('click', () => {
        const id = decodeURIComponent(link.getAttribute('href') || '').slice(1);
        if (id) setActive(id);
      });
    });

    const getOffset = () => {
      const header = document.getElementById('af-header');
      const headerH = header ? header.offsetHeight : 0;
      return headerH + 28;
    };

    const syncOnScroll = () => {
      const offset = getOffset();
      const activationLine = offset + 140;
      let currentId = sections[0].section.id;

      sections.forEach(({ section }) => {
        const top = section.getBoundingClientRect().top;
        if (top <= activationLine) currentId = section.id;
      });

      // If near page bottom, highlight the last section.
      const doc = document.documentElement;
      const scrollTop = global.scrollY || doc.scrollTop || document.body.scrollTop || 0;
      const scrollHeight = Math.max(doc.scrollHeight, document.body.scrollHeight);
      const nearBottom = global.innerHeight + scrollTop >= scrollHeight - 60;
      if (nearBottom) currentId = sections[sections.length - 1].section.id;

      setActive(currentId);
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      global.requestAnimationFrame(() => {
        syncOnScroll();
        ticking = false;
      });
    };

    const scrollTargets = [global, document, document.body, document.documentElement];
    scrollTargets.forEach((t) => {
      if (t && t.addEventListener) t.addEventListener('scroll', onScroll, { passive: true });
    });
    global.addEventListener('resize', onScroll);
    global.addEventListener('hashchange', () => {
      const id = (global.location.hash || '').slice(1);
      if (id && sections.some((s) => s.section.id === id)) setActive(id);
      global.requestAnimationFrame(syncOnScroll);
    });

    // Initial sync (respect hash if present).
    const hashId = (global.location.hash || '').slice(1);
    if (hashId && sections.some((s) => s.section.id === hashId)) {
      setActive(hashId);
      global.requestAnimationFrame(syncOnScroll);
    } else {
      syncOnScroll();
    }
  }

  AF.initShell = function () {
    initTheme();
    renderNavigation();
    renderFooter();
    initPageTransitions();
    initBackToTop();
    initScrollAndInteractions();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', AF.initShell);
  } else {
    AF.initShell();
  }
})(window);
