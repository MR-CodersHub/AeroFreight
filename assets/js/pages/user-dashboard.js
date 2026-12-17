/* ==========================================================================
   AeroFreight — User Dashboard Controller (pages/user-dashboard.html)
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function statusBadgeClass(st) {
    if (st === 'Delivered' || st === 'Paid') return 'af-badge--success';
    if (st === 'In Transit' || st === 'Departed' || st === 'Airborne') return 'af-badge--orange';
    if (st === 'Customs Clearance' || st === 'Pending') return 'af-badge--warning';
    if (st === 'Cancelled') return 'af-badge--danger';
    return 'af-badge--info';
  }

  function initUserDashboard() {
    if (!AF.Store) return;
    let session = AF.Store.getSession();
    if (!session || session.role !== 'customer') {
      session = AF.Store.ensureRoleSession
        ? AF.Store.ensureRoleSession('customer')
        : AF.Store.loginDemo('customer', true);
      AF.toast(`Loaded Shipper Portal (${session.name}).`, 'info');
    }

    let histPage = 1;
    let sortKey = 'awb';
    let sortDir = 1;
    let focusedAwb = null;

    const getUserBookings = () => {
      const all = AF.Store.getBookings();
      const mine = all.filter((b) => b.customerId === session.id || b.email === session.email);
      return mine.length ? mine : all.slice(0, 5);
    };

    const refreshSidebar = () => {
      document.getElementById('ud-side-name').textContent = session.name;
      document.getElementById('ud-side-company').textContent = session.company;
      document.getElementById('ud-welcome-name').textContent = session.name;
    };

    document.getElementById('ud-signout-btn').addEventListener('click', () => {
      AF.Store.logout();
      AF.toast('Signed out cleanly.', 'info');
      setTimeout(() => { global.location.href = './login.html'; }, 350);
    });

    /* ---- Render Everything ---- */
    function renderAll() {
      refreshSidebar();
      const bookings = getUserBookings();
      const invoices = AF.Store.getInvoices(session.id);

      const activeList = bookings.filter((b) => b.status !== 'Delivered' && b.status !== 'Cancelled');
      const doneList = bookings.filter((b) => b.status === 'Delivered');
      const totalMass = bookings.reduce((s, b) => s + Number(b.chargeableWeight || 0), 0);
      const pendingAmt = invoices.filter((i) => i.status === 'Pending').reduce((s, i) => s + Number(i.amount || 0), 0);

      document.getElementById('ud-kpi-active').textContent = activeList.length;
      document.getElementById('ud-kpi-mass').textContent = `${totalMass.toLocaleString()} kg`;
      document.getElementById('ud-kpi-pending').textContent = `$${pendingAmt.toLocaleString()}`;
      document.getElementById('ud-kpi-done').textContent = doneList.length;

      if (AF.Charts2D) {
        AF.Charts2D.drawTonnageChart(document.getElementById('ud-tonnage-chart'), bookings);
        AF.Charts2D.drawMilestoneDonut(document.getElementById('ud-donut-chart'), bookings);
      }

      renderActiveTable(bookings);
      renderLiveTrackingSpotlight(activeList.length ? activeList : bookings);
      renderHistoryTable(bookings);
      renderInvoices(invoices);
    }

    function renderActiveTable(bookings) {
      const q = (document.getElementById('ud-bk-search').value || '').toLowerCase();
      const st = document.getElementById('ud-bk-filter').value;
      const rows = bookings.filter((b) => {
        if (b.status === 'Delivered' || b.status === 'Cancelled') return false;
        if (st !== 'ALL' && b.status !== st) return false;
        if (q && !`${b.awb} ${b.origin} ${b.destination} ${b.cargoType}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const tbody = document.getElementById('ud-active-tbody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-muted" style="text-align:center;padding:2rem;">No active shipments match your search filter.</td></tr>';
        return;
      }

      tbody.innerHTML = rows
        .map(
          (b) => `
          <tr>
            <td class="af-mono"><strong>${AF.escapeHtml(b.awb)}</strong></td>
            <td class="af-mono">${b.origin} → ${b.destination}</td>
            <td><strong>${AF.escapeHtml(b.cargoType)}</strong><br/><small class="text-muted">${AF.escapeHtml(b.serviceType)}</small></td>
            <td class="af-mono">${b.chargeableWeight} kg</td>
            <td class="af-mono">${AF.escapeHtml(b.flightNumber)}</td>
            <td><span class="af-badge ${statusBadgeClass(b.status)}">${AF.escapeHtml(b.status)}</span></td>
            <td>
              <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                <a class="af-btn af-btn--glass af-btn--sm" href="./tracking.html?awb=${encodeURIComponent(b.awb)}">Track</a>
                <button type="button" class="af-btn af-btn--outline af-btn--sm" data-ud-edit="${b.awb}">Note</button>
                <button type="button" class="af-btn af-btn--danger af-btn--sm" data-ud-cancel="${b.awb}">Cancel</button>
              </div>
            </td>
          </tr>`
        )
        .join('');
    }

    function renderLiveTrackingSpotlight(list) {
      const selBox = document.getElementById('ud-trk-selector');
      const spot = document.getElementById('ud-trk-spotlight');
      if (!list.length) {
        spot.innerHTML = '<p class="text-muted">No active bookings to inspect.</p>';
        return;
      }
      if (!focusedAwb || !list.some((x) => x.awb === focusedAwb)) focusedAwb = list[0].awb;

      selBox.innerHTML = list
        .slice(0, 5)
        .map((b) => `<button type="button" class="af-mode-pill ${b.awb === focusedAwb ? 'is-active' : ''}" data-ud-focus="${b.awb}">${b.awb}</button>`)
        .join('');

      const item = list.find((x) => x.awb === focusedAwb) || list[0];
      const idx = Math.max(0, AF.Store.MILESTONES.indexOf(item.status));
      const pct = Math.round(((idx + 1) / AF.Store.MILESTONES.length) * 100);

      spot.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
          <div>
            <span class="af-mono text-orange" style="font-size:0.78rem;">${AF.escapeHtml(item.awb)} · ${AF.escapeHtml(item.flightNumber)}</span>
            <h3 class="af-h3">${item.origin} → ${item.destination} · ${AF.escapeHtml(item.status)}</h3>
          </div>
          <a class="af-btn af-btn--primary af-btn--sm" href="./tracking.html?awb=${encodeURIComponent(item.awb)}">Open Full Radar →</a>
        </div>
        <div style="height:10px;border-radius:999px;background:var(--bg-void);overflow:hidden;">
          <div style="width:${pct}%;height:100%;background:linear-gradient(90deg, #22C58B, #FF5A1F);border-radius:999px;transition:width 0.4s ease;"></div>
        </div>
        <div class="af-telemetry-grid">
          <div class="af-telemetry-stat" style="background:var(--bg-void);"><small>Milestone</small><strong>${idx + 1} / 9 (${pct}%)</strong></div>
          <div class="af-telemetry-stat" style="background:var(--bg-void);"><small>Schedule / ETA</small><strong>${AF.escapeHtml(item.eta)}</strong></div>
          <div class="af-telemetry-stat" style="background:var(--bg-void);"><small>Thermal Probe</small><strong>${AF.escapeHtml(item.sensor?.tempC || '+18°C')}</strong></div>
          <div class="af-telemetry-stat" style="background:var(--bg-void);"><small>Shock Axis</small><strong>${AF.escapeHtml(item.sensor?.shockG || '0.04G')}</strong></div>
        </div>
      `;
    }

    function renderHistoryTable(bookings) {
      const sorted = [...bookings].sort((a, b) => {
        const av = a[sortKey], bv = b[sortKey];
        if (typeof av === 'number') return (av - bv) * sortDir;
        return String(av).localeCompare(String(bv)) * sortDir;
      });
      const perPage = 4;
      const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
      histPage = Math.min(histPage, totalPages);
      const slice = sorted.slice((histPage - 1) * perPage, histPage * perPage);

      document.getElementById('ud-history-tbody').innerHTML = slice
        .map(
          (b) => `
          <tr>
            <td class="af-mono"><strong>${AF.escapeHtml(b.awb)}</strong></td>
            <td class="af-mono">${b.origin} → ${b.destination}</td>
            <td class="af-mono">${b.chargeableWeight} kg</td>
            <td class="af-mono">$${Number(b.estimatedTotal || 0).toLocaleString()}</td>
            <td>${AF.escapeHtml(b.eta)}</td>
            <td><span class="af-badge ${statusBadgeClass(b.status)}">${AF.escapeHtml(b.status)}</span></td>
          </tr>`
        )
        .join('');

      document.getElementById('ud-hist-pager').innerHTML = `
        <span class="af-mono text-muted" style="font-size:0.8rem;">Page ${histPage} of ${totalPages} (${sorted.length} records)</span>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" class="af-btn af-btn--glass af-btn--sm" id="ud-prev-pg" ${histPage <= 1 ? 'disabled' : ''}>Prev</button>
          <button type="button" class="af-btn af-btn--glass af-btn--sm" id="ud-next-pg" ${histPage >= totalPages ? 'disabled' : ''}>Next</button>
        </div>
      `;
      document.getElementById('ud-prev-pg').addEventListener('click', () => { histPage -= 1; renderHistoryTable(getUserBookings()); });
      document.getElementById('ud-next-pg').addEventListener('click', () => { histPage += 1; renderHistoryTable(getUserBookings()); });
    }

    function renderInvoices(invoices) {
      const tbody = document.getElementById('ud-invoices-tbody');
      if (!invoices.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-muted" style="text-align:center;">No billing records yet.</td></tr>';
        return;
      }
      tbody.innerHTML = invoices
        .map(
          (inv) => `
          <tr>
            <td class="af-mono"><strong>${AF.escapeHtml(inv.id)}</strong></td>
            <td class="af-mono">${AF.escapeHtml(inv.awb)}</td>
            <td>${AF.escapeHtml(inv.issued)} · Due ${AF.escapeHtml(inv.due)}</td>
            <td>${AF.escapeHtml(inv.method)}</td>
            <td class="af-mono"><strong>$${Number(inv.amount).toLocaleString()}</strong></td>
            <td><span class="af-badge ${statusBadgeClass(inv.status)}">${AF.escapeHtml(inv.status)}</span></td>
            <td>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" class="af-btn af-btn--glass af-btn--sm" data-inv-view="${inv.id}">Receipt</button>
                ${inv.status === 'Pending' ? `<button type="button" class="af-btn af-btn--primary af-btn--sm" data-inv-pay="${inv.id}">Demo Pay</button>` : ''}
              </div>
            </td>
          </tr>`
        )
        .join('');
    }

    /* ---- Event Listeners ---- */
    document.getElementById('ud-bk-search').addEventListener('input', () => renderActiveTable(getUserBookings()));
    document.getElementById('ud-bk-filter').addEventListener('change', () => renderActiveTable(getUserBookings()));

    document.getElementById('ud-trk-selector').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ud-focus]');
      if (btn) {
        focusedAwb = btn.dataset.udFocus;
        const list = getUserBookings();
        const act = list.filter((b) => b.status !== 'Delivered' && b.status !== 'Cancelled');
        renderLiveTrackingSpotlight(act.length ? act : list);
      }
    });

    document.querySelectorAll('[data-ud-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.udSort;
        if (sortKey === k) sortDir *= -1;
        else { sortKey = k; sortDir = 1; }
        renderHistoryTable(getUserBookings());
      });
    });

    document.getElementById('ud-active-tbody').addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-ud-edit]');
      const cancelBtn = e.target.closest('[data-ud-cancel]');
      if (editBtn) {
        const awb = editBtn.dataset.udEdit;
        AF.openModal({
          title: `Add Dispatch Note · ${awb}`,
          bodyHtml: `
            <form id="ud-note-form" style="display:grid;gap:1rem;">
              <div class="af-field">
                <label class="af-label" for="ud-note-text">Loadmaster / Customs Instruction</label>
                <textarea class="af-textarea" id="ud-note-text" rows="3" required placeholder="Specify dock gate, broker ref, or temperature check..."></textarea>
              </div>
              <button type="submit" class="af-btn af-btn--primary">Save Note</button>
            </form>
          `,
          onMount(box) {
            box.querySelector('#ud-note-form').addEventListener('submit', (ev) => {
              ev.preventDefault();
              const txt = box.querySelector('#ud-note-text').value.trim();
              if (!txt) return;
              const rec = AF.Store.getBookingByAwb(awb);
              AF.Store.updateBooking(awb, {
                events: [
                  ...(rec.events || []),
                  { status: rec.status, location: `${rec.origin} Shipper Note`, time: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', note: txt }
                ]
              });
              AF.closeModal();
              renderAll();
              AF.toast(`Updated manifest instructions for ${awb}.`, 'success');
            });
          }
        });
      }
      if (cancelBtn) {
        const awb = cancelBtn.dataset.udCancel;
        const ok = await AF.confirmDialog({
          title: 'Cancel Shipment Booking?',
          message: `Cancel demonstration Air Waybill ${awb}? This marks the booking Cancelled inside your local archive.`,
          confirmLabel: 'Confirm Cancel',
          danger: true
        });
        if (ok) {
          AF.Store.updateBooking(awb, { status: 'Cancelled', checkpointNote: 'Cancelled by shipper in User Dashboard.' });
          renderAll();
          AF.toast(`Cancelled ${awb}.`, 'warning');
        }
      }
    });

    document.getElementById('ud-invoices-tbody').addEventListener('click', async (e) => {
      const viewBtn = e.target.closest('[data-inv-view]');
      const payBtn = e.target.closest('[data-inv-pay]');
      const invs = AF.Store.getInvoices(session.id);
      if (viewBtn) {
        const inv = invs.find((x) => x.id === viewBtn.dataset.invView);
        if (!inv) return;
        AF.openModal({
          title: `Freight Invoice · ${inv.id}`,
          bodyHtml: `
            <div style="display:grid;gap:0.7rem;font-size:0.95rem;">
              <div><strong>Linked AWB:</strong> <span class="af-mono">${AF.escapeHtml(inv.awb)}</span></div>
              <div><strong>Issued Date:</strong> ${AF.escapeHtml(inv.issued)}</div>
              <div><strong>Settlement Terms:</strong> ${AF.escapeHtml(inv.method)}</div>
              <div><strong>Illustrative Total:</strong> <strong class="text-orange">$${Number(inv.amount).toLocaleString()} USD</strong></div>
              <div><strong>Status:</strong> ${AF.escapeHtml(inv.status)}</div>
              <p class="text-muted" style="font-size:0.82rem;margin-top:0.5rem;">Demonstration invoice document generated locally. Not an audited tax receipt.</p>
            </div>
          `
        });
      }
      if (payBtn) {
        const id = payBtn.dataset.invPay;
        const ok = await AF.confirmDialog({
          title: 'Simulate Demo Payment?',
          message: `Mark demonstration invoice ${id} as Paid in browser LocalStorage? No real payment card or bank transfer is executed.`,
          confirmLabel: 'Mark Demo Paid'
        });
        if (ok) {
          AF.Store.markInvoicePaid(id);
          renderAll();
          AF.toast(`Invoice ${id} marked Paid (demo).`, 'success');
        }
      }
    });

    document.getElementById('ud-export-csv').addEventListener('click', () => {
      const rows = getUserBookings();
      const csv = [
        'AWB,Origin,Destination,Cargo,Service,ChargeableKg,Flight,Status,EstUSD',
        ...rows.map((r) => `${r.awb},${r.origin},${r.destination},"${r.cargoType}","${r.serviceType}",${r.chargeableWeight},${r.flightNumber},"${r.status}",${r.estimatedTotal}`)
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AeroFreight-Shipments.csv';
      a.click();
      URL.revokeObjectURL(url);
      AF.toast('Generating CSV shipment archive...', 'loading', 1200);
    });

    // Profile Form
    const hubSel = document.getElementById('prof-hub');
    hubSel.innerHTML = AF.Store.HUBS.map((h) => `<option value="${h.code}">${h.code} — ${h.city}</option>`).join('');
    document.getElementById('prof-name').value = session.name;
    document.getElementById('prof-company').value = session.company;
    hubSel.value = session.defaultHub || 'FRA';

    document.getElementById('ud-profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      session.name = document.getElementById('prof-name').value.trim() || session.name;
      session.company = document.getElementById('prof-company').value.trim() || session.company;
      session.defaultHub = hubSel.value;
      AF.Store.setSession(session, true);
      AF.Store.updateCustomer(session.id, { name: session.name, company: session.company, defaultHub: session.defaultHub });
      renderAll();
      AF.toast('Saved shipper profile preferences.', 'success');
    });

    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUserDashboard);
  else initUserDashboard();
})(window);
