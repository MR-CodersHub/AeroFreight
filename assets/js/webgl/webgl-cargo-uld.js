/* ==========================================================================
   AeroFreight — Native WebGL 3D ULD Container, Hold & Special Scenes
   Supports:
   1. Interactive 3D ULD Aviation Containers (LD3 / PMC Pallet / Pharma Active)
   2. 404 Off-Radar Spatial Waypoint Corridor Aircraft
   3. Maintenance Hangar High-Bypass Jet Turbine Rotor Diagnostic Scene
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  function mat4Persp(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c += 1) {
      for (let r = 0; r < 4; r += 1) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function mat4Ident() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  function mat4Trans(m, x, y, z) {
    const t = mat4Ident();
    t[12] = x; t[13] = y; t[14] = z;
    return mat4Mul(m, t);
  }
  function mat4RotX(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return mat4Mul(m, new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]));
  }
  function mat4RotY(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return mat4Mul(m, new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]));
  }
  function mat4RotZ(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return mat4Mul(m, new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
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
        vN = mat3(uModel) * aNorm;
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
        float s = pow(max(dot(N, H), 0.0), 36.0) * 0.65;
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.42;
        vec3 c = vC * (0.30 + d * 0.82) + vec3(0.45, 0.85, 1.0) * rim + vec3(1.0, 0.78, 0.6) * s;
        gl_FragColor = vec4(c, 1.0);
      }
    `;
    const s1 = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(s1, vs); gl.compileShader(s1);
    const s2 = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(s2, fs); gl.compileShader(s2);
    const p = gl.createProgram();
    gl.attachShader(p, s1); gl.attachShader(p, s2); gl.linkProgram(p);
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

  /* ---- 1. Interactive ULD Container Mesh ---- */
  function buildUldGeometry(variant) {
    const pos = [], norm = [], col = [], idx = [];
    // Fuselage ring frame behind ULD
    const segs = 32;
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

    // Aluminum base pallet deck
    buildBox(pos, norm, col, idx, 0, -0.78, 0, 2.25, 0.08, 1.65, [0.76, 0.82, 0.90]);

    if (variant === 'ld3') {
      // Contoured LD3 Body + angled lower chamfer wing
      buildBox(pos, norm, col, idx, -0.18, 0.02, 0, 1.55, 1.48, 1.48, [0.78, 0.84, 0.91]);
      buildBox(pos, norm, col, idx, 0.62, 0.25, 0, 0.42, 1.02, 1.48, [0.72, 0.78, 0.86]);
      // Signal Orange security door strip
      buildBox(pos, norm, col, idx, -0.18, 0.02, 0.75, 1.15, 0.14, 0.04, [1.0, 0.36, 0.12]);
      buildBox(pos, norm, col, idx, -0.18, 0.50, 0.75, 0.85, 0.08, 0.03, [0.09, 0.20, 0.38]);
    } else if (variant === 'pharma') {
      // Active Pharma Thermal Envirotainer
      buildBox(pos, norm, col, idx, 0, 0.08, 0, 2.05, 1.62, 1.48, [0.92, 0.96, 1.0]);
      buildBox(pos, norm, col, idx, -0.78, 0.10, 0.76, 0.36, 1.25, 0.05, [0.09, 0.20, 0.38]); // Compressor bay
      buildBox(pos, norm, col, idx, -0.78, 0.48, 0.79, 0.22, 0.16, 0.04, [0.43, 0.84, 1.0]);  // Ice-blue temp telemetry screen
      buildBox(pos, norm, col, idx, 0.15, -0.45, 0.75, 1.45, 0.12, 0.04, [1.0, 0.36, 0.12]);  // Active seal band
    } else {
      // PMC Main-Deck Pallet Stack with precision cargo blocks & orange tension straps
      buildBox(pos, norm, col, idx, -0.45, -0.18, -0.22, 1.05, 1.08, 1.02, [0.16, 0.30, 0.50]);
      buildBox(pos, norm, col, idx, 0.55, -0.28, 0.12, 0.82, 0.88, 1.15, [0.72, 0.79, 0.88]);
      buildBox(pos, norm, col, idx, 0.08, 0.54, -0.05, 1.45, 0.42, 0.88, [0.85, 0.89, 0.95]);
      // Orange restraint straps
      buildBox(pos, norm, col, idx, -0.45, -0.18, -0.22, 1.08, 0.05, 1.06, [1.0, 0.36, 0.12]);
      buildBox(pos, norm, col, idx, 0.08, 0.54, -0.05, 0.06, 0.45, 0.92, [1.0, 0.36, 0.12]);
    }

    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }

  /* ---- 2. Maintenance Turbine Rotor Assembly ---- */
  function buildTurbineGeometry() {
    const pos = [], norm = [], col = [], idx = [];
    // Titanium nacelle outer ring
    const ringSegs = 36;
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
    // 18 Swept Titanium Fan Blades + Orange Accent Spinner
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
    // Central Spinner Cone
    buildBox(pos, norm, col, idx, 0, 0, 0.22, 0.48, 0.48, 0.45, [0.10, 0.18, 0.34]);
    buildBox(pos, norm, col, idx, 0, 0, 0.44, 0.24, 0.24, 0.18, [1.0, 0.36, 0.12]);
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }

  /* ---- 3. 404 Off-Radar Waypoint Rings + Banking Aircraft ---- */
  function buildRadar404Geometry() {
    const pos = [], norm = [], col = [], idx = [];
    // 3 Illuminated Orbital Waypoint Rings
    [0, -1.6, -3.2].forEach((zPos, rIdx) => {
      const segs = 28;
      const rad = 1.45 - rIdx * 0.18;
      const rgb = rIdx === 0 ? [1.0, 0.36, 0.12] : [0.43, 0.84, 1.0];
      for (let i = 0; i < segs; i += 1) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 0.72) / segs) * Math.PI * 2; // Dashed ring segments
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
    // Sleek Miniature Swept Freighter Silhouette inside Corridor
    buildBox(pos, norm, col, idx, 0, 0, 0.2, 0.24, 0.22, 1.65, [0.92, 0.95, 0.99]);
    buildBox(pos, norm, col, idx, 0, -0.02, -0.1, 1.85, 0.05, 0.38, [0.80, 0.86, 0.94]);
    buildBox(pos, norm, col, idx, 0, 0.22, -0.62, 0.06, 0.42, 0.28, [1.0, 0.36, 0.12]);
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), idx: new Uint16Array(idx) };
  }

  function mountScene(canvas, kind) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) return null;
    const reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prog = createLitProgram(gl);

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

    let rotY = -0.55;
    let rotX = 0.28;
    let dragging = false;
    let lx = 0, ly = 0;

    canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
    global.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.01;
      rotX = Math.max(-0.9, Math.min(0.9, rotX + (e.clientY - ly) * 0.008));
      lx = e.clientX; ly = e.clientY;
    });
    global.addEventListener('pointerup', () => { dragging = false; });

    const startT = performance.now();
    let raf = 0;

    function render(now) {
      raf = requestAnimationFrame(render);
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(200, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(200, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);

      const t = (now - startT) * 0.001;
      if (!dragging && !reduced && kind === 'uld') rotY += 0.0045;

      const proj = mat4Persp((40 * Math.PI) / 180, canvas.width / Math.max(1, canvas.height), 0.1, 30);
      let view = mat4Trans(mat4Ident(), 0, 0, -5.2);
      view = mat4RotX(view, rotX);
      view = mat4RotY(view, rotY);

      let model = mat4Ident();
      if (kind === 'turbine' && !reduced) {
        model = mat4RotZ(model, t * 1.15);
      } else if (kind === 'radar404' && !reduced) {
        model = mat4RotZ(model, Math.sin(t * 0.9) * 0.24);
      }

      const mvp = mat4Mul(proj, mat4Mul(view, model));
      gl.useProgram(prog);

      const lp = gl.getAttribLocation(prog, 'aPos');
      const ln = gl.getAttribLocation(prog, 'aNorm');
      const lc = gl.getAttribLocation(prog, 'aCol');

      gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNorm); gl.enableVertexAttribArray(ln); gl.vertexAttribPointer(ln, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bCol); gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx);

      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uMvp'), false, mvp);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uModel'), false, model);
      gl.drawElements(gl.TRIANGLES, geom.idx.length, gl.UNSIGNED_SHORT, 0);
    }

    raf = requestAnimationFrame(render);

    return {
      setVariant(nextVar) {
        if (kind !== 'uld') return;
        variant = nextVar;
        uploadMesh(buildUldGeometry(variant));
      },
      destroy() {
        cancelAnimationFrame(raf);
      }
    };
  }

  AF.WebGLCargoULD = (canvas) => mountScene(canvas, 'uld');
  AF.WebGLTurbine = (canvas) => mountScene(canvas, 'turbine');
  AF.WebGLRadar404 = (canvas) => mountScene(canvas, 'radar404');
})(window);
