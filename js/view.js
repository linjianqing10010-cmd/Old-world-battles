// ===== 3D battlefield: ground, scenery, light, camera and touch, soldiers and everything they act out =====
var V3 = { on: false, painting: false, ready: false, loading: false, failed: false };
(function () {
  const PPI = 17, INCH = FIG.INCH, TAU = Math.PI * 2; let T, renderer, scene, camera, sun, hemi, sky, ground, water, ovCanvas, ovG, ovTex, ctrlTex, noiseTex, mapSeed = null, ovDirty = true, raf = 0, lastT = 0, clock = 0, slow = 1, slowUntil = 0, shake = 0;
  const TX = {}; const el = () => document.getElementById('board3d'); const lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)); const rnd = (a = 1, b) => (b == null ? Math.random() * a : a + Math.random() * (b - a));
  V3.ovRect = { width: TABLE_W * PPI, height: TABLE_H * PPI };
  // picture steps, from sharp and rich to light: [level of detail, pixels per point]
  const STEPS = [[0, 2.6], [0, 2], [0, 1.7], [1, 1.5], [1, 1.3], [2, 1.2], [2, 1], [3, 1], [3, .85]];
  const Q = { st: 1, auto: true, cap: false, get lv() { return STEPS[this.st][0]; }, set lv(n) { this.st = [1, 3, 5, 7][clamp(n, 0, 3)]; }, get pr() { return Math.min(STEPS[this.st][1], window.devicePixelRatio || 1); }, get sh() { return [2048, 1536, 1024, 1024][this.lv]; }, get lod() { return [1, .8, .6, .45][this.lv]; }, get tuft() { return [1, .75, .4, .2][this.lv]; } };
  Q.load = () => { try { const p = localStorage.getItem('rf_pic'), s = localStorage.getItem('rf_st3'); Q.auto = p == null || p === 'a'; Q.known = Q.auto && s != null; Q.st = clamp(Q.auto ? +(s || 1) : +p === 6 ? 7 : +p, 0, STEPS.length - 1); } catch (e) {} }; Q.load();
  Q.pick = (p) => { try { localStorage.setItem('rf_pic', p); if (p === 'a') localStorage.removeItem('rf_st3'); } catch (e) {} Q.cap = false; Q.auto = p === 'a'; Q.known = false; V3.tuned = false; Q.st = p === 'a' ? 1 : +p; if (V3.on) { sizeIt(); sceneryAt = null; if (Q.auto) V3.tune(); } };
  V3.quality = Q;

  // ---------- start-up ----------
  const MOODS = [
    { name: 'golden evening', sun: '#ffd396', si: 2.55, az: -2.22, el: .48, top: '#335076', hor: '#dfba84', fog: '#c4a67f', amb: '#b4c6de', gr: '#4e3f27', ai: .44, fd: .0066, exp: .93 },
    { name: 'cold morning', sun: '#ffeedd', si: 2.3, az: -.95, el: .58, top: '#466790', hor: '#c8d0d6', fog: '#aeb8be', amb: '#c5d4e6', gr: '#454330', ai: .54, fd: .0078, exp: 1.02 },
    { name: 'storm light', sun: '#e8dcc6', si: 2.05, az: -2.58, el: .68, top: '#273444', hor: '#989d98', fog: '#7c8482', amb: '#a4b2c2', gr: '#373528', ai: .58, fd: .0088, exp: 1.05 }];
  let mood = MOODS[0];
  V3.boot = async function (step = () => {}) { // libraries, animations and scenery shared by every battle
    if (V3.booted) return V3.booted; return (V3.booted = (async () => {
      if (!window.THREE) await FIG.loadScript('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'); step(1); T = THREE; const c = el();
      // colour grading for the whole battlefield: richer colours, deeper shadows, warm light and cool shade
      T.ShaderChunk.encodings_fragment = 'gl_FragColor = linearToOutputTexel( gl_FragColor );\n#if defined( TONE_MAPPING )\n{ vec3 gq = gl_FragColor.rgb; float gy = dot(gq, vec3(0.299, 0.587, 0.114)); gq = mix(vec3(gy), gq, 1.14); gq = pow(max(gq, 0.0), vec3(0.93)); gq = mix(gq, gq * gq * (3.0 - 2.0 * gq), 0.38); gq += mix(vec3(-0.010, 0.0, 0.018), vec3(0.020, 0.007, -0.014), smoothstep(0.10, 0.75, gy)); gl_FragColor.rgb = clamp(gq, 0.0, 1.0); }\n#endif';
      T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if 1
			vec2 sT = vec2( 1.0 ) / shadowMapSize, sQ = shadowCoord.xy * shadowMapSize - 0.5, sF = smoothstep( 0.0, 1.0, fract( sQ ) ), sB = ( floor( sQ ) + 0.5 ) * sT;
			shadow = mix( mix( texture2DCompare( shadowMap, sB, shadowCoord.z ), texture2DCompare( shadowMap, sB + vec2( sT.x, 0.0 ), shadowCoord.z ), sF.x ), mix( texture2DCompare( shadowMap, sB + vec2( 0.0, sT.y ), shadowCoord.z ), texture2DCompare( shadowMap, sB + sT, shadowCoord.z ), sF.x ), sF.y );
		#elif defined( SHADOWMAP_TYPE_PCF )`);
      renderer = new T.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); renderer.domElement.addEventListener('webglcontextrestored', () => { mapSeed = null; sceneryAt = null; ovDirty = true; MAPSEED = null; V3.dirty(); }); /* a phone may drop the 3D memory while the app is in the background: paint the ground again */ if (!renderer.capabilities.isWebGL2) throw new Error('This browser has no WebGL 2'); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false; { const sm = renderer.shadowMap, r0 = sm.render; sm.render = function (a, b, d) { if (!sm.needsUpdate) return; for (const c of crowds.values()) c.shade(true); r0.call(this, a, b, d); for (const c of crowds.values()) c.shade(false); }; }
      await Promise.all([FIG.loadAnims().then(() => step(1)), FIG.loadArmy('world').then(() => step(1)), ...['grass', 'dry', 'dirt', 'rock', 'wood', 'field'].map((n) => FIG.loadTex(`t/${n}.webp`, true).then((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; TX[n] = t; step(1); }))]); init(); if (typeof WorldGLB !== 'undefined') await WorldGLB.init(renderer); if (typeof UnitAssets !== 'undefined') await UnitAssets.init(); if (window.MIAO_YING_PRELOAD) await window.MIAO_YING_PRELOAD();
    })().catch((e) => { V3.booted = null; V3.failed = true; throw e; }));
  };
  V3.steps = 9;
  const PACK = { 'empire-of-man': 'empire', 'orc-and-goblin-tribes': 'orcs', 'kingdom-of-bretonnia': 'bretonnia', 'dwarfen-mountain-holds': 'dwarfs', 'chaos-dwarfs': 'chaosdwarfs', 'warriors-of-chaos': 'woc', 'beastmen-brayherds': 'beastmen', 'tomb-kings-of-khemri': 'tombkings', 'vampire-counts': 'vampires', 'high-elf-realms': 'highelves', 'dark-elves': 'darkelves', 'wood-elf-realms': 'woodelves', skaven: 'skaven', lizardmen: 'lizardmen', 'ogre-kingdoms': 'ogres', 'daemons-of-chaos': 'daemons', 'grand-cathay': 'cathay' };
  V3.pack = PACK; V3.loadArmies = (armies, step = () => {}) => Promise.all([...new Set(armies)].map((a) => FIG.loadArmy(PACK[a]).then(() => step(1))));
  function noise2(n, seed) { const R = mulberry(seed), g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = R(); return (x, y) => { x = ((x % n) + n) % n; y = ((y % n) + n) % n; const i = x | 0, j = y | 0, u = ease(x - i), v = ease(y - j), a = (i + 1) % n, b = (j + 1) % n; return lerp(lerp(g[j * n + i], g[j * n + a], u), lerp(g[b * n + i], g[b * n + a], u), v); }; }
  const N1 = noise2(64, 77), N2 = noise2(64, 991);
  function init() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(38, 1, .1, 420); hemi = new T.HemisphereLight('#c0ccdd', '#4d4028', .5); scene.add(hemi); sun = new T.DirectionalLight('#ffe0b0', 2.4); sun.castShadow = true; scene.add(sun, sun.target);
    { const n = 128, d = new Uint8Array(n * n * 4), a = noise2(8, 5), b = noise2(16, 6), c = noise2(32, 7), e = noise2(64, 8); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, f = (g, k) => g(x * k / n, y * k / n); d[i] = 255 * (f(a, 8) * .55 + f(b, 16) * .3 + f(c, 32) * .15); d[i + 1] = 255 * (f(b, 16) * .5 + f(c, 32) * .3 + f(e, 64) * .2); d[i + 2] = 255 * (f(c, 32) * .6 + f(e, 64) * .4); d[i + 3] = 255; } noiseTex = new T.DataTexture(d, n, n, T.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.magFilter = T.LinearFilter; noiseTex.minFilter = T.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true; }
    ovCanvas = document.createElement('canvas'); ovCanvas.width = TABLE_W * PPI; ovCanvas.height = TABLE_H * PPI; ovG = ovCanvas.getContext('2d'); ovTex = new T.CanvasTexture(ovCanvas); ovTex.encoding = T.sRGBEncoding; ovTex.anisotropy = 8; ovTex.flipY = false; ovTex.premultiplyAlpha = true;
    sky = new T.Mesh(new T.SphereGeometry(300, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uSun: { value: new T.Vector3() }, uSC: { value: new T.Color() }, tN: { value: noiseTex }, uT: FIG.uni.uTime }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: `uniform vec3 uTop, uHor, uSun, uSC; uniform sampler2D tN; uniform float uT; varying vec3 vD; void main() { vec3 d = normalize(vD); float h = max(d.y, 0.0); vec3 c = mix(uHor, uTop, pow(h, 0.55)); float s = max(dot(d, uSun), 0.0); c += uSC * (pow(s, 380.0) * 3.0 + pow(s, 14.0) * 0.28); if (d.y > 0.02) { vec2 p = d.xz / (d.y + 0.12); float n = texture2D(tN, p * 0.05 + uT * 0.0006).r * 0.6 + texture2D(tN, p * 0.14 - uT * 0.0009).g * 0.4; float k = smoothstep(0.46, 0.72, n) * smoothstep(0.02, 0.22, d.y); c = mix(c, mix(uHor * 0.72, uHor * 1.12 + uSC * 0.12, smoothstep(0.5, 0.8, n)), k * 0.8); } gl_FragColor = vec4(c, 1.0); #include <tonemapping_fragment>
      #include <encodings_fragment>
      }`.replace('gl_FragColor = vec4(c, 1.0); #include', 'gl_FragColor = vec4(c, 1.0);\n#include') })); sky.renderOrder = 4; sky.frustumCulled = false; scene.add(sky); scene.fog = new T.FogExp2('#c2a888', .006);
    FXS.init(); input(); window.addEventListener('resize', () => V3.on && sizeIt()); document.addEventListener('visibilitychange', () => { lastT = 0; if (!document.hidden) kick(); }); V3.ready = true;
  }
  const lin = (h) => new T.Color(h).convertSRGBToLinear();
  function setMood(m) {
    mood = m; const dir = new T.Vector3(Math.cos(m.az) * Math.cos(m.el), Math.sin(m.el), Math.sin(m.az) * Math.cos(m.el)); mood.dir = dir; sun.color = lin(m.sun); sun.intensity = m.si; hemi.color = lin(m.amb); hemi.groundColor = lin(m.gr); hemi.intensity = m.ai * 1.28; const u = sky.material.uniforms; u.uTop.value = lin(m.top); u.uHor.value = lin(m.hor); FIG.uni.uTopL.value = lin(m.top).multiplyScalar(1.5); FIG.uni.uHorL.value = lin(m.hor); FIG.uni.uGroL.value = lin(m.gr).multiplyScalar(.55); u.uSun.value = dir; u.uSC.value = lin(m.sun); scene.fog.color = lin(m.fog); scene.fog.density = m.fd; renderer.toneMappingExposure = m.exp;
}

  // ---------- ground ----------
  function segD(x, y, a, b) { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / L, 0, 1); return Math.hypot(x - a.x - t * dx, y - a.y - t * dy); }
  const outside = (x, y) => Math.hypot(Math.max(0, -x, x - TABLE_W), Math.max(0, -y, y - TABLE_H));
  function heightAt(x, y) {
    const o = outside(x, y); let h = (N1(x * .22, y * .22) - .5) * .22 + (N2(x * .7, y * .7) - .5) * .06; if (o > 0) { const k = sm(1, 30, o); h += k * (1.2 + 7.5 * N1(x * .045 + 9, y * .045 + 4) ** 1.5 + 2.2 * N2(x * .12, y * .12)); } if (!G.map) return h; let wet = 0;
    for (const f of G.map.features) {
      if (f.kind === 'hill') { const d = Math.hypot((x - f.c.x) / (f.r * 1.25), (y - f.c.y) / (f.r * .85)); if (d < 1.15) h += 1.55 * (1 - sm(.38, 1.12, d)); }
      else if (f.kind === 'river') { let d = 1e9; for (let i = 1; i < f.pts.length; i++) d = Math.min(d, segD(x, y, f.pts[i - 1], f.pts[i])); if (d < f.w / 2 + 1) wet = Math.max(wet, 1 - sm(f.w / 2 - .5, f.w / 2 + .9, d)); }
      else if (f.kind === 'pond') { const d = Math.hypot((x - f.c.x) / f.r, (y - f.c.y) / (f.r * .82)); if (d < 1.2) wet = Math.max(wet, 1 - sm(.72, 1.18, d)); }
    }
    return wet ? lerp(h, -.42, wet) : h;
  }
  V3.heightAt = (x, y) => heightAt(x, y); const hy = (x, y) => Math.max(-.16, heightAt(x, y));
  const bez = (p, t) => { const u = 1 - t; return { x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x, y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y }; };
  function paintControl() { // red: bare earth, green: forest floor, blue: ploughed field
    const k = 4, c = document.createElement('canvas'); c.width = TABLE_W * k; c.height = TABLE_H * k; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; const R = mulberry(((G.map && G.map.seed) || 1) ^ 0x77), F = (G.map && G.map.features) || []; const disc = (x, y, r, col) => { const q = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k); q.addColorStop(0, col); q.addColorStop(.55, col); q.addColorStop(1, '#000'); g.fillStyle = q; g.beginPath(); g.arc(x * k, y * k, r * k, 0, 7); g.fill(); };
    for (let i = 0; i < 26; i++) disc(R() * TABLE_W, R() * TABLE_H, 1 + R() * 3, `rgb(${70 + R() * 90 | 0},0,0)`); g.lineCap = g.lineJoin = 'round';
    for (const f of F) {
      if (f.kind === 'road') for (const [w, a] of [[f.w + 1.6, 70], [f.w + .6, 90], [f.w * .8, 110]]) { g.strokeStyle = `rgb(${a},0,0)`; g.lineWidth = w * k; g.beginPath(); for (let t = 0; t <= 1.001; t += .02) { const q = bez(f.p, t); t ? g.lineTo(q.x * k, q.y * k) : g.moveTo(q.x * k, q.y * k); } g.stroke(); }
      if (f.kind === 'river') { g.strokeStyle = 'rgb(200,0,0)'; g.lineWidth = (f.w + 1.3) * k; g.beginPath(); f.pts.forEach((q, i) => (i ? g.lineTo(q.x * k, q.y * k) : g.moveTo(q.x * k, q.y * k))); g.stroke(); }
      if (f.kind === 'pond') disc(f.c.x, f.c.y, f.r * 1.5, 'rgb(220,0,0)'); if (f.kind === 'house') disc(f.c.x, f.c.y, 3.4, 'rgb(170,0,0)'); if (f.kind === 'wood') disc(f.c.x, f.c.y, f.r * 1.35, 'rgb(0,230,0)');
      if (f.kind === 'field') { g.save(); g.translate(f.c.x * k, f.c.y * k); g.rotate(f.a); g.fillStyle = 'rgb(0,0,255)'; g.fillRect(-f.w / 2 * k, -f.h / 2 * k, f.w * k, f.h * k); g.restore(); }
    }
    ctrlTex && ctrlTex.dispose(); ctrlTex = new T.CanvasTexture(c); ctrlTex.flipY = false; ctrlTex.generateMipmaps = false; ctrlTex.minFilter = T.LinearFilter; return ctrlTex;
  }
  V3.uNear = { value: 1 }; let ground0 = [], bakeS = null;
  function bakeGround(w, h, box, fl, ins) {
    if (!bakeS) { bakeS = { sc: new T.Scene(), cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; bakeS.m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tG: { value: TX.grass }, tY: { value: TX.dry }, tD: { value: TX.dirt }, tW: { value: TX.wood }, tF: { value: TX.field }, tN: { value: noiseTex }, tC: { value: null }, uF: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uI: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `uniform sampler2D tG, tY, tD, tW, tF, tN, tC; uniform vec4 uF, uB; uniform float uI; varying vec2 vU; void main() { vec2 p = uB.xy + vU * uB.zw; vec4 n1 = texture2D(tN, p * 0.017), n2 = texture2D(tN, p * 0.075 + 0.31); vec3 ct = texture2D(tC, clamp(p / vec2(${TABLE_W.toFixed(1)}, ${TABLE_H.toFixed(1)}), 0.0, 1.0)).rgb * uI;
  vec3 a = texture2D(tG, p * 0.135).rgb, b = texture2D(tY, p * 0.12 + 0.4).rgb, a2 = texture2D(tG, p * 0.036 + 0.2).rgb; a = mix(a, a2, 0.38); vec3 gc = mix(a, b, smoothstep(0.42, 0.64, n1.r + (n2.g - 0.5) * 0.35)); float br = (n2.r - 0.5) * 0.9 + (n2.b - 0.5) * 0.35;
  float kD = smoothstep(0.34, 0.62, ct.r * 1.15 + br * 0.42 * step(0.05, ct.r)), kW = smoothstep(0.30, 0.62, ct.g + br * 0.35 * step(0.05, ct.g)); gc = mix(gc, texture2D(tW, p * 0.16).rgb * 0.95, kW); gc = mix(gc, texture2D(tD, p * 0.15).rgb, kD);
  vec2 q = vec2((p.x - uF.x) * uF.z - (p.y - uF.y) * uF.w, (p.x - uF.x) * uF.w + (p.y - uF.y) * uF.z); float kF = smoothstep(0.42, 0.56, ct.b + br * 0.12); gc = mix(gc, texture2D(tF, q.yx * 0.22).rgb, kF); gc *= 0.74 + 0.52 * n1.g; gl_FragColor = vec4(sqrt(clamp(gc, 0.0, 1.0)), clamp(max(kD, max(kW, kF)), 0.0, 1.0)); }` }); bakeS.sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), bakeS.m)); bakeS.sc.children[0].frustumCulled = false; }
    const u = bakeS.m.uniforms; if (ins) u.tC.value = paintControl(); u.uF.value.set(fl.c.x, fl.c.y, Math.cos(-fl.a), Math.sin(-fl.a)); u.uB.value.set(...box); u.uI.value = ins; const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); rt.texture.anisotropy = 6; rt.texture.wrapS = rt.texture.wrapT = T.ClampToEdgeWrapping; const ae = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(rt); renderer.render(bakeS.sc, bakeS.cam); renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = ae; return rt;
  }
  function buildGround() {
    for (const r of ground0) r.dispose(); ground0 = [];
    mapSeed = G.map ? G.map.seed : null; setMood(MOODS[(mapSeed || 0) % MOODS.length]); for (const m of [ground, water]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
    const ax = [], ay = []; const E = 74; for (let v = -E; v < 0; v += 3.7) ax.push(v); for (let v = 0; v <= TABLE_W; v += .6) ax.push(v); for (let v = 3.7; v <= E; v += 3.7) ax.push(TABLE_W + v); for (let v = -E; v < 0; v += 3.7) ay.push(v); for (let v = 0; v <= TABLE_H; v += .6) ay.push(v); for (let v = 3.7; v <= E; v += 3.7) ay.push(TABLE_H + v);
    const nx = ax.length, ny = ay.length, P = new Float32Array(nx * ny * 3), I = new Uint32Array((nx - 1) * (ny - 1) * 6); let o = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P[o++] = ax[i]; P[o++] = heightAt(ax[i], ay[j]); P[o++] = ay[j]; } o = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; I[o++] = a; I[o++] = a + nx; I[o++] = a + 1; I[o++] = a + 1; I[o++] = a + nx; I[o++] = a + nx + 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); const fl = (G.map && G.map.features.find((f) => f.kind === 'field')) || { c: { x: 0, y: 0 }, a: 0, tone: 0 };
    const inn = bakeGround(2048, 1365, [0, 0, TABLE_W, TABLE_H], fl, 1), out = bakeGround(1024, 912, [-E, -E, TABLE_W + 2 * E, TABLE_H + 2 * E], fl, 0), U = { tI: { value: inn.texture }, tU: { value: out.texture }, tG: { value: TX.grass }, tD: { value: TX.dirt }, tO: { value: ovTex }, uNear: V3.uNear }; const m = new T.MeshLambertMaterial(); ground0 = [inn, out];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vW; varying vec3 vNw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vNw = normal;');
      s.fragmentShader = `uniform sampler2D tI, tU, tG, tD, tO; uniform float uNear; varying vec3 vW; varying vec3 vNw; vec4 gOv; const vec3 gL = vec3(0.34);\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 p = vW.xz; vec2 tb = p / vec2(${TABLE_W.toFixed(1)}, ${TABLE_H.toFixed(1)}); float ins = step(0.0, tb.x) * step(tb.x, 1.0) * step(0.0, tb.y) * step(tb.y, 1.0);
  vec4 mc = mix(texture2D(tU, (p + ${E.toFixed(1)}) / vec2(${(TABLE_W + 2 * E).toFixed(1)}, ${(TABLE_H + 2 * E).toFixed(1)})), texture2D(tI, tb), ins); vec3 gc = mc.rgb * mc.rgb;
  if (uNear > 0.0) { vec2 g1 = p * 0.135, g2 = p * 0.15; float lo = mix(4.6, 2.2, ins), a = dot(texture2D(tG, g1).rgb, gL), b = dot(textureLod(tG, g1, lo).rgb, gL), c = dot(texture2D(tD, g2).rgb, gL), d = dot(textureLod(tD, g2, lo).rgb, gL); gc *= mix(1.0, clamp(mix((a + 0.012) / (b + 0.012), (c + 0.012) / (d + 0.012), mc.a), 0.35, 2.1), uNear * clamp(1.7 - length(vViewPosition) / 26.0, 0.0, 1.0)); }
  float st = smoothstep(0.86, 0.66, vNw.y); gc = mix(gc, vec3(0.115, 0.094, 0.066), st * 0.5); float ed = max(max(-tb.x * ${TABLE_W.toFixed(1)}, (tb.x - 1.0) * ${TABLE_W.toFixed(1)}), max(-tb.y * ${TABLE_H.toFixed(1)}, (tb.y - 1.0) * ${TABLE_H.toFixed(1)})); gc *= mix(1.0, 0.60, smoothstep(0.0, 1.2, ed)); if (vW.y < -0.02) gc *= mix(1.0, 0.55, smoothstep(-0.02, -0.3, vW.y));
  gOv = ins * texture2D(tO, tb); diffuseColor.rgb = gc;`)
        .replace('#include <output_fragment>', 'outgoingLight = outgoingLight * (1.0 - gOv.a * 0.9) + gOv.rgb * 0.95;\n#include <output_fragment>'); }; m.customProgramCacheKey = () => 'ground6';
    ground = new T.Mesh(g, m); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 3; scene.add(ground); buildWater(); buildScenery(); CORPSES.length = 0; ARROWS.length = 0;
  }
  function buildWater() {
    water = null; if (!G.map) return; const P = [], D = [], I = [], id = new Map(), st = .5, L = -.17; const at = (i, j) => { const k = i * 4096 + j; let n = id.get(k); if (n == null) { const x = i * st, y = j * st; n = P.length / 3; P.push(x, L, y); D.push(L - heightAt(x, y)); id.set(k, n); } return n; };
    const box = (x0, y0, x1, y1) => { for (let i = Math.floor(x0 / st); i < x1 / st; i++) for (let j = Math.floor(y0 / st); j < y1 / st; j++) { const c = i * 4096 + j + .5; if (id.has(c)) continue; id.set(c, 1); const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]; if (Math.max(...q.map((n) => D[n])) > 0) I.push(q[0], q[2], q[1], q[1], q[2], q[3]); } };
    for (const f of G.map.features) { if (f.kind === 'river') { const w = f.w / 2 + 1.5; for (let i = 1; i < f.pts.length; i++) { const a = f.pts[i - 1], b = f.pts[i]; box(Math.min(a.x, b.x) - w, Math.min(a.y, b.y) - w, Math.max(a.x, b.x) + w, Math.max(a.y, b.y) + w); } } if (f.kind === 'pond') box(f.c.x - f.r * 1.3, f.c.y - f.r * 1.1, f.c.x + f.r * 1.3, f.c.y + f.r * 1.1); }
    if (!I.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aD', new T.Float32BufferAttribute(D, 1)); g.setIndex(I); const m = new T.MeshLambertMaterial({ transparent: true, depthWrite: false }), u = sky.material.uniforms;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { tN: { value: noiseTex }, uTime: FIG.uni.uTime, uTop: u.uTop, uHor: u.uHor, uSun: u.uSun, uSC: u.uSC, uCam: { value: camera.position } }); s.vertexShader = 'attribute float aD; varying vec3 vW; varying float vD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vD = aD;');
      s.fragmentShader = `uniform sampler2D tN; uniform float uTime; uniform vec3 uTop, uHor, uSun, uSC, uCam; varying vec3 vW; varying float vD; vec3 wN; float sh0;
  vec2 rip(vec2 u) { const float e = 0.006; return vec2(texture2D(tN, u + vec2(e, 0.0)).b - texture2D(tN, u - vec2(e, 0.0)).b, texture2D(tN, u + vec2(0.0, e)).b - texture2D(tN, u - vec2(0.0, e)).b); }\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 p = vW.xz; float fd = length(vViewPosition); vec2 w = rip(p * 0.09 + uTime * vec2(0.006, 0.004)) + 0.8 * rip(p * 0.15 - uTime * vec2(0.005, 0.008)) + 0.5 * rip(p * 0.31 + uTime * vec2(-0.009, 0.007)) * clamp(20.0 / fd, 0.0, 1.0); float wa = 0.34 * clamp(30.0 / (8.0 + fd), 0.25, 1.0); wN = normalize(vec3(-w.x * wa, 1.0, -w.y * wa)); sh0 = smoothstep(0.0, 0.05, vD); float dp = smoothstep(0.02, 0.23, vD); diffuseColor.rgb = mix(vec3(0.13, 0.13, 0.075), vec3(0.018, 0.050, 0.050), dp); diffuseColor.a = sh0 * mix(0.55, 0.95, dp);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);')
        .replace('#include <output_fragment>', `vec3 Vw = normalize(uCam - vW); float lit = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / (dot(diffuseColor.rgb, vec3(1.0)) * 0.35 + 1e-4), 0.0, 1.0); vec3 Rw = reflect(-Vw, wN); Rw.y = abs(Rw.y); float fr = 0.035 + 0.75 * pow(1.0 - max(dot(Vw, wN), 0.0), 4.0); vec3 skc = mix(uHor, uTop, pow(clamp(Rw.y, 0.0, 1.0), 0.5)) * 0.9; float gl = pow(max(dot(Rw, uSun), 0.0), 260.0);
  outgoingLight = mix(outgoingLight, skc, fr) + uSC * min(gl * 2.4, 0.95) * lit; float fo = (1.0 - smoothstep(0.015, 0.085, vD + (texture2D(tN, p * 0.42 + uTime * 0.012).r - 0.5) * 0.065)) * 0.28; outgoingLight += vec3(0.84, 0.86, 0.78) * fo; diffuseColor.a = max(diffuseColor.a, sh0 * min(1.0, fr + gl)); \n#include <output_fragment>`); }; m.customProgramCacheKey = () => 'water5'; water = new T.Mesh(g, m); water.receiveShadow = true; water.renderOrder = 1; scene.add(water);
  }

  // ---------- scenery ----------
  let props = [], tufts = [], crowds = new Map(), sceneryAt = null;
  const crowd = (key, name) => { const k = key + '/' + name; if (!crowds.has(k)) { const [b, alt] = name.split('#'); let f = FIG.get(key, b); if (!f) return null; if (alt) f = Object.assign({}, f, { set: f.mount || alt === 'pole' && /^(sh|zo|wz)$/.test(f.set) ? f.set : 'sh', pole: alt === 'pole', M: undefined }); crowds.set(k, new FIG.Crowd(FIG.packs[key], f, scene)); } return crowds.get(k); };
  function buildScenery() {
    props = []; tufts = []; sceneryAt = null; const R = mulberry((mapSeed || 7) ^ 0x51ed), F = (G.map && G.map.features) || []; const wild = R() < .5; const add = (f, x, y, s, yaw, tree) => props.push({ f, x, y, s, yaw: yaw == null ? R() * TAU : yaw, h: heightAt(x, y), tree, k: 1, rnd: R() }); const pick = (a) => a[(R() * a.length) | 0]; const wet = (x, y, m = 0) => F.some((f) => (f.kind === 'river' ? f.pts.some((q) => Math.hypot(q.x - x, q.y - y) < f.w / 2 + 1 + m) : f.kind === 'pond' ? Math.hypot(q0(x, f.c.x, f.r), q0(y, f.c.y, f.r * .82)) < 1.15 + m * .2 : f.kind === 'house' ? Math.hypot(f.c.x - x, f.c.y - y) < 2.2 + m : false)); const road = F.find((f) => f.kind === 'road'); const rp = []; if (road) for (let t = 0; t <= 1; t += .02) rp.push(bez(road.p, t)); const onRoad = (x, y, m = 0) => rp.some((q) => Math.hypot(q.x - x, q.y - y) < 1 + m); const trees = wild ? ['fir0', 'fir1', 'fir2', 'fir0', 'birch0'] : ['oak0', 'oak1', 'oak2', 'oak1', 'birch0'];
    for (const f of F) {
      if (f.kind === 'wood') { for (const t of f.trees.slice(0, 26)) add(pick(trees), t.x, t.y, .62 + t.r * .38, null, true); for (let i = 0; i < 9; i++) { const a = R() * TAU, d = Math.sqrt(R()) * f.r; add(R() < .5 ? 'fern' : 'bush0', f.c.x + Math.cos(a) * d, f.c.y + Math.sin(a) * d, .8 + R() * .5, null, true); } add('rock1', f.c.x + f.r * .5, f.c.y + f.r * .4, .9); }
      if (f.kind === 'house') { add('house', f.c.x, f.c.y, 1, -f.a); add('barrel', f.c.x + 1.75 * Math.cos(f.a) - .5 * Math.sin(f.a), f.c.y + 1.75 * Math.sin(f.a) + .5 * Math.cos(f.a), 1); for (const [dx, dy, r] of [[2.3, .9, 1.4], [-2.2, 1.0, 1.7]]) add('fence', f.c.x + dx * Math.cos(f.a) - dy * Math.sin(f.a), f.c.y + dx * Math.sin(f.a) + dy * Math.cos(f.a), 1, -f.a + r); }
      if (f.kind === 'field') for (const [u, v, r, L] of [[0, -.5, 0, f.w], [0, .5, 0, f.w], [-.5, 0, Math.PI / 2, f.h], [.5, 0, Math.PI / 2, f.h]]) { const n = Math.max(1, Math.round(L / 2.2)); for (let i = 0; i < n; i++) { if (R() < .22) continue; const s = (i + .5) / n - .5, lx = r ? u * f.w : s * f.w, ly = r ? s * f.h : v * f.h; add('fence', f.c.x + lx * Math.cos(f.a) - ly * Math.sin(f.a), f.c.y + lx * Math.sin(f.a) + ly * Math.cos(f.a), 1, -f.a + r); } }
      if (f.kind === 'hill') { add('rock0', f.c.x - f.r * .7, f.c.y + f.r * .5, 1.5 + R()); add('rock1', f.c.x + f.r * .85, f.c.y - f.r * .2, 1.2 + R()); add('rock2', f.c.x - f.r * .3, f.c.y - f.r * .65, 1.1 + R() * .7); if (R() < .75) add('ruin', f.c.x + f.r * .15, f.c.y - f.r * .25, .95); }
      if (f.kind === 'river') {
        for (let i = 1; i < f.pts.length; i++) {
          const a = f.pts[i - 1], b = f.pts[i], ang = Math.atan2(b.y - a.y, b.x - a.x);
          for (let s = 0; s < 3; s++) {
            const k = (s + R() * .7) / 3, rx = lerp(a.x, b.x, k), ry = lerp(a.y, b.y, k), side = R() < .5 ? 1 : -1;
            const bx = rx - Math.sin(ang) * side * (f.w / 2 + .35 + R() * .55), by = ry + Math.cos(ang) * side * (f.w / 2 + .35 + R() * .55);
            add(R() < .45 ? 'fern' : R() < .7 ? 'bush0' : pick(['rock0', 'rock2', 'rock3']), bx, by, .55 + R() * .55, null, true);
          }
        }
        // Stone ford / stepping rocks where the road or centreline crosses the river
        const mid = f.pts[Math.floor(f.pts.length / 2)];
        if (mid) for (let k = -2; k <= 2; k++) add(pick(['rock1', 'rock3']), mid.x + k * .55 + (R() - .5) * .3, mid.y + (R() - .5) * .9, .55 + R() * .35);
      }
      if (f.kind === 'pond') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + R() * .35; add(R() < .5 ? 'fern' : pick(['rock0', 'rock2', 'bush0']), f.c.x + Math.cos(a) * f.r * 1.05, f.c.y + Math.sin(a) * f.r * .88, .55 + R() * .45, null, true); }
      if (f.kind === 'rocks') for (const r of f.list) if (!wet(r.x, r.y)) add(pick(['rock0', 'rock1', 'rock2', 'rock3']), r.x, r.y, r.r * 2.1);
    }
    // Roadside storytelling clutter (fences, boulders, ruins, fallen dead wood)
    for (let i = 0; i < rp.length; i += 6) {
      const q = rp[i], side = R() < .5 ? 1 : -1, ox = q.x + (R() - .5) * 1.4, oy = q.y + side * (1.8 + R() * 1.4);
      if (outside(ox, oy) > 0 || wet(ox, oy, .5)) continue;
      const roll = R();
      if (roll < .35) add('fence', ox, oy, .95, R() * Math.PI);
      else if (roll < .55) add('rock2', ox, oy, .5 + R() * .45);
      else if (roll < .72) add('bush1', ox, oy, .55 + R() * .4, null, true);
      else if (roll < .84) add('barrel', ox, oy, .95);
    }
    for (let i = 0; i < 22; i++) { const x = R() * TABLE_W, y = R() * TABLE_H; if (!wet(x, y) && !onRoad(x, y)) add(R() < .62 ? 'bush1' : R() < .82 ? 'bush0' : 'fern', x, y, .65 + R() * .55, null, true); }
    for (let i = 0; i < 300; i++) { const x = -60 + R() * (TABLE_W + 120), y = -55 + R() * (TABLE_H + 110), o = outside(x, y); if (o < 3.5 || (rp.length && Math.abs(y - (x < 0 ? rp[0].y : rp[rp.length - 1].y)) < 3 && (x < 0 || x > TABLE_W))) continue; const d = N1(x * .06 + 3, y * .06 + 8); if (o < 45 && d < .42 && R() < .8) continue; add(pick(trees), x, y, 1.0 + R() * .55, null, false); }
    for (let i = 0; i < 24; i++) { const a = R() * TAU, x = TABLE_W / 2 + Math.cos(a) * (40 + R() * 16), y = TABLE_H / 2 + Math.sin(a) * (30 + R() * 14); if (outside(x, y) > 2.5) add(pick(['rock0', 'rock1', 'dead0', 'dead1', 'bush0']), x, y, 1 + R() * 1.4); }
    for (let i = 0; i < 11500; i++) { const x = R() * (TABLE_W + 12) - 6, y = R() * (TABLE_H + 12) - 6; if (N2(x * .16, y * .16) < .28 || wet(x, y) || onRoad(x, y, .1)) continue; const w = F.some((f) => f.kind === 'field' && Math.hypot(f.c.x - x, f.c.y - y) < f.r); if (w) continue; tufts.push({ f: R() < .42 ? 'grass0' : R() < .68 ? 'grass2' : 'grass1', x, y, h: heightAt(x, y), s: .55 + R() * .82, yaw: R() * TAU, rnd: R() }); }
    for (const [k, c] of crowds) if (!k.startsWith('world/')) c.begin();
  }
  const q0 = (v, c, r) => (v - c) / r;
  function drawScenery(cx, cz) { // trees near models shrink out of the way; grass only close to the camera
    const cp = camera.position, W = {}; for (const [k, c] of crowds) if (k.startsWith('world/')) c.begin(); const near = Math.min(70, 14 + cam.dist * 1.1), tr = clamp(31 - cam.dist * .36, 11, 26) * Q.tuft;
    for (const p of props) { const c = W[p.f] || (W[p.f] = crowd('world', p.f)); if (!c || p.k < .03) continue; const d = Math.hypot(p.x - cp.x, p.y - cp.z, cp.y * .7); c.add(d < near * Q.lod ? 0 : 2, p.x, p.h - .03, p.y, p.yaw, p.s * p.k, 0, 0, p.rnd, 0, 0, 0, 0); }
    if (cam.dist < 50) for (const p of tufts) { const d = Math.hypot(p.x - cx, p.y - cz); if (d > tr) continue; const e = cp.y < 4.5 ? Math.hypot(p.x - cp.x, p.y - cp.z) - 3 : 9; if (e <= 0) continue; /* no leaves right in front of the lens */ const c = W[p.f] || (W[p.f] = crowd('world', p.f)); c.add(0, p.x, p.h - .02, p.y, p.yaw, p.s * ease(Math.min(1, (tr - d) / 5, e / 2)), 0, 0, p.rnd, 0, 0, 0, 0); }
    for (const k in W) W[k] && W[k].end(); for (const [k, c] of crowds) if (k.startsWith('world/') && !W[k.slice(6)]) c.end();
  }

  // ---------- which figure stands for which model ----------
  const VAR = [['/spear', /spear/i], ['/crossbow', /crossbow/i], ['/halberd', /halberd/i], ['/dual', /additional hand/i], ['/bow', /shortbow|warbow|longbow/i], ['/fireglaive', /fireglaive/i], ['/blowpipe', /blowpipe/i], ['/shield', /shield/i]];
  const CART = { 'skeleton-chariots': ['x:horse', 'x:crew', 'x:crew2'], 'orc-boar-chariots': ['x:boar', 'x:crew', 'x:crew'], 'goblin-wolf-chariot': ['x:boar', 'x:crew', 'x:crew2'], 'snotling-pump-wagon': ['x:boar', 'x:crew', 'x:crew2'], 'tuskgor-chariots': ['x:boar', 'x:crew', 'x:crew2'], 'razorgor-chariot': ['x:boar', 'x:crew', 'x:crew2'], 'chaos-chariot-core': ['x:horse', 'x:crew', 'x:crew'], 'gorebeast-chariot': ['x:horse', 'x:crew', 'x:crew'], 'lion-chariot-of-chrace': ['x:lion', 'x:crew', 'x:crew'], 'tiranoc-chariot': ['x:lion', 'x:crew', 'x:crew'], 'lothern-skycutter': ['x:lion', 'x:crew', 'x:crew'], 'cold-one-chariots': ['x:cold', 'x:crew', 'x:crew2'], 'scourgerunner-chariot': ['x:cold', 'x:crew', 'x:crew2'], 'seeker-chariot-of-slaanesh': ['x:seek', 'x:crew', 'x:crew'], 'exalted-seeker-chariot-of-slaanesh': ['x:seek', 'x:crew', 'x:crew'], 'hellflayer-of-slaanesh': ['x:seek', 'x:crew', 'x:crew'], 'skull-cannon-of-khorne': ['x:seek', 'x:crew', 'x:crew'] };
  const PROXY = {
    mortar: 'great-cannon', 'steam-tank': 'great-cannon', fanatics: 'night-goblin-mob',
    // Wave A: Lizardmen
    'slann-mage-priest': 'c:skink-priest', 'skink-chief': 'c:skink-priest', 'jungle-swarms': 'skink-skirmishers',
    'terradon-riders': 'cold-one-riders', 'ripperdactyl-riders': 'cold-one-riders',
    'razordon-pack': 'kroxigors', 'salamander-pack': 'kroxigors',
    'ancient-stegadon': 'stegadon', bastiladon: 'stegadon', troglodon: 'stegadon', carnosaur: 'stegadon',
    // Wave A: Daemons of Chaos
    'lord-of-change': 'c:bloodthirster', 'great-unclean-one': 'c:bloodthirster', 'keeper-of-secrets': 'c:bloodthirster',
    'daemon-prince-daemons': 'c:bloodthirster', 'daemonic-herald-of-slaanesh': 'daemonettes-of-slaanesh',
    'blue-horrors-of-tzeentch': 'pink-horrors-of-tzeentch-core', 'brimstone-horrors-of-tzeentch': 'pink-horrors-of-tzeentch-core',
    'chaos-furies': 'daemonettes-of-slaanesh', nurglings: 'plaguebearers-of-nurgle',
    'bloodcrushers-of-khorne': 'flesh-hounds-of-khorne-core', 'flamers-of-tzeentch': 'pink-horrors-of-tzeentch-core',
    'fiends-of-slaanesh': 'beasts-of-nurgle', 'plague-drones-of-nurgle': 'beasts-of-nurgle',
    'screamers-of-tzeentch': 'seekers-of-slaanesh-core', 'soul-grinder': 'c:bloodthirster',
    // Wave A: Vampire Counts
    'strigoi-ghoul-king': 'c:vampire-count', 'vampire-thrall': 'c:vampire-count', 'wight-king': 'c:wight-lord',
    'cairn-wraith': 'c:master-necromancer', 'tomb-banshee': 'c:master-necromancer',
    'dire-wolves': 'black-knights-core', 'bat-swarms': 'crypt-ghouls', 'fell-bats': 'crypt-ghouls',
    'spirit-hosts': 'skeleton-warriors', 'corpse-cart': 'zombies', vargheists: 'crypt-horrors',
    hexwraiths: 'black-knights-core', 'black-coach': 'black-knights-core', varghulf: 'crypt-horrors',
    'mortis-engine': 'terrorgheist', 'zombie-dragon': 'terrorgheist',
    // Wave B: Dwarfs, High Elves, Wood Elves
    runelord: 'c:runesmith', engineer: 'c:thane', 'daemon-slayer': 'slayers', 'dragon-slayer': 'slayers',
    'anvil-of-doom': 'cannon', miners: 'dwarf-warriors', irondrakes: 'thunderers',
    gyrocopter: 'organ-gun', gyrobomber: 'organ-gun', 'grudge-thrower': 'cannon',
    'bolt-thrower-dwarf': 'cannon', 'flame-cannon': 'organ-gun',
    archmage: 'c:mage', 'dragon-mage': 'c:mage', 'handmaiden-of-the-everqueen': 'c:noble',
    'lothern-sea-guard': 'elven-spearmen', 'dragon-princes': 'silver-helms',
    'shadow-warriors': 'elven-archers', 'sisters-of-avelorn': 'elven-archers',
    'flamespyre-phoenix': 'frostheart-phoenix-', 'great-eagle-he': 'frostheart-phoenix-',
    'sun-dragon': 'frostheart-phoenix-', merwyrm: 'frostheart-phoenix-',
    spellweaver: 'c:spellsinger', shadowdancer: 'wardancers', waystalker: 'deepwood-scouts-core',
    branchwraith: 'dryads', 'treeman-ancient': 'treeman', 'warhawk-riders': 'glade-riders',
    'sisters-of-the-thorn': 'glade-riders', waywatchers: 'deepwood-scouts-core', 'forest-dragon': 'treeman',
    // Wave C: Grand Cathay, WoC, Beastmen, Tomb Kings, Chaos Dwarfs, Dark Elves, Skaven, Ogres, Empire, Orcs
    'miao-ying': 'cathayan-sentinel', 'shugengan-lord': 'c:astromancer', 'shugengan-general': 'jade-lancers-core',
    'lord-magistrate': 'c:gate-master', strategist: 'c:gate-master', 'longma-riders': 'jade-lancers-core',
    'fire-rain-rocket': 'cathayan-grand-cannon', 'sky-lantern': 'cathayan-sentinel',
    'sorcerer-lord': 'c:exalted-sorcerer', 'daemon-prince': 'c:chaos-lord', 'aspiring-champion': 'c:exalted-champion',
    'chaos-warhounds': 'marauder-horsemen', 'chosen-chaos-knights': 'chaos-knights',
    'chaos-ogres': 'chaos-trolls', 'dragon-ogres': 'chaos-trolls', 'chaos-spawn': 'chaos-trolls',
    'dragon-ogre-shaggoth': 'warpfire-dragon', chimera: 'warpfire-dragon', 'chaos-giant': 'warpfire-dragon',
    'great-bray-shaman': 'c:bray-shaman', doombull: 'minotaur-herds', gorebull: 'minotaur-herds',
    'chaos-warhounds-bm': 'centigor-herd-core', 'razorgor-herd': 'minotaur-herds', 'harpies-bm': 'ungor-herd',
    ghorgon: 'cygor', jabberslythe: 'cygor', preyton: 'cygor', cockatrice: 'cygor',
    'high-priest': 'c:mortuary-priest', 'tomb-prince': 'c:tomb-king', necrotect: 'c:royal-herald',
    'skeleton-horse-archers': 'skeleton-horsemen', 'necropolis-knights': 'ushabti',
    'sepulchral-stalkers': 'ushabti', 'tomb-scorpion': 'khemrian-warsphinx', carrion: 'skeleton-warriors',
    necrosphinx: 'khemrian-warsphinx', 'necrolith-colossus': 'khemrian-warsphinx',
    'casket-of-souls': 'screaming-skull-catapult', 'tomb-swarms': 'skeleton-warriors',
    'sorcerer-prophet': 'c:daemonsmith-sorcerer', 'bull-centaur-taurruk': 'c:infernal-castellan',
    'hobgoblin-khan': 'hobgoblin-cutthroats', 'sneaky-gits': 'hobgoblin-cutthroats',
    'bull-centaur-renders': 'hobgoblin-wolf-raiders', 'deathshrieker-rocket-launcher': 'magma-cannon',
    'hobgoblin-bolt-thrower': 'magma-cannon', 'iron-daemon': 'hellcannon', 'dreadquake-mortar': 'magma-cannon',
    'supreme-sorceress': 'c:sorceress', 'death-hag': 'witch-elves', 'khainite-assassin': 'c:dark-elf-master',
    'black-ark-corsairs': 'dark-elf-warriors', 'dark-elf-shades': 'repeater-crossbowmen',
    'sisters-of-slaughter': 'witch-elves', 'doomfire-warlocks': 'dark-riders',
    kharibdyss: 'war-hydra', 'bloodwrack-medusa': 'war-hydra',
    'plague-priest': 'plague-monks', 'master-assassin': 'gutter-runners',
    'giant-rats': 'clanrats', 'rat-swarms': 'clanrats', 'poisoned-wind-globadiers': 'night-runners',
    'plague-censer-bearers': 'plague-monks', 'weapon-team-ratling': 'warp-lightning-cannon',
    doomwheel: 'hell-pit-abomination', 'plagueclaw-catapult': 'warp-lightning-cannon',
    slaughtermaster: 'c:butcher', firebelly: 'c:butcher', hunter: 'c:tyrant',
    'mournfang-cavalry': 'ogre-bulls', yhetees: 'ogre-bulls', 'gnoblar-scraplauncher': 'ironblaster',
    gorger: 'ogre-bulls', stonehorn: 'ironblaster', thundertusk: 'ironblaster',
    'imperial-ogres': 'empire-greatswords',
    'nasty-skulkers': 'night-goblin-mob', 'badlands-ogre-bulls': 'common-troll-mob',
    'bonegrinder-giant': 'giant', wyvern: 'giant',
  };
  // crews of machines: [figure, to the right, forwards (inches), turned (0 = faces the enemy)]; riders: [bone, [figure, x, y, z on the resting model]]
  const G3 = [['x:gun', -.92, .30, .9], ['x:gun2', .92, -.32, -.7], ['x:gun', .62, -1.42, -.35]], G4 = [...G3, ['x:gun2', -.78, -1.20, .5]], B2 = [['x:gun', -.86, -.62, .5], ['x:gun2', .86, -.70, -.5]];
  const CREW = { 'great-cannon': G3, mortar: G3, 'helblaster-volley-gun': G3, 'cannon': G3, 'organ-gun': G3, 'cathayan-grand-cannon': G3, 'magma-cannon': G3, 'warp-lightning-cannon': [['x:gun', -1.05, .2, .9], ['x:gun2', 1.05, -.4, -.7], ['x:gun', .7, -1.7, -.35], ['x:gun2', -.8, -1.5, .5]], hellcannon: [['x:gun', -1.25, -.5, .8], ['x:gun2', 1.25, -.7, -.7], ['x:gun', .3, -2.0, 0]],
    'goblin-rock-lobber': [['x:gun', -.95, -.1, .9], ['x:gun2', .95, -.9, -1], ['x:gun', -.85, -1.4, .7], ['x:gun2', .5, -1.95, -.2]], 'screaming-skull-catapult': [['x:gun', -.95, -.1, .9], ['x:gun2', .95, -.9, -1], ['x:gun', -.85, -1.5, .7]], 'field-trebuchet': [['x:gun', -1.15, .9, .6], ['x:gun2', 1.15, -.6, -1.1], ['x:gun', -1.1, -1.5, 1]], 'eagle-claw-bolt-thrower': B2, 'reaper-bolt-throwers': B2,
    ironblaster: [['x:rhinox', 0, 2.05, 0, 'b'], ['gnoblar-fighters', .95, -1.1, -.4]] };
  const RIDE = { stegadon: ['root', ['skink-skirmishers', -.75, 1.9, 6.45], ['skink-skirmishers/blowpipe', .75, 1.9, 6.45], ['skink-skirmishers', -.8, .2, 6.45], ['skink-skirmishers', .8, .3, 6.45]], 'khemrian-warsphinx': ['root', ['tomb-guard-core', -.75, 0, 6.45], ['tomb-guard-core', .75, 0, 6.45], ['tomb-guard-core', -.7, 1.7, 6.45], ['tomb-guard-core', .7, 1.7, 6.45]], ironblaster: ['car', ['x:gun', -.55, 1.7, 2.1]] };
  const SHIFT = { ironblaster: -1.05, 'field-trebuchet': -.1, 'goblin-rock-lobber': .25, 'screaming-skull-catapult': .25 };
  // Animated 0 A.D. crews & pulling beasts paired with custom PBR war machines & chariots
  const C3_GUN = [['x:gun', -.95, .28, .85], ['x:gun2', .95, -.35, -.7], ['x:gun', .58, -1.35, -.3]];
  const C3_GUN2 = [['x:gun', -.88, -.15, .55], ['x:gun2', .88, -.25, -.55]];
  const CUSTOM_CREW = {
    // Tier 1 artillery & rockets
    mortar: C3_GUN, 'grudge-thrower': C3_GUN, 'flame-cannon': C3_GUN, 'fire-rain-rocket': C3_GUN,
    'deathshrieker-rocket-launcher': C3_GUN, 'dreadquake-mortar': C3_GUN, 'plagueclaw-catapult': C3_GUN,
    'bolt-thrower-dwarf': C3_GUN2, 'hobgoblin-bolt-thrower': C3_GUN2,
    'anvil-of-doom': [['x:gun', -.95, -.25, .6], ['x:gun2', .95, -.25, -.6]],
    'casket-of-souls': [['x:gun', -.92, -.35, .4], ['x:gun2', .92, -.35, -.4]],
    // Tier 1 chariots / engines with steeds or crew
    'gnoblar-scraplauncher': [['x:rhinox', 0, 1.55, 0, 'b'], ['x:gun', -.52, -.45, 0, 'c']],
    'skull-cannon-of-khorne': [['x:seek', -.42, 1.45, 0, 'b'], ['x:seek', .42, 1.45, 0, 'b']],
    'corpse-cart': [['x:gun', -.38, 1.18, 0, 'b'], ['x:gun2', .38, 1.18, 0, 'b']],
    'black-coach': [['x:horse', -.46, 1.65, 0, 'b'], ['x:horse', .46, 1.65, 0, 'b'], ['x:crew', 0, .55, 0, 'c']],
    // Tier 3 chariots & weapon teams
    'lothern-skycutter': [['x:crew', -.22, -.28, 0, 'c', 0.42], ['x:crew', .22, -.35, 0, 'c', 0.42]],
    'tiranoc-chariot': [['x:lion', -.44, 1.25, 0, 'b'], ['x:lion', .44, 1.25, 0, 'b'], ['x:crew', -.24, -.28, 0, 'c', 0.42], ['x:crew', .24, -.32, 0, 'c', 0.42]],
    'scourgerunner-chariot': [['x:cold', -.44, 1.28, 0, 'b'], ['x:cold', .44, 1.28, 0, 'b'], ['x:crew', -.22, -.28, 0, 'c', 0.42], ['x:crew2', .22, -.32, 0, 'c', 0.42]],
    'gorebeast-chariot': [['x:horse', -.48, 1.32, 0, 'b'], ['x:horse', .48, 1.32, 0, 'b'], ['x:crew', -.24, -.25, 0, 'c', 0.44], ['x:crew', .24, -.30, 0, 'c', 0.44]],
    'razorgor-chariot': [['x:boar', 0, 1.32, 0, 'b'], ['x:crew', -.24, -.25, 0, 'c', 0.44], ['x:crew2', .24, -.30, 0, 'c', 0.44]],
    'hellflayer-of-slaanesh': [['x:seek', -.42, 1.30, 0, 'b'], ['x:seek', .42, 1.30, 0, 'b'], ['x:crew', -.20, -.20, 0, 'c', 0.42], ['x:crew', .20, -.24, 0, 'c', 0.42]],
    'exalted-seeker-chariot-of-slaanesh': [['x:seek', -.46, 1.48, 0, 'b'], ['x:seek', .46, 1.48, 0, 'b'], ['x:crew', -.22, -.28, 0, 'c', 0.46], ['x:crew', .22, -.32, 0, 'c', 0.46]],
    'snotling-pump-wagon': [['x:crew', -.22, -.12, 0, 'c', 0.56], ['x:crew2', .22, -.26, 0, 'c', 0.56]],
    'weapon-team-ratling': [['x:gun', -.68, -.32, .3], ['x:gun2', .68, -.38, -.3]],
  };
  const figCache = new Map();
  function figFor(u, who) { // -> {key, name, comp}
    const kind = who.kind === 'char' ? 'c' + u.chars[who.i].name : 'rf'; const ck = u.uid + kind; if (figCache.has(ck)) return figCache.get(ck); const key = PACK[u.army], pk = FIG.packs[key]; const has = (n) => pk && (pk.figs[n] || (pk.same && pk.same[n])); let r = null;
    if (who.kind === 'char') { const c = u.chars[who.i], id = 'c:' + (c.tpl || slug(c.name)); const mt = c.mountProf || u.troop.cav; r = mt && has(id + ':m') ? { name: id + ':m' } : has(id) ? { name: id } : null; if (r && mt && !has(id + ':m')) { const alt = has(u.tpl) ? { name: u.tpl } : null; if (u.troop.cav && alt) r = alt; } }
    if (!r && CART[u.tpl] && has('x:cart')) { const [b, c1, c2] = CART[u.tpl]; r = { name: 'x:cart', comp: { b, c1, c2 } }; }
    if (!r && (CREW[u.tpl] || RIDE[u.tpl]) && has(u.tpl)) r = { name: u.tpl, crew: CREW[u.tpl], ride: RIDE[u.tpl], shift: SHIFT[u.tpl] || 0 };
    if (!r && PROXY[u.tpl] && has(PROXY[u.tpl])) r = { name: PROXY[u.tpl], crew: CREW[u.tpl], ride: RIDE[u.tpl], shift: SHIFT[u.tpl] || 0 };
    if (!r) { let n = u.tpl; const ks = u.kitStr || ''; for (const [sfx, re] of VAR) if (has(n + sfx) && re.test(ks) && !(sfx === '/shield' && /halberd/i.test(ks)) && !(sfx === '/spear' && /halberd/i.test(ks))) { n += sfx; break; } if (n === 'clanrats' && !/spear/i.test(ks) && has('clanrats/sword')) n = 'clanrats/sword'; if (n === 'saurus-warrior' && !/spear/i.test(ks) && has('saurus-warrior/sword')) n = 'saurus-warrior/sword'; if (has(n)) r = { name: n }; }
    if (!r && pk) r = { name: Object.keys(pk.figs).find((n) => !/^[cx]:/.test(n)) }; if (r) r.key = key; figCache.set(ck, r); return r;
  }
  const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  V3.figFor = figFor; V3.tall = (u) => { const a = (UN.get(u.uid) || { A: [] }).A[0]; return Math.max(2.4, a ? a.h + .7 : 3); };
  // option bits: 1-3 head, 4-6 shield/weapon, 7 trooper, 8 champion, 9 standard, 10 musician, 11 not champion, 12 side arm
  function maskFor(fig, who, u, seed) { const g = fig.gr || [], pick = (a) => { const l = a.filter((x) => g.includes(x)); return l.length ? 1 << l[seed % l.length] : 0; }; let m = pick([1, 2, 3]); const bsb = who.kind === 'char' && u.chars[who.i] && u.chars[who.i].bsb; if (who.std || bsb) m |= (1 << 9) | (1 << 11) | (1 << 12); else if (who.mus) m |= (1 << 10) | (1 << 11) | (1 << 12); else m |= pick([4, 5, 6].map((x) => x)) | (1 << 7) | (who.kind === 'champ' || who.kind === 'char' ? 1 << 8 : 1 << 11); return m; }

  // ---------- actors ----------
  const UN = new Map(); // uid -> {A: actors, sig}
  let CORPSES = []; const now = () => clock; V3.now = now;
  const rid = (u, w) => (w.kind === 'char' ? 'c' + u.chars[w.i].name : w.kind === 'champ' ? 'champ' : w.std ? 'std' : w.mus ? 'mus' : 'rf');
  function mkActor(u, s, i) { const f = figFor(u, s.who); if (!f || !f.name) return null; const ban = s.who.std || (s.who.kind === 'char' && u.chars[s.who.i] && u.chars[s.who.i].bsb), base = FIG.get(f.key, f.name), man = base && (base.mount || !/^(boar|horse|raptor|lion|mastiff|slug|cart|static|rhino|gunw?|cata|treb|bolt|stego|sphinx|hydra|abom|wyrm|bat|bird)$/.test(base.set)); // standards are carried upright, horns and drums with free hands, whatever weapon the unit uses
    const cr = crowd(f.key, f.name + (ban && man ? '#pole' : s.who.mus && base && !base.mount && /^(2h|pk|bw|xb|sp|jv|dw|cb)$/.test(base.set) ? '#sh' : '')), fig = cr && cr.fig; const seed = (u.uid * 7919 + i * 104729) % 9973; const a = { u, i, rk: s.rk, fi: s.fi, id: rid(u, s.who), f, fig, cr, seed, mask: maskFor(fig, s.who, u, seed), sc: fig.sc * INCH * (1 + ((seed % 100) / 100 - .5) * .05), jx: ((seed % 17) / 17 - .5) * .08, jz: ((seed % 23) / 23 - .5) * .08, jy: ((seed % 29) / 29 - .5) * .16, x: s.c.x, z: s.c.y, yaw: Math.PI / 2 - fpOf(u).a, mv: null, act: null, q: [], rnd: (seed % 101) / 101, hide: 0 }; a.h = FIG.height(fig); if (f.comp) { a.comp = [[f.comp.b, -.44, .95, 0, 'b'], [f.comp.b, .44, .95, 0, 'b'], [f.comp.c1, -.24, -.42, 1, 'c'], [f.comp.c2, .24, -.38, 1, 'c']].map(([n, dx, dz, up, k], j) => { const ff = FIG.get(f.key, n); return ff && { cr: crowd(f.key, n), fig: ff, dx, dz, up: up ? 1.52 * INCH * fig.sc * .82 : 0, k, mask: maskFor(ff, { kind: 'rf' }, u, seed + j), sc: ff.sc * INCH * (k === 'c' ? .92 : 1), off: j * .37 }; }).filter(Boolean); a.sc *= .82; }
    const solo = isWM(u) || isBig(u) || f.crew; if (solo) { const q = fpOf(u); a.sc = fig.sc * INCH; a.big = clamp(a.h / 1.5, 1, 3); a.br = Math.max(0, Math.min(q.w, q.d) / 2 - .3); a.solo = 1; a.fly = flyOf(u); a.shift = f.shift || 0; a.jx = a.jz = 0; a.jy *= .3; const mk = (n, j) => { const ff = FIG.get(f.key, n); return ff && { cr: crowd(f.key, n), fig: ff, mask: maskFor(ff, { kind: 'rf' }, u, seed + j * 7), sc: ff.sc * INCH, off: .3 + j * .41, up: 0, dx: 0, dz: 0, yw: 0 }; };
      a.comp = [...(f.crew || []).map(([n, dx, dz, yw, k], j) => { const m = mk(n, j); return m && Object.assign(m, { dx, dz: dz + (k === 'b' ? 0 : 0), yw, k: k || 'g', n: j }); }), ...(f.ride ? f.ride.slice(1).map(([n, x0, y0, z0], j) => { const m = mk(n, j + 5), R = FIG.packs[f.key].races[fig.race]; return m && Object.assign(m, { k: 'c', j: a.cr.rig.ix[f.ride[0]], p: [x0, y0, z0], n: j, R, sc: m.sc * (/skink/.test(n) ? .95 : .9) }); }) : [])].filter(Boolean); if (!a.comp.length) a.comp = null; }
    setClip(a, 'i', now() - rnd(3), 0); return a; }
  const MACH = /^(gunw?|cata|treb|bolt)$/, BEAST = /^(gunw?|cata|treb|bolt|stego|sphinx|hydra|abom|wyrm|bat|bird)$/;
  // where a point of a big model is now, in the world
  function spot(a, j, p) { const q = FIG.point(a.cr.rig, a.fig, frameOf(a.c, a.ct, a.cr8, now()), j, p), c = Math.cos(a.yaw), n = Math.sin(a.yaw), s = a.sc, x = a.x + (a.ox || 0) + (a.shift || 0) * n, z = a.z + (a.oz || 0) + (a.shift || 0) * c; return { x: x + (q[0] * c + q[2] * n) * s, y: hy(a.x, a.z) + q[1] * s, z: z + (-q[0] * n + q[2] * c) * s }; }
  function muzzle(a) { const ix = a.cr.rig.ix, k = a.fig.set, rc = FIG.packs[a.f.key].races[a.fig.race]; if (k === 'gun' || k === 'gunw') return spot(a, ix.barrel, [0, k === 'gunw' ? -3.6 : -3.5, k === 'gunw' ? 3.1 : 2.75]); if (k === 'cata') return spot(a, ix.car, [0, -1.2, 7.2]); if (k === 'treb') return spot(a, ix.car, [0, -2, 14]); if (k === 'bolt') return spot(a, ix.top, [0, -1.9, 3.05]); if (k === 'jv') return spot(a, ix.weapon_R, [rc.b[ix.weapon_R * 12 + 3], rc.b[ix.weapon_R * 12 + 7], rc.b[ix.weapon_R * 12 + 11]]); const j = ix.jaw != null ? ix.jaw : ix.head != null ? ix.head : 0, b = rc.b; return spot(a, j, [b[j * 12 + 3], b[j * 12 + 7] - .9, b[j * 12 + 11]]); }
  const clipsOf = (a) => a.cr.rig.clips;
  function setClip(a, slot, t0 = now(), fade = .16, i = null, rate = 1) { const C = clipsOf(a), l = C[slot] || C.i; const c = l[i == null ? a.seed % l.length : i % l.length]; if (a.c && fade > 0) { a.p = a.c; a.pt = a.ct; a.pr = a.cr8; a.ft = now(); a.fd = fade; } else a.p = null; a.c = c; a.ct = t0; a.cr8 = rate; a.cs = slot; }
  const frameOf = (c, t0, r, t) => { let k = (t - t0) / c.dur * r; if (r < 0) k = clamp(1 + k, 0, .999); k = c.loop ? k - Math.floor(k) : clamp(k, 0, 1); return c.row + k * (c.n - 1); };
  // match soldiers to places in the formation: everyone keeps his place if he can, gaps in front are filled from behind
  function sync(u, first) {
    let R = UN.get(u.uid); if (!R) UN.set(u.uid, (R = { u, A: [], sig: '' })); if (!alive(u)) { if (R.A.length) { const flee = u.fled; for (const a of R.A) if (flee) { a.go = 1; } else kill(a, rnd(.8)); if (flee) FLED.push(...R.A.splice(0)); else R.A = []; } R.sig = 'x'; return; }
    const fp = fpOf(u), sig = [u.p.x.toFixed(2), u.p.y.toFixed(2), u.a.toFixed(3), u.files, modelCount(u), u.st.fleeing, u.champ, u.std, u.mus, u.chars.length].join(); if (sig === R.sig) return; const old = R.sig; R.sig = sig; const S = modelSlots(u), free = new Set(R.A), got = new Array(S.length); const take = (i, a) => { got[i] = a; free.delete(a); };
    S.forEach((s, i) => { const id = rid(u, s.who); if (id !== 'rf') { const a = R.A.find((x) => free.has(x) && x.id === id); if (a) take(i, a); } });
    S.forEach((s, i) => { if (got[i] || rid(u, s.who) !== 'rf') return; const a = R.A.find((x) => free.has(x) && x.id === 'rf' && x.rk === s.rk && x.fi === s.fi); if (a) take(i, a); });
    S.forEach((s, i) => { if (got[i]) return; let b = null, bd = 1e9; const id = rid(u, s.who); if (id !== 'rf') { got[i] = null; return; } for (const a of free) { if (a.id !== 'rf') continue; const d = Math.hypot(a.x - s.c.x, a.z - s.c.y) + (a.fi === s.fi ? 0 : .6); if (d < bd) { bd = d; b = a; } } if (b) take(i, b); });
    for (const a of free) kill(a, rnd(.5)); const yaw = Math.PI / 2 - fp.a; R.A = []; S.forEach((s, i) => { let a = got[i]; if (!a) { a = mkActor(u, s, i); if (!a) return; if (R.rise && !first) { let ci = -1, cd = 144; CORPSES.forEach((q, qi) => { const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2; if (q.down && q.f.name === a.f.name && d < cd) { cd = d; ci = qi; } }); let dk = a.seed % 2; if (ci >= 0) { const q = CORPSES.splice(ci, 1)[0]; a.x = q.x; a.z = q.z; a.yaw = q.yaw; dk = q.dz; } a.c = clipsOf(a).d[dk % clipsOf(a).d.length]; a.cs = 'd'; a.p = null; a.ct = now() + rnd(.5); a.cr8 = -.8; a.act = { end: a.ct + a.c.dur / .8, lx: 0, lz: 0, t: now() }; busyUntil = Math.max(busyUntil, a.act.end); const X = a.x, Z = a.z; a.rose = a.act.end; for (let k = 0; k < 6; k++) after(rnd(.9), () => { FXS.mc = [.18, 1.25, .38]; FXS.burst('magic', X, hy(X, Z) + .1, Z, 2, 1.2); FXS.burst('dust', X, hy(X, Z) + .05, Z, 1, .7); }); } } a.i = i; a.rk = s.rk; a.fi = s.fi; if (a.id === 'rf') a.id = rid(u, s.who); R.A.push(a); a.gx = s.c.x + a.jx; a.gz = s.c.y + a.jz; a.gy = yaw + a.jy; });
    const far = Math.max(...R.A.map((a) => Math.hypot(a.gx - a.x, a.gz - a.z)), 0); const jump = first || !old || G.phase === 'deploy' || far > 40 || UI.animSpeed === 0; const air = flyOf(u) && far > 2.5, run = u.st.fleeing || u.st.charged || far > 9 || R.run || air; R.run = false; const sp = air ? 15 : isWM(u) ? 3.6 : u.troop.cav || u.bodyProf || isBig(u) ? (run ? 13 : 6) : run ? 8.5 : 4.2; const dur = clamp(far / sp, .35, 3.4);
    R.rise = 0; for (const a of R.A) { if (a.duel) { a.gx = a.duel.x; a.gz = a.duel.z; a.gy = a.duel.yaw; } const d = Math.hypot(a.gx - a.x, a.gz - a.z); if (jump) { a.x = a.gx; a.z = a.gz; a.yaw = a.gy; a.mv = null; if (a.cs !== 'i') setClip(a, 'i', now() - rnd(3), 0); continue; } if (d < .03 && Math.abs(wrap(a.gy - a.yaw)) < .03) { a.mv = null; continue; } const dl = Math.max(0, (a.rose || 0) - now()) + rnd(.14) + (far > 1 ? 0 : rnd(.25)); a.rose = 0; a.mv = { x: a.x, z: a.z, y: a.yaw, t: now() + dl, d: far > 1 ? dur * (.92 + rnd(.08)) : Math.max(.35, d / 2.2), run: run && far > 1, dir: d > .5 ? Math.atan2(a.gx - a.x, a.gz - a.z) : null, flee: u.st.fleeing }; }
  }
  const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const FLED = [];
  function kill(a, delay = 0, dir) { a.dead = now() + delay; a.dz = rnd() < .5 ? 0 : 1; a.q.length = 0; a.kd = dir; CORPSES.push(a); if (CORPSES.length > 160) CORPSES.splice(0, CORPSES.length - 160); }
  let fdt = .016;
  function stepActor(a, t) {
    if (a.dead != null) { if (t >= a.dead && !a.down) { a.down = 1; a.mv = null; setClip(a, 'd', t, .1, a.dz); const y = hy(a.x, a.z); FXS.burst('blood', a.x, y + a.h * .55, a.z, 5); FXS.burst('dust', a.x, y + .1, a.z, 4, .55); } return; }
    if (a.mv) { walkAt = t; const m = a.mv; let k = (t - m.t) / m.d; if (k >= 1) { a.x = a.gx; a.z = a.gz; a.yaw = a.gy; a.mv = null; a.lift = 0; if (!a.act) setClip(a, 'i', t - rnd(2), .22); } else if (k > 0) { const e = m.d > .8 ? (k < .12 ? k * k / .24 / .88 : k > .88 ? 1 - (1 - k) * (1 - k) / .24 / .88 : (k - .06) / .88) : ease(k); a.x = lerp(m.x, a.gx, e); a.z = lerp(m.z, a.gz, e); if (a.fly && !a.cr.rig.ix.wing1_L) a.lift = Math.sin(Math.PI * k) * Math.min(2.4, Math.hypot(a.gx - m.x, a.gz - m.z) * .2); const want = m.dir == null || k > .86 ? a.gy : Math.abs(wrap(m.dir - a.gy)) > 2.2 && !m.flee ? a.gy : m.dir; a.yaw += wrap(want - a.yaw) * (1 - Math.exp(-fdt * 10.5)); if (!a.act) { const s = m.flee ? 'f' : m.run ? 'r' : 'w'; if (a.cs !== s) setClip(a, s, t - rnd(.7), .15); if (m.run && !a.fly && rnd() < (a.big ? .16 : .035)) FXS.burst('dust', a.x, hy(a.x, a.z) + .06, a.z, 1, .7); } } }
    while (a.q.length && t >= a.q[0].t) { const e = a.q.shift(); if (e.fn) e.fn(a); if (e.s) { setClip(a, e.s, t, e.fade == null ? .1 : e.fade, e.i, e.r || 1); a.act = { end: t + a.c.dur / (e.r || 1), lx: e.lx || 0, lz: e.lz || 0, t, yaw: e.yaw }; } }
    if (a.act) { if (t > a.act.end) { a.act = null; a.ox = a.oz = 0; setClip(a, 'i', t - rnd(2), .2); } else { const k = (t - a.act.t) / (a.act.end - a.act.t), e = k < .4 ? ease(k / .4) : k < .7 ? 1 : 1 - ease((k - .7) / .3); a.ox = a.act.lx * e; a.oz = a.act.lz * e; if (a.act.yaw != null) a.yaw += wrap(a.act.yaw - a.yaw) * (1 - Math.exp(-fdt * 7.7)); } } else if (!a.mv && Math.abs(wrap(a.gy - a.yaw)) > .02) a.yaw += wrap(a.gy - a.yaw) * (1 - Math.exp(-fdt * 5));
    if (a.flash) a.flash = Math.max(0, a.flash - (t - (a.ftm || t)) * 3.2); a.ftm = t;
  }
  function queue(a, e) { a.q.push(e); a.q.sort((x, y) => x.t - y.t); busyUntil = Math.max(busyUntil, e.t + .5); }
  let busyUntil = 0;
  // ---------- custom Three.js centerpiece rigs (MODELS3D) ----------
  const custom3D = new Map();
  let customSnapR = null;
  function customTplOf(u, who, actorId) {
    if (typeof MODELS3D === 'undefined' || !u) return null;
    if (u.chars && u.chars.length) {
      let c = null;
      if (who && who.kind === 'char' && u.chars[who.i]) c = u.chars[who.i];
      else if (actorId && actorId[0] === 'c' && actorId !== 'champ') c = u.chars.find((x) => 'c' + x.name === actorId) || null;
      if (c && MODELS3D.mountTpl) {
        const mt = MODELS3D.mountTpl(c.mount || '');
        if (mt) return { tpl: mt, mount: c.mount || '', char: true };
      }
    }
    if (MODELS3D.has(u.tpl)) return { tpl: u.tpl, mount: '', char: u.rf === 0 && !!(u.chars && u.chars.length) };
    return null;
  }
  function applyCustomEnv(root, intensity = 1.15) {
    if (typeof MODELS3D === 'undefined' || !renderer) return;
    const env = MODELS3D.getEnv(renderer);
    if (!env || !env.texture) return;
    root.traverse((o) => {
      if (o.isMesh && o.material && o.material.isMeshStandardMaterial) {
        o.material.envMap = env.texture;
        o.material.envMapIntensity = intensity;
        o.material.needsUpdate = true;
      }
    });
  }
  function disposeCustomObj(root) {
    const mats = new Set();
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => mats.add(m));
        else mats.add(o.material);
      }
    });
    mats.forEach((m) => m.dispose());
  }
  function snapshotCustom(ctpl, o = {}) {
    const W = o.w || 160, H = o.h || 160;
    if (!customSnapR) {
      const sc = new T.Scene();
      const env = MODELS3D.getEnv(renderer);
      if (env && env.texture) sc.environment = env.texture;
      const key = new T.DirectionalLight('#ffebd0', 1.65); key.position.set(-4, 6.5, 6);
      const rim = new T.DirectionalLight('#d4d8e2', 0.80); rim.position.set(5, 4, -6);
      const fill = new T.DirectionalLight('#d8cbb8', 0.50); fill.position.set(4.5, 1.5, 4.5);
      const hm = new T.HemisphereLight('#d2d0cc', '#443a2e', 0.62);
      sc.add(key, rim, fill, hm);
      customSnapR = { sc, cam: new T.PerspectiveCamera(26, 1, 0.1, 80) };
    }
    const built = MODELS3D.build(ctpl, { mount: o.mount, char: o.char });
    if (!built || built.ready === false) return null;
    if (built.anim) built.anim(o.animT != null ? o.animT : 0.45);
    applyCustomEnv(built.root, 0.80);
    const S = customSnapR;
    S.sc.add(built.root);
    built.root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(built.root);
    const size = box.getSize(new T.Vector3());
    const center = box.getCenter(new T.Vector3());
    const cm = S.cam;
    cm.aspect = W / H;
    const pt = o.pitch != null ? o.pitch : (built.snapPitch != null ? built.snapPitch : 0.2);
    const yw = o.cy != null ? o.cy : (built.snapYaw != null ? built.snapYaw : 0.65);
    // Compute exact distance from projected bounding radius so tall lanterns & wide rotors never clip
    const vFov = T.MathUtils.degToRad(cm.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * cm.aspect);
    const dir = new T.Vector3(Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt));
    const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize();
    const up = new T.Vector3().crossVectors(dir, right).normalize();
    const corners = [];
    for (const sx of [box.min.x, box.max.x])
      for (const sy of [box.min.y, box.max.y])
        for (const sz of [box.min.z, box.max.z])
          corners.push(new T.Vector3(sx, sy, sz).sub(center));
    let maxH = 0, maxV = 0, maxD = 0;
    for (const c of corners) {
      maxH = Math.max(maxH, Math.abs(c.dot(right)));
      maxV = Math.max(maxV, Math.abs(c.dot(up)));
      maxD = Math.max(maxD, Math.abs(c.dot(dir)));
    }
    const pad = o.map ? 1.15 : 1.12;
    const distV = (maxV * pad) / Math.tan(vFov / 2);
    const distH = (maxH * pad) / Math.tan(hFov / 2);
    const d = Math.max(distV, distH) + maxD * 0.9;
    cm.position.copy(center).addScaledVector(dir, d);
    cm.lookAt(center);
    cm.updateProjectionMatrix();
    const rt = new T.WebGLRenderTarget(W * 2, H * 2, { samples: 4 });
    rt.texture.encoding = T.sRGBEncoding;
    const oc = renderer.getClearColor(new T.Color()), oa = renderer.getClearAlpha();
    const tm = renderer.toneMapping, te = renderer.toneMappingExposure;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.render(S.sc, cm);
    renderer.toneMapping = tm;
    renderer.toneMappingExposure = te;
    const px = new Uint8Array(W * H * 16);
    renderer.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, px);
    renderer.setRenderTarget(null);
    renderer.setClearColor(oc, oa);
    S.sc.remove(built.root);
    disposeCustomObj(built.root);
    rt.dispose();
    const cv2 = document.createElement('canvas');
    cv2.R = o.map ? Math.max(size.x, size.z) * 1.15 : 0;
    cv2.width = W * 2;
    cv2.height = H * 2;
    const g = cv2.getContext('2d'), id = g.createImageData(W * 2, H * 2);
    for (let y = 0; y < H * 2; y++) id.data.set(px.subarray((H * 2 - 1 - y) * W * 8, (H * 2 - y) * W * 8), y * W * 8);
    g.putImageData(id, 0, 0);
    return cv2;
  }

  function drawActors(t) {
    const cp = camera.position, nr = 6.6 * Q.lod, md = 16 * Q.lod, fd = 32 * Math.pow(Q.lod, .85), sr = clamp(cam.dist * .82, 7, 46) * 1.45; camera.updateMatrixWorld(); const fr = FR.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const [k, c] of crowds) if (!k.startsWith('world/')) c.begin();
    const seenCustom = new Set();
    const one = (a, sink = 0) => {
      let x = a.x + (a.ox || 0), z = a.z + (a.oz || 0); if (ring && !a.duel && ring.k > .01) { const dx = x - ring.x, dz = z - ring.z, d = Math.hypot(dx, dz) || .01, L = ring.r * 1.9; if (d < L) { const q = lerp(d, ring.r + d * (L - ring.r) / L, ring.k) / d; x = ring.x + dx * q; z = ring.z + dz * q; } }
      const whoC = a.u.rf === 0 && a.u.chars && a.u.chars.length ? { kind: 'char', i: 0 } : null;
      const cInfo = !a.down && customTplOf(a.u, whoC, a.id);
      if (cInfo) {
        const ctpl = cInfo.tpl;
        const keyC = `${a.u.uid}:${a.i}:${ctpl}:${cInfo.char ? 1 : 0}`;
        let obj = custom3D.get(keyC);
        if (!obj || obj.tpl !== ctpl) {
          if (obj) { scene.remove(obj.root); disposeCustomObj(obj.root); }
          const teamCol = (typeof UI !== 'undefined' && a.u.side === UI.playerSide) ? '#c89b44' : '#a8362a';
          const built = MODELS3D.build(ctpl, { mount: cInfo.mount, char: cInfo.char, teamPrimary: teamCol });
          if (built && built.ready !== false) {
            applyCustomEnv(built.root, 0.82);
            scene.add(built.root);
            obj = { tpl: ctpl, root: built.root, anim: built.anim, height: built.height || 2.5 };
            custom3D.set(keyC, obj);
          }
        }
        if (obj) {
          seenCustom.add(keyC);
          const y = hy(x, z);
          obj.root.position.set(x, y + (a.lift || 0) - sink, z);
          obj.root.rotation.y = a.yaw;
          obj.root.visible = true;
          if (obj.root.userData && obj.root.userData.updateParallax) obj.root.userData.updateParallax(camera.position);
          if (obj.anim) obj.anim(t);
          // Attach animated 0 A.D. crews & pulling steeds/beasts to open-deck custom PBR machines & chariots
          const ccList = CUSTOM_CREW[ctpl];
          if (ccList && a.f && a.f.key && FIG.packs[a.f.key]) {
            const key = a.f.key, pk = FIG.packs[key];
            const cs = Math.cos(a.yaw), sn = Math.sin(a.yaw);
            const W = woundsOf(a.u), left = a.dead != null ? 0 : Math.max(1, woundsLeft(a.u));
            const fallbackMan = Object.keys(pk.figs).find((n) => !/^[cx]:/.test(n));
            if (!obj.crew) {
              obj.crew = ccList.map((spec, idx) => {
                const [want, dx, dz, yw = 0, kind = 'g', up = 0] = spec;
                const name = (pk.figs[want] || (pk.same && pk.same[want])) ? want
                  : (kind === 'b' ? (['x:horse', 'x:boar', 'x:lion', 'x:cold', 'x:seek', 'x:rhinox'].find((x) => pk.figs[x]) || fallbackMan)
                    : (['x:gun', 'x:gun2', 'x:crew', 'x:crew2'].find((x) => pk.figs[x]) || fallbackMan));
                const ff = name ? FIG.get(key, name) : null;
                if (!ff) return null;
                return { cr: crowd(key, name), fig: ff, dx, dz, yw, k: kind, up, n: idx, mask: maskFor(ff, { kind: 'rf' }, a.u, a.seed + idx * 11), sc: ff.sc * INCH * (kind === 'c' ? 0.90 : 0.96), off: 0.2 + idx * 0.37 };
              }).filter(Boolean);
            }
            const cpD = Math.hypot(x - cp.x, cp.y - .6, z - cp.z) / (a.big || 1);
            const lv = cpD < nr ? 0 : cpD < md ? 1 : cpD < fd ? 2 : 3;
            const gNeed = obj.crew.filter((q) => q.k === 'g').length || 1;
            for (const q of obj.crew) {
              if (!q.cr) continue;
              const px = x + q.dx * cs + q.dz * sn;
              const pz = z - q.dx * sn + q.dz * cs;
              const py = q.up ? y + (a.lift || 0) + q.up : hy(px, pz) + (a.lift || 0);
              const deadG = q.k === 'g' && isWM(a.u) && q.n >= Math.ceil(gNeed * left / W);
              const sl = deadG ? 'd' : (q.k === 'b' ? a.cs : (q.k === 'c' ? (a.cs === 'a' ? 'a' : 'i') : a.cs));
              const C = q.cr.rig.clips, l = C[sl] || C.i, cl = l[(a.seed + q.n) % l.length];
              q.cr.add(lv, px, py, pz, a.yaw + (a.mv ? 0 : q.yw), q.sc, q.mask, sink, a.rnd, frameOf(cl, a.ct + q.off, 1, t), 0, 0, 0);
            }
          }
          return;
        }
      }
      SP.center.set(x, a.big ? a.h * .5 : .8, z); SP.radius = a.big ? Math.max(3.4, a.h * 1.25) : 3.2; const vis = fr.intersectsSphere(SP); if (!vis && Math.hypot(x - cam.x, z - cam.z) > sr) return; const d = Math.hypot(x - cp.x, cp.y - .6, z - cp.z) / (a.big || 1), lv = !vis ? 3 : d < nr ? 0 : d < md ? 1 : d < fd ? 2 : 3; const y = hy(x, z); const f = frameOf(a.c, a.ct, a.cr8, t); let g = 0, b = 0; if (a.p) { b = 1 - (t - a.ft) / a.fd; if (b <= 0) { a.p = null; b = 0; } else g = frameOf(a.p, a.pt, a.pr, t); } const fl = a.flash || 0;
      if (a.shift) { x += a.shift * Math.sin(a.yaw); z += a.shift * Math.cos(a.yaw); }
      a.cr.add(lv, x, y + (a.lift || 0), z, a.yaw, a.sc, a.mask, sink, a.rnd, f, g, b, fl);
      if (a.solo) { if (!a.comp) return; const c = Math.cos(a.yaw), s = Math.sin(a.yaw), W = woundsOf(a.u), left = a.dead != null ? 0 : Math.max(1, woundsLeft(a.u)); for (const q of a.comp) { const crew = q.k === 'g', need = a.f.crew ? a.f.crew.length : 1; if (crew && a.dead == null && (isWM(a.u) ? q.n >= Math.ceil(need * left / W) : a.u.handlers != null && q.n >= a.u.handlers)) { if (!q.fell) q.fell = t; } const C = q.cr.rig.clips; let px, py, pz, sl = 'i', t0 = a.ct + q.off; if (q.j != null) { if (a.down) continue; const m = FIG.point(a.cr.rig, a.fig, f, q.j, q.p); px = x + (m[0] * c + m[2] * s) * a.sc; pz = z + (-m[0] * s + m[2] * c) * a.sc; py = y + (a.lift || 0) + m[1] * a.sc; sl = a.cs === 'a' || a.cs === 's' ? (C.s && a.cs === 's' ? 's' : 'a') : 'i'; } else { px = x + q.dx * c + q.dz * s; pz = z - q.dx * s + q.dz * c; py = hy(px, pz); sl = q.k === 'b' ? a.cs : a.cs === 's' ? 'c' : a.cs; if (q.fell || a.down) { sl = 'd'; t0 = q.fell || a.dead || t; } } const l = C[sl] || C.i, cl = l[(a.seed + q.n) % l.length]; q.cr.add(lv, px, py, pz, a.yaw + (sl === 'a' || a.mv ? 0 : q.yw), q.sc, q.mask, sink, a.rnd, frameOf(cl, cl.loop ? t0 : sl === 'd' ? t0 : a.ct + q.off * .3, 1, t), 0, 0, sl === 'd' ? 0 : fl); } return; }
      if (a.comp && !a.down) { const c = Math.cos(a.yaw), s = Math.sin(a.yaw); for (const q of a.comp) { const C = q.cr.rig.clips, sl = q.k === 'c' ? (a.cs === 'a' ? 'a' : 'i') : a.cs, l = C[sl] || C.i, cl = l[a.seed % l.length]; const px = x + q.dx * c + q.dz * s, pz = z - q.dx * s + q.dz * c; q.cr.add(lv, px, (q.up ? y + q.up : hy(px, pz)), pz, a.yaw, q.sc, q.mask, sink, a.rnd, frameOf(cl, a.ct + q.off * (cl.loop ? 1 : .2), a.cr8, t), 0, 0, fl); } }
    };
    if (UI.pieces !== false) { for (const R of UN.values()) for (const a of R.A) one(a); for (const a of CORPSES) one(a, a.down ? .02 : 0); for (const a of FLED) one(a); }
    for (const [k, obj] of [...custom3D]) if (!seenCustom.has(k)) { scene.remove(obj.root); disposeCustomObj(obj.root); custom3D.delete(k); }
    for (const [k, c] of crowds) if (!k.startsWith('world/')) c.end();
  }
  let FR, PM, SP, ring = null;

  // ---------- small effects: dust, sparks, smoke, blood, spell light, arrows ----------
  const FXS = { P: [], init() {
    FR = new T.Frustum(); PM = new T.Matrix4(); SP = new T.Sphere(); this.M = [T.NormalBlending, T.AdditiveBlending].map((bl) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new T.InstancedBufferAttribute(new Float32Array(260 * 4), 4), b = new T.InstancedBufferAttribute(new Float32Array(260 * 4), 4); g.setAttribute('iP', a); g.setAttribute('iC', b); const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: bl, vertexShader: 'attribute vec4 iP; attribute vec4 iC; varying vec2 v; varying vec4 c; void main() { v = position.xy; c = iC; vec4 q = viewMatrix * vec4(iP.xyz, 1.0); q.xy += position.xy * iP.w; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 v; varying vec4 c; void main() { float d = length(v); float a = smoothstep(1.0, 0.15, d) * c.a; gl_FragColor = vec4(c.rgb, a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return { g, a, b, m }; });
    this.arr = new T.InstancedMesh(new T.CylinderGeometry(.012, .012, .62, 4).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ color: lin('#5a4326') }), 90); this.arr.count = 0; this.arr.frustumCulled = false; this.arr.castShadow = false; scene.add(this.arr);
    const rk = new T.IcosahedronGeometry(1, 1), rp = rk.attributes.position; for (let i = 0; i < rp.count; i++) { const f = 1 + .22 * Math.sin(rp.getX(i) * 7 + rp.getY(i) * 5) * Math.cos(rp.getZ(i) * 6); rp.setXYZ(i, rp.getX(i) * f, rp.getY(i) * f * .85, rp.getZ(i) * f); } rk.computeVertexNormals(); this.shots = [new T.SphereGeometry(1, 10, 7), rk].map((g, i) => { const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: lin(i ? '#8a857a' : '#26272b') }), 12); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; }); },
    add(o) { if (this.P.length < 420) this.P.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, t: now(), life: .8, s0: .1, s1: .4, a: .6, c: [1, 1, 1], add: 0, drag: 0 }, o)); busyUntil = Math.max(busyUntil, now() + (o.life || .8)); },
    burst(k, x, y, z, n = 6, s = 1) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1); if (k === 'dust') this.add({ x: x + rnd(-.15, .15), y, z: z + rnd(-.15, .15), vx: Math.cos(a) * v * .5, vy: rnd(.15, .5), vz: Math.sin(a) * v * .5, life: rnd(.7, 1.4), s0: .10 * s, s1: rnd(.35, .7) * s, a: .30, c: [.42, .34, .24], drag: 2 }); else if (k === 'spark') this.add({ x, y, z, vx: Math.cos(a) * v * 3, vy: rnd(.6, 2.6), vz: Math.sin(a) * v * 3, g: 7, life: rnd(.14, .34), s0: .024, s1: .008, a: 1, c: [2.6, 1.15, .28], add: 1 }); else if (k === 'blood') this.add({ x, y, z, vx: Math.cos(a) * v * 1.1, vy: rnd(.3, 1.4), vz: Math.sin(a) * v * 1.1, g: 5, life: rnd(.3, .55), s0: .05, s1: .10, a: .75, c: [.22, .012, .01] }); else if (k === 'smoke') this.add({ x: x + rnd(-.08, .08), y: y + rnd(-.05, .05), z: z + rnd(-.08, .08), vx: rnd(-.25, .25), vy: rnd(.1, .35), vz: rnd(-.25, .25), life: rnd(1.4, 2.8), s0: .10, s1: rnd(.5, 1.0) * s, a: .42, c: [.62, .60, .56], drag: 1.2 }); else if (k === 'flash') this.add({ x, y, z, life: .10, s0: .20 * s, s1: .27 * s, a: 1, c: [3.4, 1.7, .42], add: 1 }); else if (k === 'fire') this.add({ x: x + rnd(-.12, .12) * s, y: y + rnd(-.05, .1), z: z + rnd(-.12, .12) * s, vx: rnd(-.3, .3) * s, vy: rnd(.5, 1.5), vz: rnd(-.3, .3) * s, life: rnd(.3, .75), s0: .30 * s, s1: .05, a: .85, c: this.fc || [2.4, .85, .16], add: 1 }); else if (k === 'dirt') this.add({ x, y, z, vx: Math.cos(a) * v * 2.4 * s, vy: rnd(1.6, 4.4) * s, vz: Math.sin(a) * v * 2.4 * s, g: 9, life: rnd(.5, 1.0), s0: .13 * s, s1: .07 * s, a: .95, c: [.085, .06, .034] }); else if (k === 'big') this.add({ x: x + rnd(-.3, .3) * s, y: y + rnd(0, .4) * s, z: z + rnd(-.3, .3) * s, vx: rnd(-.7, .7) * s, vy: rnd(.3, 1.1) * s, vz: rnd(-.7, .7) * s, life: rnd(1.6, 3.4), s0: .35 * s, s1: rnd(1.0, 1.9) * s, a: .46, c: this.sc || [.50, .48, .45], drag: 1.6 }); else if (k === 'magic') this.add({ x: x + rnd(-.1, .1), y: y + rnd(-.1, .1), z: z + rnd(-.1, .1), vx: rnd(-.5, .5), vy: rnd(-.1, .9), vz: rnd(-.5, .5), life: rnd(.4, .9), s0: .16 * s, s1: .02, a: .9, c: this.mc || [.35, .8, 2.2], add: 1 }); } },
    draw(t, dt) { const n = [0, 0]; let w = 0; for (const p of this.P) { const k = (t - p.t) / p.life; if (k >= 1) continue; this.P[w++] = p; if (k < 0) continue; const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const M = this.M[p.add], i = n[p.add]; if (i >= 260) continue; n[p.add]++; const o = i * 4; M.a.array[o] = p.x; M.a.array[o + 1] = p.y; M.a.array[o + 2] = p.z; M.a.array[o + 3] = lerp(p.s0, p.s1, k); M.b.array[o] = p.c[0]; M.b.array[o + 1] = p.c[1]; M.b.array[o + 2] = p.c[2]; M.b.array[o + 3] = p.a * (p.add ? 1 - k * k : (1 - k) * Math.min(1, k * 8)); } this.P.length = w; this.M.forEach((M, i) => { M.g.instanceCount = n[i]; M.m.visible = n[i] > 0; M.a.needsUpdate = M.b.needsUpdate = true; });
      let c = 0; const m = new T.Matrix4(), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); for (let i = ARROWS.length - 1; i >= 0; i--) { const q = ARROWS[i]; if (t > q.t + q.d + 25) { ARROWS.splice(i, 1); continue; } if (t < q.t || c >= 90) continue; const k = Math.min(1, (t - q.t) / q.d), at = (k, o) => o.set(lerp(q.x0, q.x1, k), lerp(q.y0, q.y1, k) + Math.sin(Math.PI * k) * q.arc, lerp(q.z0, q.z1, k)); if (k >= 1 && q.gone) continue; at(k, a); at(Math.max(0, k - .03), b); m.lookAt(a, b, up); if (q.big) m.scale(b.set(q.big, q.big, q.big * .8)); m.setPosition(a); this.arr.setMatrixAt(c++, m); if (k >= 1 && !q.hit) { q.hit = 1; q.on && q.on(); } } this.arr.count = c; this.arr.instanceMatrix.needsUpdate = true;
      const N = [0, 0]; for (let i = SHOTS.length - 1; i >= 0; i--) { const q = SHOTS[i]; let k = t - q.t, j = 0; if (k < 0) continue; while (j < q.S.length && k >= q.S[j].d) { if (!q.S[j].done) { q.S[j].done = 1; q.S[j].on && q.S[j].on(); } k -= q.S[j].d; j++; } if (j >= q.S.length) { SHOTS.splice(i, 1); continue; } const g = q.S[j]; k /= g.d; a.set(lerp(g.x0, g.x1, k), lerp(g.y0, g.y1, k) + 4 * k * (1 - k) * g.arc, lerp(g.z0, g.z1, k)); const o = q.rock ? 1 : 0; if (N[o] < 12 && !q.hide) { m.makeRotationFromEuler(new T.Euler(t * 7, t * 5, 0)); m.scale(b.set(q.r, q.r, q.r)); m.setPosition(a); this.shots[o].setMatrixAt(N[o]++, m); } if (q.trail) q.trail(a.x, a.y, a.z); } this.shots.forEach((s, i) => { s.count = N[i]; s.visible = N[i] > 0; s.instanceMatrix.needsUpdate = true; }); } };
  let ARROWS = [], SHOTS = [];
  V3.fx = FXS;

  // ---------- whirls of magic that stay on the table ----------
  const WHIRL = { // colours: shadow, body, light; h height; add: light or smoke for what flies out of it; k: how thick
    fire: { a: [.10, .012, .004], m: [.95, .16, .02], b: [3.4, 1.7, .34], h: 5, add: 1, w: 1, k: .95 }, chaos: { a: [.045, .004, .02], m: [.34, .012, .10], b: [2.7, .7, 1.05], h: 4.8, add: 1, w: 1, k: .85 }, dark: { a: [.012, .004, .024], m: [.09, .022, .17], b: [.95, .30, 1.9], h: 5.2, add: 1, w: 1.15, k: .95 }, storm: { a: [.05, .08, .12], m: [.24, .40, .52], b: [1.5, 2.3, 2.7], h: 6.4, add: 1, w: .9, k: .75 }, ghost: { a: [.012, .06, .04], m: [.06, .42, .26], b: [.8, 2.6, 1.7], h: 3.6, add: 1, w: 1.1, k: .70 },
    foot: { a: [.01, .035, .003], m: [.07, .30, .02], b: [.9, 2.6, .3], h: 3.0, add: 1, w: 1.05, k: .75 }, plague: { a: [.035, .045, .01], m: [.20, .27, .05], b: [.62, .85, .20], h: 3.8, add: 0, w: 1.2, k: .9 }, rain: { a: [.10, .13, .16], m: [.24, .32, .38], b: [.80, 1.0, 1.15], h: 7, add: 0, w: 1, k: .62 } };
  const VO = new Map(); const FLASK = { mat: {}, geo: {} };
  function whirlMat(k) { if (FLASK.mat[k]) return FLASK.mat[k]; const W = WHIRL[k]; const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { tN: { value: noiseTex }, uTime: FIG.uni.uTime, uA: { value: new T.Vector3(...W.a) }, uM: { value: new T.Vector3(...W.m) }, uB: { value: new T.Vector3(...W.b) }, uK: { value: W.k }, uRain: { value: k === 'rain' ? 1 : 0 } }, vertexShader: 'attribute float aL; varying vec2 vU; varying float vL; varying float vF; uniform float uTime; void main() { vU = uv; vL = aL; vec3 p = position; float y = uv.y; p.x += sin(uTime * 1.3 + y * 5.0 + aL * 2.0) * .22 * y; p.z += cos(uTime * 1.1 + y * 4.0 + aL) * .22 * y; vec4 q = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(position.x, 0.0, position.z)); vF = abs(dot(n, normalize(-q.xyz))); gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform sampler2D tN; uniform float uTime, uK, uRain; uniform vec3 uA, uM, uB; varying vec2 vU; varying float vL; varying float vF; void main() { float s = 1.0 + vL * .45; vec2 p = vec2(vU.x * 2.0 + vU.y * mix(1.1, .05, uRain) + uTime * .16 * s, vU.y * mix(1.0, .55, uRain) - uTime * mix(.32, -1.6, uRain) * s); float n = texture2D(tN, p * vec2(1.0, .55)).r * .62 + texture2D(tN, p * vec2(2.0, 1.4) + .3).g * .38; float f = texture2D(tN, p * vec2(5.0, .9) + vec2(.0, vL * .37)).b; float k = smoothstep(.40, .62, n); float edge = smoothstep(0.0, .07, vU.y) * smoothstep(1.0, .30, vU.y + (.5 - n) * .5); float a = k * edge * mix(.25, 1.0, vF) * uK; float g = n * .75 + f * .25 + (1.0 - vU.y) * .10; vec3 c = mix(uA, uM, smoothstep(.46, .66, g)); c = mix(c, uB, smoothstep(.66, .84, g)); gl_FragColor = vec4(c, a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }); return (FLASK.mat[k] = m); }
  function whirlGeo() { if (FLASK.geo.w) return FLASK.geo.w; const P = [], U = [], L = [], I = []; [[.55, 1.0, .85], [.8, .62, 1], [1.02, 1.25, .62]].forEach(([r0, r1, h], l) => { const n = 28, m = 7, o = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const y = j / m, a = i / n * TAU, rr = lerp(r0, r1, y * y) * (1 - .22 * Math.sin(y * Math.PI)); P.push(Math.cos(a) * rr, y * h, Math.sin(a) * rr); U.push(i / n, y); L.push(l); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = o + j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(L, 1)); g.setIndex(I); return (FLASK.geo.w = g); }
  function shardGeo() { if (FLASK.geo.c) return FLASK.geo.c; const R = mulberry(77), P = [], N = [], C = [], I = []; const spike = (x, z, h, w, lx, lz) => { const n = 6, ring = []; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = i / n * TAU + .3, rr = [w, w * .92, 0][k], y = [0, h * .74, h][k]; ring.push([x + lx * y + Math.cos(a) * rr, y, z + lz * y + Math.sin(a) * rr]); } for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = ring[k * n + i], b = ring[k * n + (i + 1) % n], c = ring[(k + 1) * n + (i + 1) % n], d = ring[(k + 1) * n + i], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], nn = [e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]], l = Math.hypot(...nn) || 1, o = P.length / 3; for (const q of [a, b, c, d]) { P.push(...q); N.push(nn[0] / l, nn[1] / l, nn[2] / l); const t = q[1] / 5, s = .7 + R() * .3; C.push((.05 + .66 * t * t) * s, (.10 + .80 * t * t) * s, (.13 + .84 * t * t) * s); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); } }; spike(0, 0, 5.2, .62, 0, 0); for (let i = 0; i < 17; i++) { const a = R() * TAU, d = .35 + R() * .55, h = 1.1 + R() * 2.6 * (1.2 - d); spike(Math.cos(a) * d * 2.1, Math.sin(a) * d * 2.1, h, .16 + R() * .26, Math.cos(a) * .12, Math.sin(a) * .12); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return (FLASK.geo.c = g); }
  function vortMake(v) { const g = new T.Group(); if (v.look === 'crystal') { const m = new T.Mesh(shardGeo(), FLASK.mat.c || (FLASK.mat.c = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .25, emissive: new T.Color(.01, .03, .07), flatShading: true }))); m.castShadow = true; m.scale.setScalar(v.r / 2.5); g.add(m); } else if (v.look === 'wood') { const F = ['oak0', 'fir0', 'oak1', 'birch0', 'fir1'], R = mulberry(v.id * 91), n = Math.round(4 + v.r * 3.2); g.trees = Array.from({ length: n }, (_, i) => { const a = i / n * TAU * 2.4, d = Math.sqrt((i + .5) / n) * v.r * .86; return { f: F[(R() * F.length) | 0], x: Math.cos(a) * d, y: Math.sin(a) * d, s: .5 + R() * .28, yaw: R() * TAU }; }); } else { const W = WHIRL[v.look] || WHIRL.chaos, m = new T.Mesh(whirlGeo(), whirlMat(WHIRL[v.look] ? v.look : 'chaos')); m.scale.set(v.r * W.w, W.h, v.r * W.w); m.renderOrder = 6; m.frustumCulled = false; g.add(m); g.whirl = m; } scene.add(g); return g; }
  const HERE = (v) => ({ x: v.p.x, z: v.p.y });
  function drawVorts(t, dt) { const L = G.vort || [], seen = new Set(); for (const v of L) { seen.add(v.id); let o = VO.get(v.id); if (!o) { o = { g: vortMake(v), ...HERE(v), k: 0, look: v.look, r: v.r, id: v.id }; VO.set(v.id, o); if (o.g.trees) { props = props.filter((p) => p.vort !== v.id); const names = [...new Set(props.map((p) => p.f))].filter((f) => /^(oak|fir|birch)/.test(f)); for (const q of o.g.trees) props.push({ f: names.length ? names[(q.yaw * 7 | 0) % names.length] : q.f, x: v.p.x + q.x, y: v.p.y + q.y, s: q.s, yaw: q.yaw, h: heightAt(v.p.x + q.x, v.p.y + q.y), tree: true, k: 0, rnd: q.yaw / TAU, vort: v.id }); sceneryAt = null; } } o.k = Math.min(1, o.k + dt * 1.3); if (o.go) { const k = clamp((t - o.go.t) / o.go.d, 0, 1), e = k * k * (3 - 2 * k); o.x = lerp(o.go.x0, o.go.x1, e); o.z = lerp(o.go.z0, o.go.z1, e); if (k >= 1) o.go = null; } else if (!o.hold) { o.x = v.p.x; o.z = v.p.y; } }
    for (const [id, o] of VO) { if (!seen.has(id)) { o.k -= dt * 1.6; if (o.k <= 0) { scene.remove(o.g); VO.delete(id); if (o.g.trees) { props = props.filter((p) => p.vort !== id); sceneryAt = null; } continue; } } const y = hy(o.x, o.z); o.g.position.set(o.x, y, o.z); const e = ease(clamp(o.k, 0, 1)); if (o.g.whirl) { o.g.scale.set(.3 + .7 * e, e, .3 + .7 * e); o.g.whirl.rotation.y = -t * .9; const W = WHIRL[o.look] || WHIRL.chaos; if (rnd() < dt * 9 * (o.r / 1.5)) { const a = rnd(TAU), d = rnd(.4, 1) * o.r, sp = o.look === 'rain' ? 0 : 1; if (o.look === 'fire') { FXS.fc = null; FXS.burst('fire', o.x + Math.cos(a) * d, y + rnd(.2, 1.2), o.z + Math.sin(a) * d, 1, 1.1); } else FXS.add({ x: o.x + Math.cos(a) * d, y: y + (sp ? rnd(.1, 1) : .08), z: o.z + Math.sin(a) * d, vx: -Math.sin(a) * 1.6 * sp, vy: sp ? rnd(.6, 1.8) : .3, vz: Math.cos(a) * 1.6 * sp, life: rnd(.7, 1.3), s0: W.add ? .07 : .25, s1: W.add ? .02 : .7, a: W.add ? .9 : .28, c: W.b, add: W.add ? 1 : 0 }); } if (o.look === 'storm' && rnd() < dt * .7) bolt(o.x + rnd(-.5, .5), y + 5, o.z + rnd(-.5, .5), o.x + rnd(-1, 1) * o.r, y, o.z + rnd(-1, 1) * o.r, W.b, .6); } else if (!o.g.trees) o.g.scale.set(1, Math.max(.001, e), 1); } }
  // a jagged line of light
  function bolt(x0, y0, z0, x1, y1, z1, c, s = 1) { const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) * 1.6)); let ox = 0, oy = 0, oz = 0; for (let i = 0; i <= n; i++) { const k = i / n, w = Math.sin(k * Math.PI); ox += rnd(-.28, .28); oy += rnd(-.22, .22); oz += rnd(-.28, .28); const x = lerp(x0, x1, k) + ox * w, y = lerp(y0, y1, k) + oy * w, z = lerp(z0, z1, k) + oz * w; FXS.add({ x, y, z, life: rnd(.18, .34), s0: .26 * s, s1: .05, a: .95, c, add: 1 }); } FXS.add({ x: x1, y: y1 + .3, z: z1, life: .22, s0: .9 * s, s1: .3, a: .8, c, add: 1 }); }

  // ---------- acting out the battle ----------
  const timers = []; const after = (sec, fn) => { timers.push({ t: now() + sec, fn }); busyUntil = Math.max(busyUntil, now() + sec + .05); };
  const live = () => V3.on && UI.animSpeed !== 0; const wait = (sec) => new Promise((ok) => { if (!live() || V3.skipping) return ok(); const end = now() + sec, lim = performance.now() + (V3.testing ? 1e9 : 9000); const f = () => (now() >= end || V3.skipping || !V3.on || performance.now() > lim ? ok() : setTimeout(f, 25)); f(); });
  const act = (u) => (UN.get(u.uid) || { A: [] }).A; const foe = (a, L) => { let b = null, bd = 1e9; for (const q of L) { const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2; if (d < bd) { bd = d; b = q; } } return b; }; const fireAt = (a) => ({ xb: .27, cv: .33 }[a.fig.set] || .5), actorOf = (f) => act(f.u).find((a) => a.id === (f.kind === 'champ' ? 'champ' : 'c' + f.name)); const front = (u, vs) => { const A = act(u); if (!vs) return A.filter((a) => a.rk === 0); const V = act(vs); return A.map((a) => { const b = foe(a, V); return { a, d: b ? Math.hypot(a.x - b.x, a.z - b.z) - (a.br || 0) - (b.br || 0) : 99 }; }).filter((o) => o.d < 2.6).sort((p, q) => p.d - q.d).map((o) => o.a); };
  const inPoly = (a, Ps) => Ps.some((P) => pointInPoly({ x: a.gx - a.jx, y: a.gz - a.jz }, P));
  const sumHits = (L) => (L || []).reduce((q, h) => q + h.n, 0);
  const big = (u) => (isBig(u) ? Math.max(0, V3.tall(u) - 2.2) : 0); // how far a monster stands above the soldiers
  const A3 = (V3.act = {
    wait, live,
    // the attackers of one group swing; `hits` of them connect
    async strike(att, def, polys, hits, dice, o = {}) {
      if (!live()) return; const D = front(def, att).length ? front(def, att) : act(def); let S = act(att).filter((a) => !a.duel && polys && inPoly(a, polys)); if (!S.length) S = front(att, def); if (!S.length || !D.length) return; const t0 = now(); let h = Math.min(hits, S.length), n = 0; const heavy = S[0].fig.set === '2h' || S[0].fig.set === 'pk'; let order = S.slice().sort(() => Math.random() - .5); if (o.duel) { const [x, y] = o.duel.map(actorOf); if (!x || !y) return; order = Array(Math.min(3, Math.max(1, dice))).fill(x); D.length = 0; D.push(y); h = Math.min(hits, order.length); }
      for (const a of order) { const b = foe(a, D); if (!b) continue; const d = Math.hypot(b.x - a.x, b.z - a.z) || 1, dl = o.duel ? n * .62 : rnd(.42), yaw = Math.atan2(b.x - a.x, b.z - a.z); const L = clamp(d - (a.br || 0) - (b.br || 0) - (a.fig.mount ? 1.7 : heavy ? 1.25 : .95), 0, a.big ? 1.1 : .55); const k = (Math.random() * 6) | 0; const C = clipsOf(a).a, c = C[k % C.length], imp = t0 + dl + c.dur * .42; queue(a, { t: t0 + dl, s: 'a', i: k, lx: (b.x - a.x) / d * L, lz: (b.z - a.z) / d * L, yaw }); const ok = n++ < h; const mx = lerp(a.x, b.x, .62), mz = lerp(a.z, b.z, .62), my = hy(mx, mz) + b.h * .58; if (b.act == null || b.act.end < imp) queue(b, { t: imp - .06, s: ok ? 'h' : 'b', yaw: Math.atan2(a.x - b.x, a.z - b.z) }); after(imp - t0, () => { SFX(ok ? 'hit' : 'block', { x: mx, z: mz }); if (ok) { FXS.burst('spark', mx, my, mz, 3); b.flash = .3; } else FXS.burst('spark', mx, my, mz, 6); });
        if (a.solo && !o.duel && order.length === 1) { SFX('beast', { x: a.x, z: a.z, u: att }); const V = D.slice().sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); for (let i = 1; i < Math.min(Math.max(hits, 1), 8); i++) { const v = V[i % V.length]; if (!v || v === b) continue; after(imp - t0 + rnd(.12), () => { FXS.burst('spark', v.x, hy(v.x, v.z) + v.h * .6, v.z, 3); FXS.burst('dust', v.x, hy(v.x, v.z) + .1, v.z, 2, .8); if (!v.act && v.dead == null) queue(v, { t: now(), s: 'h', yaw: Math.atan2(a.x - v.x, a.z - v.z) }); }); } after(imp - t0, () => { shake = Math.max(shake, .6); FXS.burst('dust', b.x, hy(b.x, b.z) + .1, b.z, 6, 1.1); }); } }
      const T1 = Math.max((heavy ? .62 : .5) + .3, S[0].solo ? (clipsOf(S[0]).a[0].dur * .42 + .4) : 0); after(.42, () => { if (o.charge) shake = .5; }); await wait(T1 + .35 + (o.duel ? (order.length - 1) * .62 : 0));
    },
    async wound(def, att, n, one) { if (!live() || !n) return; const D = one ? [actorOf(one)].filter(Boolean) : front(def, att), t = now(); D.sort(() => Math.random() - .5).slice(0, Math.min(n, D.length)).forEach((b, i) => { queue(b, { t: t + i * .05, s: 'h' }); after(i * .05 + .06, () => { b.flash = .55; SFX('stab', { x: b.x, z: b.z, u: def }); FXS.burst('blood', b.x, hy(b.x, b.z) + b.h * .6, b.z, 4); }); }); await wait(.45); },
    async save(def, att, ok, one) { if (!live() || !ok) return; const D = one ? [actorOf(one)].filter(Boolean) : front(def, att), t = now(); D.slice(0, ok).forEach((b, i) => { queue(b, { t: t + i * .06, s: 'b' }); after(i * .06 + .1, () => { SFX('block', { x: b.x, z: b.z }); FXS.burst('spark', b.x + Math.sin(b.yaw) * .4, hy(b.x, b.z) + b.h * .6, b.z + Math.cos(b.yaw) * .4, 6); }); }); await wait(.4); },
    deaths(u, n, who) { // called while the rules already have fewer models: pick the fallen from the fighting ranks
      const R = UN.get(u.uid); if (!R || !R.A.length || !n) return; if (!live()) { sync(u); return; } const L = R.A.filter((a) => a.dead == null); const near = (A3.last && L.map((a) => [a, Math.min(...A3.last.map((b) => Math.hypot(b.x - a.x, b.z - a.z)))]).sort((p, q) => p[1] - q[1]).map((p) => p[0])) || L; const pool = near.filter((a) => a.id === 'rf' || (a.id === 'std' && !u.std) || (a.id === 'mus' && !u.mus) || (a.id === 'champ' && !u.champ) || (a.id[0] === 'c' && a.id !== 'champ' && !u.chars.some((c) => 'c' + c.name === a.id))); const sp = pool.filter((a) => a.id !== 'rf' && !(a.id === 'std' && u.std) && !(a.id === 'mus' && u.mus)); const rest = pool.filter((a) => !sp.includes(a)); const dead = [...sp, ...rest].slice(0, n); const big = dead.some((a) => a.id[0] === 'c' && a.id !== 'champ'); dead.forEach((a, i) => { const dl = (big ? .1 : 0) + rnd(.45); kill(a, dl); after(dl + .05, () => SFX('die', { x: a.x, z: a.z, u, horse: a.fig.mount })); R.A.splice(R.A.indexOf(a), 1); }); R.sig = ''; after(1.35, () => sync(u)); const wipe = !alive(u); if (big || wipe) closeUp(dead[0], big ? 1.5 : 1.1);
    },
    async volley(sh, tg, n, kind) {
      if (!live()) return; const S = act(sh).filter((a) => a.rk < 2), D = act(tg); if (!S.length || !D.length) return; const gun = kind === 'gun', thrown = kind === 'throw', t = now(); let far = 0; const vict = front(tg, null).length ? front(tg, null) : D; A3.last = S;
      S.slice(0, 26).forEach((a, i) => { const C = clipsOf(a).s; const dl = rnd(.35), c = C && C[0]; const rel = c ? c.dur * fireAt(a) : .5; if (C) queue(a, { t: t + dl, s: 's', yaw: Math.atan2(D[0].x - a.x, D[0].z - a.z) }); else queue(a, { t: t + dl, s: 'a' }); const b = vict[(rnd() * vict.length) | 0], y0 = hy(a.x, a.z) + a.h * .72, rch = gun ? .85 : .45, sx = a.x + Math.sin(a.yaw) * rch, sz = a.z + Math.cos(a.yaw) * rch, d = Math.hypot(b.x - a.x, b.z - a.z), hit = i < n; const fl = gun ? .06 + d * .004 : .35 + d * .022; far = Math.max(far, dl + rel + fl); const ex = b.x + (hit ? 0 : rnd(-.9, .9)), ezz = b.z + (hit ? 0 : rnd(-.9, .9)); after(dl + rel, () => SFX(gun ? 'gun' : thrown ? 'swing' : 'bow', { x: sx, z: sz })); if (gun) after(dl + rel, () => { FXS.burst('flash', sx, y0, sz, 1); FXS.burst('smoke', sx, y0, sz, 4); }); else ARROWS.push({ t: t + dl + rel, d: fl, x0: sx, y0, z0: sz, x1: ex, y1: hit ? hy(b.x, b.z) + b.h * .55 : hy(ex, ezz) + .06, z1: ezz, arc: thrown ? d * .10 : Math.min(5, d * .20), gone: hit }); if (hit) after(dl + rel + fl, () => { SFX(gun || i % 2 ? 'stab' : 'arrow', { x: b.x, z: b.z, u: tg }); b.flash = .5; FXS.burst('blood', b.x, hy(b.x, b.z) + b.h * .6, b.z, 3); if (b.dead == null) queue(b, { t: now(), s: 'h' }); }); else after(dl + rel + fl, () => { if (!gun) SFX('arrow', { x: ex, z: ezz }); FXS.burst('dust', ex, hy(ex, ezz) + .05, ezz, 2, .5); }); });
      after(clipsOf(S[0]).s ? clipsOf(S[0]).s[0].dur * fireAt(S[0]) : .4, () => { if (gun) shake = .25; after(gun ? .3 : .12, () => A3.follow(tg, gun ? .45 : Math.max(.5, far - .7), .2)); }); await wait(far + (gun ? .75 : .3));
    },
    // a war machine or a monster shoots
    async machine(u, t, o) {
      if (!live()) return; const a = act(u)[0], D = act(t); if (!a || !D.length) return; const t0 = now(), c = (clipsOf(a).s || [])[0], k = a.fig.set, W0 = !c || a.f.ride && !MACH.test(k) && o.k === 'bolt', rel = c ? c.dur * (k === 'gun' || k === 'gunw' ? .245 : k === 'cata' ? .265 : k === 'treb' ? .335 : k === 'bolt' ? .2 : k === 'jv' ? .5 : .36) : .45; const at = o.at ? { x: o.at.x, z: o.at.y } : { x: D[0].x, z: D[0].z }; const turn = MACH.test(k) ? undefined : Math.atan2(at.x - a.x, at.z - a.z); queue(a, { t: t0, s: c ? 's' : 'a', yaw: turn }); if (!MACH.test(k)) SFX('beast', { x: a.x, z: a.z, u });
      const side = isBig(u) && V3.tall(u) > 2.4 && Math.hypot(at.x - a.x, at.z - a.z) < 20; let far = 1, M = null; const dir = () => { const m = muzzle(a); return m; }; const crash = (x, z, s, snd) => { const y = hy(x, z); FXS.sc = [.20, .15, .095]; FXS.burst('big', x, y + .1, z, Math.round(6 * s), s); FXS.sc = null; FXS.burst('dirt', x, y + .1, z, Math.round(16 * s), s); shake = Math.max(shake, .8 * s); SFX(snd || 'thud', { x, z }); };
      const struck = (L, x, z, r) => { for (const h of L) for (const b of act(h.v)) { const d = Math.hypot(b.x - x, b.z - z) - (b.br || 0); if (d < r && b.dead == null) { b.flash = .6; queue(b, { t: now() + rnd(.08), s: 'h', yaw: Math.atan2(x - b.x, z - b.z) }); } } };
      if (o.k === 'ball') { // out of the barrel, down to the first mark, then bouncing on
        const P = (d) => ({ x: o.A.x + o.dir.x * d, z: o.A.y + o.dir.y * d }), p1 = P(o.from), p2 = P(o.to), L1 = Math.max(.16, o.from * .016), d2 = o.to - o.from, L2 = Math.max(.08, d2 * .035); far = rel + L1 + L2; const line = []; for (let d = o.from; d <= o.to + .01; d += .7) line.push(P(d)); A3.last = o.hits.length ? line : [P(o.to)];
        after(rel, () => { M = dir(); SFX(o.warp ? 'warp' : 'cannon', { x: M.x, z: M.z }); FXS.burst('flash', M.x, M.y, M.z, 1, 3.4); if (o.warp) { FXS.mc = [.35, 2.2, .5]; for (let i = 0; i <= 46; i++) { const q = P(o.from * i / 46 + 1.2 * (1 - i / 46)), y = lerp(M.y, hy(p1.x, p1.z) + .3, i / 46); after(i * .003, () => FXS.burst('magic', q.x + rnd(-.18, .18), y + rnd(-.18, .18), q.z + rnd(-.18, .18), 2, 1.5)); } } FXS.sc = [.66, .64, .60]; FXS.burst('big', M.x + Math.sin(a.yaw) * .4, M.y, M.z + Math.cos(a.yaw) * .4, 9, .8); FXS.sc = null; shake = .8; SHOTS.push({ t: now(), r: .13, hide: o.warp, trail: o.warp ? (x, y, z) => { FXS.mc = [.35, 2.2, .5]; FXS.burst('magic', x, y, z, 2, 1.3); } : (x, y, z) => rnd() < .5 && FXS.add({ x, y, z, life: .5, s0: .08, s1: .22, a: .30, c: [.6, .58, .55] }), S: [{ x0: M.x, y0: M.y, z0: M.z, x1: p1.x, y1: hy(p1.x, p1.z) + .1, z1: p1.z, arc: .3 + o.from * .02, d: L1, on: () => { crash(p1.x, p1.z, 1); struck(o.hits, p1.x, p1.z, 1.1); } }, ...(d2 > .3 ? [{ x0: p1.x, y0: hy(p1.x, p1.z) + .12, z0: p1.z, x1: p2.x, y1: hy(p2.x, p2.z) + .12, z1: p2.z, arc: Math.min(.7, d2 * .07), d: L2, on: () => crash(p2.x, p2.z, .7) }] : [])] }); if (d2 > .3) for (let d = 1; d < d2; d += 1) after(L1 + d / d2 * L2, () => { const q = P(o.from + d); struck(o.hits, q.x, q.z, .9); FXS.burst('dust', q.x, hy(q.x, q.z) + .1, q.z, 2, .8); }); flyTo({ x: p1.x, z: p1.z, dist: clamp(7 + d2 * .5, 8.5, 14), yaw: cam.yaw, pitch: .42 }, Math.max(.35, L1 + .1), true); }); }
      else if (o.k === 'stone') { const fl = 1.0 + Math.hypot(at.x - a.x, at.z - a.z) * .018; far = rel + fl; A3.last = [at]; const s = o.r > 2 ? 1.7 : 1.15;
        after(rel, () => { M = dir(); SFX(o.fire ? 'cannon' : k === 'jv' ? 'swing' : 'sling', { x: M.x, z: M.z }); if (o.fire) { FXS.burst('flash', M.x, M.y, M.z, 1, 3.6); FXS.burst('big', M.x, M.y, M.z, 8, .9); } shake = .3; SHOTS.push({ t: now(), rock: !o.fire, r: k === 'jv' ? .42 : o.skull ? .17 : o.fire ? .2 : .24, trail: o.fire || o.skull ? (x, y, z) => { FXS.fc = o.skull ? [.5, 1.9, .7] : o.warp ? [1.7, .25, 1.9] : [2.4, .7, .14]; FXS.burst('fire', x, y, z, 2, .9); if (rnd() < .4) FXS.burst('smoke', x, y, z, 1, .8); } : (x, y, z) => rnd() < .35 && FXS.burst('dust', x, y, z, 1, .5), S: [{ x0: M.x, y0: M.y, z0: M.z, x1: at.x, y1: hy(at.x, at.z) + .15, z1: at.z, arc: 4 + fl * 2.6, d: fl, on: () => { crash(at.x, at.z, s, o.fire ? 'explode' : 'thud'); if (o.fire || o.skull) { FXS.fc = o.skull ? [.5, 1.9, .7] : o.warp ? [1.7, .25, 1.9] : [2.4, .7, .14]; FXS.burst('fire', at.x, hy(at.x, at.z) + .2, at.z, 30, 1.5 * s); if (o.fire) FXS.burst('flash', at.x, hy(at.x, at.z) + .5, at.z, 1, 7); } struck(o.hits, at.x, at.z, o.r + .4); } }] }); after(fl * .22, () => flyTo({ x: at.x, z: at.z, dist: 12.5, yaw: cam.yaw + .15, pitch: .46 }, fl * .62, true)); }); }
      else if (o.k === 'bolt' || o.k === 'multi') { const n = Math.min(o.n || 1, 20), hits = sumHits(o.hits), gun = o.k === 'multi', gap = gun ? .06 : n > 1 ? .13 : 0, vict = act(t).filter((b) => b.dead == null), near = foe(a, vict) || vict[0], V = vict.slice().sort((p, q) => Math.hypot(p.x - near.x, p.z - near.z) - Math.hypot(q.x - near.x, q.z - near.z)); A3.last = [{ x: a.x, z: a.z }];
        for (let i = 0; i < n; i++) after(rel + i * gap, () => { M = dir(); const b = V[(n === 1 ? 0 : (rnd() * Math.min(V.length, 10)) | 0)], hit = i < hits, ex = b.x + (hit ? 0 : rnd(-1.2, 1.2)), ez = b.z + (hit ? 0 : rnd(-1.2, 1.2)), d = Math.hypot(ex - M.x, ez - M.z), fl = gun ? .05 + d * .004 : .12 + d * .013; const x0 = M.x + (gun ? rnd(-.35, .35) * Math.cos(a.yaw) : 0), z0 = M.z - (gun ? rnd(-.35, .35) * Math.sin(a.yaw) : 0); if (gun) { SFX('gun', { x: x0, z: z0 }); FXS.burst('flash', x0, M.y, z0, 1, 1.5); FXS.burst('smoke', x0, M.y, z0, 3, 1.5); shake = Math.max(shake, .3); } else { SFX('bolt', { x: x0, z: z0 }); ARROWS.push({ t: now(), d: fl, x0, y0: M.y, z0, x1: ex, y1: hit ? hy(b.x, b.z) + b.h * .5 : hy(ex, ez) + .08, z1: ez, arc: Math.min(1.6, d * .04), gone: hit, big: n > 1 ? 1.5 : 2.6 }); } after(fl, () => { if (hit) { SFX('stab', { x: b.x, z: b.z, u: t }); b.flash = .55; FXS.burst('blood', b.x, hy(b.x, b.z) + b.h * .55, b.z, 5); if (b.dead == null) queue(b, { t: now(), s: 'h' }); } else { SFX('arrow', { x: ex, z: ez }); FXS.burst('dust', ex, hy(ex, ez) + .06, ez, 3, .7); } }); });
        far = rel + n * gap + .35; after(rel + .1, () => A3.follow(t, .5, .15)); }
      else if (o.k === 'flame') { A3.last = [{ x: a.x, z: a.z }]; const dx = o.dir.x, dz = o.dir.y, scrap = o.col === 'scrap', C1 = scrap ? [.42, .40, .38] : [1.45, .42, .055], C2 = scrap ? [2.2, 1.0, .3] : [1.05, .17, .02]; far = rel + 1.25; after(rel, () => { M = dir(); SFX(scrap ? 'cannon' : 'flame', { x: M.x, z: M.z }); if (scrap) { FXS.burst('flash', M.x, M.y, M.z, 1, 3.4); FXS.burst('big', M.x, M.y, M.z, 8, .8); shake = .8; } const reach = Math.hypot(o.at.x - M.x, o.at.y - M.z) + 7.6; for (let i = 0; i < 74; i++) after(i * .0125, () => { const m = dir(), k = rnd(.55, 1), v = reach / .62 * k, w = rnd(-.13, .13); FXS.add({ x: m.x, y: m.y, z: m.z, vx: (dx + dz * w) * v, vy: (hy(o.at.x, o.at.y) + .5 - m.y) / .62 + rnd(-.3, .9), vz: (dz - dx * w) * v, life: rnd(.55, .8), s0: .12, s1: rnd(.7, 1.25), a: .34, c: i % 3 ? C1 : C2, add: 1 }); if (i % 6 === 0) FXS.add({ x: m.x + dx * 3, y: m.y, z: m.z + dz * 3, vx: dx * v * .5, vy: 1.2, vz: dz * v * .5, life: 1.5, s0: .3, s1: 1.4, a: .28, c: [.09, .08, .08], drag: 1 }); }); after(.35, () => { shake = .4; for (const h of o.hits) for (const b of act(h.v)) if (b.dead == null && rnd() < .7) { const rx = b.x - o.at.x, rz = b.z - o.at.y, al = rx * dx + rz * dz, ac = Math.abs(rx * dz - rz * dx); if (al > -1 && al < 9 && ac < 1.7 + (b.br || 0)) { b.flash = .8; FXS.fc = C1; FXS.burst('fire', b.x, hy(b.x, b.z) + b.h * .4, b.z, 4, 1); queue(b, { t: now() + rnd(.2), s: 'h' }); } } if (!side) A3.follow(t, .7, .2); }); }); }
      else if (o.k === 'dirge') { A3.last = [{ x: a.x, z: a.z }]; far = rel + 1.1; after(rel, () => { M = dir(); SFX('scream', { x: M.x, z: M.z }); FXS.mc = [.55, 1.7, .95]; for (let i = 0; i < 6; i++) after(i * .13, () => { const m = dir(), yaw = Math.atan2(at.x - m.x, at.z - m.z); for (let q = 0; q < 16; q++) { const w = (q / 15 - .5) * 1.1; FXS.add({ x: m.x, y: m.y, z: m.z, vx: Math.sin(yaw + w) * 9, vy: -m.y * .8, vz: Math.cos(yaw + w) * 9, life: .95, s0: .16, s1: .55, a: .2, c: [.22, .75, .42], add: 1 }); } }); after(.55, () => { for (const b of D) if (rnd() < .6) { b.flash = .4; queue(b, { t: now() + rnd(.3), s: 'h' }); } if (!side) A3.follow(t, .6, .2); }); }); }
      await wait(far + .55);
    },
    async misfire(u, r, powder) { if (!live()) return; const a = act(u)[0]; if (!a) return; const m = MACH.test(a.fig.set) ? muzzle(a) : { x: a.x, y: hy(a.x, a.z) + a.h * .5, z: a.z }, bang = r === 1 && powder; SFX(bang ? 'explode' : 'fizzle', { x: a.x, z: a.z }); FXS.sc = [.22, .21, .20]; FXS.burst('big', a.x, m.y, a.z, bang ? 22 : 8, bang ? 1.5 : .7); FXS.sc = null; if (bang) { FXS.burst('flash', a.x, m.y, a.z, 1, 9); FXS.fc = null; FXS.burst('fire', a.x, m.y, a.z, 34, 2); FXS.burst('spark', a.x, m.y, a.z, 30); FXS.burst('dirt', a.x, m.y, a.z, 26, 1.5); shake = 1.7; } else { FXS.burst('spark', m.x, m.y, m.z, 10); shake = .35; } await wait(bang ? 1.2 : .7); },
    scratch(u, n) { if (!live()) return; for (const a of act(u)) if (a.solo) { queue(a, { t: now(), s: 'h' }); a.flash = .6; for (let i = 0; i < Math.min(4, n); i++) FXS.burst(isWM(u) ? 'spark' : 'blood', a.x + rnd(-.5, .5), hy(a.x, a.z) + a.h * rnd(.3, .7), a.z + rnd(-.5, .5), 5); } },
    // a giant topples onto the enemy
    async fall(u, t) { if (!live()) return; const R = UN.get(u.uid); let a = R && R.A[0]; if (a) { R.A.length = 0; const D = act(t), b = D.length ? foe(a, D) : null; if (b) a.gy = a.yaw = Math.atan2(b.x - a.x, b.z - a.z); kill(a, 0); } else a = CORPSES.slice().reverse().find((q) => q.u === u); if (!a) return; const c = clipsOf(a).d[0]; after(c.dur * .62, () => { const x = a.x + Math.sin(a.yaw) * 1.6, z = a.z + Math.cos(a.yaw) * 1.6; FXS.sc = [.20, .15, .095]; FXS.burst('big', x, hy(x, z) + .1, z, 16, 1.5); FXS.sc = null; FXS.burst('dirt', x, hy(x, z) + .1, z, 20, 1.2); shake = 1.6; SFX('thud', { x, z, v: 1 }); for (const b of act(t)) if (Math.hypot(b.x - x, b.z - z) < 3.2) queue(b, { t: now() + rnd(.1), s: 'h' }); A3.last = [{ x, z }]; }); await wait(c.dur * .62 + .8); },
    // the wizard gathers power while the casting dice roll
    async caster(u) { if (!live() || V3.fight || !alive(u)) return; const C = act(u).find((a) => /^c/.test(a.id) && a.fig.set === 'wz') || act(u)[0]; if (!C) return; cine(true); flyTo({ x: C.x, z: C.z, dist: 8.5, yaw: ((UI.playerSide || 0) === 0 ? 0 : Math.PI) + (u.side === (UI.playerSide || 0) ? .5 : .35), pitch: .32 }, .6, true); queue(C, { t: now() + .35, s: 'm' }); after(.3, () => SFX('gather', { x: C.x, z: C.z })); FXS.mc = [.5, .7, 1.9]; for (let i = 0; i < 12; i++) after(.45 + i * .07, () => FXS.burst('magic', C.x, hy(C.x, C.z) + C.h * 1.2, C.z, 1)); await wait(.6); },
    async spell(cu, tg, o = {}) {
      if (!live() || !tg) return; const C = cu && (act(cu).find((a) => /^c/.test(a.id) && a.fig.set === 'wz') || act(cu)[0]), D = act(tg); if (!D.length) return; const col = o.col || [2.1, .62, .10], look = o.look || (o.good ? 'bless' : 'orb'), cx = D.reduce((s, a) => s + a.x, 0) / D.length, cz = D.reduce((s, a) => s + a.z, 0) / D.length, t = now(), near = V3.fight || cu === tg; FXS.mc = col; let d = .15; const y1 = hy(cx, cz), hurt = (L, p = 1) => { for (const a of L) if (a.dead == null && rnd() < p) { a.flash = .6; queue(a, { t: now() + rnd(.15), s: 'h' }); } }, some = D.slice().sort(() => Math.random() - .5).slice(0, clamp((o.n || 8) + 2, 5, 22));
      if (C) { queue(C, { t, s: 'm', yaw: cu === tg ? undefined : Math.atan2(cx - C.x, cz - C.z) }); for (let i = 0; i < 16; i++) after(.1 + i * .05, () => { FXS.mc = col; FXS.burst('magic', C.x, hy(C.x, C.z) + C.h * 1.25, C.z, 2); }); d = .95; if (!near) after(d - .1, () => A3.follow(tg, .5, .2)); d += .3; } const hx = C ? C.x : cx, hz = C ? C.z : cz, h0 = C ? hy(C.x, C.z) + C.h * 1.15 : y1 + 6; A3.last = C ? [C] : null;
      const fly = (dur, high, size = 1) => { for (let i = 0; i <= 40; i++) after(d + i * dur / 40, () => { const k = i / 40; FXS.mc = col; FXS.burst('magic', lerp(hx, cx, k), lerp(h0, y1 + .8, k) + Math.sin(k * Math.PI) * high, lerp(hz, cz, k), 4, size); }); d += dur; };
      if (look === 'bless' || look === 'curse') { if (C && cu !== tg) fly(.5, 1.6, .8); after(d, () => { SFX('spellhit', { x: cx, z: cz, good: look === 'bless' }); for (const a of D.slice(0, 26)) { const y = hy(a.x, a.z); for (let i = 0; i < 7; i++) { const w = i / 7 * TAU, q = (a.br || .35) + .15; look === 'bless' ? FXS.add({ x: a.x + Math.cos(w) * q, y, z: a.z + Math.sin(w) * q, vy: rnd(1.1, 2.1), t: now() + i * .05, life: 1, s0: .11, s1: .02, a: .95, c: col, add: 1 }) : FXS.add({ x: a.x + Math.cos(w) * q * 1.5, y: y + a.h * 1.5, z: a.z + Math.sin(w) * q * 1.5, vx: -Math.cos(w) * .5, vy: -rnd(1, 1.9), vz: -Math.sin(w) * .5, t: now() + i * .05, life: .95, s0: .16, s1: .05, a: .8, c: col, add: 1 }); } a.flash = .6; if (look === 'curse' && a.dead == null) queue(a, { t: now() + rnd(.3), s: 'h' }); } }); d += .75; }
      else if (look === 'bolt') { after(d, () => { SFX('warp', { x: cx, z: cz }); const T0 = some.slice(0, clamp(o.n || 1, 1, 6)); for (let k = 0; k < 3; k++) after(k * .09, () => { for (const b of T0) bolt(hx, h0, hz, b.x, hy(b.x, b.z) + b.h * .5, b.z, col, 1.1); }); shake = .7; hurt(some, .7); for (const b of T0) FXS.burst('spark', b.x, hy(b.x, b.z) + b.h * .5, b.z, 8); }); d += .5; }
      else if (look === 'beam' && o.dir) { const L = Math.min(o.len || 12, 34); after(d, () => { SFX('warp', { x: cx, z: cz }); for (let q = 0; q < 6; q++) after(q * .05, () => { for (let i = 0; i <= L * 2.2; i++) { const e = i / 2.2, x = hx + o.dir.x * e, z = hz + o.dir.y * e; FXS.add({ x, y: hy(x, z) + 1 + rnd(-.1, .1), z, life: rnd(.3, .6), s0: .34, s1: .08, a: .8, c: col, add: 1 }); } }); shake = .5; hurt(D, .6); }); d += .7; }
      else if (look === 'fire' || look === 'pinkfire') { const pink = look === 'pinkfire'; if (C && !near) { after(d, () => SFX('flame', { x: hx, z: hz })); for (let i = 0; i <= 34; i++) after(d + i * .016, () => { const k = i / 34; FXS.fc = pink ? col : null; FXS.burst('fire', lerp(hx, cx, k), lerp(h0, y1 + .7, k) + Math.sin(k * Math.PI) * 2, lerp(hz, cz, k), 3, 1.5); }); d += .56; } after(d, () => { SFX('explode', { x: cx, z: cz, v: .6 }); FXS.fc = pink ? col : null; for (const a of some) { FXS.burst('fire', a.x, hy(a.x, a.z) + .3, a.z, 6, 1.5); if (rnd() < .5) FXS.burst('smoke', a.x, hy(a.x, a.z) + 1, a.z, 1, 1.3); } FXS.burst('flash', cx, y1 + 1, cz, 1, 5); shake = .8; hurt(D, .6); }); d += .5; }
      else if (look === 'blast' || look === 'burst') { const p = o.at ? { x: o.at.x, z: o.at.y } : { x: cx, z: cz }, R = o.r || 1.6; for (let i = 0; i < 26; i++) after(d + i * .014, () => { const k = i / 26, w = rnd(TAU); FXS.add({ x: p.x + Math.cos(w) * R * (1.6 - k), y: hy(p.x, p.z) + 7 * (1 - k) + .3, z: p.z + Math.sin(w) * R * (1.6 - k), vy: -5, life: .35, s0: .3, s1: .12, a: .8, c: col, add: 1 }); }); d += .4; after(d, () => A3.boom(p, R, col, D)); d += .45; }
      else if (look === 'storm') { after(d, () => { SFX('scream', { x: cx, z: cz, v: .5 }); const dx = cx - hx, dz = cz - hz, l = Math.hypot(dx, dz) || 1; for (let i = 0; i < 60; i++) after(i * .012, () => { const w = rnd(-2, 2), k = rnd(.2, 1); FXS.add({ x: lerp(hx, cx, k) - dz / l * w, y: y1 + rnd(.3, 2), z: lerp(hz, cz, k) + dx / l * w, vx: dx / l * 13, vz: dz / l * 13, life: .5, s0: .14, s1: .6, a: .3, c: [.65, .9, 1.1], add: 1 }); }); after(.4, () => { hurt(D, .9); for (const a of some) FXS.burst('dust', a.x, hy(a.x, a.z) + .2, a.z, 3, 1.4); shake = .8; }); }); d += .95; }
      else if (look === 'swarm') { after(d, () => { SFX('scream', { x: cx, z: cz, v: .35 }); for (let i = 0; i < 90; i++) after(i * .009, () => { const w = rnd(TAU), q = rnd(1, 4); FXS.add({ x: cx + Math.cos(w) * q, y: y1 + rnd(1.5, 5), z: cz + Math.sin(w) * q, vx: -Math.cos(w) * q * 1.6, vy: -rnd(2, 4.5), vz: -Math.sin(w) * q * 1.6, life: rnd(.5, .8), s0: .10, s1: .07, a: .95, c: [.03, .028, .03] }); }); after(.45, () => { hurt(D, .7); for (const a of some) FXS.burst('blood', a.x, hy(a.x, a.z) + a.h * .6, a.z, 3); }); }); d += 1; }
      else { if (C && look !== 'gout') fly(.55, 1.8, 1); else if (C) { after(d, () => { SFX('flame', { x: hx, z: hz }); const yw = Math.atan2(cx - hx, cz - hz); for (let i = 0; i < 60; i++) after(i * .011, () => { const w = yw + rnd(-.16, .16), v = rnd(6, 11); FXS.add({ x: hx, y: h0 - .4, z: hz, vx: Math.sin(w) * v, vy: rnd(-1.6, .6), vz: Math.cos(w) * v, life: .6, s0: .12, s1: .7, a: .4, c: col, add: 1 }); }); }); d += .5; } after(d, () => { SFX('spellhit', { x: cx, z: cz }); for (const a of some) { FXS.mc = col; FXS.burst('magic', a.x, hy(a.x, a.z) + a.h * .5, a.z, 6, 1); if (rnd() < .5) FXS.burst('smoke', a.x, hy(a.x, a.z) + a.h * .4, a.z, 1, .8); } hurt(D, .75); shake = .4; }); d += .35; }
      await wait(d + .5); },
    // light, dirt and a shock on the ground
    boom(p, R, col, D) { const y = hy(p.x, p.z); SFX('explode', { x: p.x, z: p.z }); FXS.burst('flash', p.x, y + .5, p.z, 1, 7); for (let i = 0; i < 40; i++) { const w = i / 40 * TAU, v = R * 3; FXS.add({ x: p.x, y: y + .15, z: p.z, vx: Math.cos(w) * v, vz: Math.sin(w) * v, life: .5, s0: .35, s1: .15, a: .9, c: col, add: 1, drag: 2 }); } FXS.sc = [.20, .15, .095]; FXS.burst('big', p.x, y + .1, p.z, 7, R * .55); FXS.sc = null; FXS.burst('dirt', p.x, y + .1, p.z, 14, 1); shake = 1; for (const b of D || []) if (b.dead == null && Math.hypot(b.x - p.x, b.z - p.z) < R + .8) { b.flash = .7; queue(b, { t: now() + rnd(.08), s: 'h', yaw: Math.atan2(p.x - b.x, p.z - b.z) }); } },
    async blast(at, R, col) { if (!live()) return; const p = { x: at.x, z: at.y }; flyTo({ x: p.x, z: p.z, dist: 11, yaw: cam.yaw, pitch: .4 }, .4, true); await wait(.4); const all = []; for (const q of UN.values()) all.push(...q.A); A3.boom(p, R, col, all); await wait(1.1); },
    // a whirl appears, wanders or fades
    async vortex(u, v, from) { if (!live() || !v) { if (live()) await wait(.7); return; } const x = v.p.x, z = v.p.y, o = VO.get(v.id); if (u) { const C = act(u).find((a) => /^c/.test(a.id) && a.fig.set === 'wz') || act(u)[0]; if (C) queue(C, { t: now(), s: 'm', yaw: Math.atan2(x - C.x, z - C.z) }); await wait(.6); flyTo({ x, z, dist: 13, yaw: cam.yaw, pitch: .4 }, .7, true); after(.5, () => SFX(v.look === 'fire' ? 'flame' : v.look === 'crystal' ? 'spellhit' : 'scream', { x, z, v: .7 })); await wait(1.9); return; } cine(true); if (o) o.go = { x0: from ? from.x : o.x, z0: from ? from.y : o.z, x1: x, z1: z, t: now() + .35, d: from ? 1.1 : .5 }; if (from) flyTo({ x: (from.x + x) / 2, z: (from.y + z) / 2, dist: 16, yaw: cam.yaw, pitch: .45 }, .45, true); if (from) after(.4, () => SFX(v.look === 'fire' ? 'flame' : v.look === 'foot' ? 'thud' : 'scream', { x, z, v: .6 })); await wait(from ? 1.6 : .6); },
    // a unit vanishes and steps out of the air somewhere else
    async jump(u) { if (!live()) return; const S0 = act(u); FXS.mc = [.4, 1.5, 1.3]; for (const a of S0) { FXS.burst('magic', a.x, hy(a.x, a.z) + a.h * .5, a.z, 7, 1.2); } SFX('spell', {}); await wait(.35); for (const a of S0) { a.mv = null; } sync(u); for (const a of act(u)) { a.x = a.gx; a.z = a.gz; a.yaw = a.gy; a.mv = null; } const c = centre(fpOf(u)); flyTo({ x: c.x, z: c.y, dist: 13, yaw: cam.yaw, pitch: .4 }, .6, true); await wait(.6); for (const a of act(u)) FXS.burst('magic', a.x, hy(a.x, a.z) + a.h * .5, a.z, 7, 1.2); await wait(.9); goBack(); },
    async duel(f, g) { if (!live()) return; const a = actorOf(f), b = actorOf(g); if (!a || !b) return; const big = (a.fig.mount || b.fig.mount ? .95 : .62) + Math.max(a.br || 0, b.br || 0) * .62, H = Math.max(0, a.h - 1.7, b.h - 1.7), cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, d = Math.PI / 2 - fpOf(f.u).a, sx = Math.sin(d), sz = Math.cos(d); ring = { x: cx, z: cz, r: big * 3.1, k: 0 }; [[a, -1, d], [b, 1, d + Math.PI]].forEach(([q, s, yaw]) => { q.duel = { x: cx + sx * big * s, z: cz + sz * big * s, yaw }; q.gx = q.duel.x; q.gz = q.duel.z; q.gy = yaw; q.mv = { x: q.x, z: q.z, y: q.yaw, t: now(), d: .9, dir: null }; }); ring.cam = { x: cx, z: cz, dist: 5.2 + big * 2.2 + H * 2.3, yaw: d + Math.PI / 2 + (Math.random() < .5 ? .35 : -.35), pitch: H > .6 ? .36 : .52 }; ring.near = 1; flyTo(ring.cam, 1.0, true); orbit = .05; const t = now(); for (const u of [f.u, g.u]) for (const q of act(u)) if (!q.duel && Math.hypot(q.x - cx, q.z - cz) < 4 && rnd() < .5) queue(q, { t: t + .6 + rnd(.8), s: 'c' }); await wait(1.5); },
    async scene(duel, us) { if (!live() || !ring || ring.off || !!duel === !!ring.near) return; ring.near = duel ? 1 : 0; if (duel) { flyTo(ring.cam, .6, true); await wait(.6); } else await A3.focus(us, .7); },
    endDuel() { if (ring) ring.off = 1; for (const R of UN.values()) { let was = 0; for (const a of R.A) if (a.duel) { a.duel = null; was = 1; } if (was) R.sig = ''; } },
    async raise(cu, u, n) { if (!live() || !n) return; const R = UN.get(u.uid); if (R) { R.rise = n; } const C = cu && act(cu).find((a) => a.id[0] === 'c' && a.id !== 'champ'); if (C) { queue(C, { t: now(), s: 'm' }); FXS.mc = [.18, 1.25, .38]; for (let i = 0; i < 12; i++) after(.1 + i * .05, () => FXS.burst('magic', C.x, hy(C.x, C.z) + C.h * 1.2, C.z, 2)); } const c = centre(fpOf(u)); flyTo({ x: c.x, z: c.y, dist: 11, yaw: cam.yaw + .3, pitch: .4 }, .7, true); await wait(2.6); goBack(); await wait(.6); },
    cheer(u) { if (!live() || !u || !alive(u)) return; const t = now(); { const c = centre(fpOf(u)); SFX('cheer', { x: c.x, z: c.y, u }); } for (const a of act(u)) if (rnd() < .75) queue(a, { t: t + rnd(.7), s: 'c' }); },
    impact(a, d) { if (!live()) return; const S = front(a, d); for (const q of S.slice(0, 12)) { const x = q.x + Math.sin(q.yaw) * .5, z = q.z + Math.cos(q.yaw) * .5; FXS.burst('dust', x, hy(x, z) + .1, z, 3, 1.1); } const t = now(); for (const b of front(d, a).slice(0, 12)) queue(b, { t: t + rnd(.1), s: rnd() < .5 ? 'h' : 'b' }); shake = .9; const m = S[0] || act(a)[0]; if (m) SFX('crash', { x: m.x, z: m.z, u: a, t: d, horse: m.fig.mount }); },
    async focus(units, sec = 1.0) { if (!live()) return; const us = units.filter(alive); if (!us.length) return; const cs = us.map((u) => centre(fpOf(u))); const me = us.find((u) => u.side === (UI.playerSide || 0)) || us[0], en = us.find((u) => u.side !== me.side) || me; const a = centre(fpOf(me)), b = centre(fpOf(en)); let mx = 0, mz = 0; cs.forEach((c) => { mx += c.x / cs.length; mz += c.y / cs.length; }); const fa = fpOf(me), contact = me !== en ? { x: (fa.p.x + fpOf(en).p.x) / 2, y: (fa.p.y + fpOf(en).p.y) / 2 } : { x: mx, y: mz }; const span = Math.max(...us.map((u) => fpOf(u).w)); const axis = Math.atan2(b.x - a.x, b.y - a.y); const tall = Math.max(0, Math.max(...us.map((u) => (act(u)[0] || { h: 1.2 }).h)) - 1.35), yaw = axis + Math.PI + (Math.random() < .5 ? 1 : -1) * Math.min(1.25, .88 + tall * .3); A3.last = act(me); flyTo({ x: (contact.x * 2 + mx) / 3, z: (contact.y * 2 + mz) / 3, dist: clamp(6.5 + span * .62 + tall * 2.2, 8.5, 19), yaw, pitch: .42 + Math.min(.1, tall * .06) }, sec, true); orbit = .035 * (Math.random() < .5 ? 1 : -1); await wait(sec); },
    setVictims(L) { A3.last = L; }, act, front,
    async unfocus() { this.endDuel(); if (!live()) return; await wait(.5); orbit = 0; goBack(); await wait(.5); },
    async overview(us) { if (!live() || !us.length) return; const c = us.map((u) => centre(fpOf(u))), xs = c.map((q) => q.x), zs = c.map((q) => q.y), tall = camera.aspect < 1, x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); const mine = us[0].side === (UI.playerSide || 0) ? 0 : (UI.playerSide || 0) === 0 ? 5 : -5; flyTo({ x: (x0 + x1) / 2, z: (z0 + z1) / 2 + mine, dist: clamp(tall ? (x1 - x0) * 1.25 + 14 : (x1 - x0) * .62 + 14, 22, tall ? 74 : 52), yaw: (UI.playerSide || 0) === 0 ? 0 : Math.PI }, .8, true); await wait(.8); },
    // a charge: camera low behind the chargers, then riding along until the lines meet
    async chase(u, t) { if (!live() || !alive(u) || !alive(t)) return; cine(true); const a = centre(fpOf(u)), b = centre(fpOf(t)), tall = camera.aspect < 1; flyTo({ x: lerp(a.x, b.x, .15), z: lerp(a.y, b.y, .15), dist: clamp(6.5 + fpOf(u).w * (tall ? .7 : .45) + big(u) * 2.1, 8.5, 26), yaw: Math.atan2(b.x - a.x, b.y - a.y) + Math.PI + (tall ? .22 : .5) + (big(u) > .6 ? .3 : 0), pitch: .27 }, .7, true); await wait(.7); },
    async charge(us, t) { us = [].concat(us).filter(alive); if (!live() || !us.length) return; let end = now() + .4; for (const u of us) { sync(u); const c = centre(fpOf(u)), m = act(u)[0]; SFX('warcry', { x: c.x, z: c.y, u, horse: m && m.fig.mount, v: us.length > 1 ? .8 : 1 }); for (const a of act(u)) if (a.mv) end = Math.max(end, a.mv.t + a.mv.d); }
      const tall = camera.aspect < 1, F = us.map(fpOf), x = F.reduce((s, f) => s + f.p.x, 0) / F.length, z = F.reduce((s, f) => s + f.p.y, 0) / F.length; let w = 0; for (const f of F) for (const p of poly(f)) w = Math.max(w, Math.hypot(p.x - x, p.y - z) * 1.25); flyTo({ x, z, dist: clamp(6.5 + (us.length > 1 ? w * 1.25 : F[0].w) * (tall ? .7 : .45) + Math.max(0, ...us.map(big)) * 2, 8.5, us.length > 1 || us.some((u) => big(u) > .5) ? 26 : 15), yaw: cam.yaw + .4, pitch: us.length > 1 ? .42 : .3 }, (end - now()) * .95, true); await A3.settle(6); if (alive(t)) for (const u of us) A3.impact(u, t); await wait(us.length > 1 ? .9 : .55); },
    async watch(u, t) { if (!live()) return; cine(true); const a = centre(fpOf(u)), b = centre(fpOf(t)), gap = Math.hypot(b.x - a.x, b.y - a.y), tall = camera.aspect < 1, H = isBig(u) ? Math.max(0, V3.tall(u) - 2.2) : 0; if (H && gap < 20) { flyTo({ x: lerp(a.x, b.x, .42), z: lerp(a.y, b.y, .42), dist: clamp(gap * (tall ? 1.5 : .95) + H * 1.7 + 4, 11, 30), yaw: Math.atan2(b.x - a.x, b.y - a.y) + Math.PI + (tall ? .75 : 1.2), pitch: .26 }, .8, true); await wait(.85); return; } const yaw = Math.atan2(b.x - a.x, b.y - a.y) + Math.PI + (tall ? .3 : .6), k = clamp(2.5 / (gap || 1), 0, .5); flyTo({ x: lerp(a.x, b.x, k), z: lerp(a.y, b.y, k), dist: clamp(7 + fpOf(u).w * (tall ? .75 : .45) + H * 1.8, 9, 24), yaw, pitch: .3 }, .8, true); await wait(.8); },
    follow(t, sec, turn = 0) { const b = centre(fpOf(t)), tall = camera.aspect < 1; flyTo({ x: b.x, z: b.y, dist: clamp(6.5 + fpOf(t).w * (tall ? .75 : .45), 8.5, 16), yaw: cam.yaw + turn, pitch: .36 }, sec, true); },
    async settle(max = 5) { if (live()) for (const u of G.units) sync(u); const lim = performance.now() + (V3.testing ? 1e9 : max * 1000); while (live() && performance.now() < lim && !V3.skipping && [...UN.values()].some((R) => R.A.some((a) => a.mv))) await new Promise((r) => setTimeout(r, 40)); },
    skip() { V3.skipping = true; for (const R of UN.values()) for (const a of R.A) { if (a.mv) { a.x = a.gx; a.z = a.gz; a.yaw = a.gy; a.mv = null; } a.q.length = 0; } }, busy: () => busyUntil > now() || [...UN.values()].some((R) => R.A.some((a) => a.mv)),
  });
  V3.hear = (x, z) => { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) * .7 + cam.dist; return { v: clamp(15 / (d + 3), .2, 1), pan: clamp((dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw)) / (cam.dist * .5 + 3), -.8, .8) }; };
  let bedT = 0; function beds(dt) { // how much marching, running, hooves and fighting there is to hear right now
    if ((bedT -= dt) > 0 || !SND.ctx) return; bedT = .16; let w = 0, r = 0, g = 0; for (const R of UN.values()) for (const a of R.A) if (a.mv && a.mv.t <= clock) { const v = V3.hear(a.x, a.z).v; if (a.fig.mount) g += v; else if (a.mv.run || a.mv.flee) r += v; else w += v; } for (const a of FLED) r += V3.hear(a.x, a.z).v; const k = (x, n) => Math.min(1, Math.pow(x / n, .6)); bed('march', .7 * k(w, 26)); bed('run', .85 * k(r, 22)); bed('gallop', .95 * k(g, 9)); bed('din', UI.animSpeed === 0 ? 0 : ring && !ring.off ? .14 : V3.fight ? .42 : G.combats.length ? .07 : 0); bed('wind', V3.fight ? .15 : .42); }
  let spar = 0; function idleFights(t) { // men in contact keep sparring while the dice are being rolled
    if (t < spar || !live() || !G.combats.length || !V3.fight) return; spar = t + rnd(.12, .4); const c = G.combats[(rnd() * G.combats.length) | 0]; if (!c) return; const us = c.units.map(unitById).filter((u) => u && alive(u)); const A = us.filter((u) => u.side === 0), B = us.filter((u) => u.side === 1); if (!A.length || !B.length) return; const u = us[(rnd() * us.length) | 0], v = (u.side === 0 ? B : A)[0]; const S = front(u, v).filter((a) => !a.act && !a.mv && !a.q.length && !a.duel); if (!S.length) return; const a = S[(rnd() * S.length) | 0], b = foe(a, front(v, u)); if (!b) return; const C = clipsOf(a).a, k = (rnd() * C.length) | 0; queue(a, { t, s: 'a', i: k, r: .9 }); if (!b.act && !b.q.length) queue(b, { t: t + C[k].dur * .4, s: 'b' }); if (rnd() < .4) after(C[k].dur * .42, () => { const x = lerp(a.x, b.x, .6), z = lerp(a.z, b.z, .6); SFX('block', { x, z, v: .55 }); FXS.burst('spark', x, hy(x, z) + b.h * .6, z, 3); }); }

  // ---------- camera: zooming tilts by itself, from a map-like view down to the soldiers' eye level ----------
  const cam = { x: TABLE_W / 2, z: TABLE_H / 2, dist: 40, yaw: 0, tilt: 0 }; V3.cam = cam; let vel = null, fly = null, home = null, orbit = 0, fixedPitch = null;
  const autoPitch = (d) => lerp(.16, 1.22, Math.pow(sm(3, 78, d), .62)); const pitchNow = () => clamp(fixedPitch != null ? fixedPitch : autoPitch(cam.dist) + cam.tilt, .07, 1.5);
  function placeCam() { const asp = camera.aspect; cam.dist = clamp(cam.dist, 2.6, asp < 1 ? 105 : 82); cam.x = clamp(cam.x, -4, TABLE_W + 4); cam.z = clamp(cam.z, -4, TABLE_H + 4); const p = pitchNow(), cp = Math.cos(p); const ty = hy(cam.x, cam.z) + clamp((12 - cam.dist) / 10, 0, 1) * .75; let x = cam.x + Math.sin(cam.yaw) * cp * cam.dist, z = cam.z + Math.cos(cam.yaw) * cp * cam.dist, y = ty + Math.sin(p) * cam.dist; y = Math.max(y, heightAt(x, z) + .5); if (shake > .01) { x += (Math.random() - .5) * shake * .12; y += (Math.random() - .5) * shake * .12; } camera.position.set(x, y, z); camera.lookAt(cam.x, ty + V3.lift * cam.dist, cam.z); camera.near = clamp(cam.dist * .1, .12, 4); camera.far = 420; { const s = V3.size, p = V3.pad, tx = (p.l - p.r) / 2, ty = (p.b - p.t) / 2; if (off.set) { const k = V3.still ? 1 : .14; off.x += (tx - off.x) * k; off.y += (ty - off.y) * k; } else { off.x = tx; off.y = ty; off.set = 1; } camera.setViewOffset(s.w, s.h, -off.x, off.y, s.w, s.h); } camera.updateProjectionMatrix(); }
  V3.lift = 0; V3.pad = { l: 0, t: 60, r: 0, b: 0 }; const off = { x: 0, y: 0, set: 0 };
  function flyTo(o, sec = .8, keep) { if (keep && !home) home = { ...cam, p: fixedPitch }; if (!keep) home = null; const dy = wrap((o.yaw == null ? cam.yaw : o.yaw) - cam.yaw); fly = { a: { ...cam, p: pitchNow() }, b: { x: o.x, z: o.z, dist: o.dist || cam.dist, yaw: cam.yaw + dy, tilt: o.tilt || 0, p: o.pitch != null ? o.pitch : autoPitch(o.dist || cam.dist) }, fix: o.pitch != null ? o.pitch : null, t: performance.now(), d: sec * 1000 / Math.max(.6, UI.animSpeed || 1) }; vel = null; kick(); }
  const cine = (on) => { if (!!V3.cine !== !!on) { V3.cine = on; V3.dirty(); } };
  function goBack(sec = .8) { cine(false); if (!home) { fixedPitch = null; return; } const h = home; home = null; flyTo({ x: h.x, z: h.z, dist: h.dist, yaw: h.yaw, tilt: h.tilt }, sec); }
  function userCam() { if (!UI.busy) cine(false); home = null; fly = null; orbit = 0; if (fixedPitch != null) { cam.tilt = fixedPitch - autoPitch(cam.dist); fixedPitch = null; } }
  V3.userCam = userCam; V3.flyTo = flyTo; V3.goBack = goBack; V3.autoPitch = autoPitch;
  function closeUp(a, hold = 1.3) { if (!a || !live()) return; if (!home) home = { ...cam, p: fixedPitch }; flyTo({ x: a.x, z: a.z, dist: 5.2, yaw: cam.yaw + .5, pitch: .24 }, .35, true); slow = .35; slowUntil = performance.now() + hold * 1000; }
  function stepCam(dt) { if (fly) { const k = ease((performance.now() - fly.t) / fly.d); for (const f of ['x', 'z', 'yaw', 'tilt']) cam[f] = lerp(fly.a[f], fly.b[f], k); cam.dist = Math.exp(lerp(Math.log(fly.a.dist), Math.log(fly.b.dist), k)); fixedPitch = lerp(fly.a.p, fly.b.p, k); if (performance.now() - fly.t >= fly.d) { fixedPitch = fly.fix; fly = null; } } if (vel) { const f = Math.exp(-dt * 5.5); cam.x += vel.x * dt; cam.z += vel.z * dt; vel.x *= f; vel.z *= f; if (Math.hypot(vel.x, vel.z) < .2) vel = null; } if (orbit && !fly) cam.yaw += orbit * dt; shake *= Math.exp(-dt * 6); }
  V3.viewArmy = (sec = 0) => { const ps = UI.playerSide || 0; const us = G.units.filter((u) => u.side === ps && alive(u)); const c = us.length ? us.map((u) => centre(fpOf(u))) : [{ x: TABLE_W / 2, y: ps === 0 ? TABLE_H - 8 : 8 }]; const o = { x: c.reduce((a, q) => a + q.x, 0) / c.length, z: ps === 0 ? TABLE_H - 15 : 15, dist: camera.aspect < 1 ? 44 : 32, yaw: ps === 0 ? 0 : Math.PI }; if (sec) flyTo(o, sec); else { Object.assign(cam, o, { tilt: 0 }); fixedPitch = null; fly = null; home = null; } kick(); };
  V3.viewAll = (sec = .8) => flyTo({ x: TABLE_W / 2, z: TABLE_H / 2, dist: camera.aspect < 1 ? 104 : 74, yaw: (UI.playerSide || 0) === 0 ? 0 : Math.PI }, sec); V3.north = () => flyTo({ x: cam.x, z: cam.z, dist: cam.dist, yaw: (UI.playerSide || 0) === 0 ? 0 : Math.PI }, .5);
  V3.gotoUnit = (u, sec = .7, d, ahead = 0) => { const c = V.add(centre(fpOf(u)), V.mul(fwd(u.a), ahead)); flyTo({ x: c.x, z: c.y, dist: d || clamp(8 + fpOf(u).w * .9, 11, 20) }, sec); };
  // both units in the picture, with room for the way between them
  V3.frame = (u, t, sec = .7) => { const a = centre(fpOf(u)), b = centre(fpOf(t)), gap = Math.hypot(b.x - a.x, b.y - a.y), w = Math.max(fpOf(u).w, fpOf(t).w), tall = camera.aspect < 1; flyTo({ x: (a.x + b.x) / 2, z: (a.y + b.y) / 2, dist: clamp((tall ? 9 : 8) + gap * (tall ? 1.15 : 1.0) + w * (tall ? .9 : .35), 16, 80) }, sec); };
  V3.lookAt = (w) => flyTo({ x: w.x, z: w.y, dist: cam.dist }, .5);

  // ---------- picking and touch ----------
  let rc = null; const rect = () => el().getBoundingClientRect(); const ndc = (x, y) => { const r = rect(); return { x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }; };
  function ray(x, y) { rc = rc || new T.Raycaster(); placeCam(); camera.updateMatrixWorld(); rc.setFromCamera(ndc(x, y), camera); return rc.ray; }
  function groundPoint(x, y) { const r = ray(x, y), o = r.origin, d = r.direction; let t = 0, prev = 0; for (let i = 0; i < 260; i++) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, g = heightAt(px, pz); if (py <= g) { let a = prev, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (o.y + d.y * m <= heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return { x: o.x + d.x * b, y: o.z + d.z * b }; } prev = t; t += Math.max(.12, (py - g) * .55); if (t > 300) break; } return null; }
  function flatPoint(x, y) { const r = ray(x, y), o = r.origin, d = r.direction; if (d.y > -.02) return null; const t = Math.min(160, -o.y / d.y); return { x: o.x + d.x * t, z: o.z + d.z * t }; }
  function unitPicked(x, y) { const r = ray(x, y); let best = null, bd = 1e9; const o = new T.Vector3(), d = new T.Vector3(); for (const u of G.units) { if (!alive(u)) continue; const fp = fpOf(u), c = centre(fp), yw = Math.PI / 2 - fp.a, cs = Math.cos(-yw), sn = Math.sin(-yw); const h = Math.max(1, ...act(u).slice(0, 3).map((a) => a.h)); const tf = (v, q, p) => { const X = v.x - (p ? c.x : 0), Z = v.z - (p ? c.y : 0); q.set(X * cs + Z * sn, v.y, -X * sn + Z * cs); }; tf(r.origin, o, 1); tf(r.direction, d, 0); let t0 = 0, t1 = 1e9; const B = [[-fp.w / 2 - .1, fp.w / 2 + .1], [hy(c.x, c.y) - .1, hy(c.x, c.y) + h * .95], [-fp.d / 2 - .1, fp.d / 2 + .1]], O = [o.x, o.y, o.z], Dd = [d.x, d.y, d.z]; let ok = true; for (let i = 0; i < 3 && ok; i++) { if (Math.abs(Dd[i]) < 1e-6) { if (O[i] < B[i][0] || O[i] > B[i][1]) ok = false; continue; } let a = (B[i][0] - O[i]) / Dd[i], b = (B[i][1] - O[i]) / Dd[i]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) ok = false; } if (ok && t0 < bd) { bd = t0; best = u; } } return best; }
  V3.toScreen = (w, up = 0) => { const v = PV.set(w.x, hy(w.x, w.y) + up, w.y).project(camera), r = V3.size; return { x: (v.x + 1) / 2 * r.w, y: (1 - v.y) / 2 * r.h, z: v.z }; }; let PV; V3.size = { w: 1, h: 1 };
  V3.groundPoint = groundPoint; V3.unitPicked = unitPicked;
  function input() {
    PV = new T.Vector3(); const c = el(), P = new Map(); let g = null, tap = { t: 0, x: 0, y: 0 }; const snap = () => { const a = [...P.values()], n = a.length; if (!n) return null; const cx = a.reduce((s, p) => s + p.x, 0) / n, cy = a.reduce((s, p) => s + p.y, 0) / n; return n > 1 ? { n, cx, cy, d: Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y) || 1, ang: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x) } : { n, cx, cy, d: 1, ang: 0 }; };
    for (const n of ['pointerdown', 'pointermove', 'wheel']) c.addEventListener(n, (e) => { if (e.buttons || e.type !== 'pointermove') V3.input(); }, { passive: true });
    c.addEventListener('pointerdown', (e) => { try { c.setPointerCapture(e.pointerId); } catch (_) {} vel = null; P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); if (P.size === 1) { g = { k: 'pan', moved: false, last: snap(), t: performance.now(), b: e.button }; if (typeof isPlayerTurn === 'function' && isPlayerTurn() && !UI.busy && UI.sel && UI.mp && G.sub === 'move') { const r = rect(); let bd = 34; for (const h of moveHandles()) { const s = V3.toScreen(h.w); const d = Math.hypot(s.x - (e.clientX - r.left), s.y - (e.clientY - r.top)); if (d < bd) { bd = d; g.k = 'handle'; g.h = h; } } } if (g.k === 'pan' && G.phase === 'deploy' && G.deployMode !== 'manual') { const u = unitPicked(e.clientX, e.clientY); if (u && u.side === UI.playerSide) { g.k = 'deploy'; g.u = u; g.p0 = { ...u.p }; g.w0 = groundPoint(e.clientX, e.clientY); } } } else g = { k: 'multi', moved: true, last: snap(), t: 0 }; kick(); });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId); if (!p || !g) return; p.x = e.clientX; p.y = e.clientY; if (Math.hypot(p.x - p.x0, p.y - p.y0) > 8) g.moved = true; if (g.k === 'multi') { if (!due) due = requestAnimationFrame(two); return; } const n = snap(), l = g.last; if (!l || l.n !== n.n) { g.last = n; return; } if (!g.moved) return;
      if (g.k === 'handle') { const w = groundPoint(p.x, p.y); if (w) dragHandle(g.h, w); g.last = n; return; } if (g.k === 'deploy') { const w = groundPoint(p.x, p.y); if (w && g.w0) { g.u.p = { x: g.p0.x + w.x - g.w0.x, y: g.p0.y + w.y - g.w0.y }; UI.sel = g.u; V3.dirty(); } g.last = n; return; } userCam();
      if (n.n === 1 && g.b === 2) { cam.yaw -= (n.cx - l.cx) * .006; cam.tilt = clamp(cam.tilt + (n.cy - l.cy) * .005, -1, 1); } else if (n.n === 1) { const a = flatPoint(l.cx, l.cy), b = flatPoint(n.cx, n.cy); if (a && b) { const dx = clamp(a.x - b.x, -9, 9), dz = clamp(a.z - b.z, -9, 9); cam.x += dx; cam.z += dz; const t = performance.now(), dt = Math.max(.008, (t - (g.mt || t - 16)) / 1000); g.mt = t; g.v = { x: lerp((g.v || { x: 0 }).x, dx / dt, .4), z: lerp((g.v || { z: 0 }).z, dz / dt, .4), t }; } }
      g.last = n; kick(); });
    let due = 0; const two = () => { due = 0; if (!g || g.k !== 'multi') return; const n = snap(), l = g.last; if (!n || n.n < 2) return; if (!l || l.n !== n.n) { g.last = n; g.s0 = n; g.how = ''; return; } userCam();
      if (!g.how) { const s = g.s0 || (g.s0 = l), dx = Math.abs(n.cx - s.cx), dy = Math.abs(n.cy - s.cy), pinch = Math.abs(n.d - s.d) / 2, twist = Math.abs(wrap(n.ang - s.ang)) * s.d / 2, q = Math.max(pinch, twist); if (dy > 10 && dy > q * 1.6 && dy > dx * 1.3) g.how = 'tilt'; else if (q > 7 || Math.hypot(dx, dy) > 20) g.how = 'zoom'; else return; }
      else if (g.how === 'tilt') { const p = pitchNow() + (n.cy - l.cy) * .006; cam.tilt = clamp(p, .1, 1.5) - autoPitch(cam.dist); }
      else { const f = flatPoint(n.cx, n.cy), z = l.d / n.d, d0 = cam.dist; cam.dist = clamp(cam.dist * z, 2.6, 105); if (f) { const k = 1 - cam.dist / d0; cam.x += (f.x - cam.x) * k; cam.z += (f.z - cam.z) * k; } const da = wrap(n.ang - l.ang); cam.yaw += da; if (f) { const s = Math.sin(da), q = Math.cos(da), rx = cam.x - f.x, rz = cam.z - f.z; cam.x = f.x + rx * q + rz * s; cam.z = f.z - rx * s + rz * q; } const a = flatPoint(l.cx, l.cy), b = flatPoint(n.cx, n.cy); if (a && b) { cam.x += clamp(a.x - b.x, -6, 6) * .9; cam.z += clamp(a.z - b.z, -6, 6) * .9; } } g.last = n; kick(); };
    const end = (e) => { if (due) { cancelAnimationFrame(due); two(); } const p = P.get(e.pointerId); P.delete(e.pointerId); if (!g) return; if (g.k === 'handle') { g = null; renderPanel(); draw(); return; } if (g.k === 'deploy' && g.moved) { const u = g.u; if (!inDeployZone(u) || G.units.some((v) => v !== u && alive(v) && polyDist(polyOf(u), polyOf(v)) < 1)) { u.p = g.p0; toast('Stay in your deployment zone and 1″ from other units'); } g = null; draw(); renderPanel(); return; }
      if (!g.moved && p && P.size === 0) { const t = performance.now(), dbl = t - tap.t < 330 && Math.hypot(p.x - tap.x, p.y - tap.y) < 30; tap = { t: dbl ? 0 : t, x: p.x, y: p.y }; const u = unitPicked(p.x, p.y); if (dbl) { if (u) V3.gotoUnit(u); else { const w = groundPoint(p.x, p.y); if (w) flyTo({ x: w.x, z: w.y, dist: cam.dist > 22 ? 16 : 44 }, .6); } g = null; return; } const own = u && !(G.sub === 'move' && UI.sel === u) && !(G.deployMode === 'manual' && UI.placing); const w = own ? centre(fpOf(u)) : groundPoint(p.x, p.y); if (w) onTap(w); }
      if (g && g.k === 'pan' && g.moved && g.v && performance.now() - g.v.t < 60) { const s = Math.hypot(g.v.x, g.v.z), m = cam.dist * 2.2; if (s > 2) vel = { x: g.v.x * Math.min(1, m / s), z: g.v.z * Math.min(1, m / s) }; } if (P.size === 0) g = null; else { g = { k: 'pan', moved: true, last: snap() }; } kick(); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('contextmenu', (e) => e.preventDefault()); c.addEventListener('wheel', (e) => { e.preventDefault(); userCam(); const f = flatPoint(e.clientX, e.clientY), d0 = cam.dist; cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .0012), 2.6, 105); if (f) { const k = 1 - cam.dist / d0; cam.x += (f.x - cam.x) * k; cam.z += (f.z - cam.z) * k; } kick(); }, { passive: false });
    // Smooth camera-relative WASD + Arrow key panning (Shift = boost) for 3D battlefield & 2D flat map
    const heldKeys = new Set();
    const isTypingTarget = (el0) => el0 && (/^(INPUT|TEXTAREA|SELECT)$/i.test(el0.tagName) || el0.isContentEditable);
    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        heldKeys.add(k);
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
        if (V3.on) kick();
      }
    });
    window.addEventListener('keyup', (e) => { heldKeys.delete(e.key.toLowerCase()); });
    window.addEventListener('blur', () => heldKeys.clear());
    let kbT = performance.now();
    (function kbLoop() {
      const nowT = performance.now(), dt = Math.min(0.05, (nowT - kbT) / 1000); kbT = nowT;
      if (heldKeys.size && typeof G !== 'undefined' && G.phase !== 'start' && !document.querySelector('#bld.show')) {
        const up = heldKeys.has('w') || heldKeys.has('arrowup') ? 1 : 0;
        const dn = heldKeys.has('s') || heldKeys.has('arrowdown') ? 1 : 0;
        const lf = heldKeys.has('a') || heldKeys.has('arrowleft') ? 1 : 0;
        const rt = heldKeys.has('d') || heldKeys.has('arrowright') ? 1 : 0;
        const fy = up - dn, fx = rt - lf;
        if (fx || fy) {
          const boost = heldKeys.has('shift') ? 1.9 : 1.0;
          if (V3.on) {
            userCam();
            const spd = clamp(cam.dist * 0.72, 10, 48) * boost * dt;
            const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
            // Forward = (-sin(yaw), -cos(yaw)); Right = (cos(yaw), -sin(yaw))
            cam.x += (fx * cy - fy * sy) * spd;
            cam.z += (-fx * sy - fy * cy) * spd;
            kick();
          } else if (typeof view !== 'undefined' && typeof draw === 'function') {
            const pspd = 420 * boost * dt;
            view.ox -= fx * pspd;
            view.oy += fy * pspd;
            draw();
          }
        }
      }
      requestAnimationFrame(kbLoop);
    })();
  }

  // ---------- frame ----------
  function sizeIt() { const r = el().parentElement.getBoundingClientRect(); renderer.setPixelRatio(Q.pr); renderer.setSize(r.width, r.height, false); el().style.width = r.width + 'px'; el().style.height = r.height + 'px'; camera.aspect = r.width / Math.max(1, r.height); V3.size = { w: r.width, h: r.height }; camera.updateProjectionMatrix(); kick(); }
  V3.resize = () => V3.on && sizeIt();
  // a short speed test at the first battle picks the picture quality for this device; the menu can change it
  V3.tune = () => { if (V3.testing || !Q.auto || Q.known || V3.tuned) return; V3.tuned = true; try { const gl = renderer.getContext(), px = new Uint8Array(4), one = () => { const t = performance.now(); render(.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }; one(); one(); const ms = Math.min(one(), one(), one()); V3.ms = ms; Q.st = ms < 6.5 ? 0 : ms < 11 ? 1 : ms < 14 ? 2 : ms < 18 ? 3 : ms < 23 ? 4 : ms < 30 ? 5 : ms < 40 ? 6 : 7; try { localStorage.setItem('rf_st3', Q.st); } catch (e) {} if (Q.st !== 1) { sizeIt(); sceneryAt = null; } } catch (e) { console.warn(e); } };
  // while something moves the rhythm of the pictures is watched; if they come too slowly the picture gets one step lighter
  let beat = [], inputAt = -1e9, walkAt = -1, was = null; V3.input = () => { inputAt = performance.now(); };
  function pace(ms, moving) { if (!moving || ms > 260) { beat.length = 0; return; } beat.push(ms); if (beat.length < 40) return; const a = beat.slice().sort((x, y) => x - y), p = a[Math.floor(a.length * .6)], avg = beat.reduce((x, y) => x + y, 0) / beat.length; V3.fps = 1000 / avg; beat.length = 0; if (!Q.auto || Q.cap) return;
    const set = (n) => { Q.st = clamp(n, 0, STEPS.length - 1); try { localStorage.setItem('rf_st3', Q.st); } catch (e) {} sizeIt(); sceneryAt = null; };
    // a lighter picture that comes no faster means that the device itself limits the pictures (battery saver): take the good picture back and keep an even 30
    if (p > 30 && p < 36 && (V3.ms ? V3.ms < 14 : was && Q.st - was.st >= 4 && avg > was.avg - 2.5)) { if (was) set(was.st); Q.cap = true; was = null; return; }
    if (p > 20.5 || avg > 22.5) { if (Q.st < STEPS.length - 1) { was = was && was.n < 3 ? { ...was, n: was.n + 1 } : { st: Q.st, avg, n: 0 }; set(Q.st + (p > 38 ? 3 : p > 29 ? 2 : 1)); } else if (p > 24) Q.cap = true; } else was = null; }
  function paintOverlay() { const sc = ctx, sv = { ...view }; ctx = ovG; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ovCanvas.width, ovCanvas.height); Object.assign(view, { scale: PPI, ox: 0, oy: 0 }); V3.painting = true; try { draw(); } finally { ctx = sc; Object.assign(view, sv); V3.painting = false; } ovTex.needsUpdate = true; }
  V3.dirty = () => { ovDirty = true; kick(); }; const kick = () => { if (!raf && V3.on && !V3.freeze) raf = requestAnimationFrame(frame); }; V3.kick = kick;
  let shown = 0, fpsN = 0, fpsT = 0, treeT = 0, plateT = 0, lastCam = '';
  function render(dt) {
    if (slow !== 1 && performance.now() > slowUntil) { slow = 1; if (!V3.fight) goBack(); else if (V3.fightView) V3.fightView(); } clock += dt * slow * Math.max(.5, UI.animSpeed || 1); FIG.uni.uTime.value = clock; const t = clock; fdt = dt * slow;
    if ((G.map ? G.map.seed : null) !== mapSeed || !ground) { if (typeof ensureMap === 'function') ensureMap(); buildGround(); ovDirty = true; }
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= t) { const q = timers.splice(i, 1)[0]; q.fn(); }
    for (const u of G.units) sync(u, V3.fresh); V3.fresh = false; for (const R of UN.values()) for (const a of R.A) stepActor(a, t); for (const a of CORPSES) stepActor(a, t); for (let i = FLED.length - 1; i >= 0; i--) { const a = FLED[i]; if (!a.fl) { a.fl = t; const d = Math.PI / 2 - a.u.a; a.gx = a.x + Math.sin(d) * 26; a.gz = a.z + Math.cos(d) * 26; a.gy = d; a.mv = { x: a.x, z: a.z, y: a.yaw, t, d: 4, run: 1, dir: d, flee: 1 }; } stepActor(a, t); if (t - a.fl > 4) FLED.splice(i, 1); }
    if (ring) { ring.k += ((ring.off ? 0 : 1) - ring.k) * Math.min(1, dt * 5); if (ring.off && ring.k < .02) ring = null; } idleFights(t); beds(dt); if (ovDirty) { paintOverlay(); ovDirty = false; treeT = 0; } stepCam(dt); placeCam();
    if (t > treeT) { treeT = t + (cam.dist < 46 ? .09 : .3); const L = []; for (const R of UN.values()) for (const a of R.A) L.push(a); let ch = false; const C = camera.position, dx = cam.x - C.x, dz = cam.z - C.z, dd = dx * dx + dz * dz || 1; for (const p of props) { if (p.f === 'house' || p.f === 'fence' || p.f === 'barrel') continue; let b = p.tree && L.some((a) => Math.abs(a.x - p.x) < 1.25 && Math.abs(a.z - p.y) < 1.25) ? 0 : 1; if (b && cam.dist < 46) { const u = ((p.x - C.x) * dx + (p.y - C.z) * dz) / dd, tall = p.s * (/^(fir|oak|birch|dead)/.test(p.f) ? 6 : 1.4), wide = /^oak/.test(p.f) ? 3.1 * p.s : /^birch/.test(p.f) ? 2.3 * p.s : /^(fir|dead)/.test(p.f) ? 1.8 * p.s : p.s; if (Math.hypot(p.x - C.x, p.y - C.z) < wide + 1.2 && C.y < p.h + tall) b = 0; else if (u > -.3 && u < .97) { const lat = Math.hypot(p.x - C.x - u * dx, p.y - C.z - u * dz); if (lat < wide + (V3.fight ? 1.6 : .8) && lerp(C.y, 1, clamp(u, 0, 1)) < p.h + tall) b = 0; } } if (Math.abs(p.k - b) > .02) { p.k += (b - p.k) * .55; if (p.k < .03) p.k = 0; ch = true; } } if (ch) sceneryAt = null; }
    if (Math.random() < dt * 9 && FXS.P.length < 320 && cam.dist < 58) {
      const mx = cam.x + (Math.random() - .5) * 30, mz = cam.z + (Math.random() - .5) * 26;
      FXS.add({ x: mx, y: hy(mx, mz) + .4 + Math.random() * 2.8, z: mz, vx: .28 + Math.random() * .25, vy: .05 - Math.random() * .08, vz: .08 - Math.random() * .16, life: 2.2 + Math.random() * 1.4, s0: .045, s1: .03, a: .36, c: [1.35, 1.18, .78], add: 1 });
    }
    if (G.map && Math.random() < dt * 3.5 && FXS.P.length < 340) {
      const rv = G.map.features.find((f) => f.kind === 'river' && f.pts && f.pts.length > 1);
      if (rv) {
        const pt = rv.pts[Math.floor(Math.random() * rv.pts.length)];
        FXS.add({ x: pt.x + (Math.random() - .5) * 3, y: -.02, z: pt.y + (Math.random() - .5) * 3, vx: .22, vy: .06, vz: (Math.random() - .5) * .12, life: 3.4, s0: .85, s1: 2.1, a: .11, c: [.78, .82, .76], drag: .6 });
      }
    }
    const ck = [cam.x.toFixed(0), cam.z.toFixed(0), Math.round(Math.log(cam.dist) * 5), (cam.yaw * 3).toFixed(0)].join(); if (ck !== sceneryAt) { sceneryAt = ck; drawScenery(cam.x, cam.z); } drawActors(t); drawVorts(t, dt * slow); FXS.draw(t, dt * slow); sky.position.copy(camera.position);
    V3.uNear.value = clamp((40 - cam.dist) / 14, 0, 1); if (V3.testing || !sun.shadow.map || ++shTick >= (Q.lv > 1 ? 3 : 2)) { shTick = 0; const r = clamp(cam.dist * .82, 7, 46), s = sun.shadow; const st = r * 2 / Q.sh * 8, ax = Math.round(cam.x / st) * st, az = Math.round(cam.z / st) * st; sun.target.position.set(ax, 0, az); sun.position.set(ax + mood.dir.x * 70, mood.dir.y * 70, az + mood.dir.z * 70); if (s.mapSize.x !== Q.sh) { s.mapSize.set(Q.sh, Q.sh); if (s.map) { s.map.dispose(); s.map = null; } } Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, near: 20, far: 130 }); s.camera.updateProjectionMatrix(); s.bias = -.0006; s.normalBias = .012 + r * .0012; s.radius = 2.2; renderer.shadowMap.needsUpdate = true; }
    scene.fog.density = mood.fd * Math.min(1, 34 / cam.dist); renderer.render(scene, camera); if (V3.onFrame) V3.onFrame(t);
  }
  function frame(ts) {
    raf = 0; if (!V3.on || V3.freeze) return; raf = requestAnimationFrame(frame); const moving = !!(fly || vel || Math.abs((V3.pad.b - V3.pad.t) / 2 - off.y) > 1 || shake > .02 || busyUntil > clock || walkAt > clock - .25 || performance.now() - inputAt < 700);
    const gap = ts - lastT; if (lastT && gap < (moving && !Q.cap ? 4 : 30)) return; const dt = lastT ? Math.min(.1, gap / 1000) : .016; pace(lastT ? gap : 999, moving && wasMoving); wasMoving = moving; lastT = ts; render(dt);
  }
  let wasMoving = false, shTick = 0;
  V3.step = (dt = .033) => render(dt); // used by tests: draw exactly one frame
  V3.reset = () => { for (const [k, c] of [...crowds]) if (!k.startsWith('world/')) { c.dispose(); crowds.delete(k); } for (const obj of custom3D.values()) { scene.remove(obj.root); disposeCustomObj(obj.root); } custom3D.clear(); UN.clear(); CORPSES.length = 0; FLED.length = 0; ARROWS.length = 0; timers.length = 0; figCache.clear(); V3.fresh = true; mapSeed = null; clock += 1; for (const o of VO.values()) scene.remove(o.g); VO.clear(); };
  V3.show = (on) => { V3.on = on; if (!on && typeof bed === 'function') for (const k of ['march', 'run', 'gallop', 'din', 'wind']) bed(k, 0); el().style.display = on ? 'block' : 'none'; document.getElementById('board').style.display = on ? 'none' : 'block'; document.body.classList.toggle('flat', !on); if (on) { sizeIt(); lastT = 0; V3.dirty(); } else { draw(); } };
  // a picture of one unit or model, taken with the real figures (used for cards, the flat map and the army picker)
  let snapR = null; V3.snapshot = (key, name, o = {}) => {
    if (typeof MODELS3D !== 'undefined') {
      const mt = o.mount && MODELS3D.mountTpl ? MODELS3D.mountTpl(o.mount) : null;
      const ctpl = (o.tpl && MODELS3D.has(o.tpl)) ? o.tpl : MODELS3D.has(name) ? name : mt;
      if (ctpl) return snapshotCustom(ctpl, o);
    }
    const W = o.w || 160, H = o.h || 160; const fig = FIG.get(key, name); if (!fig) return null; if (!snapR) { snapR = { sc: new T.Scene(), cam: new T.PerspectiveCamera(24, 1, .1, 60), rt: null }; const k = new T.DirectionalLight('#ffe6c4', 2.6); k.position.set(-3, 5, 5); const r = new T.DirectionalLight('#9fc0ff', 1.6); r.position.set(4, 3, -5); snapR.sc.add(k, r, new T.HemisphereLight('#c8d4e4', '#4a3c28', .75)); } const S = snapR; if (!FIG.uni.uTopL.value) setMood(MOODS[0]); const rt = new T.WebGLRenderTarget(W * 2, H * 2, { samples: 4 }); rt.texture.encoding = T.sRGBEncoding; const cr = new FIG.Crowd(FIG.packs[key], fig, S.sc); cr.begin(); const sc = fig.sc * INCH, h = FIG.height(fig); const who = o.who || { kind: 'rf' }; const n = o.n || 1; for (let i = 0; i < n; i++) { const a = o.pos ? o.pos(i) : [0, 0]; const c = cr.rig.clips[o.clip || 'i'][0]; cr.add(0, a[0], 0, a[1], (o.yaw || 0) + (a[2] || 0), sc, maskFor(fig, i === 0 ? who : { kind: 'rf' }, { chars: [{ bsb: o.bsb }] }, 3 + i * 7), 0, .5, c.row + Math.min(c.n - 1, (o.f || .3) * (c.n - 1) + i % 3), 0, 0, 0); } cr.end(); const cavL = fig.mount ? 1 : 0; const cm = S.cam; cm.aspect = W / H; let ty = o.ty != null ? o.ty : h * (cavL ? .70 : .74), d = o.d || (cavL ? 2.7 : 1.75) * h, pt = o.pitch == null ? .12 : o.pitch, yw = o.cy == null ? .55 : o.cy, fz = 0; const more = [];
    if (BEAST.test(fig.set)) { // machines with their crew, monsters: framed by their own size
      const mach = MACH.test(fig.set), L = fig.sz[1] * sc, WD = Math.min(fig.sz[0] * sc, L * 1.15), FY = -fig.lo[1] * sc, y0 = o.yaw || 0, cc = Math.cos(y0), ss = Math.sin(y0), row = cr.rig.clips.i[0].row, put = (n2, x, y, z, yy, k) => { const f2 = FIG.get(key, n2); if (!f2) return; const q = new FIG.Crowd(FIG.packs[key], f2, S.sc), c2 = q.rig.clips.i[0]; q.begin(); q.add(0, x * cc + z * ss, y, -x * ss + z * cc, y0 + yy, f2.sc * INCH * (k || 1), maskFor(f2, { kind: 'rf' }, { chars: [] }, 3 + more.length * 7), 0, .5, c2.row + 1, 0, 0, 0); q.end(); more.push(q); };
      for (const [n2, dx, dz, yy] of CREW[name] || []) put(n2, dx, 0, dz - (SHIFT[name] || 0), yy); if (RIDE[name]) for (const [n2, a, b, c2] of RIDE[name].slice(1)) { const m = FIG.point(cr.rig, fig, row, cr.rig.ix[RIDE[name][0]], [a, b, c2]); put(n2, m[0] * sc, m[1] * sc, m[2] * sc, 0, .92); }
      if (o.map) { const R = Math.max(L, WD) * (name === 'ironblaster' ? 1.75 : 1.12); d = R / .425; ty = h * .3; o.R = R; } else if (mach) { d = (L * .64 + Math.max(WD, 2.3) * .80) / .425 * (name === 'ironblaster' ? 1.18 : .86); ty = h * .45; fz = name === 'ironblaster' ? .8 : -.15; yw = .75; pt = .2; } else { const big = h > 2.6, how = RIDE[name] ? 1 : 0; d = h * (how ? 3.7 : big ? 2.35 : 2.6); ty = h * (how ? .92 : big ? .70 : .60); fz = FY * .42; yw = .8; pt = .1; } }
    else if (name === 'treeman' && !o.map) { ty = h * 1.02; d = h * 2.5; }
    else if (fig.slow && o.map) { const R = h * 1.25; d = R / .425; ty = h * .42; o.R = R; } cm.position.set(Math.sin(yw) * Math.cos(pt) * d, ty + Math.sin(pt) * d, fz + Math.cos(yw) * Math.cos(pt) * d); cm.lookAt(0, ty, fz); cm.updateProjectionMatrix(); const oc = renderer.getClearColor(new T.Color()), oa = renderer.getClearAlpha(), oe = renderer.shadowMap.enabled; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; renderer.render(S.sc, cm); renderer.toneMapping = tm; const px = new Uint8Array(W * H * 16); renderer.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, px); renderer.setRenderTarget(null); renderer.setClearColor(oc, oa); cr.dispose(); more.forEach((q) => q.dispose()); rt.dispose(); const cv2 = document.createElement('canvas'); cv2.R = o.R || 0; cv2.width = W * 2; cv2.height = H * 2; const g = cv2.getContext('2d'), id = g.createImageData(W * 2, H * 2); for (let y = 0; y < H * 2; y++) id.data.set(px.subarray((H * 2 - 1 - y) * W * 8, (H * 2 - y) * W * 8), y * W * 8); g.putImageData(id, 0, 0); return cv2; };
  V3.topView = (w, h) => { if (!ground) { ensureMap(); buildGround(); } const rt = new T.WebGLRenderTarget(w, h, { samples: 4 }); rt.texture.encoding = T.sRGBEncoding; const c = new T.OrthographicCamera(0, TABLE_W, 0, -TABLE_H, 1, 80); c.position.set(0, 60, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); const fg = scene.fog; scene.fog = null; ovG.clearRect(0, 0, ovCanvas.width, ovCanvas.height); ovTex.needsUpdate = true; for (const [k, q] of crowds) { q.begin(); if (!k.startsWith('world/')) q.end(); } const W = {}; for (const p of props) { if (outside(p.x, p.y) > 0) continue; const q = W[p.f] || (W[p.f] = crowd('world', p.f)); q.add(0, p.x, p.h, p.y, p.yaw, p.s, 0, 0, p.rnd, 0, 0, 0, 0); } for (const [k, q] of crowds) q.end(); sun.target.position.set(TABLE_W / 2, 0, TABLE_H / 2); sun.position.set(TABLE_W / 2 + mood.dir.x * 70, mood.dir.y * 70, TABLE_H / 2 + mood.dir.z * 70); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 150 }); sun.shadow.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(scene, c); const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(null); rt.dispose(); scene.fog = fg; sceneryAt = null; ovDirty = true; const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h; const g = cv2.getContext('2d'), id = g.createImageData(w, h); for (let y = 0; y < h; y++) id.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(id, 0, 0); return cv2; };
  V3.dbgScene = () => scene; V3.dbgGroups = () => { const each = (w, fn) => { for (const [k, c] of crowds) if (k.startsWith('world/') === (w === 'world')) for (const l of c.L) fn(l.m); }; const hide = (w) => (on) => each(w, (m) => { m.scale.setScalar(1); m.layers[on ? 'enable' : 'disable'](0); }); return { sun, ground, water, figs: hide('figs'), world: hide('world'), cast: (w, on) => each(w, (m) => (m.castShadow = on)) }; };
  V3.customTplOf = customTplOf;
  V3.dbg = () => ({ lv: Q.lv, fps: V3.fps, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, props: props.length, tufts: tufts.length, actors: [...UN.values()].reduce((s, R) => s + R.A.length, 0), custom: custom3D.size, corpses: CORPSES.length, cam: { ...cam, p: pitchNow() } }); V3.customCount = () => custom3D.size; V3.renderer = () => renderer; V3.UN = UN; V3.corpses = () => CORPSES; V3.setClock = (t) => (clock = t);
})();
