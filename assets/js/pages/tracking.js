/* ==========================================================================
   AeroFreight — Shipment Tracking Controller (pages/tracking.html)
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function renderSvgArc(origin, destination, milestoneIdx) {
    const svg = document.getElementById('trk-flight-arc-svg');
    if (!svg) return;
    svg.dataset.origin = origin;
    svg.dataset.destination = destination;
    svg.dataset.milestoneIdx = String(milestoneIdx);
    const progress = Math.max(0.04, Math.min(0.98, milestoneIdx / 8));
    // Quadratic bezier P0=(70,115), P1=(410,10), P2=(750,115)
    const t = progress;
    const inv = 1 - t;
    const px = inv * inv * 70 + 2 * inv * t * 410 + t * t * 750;
    const py = inv * inv * 115 + 2 * inv * t * 10 + t * t * 115;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const isEditorial = document.body.classList.contains('af-editorial-page') && !isDark;
    const railBase = isEditorial ? 'rgba(16,44,70,0.16)' : 'rgba(140,207,240,0.22)';
    const railRest = isEditorial ? 'rgba(23,105,170,0.22)' : 'rgba(140,207,240,0.34)';
    const labelColor = isEditorial ? '#102C46' : '#F0F6FC';
    const destFill = milestoneIdx >= 5 ? (isEditorial ? '#156150' : '#5ED3A8') : (isEditorial ? '#1769AA' : '#78CDF4');
    const origFill = isEditorial ? '#156150' : '#5ED3A8';
    const dotFill = isEditorial ? '#F28C38' : '#FFA85E';
    const glowFill = isEditorial ? 'rgba(242,140,56,0.28)' : 'rgba(255,168,94,0.28)';

    svg.innerHTML = `
      <defs>
        <linearGradient id="trkArcGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${origFill}" />
          <stop offset="${Math.round(progress * 100)}%" stop-color="${dotFill}" />
          <stop offset="100%" stop-color="${railRest}" />
        </linearGradient>
      </defs>
      <path d="M70 115 Q410 10 750 115" fill="none" stroke="${railBase}" stroke-width="3" stroke-dasharray="6 6"/>
      <path d="M70 115 Q410 10 750 115" fill="none" stroke="url(#trkArcGrad)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="70" cy="115" r="8" fill="${origFill}"/>
      <circle cx="750" cy="115" r="8" fill="${destFill}"/>
      <text x="70" y="138" text-anchor="middle" fill="${labelColor}" font-family="IBM Plex Mono, JetBrains Mono, monospace" font-size="13" font-weight="700">${origin}</text>
      <text x="750" y="138" text-anchor="middle" fill="${labelColor}" font-family="IBM Plex Mono, JetBrains Mono, monospace" font-size="13" font-weight="700">${destination}</text>
      <g transform="translate(${px.toFixed(1)}, ${py.toFixed(1)})">
        <circle r="13" fill="${glowFill}"/>
        <circle r="6" fill="${dotFill}"/>
      </g>
    `;
  }

  function renderShipment(rec) {
    const oHub = AF.Store.getHub(rec.origin);
    const dHub = AF.Store.getHub(rec.destination);

    document.getElementById('trk-awb-heading').textContent = rec.awb;
    document.getElementById('trk-ov-route').textContent = `${rec.origin} → ${rec.destination}`;
    document.getElementById('trk-ov-cities').textContent = `${oHub.city} to ${dHub.city}`;
    document.getElementById('trk-ov-cargo').textContent = rec.cargoType;
    document.getElementById('trk-ov-pieces').textContent = `${rec.pieces} Units · ${rec.dimensions}`;
    document.getElementById('trk-ov-weight').textContent = `${rec.chargeableWeight} kg`;
    document.getElementById('trk-ov-actual').textContent = `Actual: ${rec.actualWeight} kg · Vol: ${rec.volumetricWeight} kg`;
    document.getElementById('trk-ov-service').textContent = rec.serviceType;
    document.getElementById('trk-ov-company').textContent = rec.company;

    const mIdx = Math.max(0, AF.Store.MILESTONES.indexOf(rec.status));
    document.getElementById('trk-progress-pct').textContent = `MILESTONE ${mIdx + 1} / ${AF.Store.MILESTONES.length}`;

    renderSvgArc(rec.origin, rec.destination, mIdx);
    if (!global.__afTrkThemeHooked) {
      global.__afTrkThemeHooked = true;
      const redrawArc = () => {
        const s = document.getElementById('trk-flight-arc-svg');
        if (s?.dataset.origin) {
          renderSvgArc(s.dataset.origin, s.dataset.destination, Number(s.dataset.milestoneIdx || 0));
        }
      };
      global.addEventListener('af-theme-change', redrawArc);
      new MutationObserver(redrawArc).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    // 9-Milestone Rail
    const rail = document.getElementById('trk-milestone-rail');
    rail.innerHTML = AF.Store.MILESTONES.map((step, idx) => {
      const cls = idx < mIdx ? 'is-reached' : idx === mIdx ? 'is-current' : '';
      return `
        <div class="af-milestone-step ${cls}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="af-milestone-dot"></span>
            <span class="af-mono text-muted" style="font-size:0.68rem;">0${idx + 1}</span>
          </div>
          <strong style="font-size:0.82rem;line-height:1.25;">${step}</strong>
        </div>
      `;
    }).join('');

    // Latest Event & Telemetry
    const events = rec.events || [];
    const latest = events[events.length - 1] || { status: rec.status, location: `${rec.origin} Terminal`, time: rec.createdAt, note: 'Manifest active.' };
    document.getElementById('trk-status-title').textContent = rec.status;
    document.getElementById('trk-status-badge').textContent = rec.status === 'Delivered' ? 'POD COMPLETE' : 'ACTIVE TELEMETRY';
    document.getElementById('trk-latest-note').textContent = latest.note;
    document.getElementById('trk-latest-loc').textContent = latest.location;
    document.getElementById('trk-latest-time').textContent = latest.time;
    document.getElementById('trk-sensor-temp').textContent = rec.sensor?.tempC || '+18.0°C';
    document.getElementById('trk-sensor-shock').textContent = rec.sensor?.shockG || '0.05 G';

    const logEl = document.getElementById('trk-events-log');
    logEl.innerHTML = [...events]
      .reverse()
      .map(
        (ev) => `
        <div class="af-panel af-trk-event-row" style="padding:0.95rem 1.05rem;">
          <div style="display:flex;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
            <strong class="text-orange" style="font-size:0.88rem;">${AF.escapeHtml(ev.status)}</strong>
            <span class="af-mono text-muted" style="font-size:0.74rem;">${AF.escapeHtml(ev.time)}</span>
          </div>
          <div class="af-mono" style="font-size:0.78rem;margin-top:0.2rem;">${AF.escapeHtml(ev.location)}</div>
          <p class="text-muted" style="font-size:0.86rem;margin-top:0.25rem;">${AF.escapeHtml(ev.note)}</p>
        </div>
      `
      )
      .join('');

    // Flight & Terminal Info
    document.getElementById('trk-flt-num').textContent = rec.flightNumber;
    document.getElementById('trk-flt-ac').textContent = rec.aircraft;
    document.getElementById('trk-flt-handling').textContent = (rec.handling && rec.handling.length ? rec.handling.join(' · ') : 'Standard Airside');
    document.getElementById('trk-flt-gates').textContent = `${oHub.terminal} → ${dHub.terminal}`;
    document.getElementById('trk-flt-eta').textContent = `Schedule / ETA: ${rec.eta}`;
    document.getElementById('trk-support-link').href = `./contact.html?topic=Tracking%20Escalation&awb=${encodeURIComponent(rec.awb)}`;
  }

  function initTracking() {
    if (!AF.Store) return;
    const form = document.getElementById('trk-search-form');
    const input = document.getElementById('trk-awb-input');
    const notFound = document.getElementById('trk-not-found');
    const chipsBox = document.getElementById('trk-sample-chips');

    const bookings = AF.Store.getBookings();
    const coreSamples = ['AF-774-902184', 'AF-512-338910', 'AF-908-661204', 'AF-319-104552'];
    const sampleSet = [];
    if (bookings[0] && !coreSamples.includes(bookings[0].awb)) sampleSet.push(bookings[0]);
    coreSamples.forEach((id) => {
      const found = bookings.find((b) => b.awb === id);
      if (found) sampleSet.push(found);
    });
    const finalChips = sampleSet.length ? sampleSet : bookings.slice(0, 5);
    chipsBox.innerHTML = finalChips
      .map((b) => `<button type="button" class="af-mode-pill" data-sample-awb="${b.awb}">${b.awb} (${b.status})</button>`)
      .join('');

    const overviewSec = document.getElementById('trk-overview-section');
    const overviewBody = document.getElementById('trk-overview-body');
    const heroFeedback = document.getElementById('trk-hero-feedback');
    const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lookup = (awbStr, { interactive = false, scrollToResult = false } = {}) => {
      const rawQuery = String(awbStr || '').trim().toUpperCase();
      if (!rawQuery) {
        if (heroFeedback) {
          heroFeedback.style.color = '#FF8C61';
          heroFeedback.textContent = 'Enter an Air Waybill number (e.g. AF-774-902184) to locate shipment telemetry.';
        }
        if (interactive && AF.toast) {
          AF.toast('Please enter an Air Waybill number.', 'warning');
          input.focus();
        }
        return false;
      }

      const match = AF.Store.getBookingByAwb(rawQuery);
      const displayId = match ? match.awb : rawQuery;
      input.value = displayId;

      if (global.history && global.history.replaceState) {
        try {
          const url = new URL(global.location.href);
          url.searchParams.set('awb', displayId);
          global.history.replaceState(null, '', url.toString());
        } catch (_) {}
      }

      if (match) {
        notFound.style.display = 'none';
        if (overviewBody) overviewBody.style.display = '';
        renderShipment(match);
        if (heroFeedback) {
          heroFeedback.style.color = '#7CE0FF';
          heroFeedback.textContent = `ACTIVE TELEMETRY · ${match.awb} · ${match.origin} → ${match.destination} · ${match.status}`;
        }
        if (interactive && AF.toast) {
          AF.toast(`Synchronized ${match.awb} (${match.status}).`, 'loading', 1100);
        }
      } else {
        notFound.style.display = 'flex';
        if (overviewBody) overviewBody.style.display = 'none';
        document.getElementById('trk-missing-id').textContent = rawQuery;
        if (heroFeedback) {
          heroFeedback.style.color = '#FF8C61';
          heroFeedback.textContent = `NO RECORD FOUND · "${rawQuery}" did not match any active demonstration Air Waybill.`;
        }
        if (interactive && AF.toast) {
          AF.toast(`No demonstration shipment matched ${rawQuery}.`, 'danger');
        }
      }

      chipsBox.querySelectorAll('[data-sample-awb]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.sampleAwb.toUpperCase() === displayId.toUpperCase());
      });

      if (scrollToResult && overviewSec) {
        overviewSec.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
      return Boolean(match);
    };

    chipsBox.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sample-awb]');
      if (btn) lookup(btn.dataset.sampleAwb, { interactive: true, scrollToResult: false });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      lookup(input.value, { interactive: true, scrollToResult: true });
    });

    const printBtn = document.getElementById('trk-print-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => global.print());
    }

    const params = new URLSearchParams(global.location.search);
    const initialAwb = params.get('awb') || (bookings[0] && bookings[0].awb) || 'AF-774-902184';
    lookup(initialAwb, { interactive: false, scrollToResult: false });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTracking);
  else initTracking();
})(window);
