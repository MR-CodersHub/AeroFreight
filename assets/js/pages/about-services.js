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

  function renderUldVector(svgEl, variant) {
    if (!svgEl) return;

    const commonDefs = `
      <defs>
        <linearGradient id="uldShell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#E6F1FA"/>
          <stop offset="55%" stop-color="#BFD5EA"/>
          <stop offset="100%" stop-color="#8FAFD1"/>
        </linearGradient>
        <linearGradient id="uldSide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#9EBFD9"/>
          <stop offset="100%" stop-color="#587FA6"/>
        </linearGradient>
        <linearGradient id="uldTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#F7FBFF"/>
          <stop offset="100%" stop-color="#CFE2F2"/>
        </linearGradient>
        <linearGradient id="pharmaBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="65%" stop-color="#E6F2FC"/>
          <stop offset="100%" stop-color="#C2DCF2"/>
        </linearGradient>
      </defs>
    `;

    const vectors = {
      ld3: `
        ${commonDefs}
        <!-- Base floor datum & roller deck guide -->
        <line x1="44" y1="248" x2="596" y2="248" stroke="rgba(140,207,240,0.28)" stroke-width="1.5"/>
        <ellipse cx="275" cy="248" rx="158" ry="12" fill="rgba(4,12,24,0.55)"/>

        <!-- Isometric LD3 Contoured Fuselage Profile -->
        <!-- Top Lid -->
        <polygon points="150,74 328,50 402,80 226,104" fill="url(#uldTop)" stroke="#102C46" stroke-width="1.6"/>
        <!-- Front Face with Lower Right Fuselage Contour -->
        <polygon points="150,74 226,104 226,236 168,236 150,182" fill="url(#uldShell)" stroke="#102C46" stroke-width="1.6"/>
        <!-- Main Contoured Right Side Panel -->
        <polygon points="226,104 402,80 402,162 346,222 226,236" fill="url(#uldSide)" stroke="#102C46" stroke-width="1.6"/>
        <!-- Contour Skirt Bevel -->
        <polygon points="226,236 346,222 402,162 338,168" fill="#466D94" opacity="0.45"/>

        <!-- Vertical Structural Ribs & Curtain Opening -->
        <rect x="242" y="108" width="88" height="108" rx="2" fill="rgba(16,44,70,0.16)" stroke="#102C46" stroke-width="1.2"/>
        <line x1="270" y1="108" x2="270" y2="216" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" stroke-dasharray="4 3"/>
        <line x1="302" y1="108" x2="302" y2="216" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" stroke-dasharray="4 3"/>
        <!-- AeroFreight Signal Stripe & Door Bar -->
        <polygon points="226,138 402,115 402,127 226,150" fill="#F28C38"/>
        <rect x="168" y="128" width="42" height="14" rx="2" fill="#1769AA"/>
        <rect x="168" y="148" width="42" height="8" rx="1" fill="#F28C38"/>

        <!-- Base Pallet Flange & Fork Pockets -->
        <polygon points="164,236 348,218 352,226 168,244" fill="#102C46" stroke="#8CCFF0" stroke-width="1"/>
        <rect x="178" y="237" width="16" height="5" fill="#8CCFF0" opacity="0.7"/>
        <rect x="204" y="235" width="16" height="5" fill="#8CCFF0" opacity="0.7"/>

        <!-- Technical Callouts & Dimension Guides -->
        <line x1="128" y1="74" x2="128" y2="236" stroke="#8CCFF0" stroke-width="1.2"/>
        <line x1="122" y1="74" x2="134" y2="74" stroke="#8CCFF0" stroke-width="1.2"/>
        <line x1="122" y1="236" x2="134" y2="236" stroke="#8CCFF0" stroke-width="1.2"/>
        <text x="116" y="160" text-anchor="end" fill="#8CCFF0" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600">162 CM</text>

        <line x1="354" y1="234" x2="404" y2="180" stroke="#F28C38" stroke-width="1.4" stroke-dasharray="4 3"/>
        <circle cx="378" cy="208" r="3.5" fill="#F28C38"/>
        <text x="412" y="198" fill="#F28C38" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700">45° FUSELAGE CONTOUR</text>
        <text x="412" y="214" fill="#D2E1EE" font-family="Manrope, sans-serif" font-size="10.5">Matches lower-hold hull arc</text>

        <!-- Right Spec Folio -->
        <text x="424" y="88" fill="#8CCFF0" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600">SPECIFICATION // AKE</text>
        <text x="424" y="110" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="20" font-weight="700">LOWER DECK CONTOURED</text>
        <line x1="424" y1="120" x2="628" y2="120" stroke="rgba(140,207,240,0.28)" stroke-width="1"/>
        <text x="424" y="140" fill="#D2E1EE" font-family="IBM Plex Mono, monospace" font-size="11">BASE: 156 × 153 CM</text>
        <text x="424" y="158" fill="#D2E1EE" font-family="IBM Plex Mono, monospace" font-size="11">VOLUME: 4.5 M³ · TARE 82 KG</text>
      `,
      pmc: `
        ${commonDefs}
        <!-- Base roller deck rail & shadow -->
        <line x1="44" y1="248" x2="596" y2="248" stroke="rgba(140,207,240,0.28)" stroke-width="1.5"/>
        <ellipse cx="268" cy="248" rx="176" ry="12" fill="rgba(4,12,24,0.55)"/>

        <!-- Heavy Aluminum PMC Base Sheet -->
        <polygon points="104,224 274,196 420,218 250,248" fill="#D8E5F2" stroke="#102C46" stroke-width="1.8"/>
        <polygon points="104,224 250,248 250,256 104,232" fill="#6B8BAE" stroke="#102C46" stroke-width="1.2"/>
        <polygon points="250,248 420,218 420,226 250,256" fill="#46688C" stroke="#102C46" stroke-width="1.2"/>

        <!-- Seat-track perimeter lock studs -->
        <circle cx="136" cy="233" r="3" fill="#F28C38"/>
        <circle cx="182" cy="241" r="3" fill="#F28C38"/>
        <circle cx="228" cy="248" r="3" fill="#F28C38"/>
        <circle cx="305" cy="242" r="3" fill="#F28C38"/>
        <circle cx="362" cy="232" r="3" fill="#F28C38"/>

        <!-- Contoured Main-Deck Cargo Stack inside Restraint Net -->
        <polygon points="122,126 268,98 394,116 394,210 250,236 122,216" fill="url(#uldShell)" stroke="#1769AA" stroke-width="1.6"/>
        <polygon points="122,126 250,148 250,236 122,216" fill="url(#uldTop)" stroke="#1769AA" stroke-width="1.5"/>
        <polygon points="250,148 394,116 394,210 250,236" fill="url(#uldSide)" stroke="#102C46" stroke-width="1.6"/>
        <!-- Upper Main-Deck Contour Chamfer -->
        <polygon points="122,126 160,78 272,62 362,82 394,116 250,148" fill="#EAF6FC" stroke="#1769AA" stroke-width="1.5"/>

        <!-- Restraint Netting & Tension Straps -->
        <line x1="122" y1="156" x2="250" y2="178" stroke="#F28C38" stroke-width="2.4"/>
        <line x1="250" y1="178" x2="394" y2="146" stroke="#F28C38" stroke-width="2.4"/>
        <line x1="164" y1="134" x2="164" y2="223" stroke="#1769AA" stroke-width="1.4" stroke-dasharray="5 4"/>
        <line x1="208" y1="141" x2="208" y2="230" stroke="#1769AA" stroke-width="1.4" stroke-dasharray="5 4"/>
        <line x1="302" y1="137" x2="302" y2="227" stroke="#102C46" stroke-width="1.3" stroke-dasharray="5 4"/>
        <line x1="348" y1="127" x2="348" y2="218" stroke="#102C46" stroke-width="1.3" stroke-dasharray="5 4"/>
        <rect x="268" y="156" width="54" height="22" rx="2" fill="#102C46"/>
        <text x="295" y="171" text-anchor="middle" fill="#FFFFFF" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="700">PMC · P6P</text>

        <!-- Dimension Callout -->
        <line x1="94" y1="62" x2="94" y2="232" stroke="#8CCFF0" stroke-width="1.2"/>
        <line x1="88" y1="62" x2="100" y2="62" stroke="#8CCFF0" stroke-width="1.2"/>
        <line x1="88" y1="232" x2="100" y2="232" stroke="#8CCFF0" stroke-width="1.2"/>
        <text x="84" y="152" text-anchor="end" fill="#8CCFF0" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600">299 CM</text>

        <!-- Right Spec Folio -->
        <text x="424" y="88" fill="#F28C38" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600">SPECIFICATION // PMC</text>
        <text x="424" y="110" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="20" font-weight="700">MAIN-DECK HEAVY PALLET</text>
        <line x1="424" y1="120" x2="628" y2="120" stroke="rgba(140,207,240,0.28)" stroke-width="1"/>
        <text x="424" y="140" fill="#D2E1EE" font-family="IBM Plex Mono, monospace" font-size="11">FOOTPRINT: 318 × 244 CM</text>
        <text x="424" y="158" fill="#D2E1EE" font-family="IBM Plex Mono, monospace" font-size="11">VOLUME: 21.2 M³ · TARE 120 KG</text>
        <text x="424" y="182" fill="#8CCFF0" font-family="Manrope, sans-serif" font-size="11" font-weight="600">B747-8F &amp; B777F roller locked</text>
      `,
      pharma: `
        ${commonDefs}
        <!-- Base floor & thermal reflection glow -->
        <line x1="44" y1="248" x2="596" y2="248" stroke="rgba(140,207,240,0.28)" stroke-width="1.5"/>
        <ellipse cx="268" cy="248" rx="164" ry="12" fill="rgba(4,12,24,0.55)"/>

        <!-- Insulated Composite Envirotainer Housing -->
        <polygon points="120,86 286,58 398,84 234,112" fill="#FFFFFF" stroke="#1769AA" stroke-width="1.8"/>
        <polygon points="120,86 234,112 234,238 120,210" fill="url(#pharmaBody)" stroke="#1769AA" stroke-width="1.8"/>
        <polygon points="234,112 398,84 398,208 234,238" fill="#D6E8F7" stroke="#102C46" stroke-width="1.8"/>

        <!-- Thermal Compressor Unit & Air Intake Louvers (Front/Left Housing) -->
        <rect x="136" y="114" width="76" height="84" rx="3" fill="#0B2034" stroke="#8CCFF0" stroke-width="1.4"/>
        <!-- Fan Louvers -->
        <circle cx="174" cy="144" r="20" fill="#133960" stroke="#8CCFF0" stroke-width="1.5"/>
        <circle cx="174" cy="144" r="10" fill="#08192B" stroke="#F28C38" stroke-width="1.4"/>
        <!-- Digital Telemetry LCD -->
        <rect x="144" y="172" width="60" height="20" rx="2" fill="#0F2D1F" stroke="#4ADE80" stroke-width="1.2"/>
        <text x="174" y="185" text-anchor="middle" fill="#6EE7B7" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="700">+4.1°C OK</text>

        <!-- Dual Insulated Sealing Doors on Right Face -->
        <polygon points="250,120 384,96 384,196 250,222" fill="#F3F8FC" stroke="#1769AA" stroke-width="1.4"/>
        <line x1="317" y1="108" x2="317" y2="209" stroke="#102C46" stroke-width="1.6"/>
        <!-- AeroFreight Pharma Stripe & Security Seal -->
        <polygon points="234,198 398,168 398,179 234,209" fill="#156150"/>
        <polygon points="234,187 398,157 398,164 234,194" fill="#F28C38"/>
        <rect x="266" y="132" width="38" height="20" rx="2" fill="#102C46"/>
        <text x="285" y="145" text-anchor="middle" fill="#FFFFFF" font-family="IBM Plex Mono, monospace" font-size="9" font-weight="700">CEIV</text>

        <!-- ACARS Satellite Pulse Arc -->
        <path d="M294 52 Q314 34 334 52" fill="none" stroke="#4ADE80" stroke-width="2" stroke-linecap="round"/>
        <path d="M302 58 Q314 46 326 58" fill="none" stroke="#8CCFF0" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="314" cy="64" r="3" fill="#F28C38"/>

        <!-- Right Spec Folio -->
        <text x="424" y="88" fill="#6EE7B7" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600">SPECIFICATION // RAP-E2</text>
        <text x="424" y="110" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="20" font-weight="700">ACTIVE THERMAL ULD</text>
        <line x1="424" y1="120" x2="628" y2="120" stroke="rgba(140,207,240,0.28)" stroke-width="1"/>
        <text x="424" y="140" fill="#D2E1EE" font-family="IBM Plex Mono, monospace" font-size="11">CONTROL: −20°C TO +25°C</text>
        <text x="424" y="158" fill="#D2E1EE" font-family="IBM Plex Mono, monospace" font-size="11">AUTONOMY: 72H BATTERY</text>
        <text x="424" y="182" fill="#8CCFF0" font-family="Manrope, sans-serif" font-size="11" font-weight="600">Continuous ACARS probe sync</text>
      `
    };

    svgEl.innerHTML = vectors[variant] || vectors.ld3;
  }

  function initServicesPage() {
    const uldSvg = document.getElementById('services-uld-vector');
    if (uldSvg) {
      renderUldVector(uldSvg, 'ld3');
    }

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
        if (uldSvg) renderUldVector(uldSvg, v);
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
        const target = `./booking.html?service=${encodeURIComponent(svc)}&origin=${encodeURIComponent(orig)}`;
        if (AF.navigateWithLoader) AF.navigateWithLoader(target, 'PREPARING FLIGHT BOOKING MANIFEST...', 260);
        else global.location.href = target;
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
