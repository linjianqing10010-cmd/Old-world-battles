// ===== Decoupled External Unit Asset Loader (js/unitAssets.js) =====
// Loads external .glb unit models listed in assets/units/manifest.json via GLTFLoader + DRACOLoader.
// Completely decoupled from gameplay state, combat math, and turn order.
//
// Features:
//   - Caches loaded GLTF templates per unit ID (and failed loads so missing files warn once)
//   - Normalizes ground contact strictly to y = 0 at feet via THREE.Box3 + yOffset + scale + facingYaw
//   - Applies faction tinting ONLY to named material slots/groups in entry.teamTintSlots
//   - Attaches a clean selection ring + health/status anchor (userData.statusAnchor)
//   - When a .glb file is missing: renders a SINGLE clean placeholder silhouette (missingAsset: true)
//     with the unit's 2D sprite/badge—never multi-part toy assemblies—and logs a console.warn with
//     the exact filename needed.

const UnitAssets = (() => {
  const MANIFEST_URL = 'assets/units/manifest.json';
  const CDN_GLTF = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js';
  const CDN_DRACO = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/DRACOLoader.js';
  const DRACO_DECODER_PATH = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/libs/draco/gltf/';

  let manifest = null;
  let gltfLoader = null;
  let dracoLoader = null;
  let loadersReady = null;
  let initDone = false;

  const glbCache = new Map();     // unitId -> { scene, animations, entry }
  const spriteCache = new Map();  // iconPath -> THREE.Texture | null
  const missingWarned = new Set();
  const missingIds = new Set();

  function loadScriptOnce(url) {
    return new Promise((resolve, reject) => {
      if ([...document.scripts].some((s) => s.src === url)) { resolve(); return; }
      const el = document.createElement('script');
      el.src = url;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error('Failed to load ' + url));
      document.head.appendChild(el);
    });
  }

  async function ensureLoaders() {
    if (gltfLoader) return gltfLoader;
    if (loadersReady) return loadersReady;
    loadersReady = (async () => {
      if (!window.THREE) throw new Error('THREE is not loaded');
      if (!THREE.DRACOLoader) await loadScriptOnce(CDN_DRACO);
      if (!THREE.GLTFLoader) await loadScriptOnce(CDN_GLTF);
      dracoLoader = new THREE.DRACOLoader();
      dracoLoader.setDecoderPath(DRACO_DECODER_PATH);
      gltfLoader = new THREE.GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);
      return gltfLoader;
    })().catch((e) => {
      loadersReady = null;
      throw e;
    });
    return loadersReady;
  }

  async function loadManifest() {
    if (manifest) return manifest;
    try {
      const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      manifest = await res.json();
    } catch (e) {
      console.warn(`[UnitAssets] Failed to load ${MANIFEST_URL}:`, e.message || e);
      manifest = {};
    }
    return manifest;
  }

  // Apply faction tint ONLY to explicitly named material slots or Object3D groups
  function applyTeamTint(root, slots, primaryHex, trimHex) {
    if (!slots || !slots.length) return;
    const slotSet = new Set(slots.map((s) => String(s).toLowerCase()));
    const tintFor = (name) => {
      const n = String(name || '').toLowerCase();
      if (n === 'primary' && slotSet.has('primary') && primaryHex) return primaryHex;
      if (n === 'trim' && slotSet.has('trim') && trimHex) return trimHex;
      return null;
    };
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      let groupTint = tintFor(obj.name) || (obj.parent ? tintFor(obj.parent.name) : null);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = mats.map((m) => {
        const hex = tintFor(m.name) || groupTint;
        if (!hex || !m.color) return m;
        const c = m.clone();
        c.color = new THREE.Color(hex);
        return c;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    });
  }

  const shadowTexCache = { tex: null };
  function getContactShadowTex() {
    if (shadowTexCache.tex) return shadowTexCache.tex;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 60);
    gr.addColorStop(0.0, 'rgba(0,0,0,0.68)');
    gr.addColorStop(0.45, 'rgba(0,0,0,0.36)');
    gr.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true;
    shadowTexCache.tex = t; return t;
  }

  // Grounded beveled tabletop standee base + soft contact shadow disc + status anchor
  function attachSelectionAndAnchor(root, radius, height, ringHex) {
    // 1. Soft ground contact shadow disc seated flush on terrain
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2.55, radius * 2.55),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTex(),
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.008;
    shadowDisc.name = 'contactShadow';
    root.add(shadowDisc);

    // 2. Thin beveled tabletop standee base plinth (dark slate + faction-colored beveled rim)
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.86, metalness: 0.14 });
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.90, radius * 1.0, 0.09, 36), baseMat);
    baseDisc.position.y = 0.045;
    baseDisc.castShadow = true;
    baseDisc.receiveShadow = true;
    root.add(baseDisc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.94, 0.042, 8, 40),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(ringHex || '#c89b44'),
        roughness: 0.42,
        metalness: 0.58,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.055;
    ring.name = 'selectionRing';
    ring.userData.isSelectionRing = true;
    root.add(ring);

    // 3. Health / status UI anchor above crest
    const anchor = new THREE.Object3D();
    anchor.position.set(0, height + 0.35, 0);
    anchor.name = 'statusAnchor';
    root.add(anchor);

    root.userData.contactShadow = shadowDisc;
    root.userData.selectionRing = ring;
    root.userData.statusAnchor = anchor;
    return { ring, anchor, shadowDisc };
  }

  function preloadSprite(iconPath) {
    if (!iconPath) return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = iconPath;
    });
  }

  function makeBadgeTexture(unitId, iconPath) {
    if (spriteCache.has(iconPath)) return spriteCache.get(iconPath);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;

    // Clean single-card badge silhouette with unit's painted sprite (or crisp missing-asset marker)
    const drawBadge = (img) => {
      g.clearRect(0, 0, 256, 256);
      const gr = g.createRadialGradient(128, 128, 24, 128, 128, 120);
      gr.addColorStop(0, 'rgba(42,38,34,0.92)');
      gr.addColorStop(1, 'rgba(18,16,14,0.96)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
      if (img) {
        g.save();
        g.beginPath(); g.arc(128, 128, 108, 0, Math.PI * 2); g.clip();
        g.drawImage(img, 18, 18, 220, 220);
        g.restore();
        g.strokeStyle = '#d4a64c';
        g.lineWidth = 6;
        g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
      } else {
        g.strokeStyle = '#d4a64c';
        g.lineWidth = 6;
        g.setLineDash([14, 8]);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = '#e5cf9d';
        g.font = 'bold 20px Segoe UI, Arial, sans-serif';
        g.textAlign = 'center';
        const label = unitId.replace(/-/g, ' ').toUpperCase();
        const words = label.split(' ');
        if (words.length <= 2) g.fillText(label, 128, 118);
        else { g.fillText(words.slice(0, 2).join(' '), 128, 108); g.fillText(words.slice(2).join(' '), 128, 134); }
        g.fillStyle = '#f59e0b';
        g.font = 'bold 13px Consolas, monospace';
        g.fillText('MISSING .GLB', 128, 168);
        g.fillStyle = '#a89f8d';
        g.font = '11px Consolas, monospace';
        g.fillText(unitId + '.glb', 128, 188);
      }
      tex.needsUpdate = true;
    };

    const pre = preloadedImgs.get(iconPath) || null;
    drawBadge(pre);
    if (!pre && iconPath) {
      preloadSprite(iconPath).then((img) => { if (img) { preloadedImgs.set(iconPath, img); drawBadge(img); } });
    }
    spriteCache.set(iconPath, tex);
    return tex;
  }

  const preloadedImgs = new Map();
  const reliefCache = new Map(); // iconPath -> { colorTex, normalTex, dispData, grid, alphaTex }

  // Build true 2.5D relief maps (soft vignette cutout + heightmap + Sobel tangent normal map) from 2D sprite
  function buildReliefData(img) {
    if (!img) return null;
    const S = 128;
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, S, S);
    const id = g.getImageData(0, 0, S, S), d = id.data;

    // Sample corner dark background RGB for clean silhouette alpha cutout
    const corners = [[2, 2], [S - 3, 2], [2, S - 3], [S - 3, S - 3]];
    let br = 0, bg = 0, bb = 0;
    for (const [cx, cy] of corners) {
      const i = (cy * S + cx) * 4;
      br += d[i]; bg += d[i + 1]; bb += d[i + 2];
    }
    br /= 4; bg /= 4; bb /= 4;

    const hMap = new Float32Array(S * S);
    const aMap = new Float32Array(S * S);

    // First pass: soft alpha cutout & luminance heightmap weighted toward subject center
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x, i = idx * 4;
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const dr = r - br, dg = gr - bg, db = b - bb;
        const distCol = Math.sqrt(dr * dr + dg * dg + db * db);
        const lum = (0.299 * r + 0.587 * gr + 0.114 * b) / 255;

        // Smooth radial vignette mask to keep figure clean & floating on dark pedestal
        const nx = (x / (S - 1)) * 2 - 1;
        const ny = (y / (S - 1)) * 2 - 1;
        const rad = Math.sqrt(nx * nx + ny * ny);
        const vig = Math.max(0, Math.min(1, (1.02 - rad) / 0.24));

        // Combine color distance from background + luminance so dark outlines near subject stay solid
        const rawA = Math.max(0, Math.min(1, (distCol - 12) / 38));
        const edgeA = Math.max(rawA, lum > 0.14 ? 0.92 : 0) * vig;
        aMap[idx] = edgeA;
        d[i + 3] = Math.round(edgeA * 255);

        // Convex hero pillow base + luminance relief so plates/horns/wings physically pop forward
        const pillow = Math.max(0, 1 - rad * rad) * 0.42;
        hMap[idx] = (pillow + lum * 0.58) * (0.25 + 0.75 * edgeA);
      }
    }

    // Gentle 3x3 blur on heightmap so 3D vertex relief is silky smooth (not jagged pixel spikes)
    const smoothH = new Float32Array(S * S);
    for (let y = 1; y < S - 1; y++) {
      for (let x = 1; x < S - 1; x++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) sum += hMap[(y + ky) * S + (x + kx)];
        smoothH[y * S + x] = sum / 9;
      }
    }

    // Generate Sobel tangent-space normal map from heightmap for crisp directional 3D lighting
    const nc = document.createElement('canvas'); nc.width = S; nc.height = S;
    const ng = nc.getContext('2d'), nid = ng.createImageData(S, S), nd = nid.data;
    const strength = 3.8;
    for (let y = 1; y < S - 1; y++) {
      for (let x = 1; x < S - 1; x++) {
        const i = (y * S + x) * 4;
        const dx = (smoothH[y * S + (x + 1)] - smoothH[y * S + (x - 1)]) * strength;
        const dy = (smoothH[(y + 1) * S + x] - smoothH[(y - 1) * S + x]) * strength;
        const len = Math.sqrt(dx * dx + dy * dy + 1);
        nd[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        nd[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
        nd[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
        nd[i + 3] = 255;
      }
    }
    ng.putImageData(nid, 0, 0);

    // Put masked alpha-cutout color texture back on canvas
    g.putImageData(id, 0, 0);
    const colorTex = new THREE.CanvasTexture(c);
    colorTex.encoding = THREE.sRGBEncoding;
    colorTex.anisotropy = 8;
    colorTex.needsUpdate = true;

    const normalTex = new THREE.CanvasTexture(nc);
    normalTex.encoding = THREE.LinearEncoding;
    normalTex.needsUpdate = true;

    return { colorTex, normalTex, smoothH, grid: S };
  }

  function getRelief(iconPath) {
    if (!iconPath) return null;
    if (reliefCache.has(iconPath)) return reliefCache.get(iconPath);
    const img = preloadedImgs.get(iconPath);
    if (!img) return null;
    const data = buildReliefData(img);
    reliefCache.set(iconPath, data);
    return data;
  }

  // Turn 2D portrait -> 2.5D relief maps -> volumetric front+back 3D sculpted relief model!
  function buildRelief3DMesh(unitId, entry, opts = {}) {
    const relief = getRelief(entry.icon);
    if (!relief) return null;

    const root = new THREE.Group();
    root.userData.missingAsset = true;
    root.userData.renderMode = '2.5d-relief-3d';
    root.userData.unitId = unitId;
    root.userData.expectedGlb = entry.glb;

    const seg = 64, size = 2.65, depth = 0.56;
    const geoF = new THREE.PlaneGeometry(size, size, seg, seg);
    const posF = geoF.attributes.position;
    const S = relief.grid;
    for (let i = 0; i < posF.count; i++) {
      const ix = i % (seg + 1);
      const iy = Math.floor(i / (seg + 1));
      const sx = Math.min(S - 1, Math.round((ix / seg) * (S - 1)));
      const sy = Math.min(S - 1, Math.round((iy / seg) * (S - 1)));
      const h = relief.smoothH[sy * S + sx];
      posF.setZ(i, h * depth);
    }
    geoF.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: relief.colorTex,
      normalMap: relief.normalTex,
      normalScale: new THREE.Vector2(1.15, 1.15),
      alphaTest: 0.22,
      transparent: true,
      roughness: 0.54,
      metalness: 0.14,
      side: THREE.DoubleSide,
    });

    // Extruded beveled standee holder planted squarely onto the faction base plinth (y = 0.09)
    const holder = new THREE.Group();
    holder.position.set(0, 1.32, 0);

    const frontMesh = new THREE.Mesh(geoF, mat);
    frontMesh.position.z = 0.02;
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    holder.add(frontMesh);

    // Thin dark-bronze extruded card rim / thickness band visible cleanly at 3/4 angles
    const rimGeo = geoF.clone();
    const rimPos = rimGeo.attributes.position;
    for (let i = 0; i < rimPos.count; i++) rimPos.setZ(i, rimPos.getZ(i) * 0.14);
    rimGeo.computeVertexNormals();
    const rimMat = new THREE.MeshStandardMaterial({
      map: relief.colorTex,
      color: 0x3b3124,
      alphaTest: 0.22,
      transparent: true,
      roughness: 0.56,
      metalness: 0.42,
      side: THREE.DoubleSide,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.scale.set(1.018, 1.018, 1);
    rimMesh.position.z = -0.02;
    holder.add(rimMesh);

    // Mirrored volumetric rear shell so orbiting 360 degrees keeps readable art + real depth
    const geoB = geoF.clone();
    const posB = geoB.attributes.position;
    for (let i = 0; i < posB.count; i++) posB.setZ(i, -posB.getZ(i) * 0.72 - 0.05);
    geoB.computeVertexNormals();
    const backMat = mat.clone();
    backMat.color = new THREE.Color(0xc4bcae);
    const backMesh = new THREE.Mesh(geoB, backMat);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    holder.add(backMesh);

    root.add(holder);

    // Grounded contact shadow disc + faction beveled base ring + status anchor
    attachSelectionAndAnchor(root, 1.24, 2.68, opts.teamPrimary || '#c89b44');

    // Subtle camera-facing tilt hook for real parallax without breaking battlefield readability
    root.userData.updateParallax = (camPos) => {
      if (!camPos) return;
      const wp = new THREE.Vector3(); root.getWorldPosition(wp);
      const dx = camPos.x - wp.x, dz = camPos.z - wp.z;
      const wantYaw = Math.atan2(dx, dz);
      // Gently bias only up to ±18° toward camera so silhouette stays grounded & readable
      let diff = wantYaw - root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      holder.rotation.y = Math.max(-0.32, Math.min(0.32, diff * 0.45));
    };

    if (!missingWarned.has(unitId)) {
      missingWarned.add(unitId);
      console.warn(`[UnitAssets] Missing GLB asset for "${unitId}" — using beveled 2.5D/3D tabletop standee from ${entry.icon}. Place final .glb at: ${entry.glb}`);
    }

    const anim = (t) => {
      holder.position.y = 1.32 + Math.sin(t * 1.4) * 0.025;
      holder.rotation.z = Math.sin(t * 0.8) * 0.014;
    };
    return {
      root,
      anim,
      height: 2.75,
      radius: 1.42,
      centerY: 1.32,
      snapDist: 5.5,
      snapYaw: 0.28,
      snapPitch: 0.14,
      missingAsset: true,
    };
  }

  // Single clearly marked placeholder silhouette (missingAsset: true) — uses 2.5D/3D relief from 2D sprite!
  function buildMissingPlaceholder(unitId, entry, opts = {}) {
    const reliefModel = buildRelief3DMesh(unitId, entry, opts);
    if (reliefModel) return reliefModel;

    const root = new THREE.Group();
    root.userData.missingAsset = true;
    root.userData.unitId = unitId;
    root.userData.expectedGlb = entry.glb;

    const tex = makeBadgeTexture(unitId, entry.icon);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    sprite.scale.set(2.35, 2.35, 1);
    sprite.position.set(0, 1.38, 0);
    sprite.name = 'missingAssetBadge';
    root.add(sprite);

    const ringHex = opts.teamPrimary || '#f59e0b';
    attachSelectionAndAnchor(root, 1.35, 2.45, ringHex);

    if (!missingWarned.has(unitId)) {
      missingWarned.add(unitId);
      console.warn(`[UnitAssets] Missing GLB asset for "${unitId}" — place file at: ${entry.glb}`);
    }
    return {
      root,
      anim: () => {},
      height: 2.6,
      radius: 1.4,
      centerY: 1.3,
      snapDist: 5.8,
      snapYaw: 0.0,
      snapPitch: 0.08,
      missingAsset: true,
    };
  }

  function normalizeLoadedGLB(unitId, gltf, entry, opts = {}) {
    const root = new THREE.Group();
    root.userData.missingAsset = false;
    root.userData.unitId = unitId;

    const model = gltf.scene.clone(true);
    const yaw = entry.facingYaw || 0;
    const sc = entry.scale != null ? entry.scale : 1.0;
    const yOff = entry.yOffset || 0;

    model.rotation.y = yaw;
    model.scale.setScalar(sc);
    root.add(model);
    root.updateMatrixWorld(true);

    // Ground contact strictly to y = 0 at feet via bounding box
    let box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    model.position.y -= box.min.y - yOff;
    model.position.x -= center.x;
    model.position.z -= center.z;
    root.updateMatrixWorld(true);

    box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());

    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    applyTeamTint(model, entry.teamTintSlots, opts.teamPrimary, opts.teamTrim);
    const rad = Math.max(size.x, size.z) * 0.55 || 1.3;
    attachSelectionAndAnchor(root, rad, size.y || 2.0, opts.teamPrimary || '#e4b95e');

    let mixer = null;
    if (gltf.animations && gltf.animations.length && THREE.AnimationMixer) {
      mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(gltf.animations[0]).play();
    }
    let lastT = null;
    const anim = (t) => {
      if (!mixer) return;
      const dt = lastT == null ? 0.016 : Math.max(0, Math.min(0.1, t - lastT));
      lastT = t;
      mixer.update(dt);
    };

    return {
      root,
      anim,
      height: size.y || 2.0,
      radius: rad,
      centerY: (size.y || 2.0) * 0.5,
      snapDist: Math.max(5.0, Math.max(size.x, size.y, size.z) * 2.1),
      snapYaw: 0.62,
      snapPitch: 0.18,
      missingAsset: false,
    };
  }

  async function loadUnit(unitId) {
    if (glbCache.has(unitId)) return glbCache.get(unitId);
    if (missingIds.has(unitId)) return null;
    const m = await loadManifest();
    const entry = m[unitId];
    if (!entry || !entry.glb) { missingIds.add(unitId); return null; }
    try {
      await ensureLoaders();
    } catch (e) {
      missingIds.add(unitId);
      return null;
    }
    return new Promise((resolve) => {
      gltfLoader.load(
        entry.glb,
        (gltf) => {
          const rec = { scene: gltf.scene, animations: gltf.animations || [], entry };
          glbCache.set(unitId, rec);
          resolve(rec);
        },
        undefined,
        () => {
          missingIds.add(unitId);
          if (!missingWarned.has(unitId)) {
            missingWarned.add(unitId);
            console.warn(`[UnitAssets] Missing GLB asset for "${unitId}" — place file at: ${entry.glb}`);
          }
          resolve(null);
        }
      );
    });
  }

  async function init() {
    if (initDone) return manifest;
    initDone = true;
    const m = await loadManifest();
    // Preload declared Tier 2 GLB + 2D sprite icons so portraits render synchronously on frame 1
    const ids = Object.keys(m);
    if (ids.length) {
      await Promise.all([
        ...ids.map((id) => loadUnit(id)),
        ...ids.map(async (id) => {
          const icon = m[id] && m[id].icon;
          if (!icon || preloadedImgs.has(icon)) return;
          const img = await preloadSprite(icon);
          if (img) preloadedImgs.set(icon, img);
        }),
      ]);
    }
    return m;
  }

  function has(unitId) {
    return !!(manifest && manifest[unitId]);
  }

  function build(unitId, opts = {}) {
    if (!manifest || !manifest[unitId]) return null;
    const entry = manifest[unitId];
    const cached = glbCache.get(unitId);
    if (cached) return normalizeLoadedGLB(unitId, cached, entry, opts);
    return buildMissingPlaceholder(unitId, entry, opts);
  }

  // Validates assets/units/manifest.json schema and cross-checks every ID against UNIT_DATA
  function validateManifest() {
    const m = manifest || {};
    const required = ['glb', 'scale', 'yOffset', 'facingYaw', 'teamTintSlots', 'icon'];
    const rows = [];
    let valid = 0, invalid = 0, missingInData = 0, missingGlb = 0, loadedGlb = 0;
    for (const [id, entry] of Object.entries(m)) {
      const missingFields = required.filter((k) => entry[k] === undefined);
      const armies = [];
      if (typeof UNIT_DATA !== 'undefined') {
        for (const [army, map] of Object.entries(UNIT_DATA)) {
          if (map && map[id]) armies.push(army);
        }
      }
      const inData = armies.length > 0;
      const hasGlb = glbCache.has(id);
      if (missingFields.length) invalid++; else valid++;
      if (!inData) missingInData++;
      if (hasGlb) loadedGlb++; else missingGlb++;
      rows.push({
        id,
        inData,
        armies,
        schemaOk: missingFields.length === 0,
        missingFields,
        glbStatus: hasGlb ? 'LOADED' : 'MISSING',
        glb: entry.glb,
        icon: entry.icon,
      });
    }
    return {
      total: rows.length,
      valid,
      invalid,
      missingInData,
      loadedGlb,
      missingGlb,
      rows,
    };
  }

  function iconOf(unitId) {
    return (manifest && manifest[unitId] && manifest[unitId].icon) || null;
  }

  return {
    init,
    loadUnit,
    loadManifest,
    has,
    build,
    iconOf,
    validateManifest,
    list: () => (manifest ? Object.keys(manifest) : []),
    isMissing: (id) => !glbCache.has(id),
    getManifest: () => manifest,
  };
})();
