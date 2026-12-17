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
    let saved = 'dark';
    try {
      saved = global.localStorage.getItem('aerofreight_theme_v1') || 'dark';
    } catch (_) {}
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      global.localStorage.setItem('aerofreight_theme_v1', next);
    } catch (_) {}
    updateThemeButtons(next);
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

  /* ---- Redesigned Logo SVG: Swept Aviation Delta Emblem ---- */
  const LOGO_SVG = `
    <svg class="af-logo__mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="afWingBg" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#13294B"/>
          <stop offset="100%" stop-color="#071122"/>
        </linearGradient>
        <linearGradient id="afWingBlade" x1="9" y1="29" x2="32" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#B9D7F0"/>
          <stop offset="100%" stop-color="#F6FAFF"/>
        </linearGradient>
      </defs>
      <polygon points="8,2 32,2 38,8 38,32 32,38 8,38 2,32 2,8" fill="url(#afWingBg)" stroke="rgba(200,211,227,0.34)" stroke-width="1.2"/>
      <path d="M8.5 27.5L29.5 10.5L24.5 24.5L17 21.8L8.5 27.5Z" fill="url(#afWingBlade)"/>
      <path d="M18.2 22.8L31.5 11.2L26.2 29.2L18.2 22.8Z" fill="#6FD6FF" fill-opacity="0.28"/>
      <path d="M9.5 29.5L22.5 22.4L27 25.4L14.5 31.2L9.5 29.5Z" fill="#FF5A1F"/>
      <circle cx="30.8" cy="10.2" r="2" fill="#FF5A1F"/>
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
      { label: 'Services', file: 'services.html', href: resolveUrl('pages/services.html'), code: '03' },
      { label: 'Booking', file: 'booking.html', href: resolveUrl('pages/booking.html'), code: '04' },
      { label: 'Tracking', file: 'tracking.html', href: resolveUrl('pages/tracking.html'), code: '05' },
      { label: 'Rates', file: 'rates.html', href: resolveUrl('pages/rates.html'), code: '06' },
      { label: 'Docs', file: 'documentation.html', href: resolveUrl('pages/documentation.html'), code: '07' },
      { label: 'About', file: 'about.html', href: resolveUrl('pages/about.html'), code: '02' },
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
          <a href="${resolveUrl('pages/user-dashboard.html')}"><span>User Dashboard</span><span class="code">11</span></a>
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
      <div class="af-footer__map-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 440" preserveAspectRatio="xMidYMid slice">
          <!-- Deep Midnight Navy World Continents over Royal Aviation Cobalt -->
          <g fill="#072448">
            <!-- Greenland & Northern Islands -->
            <path d="M402 18L478 10L518 46L482 94L420 112L386 72Z"/>
            <path d="M524 62L546 58L554 74L532 80Z"/>
            <!-- North & Central America -->
            <path d="M62 84L174 52L292 66L378 112L346 164L276 202L218 228L164 218L116 184L68 158Z"/>
            <!-- South America -->
            <path d="M236 244L306 236L378 274L412 332L376 398L318 434L284 426L258 362L224 300Z"/>
            <!-- UK, Europe & Scandinavia -->
            <path d="M618 74L694 42L756 62L774 114L724 148L682 172L618 180L590 148L606 106Z"/>
            <path d="M566 112L588 108L592 134L568 136Z"/>
            <!-- Africa & Madagascar -->
            <path d="M564 198L668 186L764 212L814 268L852 302L808 362L766 414L702 428L662 378L644 318L574 294L538 242Z"/>
            <path d="M826 352L844 344L848 386L824 390Z"/>
            <!-- Eurasia, India, SE Asia & Japan -->
            <path d="M778 66L942 44L1154 36L1342 66L1410 112L1354 188L1286 198L1224 238L1166 220L1118 286L1076 286L1044 226L992 216L944 228L902 198L828 230L776 198Z"/>
            <path d="M1284 148L1306 136L1318 158L1292 172Z"/>
            <!-- Maritime SE Asia & Australia -->
            <path d="M1112 292L1158 286L1172 308L1122 314Z"/>
            <path d="M1214 334L1336 318L1386 368L1356 418L1254 422L1204 380Z"/>
          </g>

          <!-- Dashed Pale-Ice Intercontinental Route Network -->
          <g fill="none" stroke="#CFE5F8" stroke-width="1.8" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.78">
            <path d="M168 134 C 242 114, 304 114, 344 128"/>
            <path d="M344 128 C 446 74, 542 74, 636 122"/>
            <path d="M168 134 C 318 188, 496 206, 636 122"/>
            <path d="M168 134 C 234 198, 286 238, 344 294"/>
            <path d="M262 192 C 308 228, 326 258, 344 294"/>
            <path d="M344 294 C 464 218, 544 166, 636 122"/>
            <path d="M344 378 C 482 346, 588 348, 728 386"/>
            <path d="M636 122 C 632 214, 668 296, 728 386"/>
            <path d="M636 122 C 742 146, 864 176, 976 196"/>
            <path d="M746 138 C 896 68, 1028 68, 1144 156"/>
            <path d="M728 386 C 836 312, 916 254, 976 196"/>
            <path d="M728 386 C 924 334, 1094 334, 1308 388"/>
            <path d="M976 196 C 1038 176, 1092 162, 1144 156"/>
            <path d="M976 196 C 1042 238, 1094 268, 1134 292"/>
            <path d="M1134 292 C 1212 318, 1266 346, 1308 388"/>
            <path d="M1144 156 C 1224 222, 1278 294, 1308 388"/>
            <path d="M1144 156 L 1286 148"/>
          </g>

          <!-- Glowing Concentric Beacon Hub Waypoints -->
          <g>
            <g transform="translate(168 134)"><circle r="8.5" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3.2" fill="#FFFFFF"/></g>
            <g transform="translate(262 192)"><circle r="8" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3" fill="#FFFFFF"/></g>
            <g transform="translate(344 128)"><circle r="8" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3" fill="#FFFFFF"/></g>
            <g transform="translate(344 294)"><circle r="8" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3" fill="#FFFFFF"/></g>
            <g transform="translate(344 378)"><circle r="8.5" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3.2" fill="#FFFFFF"/></g>
            <g transform="translate(636 122)"><circle r="9" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2.2"/><circle r="3.4" fill="#FFFFFF"/></g>
            <g transform="translate(746 138)"><circle r="8" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3" fill="#FFFFFF"/></g>
            <g transform="translate(728 386)"><circle r="8.5" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3.2" fill="#FFFFFF"/></g>
            <g transform="translate(976 196)"><circle r="9" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2.2"/><circle r="3.4" fill="#FFFFFF"/></g>
            <g transform="translate(1144 156)"><circle r="8.5" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3.2" fill="#FFFFFF"/></g>
            <g transform="translate(1134 292)"><circle r="8" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3" fill="#FFFFFF"/></g>
            <g transform="translate(1308 388)"><circle r="8.5" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3.2" fill="#FFFFFF"/></g>
            <g transform="translate(1286 148)"><circle r="8" fill="#7AB3E3" stroke="#E8F4FE" stroke-width="2"/><circle r="3" fill="#FFFFFF"/></g>
          </g>

          <!-- Crisp Pure White Commercial Freighter Silhouettes along Corridors -->
          <g fill="#FFFFFF">
            <g transform="translate(492 86) rotate(4) scale(0.58)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(966 96) rotate(12) scale(0.56)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(264 114) rotate(-8) scale(0.52)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(508 192) rotate(-18) scale(0.54)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(860 170) rotate(14) scale(0.54)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(1056 176) rotate(-16) scale(0.52)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(546 358) rotate(6) scale(0.54)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(854 292) rotate(-32) scale(0.52)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(1018 344) rotate(4) scale(0.54)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
            <g transform="translate(1242 292) rotate(48) scale(0.52)"><path d="M-22 0 L-6 -4 L8 -28 L14 -28 L7 -4 L22 -2 L28 -11 L32 -11 L28 0 L32 11 L28 11 L22 2 L7 4 L14 28 L8 28 L-6 4 Z"/></g>
          </g>
        </svg>
      </div>

      <div class="af-container af-footer__inner">
        <div class="af-footer__atlas-crest" aria-hidden="true"></div>

        <div class="af-footer__grid">
          <div class="af-footer__brand">
            <a class="af-logo" href="${resolveUrl('index.html')}">
              ${LOGO_SVG}
              <span class="af-logo__wordmark">
                <span class="af-logo__name" style="color:#fff;">Aero<span class="af-logo__accent">Freight</span></span>
                <span class="af-logo__sub">AVIATION CARGO PLATFORM</span>
              </span>
            </a>
            <p class="af-footer__desc">
              Precision widebody air cargo scheduling, temperature-assured ULD handling, and real-time flight corridor telemetry across 148 international airports.
            </p>
            <div class="af-badge af-badge--info" style="width:fit-content;">
              <span>UTC DISPATCH CLOCK:</span>
              <span id="af-footer-utc">--:--:-- UTC</span>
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

        <div class="af-footer__bottom">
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
