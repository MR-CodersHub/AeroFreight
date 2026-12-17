/* ==========================================================================
   AeroFreight — Home Page Controller (index.html)
   Wires 3D WebGL Aircraft, 2D Great-Circle Map, Service Tiers & Ops Stepper
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function initHome() {
    // 1. Mount WebGL 3D Hero Aircraft
    const heroCanvas = document.getElementById('home-hero-webgl');
    const hero3d = AF.WebGLAircraftHero
      ? AF.WebGLAircraftHero(heroCanvas, { initialMode: 'cruise', centerAircraft: true, cameraDistanceScale: 1.18 })
      : null;

    document.querySelectorAll('[data-hero-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-hero-mode]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (hero3d) hero3d.setMode(btn.dataset.heroMode);
      });
    });

    // Quick Track Redirect
    const quickForm = document.getElementById('home-quick-track-form');
    if (quickForm) {
      quickForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const awb = (document.getElementById('home-awb-input')?.value || '').trim();
        global.location.href = `./pages/tracking.html${awb ? `?awb=${encodeURIComponent(awb)}` : ''}`;
      });
    }

    // 2. Mount 2D Global Route Map & Hub Inspector
    const mapCanvas = document.getElementById('home-route-map');
    const chipsWrap = document.getElementById('home-hub-chips');
    const updateHubDetail = (hub) => {
      document.getElementById('hub-detail-city').textContent = `${hub.city} (${hub.code})`;
      document.getElementById('hub-detail-region').textContent = hub.region;
      document.getElementById('hub-detail-terminal').textContent = `Terminal: ${hub.terminal}`;
      document.getElementById('hub-detail-cap').textContent = `${hub.capacityTons.toLocaleString()} Tons/day`;
      document.getElementById('hub-detail-zone').textContent = `${hub.domesticZone} · ${hub.country}`;
      const bookLink = document.getElementById('hub-book-link');
      if (bookLink) {
        bookLink.href = `./pages/booking.html?origin=${encodeURIComponent(hub.code)}`;
        bookLink.textContent = `Book From ${hub.code}`;
      }
      if (chipsWrap) {
        chipsWrap.querySelectorAll('.af-hub-chip').forEach((c) => {
          c.classList.toggle('is-active', c.dataset.hub === hub.code);
        });
      }
    };

    const routeMap = AF.RouteMap2D
      ? AF.RouteMap2D(mapCanvas, {
          initialHub: 'ANC',
          preventLabelOverlap: true,
          onSelectHub: updateHubDetail,
          palette: {
            glowInner: 'rgba(140, 207, 240, 0.24)',
            glowOuter: 'rgba(16, 44, 70, 0.0)',
            landFill: 'rgba(23, 105, 170, 0.42)',
            landStroke: 'rgba(140, 207, 240, 0.45)',
            laneActive: 'rgba(242, 140, 56, 0.96)',
            laneIdle: 'rgba(140, 207, 240, 0.34)',
            dotActive: '#F28C38',
            dotIdle: '#8CCFF0',
            labelActive: '#FFFFFF',
            labelIdle: '#EAF6FC',
            pulseActive: '#F28C38',
            pulseIdle: '#8CCFF0',
            ringHalo: 'rgba(242, 140, 56, 0.32)',
            fontFamily: '"IBM Plex Mono", monospace'
          }
        })
      : null;

    if (chipsWrap && AF.Store) {
      chipsWrap.innerHTML = AF.Store.HUBS.map(
        (h, i) => `<button type="button" class="af-hub-chip ${i === 0 ? 'is-active' : ''}" data-hub="${h.code}">${h.code}</button>`
      ).join('');
      chipsWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-hub]');
        if (!btn) return;
        const hub = AF.Store.getHub(btn.dataset.hub);
        if (routeMap) routeMap.selectHub(hub.code);
        updateHubDetail(hub);
      });
      updateHubDetail(AF.Store.getHub('ANC'));
    }

    // 3. Cargo Services Discovery Interactive Tiers
    const tierInfo = {
      domestic: {
        caption: 'REGIONAL OVERNIGHT TRUNK · B737-800BCF FREIGHTER',
        summary: 'Same-night regional trunk departures with automated ramp priority and door-to-airport tracking.',
        href: './pages/booking.html?service=Standard%20Air'
      },
      intl: {
        caption: 'MAIN-DECK CAPACITY · UP TO 137.7 METRIC TONS',
        summary: 'High-volume nose-loading B747-8F & B777F corridors connecting Americas, Europe, Middle East and Asia-Pacific.',
        href: './pages/booking.html?service=Priority%20Air'
      },
      express: {
        caption: 'NEXT-FLIGHT-OUT SLA · 18-MINUTE RAMP CUTOFF',
        summary: 'AOG aerospace spares, urgent surgical hardware, and time-critical semiconductors dispatched on first lift.',
        href: './pages/booking.html?service=Express%20NFO'
      },
      special: {
        caption: 'IATA CEIV PHARMA & DGR · ±0.2°C THERMAL PRECISION',
        summary: 'Active Envirotainer thermal units, lithium compliance, and precision aerospace tooling cradles.',
        href: './pages/booking.html?service=Cold-Chain%20Pharma'
      }
    };

    document.querySelectorAll('#home-service-tiers .af-tier-row').forEach((row) => {
      const activate = () => {
        document.querySelectorAll('#home-service-tiers .af-tier-row').forEach((r) => r.classList.remove('is-active'));
        row.classList.add('is-active');
        const info = tierInfo[row.dataset.tier];
        if (info) {
          document.getElementById('home-tier-caption').textContent = info.caption;
          document.getElementById('home-tier-summary').textContent = info.summary;
          document.getElementById('home-tier-link').href = info.href;
        }
      };
      row.addEventListener('click', activate);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    // 4. Operations 3-Stage Stepper
    const opsCaptions = [
      ['STAGE 01 · TARMAC INTAKE & DUAL-BEAM X-RAY', '18 MIN CUTOFF'],
      ['STAGE 02 · NOSE-DOOR HIGH-LOADER & CG TRIM', 'MAX HEIGHT 300 CM'],
      ['STAGE 03 · ACARS CRUISE THERMAL & SHOCK LOGGING', '±0.2°C TELEMETRY']
    ];
    document.querySelectorAll('#home-ops-stepper .af-step-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#home-ops-stepper .af-step-card').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const idx = Number(btn.dataset.opsStep) || 0;
        const pair = opsCaptions[idx];
        const l = document.getElementById('home-ops-cap-left');
        const r = document.getElementById('home-ops-cap-right');
        if (pair && l && r) {
          l.textContent = pair[0];
          r.textContent = pair[1];
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHome);
  } else {
    initHome();
  }
})(window);
