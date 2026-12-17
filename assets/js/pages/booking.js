/* ==========================================================================
   AeroFreight — Shipment Booking Controller (pages/booking.html)
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function initBooking() {
    if (!AF.Store) return;
    const form = document.getElementById('af-booking-form');
    if (!form) return;

    const params = new URLSearchParams(global.location.search);
    const originSel = document.getElementById('bk-origin');
    const destSel = document.getElementById('bk-dest');
    const flightSel = document.getElementById('bk-flight');
    const dateInput = document.getElementById('bk-date');

    // Populate Hubs
    const hubOpts = AF.Store.HUBS.map((h) => `<option value="${h.code}">${h.code} — ${h.city}, ${h.country}</option>`).join('');
    originSel.innerHTML = hubOpts;
    destSel.innerHTML = hubOpts;

    originSel.value = params.get('origin') && AF.Store.HUBS.some((h) => h.code === params.get('origin')) ? params.get('origin') : 'ANC';
    destSel.value = params.get('dest') && AF.Store.HUBS.some((h) => h.code === params.get('dest')) ? params.get('dest') : (originSel.value === 'FRA' ? 'SIN' : 'FRA');
    if (params.get('weight')) document.getElementById('bk-weight').value = params.get('weight');

    // Set default date tomorrow
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    dateInput.value = tomorrow;
    dateInput.min = new Date().toISOString().slice(0, 10);

    let selectedService = params.get('service') || 'Priority Air';
    const selectedHandling = new Set(['Priority Ramp']);

    // Sync service pills
    const syncServiceCards = () => {
      document.querySelectorAll('#bk-service-choices .af-choice-card').forEach((card) => {
        card.classList.toggle('is-selected', card.dataset.service === selectedService);
      });
    };
    syncServiceCards();

    document.querySelectorAll('#bk-service-choices .af-choice-card').forEach((card) => {
      card.addEventListener('click', () => {
        selectedService = card.dataset.service;
        syncServiceCards();
        recomputeAll();
      });
    });

    // Handling tags
    document.querySelectorAll('#bk-handling-tags [data-handle]').forEach((btn) => {
      if (selectedHandling.has(btn.dataset.handle)) btn.classList.add('is-active');
      btn.addEventListener('click', () => {
        const tag = btn.dataset.handle;
        if (selectedHandling.has(tag)) selectedHandling.delete(tag);
        else selectedHandling.add(tag);
        btn.classList.toggle('is-active');
      });
    });

    // Populate flights list prioritized by route
    function populateFlights() {
      const orig = originSel.value;
      const dest = destSel.value;
      const flights = AF.Store.getFlights();
      const sorted = [...flights].sort((a, b) => {
        const scoreA = (a.origin === orig ? 2 : 0) + (a.destination === dest ? 2 : 0);
        const scoreB = (b.origin === orig ? 2 : 0) + (b.destination === dest ? 2 : 0);
        return scoreB - scoreA;
      });
      flightSel.innerHTML = sorted
        .map((f) => `<option value="${f.flightNumber}|${f.aircraft}">${f.flightNumber} · ${f.origin}→${f.destination} · ${f.aircraft} (${f.etd})</option>`)
        .join('');
    }

    // Embedded 2D Corridor Map
    const routeMap = AF.RouteMap2D
      ? AF.RouteMap2D(document.getElementById('booking-route-map'), { initialHub: originSel.value, focusDest: destSel.value })
      : null;

    // Autofill from session if logged in
    function applyDemoShipper(force = false) {
      const sess = AF.Store.getCustomerSession ? AF.Store.getCustomerSession() : AF.Store.getSession();
      const nameEl = document.getElementById('bk-name');
      const compEl = document.getElementById('bk-company');
      const emailEl = document.getElementById('bk-email');
      const phoneEl = document.getElementById('bk-phone');
      if (sess && sess.role === 'customer' && (!nameEl.value || force)) {
        nameEl.value = sess.name;
        compEl.value = sess.company;
        emailEl.value = sess.email;
        phoneEl.value = '+49 69 9001 4410';
      } else if (force) {
        nameEl.value = 'Dr. Elena Rostova';
        compEl.value = 'NordicBio Therapeutics GmbH';
        emailEl.value = 'logistics@nordicbio.demo';
        phoneEl.value = '+49 69 9001 4410';
      }
    }
    applyDemoShipper(false);
    document.getElementById('bk-autofill-btn').addEventListener('click', () => {
      applyDemoShipper(true);
      AF.toast('Populated demo shipper details.', 'info');
    });

    function recomputeAll() {
      const orig = originSel.value;
      const dest = destSel.value;
      if (routeMap) routeMap.selectHub(orig, dest);

      const est = AF.Store.computeEstimate({
        origin: orig,
        destination: dest,
        actualWeightKg: document.getElementById('bk-weight').value,
        lengthCm: document.getElementById('bk-len').value,
        widthCm: document.getElementById('bk-wid').value,
        heightCm: document.getElementById('bk-hei').value,
        pieces: document.getElementById('bk-pieces').value,
        serviceType: selectedService,
        includeInsurance: document.getElementById('bk-insurance').checked,
        includeCustoms: document.getElementById('bk-customs').checked
      });

      document.getElementById('bk-corridor-badge').textContent = est.isDomestic ? 'DOMESTIC AIR CORRIDOR' : 'INTERNATIONAL CORRIDOR';
      document.getElementById('bk-scope-label').textContent = est.isDomestic ? 'Domestic Express Trunk' : 'International Widebody';
      document.getElementById('bk-distance').textContent = `${est.distanceKm.toLocaleString()} km`;

      document.getElementById('bk-out-actual').textContent = `${est.actualWeight} kg`;
      document.getElementById('bk-out-vol').textContent = `${est.volumetricWeight} kg`;
      document.getElementById('bk-out-charge').textContent = `${est.chargeableWeight} kg`;
      document.getElementById('bk-chargeable-pill').textContent = `CHARGEABLE: ${est.chargeableWeight} KG`;
      document.getElementById('bk-vol-note').textContent = est.billedByVolumetric ? 'Billed by Volumetric Mass' : 'Billed by Actual Mass';

      const flightVal = (flightSel.value || 'AF-804|Boeing 777-200F').split('|')[0];
      document.getElementById('rev-route').textContent = `${orig} → ${dest}`;
      document.getElementById('rev-service').textContent = `${selectedService} · ${flightVal}`;
      document.getElementById('rev-weight').textContent = `${est.chargeableWeight} kg`;
      document.getElementById('rev-transit').textContent = est.estimatedHours;
      document.getElementById('rev-rate-kg').textContent = `$${est.ratePerKg.toFixed(2)}`;
      document.getElementById('rev-base').textContent = `$${est.baseFreight.toLocaleString()}`;
      document.getElementById('rev-fuel').textContent = `$${est.fuelSurcharge.toLocaleString()}`;
      document.getElementById('rev-fees').textContent = `$${(est.securityScreening + est.insuranceFee + est.customsFee).toLocaleString()}`;
      document.getElementById('rev-total').textContent = `$${est.total.toLocaleString()} USD`;

      updateProgressRail();
      return est;
    }

    function updateProgressRail() {
      const step1Ok = originSel.value !== destSel.value;
      const step2Ok = Number(document.getElementById('bk-weight').value) > 0 && Number(document.getElementById('bk-pieces').value) > 0;
      const step3Ok = Boolean(dateInput.value && flightSel.value);
      const step4Ok = Boolean(document.getElementById('bk-name').value.trim() && document.getElementById('bk-email').value.includes('@'));

      const states = [step1Ok, step2Ok, step3Ok, step4Ok];
      document.querySelectorAll('#booking-progress-rail [data-rail-step]').forEach((node, i) => {
        node.classList.toggle('is-done', states[i]);
        node.classList.toggle('is-active', !states[i] && (i === 0 || states[i - 1]));
      });
    }

    const mainWrap = document.getElementById('main-content') || form;
    ['change', 'input'].forEach((evt) => {
      mainWrap.addEventListener(evt, (e) => {
        if (e.target === originSel || e.target === destSel) populateFlights();
        recomputeAll();
      });
    });

    populateFlights();
    recomputeAll();

    function setErr(id, errId, msg) {
      const el = document.getElementById(id);
      const errEl = document.getElementById(errId);
      if (el) el.classList.toggle('is-invalid', Boolean(msg));
      if (errEl) errEl.textContent = msg || '';
      return !msg;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      if (originSel.value === destSel.value) {
        valid = setErr('bk-dest', 'err-bk-dest', 'Destination hub must differ from Origin hub.') && valid;
      } else {
        setErr('bk-dest', 'err-bk-dest', '');
      }

      const pieces = Number(document.getElementById('bk-pieces').value);
      valid = setErr('bk-pieces', 'err-bk-pieces', pieces >= 1 ? '' : 'Enter at least 1 piece.') && valid;

      const weight = Number(document.getElementById('bk-weight').value);
      valid = setErr('bk-weight', 'err-bk-weight', weight > 0 ? '' : 'Weight must exceed 0 kg.') && valid;

      const nameVal = document.getElementById('bk-name').value.trim();
      valid = setErr('bk-name', 'err-bk-name', nameVal.length >= 2 ? '' : 'Shipper full name is required.') && valid;

      const compVal = document.getElementById('bk-company').value.trim();
      valid = setErr('bk-company', 'err-bk-company', compVal.length >= 2 ? '' : 'Company or organization name is required.') && valid;

      const emailVal = document.getElementById('bk-email').value.trim();
      valid = setErr('bk-email', 'err-bk-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal) ? '' : 'Enter a valid email address.') && valid;

      const phoneVal = document.getElementById('bk-phone').value.trim();
      valid = setErr('bk-phone', 'err-bk-phone', phoneVal.length >= 6 ? '' : 'Enter a contact phone number.') && valid;

      if (!valid) {
        AF.toast('Please correct the highlighted booking fields.', 'danger');
        const firstBad = (document.getElementById('main-content') || form).querySelector('.is-invalid');
        if (firstBad) firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const est = recomputeAll();
      const [flightNumber, aircraft] = (flightSel.value || 'AF-804|Boeing 777-200F').split('|');
      const sess = AF.Store.getSession();

      const created = AF.Store.createBooking({
        customerId: sess?.id || 'CUS-101',
        customerName: nameVal,
        company: compVal,
        email: emailVal,
        origin: originSel.value,
        destination: destSel.value,
        cargoType: document.getElementById('bk-cargo-type').value,
        serviceType: selectedService,
        pieces,
        actualWeight: est.actualWeight,
        volumetricWeight: est.volumetricWeight,
        chargeableWeight: est.chargeableWeight,
        dimensions: `${document.getElementById('bk-len').value} × ${document.getElementById('bk-wid').value} × ${document.getElementById('bk-hei').value} cm`,
        handling: Array.from(selectedHandling),
        flightNumber,
        aircraft,
        estimatedTotal: est.total,
        eta: `${dateInput.value} · ${est.estimatedHours}`,
        note: document.getElementById('bk-notes').value.trim() || `Confirmed via Booking Portal (${document.getElementById('bk-incoterm').value}).`
      });

      const confirmBox = document.getElementById('bk-confirmation-box');
      confirmBox.innerHTML = `
        <span class="af-badge af-badge--success" style="width:fit-content;">BOOKING CONFIRMED · DEMO AWB ISSUED</span>
        <h3 class="af-h2" style="font-size:2rem;">${AF.escapeHtml(created.awb)}</h3>
        <p class="text-muted">
          Saved to your local AeroFreight dispatch manifest. Corridor <strong>${created.origin} → ${created.destination}</strong> aboard <strong>${created.flightNumber}</strong> (${created.chargeableWeight} kg chargeable).
        </p>
        <div class="af-alert af-alert--success">
          <span>A linked invoice totaling <strong>$${created.estimatedTotal.toLocaleString()} USD</strong> (illustrative) is now available inside the User Dashboard.</span>
        </div>
        <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:0.5rem;">
          <a class="af-btn af-btn--primary" href="./tracking.html?awb=${encodeURIComponent(created.awb)}">Track ${AF.escapeHtml(created.awb)}</a>
          <a class="af-btn af-btn--glass" href="./user-dashboard.html">Open User Dashboard</a>
        </div>
      `;
      AF.toast(`Synchronized & issued Demo AWB ${created.awb}.`, 'loading', 1600);
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBooking);
  else initBooking();
})(window);
