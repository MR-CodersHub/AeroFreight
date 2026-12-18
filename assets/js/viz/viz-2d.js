/* ==========================================================================
   AeroFreight — Creative 2D Canvas Visualizations
   1. Interactive Global Great-Circle Cargo Network Map (Offscreen Layer Cached)
   2. High-DPI Operations Tonnage & Milestone Distribution Charts
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  const CONTINENTS = [
    [[-168,66],[-155,71],[-132,70],[-96,70],[-78,63],[-63,46],[-75,35],[-81,25],[-96,26],[-105,20],[-84,10],[-78,8],[-88,16],[-106,23],[-117,32],[-125,48],[-138,59],[-162,56]],
    [[-79,9],[-68,11],[-50,1],[-35,-6],[-39,-20],[-52,-33],[-66,-44],[-68,-55],[-74,-48],[-71,-30],[-72,-18],[-81,-5]],
    [[-9,36],[-9,43],[-2,43],[3,51],[9,55],[5,61],[18,69],[30,70],[42,67],[52,55],[40,47],[28,41],[20,39],[12,42],[4,43],[-5,36]],
    [[-17,15],[-6,35],[10,37],[32,31],[43,12],[51,11],[41,-3],[35,-24],[20,-35],[14,-22],[9,4],[-8,5],[-17,14]],
    [[28,41],[42,43],[55,55],[75,68],[115,72],[152,68],[172,64],[162,56],[142,53],[132,43],[121,39],[122,30],[109,20],[104,2],[98,16],[89,22],[80,10],[72,20],[62,25],[56,24],[45,13],[36,30]],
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
    const clampedLat = Math.max(-62, Math.min(76, lat));
    const y = ((82 - clampedLat) / 146) * h;
    return [x, y];
  }

  AF.RouteMap2D = function (canvas, options = {}) {
    if (!canvas || !AF.Store) return null;
    const ctx = canvas.getContext('2d');
    const reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hubs = AF.Store.HUBS;
    const palette = Object.assign(
      {
        glowInner: 'rgba(32, 76, 138, 0.36)',
        glowOuter: 'rgba(5, 10, 20, 0.0)',
        landFill: 'rgba(22, 46, 84, 0.72)',
        landStroke: 'rgba(111, 214, 255, 0.22)',
        laneActive: 'rgba(255, 90, 31, 0.85)',
        laneIdle: 'rgba(111, 214, 255, 0.24)',
        dotActive: '#FF5A1F',
        dotIdle: '#6FD6FF',
        labelActive: '#FFFFFF',
        labelIdle: 'rgba(218, 229, 244, 0.86)',
        pulseActive: '#FF7847',
        pulseIdle: '#6FD6FF',
        ringHalo: 'rgba(255, 90, 31, 0.24)',
        fontFamily: '"JetBrains Mono", monospace'
      },
      options.palette || {}
    );

    // Offscreen cache for static continents, background glow, static arcs & hub labels
    const staticCanvas = document.createElement('canvas');
    const staticCtx = staticCanvas.getContext('2d');

    let selectedHub = options.initialHub || 'ANC';
    let focusDest = options.focusDest || null;
    let hoverHub = null;
    let rafId = 0;
    let isVisible = true;
    let dpr = Math.min(1.5, global.devicePixelRatio || 1);
    let cw = 600, ch = 360;
    let staticDirty = true;
    let cachedCoords = [];
    let cachedLanes = [];
    let canvasRect = null;

    const host = canvas.parentElement || canvas;
    let lastHostW = 0;
    let lastHostH = 0;
    let ready = false;

    function updateSize() {
      const rectW = Math.round(host.clientWidth || 600);
      const rectH = Math.round(host.clientHeight || 360);
      if (rectW === lastHostW && rectH === lastHostH && canvas.width > 0) return;
      lastHostW = rectW;
      lastHostH = rectH;

      dpr = Math.min(1.5, global.devicePixelRatio || 1);
      cw = Math.max(320, Math.floor(rectW * dpr));
      ch = Math.max(260, Math.floor(rectH * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        staticCanvas.width = cw;
        staticCanvas.height = ch;
      }
      canvasRect = canvas.getBoundingClientRect();
      staticDirty = true;
      if (ready && isVisible) renderFrame(performance.now());
    }

    function rebuildStaticLayer() {
      staticDirty = false;
      const w = cw, h = ch;
      staticCtx.clearRect(0, 0, w, h);

      const bgGrad = staticCtx.createRadialGradient(w * 0.52, h * 0.42, 10, w * 0.52, h * 0.42, w * 0.65);
      bgGrad.addColorStop(0, palette.glowInner);
      bgGrad.addColorStop(1, palette.glowOuter);
      staticCtx.fillStyle = bgGrad;
      staticCtx.fillRect(0, 0, w, h);

      // Continents
      CONTINENTS.forEach((poly) => {
        staticCtx.beginPath();
        poly.forEach(([lon, lat], i) => {
          const [x, y] = projectLonLat(lon, lat, w, h);
          if (i === 0) staticCtx.moveTo(x, y);
          else staticCtx.lineTo(x, y);
        });
        staticCtx.closePath();
        staticCtx.fillStyle = palette.landFill;
        staticCtx.fill();
        staticCtx.strokeStyle = palette.landStroke;
        staticCtx.lineWidth = 1.1 * dpr;
        staticCtx.stroke();
      });

      // Cache projected hub coordinates
      const hubPosMap = new Map();
      cachedCoords = hubs.map((hub) => {
        const [hx, hy] = projectLonLat(hub.lon, hub.lat, w, h);
        hubPosMap.set(hub.code, [hx, hy]);
        return { hub, hx, hy };
      });

      // Draw & cache great-circle arcs
      const lanes = focusDest ? [...NETWORK_LANES, [selectedHub, focusDest]] : NETWORK_LANES;
      cachedLanes = lanes.map(([codeA, codeB], idx) => {
        const [x1, y1] = hubPosMap.get(codeA) || projectLonLat(AF.Store.getHub(codeA).lon, AF.Store.getHub(codeA).lat, w, h);
        const [x2, y2] = hubPosMap.get(codeB) || projectLonLat(AF.Store.getHub(codeB).lon, AF.Store.getHub(codeB).lat, w, h);
        const isFocused = focusDest
          ? (codeA === selectedHub && codeB === focusDest) || (codeB === selectedHub && codeA === focusDest)
          : (codeA === selectedHub || codeB === selectedHub);

        const mx = (x1 + x2) * 0.5;
        const arcLift = Math.min(h * 0.24, Math.hypot(x2 - x1, y2 - y1) * 0.24);
        const my = (y1 + y2) * 0.5 - arcLift;

        staticCtx.beginPath();
        staticCtx.moveTo(x1, y1);
        staticCtx.quadraticCurveTo(mx, my, x2, y2);
        staticCtx.strokeStyle = isFocused ? palette.laneActive : palette.laneIdle;
        staticCtx.lineWidth = (isFocused ? 2.2 : 1.05) * dpr;
        staticCtx.stroke();

        return { x1, y1, mx, my, x2, y2, isFocused, idx };
      });

      // Hub dots & labels
      staticCtx.font = `700 ${Math.round(10.5 * dpr)}px ${palette.fontFamily}`;
      cachedCoords.forEach(({ hub, hx, hy }) => {
        const isSel = hub.code === selectedHub || hub.code === focusDest;
        const isHov = hub.code === hoverHub;
        staticCtx.beginPath();
        staticCtx.arc(hx, hy, (isSel ? 5.5 : isHov ? 4.8 : 3.5) * dpr, 0, Math.PI * 2);
        staticCtx.fillStyle = isSel ? palette.dotActive : palette.dotIdle;
        staticCtx.fill();
        staticCtx.fillStyle = isSel ? palette.labelActive : palette.labelIdle;
        if (options.preventLabelOverlap && hub.code === 'LHR') {
          staticCtx.textAlign = 'right';
          staticCtx.fillText(hub.code, hx - 7 * dpr, hy - 5 * dpr);
          staticCtx.textAlign = 'left';
        } else if (options.preventLabelOverlap && hub.code === 'FRA') {
          staticCtx.fillText(hub.code, hx + 8 * dpr, hy + 9 * dpr);
        } else {
          staticCtx.fillText(hub.code, hx + 8 * dpr, hy + 3.5 * dpr);
        }
      });
    }

    function getHubFromPointer(clientX, clientY) {
      const rect = canvasRect || canvas.getBoundingClientRect();
      const px = (clientX - rect.left) * dpr;
      const py = (clientY - rect.top) * dpr;
      let hit = null;
      let best = 24 * dpr;
      for (let i = 0; i < cachedCoords.length; i += 1) {
        const c = cachedCoords[i];
        const dist = Math.hypot(px - c.hx, py - c.hy);
        if (dist < best) {
          best = dist;
          hit = c.hub.code;
        }
      }
      return hit;
    }

    canvas.addEventListener('pointermove', (e) => {
      const nextHov = getHubFromPointer(e.clientX, e.clientY);
      if (nextHov !== hoverHub) {
        hoverHub = nextHov;
        canvas.style.cursor = hoverHub ? 'pointer' : 'default';
        staticDirty = true;
      }
    }, { passive: true });

    canvas.addEventListener('click', (e) => {
      const clicked = getHubFromPointer(e.clientX, e.clientY);
      if (clicked) {
        selectedHub = clicked;
        staticDirty = true;
        if (typeof options.onSelectHub === 'function') {
          options.onSelectHub(AF.Store.getHub(clicked));
        }
        if (reduced) renderFrame(performance.now());
      }
    });

    updateSize();
    if ('ResizeObserver' in global) {
      const ro = new ResizeObserver(updateSize);
      ro.observe(host);
    } else {
      global.addEventListener('resize', updateSize, { passive: true });
    }
    global.addEventListener('scroll', () => {
      canvasRect = canvas.getBoundingClientRect();
    }, { passive: true });

    const startT = performance.now();

    function renderFrame(now) {
      if (staticDirty) rebuildStaticLayer();
      const t = (now - startT) * 0.001;

      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(staticCanvas, 0, 0);

      // Moving cargo pulses (minimal per-frame cost)
      if (!reduced) {
        for (let i = 0; i < cachedLanes.length; i += 1) {
          const l = cachedLanes[i];
          if (!l.isFocused && i % 2 !== 0) continue;
          const prog = (t * (l.isFocused ? 0.34 : 0.18) + l.idx * 0.17) % 1;
          const inv = 1 - prog;
          const fx = inv * inv * l.x1 + 2 * inv * prog * l.mx + prog * prog * l.x2;
          const fy = inv * inv * l.y1 + 2 * inv * prog * l.my + prog * prog * l.y2;

          ctx.beginPath();
          ctx.arc(fx, fy, (l.isFocused ? 3.8 : 2.3) * dpr, 0, Math.PI * 2);
          ctx.fillStyle = l.isFocused ? palette.pulseActive : palette.pulseIdle;
          ctx.fill();
        }
      }

      // Active hub ring glow
      for (let i = 0; i < cachedCoords.length; i += 1) {
        const c = cachedCoords[i];
        if (c.hub.code === selectedHub || c.hub.code === focusDest) {
          const pulseR = (reduced ? 12 : 9 + Math.sin(t * 4) * 4) * dpr;
          ctx.beginPath();
          ctx.arc(c.hx, c.hy, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = palette.ringHalo;
          ctx.fill();
        }
      }
    }

    function loop(now) {
      rafId = 0;
      if (!isVisible || document.hidden) return;
      renderFrame(now);
      if (!reduced) rafId = requestAnimationFrame(loop);
    }

    function syncLoop() {
      if (isVisible && !document.hidden) {
        if (reduced) {
          renderFrame(performance.now());
        } else if (!rafId) {
          rafId = requestAnimationFrame(loop);
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver((entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncLoop();
      });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', syncLoop);

    ready = true;
    syncLoop();

    return {
      selectHub(code, destCode = null) {
        selectedHub = code;
        focusDest = destCode;
        staticDirty = true;
        if (reduced || !isVisible) renderFrame(performance.now());
      },
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
  };

  /* ---- Dashboard 2D Charts ---- */
  let lastTonnageArgs = null;
  let lastDonutArgs = null;
  if (typeof MutationObserver !== 'undefined') {
    const redrawCharts = () => {
      if (lastTonnageArgs) AF.Charts2D.drawTonnageChart(lastTonnageArgs[0], lastTonnageArgs[1]);
      if (lastDonutArgs) AF.Charts2D.drawMilestoneDonut(lastDonutArgs[0], lastDonutArgs[1]);
    };
    global.addEventListener('af-theme-change', redrawCharts);
    new MutationObserver(redrawCharts).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  AF.Charts2D = {
    drawTonnageChart(canvas, bookings) {
      if (!canvas) return;
      lastTonnageArgs = [canvas, bookings];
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

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const isEditorial = document.body.classList.contains('af-editorial-page') || document.body.classList.contains('af-home-editorial');
      const isLight = !isDark && (isEditorial || document.documentElement.getAttribute('data-theme') === 'light');
      const labelColor = isLight ? '#4C5B69' : '#B8CDE2';

      ctx.strokeStyle = isLight ? 'rgba(16, 44, 70, 0.16)' : 'rgba(140, 207, 240, 0.22)';
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t + plotH);
      ctx.lineTo(w - pad.r, pad.t + plotH);
      ctx.stroke();

      const step = plotW / labels.length;
      const barW = Math.min(34 * dpr, step * 0.48);

      const pts = [];
      values.forEach((v, i) => {
        const x = pad.l + step * i + (step - barW) * 0.5;
        const barH = (v / maxVal) * (plotH * 0.9);
        const y = pad.t + plotH - barH;
        pts.push([x + barW * 0.5, y]);

        const grad = ctx.createLinearGradient(0, y, 0, pad.t + plotH);
        grad.addColorStop(0, isLight ? '#1769AA' : '#58BDE8');
        grad.addColorStop(1, isLight ? 'rgba(23, 105, 170, 0.18)' : 'rgba(88, 189, 232, 0.2)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [3 * dpr, 3 * dpr, 0, 0]) : ctx.rect(x, y, barW, barH);
        ctx.fill();

        ctx.font = `600 ${Math.round(10 * dpr)}px "IBM Plex Mono", "JetBrains Mono", monospace`;
        ctx.fillStyle = isLight ? '#102C46' : '#E8F2FC';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x + barW * 0.5, h - 10 * dpr);
        ctx.fillText(`${v}t`, x + barW * 0.5, y - 6 * dpr);
      });

      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = isLight ? '#F28C38' : '#FFA85E';
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      pts.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 3.5 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? '#F28C38' : '#FFA85E';
        ctx.fill();
      });
    },

    drawMilestoneDonut(canvas, bookings) {
      if (!canvas) return;
      lastDonutArgs = [canvas, bookings];
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(240, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(210, Math.floor((canvas.clientHeight || 220) * dpr));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const isEditorial = document.body.classList.contains('af-editorial-page') || document.body.classList.contains('af-home-editorial');
      const isLight = !isDark && (isEditorial || document.documentElement.getAttribute('data-theme') === 'light');
      const groups = [
        { label: 'Airborne / Transit', count: 0, color: isLight ? '#F28C38' : '#FFA85E' },
        { label: 'Clearance / Final', count: 0, color: isLight ? '#1769AA' : '#6FD6FF' },
        { label: 'Pre-Departure', count: 0, color: isLight ? '#4C8DC2' : '#F5C451' },
        { label: 'Delivered', count: 0, color: isLight ? '#156150' : '#5ED3A8' }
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

      ctx.fillStyle = isLight ? '#102C46' : '#F0F6FC';
      ctx.font = `800 ${Math.round(24 * dpr)}px "${isEditorial ? 'Barlow Condensed' : 'Syne'}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(String(bookings.length), cx, cy + 5 * dpr);
      ctx.font = `600 ${Math.round(9 * dpr)}px "IBM Plex Mono", "JetBrains Mono", monospace`;
      ctx.fillStyle = isLight ? '#4C5B69' : '#9BB4CC';
      ctx.fillText('AWBs', cx, cy + 20 * dpr);

      groups.forEach((g, idx) => {
        const lx = w * 0.62;
        const ly = h * 0.28 + idx * 32 * dpr;
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(lx, ly, 5 * dpr, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.font = `600 ${Math.round(10.5 * dpr)}px "${isEditorial ? 'Manrope' : 'Plus Jakarta Sans'}", sans-serif`;
        ctx.fillStyle = isLight ? '#202B35' : '#DFECF8';
        ctx.fillText(`${g.label} (${g.count})`, lx + 12 * dpr, ly + 4 * dpr);
      });
    }
  };
})(window);
