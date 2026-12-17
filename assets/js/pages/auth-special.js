/* ==========================================================================
   AeroFreight — Login, Signup, 404 & Maintenance Page Controllers
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  /* ---- 1. LOGIN ---- */
  function initLogin() {
    const form = document.getElementById('af-login-form');
    if (!form || !AF.Store) return;

    const passInput = document.getElementById('login-password');
    const toggleBtn = document.getElementById('login-toggle-pass');
    const alertBox = document.getElementById('login-alert-box');
    const signoutBtn = document.getElementById('login-signout-btn');

    const sess = AF.Store.getSession();
    if (sess) {
      alertBox.className = 'af-alert af-alert--success';
      alertBox.innerHTML = `<span>Currently signed in as <strong>${AF.escapeHtml(sess.name)}</strong> (${AF.escapeHtml(sess.role.toUpperCase())}). <a href="./${sess.role === 'admin' ? 'admin-dashboard.html' : 'user-dashboard.html'}" style="text-decoration:underline;font-weight:700;">Open Dashboard →</a></span>`;
      signoutBtn.style.display = 'inline-flex';
    }

    signoutBtn.addEventListener('click', () => {
      AF.Store.logout();
      AF.toast('Signing out of AeroFreight portal...', 'loading', 800);
      if (AF.navigateWithLoader) AF.navigateWithLoader(global.location.href, 'CLEARING FLIGHT SESSION...', 320);
      else setTimeout(() => global.location.reload(), 350);
    });

    toggleBtn.addEventListener('click', () => {
      const hidden = passInput.type === 'password';
      passInput.type = hidden ? 'text' : 'password';
      toggleBtn.textContent = hidden ? 'Hide Passphrase' : 'Show Passphrase';
      toggleBtn.setAttribute('aria-pressed', String(hidden));
    });

    document.getElementById('demo-login-customer').addEventListener('click', () => {
      const rem = document.getElementById('login-remember').checked;
      AF.Store.loginDemo('customer', rem);
      AF.toast('Launching Customer Flight Portal...', 'loading', 850);
      if (AF.navigateWithLoader) AF.navigateWithLoader('./user-dashboard.html', 'ENTERING CUSTOMER PORTAL...', 340);
      else setTimeout(() => { global.location.href = './user-dashboard.html'; }, 400);
    });

    document.getElementById('demo-login-admin').addEventListener('click', () => {
      const rem = document.getElementById('login-remember').checked;
      AF.Store.loginDemo('admin', rem);
      AF.toast('Launching Operations Control Tower...', 'loading', 850);
      if (AF.navigateWithLoader) AF.navigateWithLoader('./admin-dashboard.html', 'ENTERING CONTROL TOWER...', 340);
      else setTimeout(() => { global.location.href = './admin-dashboard.html'; }, 400);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const pass = passInput.value;
      const rem = document.getElementById('login-remember').checked;

      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      document.getElementById('err-login-email').textContent = emailValid ? '' : 'Enter a valid email address.';
      document.getElementById('err-login-password').textContent = pass.length >= 6 ? '' : 'Passphrase must be at least 6 characters.';

      if (!emailValid || pass.length < 6) {
        alertBox.className = 'af-alert af-alert--danger';
        alertBox.textContent = 'Validation failed. Please review email and passphrase fields.';
        return;
      }

      const res = AF.Store.authenticateEmail(email, pass, rem);
      if (!res.ok) {
        alertBox.className = 'af-alert af-alert--danger';
        alertBox.textContent = res.error;
        return;
      }
      AF.toast(`Loading portal for ${res.session.name}...`, 'loading', 900);
      const destUrl = res.session.role === 'admin' ? './admin-dashboard.html' : './user-dashboard.html';
      if (AF.navigateWithLoader) AF.navigateWithLoader(destUrl, 'AUTHENTICATING DISPATCH SESSION...', 360);
      else setTimeout(() => { global.location.href = destUrl; }, 450);
    });

    const recForm = document.getElementById('login-recovery-form');
    if (recForm) {
      recForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const em = document.getElementById('recover-email').value.trim();
        const msg = document.getElementById('recover-status-msg');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
          msg.textContent = 'Enter a valid email address to generate a recovery code.';
          return;
        }
        const code = Math.floor(100000 + Math.random() * 899999);
        msg.textContent = `Demo recovery token issued for ${em}: AF-REC-${code} (Simulated local flow — no external email sent).`;
        AF.toast('Generated demo password recovery token.', 'info');
      });
    }
  }

  /* ---- 2. SIGNUP ---- */
  function initSignup() {
    const form = document.getElementById('af-signup-form');
    if (!form || !AF.Store) return;

    const hubSel = document.getElementById('sup-hub');
    hubSel.innerHTML = AF.Store.HUBS.map((h) => `<option value="${h.code}">${h.code} — ${h.city}</option>`).join('');

    let expectedOtp = null;
    let otpVerified = false;

    document.getElementById('sup-send-code').addEventListener('click', () => {
      expectedOtp = String(Math.floor(100000 + Math.random() * 899999));
      otpVerified = false;
      document.getElementById('sup-code-hint').textContent = `Demo Verification Code: ${expectedOtp} — enter & click Verify.`;
      AF.toast(`Demo OTP generated: ${expectedOtp}`, 'info');
    });

    document.getElementById('sup-verify-code').addEventListener('click', () => {
      const entered = document.getElementById('sup-otp-input').value.trim();
      if (expectedOtp && entered === expectedOtp) {
        otpVerified = true;
        document.getElementById('sup-code-hint').textContent = '✓ Contact verified cleanly.';
        AF.toast('Contact verification passed!', 'success');
      } else {
        AF.toast('Generate a demo code first and enter the matching 6 digits.', 'warning');
      }
    });

    // Password Strength Meter
    const p1 = document.getElementById('sup-pass');
    const p2 = document.getElementById('sup-pass2');
    const bars = [1, 2, 3, 4].map((n) => document.getElementById(`str-bar-${n}`));
    const strLabel = document.getElementById('sup-str-label');

    document.getElementById('sup-toggle-pass').addEventListener('click', (e) => {
      const show = p1.type === 'password';
      p1.type = show ? 'text' : 'password';
      p2.type = show ? 'text' : 'password';
      e.target.textContent = show ? 'Hide' : 'Show';
    });

    p1.addEventListener('input', () => {
      const v = p1.value;
      let score = 0;
      if (v.length >= 8) score += 1;
      if (/[A-Z]/.test(v)) score += 1;
      if (/[0-9]/.test(v)) score += 1;
      if (/[^A-Za-z0-9]/.test(v)) score += 1;
      const cls = score === 1 ? 'is-weak' : score === 2 ? 'is-fair' : score === 3 ? 'is-good' : score === 4 ? 'is-strong' : '';
      const words = ['Not entered', 'Weak (add length/digits)', 'Fair (add uppercase/symbols)', 'Good', 'Strong Aviation Grade'];
      bars.forEach((b, i) => {
        b.className = `af-strength-bar ${i < score ? cls : ''}`;
      });
      strLabel.textContent = `Strength: ${v ? words[score] : words[0]}`;
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('sup-name').value.trim();
      const email = document.getElementById('sup-email').value.trim();
      const phone = document.getElementById('sup-phone').value.trim();
      const pass = p1.value;
      const pass2 = p2.value;
      const terms = document.getElementById('sup-terms').checked;

      let ok = true;
      document.getElementById('err-sup-name').textContent = name.length >= 2 ? '' : ((ok = false), 'Full name is required.');
      document.getElementById('err-sup-email').textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : ((ok = false), 'Valid work email required.');
      document.getElementById('err-sup-phone').textContent = phone.length >= 6 ? '' : ((ok = false), 'Contact phone required.');
      document.getElementById('err-sup-pass').textContent = pass.length >= 8 ? '' : ((ok = false), 'Passphrase must be at least 8 characters.');
      document.getElementById('err-sup-pass2').textContent = pass === pass2 && pass2.length > 0 ? '' : ((ok = false), 'Passphrases must match.');
      document.getElementById('err-sup-terms').textContent = terms ? '' : ((ok = false), 'Please accept the demonstration notice.');

      if (!ok) {
        AF.toast('Please resolve highlighted registration fields.', 'danger');
        return;
      }

      const sess = AF.Store.registerCustomer({
        name,
        company: document.getElementById('sup-company').value.trim(),
        email,
        phone,
        defaultHub: hubSel.value,
        secretLength: pass.length
      });

      document.getElementById('sup-confirm-card').innerHTML = `
        <span class="af-badge af-badge--success" style="width:fit-content;">REGISTRATION COMPLETE · ${otpVerified ? 'CONTACT VERIFIED' : 'DEMO PROFILE ACTIVE'}</span>
        <h2 class="af-h2">Welcome Aboard, ${AF.escapeHtml(sess.name)}</h2>
        <p class="text-muted">Account ID <strong>${AF.escapeHtml(sess.id)}</strong> (${AF.escapeHtml(sess.company)}) is active with default hub <strong>${AF.escapeHtml(sess.defaultHub)}</strong>.</p>
        <div style="display:flex;gap:0.85rem;flex-wrap:wrap;">
          <a class="af-btn af-btn--primary" href="./user-dashboard.html">Enter User Dashboard →</a>
          <a class="af-btn af-btn--glass" href="./booking.html?origin=${encodeURIComponent(sess.defaultHub)}">Book First Shipment</a>
        </div>
      `;
      AF.toast('Shipper account created in local storage!', 'success');
    });
  }

  /* ---- 3. 404 PAGE ---- */
  function init404() {
    const c = document.getElementById('error404-webgl');
    if (c && AF.WebGLRadar404) AF.WebGLRadar404(c);
    const tf = document.getElementById('err404-track-form');
    if (tf) {
      tf.addEventListener('submit', (e) => {
        e.preventDefault();
        const awb = (document.getElementById('err404-awb').value || '').trim();
        const target = `./tracking.html${awb ? `?awb=${encodeURIComponent(awb)}` : ''}`;
        if (AF.navigateWithLoader) AF.navigateWithLoader(target, 'REROUTING TO TRACKING RADAR...', 260);
        else global.location.href = target;
      });
    }
  }

  /* ---- 4. MAINTENANCE PAGE ---- */
  function initMaintenance() {
    const isMaintPage = document.getElementById('maint-countdown-grid') || document.getElementById('maint-notify-form');
    if (!isMaintPage) return;

    const settings = AF.Store ? AF.Store.getSettings() : null;
    const targetIso = (settings && settings.maintenanceReopenIso) ? settings.maintenanceReopenIso : '2026-12-12T04:00:00Z';

    if (settings) {
      const notice = document.getElementById('maint-notice-copy');
      if (notice && settings.maintenanceNotice) notice.textContent = settings.maintenanceNotice;
    }

    const targetLabel = document.getElementById('maint-reopen-utc');
    if (targetLabel) targetLabel.textContent = `Target: ${targetIso.replace('T', ' ').replace('Z', ' UTC')}`;

    const hrsEl = document.getElementById('cd-hours');
    const minsEl = document.getElementById('cd-mins');
    const secsEl = document.getElementById('cd-secs');
    const statusEl = document.getElementById('cd-status');

    const updateCd = () => {
      const targetTime = new Date(targetIso).getTime();
      const diff = Math.max(0, (isNaN(targetTime) ? Date.now() + 3600000 : targetTime) - Date.now());
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      if (hrsEl) hrsEl.textContent = String(hrs).padStart(2, '0');
      if (minsEl) minsEl.textContent = String(mins).padStart(2, '0');
      if (secsEl) secsEl.textContent = String(secs).padStart(2, '0');
      if (statusEl) statusEl.textContent = diff === 0 ? 'BACK ONLINE' : 'STANDBY OK';
    };
    updateCd();
    setInterval(updateCd, 1000);

    const nf = document.getElementById('maint-notify-form');
    if (nf) {
      nf.addEventListener('submit', (e) => {
        e.preventDefault();
        const em = document.getElementById('maint-notify-email').value.trim();
        if (em) {
          AF.toast(`Subscribed ${em} to reopening status alert (demo).`, 'success');
          nf.reset();
        }
      });
    }
  }

  function boot() {
    initLogin();
    initSignup();
    init404();
    initMaintenance();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
