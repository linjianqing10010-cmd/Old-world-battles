// ===== Miao Ying, The Storm Dragon — Multi-Zone Hand-Painted Sculpted GitHub GLB =====
// Uses the real 76,809-vertex sculpted Stanford/Eastern dragon GLB (assets/units/stanford-dragon-ref.glb)
// painted across all 76,809 vertices with DISTINCT, high-contrast Warhammer Grand Cathay color zones:
//   - Horns & antlers:       Aged ivory-bone tips fading to dark bronze roots
//   - Dorsal crest & tail:   Burnished imperial gold spine running neck-to-tail
//   - Mane & cheek ruffs:    Warm champagne-gold flowing hair accents
//   - Flanks & scale body:   Rich deep jade-emerald with dark crevice shading
//   - Belly & throat scutes: Warm antique pearl-ivory with horizontal plate banding
//   - Inner roaring mouth:   Deep crimson-burgundy
//   - Claws & lower talons:  Bone fading to dark obsidian tips
//   - Plus storm cloud/crag base, glowing cyan eyes, golden whiskers, jade-gold halo & lightning!

(function () {
  if (typeof MODELS3D === 'undefined' || !MODELS3D.register || !MODELS3D.helpers) return;
  const H = MODELS3D.helpers();
  const GLB_URL = 'assets/units/stanford-dragon-ref.glb';
  const CDN_GLTF = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js';

  let cachedMesh = null;
  let loadPromise = null;

  function loadScriptOnce(url) {
    return new Promise((resolve, reject) => {
      const existing = [...document.scripts].find((s) => s.src === url);
      if (existing) {
        if (window.THREE && THREE.GLTFLoader) { resolve(); return; }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed: ' + url)), { once: true });
        return;
      }
      const el = document.createElement('script'); el.src = url; el.async = true;
      el.onload = () => resolve(); el.onerror = () => reject(new Error('Failed: ' + url));
      document.head.appendChild(el);
    });
  }

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mkC(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function mkT(c, srgb) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    t.needsUpdate = true; return t;
  }

  function getCragTex() {
    const W = 256, Hh = 256, R = rng(73);
    const col = mkC(W, Hh), cg = col.getContext('2d');
    const bmp = mkC(W, Hh), bg = bmp.getContext('2d');
    cg.fillStyle = '#262b30'; cg.fillRect(0, 0, W, Hh);
    bg.fillStyle = '#787878'; bg.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 420; i++) {
      const x = R() * W, y = R() * Hh, r = 6 + R() * 24;
      cg.fillStyle = R() < 0.55 ? 'rgba(14,16,20,0.45)' : 'rgba(78,90,100,0.26)';
      cg.beginPath(); cg.ellipse(x, y, r, r * 0.5, R() * 3, 0, Math.PI * 2); cg.fill();
      bg.fillStyle = R() < 0.5 ? '#3c3c3c' : '#bababa';
      bg.beginPath(); bg.arc(x, y, r * 0.4, 0, Math.PI * 2); bg.fill();
    }
    return { map: mkT(col, true), bumpMap: mkT(bmp, false) };
  }

  // Smooth step helper
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Hand-painted Warhammer multi-zone vertex coloration across all 76,809 sculpted vertices!
  function paintDragonGeometry(geo) {
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const hSpan = Math.max(1e-4, bb.max.y - bb.min.y);
    const zSpan = Math.max(1e-4, bb.max.z - bb.min.z);
    const xSpan = Math.max(1e-4, bb.max.x - bb.min.x);
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);

    // Rich distinct Warhammer miniature palette — convert sRGB hex -> linear for exact true hues!
    const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
    const cScaleDark = lin('#061a17');   // deep recessed emerald shadow
    const cScaleMain = lin('#115246');   // rich Cathay jade-emerald body
    const cScaleLite = lin('#25806e');   // bright scale edge sheen
    const cBelly = lin('#d6c69e');       // warm antique ivory belly plates
    const cBellyLine = lin('#5a4b32');   // dark scute groove banding
    const cGold = lin('#c9922c');        // burnished imperial gold spine & crest
    const cBronze = lin('#5e3e18');      // dark bronze antler roots
    const cIvoryHorn = lin('#e2d2aa');   // crisp ivory horn/antler tips
    const cMane = lin('#c49844');        // warm champagne-gold mane & cheek ruffs
    const cMouth = lin('#7a161c');       // deep crimson roaring inner mouth
    const cClawTip = lin('#1b1612');     // dark obsidian talons
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = norm.getX(i), ny = norm.getY(i), nz = norm.getZ(i);
      const yn = (y - bb.min.y) / hSpan;             // 0 (bottom) .. 1 (horns top)
      const zn = (z - bb.min.z) / zSpan;             // 0 (tail back) .. 1 (snout tip)
      const xn = Math.abs(x) / (xSpan * 0.5);        // 0 (centerline) .. 1 (outer flanks)

      // 1. Base jade-emerald scales with crisp 3D scale-ripple contrast
      const sx = Math.sin(x * 16.0 + y * 9.0);
      const sy = Math.cos(z * 14.0 - y * 12.0);
      const scaleWave = sx * sy * 0.5 + 0.5;
      tmp.copy(cScaleDark).lerp(cScaleMain, 0.30 + scaleWave * 0.70);
      if (scaleWave > 0.68) tmp.lerp(cScaleLite, (scaleWave - 0.68) * 2.4);

      const creviceAO = 0.66 + 0.34 * ss(-0.5, 0.6, ny);
      tmp.multiplyScalar(creviceAO);

      // 2. WARM IVORY BELLY & THROAT SCUTES — strictly underside!
      const bellyFace = Math.max(
        ss(0.32, 0.82, -ny) * 0.96,
        ss(0.76, 0.96, nz) * ss(0.18, 0.60, yn) * ss(0.24, 0.08, xn) * 0.78
      );
      if (bellyFace > 0.01) {
        const band = Math.abs(Math.sin(y * 16.0 + z * 8.0));
        const bCol = cBellyLine.clone().lerp(cBelly, ss(0.18, 0.48, band));
        tmp.lerp(bCol, Math.min(1, bellyFace));
      }

      // 3. BURNISHED GOLD DORSAL SPINE CREST — razor-sharp top ridge spikes & tail tuft!
      const spineRidge = ss(0.84, 0.96, ny) * ss(0.45, 0.12, xn) * ss(0.68, 0.56, yn);
      const tailTuft = ss(0.0, 0.13, 1.0 - zn) * ss(0.34, 0.58, yn) * ss(0.20, 0.60, ny);
      const goldW = Math.min(1, Math.max(spineRidge * 0.95, tailTuft * 0.92));
      if (goldW > 0.01) tmp.lerp(cGold, goldW);

      // 4. CHAMPAGNE-GOLD MANE & CHEEK RUFF (flaring strictly off rear cheeks, NOT snout!)
      const maneZone = ss(0.66, 0.74, yn) * ss(0.84, 0.76, yn) * ss(0.32, 0.46, zn) * ss(0.60, 0.48, zn);
      const maneFlank = ss(0.58, 0.88, Math.abs(nx)) * maneZone;
      if (maneFlank > 0.04) tmp.lerp(cMane, Math.min(0.95, maneFlank * 1.15));

      // 5. AGED BRONZE-TO-IVORY ANTLER HORNS (strictly upper horn crown!)
      const hornZone = ss(0.85, 0.91, yn) * ss(0.28, 0.55, zn);
      if (hornZone > 0.01) {
        const hornTip = ss(0.89, 0.98, yn);
        const hCol = cBronze.clone().lerp(cIvoryHorn, hornTip);
        tmp.lerp(hCol, Math.min(1, hornZone * 1.05));
      }

      // 6. DEEP CRIMSON INNER ROARING MOUTH
      const mouthZone = ss(0.68, 0.74, yn) * ss(0.82, 0.76, yn) * ss(0.76, 0.92, zn) * ss(0.22, 0.0, xn) * ss(0.0, 0.5, -ny + 0.25);
      if (mouthZone > 0.04) tmp.lerp(cMouth, Math.min(0.96, mouthZone * 1.4));

      // 7. DARK OBSIDIAN CLAWS & TALONS
      const clawZone = ss(0.16, 0.04, yn) * ss(0.42, 0.76, zn);
      if (clawZone > 0.01) {
        const tip = ss(0.08, 0.0, yn);
        const cCol = cIvoryHorn.clone().lerp(cClawTip, tip);
        tmp.lerp(cCol, Math.min(0.95, clawZone * 0.95));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  function preload() {
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      if (!window.THREE) return null;
      if (!THREE.GLTFLoader) await loadScriptOnce(CDN_GLTF);
      const loader = new THREE.GLTFLoader();
      const resp = await fetch(GLB_URL);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const buf = await resp.arrayBuffer();
      const gltf = await new Promise((res, rej) => loader.parse(buf, '', res, rej));
      let dragonMesh = null;
      gltf.scene.traverse((o) => {
        if (o.isMesh && !/cloth|backdrop|plane/i.test(o.name)) {
          if (!dragonMesh || o.geometry.attributes.position.count > dragonMesh.geometry.attributes.position.count) {
            dragonMesh = o;
          }
        }
      });
      if (!dragonMesh) return null;
      const geo = dragonMesh.geometry.clone();
      dragonMesh.updateWorldMatrix(true, false);
      geo.applyMatrix4(dragonMesh.matrixWorld);

      geo.computeBoundingBox();
      const size = geo.boundingBox.getSize(new THREE.Vector3());
      const ctr = geo.boundingBox.getCenter(new THREE.Vector3());
      const s = 4.15 / Math.max(size.y, 1e-4);
      geo.translate(-ctr.x, -geo.boundingBox.min.y, -ctr.z);
      geo.scale(s, s, s);
      geo.rotateY(Math.PI * 0.5);
      geo.computeBoundingBox();
      paintDragonGeometry(geo);
      cachedMesh = geo;
      return geo;
    })().catch((e) => {
      console.warn('[MiaoYing] GLB load failed:', e.message || e);
      return null;
    });
    return loadPromise;
  }

  function createLoftGeo(pts, seg, radial, shapeFn) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const frames = curve.computeFrenetFrames(seg, false);
    const worldUp = new THREE.Vector3(0, 1, 0);
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, p = curve.getPointAt(t), tan = curve.getTangentAt(t).normalize();
      let side = new THREE.Vector3().crossVectors(worldUp, tan);
      if (side.lengthSq() < 1e-4) side = frames.binormals[i].clone();
      side.normalize();
      const up = new THREE.Vector3().crossVectors(tan, side).normalize();
      for (let j = 0; j <= radial; j++) {
        const u = j / radial, th = u * Math.PI * 2;
        const [rx, ry] = shapeFn(t, th);
        pos.push(p.x + side.x * Math.sin(th) * rx + up.x * Math.cos(th) * ry,
                 p.y + side.y * Math.sin(th) * rx + up.y * Math.cos(th) * ry,
                 p.z + side.z * Math.sin(th) * rx + up.z * Math.cos(th) * ry);
        uv.push(u, t);
      }
    }
    const st = radial + 1;
    for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
      const a = i * st + j, b = a + st; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  function addLightning(parent, pts, mat) {
    const m = new THREE.Mesh(createLoftGeo(pts, pts.length * 3, 4, (t) => {
      const r = 0.030 * (0.45 + Math.sin(t * Math.PI) * 0.8); return [r, r];
    }), mat);
    parent.add(m); return m;
  }

  function buildMiaoYingGLB() {
    const root = new THREE.Group();
    if (!cachedMesh) {
      preload();
      return { root, ready: false, anim: () => {}, height: 4.4, radius: 2.0, centerY: 2.1, snapDist: 8.0, snapYaw: 0.55, snapPitch: 0.14 };
    }

    const cragT = getCragTex();
    const dragonMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.50,
      metalness: 0.22,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xc99f4a, metalness: 0.78, roughness: 0.32 });
    const jadeHaloMat = new THREE.MeshStandardMaterial({ color: 0x208874, emissive: 0x0e4a40, emissiveIntensity: 0.35, metalness: 0.35, roughness: 0.28 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xd0f8ff, emissive: 0x52ccf8, emissiveIntensity: 1.35, roughness: 0.1 });
    const boltMat = new THREE.MeshBasicMaterial({ color: 0x9ce2ff, transparent: true, opacity: 0.90 });
    const cragMat = new THREE.MeshStandardMaterial({ map: cragT.map, bumpMap: cragT.bumpMap, bumpScale: 0.055, roughness: 0.94, metalness: 0.04 });
    const cloudMat = new THREE.MeshStandardMaterial({ map: cragT.map, color: 0x4c5662, roughness: 0.96, metalness: 0.0, transparent: true, opacity: 0.82 });

    // Sculpted mountain crag & storm-cloud base
    const baseG = new THREE.Group(); root.add(baseG);
    const R = rng(19);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const dist = 0.55 + R() * 0.72, h = 0.42 + R() * 0.54, r0 = 0.46 + R() * 0.24;
      baseG.add(new THREE.Mesh(createLoftGeo([
        [Math.cos(a) * dist, -0.02, Math.sin(a) * dist],
        [Math.cos(a) * dist * 0.86, h * 0.58, Math.sin(a) * dist * 0.86],
        [Math.cos(a) * dist * 0.64, h, Math.sin(a) * dist * 0.64],
      ], 8, 9, (t, th) => {
        const cr = r0 * (1 - t * 0.70) * (0.85 + Math.sin(th * 3 + i) * 0.18); return [cr, cr * 0.9];
      }), cragMat));
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, rBase = 1.25 + Math.sin(i * 2.1) * 0.30;
      const pts = [];
      for (let s = 0; s <= 6; s++) {
        const u = s / 6, ang = a + u * 0.80, rr = rBase + Math.sin(u * Math.PI) * 0.20;
        pts.push([Math.cos(ang) * rr, 0.22 + (i % 3) * 0.15 + Math.sin(u * Math.PI) * 0.18, Math.sin(ang) * rr * 0.92]);
      }
      baseG.add(new THREE.Mesh(createLoftGeo(pts, 10, 8, (t, th) => {
        const puff = Math.sin(t * Math.PI) * (0.32 + (i % 2) * 0.10) * (0.88 + Math.sin(th * 3 + i) * 0.18);
        return [puff * 1.28, puff * 0.78];
      }), cloudMat));
    }

    const dragonG = new THREE.Group();
    dragonG.position.set(0, 0.32, 0);
    dragonG.add(new THREE.Mesh(cachedMesh.clone(), dragonMat));
    root.add(dragonG);

    const bb = cachedMesh.boundingBox, hMax = bb.max.y;

    // Floating ornate Grand Cathay jade-and-gold celestial halo framing head/neck
    const haloG = new THREE.Group();
    haloG.position.set(0, hMax * 0.84, 0.22);
    haloG.add(new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.048, 10, 48), goldMat));
    haloG.add(new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.028, 8, 48), jadeHaloMat));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.036), goldMat);
      spoke.position.set(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0);
      spoke.rotation.z = a + Math.PI / 2;
      haloG.add(spoke);
    }
    dragonG.add(haloG);

    // Golden flowing dragon whiskers & glowing cyan storm eyes
    const headZ = bb.max.z * 0.74, headY = hMax * 0.78;
    for (const sx of [-1, 1]) {
      dragonG.add(new THREE.Mesh(createLoftGeo([
        [sx * 0.26, headY - 0.16, headZ + 0.12],
        [sx * 0.72, headY - 0.12, headZ + 0.24],
        [sx * 1.18, headY - 0.26, headZ - 0.12],
        [sx * 1.48, headY - 0.04, headZ - 0.44],
      ], 18, 6, (t) => { const r = 0.030 * (1 - t * 0.82); return [r, r]; }), goldMat));
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), eyeMat);
      eye.position.set(sx * 0.28, headY + 0.04, headZ - 0.18);
      dragonG.add(eye);
    }

    // Animated crackling storm lightning arcs
    const bolts = [
      addLightning(dragonG, [[0.55, hMax * 0.88, headZ - 0.45], [1.05, hMax * 0.94, 0.1], [1.45, hMax * 0.76, -0.35], [1.28, hMax * 0.56, -0.78]], boltMat),
      addLightning(dragonG, [[-0.55, hMax * 0.82, headZ - 0.5], [-1.18, hMax * 0.70, 0.15], [-1.52, hMax * 0.52, -0.22], [-1.12, hMax * 0.30, 0.36]], boltMat),
      addLightning(dragonG, [[0.32, hMax * 0.48, 1.05], [0.95, hMax * 0.38, 1.15], [1.38, hMax * 0.20, 0.68], [1.06, 0.10, 0.22]], boltMat),
      addLightning(dragonG, [[-0.45, hMax * 0.40, -0.95], [-1.02, hMax * 0.30, -1.15], [-1.25, 0.18, -0.68], [-0.88, 0.08, -0.24]], boltMat),
    ];

    const stormGlow = new THREE.PointLight(0x6ad4ff, 0.72, 6.2);
    stormGlow.position.set(0.0, hMax * 0.78, headZ + 0.5);
    dragonG.add(stormGlow);

    const anim = (t) => {
      dragonG.position.y = 0.32 + Math.sin(t * 1.1) * 0.06;
      haloG.rotation.z = t * 0.18;
      stormGlow.intensity = 0.60 + Math.sin(t * 8.5) * 0.22;
      bolts.forEach((b, i) => { b.visible = t < 0.6 || Math.sin(t * 13.0 + i * 2.3) > -0.15; });
    };

    return {
      root: H.enableShadow(root),
      ready: true,
      anim,
      height: hMax + 0.85,
      radius: 2.35,
      centerY: (hMax + 0.32) * 0.52,
      snapDist: 9.2,
      snapYaw: 0.62,
      snapPitch: 0.14,
    };
  }

  window.MIAO_YING_PRELOAD = preload;
  window.MIAO_YING_READY = () => !!cachedMesh;
  MODELS3D.register({ 'miao-ying': buildMiaoYingGLB });
})();
