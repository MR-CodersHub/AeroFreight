/* ==========================================================================
   AeroFreight — Creative 2D Canvas Visualizations
   1. Interactive Global Great-Circle Cargo Network Map (Zero Grid Pattern)
   2. High-DPI Operations Tonnage & Milestone Distribution Charts
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  /* Simplified Cartographic Continents (Lon, Lat coordinate polygons) */
  const CONTINENTS = [
    // North America
    [[-168,66],[-155,71],[-132,70],[-96,70],[-78,63],[-63,46],[-75,35],[-81,25],[-96,26],[-105,20],[-84,10],[-78,8],[-88,16],[-106,23],[-117,32],[-125,48],[-138,59],[-162,56]],
    // South America
    [[-79,9],[-68,11],[-50,1],[-35,-6],[-39,-20],[-52,-33],[-66,-44],[-68,-55],[-74,-48],[-71,-30],[-72,-18],[-81,-5]],
    // Europe + UK sketch
    [[-9,36],[-9,43],[-2,43],[3,51],[9,55],[5,61],[18,69],[30,70],[42,67],[52,55],[40,47],[28,41],[20,39],[12,42],[4,43],[-5,36]],
    // Africa
    [[-17,15],[-6,35],[10,37],[32,31],[43,12],[51,11],[41,-3],[35,-24],[20,-35],[14,-22],[9,4],[-8,5],[-17,14]],
    // Asia + Middle East + India + SE Asia
    [[28,41],[42,43],[55,55],[75,68],[115,72],[152,68],[172,64],[162,56],[142,53],[132,43],[121,39],[122,30],[109,20],[104,2],[98,16],[89,22],[80,10],[72,20],[62,25],[56,24],[45,13],[36,30]],
    // Australia
    [[114,-22],[130,-12],[142,-11],[153,-28],[148,-38],[136,-35],[115,-34]]
  ];

  const NETWORK_LANES = [
    ['ANC', 'FRA'], ['ANC', 'HKG'], ['ANC', 'NRT'], ['ANC', 'ORD'],
    ['MEM', 'MIA'], ['MEM', 'ORD'], ['MEM', 'LHR'], ['MIA', 'GRU'],
    ['FRA', 'LHR'], ['FRA', 'DXB'], ['FRA', 'GRU'], ['DXB', 'MAA'],
    ['DXB', 'SIN'], ['SIN', 'HKG'], ['SIN', 'NRT'], ['SIN', 'LHR'],
    ['MAA', 'SIN'], ['HKG', 'NRT']
  ];

  function projectLonLat(lon, lat, w, h) {
    const x = ((lon + 180) / 360) * w;
    // Slight Mercator-clamped aesthetic projection
    const clampedLat = Math.max(-62, Math.min(76, lat));
    const y = ((82 - clampedLat) / 146) * h;
    return [x, y];
  }

  AF.RouteMap2D = function (canvas, options = {}) {
    if (!canvas || !AF.Store) return null;
    const ctx = canvas.getContext('2d');
    const reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hubs = AF.Store.HUBS;

    let selectedHub = options.initialHub || 'ANC';
    let focusDest = options.focusDest || null;
    let hoverHub = null;
    let rafId = 0;
    let isVisible = true;

    function resize() {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(320, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(260, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { w, h, dpr };
    }

    function getHubFromPointer(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const px = (clientX - rect.left) * dpr;
      const py = (clientY - rect.top) * dpr;
      let hit = null;
      let best = 24 * dpr;
      hubs.forEach((hub) => {
        const [hx, hy] = projectLonLat(hub.lon, hub.lat, canvas.width, canvas.height);
        const dist = Math.hypot(px - hx, py - hy);
        if (dist < best) {
          best = dist;
          hit = hub.code;
        }
      });
      return hit;
    }

    canvas.addEventListener('pointermove', (e) => {
      hoverHub = getHubFromPointer(e.clientX, e.clientY);
      canvas.style.cursor = hoverHub ? 'pointer' : 'default';
    });

    canvas.addEventListener('click', (e) => {
      const clicked = getHubFromPointer(e.clientX, e.clientY);
      if (clicked) {
        selectedHub = clicked;
        if (typeof options.onSelectHub === 'function') {
          options.onSelectHub(AF.Store.getHub(clicked));
        }
      }
    });

    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver((entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      });
      io.observe(canvas);
    }

    const startT = performance.now();

    function draw(now) {
      rafId = requestAnimationFrame(draw);
      if (!isVisible) return;

      const { w, h, dpr } = resize();
      const t = (now - startT) * 0.001;

      ctx.clearRect(0, 0, w, h);

      // Soft radial atmospheric sheen (NO grid!)
      const bgGrad = ctx.createRadialGradient(w * 0.52, h * 0.42, 10, w * 0.52, h * 0.42, w * 0.65);
      bgGrad.addColorStop(0, 'rgba(32, 76, 138, 0.36)');
      bgGrad.addColorStop(1, 'rgba(5, 10, 20, 0.0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Draw Continents
      CONTINENTS.forEach((poly) => {
        ctx.beginPath();
        poly.forEach(([lon, lat], i) => {
          const [x, y] = projectLonLat(lon, lat, w, h);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(22, 46, 84, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(111, 214, 255, 0.22)';
        ctx.lineWidth = 1.1 * dpr;
        ctx.stroke();
      });

      // Draw Great-Circle Curved Lanes
      const activeLanes = focusDest
        ? [...NETWORK_LANES, [selectedHub, focusDest]]
        : NETWORK_LANES;

      activeLanes.forEach(([codeA, codeB], idx) => {
        const hubA = AF.Store.getHub(codeA);
        const hubB = AF.Store.getHub(codeB);
        const [x1, y1] = projectLonLat(hubA.lon, hubA.lat, w, h);
        const [x2, y2] = projectLonLat(hubB.lon, hubB.lat, w, h);

        const isFocused = focusDest
          ? (codeA === selectedHub && codeB === focusDest) || (codeB === selectedHub && codeA === focusDest)
          : (codeA === selectedHub || codeB === selectedHub);

        const mx = (x1 + x2) * 0.5;
        const arcLift = Math.min(h * 0.24, Math.hypot(x2 - x1, y2 - y1) * 0.24);
        const my = (y1 + y2) * 0.5 - arcLift;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.strokeStyle = isFocused ? 'rgba(255, 90, 31, 0.85)' : 'rgba(111, 214, 255, 0.24)';
        ctx.lineWidth = (isFocused ? 2.2 : 1.05) * dpr;
        ctx.stroke();

        // Moving cargo flight pulse along quadratic curve
        if (!reduced && (isFocused || idx % 2 === 0)) {
          const prog = (t * (isFocused ? 0.34 : 0.18) + idx * 0.17) % 1;
          const inv = 1 - prog;
          const fx = inv * inv * x1 + 2 * inv * prog * mx + prog * prog * x2;
          const fy = inv * inv * y1 + 2 * inv * prog * my + prog * prog * y2;

          ctx.beginPath();
          ctx.arc(fx, fy, (isFocused ? 3.8 : 2.3) * dpr, 0, Math.PI * 2);
          ctx.fillStyle = isFocused ? '#FF7847' : '#6FD6FF';
          ctx.fill();
        }
      });

      // Draw Hubs
      hubs.forEach((hub) => {
        const [hx, hy] = projectLonLat(hub.lon, hub.lat, w, h);
        const isSel = hub.code === selectedHub || hub.code === focusDest;
        const isHov = hub.code === hoverHub;

        if (isSel) {
          const pulseR = (reduced ? 12 : 9 + Math.sin(t * 4) * 4) * dpr;
          ctx.beginPath();
          ctx.arc(hx, hy, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 90, 31, 0.24)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(hx, hy, (isSel ? 5.5 : isHov ? 4.8 : 3.5) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#FF5A1F' : '#6FD6FF';
        ctx.fill();

        // Label
        ctx.font = `700 ${Math.round(10.5 * dpr)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = isSel ? '#FFFFFF' : 'rgba(218, 229, 244, 0.86)';
        ctx.fillText(hub.code, hx + 8 * dpr, hy + 3.5 * dpr);
      });
    }

    rafId = requestAnimationFrame(draw);

    return {
      selectHub(code, destCode = null) {
        selectedHub = code;
        focusDest = destCode;
      },
      destroy() {
        cancelAnimationFrame(rafId);
      }
    };
  };

  /* ---- Dashboard 2D Charts ---- */
  AF.Charts2D = {
    drawTonnageChart(canvas, bookings) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(300, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(210, Math.floor((canvas.clientHeight || 220) * dpr));
      canvas.width = w;
      canvas.height = h;

      ctx.clearRect(0, 0, w, h);
      const pad = { l: 38 * dpr, r: 18 * dpr, t: 22 * dpr, b: 30 * dpr };
      const plotW = w - pad.l - pad.r;
      const plotH = h - pad.t - pad.b;

      const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const liveExtraTons = bookings.reduce((s, b) => s + Number(b.chargeableWeight || 0), 0) / 1000;
      const values = [42.5, 58.0, 51.4, 67.8, 74.2, 62.6, Math.round((48 + liveExtraTons) * 10) / 10];
      const maxVal = Math.max(...values, 85);

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const labelColor = isLight ? '#4A5D78' : '#8EA3BE';

      // Baseline rule only (no grid!)
      ctx.strokeStyle = isLight ? 'rgba(8,18,33,0.16)' : 'rgba(200,211,227,0.18)';
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t + plotH);
      ctx.lineTo(w - pad.r, pad.t + plotH);
      ctx.stroke();

      const step = plotW / labels.length;
      const barW = Math.min(34 * dpr, step * 0.48);

      // Bars
      const pts = [];
      values.forEach((v, i) => {
        const x = pad.l + step * i + (step - barW) * 0.5;
        const barH = (v / maxVal) * (plotH * 0.9);
        const y = pad.t + plotH - barH;
        pts.push([x + barW * 0.5, y]);

        const grad = ctx.createLinearGradient(0, y, 0, pad.t + plotH);
        grad.addColorStop(0, '#FF5A1F');
        grad.addColorStop(1, 'rgba(255, 90, 31, 0.22)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [6 * dpr, 6 * dpr, 0, 0]) : ctx.rect(x, y, barW, barH);
        ctx.fill();

        ctx.font = `600 ${Math.round(10 * dpr)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = labelColor;
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x + barW * 0.5, h - 10 * dpr);
        ctx.fillText(`${v}t`, x + barW * 0.5, y - 6 * dpr);
      });

      // Trend curve overlay
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#6FD6FF';
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      pts.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 3.5 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = '#6FD6FF';
        ctx.fill();
      });
    },

    drawMilestoneDonut(canvas, bookings) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(240, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(210, Math.floor((canvas.clientHeight || 220) * dpr));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);

      const groups = [
        { label: 'Airborne / Transit', count: 0, color: '#FF5A1F' },
        { label: 'Clearance / Final', count: 0, color: '#6FD6FF' },
        { label: 'Pre-Departure', count: 0, color: '#F5A623' },
        { label: 'Delivered', count: 0, color: '#22C58B' }
      ];

      bookings.forEach((b) => {
        if (b.status === 'Delivered') groups[3].count += 1;
        else if (b.status === 'Departed' || b.status === 'In Transit') groups[0].count += 1;
        else if (b.status === 'Arrived at Destination' || b.status === 'Customs Clearance' || b.status === 'Out for Delivery') groups[1].count += 1;
        else groups[2].count += 1;
      });

      const total = Math.max(1, bookings.length);
      const cx = w * 0.34;
      const cy = h * 0.5;
      const radius = Math.min(w * 0.24, h * 0.36);

      let startAngle = -Math.PI / 2;
      groups.forEach((g) => {
        const slice = (g.count / total) * Math.PI * 2;
        if (slice > 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, radius, startAngle, startAngle + slice - 0.04);
          ctx.strokeStyle = g.color;
          ctx.lineWidth = 16 * dpr;
          ctx.lineCap = 'round';
          ctx.stroke();
          startAngle += slice;
        }
      });

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      ctx.fillStyle = isLight ? '#081221' : '#F4F7FB';
      ctx.font = `800 ${Math.round(22 * dpr)}px "Syne", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(String(bookings.length), cx, cy + 5 * dpr);
      ctx.font = `600 ${Math.round(9 * dpr)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = isLight ? '#586C86' : '#8EA3BE';
      ctx.fillText('AWBs', cx, cy + 20 * dpr);

      // Legend on right
      groups.forEach((g, idx) => {
        const lx = w * 0.62;
        const ly = h * 0.28 + idx * 32 * dpr;
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(lx, ly, 5 * dpr, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.font = `600 ${Math.round(10.5 * dpr)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = isLight ? '#2D4059' : '#D5E0F0';
        ctx.fillText(`${g.label} (${g.count})`, lx + 12 * dpr, ly + 4 * dpr);
      });
    }
  };
})(window);
