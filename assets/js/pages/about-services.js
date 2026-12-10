/* ==========================================================================
   AeroFreight — About & Cargo Services Page Controllers
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function initAboutPage() {
    const fleetCanvas = document.getElementById('about-fleet-webgl');
    if (!fleetCanvas) return;

    const fleet3d = AF.WebGLAircraftHero ? AF.WebGLAircraftHero(fleetCanvas, { initialMode: 'cutaway', initialYaw: -1.05 }) : null;
    document.querySelectorAll('[data-about-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-about-mode]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (fleet3d) fleet3d.setMode(btn.dataset.aboutMode);
      });
    });

    const fleetLabels = {
      b747: 'B747-8F NOSE-LOADER · 137.7T MAX PAYLOAD',
      b777: 'B777-200F TWIN WIDEBODY · 102.0T MAX PAYLOAD',
      a330: 'A330-200F REGIONAL WIDEBODY · 70.0T MAX PAYLOAD',
      b737: 'B737-800BCF FEEDER · 23.9T MAX PAYLOAD'
    };

    document.querySelectorAll('#about-fleet-selector [data-fleet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#about-fleet-selector [data-fleet]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const cap = document.getElementById('about-fleet-caption');
        if (cap) cap.textContent = fleetLabels[btn.dataset.fleet] || fleetLabels.b747;
      });
    });
  }

  function initServicesPage() {
    const uldCanvas = document.getElementById('services-uld-webgl');
    if (!uldCanvas) return;

    const uld3d = AF.WebGLCargoULD ? AF.WebGLCargoULD(uldCanvas) : null;
    const uldLabels = {
      ld3: 'LD3 CONTOURED ULD · 1,588 KG MAX',
      pmc: 'PMC MAIN-DECK PALLET · 6,800 KG MAX',
      pharma: 'ACTIVE ENVIROTAINER · ±0.2°C THERMAL'
    };

    document.querySelectorAll('[data-uld-var]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-uld-var]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const v = btn.dataset.uldVar;
        if (uld3d) uld3d.setVariant(v);
        const lbl = document.getElementById('uld-variant-label');
        if (lbl) lbl.textContent = uldLabels[v] || uldLabels.ld3;
      });
    });

    const specData = {
      pharma: {
        badge: 'IATA CEIV PHARMA CERTIFIED',
        heading: 'Biologics, Vaccines & Active Thermal Containers',
        desc: 'Active compressor-regulated containers maintain ±0.2°C tolerance across multi-leg intercontinental flights, backed by apron power carts and zero tarmac exposure.',
        items: [
          '✓ Required: Temperature band profile (+2°C to +8°C / −20°C / +15°C to +25°C)',
          '✓ Required: Active ULD battery charge clearance & dry-ice venting calculation',
          '✓ Included: Real-time satellite ACARS thermal alerts on Tracking Portal'
        ]
      },
      dgr: {
        badge: 'IATA DGR LICENSED LIFT',
        heading: 'Lithium Batteries, Chemicals & Regulated Aviation Freight',
        desc: 'Certified Dangerous Goods acceptance inspectors validate UN packaging groups, Shipper Declarations, and Cargo Aircraft Only (CAO) hold separation.',
        items: [
          '✓ Required: Signed IATA Shipper’s Declaration for Dangerous Goods (DGD)',
          '✓ Required: UN-certified fiberboard/steel inner & outer containment',
          '✓ Included: Main-deck CAO loading compliant with emergency response guides'
        ]
      },
      oversized: {
        badge: 'NOSE-DOOR HEAVY LIFT',
        heading: 'Jet Turbines, Lithography Steppers & Energy Modules',
        desc: 'B747-8F hinged nose loading accommodates extra-long industrial assemblies up to 300 cm high with multi-pallet load spreaders and air-ride cradle lashing.',
        items: [
          '✓ Required: Center-of-gravity & floor-bearing PSI engineering sheet',
          '✓ Required: Shock/tilt indicators mounted on external crating',
          '✓ Included: Dedicated crane/high-loader ramp choreography'
        ]
      },
      vault: {
        badge: 'TAPA FSR LEVEL A CUSTODY',
        heading: 'High-Value Electronics, Bullion & Diplomatic Consignments',
        desc: 'Serialized security seals, biometric airside vault dwell, and continuous visual escort from shipper seal to consignee gate release.',
        items: [
          '✓ Required: Pre-registered authorized pickup & consignee IDs',
          '✓ Required: Tamper-evident tamper-band pallet wrapping',
          '✓ Included: Escorted apron transport & priority vault clearance'
        ]
      }
    };

    document.querySelectorAll('#special-cargo-tabs [data-spec]').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#special-cargo-tabs [data-spec]').forEach((t) => {
          t.classList.remove('is-active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('is-active');
        tab.setAttribute('aria-selected', 'true');
        const d = specData[tab.dataset.spec];
        if (d) {
          document.getElementById('spec-badge').textContent = d.badge;
          document.getElementById('spec-heading').textContent = d.heading;
          document.getElementById('spec-desc').textContent = d.desc;
          document.getElementById('spec-checklist').innerHTML = d.items.map((i) => `<li>${i}</li>`).join('');
        }
      });
    });

    const originSelect = document.getElementById('svc-launch-origin');
    if (originSelect && AF.Store) {
      originSelect.innerHTML = AF.Store.HUBS.map((h) => `<option value="${h.code}">${h.code} — ${h.city}</option>`).join('');
    }
    const quickLaunch = document.getElementById('services-quick-launch');
    if (quickLaunch) {
      quickLaunch.addEventListener('submit', (e) => {
        e.preventDefault();
        const svc = document.getElementById('svc-launch-service').value;
        const orig = document.getElementById('svc-launch-origin').value;
        global.location.href = `./booking.html?service=${encodeURIComponent(svc)}&origin=${encodeURIComponent(orig)}`;
      });
    }
  }

  function boot() {
    initAboutPage();
    initServicesPage();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
