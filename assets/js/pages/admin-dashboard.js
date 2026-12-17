/* ==========================================================================
   AeroFreight — Admin Control Tower Controller (pages/admin-dashboard.html)
   Full CRUD for Bookings, Tracking Milestones, Flights, Rates & Customers
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function badgeCls(st) {
    if (st === 'Delivered' || st === 'Verified' || st === 'Landed') return 'af-badge--success';
    if (st === 'In Transit' || st === 'Departed' || st === 'Airborne') return 'af-badge--orange';
    if (st === 'Customs Clearance' || st === 'Boarding Cargo' || st === 'Review' || st === 'Delayed') return 'af-badge--warning';
    if (st === 'Cancelled' || st === 'Hold') return 'af-badge--danger';
    return 'af-badge--info';
  }

  function initAdmin() {
    if (!AF.Store) return;
    let sess = AF.Store.getSession();
    if (!sess || sess.role !== 'admin') {
      sess = AF.Store.ensureRoleSession
        ? AF.Store.ensureRoleSession('admin')
        : AF.Store.loginDemo('admin', true);
    }
    const sideNameEl = document.getElementById('ad-side-name');
    if (sideNameEl && sess && sess.name) sideNameEl.textContent = sess.name;

    let bkPage = 1;
    let sortField = 'awb';
    let sortDir = 1;
    let uiMode = 'live'; // 'live' | 'empty' | 'loading' | 'error'

    // Populate filter dropdown
    const bkFilter = document.getElementById('ad-bk-filter');
    bkFilter.innerHTML =
      '<option value="ALL">All Milestone Statuses</option>' +
      AF.Store.MILESTONES.map((m) => `<option value="${m}">${m}</option>`).join('') +
      '<option value="Cancelled">Cancelled</option>';

    const msStatusSel = document.getElementById('ad-ms-status');
    msStatusSel.innerHTML = AF.Store.MILESTONES.map((m, i) => `<option value="${m}">${i + 1}. ${m}</option>`).join('');

    function renderOverview(bookings, flights) {
      const totalTons = bookings.reduce((s, b) => s + Number(b.chargeableWeight || 0), 0) / 1000;
      const rev = bookings.reduce((s, b) => s + Number(b.estimatedTotal || 0), 0);
      document.getElementById('ad-kpi-total').textContent = bookings.length;
      document.getElementById('ad-kpi-flights').textContent = flights.length;
      document.getElementById('ad-kpi-tons').textContent = `${totalTons.toFixed(1)} t`;
      document.getElementById('ad-kpi-rev').textContent = `$${rev.toLocaleString()}`;

      if (AF.Charts2D) {
        AF.Charts2D.drawTonnageChart(document.getElementById('ad-tonnage-chart'), bookings);
        AF.Charts2D.drawMilestoneDonut(document.getElementById('ad-donut-chart'), bookings);
      }
    }

    function renderBookingsTable(bookings) {
      const tbody = document.getElementById('ad-bookings-tbody');
      const banner = document.getElementById('ad-state-banner');
      banner.innerHTML = '';

      if (uiMode === 'loading') {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2.4rem 1rem;">${
          AF.renderLoader
            ? AF.renderLoader('SYNCHRONIZING FLIGHT TELEMETRY RECORDS...')
            : '<span class="af-mono text-ice">SYNCHRONIZING FLIGHT TELEMETRY RECORDS...</span>'
        }</td></tr>`;
        document.getElementById('ad-bk-pager').innerHTML = '';
        return;
      }
      if (uiMode === 'error') {
        banner.innerHTML = '<div class="af-alert af-alert--danger" role="alert"><strong>Simulated Telemetry Alert:</strong> Unable to reach upstream GDS bridge. Local browser queue remains intact.</div>';
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2.2rem;color:var(--status-danger);">Error preview active — switch UI State View back to Live Data.</td></tr>';
        document.getElementById('ad-bk-pager').innerHTML = '';
        return;
      }

      const q = (document.getElementById('ad-bk-search').value || '').toLowerCase();
      const st = bkFilter.value;
      const filtered = uiMode === 'empty'
        ? []
        : bookings.filter((b) => {
            if (st !== 'ALL' && b.status !== st) return false;
            if (q && !`${b.awb} ${b.company} ${b.customerName} ${b.origin} ${b.destination}`.toLowerCase().includes(q)) return false;
            return true;
          });

      filtered.sort((a, b) => {
        const av = a[sortField], bv = b[sortField];
        if (typeof av === 'number') return (av - bv) * sortDir;
        return String(av).localeCompare(String(bv)) * sortDir;
      });

      const perPage = 5;
      const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
      bkPage = Math.min(bkPage, totalPages);
      const pageRows = filtered.slice((bkPage - 1) * perPage, bkPage * perPage);

      if (!pageRows.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-muted" style="text-align:center;padding:2.2rem;">No bookings match your current filter criteria.</td></tr>';
      } else {
        tbody.innerHTML = pageRows
          .map(
            (b) => `
            <tr>
              <td class="af-mono"><strong>${AF.escapeHtml(b.awb)}</strong></td>
              <td><strong>${AF.escapeHtml(b.company)}</strong><br/><small class="text-muted">${AF.escapeHtml(b.customerName)}</small></td>
              <td class="af-mono">${b.origin} → ${b.destination}<br/><small class="text-muted">${AF.escapeHtml(b.flightNumber)}</small></td>
              <td class="af-mono">${b.chargeableWeight} kg</td>
              <td class="af-mono">$${Number(b.estimatedTotal || 0).toLocaleString()}</td>
              <td><span class="af-badge ${badgeCls(b.status)}">${AF.escapeHtml(b.status)}</span></td>
              <td>
                <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                  <button type="button" class="af-btn af-btn--glass af-btn--sm" data-bk-view="${b.awb}">View</button>
                  <button type="button" class="af-btn af-btn--outline af-btn--sm" data-bk-edit="${b.awb}">Edit</button>
                  <button type="button" class="af-btn af-btn--danger af-btn--sm" data-bk-del="${b.awb}">Delete</button>
                </div>
              </td>
            </tr>`
          )
          .join('');
      }

      document.getElementById('ad-bk-pager').innerHTML = `
        <span class="af-mono text-muted" style="font-size:0.8rem;">Showing ${pageRows.length} of ${filtered.length} bookings (Page ${bkPage}/${totalPages})</span>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" class="af-btn af-btn--glass af-btn--sm" id="ad-bk-prev" ${bkPage <= 1 ? 'disabled' : ''}>Prev</button>
          <button type="button" class="af-btn af-btn--glass af-btn--sm" id="ad-bk-next" ${bkPage >= totalPages ? 'disabled' : ''}>Next</button>
        </div>
      `;
      document.getElementById('ad-bk-prev').addEventListener('click', () => { bkPage -= 1; renderBookingsTable(AF.Store.getBookings()); });
      document.getElementById('ad-bk-next').addEventListener('click', () => { bkPage += 1; renderBookingsTable(AF.Store.getBookings()); });
    }

    function renderMilestoneDropdown(bookings) {
      const sel = document.getElementById('ad-ms-awb');
      const prev = sel.value;
      sel.innerHTML = bookings.map((b) => `<option value="${b.awb}">${b.awb} · ${b.origin}→${b.destination} (${b.status})</option>`).join('');
      if (prev && bookings.some((b) => b.awb === prev)) sel.value = prev;
    }

    function renderFlights(flights) {
      document.getElementById('ad-flights-tbody').innerHTML = flights
        .map(
          (f) => `
          <tr>
            <td class="af-mono"><strong>${AF.escapeHtml(f.flightNumber)}</strong></td>
            <td class="af-mono">${f.origin} → ${f.destination}</td>
            <td>${AF.escapeHtml(f.aircraft)}</td>
            <td class="af-mono">${AF.escapeHtml(f.date)} · ${AF.escapeHtml(f.etd)}</td>
            <td class="af-mono">${f.loadPct}% / ${f.maxTons}t</td>
            <td><span class="af-badge ${badgeCls(f.status)}">${AF.escapeHtml(f.status)}</span></td>
            <td>
              <div style="display:flex;gap:0.35rem;">
                <button type="button" class="af-btn af-btn--outline af-btn--sm" data-flt-edit="${f.id}">Edit</button>
                <button type="button" class="af-btn af-btn--danger af-btn--sm" data-flt-del="${f.id}">Delete</button>
              </div>
            </td>
          </tr>`
        )
        .join('');
    }

    function renderRates(rates) {
      document.getElementById('ad-rates-tbody').innerHTML = rates
        .map(
          (r) => `
          <tr>
            <td><span class="af-badge af-badge--info">${AF.escapeHtml(r.scope)}</span></td>
            <td class="af-mono"><strong>${r.origin} → ${r.destination}</strong></td>
            <td>${AF.escapeHtml(r.service)}</td>
            <td class="af-mono">$${Number(r.basePerKg).toFixed(2)}</td>
            <td class="af-mono">$${r.minCharge}</td>
            <td class="af-mono">${r.fuelPct}%</td>
            <td class="af-mono text-orange">$${Number(r.breaks.b1000).toFixed(2)}</td>
            <td>
              <div style="display:flex;gap:0.35rem;">
                <button type="button" class="af-btn af-btn--outline af-btn--sm" data-rt-edit="${r.id}">Edit</button>
                <button type="button" class="af-btn af-btn--danger af-btn--sm" data-rt-del="${r.id}">Delete</button>
              </div>
            </td>
          </tr>`
        )
        .join('');
    }

    function renderCustomers(customers) {
      document.getElementById('ad-customers-tbody').innerHTML = customers
        .map(
          (c) => `
          <tr>
            <td class="af-mono">${AF.escapeHtml(c.id)}</td>
            <td><strong>${AF.escapeHtml(c.name)}</strong><br/><small class="text-muted">${AF.escapeHtml(c.company)}</small></td>
            <td>${AF.escapeHtml(c.email)}<br/><small class="af-mono text-muted">Hub: ${AF.escapeHtml(c.defaultHub)}</small></td>
            <td><span class="af-badge af-badge--info">${AF.escapeHtml(c.tier)}</span></td>
            <td><span class="af-badge ${badgeCls(c.status)}">${AF.escapeHtml(c.status)}</span></td>
            <td>
              <button type="button" class="af-btn af-btn--glass af-btn--sm" data-cust-toggle="${c.id}">Toggle Status</button>
            </td>
          </tr>`
        )
        .join('');
    }

    function loadSettingsForm() {
      const s = AF.Store.getSettings();
      document.getElementById('set-fuel').value = s.fuelSurchargeBase;
      document.getElementById('set-reopen').value = s.maintenanceReopenIso;
      document.getElementById('set-maint-banner').checked = Boolean(s.showMaintenanceBanner);
      document.getElementById('set-maint-msg').value = s.maintenanceNotice;
    }

    function refreshAll() {
      const bookings = AF.Store.getBookings();
      const flights = AF.Store.getFlights();
      const rates = AF.Store.getRates();
      const customers = AF.Store.getCustomers();
      renderOverview(bookings, flights);
      renderBookingsTable(bookings);
      renderMilestoneDropdown(bookings);
      renderFlights(flights);
      renderRates(rates);
      renderCustomers(customers);
      loadSettingsForm();
    }

    /* ---- Bookings CRUD Handlers ---- */
    const hubOpts = (selCode) =>
      AF.Store.HUBS.map((h) => `<option value="${h.code}" ${h.code === selCode ? 'selected' : ''}>${h.code} — ${h.city}</option>`).join('');

    function openBookingModal(existing = null) {
      const isEdit = Boolean(existing);
      AF.openModal({
        title: isEdit ? `Edit Booking · ${existing.awb}` : 'Create New Air Cargo Booking',
        bodyHtml: `
          <form id="ad-bk-modal-form" style="display:grid;gap:0.95rem;">
            <div class="af-form-grid-2">
              <div class="af-field"><label class="af-label">Shipper Name</label><input class="af-input" id="m-bk-name" value="${AF.escapeHtml(existing?.customerName || 'Dr. Elena Rostova')}" required /></div>
              <div class="af-field"><label class="af-label">Company</label><input class="af-input" id="m-bk-comp" value="${AF.escapeHtml(existing?.company || 'NordicBio Therapeutics GmbH')}" required /></div>
            </div>
            <div class="af-form-grid-2">
              <div class="af-field"><label class="af-label">Origin</label><select class="af-select" id="m-bk-orig">${hubOpts(existing?.origin || 'ANC')}</select></div>
              <div class="af-field"><label class="af-label">Destination</label><select class="af-select" id="m-bk-dest">${hubOpts(existing?.destination || 'FRA')}</select></div>
            </div>
            <div class="af-form-grid-3">
              <div class="af-field"><label class="af-label">Service Tier</label>
                <select class="af-select" id="m-bk-svc">
                  ${['Standard Air', 'Priority Air', 'Express NFO', 'Cold-Chain Pharma'].map((s) => `<option value="${s}" ${existing?.serviceType === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
              <div class="af-field"><label class="af-label">Weight (kg)</label><input class="af-input" id="m-bk-wt" type="number" min="1" value="${existing?.chargeableWeight || 450}" required /></div>
              <div class="af-field"><label class="af-label">Status</label>
                <select class="af-select" id="m-bk-st">
                  ${AF.Store.MILESTONES.map((m) => `<option value="${m}" ${existing?.status === m ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="af-field"><label class="af-label">Cargo Description</label><input class="af-input" id="m-bk-cargo" value="${AF.escapeHtml(existing?.cargoType || 'Precision Avionics')}" required /></div>
            <button type="submit" class="af-btn af-btn--primary">${isEdit ? 'Save Booking Changes' : 'Issue Booking'}</button>
          </form>
        `,
        onMount(box) {
          box.querySelector('#ad-bk-modal-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const origin = box.querySelector('#m-bk-orig').value;
            const destination = box.querySelector('#m-bk-dest').value;
            if (origin === destination) return AF.toast('Origin and destination must differ.', 'danger');
            const weight = Number(box.querySelector('#m-bk-wt').value) || 100;
            const svc = box.querySelector('#m-bk-svc').value;
            const est = AF.Store.computeEstimate({ origin, destination, actualWeightKg: weight, serviceType: svc });

            const payload = {
              customerName: box.querySelector('#m-bk-name').value.trim(),
              company: box.querySelector('#m-bk-comp').value.trim(),
              origin,
              destination,
              serviceType: svc,
              cargoType: box.querySelector('#m-bk-cargo').value.trim(),
              actualWeight: weight,
              chargeableWeight: weight,
              status: box.querySelector('#m-bk-st').value,
              estimatedTotal: est.total
            };
            if (isEdit) {
              AF.Store.updateBooking(existing.awb, payload);
              AF.toast(`Updated ${existing.awb}.`, 'success');
            } else {
              const created = AF.Store.createBooking(payload);
              AF.toast(`Created AWB ${created.awb}.`, 'success');
            }
            AF.closeModal();
            refreshAll();
          });
        }
      });
    }

    document.getElementById('ad-new-booking-btn').addEventListener('click', () => openBookingModal(null));

    document.getElementById('ad-bookings-tbody').addEventListener('click', async (e) => {
      const v = e.target.closest('[data-bk-view]');
      const ed = e.target.closest('[data-bk-edit]');
      const dl = e.target.closest('[data-bk-del]');
      if (v) {
        const b = AF.Store.getBookingByAwb(v.dataset.bkView);
        if (!b) return;
        AF.openModal({
          title: `Waybill Manifest · ${b.awb}`,
          bodyHtml: `
            <div style="display:grid;gap:0.65rem;font-size:0.93rem;">
              <div><strong>Shipper:</strong> ${AF.escapeHtml(b.customerName)} (${AF.escapeHtml(b.company)})</div>
              <div><strong>Route &amp; Flight:</strong> ${b.origin} → ${b.destination} (${AF.escapeHtml(b.flightNumber)} · ${AF.escapeHtml(b.aircraft)})</div>
              <div><strong>Cargo:</strong> ${AF.escapeHtml(b.cargoType)} · ${b.pieces} pcs · ${b.chargeableWeight} kg</div>
              <div><strong>Status:</strong> <span class="af-badge ${badgeCls(b.status)}">${AF.escapeHtml(b.status)}</span></div>
              <div><strong>Estimate Total:</strong> $${Number(b.estimatedTotal).toLocaleString()} USD</div>
              <a class="af-btn af-btn--primary af-btn--sm" style="width:fit-content;margin-top:0.4rem;" href="./tracking.html?awb=${encodeURIComponent(b.awb)}">Open Live Tracker →</a>
            </div>
          `
        });
      }
      if (ed) openBookingModal(AF.Store.getBookingByAwb(ed.dataset.bkEdit));
      if (dl) {
        const awb = dl.dataset.bkDel;
        const ok = await AF.confirmDialog({
          title: 'Delete Air Waybill Record?',
          message: `Permanently delete ${awb} from local AeroFreight operations storage?`,
          confirmLabel: 'Delete Booking',
          danger: true
        });
        if (ok) {
          AF.Store.deleteBooking(awb);
          refreshAll();
          AF.toast(`Deleted ${awb}.`, 'warning');
        }
      }
    });

    /* ---- Tracking Milestone Form ---- */
    document.getElementById('ad-milestone-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const awb = document.getElementById('ad-ms-awb').value;
      const status = document.getElementById('ad-ms-status').value;
      const loc = document.getElementById('ad-ms-loc').value.trim();
      const note = document.getElementById('ad-ms-note').value.trim();
      AF.Store.updateBooking(awb, { status, checkpointLocation: loc, checkpointNote: note });
      document.getElementById('ad-ms-loc').value = '';
      document.getElementById('ad-ms-note').value = '';
      refreshAll();
      AF.toast(`Updated ${awb} milestone → ${status}`, 'success');
    });

    /* ---- Flights CRUD ---- */
    function openFlightModal(existing = null) {
      AF.openModal({
        title: existing ? `Edit Flight · ${existing.flightNumber}` : 'Add Freighter Schedule',
        bodyHtml: `
          <form id="ad-flt-modal-form" style="display:grid;gap:0.95rem;">
            <div class="af-form-grid-2">
              <div class="af-field"><label class="af-label">Flight #</label><input class="af-input" id="m-fl-num" value="${AF.escapeHtml(existing?.flightNumber || 'AF-890')}" required /></div>
              <div class="af-field"><label class="af-label">Aircraft</label><input class="af-input" id="m-fl-ac" value="${AF.escapeHtml(existing?.aircraft || 'Boeing 777-200F')}" required /></div>
            </div>
            <div class="af-form-grid-2">
              <div class="af-field"><label class="af-label">Origin</label><select class="af-select" id="m-fl-orig">${hubOpts(existing?.origin || 'MEM')}</select></div>
              <div class="af-field"><label class="af-label">Destination</label><select class="af-select" id="m-fl-dest">${hubOpts(existing?.destination || 'FRA')}</select></div>
            </div>
            <div class="af-form-grid-3">
              <div class="af-field"><label class="af-label">Date</label><input class="af-input" id="m-fl-date" type="date" value="${existing?.date || '2026-12-11'}" required /></div>
              <div class="af-field"><label class="af-label">ETD (UTC)</label><input class="af-input" id="m-fl-etd" value="${AF.escapeHtml(existing?.etd || '20:00 UTC')}" required /></div>
              <div class="af-field"><label class="af-label">Status</label>
                <select class="af-select" id="m-fl-st">
                  ${['Scheduled', 'Boarding Cargo', 'Airborne', 'Landed', 'Delayed'].map((s) => `<option value="${s}" ${existing?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
            </div>
            <button type="submit" class="af-btn af-btn--primary">Save Flight Schedule</button>
          </form>
        `,
        onMount(box) {
          box.querySelector('#ad-flt-modal-form').addEventListener('submit', (ev) => {
            ev.preventDefault();
            AF.Store.saveFlight({
              id: existing?.id,
              flightNumber: box.querySelector('#m-fl-num').value.trim(),
              aircraft: box.querySelector('#m-fl-ac').value.trim(),
              origin: box.querySelector('#m-fl-orig').value,
              destination: box.querySelector('#m-fl-dest').value,
              date: box.querySelector('#m-fl-date').value,
              etd: box.querySelector('#m-fl-etd').value.trim(),
              eta: existing?.eta || 'Next Day UTC',
              loadPct: existing?.loadPct || 64,
              maxTons: existing?.maxTons || 102,
              status: box.querySelector('#m-fl-st').value
            });
            AF.closeModal();
            refreshAll();
            AF.toast('Flight schedule saved.', 'success');
          });
        }
      });
    }

    document.getElementById('ad-add-flight-btn').addEventListener('click', () => openFlightModal(null));
    document.getElementById('ad-flights-tbody').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-flt-edit]');
      const dl = e.target.closest('[data-flt-del]');
      if (ed) openFlightModal(AF.Store.getFlights().find((f) => f.id === ed.dataset.fltEdit));
      if (dl) {
        const ok = await AF.confirmDialog({ title: 'Delete Flight Schedule?', message: 'Remove this freighter rotation from active schedules?', confirmLabel: 'Remove Flight', danger: true });
        if (ok) {
          AF.Store.deleteFlight(dl.dataset.fltDel);
          refreshAll();
          AF.toast('Flight rotation removed.', 'warning');
        }
      }
    });

    /* ---- Rates CRUD ---- */
    function openRateModal(existing = null) {
      AF.openModal({
        title: existing ? `Edit Tariff · ${existing.origin} → ${existing.destination}` : 'Add Lane Tariff',
        bodyHtml: `
          <form id="ad-rt-modal-form" style="display:grid;gap:0.95rem;">
            <div class="af-form-grid-3">
              <div class="af-field"><label class="af-label">Scope</label><select class="af-select" id="m-rt-sc"><option value="Domestic" ${existing?.scope === 'Domestic' ? 'selected' : ''}>Domestic</option><option value="International" ${existing?.scope === 'International' ? 'selected' : ''}>International</option></select></div>
              <div class="af-field"><label class="af-label">Origin</label><select class="af-select" id="m-rt-or">${hubOpts(existing?.origin || 'ANC')}</select></div>
              <div class="af-field"><label class="af-label">Destination</label><select class="af-select" id="m-rt-de">${hubOpts(existing?.destination || 'FRA')}</select></div>
            </div>
            <div class="af-form-grid-3">
              <div class="af-field"><label class="af-label">Base $/kg</label><input class="af-input" id="m-rt-base" type="number" step="0.05" value="${existing?.basePerKg || 5.50}" required /></div>
              <div class="af-field"><label class="af-label">Min Charge $</label><input class="af-input" id="m-rt-min" type="number" value="${existing?.minCharge || 220}" required /></div>
              <div class="af-field"><label class="af-label">Fuel %</label><input class="af-input" id="m-rt-fuel" type="number" value="${existing?.fuelPct || 18}" required /></div>
            </div>
            <div class="af-field"><label class="af-label">Service Tier</label>
              <select class="af-select" id="m-rt-sv">
                ${['Standard Air', 'Priority Air', 'Express NFO', 'Cold-Chain Pharma'].map((s) => `<option value="${s}" ${existing?.service === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <button type="submit" class="af-btn af-btn--primary">Save Lane Tariff</button>
          </form>
        `,
        onMount(box) {
          box.querySelector('#ad-rt-modal-form').addEventListener('submit', (ev) => {
            ev.preventDefault();
            const base = Number(box.querySelector('#m-rt-base').value) || 4.0;
            AF.Store.saveRate({
              id: existing?.id,
              scope: box.querySelector('#m-rt-sc').value,
              origin: box.querySelector('#m-rt-or').value,
              destination: box.querySelector('#m-rt-de').value,
              service: box.querySelector('#m-rt-sv').value,
              basePerKg: base,
              minCharge: Number(box.querySelector('#m-rt-min').value) || 150,
              fuelPct: Number(box.querySelector('#m-rt-fuel').value) || 18,
              transitHours: existing?.transitHours || '10–16 hrs',
              breaks: {
                b45: Number((base * 0.90).toFixed(2)),
                b100: Number((base * 0.80).toFixed(2)),
                b300: Number((base * 0.72).toFixed(2)),
                b500: Number((base * 0.65).toFixed(2)),
                b1000: Number((base * 0.58).toFixed(2))
              }
            });
            AF.closeModal();
            refreshAll();
            AF.toast('Updated demonstration tariff lane.', 'success');
          });
        }
      });
    }

    document.getElementById('ad-add-rate-btn').addEventListener('click', () => openRateModal(null));
    document.getElementById('ad-rates-tbody').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-rt-edit]');
      const dl = e.target.closest('[data-rt-del]');
      if (ed) openRateModal(AF.Store.getRates().find((r) => r.id === ed.dataset.rtEdit));
      if (dl) {
        const ok = await AF.confirmDialog({ title: 'Delete Tariff Lane?', message: 'Delete this configured route tariff?', confirmLabel: 'Delete Tariff', danger: true });
        if (ok) {
          AF.Store.deleteRate(dl.dataset.rtDel);
          refreshAll();
          AF.toast('Tariff lane deleted.', 'warning');
        }
      }
    });

    /* ---- Customer Status Toggle, Settings, Sorting, Search & Reset ---- */
    document.getElementById('ad-customers-tbody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cust-toggle]');
      if (!btn) return;
      const c = AF.Store.getCustomers().find((x) => x.id === btn.dataset.custToggle);
      if (!c) return;
      const next = c.status === 'Verified' ? 'Hold' : 'Verified';
      AF.Store.updateCustomer(c.id, { status: next });
      refreshAll();
      AF.toast(`Customer ${c.name} status → ${next}`, 'info');
    });

    document.getElementById('ad-settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      AF.Store.updateSettings({
        fuelSurchargeBase: Number(document.getElementById('set-fuel').value) || 18,
        maintenanceReopenIso: document.getElementById('set-reopen').value.trim(),
        showMaintenanceBanner: document.getElementById('set-maint-banner').checked,
        maintenanceNotice: document.getElementById('set-maint-msg').value.trim()
      });
      AF.toast('Saved global AeroFreight settings.', 'success');
    });

    document.getElementById('ad-reset-db').addEventListener('click', async () => {
      const ok = await AF.confirmDialog({
        title: 'Reset All Demo Data?',
        message: 'Restore initial bookings, flights, tariffs, and customers to factory defaults?',
        confirmLabel: 'Reset Database',
        danger: true
      });
      if (ok) {
        AF.Store.resetDemoData();
        refreshAll();
        AF.toast('Restored default demonstration database.', 'info');
      }
    });

    document.getElementById('ad-bk-search').addEventListener('input', () => { bkPage = 1; renderBookingsTable(AF.Store.getBookings()); });
    bkFilter.addEventListener('change', () => { bkPage = 1; renderBookingsTable(AF.Store.getBookings()); });
    document.getElementById('ad-view-state').addEventListener('change', (e) => {
      uiMode = e.target.value;
      renderBookingsTable(AF.Store.getBookings());
    });
    document.querySelectorAll('[data-ad-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = btn.dataset.adSort;
        if (sortField === f) sortDir *= -1;
        else { sortField = f; sortDir = 1; }
        renderBookingsTable(AF.Store.getBookings());
      });
    });

    refreshAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAdmin);
  else initAdmin();
})(window);
