/* ==========================================================================
   AeroFreight — Native WebGL 3D Freighter Aircraft Engine (Zero-Alloc rAF)
   Procedural lofted widebody cargo freighter (747-8F inspired upper hump),
   swept wings with winglets, 4 rotating turbofans, navigation beacons,
   spatial altitude particles, cutaway X-ray overlay & interactive orbit.
   ========================================================================== */
(function (global) {
  'use strict';

  const AF = (global.AeroFreight = global.AeroFreight || {});

  /* ---- Zero-Allocation In-Place Mat4 Helpers ---- */
  function mat4SetIdentity(out) {
    out.fill(0);
    out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
    return out;
  }
  function mat4SetPerspective(out, fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }
  function mat4MulInto(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    for (let c = 0; c < 4; c += 1) {
      const b0 = b[c * 4 + 0], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4 + 0] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      out[c * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      out[c * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      out[c * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }
    return out;
  }
  function mat4TranslateInPlace(m, x, y, z) {
    m[12] += m[0] * x + m[4] * y + m[8] * z;
    m[13] += m[1] * x + m[5] * y + m[9] * z;
    m[14] += m[2] * x + m[6] * y + m[10] * z;
    m[15] += m[3] * x + m[7] * y + m[11] * z;
    return m;
  }
  function mat4RotateXInPlace(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7];
    const m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];
    m[4] = m4 * c + m8 * s; m[5] = m5 * c + m9 * s; m[6] = m6 * c + m10 * s; m[7] = m7 * c + m11 * s;
    m[8] = m8 * c - m4 * s; m[9] = m9 * c - m5 * s; m[10] = m10 * c - m6 * s; m[11] = m11 * c - m7 * s;
    return m;
  }
  function mat4RotateYInPlace(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3];
    const m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];
    m[0] = m0 * c - m8 * s; m[1] = m1 * c - m9 * s; m[2] = m2 * c - m10 * s; m[3] = m3 * c - m11 * s;
    m[8] = m0 * s + m8 * c; m[9] = m1 * s + m9 * c; m[10] = m2 * s + m10 * c; m[11] = m3 * s + m11 * c;
    return m;
  }
  function mat4RotateZInPlace(m, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3];
    const m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7];
    m[0] = m0 * c + m4 * s; m[1] = m1 * c + m5 * s; m[2] = m2 * c + m6 * s; m[3] = m3 * c + m7 * s;
    m[4] = m4 * c - m0 * s; m[5] = m5 * c - m1 * s; m[6] = m6 * c - m2 * s; m[7] = m7 * c - m3 * s;
    return m;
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

    function addLoftedFuselage() {
      const stations = [
        [ 3.65, 0.02, 0.02, 0.02, -0.08],
        [ 3.45, 0.17, 0.16, 0.14, -0.05],
        [ 3.12, 0.34, 0.33, 0.27, -0.01],
        [ 2.65, 0.48, 0.56, 0.40,  0.05],
        [ 2.10, 0.57, 0.72, 0.47,  0.09],
        [ 1.35, 0.60, 0.71, 0.52,  0.08],
        [ 0.65, 0.61, 0.60, 0.54,  0.02],
        [-0.35, 0.60, 0.58, 0.55,  0.00],
        [-1.35, 0.58, 0.56, 0.53,  0.01],
        [-2.20, 0.49, 0.48, 0.44,  0.05],
        [-2.95, 0.34, 0.36, 0.28,  0.12],
        [-3.55, 0.17, 0.20, 0.14,  0.19],
        [-3.95, 0.04, 0.05, 0.04,  0.24]
      ];
      const segs = 24;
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

          let r = 0.88, g = 0.91, b = 0.96;
          const inBelly = sinT < -0.22;
          const inCheatline = sinT >= -0.22 && sinT < -0.09;
          const inCockpitGlass = s >= 2 && s <= 3 && sinT > 0.25 && sinT < 0.75 && Math.abs(cosT) < 0.72;
          const inTailNavy = z < -2.35;

          if (inCockpitGlass) {
            r = 0.18; g = 0.72; b = 0.95;
          } else if (inTailNavy) {
            r = 0.08; g = 0.16; b = 0.32;
          } else if (inBelly) {
            r = 0.09; g = 0.17; b = 0.31;
          } else if (inCheatline) {
            r = 1.00; g = 0.36; b = 0.12;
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

    function addSweptWing(side) {
      const sign = side;
      const spans = [
        { x: sign * 0.45, zLe:  0.82, zTe: -1.15, y: -0.14, thick: 0.13 },
        { x: sign * 1.45, zLe:  0.12, zTe: -1.25, y: -0.05, thick: 0.095 },
        { x: sign * 2.75, zLe: -0.86, zTe: -1.62, y:  0.07, thick: 0.055 },
        { x: sign * 3.72, zLe: -1.68, zTe: -2.06, y:  0.18, thick: 0.032 },
        { x: sign * 3.92, zLe: -2.08, zTe: -2.35, y:  0.62, thick: 0.018 }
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

    function addEmpennage() {
      const fin = [
        { y: 0.34, zLe: -2.05, zTe: -3.45, t: 0.095, col: [0.08, 0.16, 0.32] },
        { y: 1.05, zLe: -2.85, zTe: -3.72, t: 0.062, col: [0.09, 0.20, 0.39] },
        { y: 1.82, zLe: -3.55, zTe: -4.08, t: 0.025, col: [1.00, 0.36, 0.12] }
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

    function addEnginePod(cx, cy, cz, scale) {
      const segs = 14;
      const zStations = [
        [cz + 0.45 * scale, 0.17 * scale, [0.85, 0.90, 0.96]],
        [cz + 0.28 * scale, 0.22 * scale, [0.22, 0.28, 0.38]],
        [cz - 0.18 * scale, 0.21 * scale, [0.18, 0.24, 0.34]],
        [cz - 0.52 * scale, 0.14 * scale, [0.35, 0.40, 0.48]],
        [cz - 0.65 * scale, 0.06 * scale, [0.95, 0.42, 0.16]]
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
      const fanCenter = pushVertex(cx, cy, cz + 0.36 * scale, 0, 0, 1, 0.75, 0.82, 0.90);
      const fanRing = [];
      for (let i = 0; i <= segs; i += 1) {
        const th = (i / segs) * Math.PI * 2;
        fanRing.push(pushVertex(cx + Math.cos(th) * 0.15 * scale, cy + Math.sin(th) * 0.15 * scale, cz + 0.26 * scale, 0, 0, 1, 0.10, 0.13, 0.20));
      }
      for (let i = 0; i < segs; i += 1) {
        addTri(fanCenter, fanRing[i], fanRing[i + 1]);
      }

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

  AF.WebGLAircraftHero = function (canvas, options = {}) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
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
        mat3 nMat = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz);
        vNorm = nMat * aNorm;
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
        float spec = pow(max(dot(N, H), 0.0001), 42.0) * 0.72;
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.0);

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
      uniform float uStrobe;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float a = vColor.a < 0.0 ? uStrobe : vColor.a;
        float alpha = smoothstep(0.5, 0.05, d) * a;
        gl_FragColor = vec4(vColor.rgb, alpha);
      }
    `;

    const progAir = createProgram(gl, VS_AIRCRAFT, FS_AIRCRAFT);
    const progPts = createProgram(gl, VS_POINTS, FS_POINTS);

    // Cache all attribute & uniform locations once
    const airLoc = {
      aPos: gl.getAttribLocation(progAir, 'aPos'),
      aNorm: gl.getAttribLocation(progAir, 'aNorm'),
      aCol: gl.getAttribLocation(progAir, 'aCol'),
      uMvp: gl.getUniformLocation(progAir, 'uMvp'),
      uModel: gl.getUniformLocation(progAir, 'uModel'),
      uWireMode: gl.getUniformLocation(progAir, 'uWireMode'),
      uTime: gl.getUniformLocation(progAir, 'uTime')
    };
    const ptsLoc = {
      aPos: gl.getAttribLocation(progPts, 'aPos'),
      aColor: gl.getAttribLocation(progPts, 'aColor'),
      aSize: gl.getAttribLocation(progPts, 'aSize'),
      uMvp: gl.getUniformLocation(progPts, 'uMvp'),
      uStrobe: gl.getUniformLocation(progPts, 'uStrobe')
    };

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

    const STREAM_COUNT = 130;
    const TOTAL_PTS = STREAM_COUNT + 4;
    const allPts = new Float32Array(TOTAL_PTS * 3);
    const allCols = new Float32Array(TOTAL_PTS * 4);
    const allSizes = new Float32Array(TOTAL_PTS);

    for (let i = 0; i < STREAM_COUNT; i += 1) {
      allPts[i * 3 + 0] = (Math.random() - 0.5) * 14;
      allPts[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      allPts[i * 3 + 2] = (Math.random() - 0.5) * 18;
      const warm = i % 5 === 0;
      allCols[i * 4 + 0] = warm ? 1.0 : 0.45;
      allCols[i * 4 + 1] = warm ? 0.45 : 0.85;
      allCols[i * 4 + 2] = warm ? 0.2 : 1.0;
      allCols[i * 4 + 3] = 0.25 + Math.random() * 0.45;
      allSizes[i] = 2.5 + Math.random() * 3.5;
    }

    // Static wingtip & strobe beacon attachment points (strobes use negative alpha sentinel)
    const beacons = [
      [-3.92, 0.62, -2.18, 1.0, 0.16, 0.22, 0.95, 11.0],
      [ 3.92, 0.62, -2.18, 0.15, 0.95, 0.55, 0.95, 11.0],
      [ 0.00, 0.74,  1.25, 1.0, 0.38, 0.10, -1.0, 15.0],
      [ 0.00,-0.56, -0.35, 1.0, 0.42, 0.12, -1.0, 13.0]
    ];
    for (let idx = 0; idx < 4; idx += 1) {
      const b = beacons[idx];
      const base = STREAM_COUNT + idx;
      allPts[base * 3 + 0] = b[0];
      allPts[base * 3 + 1] = b[1];
      allPts[base * 3 + 2] = b[2];
      allCols[base * 4 + 0] = b[3];
      allCols[base * 4 + 1] = b[4];
      allCols[base * 4 + 2] = b[5];
      allCols[base * 4 + 3] = b[6];
      allSizes[base] = b[7];
    }

    const bufPts = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPts);
    gl.bufferData(gl.ARRAY_BUFFER, allPts, gl.DYNAMIC_DRAW);

    const bufPtCols = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPtCols);
    gl.bufferData(gl.ARRAY_BUFFER, allCols, gl.STATIC_DRAW);

    const bufPtSizes = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPtSizes);
    gl.bufferData(gl.ARRAY_BUFFER, allSizes, gl.STATIC_DRAW);

    // One-time GL state configuration
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Scratch matrices (zero allocation in rAF)
    const proj = new Float32Array(16);
    const view = new Float32Array(16);
    const model = new Float32Array(16);
    const mv = new Float32Array(16);
    const mvp = new Float32Array(16);

    let mode = options.initialMode || 'cruise';
    let yaw = options.initialYaw ?? -0.88;
    let pitch = options.initialPitch ?? 0.30;
    let targetYaw = yaw;
    let targetPitch = pitch;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let scrollFactor = 0;
    let isVisible = true;
    let needsSingleRender = true;
    let canvasRect = null;
    let rafId = 0;
    let lastNow = performance.now();
    const startT = lastNow;

    const host = canvas.parentElement || canvas;
    let lastHostW = 0;
    let lastHostH = 0;
    let ready = false;

    function updateCanvasSize() {
      const cw = Math.round(host.clientWidth || 300);
      const ch = Math.round(host.clientHeight || 200);
      if (cw === lastHostW && ch === lastHostH && canvas.width > 0) return;
      lastHostW = cw;
      lastHostH = ch;

      const dpr = Math.min(1.25, global.devicePixelRatio || 1);
      const w = Math.max(200, Math.floor(cw * dpr));
      const h = Math.max(200, Math.floor(ch * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      canvasRect = canvas.getBoundingClientRect();
      needsSingleRender = true;
      if (ready) {
        renderFrame(performance.now());
        if (reducedMotion && isVisible) needsSingleRender = false;
      }
    }

    updateCanvasSize();
    if ('ResizeObserver' in global) {
      const ro = new ResizeObserver(updateCanvasSize);
      ro.observe(host);
    } else {
      global.addEventListener('resize', updateCanvasSize, { passive: true });
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      const t = (now - startT) * 0.001;

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const lerp = 1 - Math.pow(0.02, dt);
      yaw += (targetYaw - yaw) * lerp;
      pitch += (targetPitch - pitch) * lerp;

      const aspect = canvas.width / Math.max(1, canvas.height);
      mat4SetPerspective(proj, (42 * Math.PI) / 180, aspect, 0.1, 45);
      const camOffsetX = options.centerAircraft ? 0.0 : (aspect > 1.25 ? 0.90 : 0.0);
      const baseZoom = (mode === 'approach' ? 7.2 : 8.4 - scrollFactor * 1.1) * (options.cameraDistanceScale || 1.0);
      const zoomDist = aspect < 1.0 ? baseZoom * 1.26 : baseZoom;

      mat4SetIdentity(view);
      mat4TranslateInPlace(view, camOffsetX, -0.05 + scrollFactor * 0.25, -zoomDist);
      mat4RotateXInPlace(view, pitch + (mode === 'approach' ? -0.14 : 0));
      mat4RotateYInPlace(view, yaw + (reducedMotion ? 0 : Math.sin(t * 0.35) * 0.08) + scrollFactor * 0.4);

      const bob = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.06;
      const bank = reducedMotion ? 0.06 : Math.sin(t * 0.72) * 0.08 + (mode === 'approach' ? 0.16 : 0.05);

      mat4SetIdentity(model);
      mat4TranslateInPlace(model, 0, bob, 0);
      mat4RotateZInPlace(model, bank);

      mat4MulInto(mv, view, model);
      mat4MulInto(mvp, proj, mv);

      // 1. Aircraft Mesh
      gl.useProgram(progAir);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
      gl.enableVertexAttribArray(airLoc.aPos);
      gl.vertexAttribPointer(airLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufNorm);
      gl.enableVertexAttribArray(airLoc.aNorm);
      gl.vertexAttribPointer(airLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufCol);
      gl.enableVertexAttribArray(airLoc.aCol);
      gl.vertexAttribPointer(airLoc.aCol, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
      gl.uniformMatrix4fv(airLoc.uMvp, false, mvp);
      gl.uniformMatrix4fv(airLoc.uModel, false, model);
      gl.uniform1f(airLoc.uWireMode, mode === 'cutaway' ? 1.0 : 0.0);
      gl.uniform1f(airLoc.uTime, t);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);

      // 2. Particle Stream & Navigation Beacons (in-place bufferSubData only)
      if (!reducedMotion) {
        const stepZ = 5.1 * dt;
        for (let i = 0; i < STREAM_COUNT; i += 1) {
          let z = allPts[i * 3 + 2] - stepZ;
          if (z < -9) z = 9;
          allPts[i * 3 + 2] = z;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, bufPts);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, allPts);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, bufPts);
      }

      gl.useProgram(progPts);
      gl.enableVertexAttribArray(ptsLoc.aPos);
      gl.vertexAttribPointer(ptsLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufPtCols);
      gl.enableVertexAttribArray(ptsLoc.aColor);
      gl.vertexAttribPointer(ptsLoc.aColor, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufPtSizes);
      gl.enableVertexAttribArray(ptsLoc.aSize);
      gl.vertexAttribPointer(ptsLoc.aSize, 1, gl.FLOAT, false, 0, 0);

      gl.uniformMatrix4fv(ptsLoc.uMvp, false, mvp);
      gl.uniform1f(ptsLoc.uStrobe, !reducedMotion && Math.sin(t * 6.5) > 0.65 ? 1.0 : 0.2);
      gl.drawArrays(gl.POINTS, 0, TOTAL_PTS);
    }

    function loop(now) {
      rafId = 0;
      if (!isVisible || document.hidden) return;
      renderFrame(now);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function syncLoop() {
      if (isVisible && !document.hidden) {
        if (reducedMotion) {
          if (needsSingleRender) {
            needsSingleRender = false;
            renderFrame(performance.now());
          }
        } else {
          renderFrame(performance.now());
          if (!rafId) {
            lastNow = performance.now();
            rafId = requestAnimationFrame(loop);
          }
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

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
        if (reducedMotion) {
          yaw = targetYaw;
          pitch = targetPitch;
          renderFrame(performance.now());
        }
      } else if (!reducedMotion && canvasRect) {
        if (e.clientX >= canvasRect.left && e.clientX <= canvasRect.right && e.clientY >= canvasRect.top && e.clientY <= canvasRect.bottom) {
          const nx = (e.clientX - canvasRect.left) / Math.max(1, canvasRect.width) - 0.5;
          const ny = (e.clientY - canvasRect.top) / Math.max(1, canvasRect.height) - 0.5;
          targetYaw = (options.initialYaw ?? -0.88) + nx * 0.35;
          targetPitch = (options.initialPitch ?? 0.30) + ny * 0.18;
        }
      }
    }, { passive: true });
    global.addEventListener('pointerup', () => { dragging = false; }, { passive: true });
    global.addEventListener('pointercancel', () => { dragging = false; }, { passive: true });

    global.addEventListener(
      'scroll',
      () => {
        canvasRect = canvas.getBoundingClientRect();
        scrollFactor = Math.max(0, Math.min(1, -canvasRect.top / Math.max(1, canvasRect.height)));
      },
      { passive: true }
    );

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
      setMode(nextMode) {
        mode = nextMode;
        if (nextMode === 'cutaway') {
          targetYaw = -1.12;
          targetPitch = 0.34;
        } else if (nextMode === 'approach') {
          targetYaw = -0.45;
          targetPitch = 0.14;
        } else {
          targetYaw = -0.88;
          targetPitch = 0.30;
        }
        if (reducedMotion) {
          yaw = targetYaw;
          pitch = targetPitch;
          renderFrame(performance.now());
        }
      },
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
  };
})(window);
