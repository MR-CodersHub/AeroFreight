/* ==========================================================================
   AeroFreight — Native WebGL 3D ULD Container, Hold & Special Scenes
   Zero-allocation rAF loop with ResizeObserver & IntersectionObserver gating.
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function mat4SetPersp(out, fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect; out[5] = f;
    out[10] = (far + near) * nf; out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }
  function mat4SetIdent(out) {
    out.fill(0);
    out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
    return out;
  }
  function mat4MulInto(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let c = 0; c < 4; c += 1) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4 + 0] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      out[c * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      out[c * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      out[c * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }
    return out;
  }
  function mat4RotXInPlace(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7];
    const m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];
    m[4] = m4 * c + m8 * s; m[5] = m5 * c + m9 * s; m[6] = m6 * c + m10 * s; m[7] = m7 * c + m11 * s;
    m[8] = m8 * c - m4 * s; m[9] = m9 * c - m5 * s; m[10] = m10 * c - m6 * s; m[11] = m11 * c - m7 * s;
  }
  function mat4RotYInPlace(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3];
    const m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];
    m[0] = m0 * c - m8 * s; m[1] = m1 * c - m9 * s; m[2] = m2 * c - m10 * s; m[3] = m3 * c - m11 * s;
    m[8] = m0 * s + m8 * c; m[9] = m1 * s + m9 * c; m[10] = m2 * s + m10 * c; m[11] = m3 * s + m11 * c;
  }
  function mat4RotZInPlace(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3];
    const m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7];
    m[0] = m0 * c + m4 * s; m[1] = m1 * c + m5 * s; m[2] = m2 * c + m6 * s; m[3] = m3 * c + m7 * s;
    m[4] = m4 * c - m0 * s; m[5] = m5 * c - m1 * s; m[6] = m6 * c - m2 * s; m[7] = m7 * c - m3 * s;
  }

  function createLitProgram(gl) {
    const vs = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec3 aCol;
      uniform mat4 uMvp;
      uniform mat4 uModel;
      varying vec3 vN;
      varying vec3 vC;
      varying vec3 vW;
      void main() {
        vW = (uModel * vec4(aPos, 1.0)).xyz;
        mat3 nMat = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz);
        vN = nMat * aNorm;
        vC = aCol;
        gl_Position = uMvp * vec4(aPos, 1.0);
      }
    `;
    const fs = `
      precision mediump float;
      varying vec3 vN;
      varying vec3 vC;
      varying vec3 vW;
      void main() {
        vec3 N = normalize(vN);
        vec3 L = normalize(vec3(2.4, 3.2, 3.0));
        vec3 V = normalize(vec3(0.0, 0.6, 5.5) - vW);
        float d = max(dot(N, L), 0.0);
        vec3 H = normalize(L + V);
        float s = pow(max(dot(N, H), 0.0001), 36.0) * 0.65;
        float rim = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.0) * 0.42;
        vec3 c = vC * (0.30 + d * 0.82) + vec3(0.45, 0.85, 1.0) * rim + vec3(1.0, 0.78, 0.6) * s;
        gl_FragColor = vec4(c, 1.0);
      }
    `;
    const s1 = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(s1, vs); gl.compileShader(s1);
    if (!gl.getShaderParameter(s1, gl.COMPILE_STATUS)) return null;
    const s2 = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(s2, fs); gl.compileShader(s2);
    if (!gl.getShaderParameter(s2, gl.COMPILE_STATUS)) return null;
    const p = gl.createProgram();
    gl.attachShader(p, s1); gl.attachShader(p, s2); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  }

  function buildBox(pos, norm, col, idx, cx, cy, cz, sx, sy, sz, rgb) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const faces = [
      [[cx - hx, cy - hy, cz + hz], [cx + hx, cy - hy, cz + hz], [cx + hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz + hz], [0, 0, 1]],
      [[cx + hx, cy - hy, cz - hz], [cx - hx, cy - hy, cz - hz], [cx - hx, cy + hy, cz - hz], [cx + hx, cy + hy, cz - hz], [0, 0, -1]],
      [[cx - hx, cy + hy, cz + hz], [cx + hx, cy + hy, cz + hz], [cx + hx, cy + hy, cz - hz], [cx - hx, cy + hy, cz - hz], [0, 1, 0]],
      [[cx - hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz + hz], [cx - hx, cy - hy, cz + hz], [0, -1, 0]],
      [[cx + hx, cy - hy, cz + hz], [cx + hx, cy - hy, cz - hz], [cx + hx, cy + hy, cz - hz], [cx + hx, cy + hy, cz + hz], [1, 0, 0]],
      [[cx - hx, cy - hy, cz - hz], [cx - hx, cy - hy, cz + hz], [cx - hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz - hz], [-1, 0, 0]]
    ];
    faces.forEach((f) => {
      const base = pos.length / 3;
      for (let i = 0; i < 4; i += 1) {
        pos.push(f[i][0], f[i][1], f[i][2]);
        norm.push(f[4][0], f[4][1], f[4][2]);
        col.push(rgb[0], rgb[1], rgb[2]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  }

  function buildUldGeometry(variant) {
    const pos = [], norm = [], col = [], idx = [];
    const segs = 28;
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const rIn = 1.85, rOut = 1.98;
      const base = pos.length / 3;
      const pts = [
        [Math.cos(a0) * rIn, Math.sin(a0) * rIn, -1.15],
        [Math.cos(a0) * rOut, Math.sin(a0) * rOut, -1.15],
        [Math.cos(a1) * rOut, Math.sin(a1) * rOut, -1.15],
        [Math.cos(a1) * rIn, Math.sin(a1) * rIn, -1.15]
      ];
      pts.forEach((p) => {
        pos.push(p[0], p[1], p[2]);
        norm.push(0, 0, 1);
        col.push(0.16, 0.28, 0.46);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    buildBox(pos, norm, col, idx, 0, -0.78, 0, 2.25, 0.08, 1.65, [0.76, 0.82, 0.90]);

    if (variant === 'ld3') {
      buildBox(pos, norm, col, idx, -0.18, 0.02, 0, 1.55, 1.48, 1.48, [0.78, 0.84, 0.91]);
      buildBox(pos, norm, col, idx, 0.62, 0.25, 0, 0.42, 1.02, 1.48, [0.72, 0.78, 0.86]);
      buildBox(pos, norm, col, idx, -0.18, 0.02, 0.75, 1.15, 0.14, 0.04, [1.0, 0.36, 0.12]);
      buildBox(pos, norm, col, idx, -0.18, 0.50, 0.75, 0.85, 0.08, 0.03, [0.09, 0.20, 0.38]);
    } else if (variant === 'pharma') {
      buildBox(pos, norm, col, idx, 0, 0.08, 0, 2.05, 1.62, 1.48, [0.92, 0.96, 1.0]);
      buildBox(pos, norm, col, idx, -0.78, 0.10, 0.76, 0.36, 1.25, 0.05, [0.09, 0.20, 0.38]);
      buildBox(pos, norm, col, idx, -0.78, 0.48, 0.79, 0.22, 0.16, 0.04, [0.43, 0.84, 1.0]);
      buildBox(pos, norm, col, idx, 0.15, -0.45, 0.75, 1.45, 0.12, 0.04, [1.0, 0.36, 0.12]);
    } else {
      buildBox(pos, norm, col, idx, -0.45, -0.18, -0.22, 1.05, 1.08, 1.02, [0.16, 0.30, 0.50]);
      buildBox(pos, norm, col, idx, 0.55, -0.28, 0.12, 0.82, 0.88, 1.15, [0.72, 0.79, 0.88]);
      buildBox(pos, norm, col, idx, 0.08, 0.54, -0.05, 1.45, 0.42, 0.88, [0.85, 0.89, 0.95]);
      buildBox(pos, norm, col, idx, -0.45, -0.18, -0.22, 1.08, 0.05, 1.06, [1.0, 0.36, 0.12]);
      buildBox(pos, norm, col, idx, 0.08, 0.54, -0.05, 0.06, 0.45, 0.92, [1.0, 0.36, 0.12]);
    }

    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }

  function buildTurbineGeometry() {
    const pos = [], norm = [], col = [], idx = [];
    const ringSegs = 32;
    for (let i = 0; i < ringSegs; i += 1) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      const rIn = 1.48, rOut = 1.72;
      const base = pos.length / 3;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      [
        [c0 * rIn, s0 * rIn, 0.35],
        [c0 * rOut, s0 * rOut, 0.10],
        [c1 * rOut, s1 * rOut, 0.10],
        [c1 * rIn, s1 * rIn, 0.35]
      ].forEach((p) => {
        pos.push(p[0], p[1], p[2]);
        norm.push(0, 0, 1);
        col.push(0.75, 0.82, 0.90);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const blades = 18;
    for (let i = 0; i < blades; i += 1) {
      const a = (i / blades) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const px = -dy * 0.11, py = dx * 0.11;
      const base = pos.length / 3;
      const isHighlight = i % 6 === 0;
      const rgb = isHighlight ? [1.0, 0.36, 0.12] : [0.22, 0.34, 0.50];
      const verts = [
        [dx * 0.25 - px, dy * 0.25 - py, 0.18],
        [dx * 0.25 + px, dy * 0.25 + py, -0.05],
        [dx * 1.44 + px * 1.3, dy * 1.44 + py * 1.3, -0.14],
        [dx * 1.44 - px * 1.3, dy * 1.44 - py * 1.3, 0.14]
      ];
      verts.forEach((v) => {
        pos.push(v[0], v[1], v[2]);
        norm.push(px * 4, py * 4, 0.8);
        col.push(rgb[0], rgb[1], rgb[2]);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    buildBox(pos, norm, col, idx, 0, 0, 0.22, 0.48, 0.48, 0.45, [0.10, 0.18, 0.34]);
    buildBox(pos, norm, col, idx, 0, 0, 0.44, 0.24, 0.24, 0.18, [1.0, 0.36, 0.12]);
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }

  function buildRadar404Geometry() {
    const pos = [], norm = [], col = [], idx = [];
    [0, -1.6, -3.2].forEach((zPos, rIdx) => {
      const segs = 28;
      const rad = 1.45 - rIdx * 0.18;
      const rgb = rIdx === 0 ? [1.0, 0.36, 0.12] : [0.43, 0.84, 1.0];
      for (let i = 0; i < segs; i += 1) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 0.72) / segs) * Math.PI * 2;
        const base = pos.length / 3;
        [
          [Math.cos(a0) * rad, Math.sin(a0) * rad, zPos],
          [Math.cos(a0) * (rad + 0.06), Math.sin(a0) * (rad + 0.06), zPos],
          [Math.cos(a1) * (rad + 0.06), Math.sin(a1) * (rad + 0.06), zPos],
          [Math.cos(a1) * rad, Math.sin(a1) * rad, zPos]
        ].forEach((v) => {
          pos.push(v[0], v[1], v[2]);
          norm.push(0, 0, 1);
          col.push(rgb[0], rgb[1], rgb[2]);
        });
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    });
    buildBox(pos, norm, col, idx, 0, 0, 0.2, 0.24, 0.22, 1.65, [0.92, 0.95, 0.99]);
    buildBox(pos, norm, col, idx, 0, -0.02, -0.1, 1.85, 0.05, 0.38, [0.80, 0.86, 0.94]);
    buildBox(pos, norm, col, idx, 0, 0.22, -0.62, 0.06, 0.42, 0.28, [1.0, 0.36, 0.12]);
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }

  function mountFallback2D(canvas, kind) {
    let target = canvas;
    let ctx = target.getContext('2d');
    if (!ctx && canvas.parentNode) {
      target = canvas.cloneNode(false);
      canvas.parentNode.replaceChild(target, canvas);
      ctx = target.getContext('2d');
    }
    if (!ctx) return { setVariant() {}, destroy() {} };
    let variant = 'ld3';
    const host = target.parentElement || target;

    function paint() {
      const cw = Math.max(200, Math.round(host.clientWidth || 300));
      const ch = Math.max(200, Math.round(host.clientHeight || 200));
      const dpr = Math.min(1.5, global.devicePixelRatio || 1);
      target.width = Math.floor(cw * dpr);
      target.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const cx = cw * 0.5;
      const cy = ch * (kind === 'uld' ? 0.43 : 0.48);
      const scale = Math.min(cw, ch) * 0.24;

      ctx.strokeStyle = 'rgba(111, 214, 255, 0.28)';
      ctx.lineWidth = Math.max(3, scale * 0.09);
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.38, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = variant === 'pharma' ? '#e8f1fb' : variant === 'pmc' ? '#1c3c6b' : '#c6d6ea';
      ctx.fillRect(cx - scale * 0.72, cy - scale * 0.52, scale * 1.44, scale * 1.05);
      ctx.fillStyle = '#ff5a1f';
      ctx.fillRect(cx - scale * 0.54, cy + scale * 0.08, scale * 1.08, scale * 0.14);
      ctx.fillStyle = '#0e2242';
      ctx.fillRect(cx - scale * 0.54, cy - scale * 0.28, scale * 0.85, scale * 0.12);
    }

    paint();
    const ro = 'ResizeObserver' in global ? new ResizeObserver(paint) : null;
    if (ro) ro.observe(host);

    return {
      setVariant(v) {
        variant = v;
        paint();
      },
      destroy() {
        if (ro) ro.disconnect();
      }
    };
  }

  function mountScene(canvas, kind) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true })
      || canvas.getContext('experimental-webgl', { antialias: true, alpha: true });
    if (!gl) return mountFallback2D(canvas, kind);
    const reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prog = createLitProgram(gl);
    if (!prog) return mountFallback2D(canvas, kind);

    const locs = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aCol: gl.getAttribLocation(prog, 'aCol'),
      uMvp: gl.getUniformLocation(prog, 'uMvp'),
      uModel: gl.getUniformLocation(prog, 'uModel')
    };

    let variant = 'ld3';
    let geom =
      kind === 'turbine' ? buildTurbineGeometry() :
      kind === 'radar404' ? buildRadar404Geometry() :
      buildUldGeometry(variant);

    const bPos = gl.createBuffer();
    const bNorm = gl.createBuffer();
    const bCol = gl.createBuffer();
    const bIdx = gl.createBuffer();

    function uploadMesh(g) {
      geom = g;
      gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferData(gl.ARRAY_BUFFER, g.pos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNorm); gl.bufferData(gl.ARRAY_BUFFER, g.norm, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bCol); gl.bufferData(gl.ARRAY_BUFFER, g.col, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
    }
    uploadMesh(geom);

    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.DEPTH_TEST);

    const proj = new Float32Array(16);
    const view = new Float32Array(16);
    const model = new Float32Array(16);
    const mv = new Float32Array(16);
    const mvp = new Float32Array(16);

    let rotY = -0.55;
    let rotX = 0.28;
    let dragging = false;
    let lx = 0, ly = 0;
    let isVisible = true;
    let needsSingleRender = true;
    let raf = 0;
    let lastNow = performance.now();
    const startT = lastNow;

    const host = canvas.parentElement || canvas;
    let lastHostW = 0;
    let lastHostH = 0;
    let ready = false;

    let contextLost = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      contextLost = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      mountScene(canvas, kind);
    });

    function updateSize() {
      const cw = Math.round(host.clientWidth || 300);
      const ch = Math.round(host.clientHeight || 200);
      if (cw === lastHostW && ch === lastHostH && canvas.width > 0) return;
      lastHostW = cw;
      lastHostH = ch;

      const dpr = Math.min(1.5, global.devicePixelRatio || 1);
      const w = Math.max(200, Math.floor(cw * dpr));
      const h = Math.max(200, Math.floor(ch * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      needsSingleRender = true;
      if (ready && !contextLost) {
        renderFrame(performance.now());
        if (reduced && isVisible) needsSingleRender = false;
      }
    }

    updateSize();
    if ('ResizeObserver' in global) {
      const ro = new ResizeObserver(updateSize);
      ro.observe(host);
    } else {
      global.addEventListener('resize', updateSize, { passive: true });
    }

    function renderFrame(now) {
      if (contextLost || (gl.isContextLost && gl.isContextLost())) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      const t = (now - startT) * 0.001;

      if (!dragging && !reduced && kind === 'uld') rotY += 0.35 * dt;

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const aspect = canvas.width / Math.max(1, canvas.height);
      mat4SetPersp(proj, (40 * Math.PI) / 180, aspect, 0.1, 30);

      const camZ = aspect < 0.9 ? -7.25 : aspect < 1.15 ? -6.1 : -5.2;
      const camY = kind === 'uld' ? (aspect < 0.95 ? 0.36 : aspect < 1.25 ? 0.22 : 0.14) : 0;

      mat4SetIdent(view);
      view[13] = camY;
      view[14] = camZ;
      mat4RotXInPlace(view, rotX);
      mat4RotYInPlace(view, rotY);

      mat4SetIdent(model);
      if (kind === 'turbine' && !reduced) mat4RotZInPlace(model, t * 1.15);
      else if (kind === 'radar404' && !reduced) mat4RotZInPlace(model, Math.sin(t * 0.9) * 0.24);

      mat4MulInto(mv, view, model);
      mat4MulInto(mvp, proj, mv);

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.enableVertexAttribArray(locs.aPos); gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNorm); gl.enableVertexAttribArray(locs.aNorm); gl.vertexAttribPointer(locs.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bCol); gl.enableVertexAttribArray(locs.aCol); gl.vertexAttribPointer(locs.aCol, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx);

      gl.uniformMatrix4fv(locs.uMvp, false, mvp);
      gl.uniformMatrix4fv(locs.uModel, false, model);
      gl.drawElements(gl.TRIANGLES, geom.idx.length, gl.UNSIGNED_SHORT, 0);
    }

    function loop(now) {
      raf = 0;
      if (!isVisible || document.hidden || contextLost) return;
      renderFrame(now);
      if (!reduced) raf = requestAnimationFrame(loop);
    }

    function syncLoop() {
      if (isVisible && !document.hidden && !contextLost) {
        if (reduced) {
          if (needsSingleRender) {
            needsSingleRender = false;
            renderFrame(performance.now());
          }
        } else {
          renderFrame(performance.now());
          if (!raf) {
            lastNow = performance.now();
            raf = requestAnimationFrame(loop);
          }
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
    global.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.01;
      rotX = Math.max(-0.9, Math.min(0.9, rotX + (e.clientY - ly) * 0.008));
      lx = e.clientX; ly = e.clientY;
      if (reduced) renderFrame(performance.now());
    }, { passive: true });
    global.addEventListener('pointerup', () => { dragging = false; }, { passive: true });
    global.addEventListener('pointercancel', () => { dragging = false; }, { passive: true });

    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver((entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncLoop();
      }, { rootMargin: '240px 0px' });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', syncLoop);

    ready = true;
    renderFrame(performance.now());
    syncLoop();

    return {
      setVariant(nextVar) {
        if (kind !== 'uld') return;
        variant = nextVar;
        uploadMesh(buildUldGeometry(variant));
        if (reduced) renderFrame(performance.now());
      },
      destroy() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      }
    };
  }

  AF.WebGLCargoULD = (canvas) => mountScene(canvas, 'uld');
  AF.WebGLTurbine = (canvas) => mountScene(canvas, 'turbine');
  AF.WebGLRadar404 = (canvas) => mountScene(canvas, 'radar404');
})(window);
