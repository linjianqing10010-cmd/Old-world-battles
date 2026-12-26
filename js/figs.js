// ===== Figures: loads the packed models, builds their animation tables and draws whole crowds on the graphics chip =====
// Soldiers, horses and movement are reworked from 0 A.D. by Wildfire Games (CC BY-SA 3.0); see Credits in the menu.
const FIG = (() => {
  const INCH = 1.34 / 4.3;            // a 4.3-unit human stands about 1.3 inches tall on the table, like a 28 mm heroic miniature
  const packs = {}, texs = {}, rigs = new Map(); let ANIMS = null;
  const F = { packs, INCH, quality: 1, uni: { uTime: { value: 0 }, uTopL: { value: null }, uHorL: { value: null }, uGroL: { value: null } } };

  // ---------- reading a pack (lossless data stored in a normal PNG file) ----------
  async function inflate(parts) {
    if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    if (!window.fflate) await loadScript('https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js');
    let n = 0; for (const p of parts) n += p.length; const all = new Uint8Array(n); n = 0; for (const p of parts) { all.set(p, n); n += p.length; } return fflate.unzlibSync(all);
  }
  async function readPack(url) {
    const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status); const b = new Uint8Array(await res.arrayBuffer()), dv = new DataView(b.buffer); let o = 8, W = 0; const parts = [];
    while (o < b.length) { const n = dv.getUint32(o), t = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]); if (t === 'IHDR') W = dv.getUint32(o + 8); else if (t === 'IDAT') parts.push(b.subarray(o + 8, o + 8 + n)); o += 12 + n; }
    const f = await inflate(parts), row = W * 3, H = (f.length / (row + 1)) | 0, out = new Uint8Array(H * row);
    for (let y = 0; y < H; y++) { // undo the PNG row filter
      const s = y * (row + 1), t = f[s], d = y * row; const up = d - row;
      if (t === 0) { out.set(f.subarray(s + 1, s + 1 + row), d); continue; }
      for (let x = 0; x < row; x++) { const a = x > 2 ? out[d + x - 3] : 0, u = y ? out[up + x] : 0, c = y && x > 2 ? out[up + x - 3] : 0; let p = 0; if (t === 1) p = a; else if (t === 2) p = u; else if (t === 3) p = (a + u) >> 1; else { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } out[d + x] = f[s + 1 + x] + p; }
    }
    const v = new DataView(out.buffer), n = v.getUint32(4, true); const h = JSON.parse(new TextDecoder().decode(out.subarray(8, 8 + n))); h.bin = out.subarray(8 + n); return h;
  }
  // one array: [offset, count, columns, type]; stored column by column, low bytes first, as differences
  function arr(h, r, signed) {
    const [o, n, w, ty] = r, B = h.bin, two = ty[1] === '2', four = ty[1] === '4', delta = ty.endsWith('d'); const C = ty[0] === 'i' ? (two ? Int16Array : Int8Array) : four ? Uint32Array : two ? Uint16Array : Uint8Array; const out = new C(n * w); let p = o;
    for (let k = 0; k < w; k++) { let a = 0; if (four) { for (let i = 0; i < n; i++) { const x = B[p + i] | (B[p + n + i] << 8) | (B[p + 2 * n + i] << 16) | (B[p + 3 * n + i] << 24); a = delta ? a + x : x; out[i * w + k] = a; } p += 4 * n; } else if (two) { for (let i = 0; i < n; i++) { const x = B[p + i] | (B[p + n + i] << 8); a = delta ? (a + x) & 65535 : x; out[i * w + k] = a; } p += 2 * n; } else { for (let i = 0; i < n; i++) { const x = B[p + i]; a = delta ? (a + x) & 255 : x; out[i * w + k] = a; } p += n; } }
    return out;
  }
  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); }); }
  F.loadScript = loadScript;
  function loadTex(url, srgb) { return new Promise((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.flipY = false; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; ok(t); }, undefined, no)); }
  F.loadTex = loadTex;
  F.loadAnims = async () => { if (!ANIMS) { const h = await readPack('f/anims.png'); for (const k in h.clips) { const c = h.clips[k]; c.Q = arr(h, c.q); if (c.t) c.T = arr(h, c.t); } ANIMS = h; } return ANIMS; };
  F.loadArmy = async (key) => { // e.g. 'empire', or 'world' for scenery
    if (packs[key]) return packs[key];
    const [h, a, b] = await Promise.all([readPack(`f/${key}.png`), loadTex(`f/${key}.webp`, true), loadTex(`f/${key}_m.webp`, false)]);
    h.map = a; h.mask = b; h.key = key; for (const n in h.figs) h.figs[n].name = n; packs[key] = h; return h;
  };
  F.get = (key, name) => { const h = packs[key]; if (!h) return null; const n = h.same && h.same[name] ? h.same[name] : name; return h.figs[n] || null; };

  // ---------- skeleton maths (3x4 matrices in flat arrays) ----------
  const mul = (o, oi, a, ai, b, bi) => { for (let r = 0; r < 3; r++) { const x = a[ai + r * 4], y = a[ai + r * 4 + 1], z = a[ai + r * 4 + 2], w = a[ai + r * 4 + 3]; const p = oi + r * 4; const c0 = x * b[bi] + y * b[bi + 4] + z * b[bi + 8], c1 = x * b[bi + 1] + y * b[bi + 5] + z * b[bi + 9], c2 = x * b[bi + 2] + y * b[bi + 6] + z * b[bi + 10], c3 = x * b[bi + 3] + y * b[bi + 7] + z * b[bi + 11] + w; o[p] = c0; o[p + 1] = c1; o[p + 2] = c2; o[p + 3] = c3; } };
  const fromQ = (m, x, y, z, w, tx, ty, tz) => { const l = 1 / Math.hypot(x, y, z, w); x *= l; y *= l; z *= l; w *= l; m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y - z * w); m[2] = 2 * (x * z + y * w); m[3] = tx; m[4] = 2 * (x * y + z * w); m[5] = 1 - 2 * (x * x + z * z); m[6] = 2 * (y * z - x * w); m[7] = ty; m[8] = 2 * (x * z - y * w); m[9] = 2 * (y * z + x * w); m[10] = 1 - 2 * (x * x + y * y); m[11] = tz; };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  function invR(b) { const n = b.length / 12, o = new Float32Array(b.length); for (let j = 0; j < n; j++) { const q = j * 12; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) o[q + r * 4 + c] = b[q + c * 4 + r]; o[q + r * 4 + 3] = -(b[q + r] * b[q + 3] + b[q + 4 + r] * b[q + 7] + b[q + 8 + r] * b[q + 11]); } } return o; }
  const L = new Float32Array(12);
  // world matrices of one frame (f may be fractional) into W; add = extra turns about the world axes, used for flinching and blocking
  function pose(R, clip, f, root, W, add) {
    const J = ANIMS.skel[R.sk].par, n = J.length, i0 = Math.min(clip.n - 1, Math.floor(f)), i1 = Math.min(clip.n - 1, i0 + 1), k = f - i0, Q = clip.Q, mv = clip.mv, T = clip.T, mw = mv.length * 3;
    for (let j = 0; j < n; j++) {
      const a = (i0 * n + j) * 4, b = (i1 * n + j) * 4; let x = Q[a], y = Q[a + 1], z = Q[a + 2], w = Q[a + 3], X = Q[b], Y = Q[b + 1], Z = Q[b + 2], V = Q[b + 3]; const s = x * X + y * Y + z * Z + w * V < 0 ? -1 : 1; x += (X * s - x) * k; y += (Y * s - y) * k; z += (Z * s - z) * k; w += (V * s - w) * k;
      let q = [x, y, z, w]; if (R.lean && R.lean[j]) { const l = Math.hypot(x, y, z, w); q = qmul([x / l, y / l, z / l, w / l], R.lean[j]); }
      let tx = R.t[j * 3], ty = R.t[j * 3 + 1], tz = R.t[j * 3 + 2]; const mi = mv.indexOf(j);
      if (mi >= 0) { const g = (c) => (T[i0 * mw + mi * 3 + c] * (1 - k) + T[i1 * mw + mi * 3 + c] * k) / 2000; if (j === 0) { tx = g(0) * R.hipk; ty = g(1) * R.hipk; tz = g(2) * R.hipk; } else { const e = R.l[j]; tx += g(0) * e; ty += g(1) * e; tz += g(2) * e; } }
      fromQ(L, q[0], q[1], q[2], q[3], tx, ty, tz); const p = J[j]; mul(W, j * 12, p < 0 ? root : W, p < 0 ? 0 : p * 12, L, 0);
      if (add && add[j]) { const [ax, ay, az] = add[j], o = j * 12; for (const [ang, u, v] of [[ax, 1, 2], [ay, 2, 0], [az, 0, 1]]) { if (!ang) continue; const c = Math.cos(ang), s2 = Math.sin(ang); for (let i = 0; i < 3; i++) { const m = W[o + u * 4 + i], h = W[o + v * 4 + i]; W[o + u * 4 + i] = m * c - h * s2; W[o + v * 4 + i] = m * s2 + h * c; } } }
    }
  }
  const ez = (t) => t * t * (3 - 2 * t); const bump = (t, a, b) => (t < a ? ez(t / a) : t < b ? 1 : 1 - ez((t - b) / (1 - b)));
  // the table of poses for one kind of figure
  function rigFor(h, fig) {
    const key = [h.key, fig.mount || '', fig.race, fig.set, (fig.seat || []).join(), fig.pole ? 'pole' : '', fig.slow || ''].join('|'); if (rigs.has(key)) { const q = rigs.get(key); fig.bodyH = q.headZ; return q; }
    const RM = fig.mount ? h.races[fig.mount] : null, RR = h.races[fig.race], beast = !fig.mount && RR.sk !== 'biped'; const nm = RM ? ANIMS.skel[RM.sk].par.length : 0, nr = ANIMS.skel[RR.sk].par.length, NJ = nm + nr; const C = ANIMS.clips; const list = []; const out = {};
    const ii = [RM && invR(RM.b), invR(RR.b)]; const ix = {}; ANIMS.skel[RR.sk].J.forEach((n, i) => (ix[n] = i)); const S = beast ? null : ANIMS.sets[fig.set], M = RM ? ANIMS.mounts[RM.sk] : beast ? ANIMS.mounts[fig.set] || ANIMS.mounts[RR.sk] : null, slow = fig.slow || 1;
    const add = (slot, r, m, o = {}) => { const src = (o.time === 'm' && m) || r || m; const loop = o.loop != null ? o.loop : src.loop; let n = Math.max(r ? r.n : 0, o.time === 'r' && r ? 0 : m ? m.n : 0, 3); if (o.n) n = o.n; const e = { r, m, n, dur: (o.dur || src.dur) * slow, loop: !!loop, row: 0, fx: o.fx, slot }; list.push(e); (out[slot] = out[slot] || []).push(e); };
    if (beast) { for (const c of M.i) add('i', null, C[c]); for (const c of M.w) add('w', null, C[c]); for (const c of M.r) add('r', null, C[c]); for (const c of M.a) add('a', null, C[c], { loop: false }); for (const c of M.d) add('d', null, C[c]); for (const c of M.s || []) add('s', null, C[c], { loop: false }); add('h', null, C[M.i[0]], { n: 9, dur: .5, loop: false, fx: 'hitb' }); out.b = out.h; out.f = out.r; }
    else {
      const m0 = (k, i = 0) => (M ? C[M[k][i % M[k].length]] : null);
      for (const c of S.i) add('i', C[c], m0('i')); add('w', C[S.w], m0('w'), { time: 'm' }); add('r', C[S.r], m0('r'), { time: 'm', dur: M ? Math.max(.42, m0('r').dur * (RM.sk === 'horse' ? 1.35 : 1)) : 0 });
      S.a.forEach((c, i) => add('a', C[c], m0('a', i), { time: 'r', loop: false })); S.d.forEach((c, i) => add('d', C[c], m0('d', i), { time: 'r' })); if (S.s) add('s', C[S.s], m0('i'), { time: 'r', loop: false });
      if (S.c) add('c', C[S.c], m0('i'), { time: 'r', loop: false }); else if (M) add('c', C[S.i[0]], m0('a', 1), { time: 'm', loop: false }); if (S.m) add('m', C[S.m], m0('i'), { time: 'r', loop: false }); if (S.f && !M) add('f', C[S.f], null); else out.f = out.r;
      add('h', C[S.i[0]], m0('i'), { n: 10, dur: .55, loop: false, fx: 'hit' }); add('b', C[S.i[0]], m0('i'), { n: 10, dur: .6, loop: false, fx: 'block' });
    }
    let headZ = 0; const hj = ix.head != null ? ix.head : ANIMS.skel[RR.sk].J.findIndex((n) => /head/i.test(n)); let rows = 0; for (const e of list) { e.row = rows; rows += e.n; } const w = NJ * 3, data = new Float32Array(w * rows * 4), WM = new Float32Array(nm * 12), WR = new Float32Array(nr * 12), root = new Float32Array(12);
    for (const e of list) for (let f = 0; f < e.n; f++) {
      const t = f / (e.n - 1); let ad = null;
      if (e.fx === 'hit') { const k = bump(t, .22, .34); ad = { [ix.spine1]: [.22 * k, 0, .10 * k], [ix.chest]: [.26 * k, .08 * k, .18 * k], [ix.head]: [.30 * k, 0, -.2 * k], [ix.arm_L]: [0, .5 * k, 0], [ix.arm_R]: [-.35 * k, -.3 * k, 0] }; }
      else if (e.fx === 'block') { const k = bump(t, .2, .55); ad = { [ix.spine1]: [.10 * k, 0, 0], [ix.arm_L]: [-.95 * k, 0, .25 * k], [ix.head]: [-.12 * k, 0, 0] }; }
      else if (e.fx === 'hitb') { const k = bump(t, .22, .34); ad = { 0: [.10 * k, .08 * k, 0] }; }
      const put = (W, I, n, off) => { const m = L; for (let j = 0; j < n; j++) { mul(m, 0, W, j * 12, I, j * 12); const o = (rows, (e.row + f) * w + (off + j) * 3) * 4; for (let q = 0; q < 12; q++) data[o + q] = m[q]; } };
      let rt = ID; if (e.m) { const mr = RM || RR; pose(mr, e.m, e.fx ? 0 : t * (e.m.n - 1), ID, RM ? WM : WR, beast ? ad : null); if (RM) { put(WM, ii[0], nm, 0); mul(root, 0, WM, fig.seat[0] * 12, fig.seat, 1); rt = root; } }
      if (e.r) pose(RR, e.r, e.fx ? 0 : t * (e.r.n - 1), rt, WR, ad);        if (fig.set === 'xb' && e.slot === 's' && e.r) { // guns and crossbows are levelled along the arms to fire, then lowered to reload
        const w = t < .10 ? ez(t / .10) : t < .44 ? 1 : t < .58 ? 1 - ez((t - .44) / .14) : 0; if (w > 0) { const o = ix.weapon_R * 12, b = RR.b, hl = ix.hand_L * 12, hr = ix.hand_R * 12; let d = [WR[hl + 3] - WR[hr + 3], WR[hl + 7] - WR[hr + 7], WR[hl + 11] - WR[hr + 11]]; const L = Math.hypot(...d) || 1; d = d.map((x) => x / L); d = [d[0] * .25, Math.min(-.6, d[1]), .03]; const l2 = Math.hypot(...d); d = d.map((x) => x / l2); const sx = [-d[1], d[0], 0], l3 = Math.hypot(...sx) || 1; sx[0] /= l3; sx[1] /= l3; const up = [sx[1] * d[2] - 0, -(sx[0] * d[2]), sx[0] * d[1] - sx[1] * d[0]].map((x) => -x); const Q = [sx[0], -d[0], up[0], sx[1], -d[1], up[1], sx[2], -d[2], up[2]]; const M9 = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M9[r * 3 + c] = (1 - w) * WR[o + r * 4 + c] + w * (Q[r * 3] * b[o + c] + Q[r * 3 + 1] * b[o + 4 + c] + Q[r * 3 + 2] * b[o + 8 + c]);
          const col = (c) => [M9[c], M9[3 + c], M9[6 + c]], nrm = (v) => { const q = Math.hypot(...v) || 1; return v.map((x) => x / q); }, dot = (a, q) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2]; const c2 = nrm(col(2)); let c0 = col(0); const k0 = dot(c0, c2); c0 = nrm(c0.map((x, i) => x - k0 * c2[i])); const c1 = [c2[1] * c0[2] - c2[2] * c0[1], c2[2] * c0[0] - c2[0] * c0[2], c2[0] * c0[1] - c2[1] * c0[0]]; for (let r = 0; r < 3; r++) { WR[o + r * 4] = c0[r]; WR[o + r * 4 + 1] = c1[r]; WR[o + r * 4 + 2] = c2[r]; } } }
if (fig.pole && e.r && e.slot !== 'd' && ix.shield != null) { // a standard stays upright in the left hand, swaying a little
        const o = ix.shield * 12, b = RR.b, k = e.loop ? 1 : 1.6, ax = (e.slot === 'r' ? .16 : .05) + .05 * k * Math.sin(t * Math.PI * 2), ay = .06 * k * Math.sin(t * Math.PI * 2 + 1), Q = [ay * 0, 1, ay, -1, 0, -ax, -ax, -ay, 1]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) WR[o + r * 4 + c] = Q[r * 3] * b[o + c] + Q[r * 3 + 1] * b[o + 4 + c] + Q[r * 3 + 2] * b[o + 8 + c]; }
      if (e === list[0] && !f && hj >= 0) headZ = WR[hj * 12 + 11] + .5; put(WR, ii[1], nr, nm);
    }
    const tex = new THREE.DataTexture(data, w, rows, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true; fig.bodyH = headZ; const rig = { tex, clips: out, headZ }; rig.data = data; rig.w = w; rig.ix = ix; rig.nm = nm; rigs.set(key, rig); return rig;
  }

  // ---------- geometry ----------
  function geoFor(h, fig) {
    if (fig.G) return fig.G; const n = fig.n, U16 = (r) => arr(h, r); const p = U16(fig.p), o = arr(h, fig.o), uv = U16(fig.uv), c = arr(h, fig.c), m = arr(h, fig.m), a = arr(h, fig.a), gl = arr(h, fig.gl), st = fig.set === 'static'; const j = st ? null : arr(h, fig.j), w = st ? null : arr(h, fig.w), g = st ? null : arr(h, fig.g); let I = arr(h, fig.i);
    const P = new Uint16Array(n * 4), N = new Int8Array(n * 4), J = new Uint8Array(n * 4), K = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { P[i * 4] = p[i * 3]; P[i * 4 + 1] = p[i * 3 + 1]; P[i * 4 + 2] = p[i * 3 + 2]; P[i * 4 + 3] = st ? 65535 : w[i] * 257; N[i * 4] = o[i * 2]; N[i * 4 + 1] = o[i * 2 + 1]; N[i * 4 + 2] = m[i] >> 1; N[i * 4 + 3] = gl[i] >> 1; if (!st) { J[i * 4] = j[i * 2]; J[i * 4 + 1] = j[i * 2 + 1]; J[i * 4 + 2] = g[i]; } K[i * 4] = c[i * 3]; K[i * 4 + 1] = c[i * 3 + 1]; K[i * 4 + 2] = c[i * 3 + 2]; K[i * 4 + 3] = a[i]; }
    const A = { aPos: new THREE.BufferAttribute(P, 4, true), aNo: new THREE.BufferAttribute(N, 4, true), aJ: new THREE.BufferAttribute(J, 4, false), aCo: new THREE.BufferAttribute(K, 4, true), aUv: new THREE.BufferAttribute(uv, 2, true) };
    let off = 0; const L3 = fig.l.map((q) => { const s = I.slice(off, off + q); off += q; return new THREE.BufferAttribute(s, 1); }); return (fig.G = { A, L: L3 });
  }

  // ---------- materials ----------
  const HEAD = `
attribute vec4 aPos; attribute vec4 aNo; attribute vec4 aJ; attribute vec4 aCo; attribute vec2 aUv; attribute vec4 iPos; attribute vec4 iFx; attribute vec4 iAn;
uniform vec3 uLo; uniform vec3 uSz; uniform float uTime;
#ifndef STATIC
uniform sampler2D uBones;
#endif
varying vec2 vU; varying vec4 vTint; varying vec4 vX;
vec3 octD(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
#ifndef STATIC
void bone(int j, int r, out vec4 a, out vec4 b, out vec4 c) { a = texelFetch(uBones, ivec2(j * 3, r), 0); b = texelFetch(uBones, ivec2(j * 3 + 1, r), 0); c = texelFetch(uBones, ivec2(j * 3 + 2, r), 0); }
void rowsAt(float f, out vec4 A, out vec4 B, out vec4 C) {
  int r0 = int(floor(f)); float k = f - float(r0); int j0 = int(aJ.x + 0.5), j1 = int(aJ.y + 0.5); float w = aPos.w; vec4 a, b, c;
  bone(j0, r0, A, B, C);
#ifndef FAR
  if (k > 0.002) { bone(j0, r0 + 1, a, b, c); A = mix(A, a, k); B = mix(B, b, k); C = mix(C, c, k); }
  if (w < 0.98) { vec4 D, E, G; bone(j1, r0, D, E, G); if (k > 0.002) { bone(j1, r0 + 1, a, b, c); D = mix(D, a, k); E = mix(E, b, k); G = mix(G, c, k); } A = mix(D, A, w); B = mix(E, B, w); C = mix(G, C, w); }
#endif
}
#endif
bool figXf(out vec3 P, out vec3 N) {
  vec3 p = uLo + aPos.xyz * uSz; vec3 n = octD(aNo.xy);
#ifdef STATIC
  N = n; P = p;
#ifdef SWAY
  float sw = sin(uTime * 1.3 + iPos.x * 0.7 + iPos.z * 0.9 + p.x * 1.5) * 0.02 + sin(uTime * 2.7 + iPos.x + p.y * 3.0) * 0.008; P.x += sw * p.z * p.z * SWAY; P.y += sw * 0.6 * p.z * p.z * SWAY;
#endif
#else
  int g = int(aJ.z + 0.5); if (g > 0 && ((int(iFx.y + 0.5) >> g) & 1) == 0) return false;
  vec4 A, B, C; rowsAt(iAn.x, A, B, C); if (iAn.z > 0.01) { vec4 D, E, G; rowsAt(iAn.y, D, E, G); A = mix(A, D, iAn.z); B = mix(B, E, iAn.z); C = mix(C, G, iAn.z); }
  vec4 q = vec4(p, 1.0); P = vec3(dot(A, q), dot(B, q), dot(C, q)); N = vec3(dot(A.xyz, n), dot(B.xyz, n), dot(C.xyz, n));
#endif
  P *= iFx.x; P = vec3(P.x, P.z, -P.y); N = normalize(vec3(N.x, N.z, -N.y)); float c1 = cos(iPos.w), s1 = sin(iPos.w); P = vec3(P.x * c1 + P.z * s1, P.y, -P.x * s1 + P.z * c1) + iPos.xyz; N = vec3(N.x * c1 + N.z * s1, N.y, -N.x * s1 + N.z * c1); return true;
}
`;
  const VMAIN = `vec3 fgP; vec3 fgN; bool fgOn = figXf(fgP, fgN); vU = aUv; vTint = vec4(aCo.rgb * 2.0, aCo.a * 2.0); vX = vec4(aNo.z, aNo.w, iFx.w, iAn.w);`;
  function patch(mat, uni, defs, kind) {
    mat.defines = Object.assign(mat.defines || {}, defs); mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni); sh.vertexShader = HEAD + sh.vertexShader.replace('#include <begin_vertex>', (kind === 'depth' ? VMAIN : '') + 'vec3 transformed = fgP;').replace('#include <project_vertex>', '#include <project_vertex>\nif (!fgOn) gl_Position = vec4(3.0, 3.0, 3.0, 1.0);');
      if (kind !== 'depth') sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', VMAIN + '\nvec3 objectNormal = fgN;');
      const fh = 'uniform sampler2D uMap; uniform sampler2D uMask; uniform float uTime; varying vec2 vU; varying vec4 vTint; varying vec4 vX;\n';
      if (kind === 'depth') { if (defs.CUT) sh.fragmentShader = fh + sh.fragmentShader.replace('#include <map_fragment>', 'if (texture2D(uMask, vU).b > 0.5) discard;'); return; }
      const lit = 'uniform vec3 uTopL; uniform vec3 uHorL; uniform vec3 uGroL; vec3 fgAlb; float fgMe;\n';
      sh.fragmentShader = fh + lit + sh.fragmentShader.replace('#include <map_fragment>', `vec4 fgT = texture2D(uMap, vU); vec3 fgM = texture2D(uMask, vU).rgb;
#ifdef CUT
  if (fgM.b > 0.5) discard;
#endif
  fgT.rgb = fgT.rgb * mix(vec3(1.0), vTint.rgb, fgM.g);
#ifndef STATIC
  fgT.rgb = mix(vec3(dot(fgT.rgb, vec3(0.30, 0.59, 0.11))), fgT.rgb, 0.80);
#endif
  fgAlb = fgT.rgb * vTint.a * (0.93 + 0.14 * vX.z); fgMe = max(vX.x * 1.01, fgM.r) * 0.92; diffuseColor.rgb = vec3(1.0);`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fgT.rgb * vX.y * 3.2 + vec3(1.0, 0.75, 0.4) * vX.w * 0.35;');
      if (defs.CUT) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal); if (dot(normal, vec3(0.0, 0.0, 1.0)) < -0.3) normal = -normal;').replace('#include <output_fragment>', 'outgoingLight = outgoingLight * fgAlb + fgAlb * vec3(0.30, 0.32, 0.24);\n#include <output_fragment>');
      else if (defs.STATIC) sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>', 'outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * fgAlb + totalEmissiveRadiance;\n#include <output_fragment>');
      else sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>', `vec3 fgV = normalize(vViewPosition), fgN = normalize(normal); float fgNV = clamp(dot(fgN, fgV), 0.0, 1.0), fgR = pow(1.0 - fgNV, 3.0); vec3 fgE = reflectedLight.directDiffuse, fgI = reflectedLight.indirectDiffuse + mix(uGroL, uHorL, 0.5 + 0.5 * inverseTransformDirection(fgN, viewMatrix).y) * 0.26;
  outgoingLight = fgAlb * (1.0 - fgMe) * (fgE + fgI + fgR * 0.30) + totalEmissiveRadiance;
  { float ro = mix(0.86, 0.36, fgMe), up = inverseTransformDirection(reflect(-fgV, fgN), viewMatrix).y, wd = mix(0.05, 0.60, ro); vec3 en = mix(uGroL, uHorL, smoothstep(-wd, wd * 0.5, up)); en = mix(en, uTopL, smoothstep(0.10, 1.0, up) * 0.85); vec3 f0 = mix(vec3(0.04), fgAlb, fgMe), fr = f0 + (max(vec3(1.0 - ro), f0) - f0) * fgR * (1.0 - fgNV) * (1.0 - fgNV);
#if NUM_DIR_LIGHTS > 0
    vec3 hv = normalize(fgV + directionalLights[0].direction); float nh = clamp(dot(fgN, hv), 0.0, 1.0), a2 = ro * ro * ro * ro, dn = nh * nh * (a2 - 1.0) + 1.0; outgoingLight += fr * fgE * min(a2 / (dn * dn), 14.0) * 0.32;
#endif
    outgoingLight += fr * en * clamp(vTint.a * 1.05, 0.25, 1.15) * 1.5; }
#include <output_fragment>`);
    }; mat.customProgramCacheKey = () => 'fg' + kind + JSON.stringify(defs); return mat;
  }
  function matsFor(h, fig) {
    if (fig.M) return fig.M; const uni = { uLo: { value: new THREE.Vector3(...fig.lo) }, uSz: { value: new THREE.Vector3(...fig.sz) }, uMap: { value: h.map }, uMask: { value: h.mask }, uTime: F.uni.uTime, uTopL: F.uni.uTopL, uHorL: F.uni.uHorL, uGroL: F.uni.uGroL }; const st = fig.set === 'static', d = {};
    if (st) { d.STATIC = 1; if (/^(fir|oak|birch|bush|fern|grass|dead)/.test(fig.name)) d.CUT = 1; if (/^(fir|oak|birch|bush|fern|grass)/.test(fig.name)) d.SWAY = /^grass|fern/.test(fig.name) ? '4.0' : '0.35'; } else uni.uBones = { value: rigFor(h, fig).tex };
    const side = st && d.CUT ? THREE.DoubleSide : THREE.DoubleSide; const near = patch(new THREE.MeshLambertMaterial({ side }), uni, { ...d }, 'lam'); const far = st ? near : patch(new THREE.MeshLambertMaterial({ side }), uni, { ...d, FAR: 1 }, 'lam'); const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side }), uni, { ...d, FAR: 1 }, 'depth'); return (fig.M = { near, far, depth });
  }

  // ---------- a crowd: every copy of one figure, sorted into detail levels each frame ----------
  class Crowd {
    constructor(h, fig, scene) { this.h = h; this.fig = fig; this.scene = scene; this.L = []; const G = geoFor(h, fig), M = matsFor(h, fig); this.rig = fig.set === 'static' ? null : rigFor(h, fig); for (let k = 0; k < G.L.length; k++) { const g = new THREE.InstancedBufferGeometry(); for (const a in G.A) g.setAttribute(a, G.A[a]); g.setIndex(G.L[k]); const m = new THREE.Mesh(g, k > 1 ? M.far : M.near); m.customDepthMaterial = M.depth; m.frustumCulled = false; m.castShadow = !/^(grass|fern)/.test(fig.name); m.receiveShadow = true; m.visible = false; scene.add(m); this.L.push({ g, m, n: 0, cap: 0, A: null }); } }
    begin() { for (const l of this.L) l.n = 0; }
    // while the shadow picture is drawn every version borrows the shape of the next simpler one
    shade(on) { const I = this.fig.G.L; this.L.forEach((l, k) => { if (l.n) l.g.index = I[on ? Math.min(k + 1, I.length - 1) : k]; }); }
    add(k, x, y, z, yaw, sc, mask, sink, rnd, fa, fb, bl, flash) {
      const l = this.L[k] || this.L[this.L.length - 1]; if (l.n >= l.cap) this.grow(l); const i = l.n++ * 4, A = l.A; const a = A.p.array, b = A.f.array, c = A.a.array; a[i] = x; a[i + 1] = y - sink; a[i + 2] = z; a[i + 3] = yaw; b[i] = sc; b[i + 1] = mask; b[i + 2] = 0; b[i + 3] = rnd; c[i] = fa; c[i + 1] = fb; c[i + 2] = bl; c[i + 3] = flash;
    }
    grow(l) { const cap = Math.max(16, l.cap * 2), mk = (o) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); if (o) a.array.set(o.array); return a; }; const o = l.A || {}; l.A = { p: mk(o.p), f: mk(o.f), a: mk(o.a) }; if (l.g.attributes.iPos) { l.g.dispose(); const G = geoFor(this.h, this.fig); const g = new THREE.InstancedBufferGeometry(); for (const a in G.A) g.setAttribute(a, G.A[a]); g.setIndex(l.g.index); l.g = g; l.m.geometry = g; } l.g.setAttribute('iPos', l.A.p); l.g.setAttribute('iFx', l.A.f); l.g.setAttribute('iAn', l.A.a); l.cap = cap; }
    end() { for (const l of this.L) { l.m.visible = l.n > 0 && l.g.index.count > 0; if (!l.n) continue; l.g.instanceCount = l.n; for (const k of ['p', 'f', 'a']) { const a = l.A[k]; a.updateRange.offset = 0; a.updateRange.count = l.n * 4; a.needsUpdate = true; } } }
    dispose() { for (const l of this.L) { this.scene.remove(l.m); l.g.dispose(); } }
  }
  // where a point of the model (given in its resting pose) is in frame `row`: [across, up, back] before turning
  F.point = (rig, fig, row, j, p) => { const r = Math.max(0, Math.floor(row)), f = row - r, D = rig.data, at = (o, k) => D[o + k * 4] * p[0] + D[o + k * 4 + 1] * p[1] + D[o + k * 4 + 2] * p[2] + D[o + k * 4 + 3], o0 = (r * rig.w + (rig.nm + j) * 3) * 4, o1 = o0 + rig.w * 4, q = (k) => (f > .002 ? at(o0, k) * (1 - f) + at(o1, k) * f : at(o0, k)); return [q(0), q(2), -q(1)]; };
  F.Crowd = Crowd; F.rigFor = rigFor; F.height = (fig) => (fig.bodyH > .5 ? fig.bodyH : fig.lo[2] + fig.sz[2]) * fig.sc * INCH; // up to the top of the head, without weapons and banners
  return F;
})();
