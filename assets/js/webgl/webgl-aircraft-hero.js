/* ==========================================================================
   AeroFreight — Native WebGL 3D Freighter Aircraft Engine
   Procedural lofted widebody cargo freighter (747-8F inspired upper hump),
   swept wings with winglets, 4 rotating turbofans, navigation beacons,
   spatial altitude particles, wireframe cutaway overlay & interactive orbit.
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  /* ---- Compact Mat4 / Vec3 Linear Algebra ---- */
  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }
  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c += 1) {
      for (let r = 0; r < 4; r += 1) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }
  function mat4Translate(m, x, y, z) {
    const t = mat4Identity();
    t[12] = x;
    t[13] = y;
    t[14] = z;
    return mat4Multiply(m, t);
  }
  function mat4RotateX(m, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const r = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    return mat4Multiply(m, r);
  }
  function mat4RotateY(m, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const r = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    return mat4Multiply(m, r);
  }
  function mat4RotateZ(m, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const r = new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    return mat4Multiply(m, r);
  }

  /* ---- Procedural Mesh Builder ---- */
  function createMeshBuilder() {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];

    function pushVertex(px, py, pz, nx, ny, nz, r, g, b) {
      const len = Math.hypot(nx, ny, nz) || 1;
      positions.push(px, py, pz);
      normals.push(nx / len, ny / len, nz / len);
      colors.push(r, g, b);
      return positions.length / 3 - 1;
    }

    function addQuad(a, b, c, d) {
      indices.push(a, b, c, a, c, d);
    }

    function addTri(a, b, c) {
      indices.push(a, b, c);
    }

    // Lofted ring-based fuselage with raised upper freighter deck hump
    function addLoftedFuselage() {
      // [zPos, rx, ryTop, ryBot, yOffset]
      const stations = [
        [ 3.65, 0.02, 0.02, 0.02, -0.08],
        [ 3.45, 0.17, 0.16, 0.14, -0.05],
        [ 3.12, 0.34, 0.33, 0.27, -0.01],
        [ 2.65, 0.48, 0.56, 0.40,  0.05], // Cockpit brow + hump rise
        [ 2.10, 0.57, 0.72, 0.47,  0.09], // Upper cargo deck peak
        [ 1.35, 0.60, 0.71, 0.52,  0.08],
        [ 0.65, 0.61, 0.60, 0.54,  0.02], // Hump blends back
        [-0.35, 0.60, 0.58, 0.55,  0.00],
        [-1.35, 0.58, 0.56, 0.53,  0.01],
        [-2.20, 0.49, 0.48, 0.44,  0.05],
        [-2.95, 0.34, 0.36, 0.28,  0.12],
        [-3.55, 0.17, 0.20, 0.14,  0.19],
        [-3.95, 0.04, 0.05, 0.04,  0.24]
      ];
      const segs = 28;
      const ringStarts = [];

      for (let s = 0; s < stations.length; s += 1) {
        const [z, rx, ryTop, ryBot, yOff] = stations[s];
        const ring = [];
        for (let i = 0; i <= segs; i += 1) {
          const theta = (i / segs) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const ry = sinT >= 0 ? ryTop : ryBot;
          const x = cosT * rx;
          const y = sinT * ry + yOff;

          // Livery coloring: Pearl Cloud upper, Deep Atlantic belly, Signal Orange cheatline & tail fade
          let r = 0.88, g = 0.91, b = 0.96;
          const inBelly = sinT < -0.22;
          const inCheatline = sinT >= -0.22 && sinT < -0.09;
          const inCockpitGlass = s >= 2 && s <= 3 && sinT > 0.25 && sinT < 0.75 && Math.abs(cosT) < 0.72;
          const inTailNavy = z < -2.35;

          if (inCockpitGlass) {
            r = 0.18; g = 0.72; b = 0.95; // Illuminated cyan avionics visor
          } else if (inTailNavy) {
            r = 0.08; g = 0.16; b = 0.32;
          } else if (inBelly) {
            r = 0.09; g = 0.17; b = 0.31;
          } else if (inCheatline) {
            r = 1.00; g = 0.36; b = 0.12; // Signal Orange cheatline
          }

          ring.push(pushVertex(x, y, z, cosT, sinT, (s === 0 ? 0.8 : s === stations.length - 1 ? -0.8 : 0), r, g, b));
        }
        ringStarts.push(ring);
      }

      for (let s = 0; s < ringStarts.length - 1; s += 1) {
        for (let i = 0; i < segs; i += 1) {
          addQuad(ringStarts[s][i], ringStarts[s + 1][i], ringStarts[s + 1][i + 1], ringStarts[s][i + 1]);
        }
      }
    }

    // Swept Airfoil Wing Slab (symmetric port/starboard + blended winglet)
    function addSweptWing(side) {
      const sign = side; // -1 port, +1 starboard
      const spans = [
        { x: sign * 0.45, zLe:  0.82, zTe: -1.15, y: -0.14, thick: 0.13 },
        { x: sign * 1.45, zLe:  0.12, zTe: -1.25, y: -0.05, thick: 0.095 },
        { x: sign * 2.75, zLe: -0.86, zTe: -1.62, y:  0.07, thick: 0.055 },
        { x: sign * 3.72, zLe: -1.68, zTe: -2.06, y:  0.18, thick: 0.032 },
        { x: sign * 3.92, zLe: -2.08, zTe: -2.35, y:  0.62, thick: 0.018 } // Blended winglet tip
      ];
      const profileRings = [];
      for (let s = 0; s < spans.length; s += 1) {
        const sp = spans[s];
        const isTip = s === spans.length - 1;
        const cTop = isTip ? [1.0, 0.36, 0.12] : [0.80, 0.86, 0.93];
        const cBot = isTip ? [1.0, 0.36, 0.12] : [0.36, 0.44, 0.56];
        const midZ = (sp.zLe + sp.zTe) * 0.5;
        const le = pushVertex(sp.x, sp.y, sp.zLe, 0, 0.15, 1, cTop[0], cTop[1], cTop[2]);
        const topMid = pushVertex(sp.x, sp.y + sp.thick, midZ, 0, 1, 0, cTop[0], cTop[1], cTop[2]);
        const te = pushVertex(sp.x, sp.y, sp.zTe, 0, 0, -1, cTop[0], cTop[1], cTop[2]);
        const botMid = pushVertex(sp.x, sp.y - sp.thick * 0.55, midZ, 0, -1, 0, cBot[0], cBot[1], cBot[2]);
        profileRings.push([le, topMid, te, botMid]);
      }
      for (let s = 0; s < profileRings.length - 1; s += 1) {
        const a = profileRings[s];
        const b = profileRings[s + 1];
        for (let k = 0; k < 4; k += 1) {
          const nk = (k + 1) % 4;
          if (sign > 0) addQuad(a[k], b[k], b[nk], a[nk]);
          else addQuad(a[k], a[nk], b[nk], b[k]);
        }
      }
    }

    // Vertical Tailfin + Horizontal Stabilizers
    function addEmpennage() {
      // Vertical Fin
      const fin = [
        { y: 0.34, zLe: -2.05, zTe: -3.45, t: 0.095, col: [0.08, 0.16, 0.32] },
        { y: 1.05, zLe: -2.85, zTe: -3.72, t: 0.062, col: [0.09, 0.20, 0.39] },
        { y: 1.82, zLe: -3.55, zTe: -4.08, t: 0.025, col: [1.00, 0.36, 0.12] } // Orange top flash
      ];
      const rings = fin.map((f) => {
        const mz = (f.zLe + f.zTe) * 0.5;
        return [
          pushVertex(0, f.y, f.zLe, 0, 0.3, 1, f.col[0], f.col[1], f.col[2]),
          pushVertex(f.t, f.y, mz, 1, 0, 0, f.col[0], f.col[1], f.col[2]),
          pushVertex(0, f.y, f.zTe, 0, 0, -1, f.col[0], f.col[1], f.col[2]),
          pushVertex(-f.t, f.y, mz, -1, 0, 0, f.col[0], f.col[1], f.col[2])
        ];
      });
      for (let s = 0; s < rings.length - 1; s += 1) {
        for (let k = 0; k < 4; k += 1) {
          const nk = (k + 1) % 4;
          addQuad(rings[s][k], rings[s + 1][k], rings[s + 1][nk], rings[s][nk]);
        }
      }

      // Horizontal Stabilizers
      [-1, 1].forEach((sign) => {
        const stabs = [
          { x: sign * 0.12, zLe: -2.75, zTe: -3.72, y: 0.28, t: 0.045 },
          { x: sign * 1.45, zLe: -3.56, zTe: -4.02, y: 0.36, t: 0.018 }
        ];
        const sRings = stabs.map((st) => {
          const mz = (st.zLe + st.zTe) * 0.5;
          return [
            pushVertex(st.x, st.y, st.zLe, 0, 0, 1, 0.12, 0.22, 0.40),
            pushVertex(st.x, st.y + st.t, mz, 0, 1, 0, 0.14, 0.26, 0.46),
            pushVertex(st.x, st.y, st.zTe, 0, 0, -1, 0.10, 0.18, 0.34),
            pushVertex(st.x, st.y - st.t * 0.6, mz, 0, -1, 0, 0.07, 0.14, 0.26)
          ];
        });
        for (let k = 0; k < 4; k += 1) {
          const nk = (k + 1) % 4;
          if (sign > 0) addQuad(sRings[0][k], sRings[1][k], sRings[1][nk], sRings[0][nk]);
          else addQuad(sRings[0][k], sRings[0][nk], sRings[1][nk], sRings[1][k]);
        }
      });
    }

    // High-Bypass Turbofan Engine Pod
    function addEnginePod(cx, cy, cz, scale) {
      const segs = 16;
      const zStations = [
        [cz + 0.45 * scale, 0.17 * scale, [0.85, 0.90, 0.96]], // Silver intake lip
        [cz + 0.28 * scale, 0.22 * scale, [0.22, 0.28, 0.38]], // Outer cowling
        [cz - 0.18 * scale, 0.21 * scale, [0.18, 0.24, 0.34]],
        [cz - 0.52 * scale, 0.14 * scale, [0.35, 0.40, 0.48]], // Exhaust cone sleeve
        [cz - 0.65 * scale, 0.06 * scale, [0.95, 0.42, 0.16]]  // Warm exhaust core glow
      ];
      const eRings = zStations.map(([z, rad, col], si) => {
        const ring = [];
        for (let i = 0; i <= segs; i += 1) {
          const th = (i / segs) * Math.PI * 2;
          const vx = cx + Math.cos(th) * rad;
          const vy = cy + Math.sin(th) * rad;
          ring.push(pushVertex(vx, vy, z, Math.cos(th), Math.sin(th), si === 0 ? 0.5 : -0.2, col[0], col[1], col[2]));
        }
        return ring;
      });
      for (let s = 0; s < eRings.length - 1; s += 1) {
        for (let i = 0; i < segs; i += 1) {
          addQuad(eRings[s][i], eRings[s + 1][i], eRings[s + 1][i + 1], eRings[s][i + 1]);
        }
      }
      // Intake Core Dark Disk + Spinner Cone
      const fanCenter = pushVertex(cx, cy, cz + 0.36 * scale, 0, 0, 1, 0.75, 0.82, 0.90);
      const fanRing = [];
      for (let i = 0; i <= segs; i += 1) {
        const th = (i / segs) * Math.PI * 2;
        fanRing.push(pushVertex(cx + Math.cos(th) * 0.15 * scale, cy + Math.sin(th) * 0.15 * scale, cz + 0.26 * scale, 0, 0, 1, 0.10, 0.13, 0.20));
      }
      for (let i = 0; i < segs; i += 1) {
        addTri(fanCenter, fanRing[i], fanRing[i + 1]);
      }

      // Engine Pylon Strut connecting to wing
      const p0 = pushVertex(cx - 0.03, cy + 0.18 * scale, cz + 0.15 * scale, -1, 0, 0, 0.68, 0.74, 0.84);
      const p1 = pushVertex(cx + 0.03, cy + 0.18 * scale, cz + 0.15 * scale,  1, 0, 0, 0.68, 0.74, 0.84);
      const p2 = pushVertex(cx + 0.03, cy + 0.36 * scale, cz - 0.10 * scale,  1, 0, 0, 0.68, 0.74, 0.84);
      const p3 = pushVertex(cx - 0.03, cy + 0.36 * scale, cz - 0.10 * scale, -1, 0, 0, 0.68, 0.74, 0.84);
      addQuad(p0, p1, p2, p3);
    }

    addLoftedFuselage();
    addSweptWing(-1);
    addSweptWing(1);
    addEmpennage();
    // 4 Quad-Jet Freighter Engines
    addEnginePod(-1.45, -0.32,  0.12, 1.05);
    addEnginePod(-2.55, -0.20, -0.68, 0.92);
    addEnginePod( 1.45, -0.32,  0.12, 1.05);
    addEnginePod( 2.55, -0.20, -0.68, 0.92);

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      colors: new Float32Array(colors),
      indices: new Uint16Array(indices)
    };
  }

  /* ---- Shader Compiler ---- */
  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Program link error');
    }
    return prog;
  }

  /* ---- Public Controller ---- */
  AF.WebGLAircraftHero = function (canvas, options = {}) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;

    const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mesh = createMeshBuilder();

    const VS_AIRCRAFT = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec3 aCol;
      uniform mat4 uMvp;
      uniform mat4 uModel;
      varying vec3 vNorm;
      varying vec3 vCol;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        vNorm = mat3(uModel) * aNorm;
        vCol = aCol;
        gl_Position = uMvp * vec4(aPos, 1.0);
      }
    `;

    const FS_AIRCRAFT = `
      precision mediump float;
      varying vec3 vNorm;
      varying vec3 vCol;
      varying vec3 vWorldPos;
      uniform float uWireMode;
      uniform float uTime;
      void main() {
        vec3 N = normalize(vNorm);
        vec3 V = normalize(vec3(0.0, 0.5, 6.5) - vWorldPos);
        vec3 L1 = normalize(vec3(2.8, 3.6, 2.2));
        vec3 L2 = normalize(vec3(-3.2, -1.2, -2.5));

        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0) * 0.45;
        vec3 H = normalize(L1 + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.72;
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 base = vCol * (0.28 + diff1 * 0.85 + diff2);
        vec3 rim = vec3(0.43, 0.84, 1.0) * fresnel * 0.55;
        vec3 sunSpec = vec3(1.0, 0.72, 0.54) * spec;

        vec3 col = base + rim + sunSpec;
        if (uWireMode > 0.5) {
          float pulse = 0.55 + 0.35 * sin(uTime * 3.0 + vWorldPos.z * 2.4);
          col = mix(col * 0.35, vec3(0.43, 0.84, 1.0) * pulse + vec3(1.0, 0.35, 0.12) * fresnel, 0.72);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const VS_POINTS = `
      attribute vec3 aPos;
      attribute vec4 aColor;
      attribute float aSize;
      uniform mat4 uMvp;
      varying vec4 vColor;
      void main() {
        vColor = aColor;
        gl_PointSize = aSize;
        gl_Position = uMvp * vec4(aPos, 1.0);
      }
    `;

    const FS_POINTS = `
      precision mediump float;
      varying vec4 vColor;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.05, d) * vColor.a;
        gl_FragColor = vec4(vColor.rgb, alpha);
      }
    `;

    const progAir = createProgram(gl, VS_AIRCRAFT, FS_AIRCRAFT);
    const progPts = createProgram(gl, VS_POINTS, FS_POINTS);

    // Buffers
    const bufPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);

    const bufNorm = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufNorm);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);

    const bufCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufCol);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.colors, gl.STATIC_DRAW);

    const bufIdx = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    // Spatial altitude particles & runway lead-in lights
    const STREAM_COUNT = 160;
    const streamCoords = new Float32Array(STREAM_COUNT * 3);
    const streamColors = new Float32Array(STREAM_COUNT * 4);
    const streamSizes = new Float32Array(STREAM_COUNT);
    for (let i = 0; i < STREAM_COUNT; i += 1) {
      streamCoords[i * 3 + 0] = (Math.random() - 0.5) * 14;
      streamCoords[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      streamCoords[i * 3 + 2] = (Math.random() - 0.5) * 18;
      const warm = i % 5 === 0;
      streamColors[i * 4 + 0] = warm ? 1.0 : 0.45;
      streamColors[i * 4 + 1] = warm ? 0.45 : 0.85;
      streamColors[i * 4 + 2] = warm ? 0.2 : 1.0;
      streamColors[i * 4 + 3] = 0.25 + Math.random() * 0.45;
      streamSizes[i] = 2.5 + Math.random() * 3.5;
    }

    const bufPts = gl.createBuffer();
    const bufPtCols = gl.createBuffer();
    const bufPtSizes = gl.createBuffer();

    // State
    let mode = options.initialMode || 'cruise'; // 'cruise' | 'cutaway' | 'approach'
    let yaw = options.initialYaw ?? -0.88;
    let pitch = options.initialPitch ?? 0.30;
    let targetYaw = yaw;
    let targetPitch = pitch;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let scrollFactor = 0;
    let isVisible = true;

    function resize() {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(200, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(200, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    // Pointer Interactions
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    global.addEventListener('pointermove', (e) => {
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetYaw += dx * 0.008;
        targetPitch = Math.max(-0.85, Math.min(0.85, targetPitch + dy * 0.006));
      } else {
        const rect = canvas.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          if (!reducedMotion) {
            targetYaw = (options.initialYaw ?? -0.78) + nx * 0.35;
            targetPitch = (options.initialPitch ?? 0.24) + ny * 0.18;
          }
        }
      }
    });
    global.addEventListener('pointerup', () => { dragging = false; });

    global.addEventListener(
      'scroll',
      () => {
        const rect = canvas.getBoundingClientRect();
        const prog = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
        scrollFactor = prog;
      },
      { passive: true }
    );

    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver((entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      });
      io.observe(canvas);
    }

    let rafId = 0;
    const startT = performance.now();

    function draw(now) {
      rafId = requestAnimationFrame(draw);
      if (!isVisible) return;

      resize();
      const t = (now - startT) * 0.001;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      yaw += (targetYaw - yaw) * 0.07;
      pitch += (targetPitch - pitch) * 0.07;

      const aspect = canvas.width / Math.max(1, canvas.height);
      const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.1, 45);
      const camOffsetX = aspect > 1.25 ? 0.90 : 0.0;
      const zoomDist = mode === 'approach' ? 7.2 : 8.4 - scrollFactor * 1.1;

      let view = mat4Identity();
      view = mat4Translate(view, camOffsetX, -0.05 + scrollFactor * 0.25, -zoomDist);
      view = mat4RotateX(view, pitch + (mode === 'approach' ? -0.14 : 0));
      view = mat4RotateY(view, yaw + (reducedMotion ? 0 : Math.sin(t * 0.35) * 0.08) + scrollFactor * 0.4);

      const bob = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.06;
      const bank = reducedMotion ? 0.06 : Math.sin(t * 0.72) * 0.08 + (mode === 'approach' ? 0.16 : 0.05);

      let model = mat4Identity();
      model = mat4Translate(model, 0, bob, 0);
      model = mat4RotateZ(model, bank);

      const mvp = mat4Multiply(proj, mat4Multiply(view, model));

      // 1. Draw Aircraft
      gl.useProgram(progAir);
      const locPos = gl.getAttribLocation(progAir, 'aPos');
      const locNorm = gl.getAttribLocation(progAir, 'aNorm');
      const locCol = gl.getAttribLocation(progAir, 'aCol');

      gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufNorm);
      gl.enableVertexAttribArray(locNorm);
      gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufCol);
      gl.enableVertexAttribArray(locCol);
      gl.vertexAttribPointer(locCol, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
      gl.uniformMatrix4fv(gl.getUniformLocation(progAir, 'uMvp'), false, mvp);
      gl.uniformMatrix4fv(gl.getUniformLocation(progAir, 'uModel'), false, model);
      gl.uniform1f(gl.getUniformLocation(progAir, 'uWireMode'), mode === 'cutaway' ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(progAir, 'uTime'), t);

      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);

      // 2. Draw Wingtip Navigation Beacons + Spine Strobe + Stream Particles
      if (!reducedMotion) {
        for (let i = 0; i < STREAM_COUNT; i += 1) {
          streamCoords[i * 3 + 2] -= 0.085;
          if (streamCoords[i * 3 + 2] < -9) streamCoords[i * 3 + 2] = 9;
        }
      }
      const strobePulse = !reducedMotion && Math.sin(t * 6.5) > 0.65 ? 1.0 : 0.2;
      const allPts = new Float32Array((STREAM_COUNT + 4) * 3);
      const allCols = new Float32Array((STREAM_COUNT + 4) * 4);
      const allSizes = new Float32Array(STREAM_COUNT + 4);

      allPts.set(streamCoords, 0);
      allCols.set(streamColors, 0);
      allSizes.set(streamSizes, 0);

      // Wingtips & anti-collision strobes attached in model space
      const beacons = [
        [-3.92, 0.62, -2.18, 1.0, 0.16, 0.22, 0.95, 11.0], // Port Red
        [ 3.92, 0.62, -2.18, 0.15, 0.95, 0.55, 0.95, 11.0], // Starboard Green
        [ 0.00, 0.74,  1.25, 1.0, 0.38, 0.10, strobePulse, 15.0], // Top Spine Beacon
        [ 0.00,-0.56, -0.35, 1.0, 0.42, 0.12, strobePulse, 13.0]  // Belly Beacon
      ];
      beacons.forEach((b, idx) => {
        const base = STREAM_COUNT + idx;
        allPts[base * 3 + 0] = b[0];
        allPts[base * 3 + 1] = b[1];
        allPts[base * 3 + 2] = b[2];
        allCols[base * 4 + 0] = b[3];
        allCols[base * 4 + 1] = b[4];
        allCols[base * 4 + 2] = b[5];
        allCols[base * 4 + 3] = b[6];
        allSizes[base] = b[7];
      });

      gl.useProgram(progPts);
      const pPos = gl.getAttribLocation(progPts, 'aPos');
      const pCol = gl.getAttribLocation(progPts, 'aColor');
      const pSize = gl.getAttribLocation(progPts, 'aSize');

      gl.bindBuffer(gl.ARRAY_BUFFER, bufPts);
      gl.bufferData(gl.ARRAY_BUFFER, allPts, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pPos);
      gl.vertexAttribPointer(pPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufPtCols);
      gl.bufferData(gl.ARRAY_BUFFER, allCols, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pCol);
      gl.vertexAttribPointer(pCol, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufPtSizes);
      gl.bufferData(gl.ARRAY_BUFFER, allSizes, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pSize);
      gl.vertexAttribPointer(pSize, 1, gl.FLOAT, false, 0, 0);

      gl.uniformMatrix4fv(gl.getUniformLocation(progPts, 'uMvp'), false, mvp);
      gl.drawArrays(gl.POINTS, 0, STREAM_COUNT + 4);
    }

    rafId = requestAnimationFrame(draw);

    return {
      setMode(nextMode) {
        mode = nextMode;
        if (nextMode === 'cutaway') {
          targetYaw = -1.12;
          targetPitch = 0.34;
        } else if (nextMode === 'approach') {
          targetYaw = -0.45;
          targetPitch = 0.14;
        } else {
          targetYaw = -0.78;
          targetPitch = 0.24;
        }
      },
      destroy() {
        cancelAnimationFrame(rafId);
      }
    };
  };
})(window);
