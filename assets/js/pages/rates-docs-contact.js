/* ==========================================================================
   AeroFreight — Freight Rates, Documentation & Contact Controllers
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  /* ---- 1. FREIGHT RATES ---- */
  function initRates() {
    const calcForm = document.getElementById('rates-calc-form');
    if (!calcForm || !AF.Store) return;

    const rates = AF.Store.getRates();
    const domBody = document.getElementById('rates-domestic-body');
    const intlBody = document.getElementById('rates-intl-body');

    const pickLane = (r) => {
      document.getElementById('rc-origin').value = r.origin;
      document.getElementById('rc-dest').value = r.destination;
      document.getElementById('rc-service').value = r.service;
      updateCalc();
      document.getElementById('rates-calculator').scrollIntoView({ behavior: 'smooth' });
    };

    if (domBody) {
      domBody.innerHTML = rates
        .filter((r) => r.scope === 'Domestic')
        .map(
          (r) => `
          <tr>
            <td class="af-mono"><strong>${r.origin} → ${r.destination}</strong></td>
            <td><span class="af-badge af-badge--info">${AF.escapeHtml(r.service)}</span></td>
            <td>${AF.escapeHtml(r.transitHours)}</td>
            <td class="af-mono">$${r.minCharge}</td>
            <td class="af-mono">$${r.breaks.b45.toFixed(2)}</td>
            <td class="af-mono">$${r.breaks.b100.toFixed(2)}</td>
            <td class="af-mono">$${r.breaks.b300.toFixed(2)}</td>
            <td class="af-mono">$${r.breaks.b500.toFixed(2)}</td>
            <td class="af-mono text-orange"><strong>$${r.breaks.b1000.toFixed(2)}</strong></td>
            <td><button type="button" class="af-btn af-btn--glass af-btn--sm" data-quote-rate="${r.id}">Quote</button></td>
          </tr>`
        )
        .join('');
    }

    if (intlBody) {
      intlBody.innerHTML = rates
        .filter((r) => r.scope === 'International')
        .map(
          (r) => `
          <tr>
            <td class="af-mono"><strong>${r.origin} → ${r.destination}</strong></td>
            <td><span class="af-badge af-badge--orange">${AF.escapeHtml(r.service)}</span></td>
            <td>${AF.escapeHtml(r.transitHours)}</td>
            <td class="af-mono">$${r.minCharge}</td>
            <td class="af-mono">${r.fuelPct}%</td>
            <td class="af-mono">$${r.breaks.b45.toFixed(2)}</td>
            <td class="af-mono">$${r.breaks.b100.toFixed(2)}</td>
            <td class="af-mono">$${r.breaks.b300.toFixed(2)}</td>
            <td class="af-mono text-orange"><strong>$${r.breaks.b1000.toFixed(2)}</strong></td>
            <td><button type="button" class="af-btn af-btn--glass af-btn--sm" data-quote-rate="${r.id}">Quote</button></td>
          </tr>`
        )
        .join('');
    }

    document.querySelectorAll('[data-quote-rate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = rates.find((x) => x.id === btn.dataset.quoteRate);
        if (found) pickLane(found);
      });
    });

    // Volumetric Slider + 2D SVG Diagram
    const slider = document.getElementById('vol-demo-slider');
    const renderVolSvg = (heightVal) => {
      const h = Number(heightVal);
      const vol = ((120 * 100 * h) / 6000).toFixed(1);
      document.getElementById('vol-demo-readout').textContent = `120 × 100 × ${h} cm → ${vol} kg Vol`;
      document.getElementById('vol-demo-caption').textContent =
        Number(vol) > 140
          ? `With 140 kg actual dead weight inside a 120×100×${h} cm crate, volumetric mass (${vol} kg) governs chargeable weight.`
          : `With 140 kg actual dead weight inside a 120×100×${h} cm crate, actual mass (140 kg) exceeds volumetric mass (${vol} kg).`;

      const svg = document.getElementById('rates-vol-svg');
      if (svg) {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const isEditorial = document.body.classList.contains('af-editorial-page') && !isDark;
        const axisStroke = isEditorial ? 'rgba(16,44,70,0.24)' : 'rgba(140,207,240,0.34)';
        const actBar = isEditorial ? '#1769AA' : '#52BBE8';
        const actTxt = isEditorial ? '#102C46' : '#8DD5F6';
        const lblTxt = isEditorial ? '#202B35' : '#D5E4F2';
        const volBar = isEditorial ? '#F28C38' : '#F49D52';
        const volTxt = isEditorial ? '#A84F0B' : '#FFBE86';
        const barHActual = 115;
        const barHVol = Math.min(180, Math.round((Number(vol) / 280) * 180));
        svg.innerHTML = `
          <line x1="40" y1="215" x2="400" y2="215" stroke="${axisStroke}" stroke-width="1.5"/>
          <rect x="85" y="${215 - barHActual}" width="88" height="${barHActual}" rx="3" fill="${actBar}" fill-opacity="0.92"/>
          <text x="129" y="${205 - barHActual}" text-anchor="middle" fill="${actTxt}" font-family="IBM Plex Mono, JetBrains Mono, monospace" font-size="12" font-weight="700">140 kg</text>
          <text x="129" y="236" text-anchor="middle" fill="${lblTxt}" font-family="Manrope, Plus Jakarta Sans, sans-serif" font-size="11" font-weight="600">Actual Mass</text>

          <rect x="255" y="${215 - barHVol}" width="88" height="${barHVol}" rx="3" fill="${volBar}" fill-opacity="0.94"/>
          <text x="299" y="${205 - barHVol}" text-anchor="middle" fill="${volTxt}" font-family="IBM Plex Mono, JetBrains Mono, monospace" font-size="12" font-weight="700">${vol} kg</text>
          <text x="299" y="236" text-anchor="middle" fill="${lblTxt}" font-family="Manrope, Plus Jakarta Sans, sans-serif" font-size="11" font-weight="600">Volumetric (1:6000)</text>
        `;
      }
    };
    if (slider) {
      slider.addEventListener('input', () => renderVolSvg(slider.value));
      global.addEventListener('af-theme-change', () => renderVolSvg(slider.value));
      new MutationObserver(() => renderVolSvg(slider.value)).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme']
      });
      renderVolSvg(slider.value);
    }

    // Calculator Inputs
    const originSel = document.getElementById('rc-origin');
    const destSel = document.getElementById('rc-dest');
    const opts = AF.Store.HUBS.map((h) => `<option value="${h.code}">${h.code} — ${h.city}</option>`).join('');
    originSel.innerHTML = opts;
    destSel.innerHTML = opts;
    originSel.value = 'ANC';
    destSel.value = 'FRA';

    function updateCalc() {
      const orig = originSel.value;
      const dest = destSel.value;
      const svc = document.getElementById('rc-service').value;
      const w = document.getElementById('rc-weight').value;

      const est = AF.Store.computeEstimate({
        origin: orig,
        destination: dest,
        actualWeightKg: w,
        lengthCm: document.getElementById('rc-len').value,
        widthCm: document.getElementById('rc-wid').value,
        heightCm: document.getElementById('rc-hei').value,
        pieces: document.getElementById('rc-pieces').value,
        serviceType: svc,
        includeInsurance: document.getElementById('rc-ins').checked,
        includeCustoms: document.getElementById('rc-cust').checked
      });

      document.getElementById('rc-scope').textContent = est.isDomestic ? 'DOMESTIC' : 'INTERNATIONAL';
      document.getElementById('rc-out-vol').textContent = `${est.volumetricWeight} kg`;
      document.getElementById('rc-out-charge').textContent = `${est.chargeableWeight} kg`;
      document.getElementById('rc-out-dist').textContent = `${est.distanceKm.toLocaleString()} km`;
      document.getElementById('rc-out-rate').textContent = `$${est.ratePerKg.toFixed(2)} / kg`;
      document.getElementById('rc-out-base').textContent = `$${est.baseFreight.toLocaleString()}`;
      document.getElementById('rc-out-fpct').textContent = est.fuelPct;
      document.getElementById('rc-out-fuel').textContent = `$${est.fuelSurcharge.toLocaleString()}`;
      document.getElementById('rc-out-fees').textContent = `$${(est.securityScreening + est.insuranceFee + est.customsFee).toLocaleString()}`;
      document.getElementById('rc-out-total').textContent = `$${est.total.toLocaleString()} USD`;
      document.getElementById('rc-book-cta').href = `./booking.html?origin=${encodeURIComponent(orig)}&dest=${encodeURIComponent(dest)}&service=${encodeURIComponent(svc)}&weight=${encodeURIComponent(w)}`;
    }

    ['input', 'change'].forEach((ev) => calcForm.addEventListener(ev, updateCalc));
    updateCalc();
  }

  /* ---- 2. DOCUMENTATION ---- */
  function initDocs() {
    const checks = document.querySelectorAll('.doc-dom-chk');
    if (checks.length) {
      const updateBadge = () => {
        const count = Array.from(checks).filter((c) => c.checked).length;
        document.getElementById('doc-dom-progress').textContent = `${count} / ${checks.length} CHECKED`;
      };
      checks.forEach((c) => c.addEventListener('change', updateBadge));
    }

    const commData = {
      electronics: {
        title: 'Precision Electronics & Cleanroom Hardware',
        body: 'Typically requires exact HS subheadings, serial number schedules on the Commercial Invoice, anti-static ESD packaging verification, and confirmation of whether integrated backup cells fall under UN3481 Section II limits.'
      },
      pharma: {
        title: 'Pharmaceuticals, Vaccines & Clinical Biologics',
        body: 'Typically requires validated temperature corridor specification (+2°C to +8°C or −20°C), import health ministry permits where applicable, GDP chain-of-custody sheets, and dry-ice UN1845 mass declaration if passive cooling is used.'
      },
      batteries: {
        title: 'Lithium Ion / Metal Batteries (IATA DGR)',
        body: 'Subject to strict IATA Dangerous Goods Regulations (UN3480/UN3481/UN3090). Typically requires UN38.3 test summary confirmation, state-of-charge <= 30% for loose cells, and Cargo Aircraft Only (CAO) orange labeling where required.'
      },
      machinery: {
        title: 'Heavy Aerospace & Industrial Tooling',
        body: 'Requires gross/net weight breakdown, center-of-gravity marking on crates exceeding 1,000 kg, oil/fuel purge certificates for used combustion assemblies, and ISPM-15 treated wooden base skids.'
      }
    };

    document.querySelectorAll('#doc-commodity-tabs [data-comm]').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#doc-commodity-tabs [data-comm]').forEach((t) => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        const info = commData[tab.dataset.comm];
        if (info) {
          document.getElementById('comm-title').textContent = info.title;
          document.getElementById('comm-body').textContent = info.body;
        }
      });
    });

    const dlBtn = document.getElementById('doc-download-checklist');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const text = [
          'AEROFREIGHT — INTERNATIONAL AIR CARGO DOCUMENTATION CHECKLIST (GUIDANCE)',
          '=========================================================================',
          '1. Master / House Air Waybill (e-AWB)',
          '2. Commercial Invoice (with HS Codes & Incoterms)',
          '3. Itemized Packing & Weight List',
          '4. Certificate of Origin (where treaty preference applies)',
          '5. Export Customs Declaration Reference',
          '6. Special Commodity Permits / IATA DGR Shipper Declaration (if applicable)',
          '',
          'NOTE: Requirements vary by jurisdiction. Always verify destination-specific rules with a licensed customs broker.'
        ].join('\n');
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'AeroFreight-Air-Cargo-Checklist.txt';
        a.click();
        URL.revokeObjectURL(url);
        AF.toast('Downloaded AeroFreight Documentation Checklist.', 'success');
      });
    }
  }

  /* ---- 3. CONTACT ---- */
  function initContact() {
    const form = document.getElementById('contact-enquiry-form');
    if (!form) return;

    const params = new URLSearchParams(global.location.search);
    if (params.get('topic')) {
      const sel = document.getElementById('cnt-topic');
      if (Array.from(sel.options).some((o) => o.value === params.get('topic'))) {
        sel.value = params.get('topic');
      }
    }
    if (params.get('awb')) document.getElementById('cnt-awb').value = params.get('awb');

    // Live Regional Hub Clocks
    const clocksBox = document.getElementById('cnt-live-clocks');
    const renderClocks = () => {
      if (!clocksBox) return;
      const zones = [
        { hub: 'MEM · Memphis', tz: 'America/Chicago' },
        { hub: 'FRA · Frankfurt', tz: 'Europe/Berlin' },
        { hub: 'DXB · Dubai', tz: 'Asia/Dubai' },
        { hub: 'MAA · Chennai', tz: 'Asia/Kolkata' }
      ];
      clocksBox.innerHTML = zones
        .map((z) => {
          const time = new Intl.DateTimeFormat('en-GB', { timeZone: z.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());
          return `<div class="af-telemetry-stat"><small>${z.hub}</small><strong>${time}</strong></div>`;
        })
        .join('');
    };
    renderClocks();
    setInterval(renderClocks, 1000);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cnt-name').value.trim();
      const email = document.getElementById('cnt-email').value.trim();
      const msg = document.getElementById('cnt-msg').value.trim();

      let ok = true;
      document.getElementById('err-cnt-name').textContent = name.length >= 2 ? '' : ((ok = false), 'Name is required.');
      document.getElementById('err-cnt-email').textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : ((ok = false), 'Valid work email required.');
      document.getElementById('err-cnt-msg').textContent = msg.length >= 10 ? '' : ((ok = false), 'Please describe your cargo or inquiry (min 10 chars).');
      if (!ok) return AF.toast('Please complete required inquiry fields.', 'danger');

      const saved = AF.Store.addInquiry({
        name,
        email,
        topic: document.getElementById('cnt-topic').value,
        awb: document.getElementById('cnt-awb').value.trim(),
        message: msg
      });

      document.getElementById('cnt-confirm-panel').innerHTML = `
        <span class="af-badge af-badge--success" style="width:fit-content;">TICKET LOGGED · ${AF.escapeHtml(saved.id)}</span>
        <h3 class="af-h3">Operations Desk Notified</h3>
        <p class="text-muted">Thank you, <strong>${AF.escapeHtml(saved.name)}</strong>. Your <strong>${AF.escapeHtml(saved.topic)}</strong> inquiry has been logged locally under reference <strong>${AF.escapeHtml(saved.id)}</strong>.</p>
        <a class="af-btn af-btn--primary af-btn--sm" style="width:fit-content;" href="./booking.html">Start Shipment Booking</a>
      `;
      form.reset();
      AF.toast(`Inquiry ticket ${saved.id} submitted!`, 'success');
    });
  }

  function boot() {
    initRates();
    initDocs();
    initContact();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
