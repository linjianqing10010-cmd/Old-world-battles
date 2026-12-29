// ===== Studio-Grade Procedural Three.js 3D Models — Tier 3 (Chariots & Weapon Teams) =====
// Reuses MODELS3D.helpers().mats() 512px PBR trios + adds custom faction 512px PBR textures:
//   ithilmar, pearlWood, slaaLacquer, roseGold, heBanner, deBanner, slaaBanner, chaosBanner, gobChecker
// Every model uses beveled plates (normalizeBoxUV), extruded curved hulls/rails, lathe-turned
// barrels/hubs, spoked scythed wheels, rivets, braided rope, catenary chains & animated parts.
//
// Registers 9 custom PBR hard-surface models onto MODELS3D:
//   High Elves:       lothern-skycutter, tiranoc-chariot
//   Dark Elves:       scourgerunner-chariot
//   Warriors of Chaos:gorebeast-chariot
//   Beastmen:         razorgor-chariot
//   Daemons (Slaanesh):hellflayer-of-slaanesh, exalted-seeker-chariot-of-slaanesh
//   Orcs & Goblins:   snotling-pump-wagon
//   Skaven:           weapon-team-ratling

(function () {
  if (typeof MODELS3D === 'undefined' || !MODELS3D.register || !MODELS3D.helpers) return;
  const H = MODELS3D.helpers();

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
  function mkT(c, srgb, rx = 1, ry = 1) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry); t.anisotropy = 8;
    t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    t.needsUpdate = true; return t;
  }

  let extraCache = null;
  function extraMats() {
    if (extraCache) return extraCache;
    const W = 512, Hh = 512;

    // 1. Ithilmar (High Elf satin silver-pearl steel)
    const buildMetal = (base, dark, tint, seed) => {
      const R = rng(seed), c = mkC(W, Hh), g = c.getContext('2d'), b = mkC(W, Hh), bg = b.getContext('2d'), r = mkC(W, Hh), rg = r.getContext('2d');
      g.fillStyle = base; g.fillRect(0, 0, W, Hh); bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, Hh); rg.fillStyle = '#6c6c6c'; rg.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 220; i++) {
        const x = R() * W, y = R() * Hh, rad = 14 + R() * 48;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, R() < 0.5 ? dark : tint); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        bg.fillStyle = R() < 0.5 ? 'rgba(110,110,110,0.14)' : 'rgba(148,148,148,0.10)';
        bg.beginPath(); bg.arc(x, y, rad * 0.5, 0, Math.PI * 2); bg.fill();
        rg.fillStyle = R() < 0.5 ? 'rgba(155,155,155,0.16)' : 'rgba(72,72,72,0.16)';
        rg.beginPath(); rg.arc(x, y, rad * 0.65, 0, Math.PI * 2); rg.fill();
      }
      for (let i = 0; i < 70; i++) {
        const x = R() * W, y = R() * Hh;
        g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.8 + R();
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 10); g.stroke();
      }
      return { map: mkT(c, true), bumpMap: mkT(b, false), roughnessMap: mkT(r, false) };
    };

    const ithT = buildMetal('#aeb6c2', 'rgba(42,50,64,0.14)', 'rgba(232,240,252,0.10)', 301);
    const pearlT = buildMetal('#c8c0ad', 'rgba(84,72,54,0.16)', 'rgba(246,240,224,0.10)', 307);
    const slaaT = buildMetal('#2a1026', 'rgba(10,2,12,0.28)', 'rgba(128,42,110,0.18)', 313);
    const roseT = buildMetal('#bc7d62', 'rgba(66,28,22,0.22)', 'rgba(246,198,176,0.14)', 319);

    // Subtle filigree grain lines on pearlWood (rich antique ivory-oak, NOT bleached white plastic!)
    {
      const c = mkC(W, Hh), g = c.getContext('2d'), b = mkC(W, Hh), bg = b.getContext('2d'), R = rng(331);
      g.fillStyle = '#9b8b72'; g.fillRect(0, 0, W, Hh); bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 160; i++) {
        const x = R() * W, y = R() * Hh, rad = 18 + R() * 52;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, R() < 0.55 ? 'rgba(42,32,20,0.22)' : 'rgba(218,204,174,0.12)');
        gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let y = 0; y < Hh; y += 32) {
        g.fillStyle = 'rgba(44,32,18,0.42)'; g.fillRect(0, y, W, 3);
        bg.fillStyle = '#383838'; bg.fillRect(0, y, W, 4);
      }
      for (let y = 0; y < Hh; y += 6) {
        g.strokeStyle = R() < 0.5 ? 'rgba(62,48,30,0.20)' : 'rgba(220,206,178,0.10)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + (R() - 0.5) * 14, 340, y + (R() - 0.5) * 14, W, y); g.stroke();
        bg.strokeStyle = 'rgba(104,104,104,0.25)'; bg.beginPath(); bg.moveTo(0, y); bg.lineTo(W, y); bg.stroke();
      }
      pearlT.map = mkT(c, true); pearlT.bumpMap = mkT(b, false);
    }

    // Banner helper
    const makeBanner = (drawFn, seed) => {
      const c = mkC(256, 512), g = c.getContext('2d'), R = rng(seed);
      drawFn(g, 256, 512, R);
      for (let y = 0; y < 512; y += 3) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, y, 256, 1); }
      return new THREE.MeshStandardMaterial({ map: mkT(c, true), roughness: 0.78, metalness: 0.06, side: THREE.DoubleSide });
    };

    const heBanner = makeBanner((g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#0f305a'); gr.addColorStop(0.55, '#1c4f8a'); gr.addColorStop(1, '#0b2240');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d4b054'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = '#e8dfc6';
      g.beginPath(); g.moveTo(w / 2, 70); g.lineTo(w - 50, 200); g.lineTo(w / 2, 330); g.lineTo(50, 200); g.closePath(); g.fill();
      g.strokeStyle = '#d4b054'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#1c4f8a'; g.beginPath(); g.arc(w / 2, 200, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8c45e'; g.beginPath(); g.moveTo(w / 2, 160); g.lineTo(w / 2 + 18, 224); g.lineTo(w / 2 - 18, 224); g.closePath(); g.fill();
    }, 401);

    const deBanner = makeBanner((g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#2a0826'); gr.addColorStop(0.5, '#5e0f20'); gr.addColorStop(1, '#120512');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#a88446'; g.lineWidth = 10; g.strokeRect(16, 16, w - 32, h - 32);
      g.fillStyle = '#c8c8d4';
      g.beginPath(); g.moveTo(w / 2, 85); g.lineTo(w - 52, 250); g.lineTo(w / 2, 365); g.lineTo(52, 250); g.closePath(); g.fill();
      g.fillStyle = '#5e0f20'; g.beginPath(); g.arc(w / 2, 232, 26, 0, Math.PI * 2); g.fill();
    }, 409);

    const slaaBanner = makeBanner((g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#2c0a38'); gr.addColorStop(0.5, '#7a1f62'); gr.addColorStop(1, '#1f0624');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d89b78'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28);
      g.strokeStyle = '#f2c8aa'; g.lineWidth = 10;
      g.beginPath(); g.arc(w / 2, 210, 62, 0.35, Math.PI * 1.65); g.stroke();
      g.beginPath(); g.moveTo(w / 2, 95); g.lineTo(w / 2, 355); g.stroke();
    }, 419);

    const chaosBanner = makeBanner((g, w, h, R) => {
      g.fillStyle = '#1d1212'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = R() < 0.6 ? 'rgba(110,18,12,0.28)' : 'rgba(0,0,0,0.34)';
        g.fillRect(R() * w, R() * h, 10 + R() * 28, 10 + R() * 34);
      }
      g.strokeStyle = '#c48f3c'; g.lineWidth = 10;
      g.beginPath(); g.arc(w / 2, 220, 44, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 32, 220 + Math.sin(a) * 32); g.lineTo(w / 2 + Math.cos(a) * 96, 220 + Math.sin(a) * 96); g.stroke();
      }
    }, 421);

    const gobChecker = makeBanner((g, w, h, R) => {
      const sq = 32;
      for (let y = 0; y < h; y += sq) for (let x = 0; x < w; x += sq) {
        const alt = ((x / sq) + (y / sq)) % 2 === 0;
        g.fillStyle = alt ? '#2e4a1e' : '#8c6d28';
        g.fillRect(x, y, sq, sq);
      }
      for (let i = 0; i < 200; i++) {
        g.fillStyle = 'rgba(20,14,8,0.25)'; g.fillRect(R() * w, R() * h, 6 + R() * 24, 6 + R() * 22);
      }
      g.strokeStyle = '#1d140c'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16);
    }, 433);

    const sailTex = (() => {
      const c = mkC(256, 256), g = c.getContext('2d'), R = rng(443);
      g.fillStyle = '#b8aa90'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = R() < 0.55 ? 'rgba(54,42,26,0.14)' : 'rgba(232,222,198,0.10)';
        g.beginPath(); g.arc(R() * 256, R() * 256, 10 + R() * 24, 0, Math.PI * 2); g.fill();
      }
      for (let y = 0; y < 256; y += 10) {
        g.strokeStyle = 'rgba(72,58,38,0.20)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
      }
      g.strokeStyle = '#143866'; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240);
      g.strokeStyle = '#c49838'; g.lineWidth = 8; g.strokeRect(22, 22, 212, 212);
      // High Elf Phoenix/Sunburst crest
      g.fillStyle = '#143866'; g.beginPath(); g.arc(128, 128, 48, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#d4aa48'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#e0b84c';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath(); g.moveTo(128 + Math.cos(a - 0.14) * 20, 128 + Math.sin(a - 0.14) * 20);
        g.lineTo(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44);
        g.lineTo(128 + Math.cos(a + 0.14) * 20, 128 + Math.sin(a + 0.14) * 20);
        g.closePath(); g.fill();
      }
      return new THREE.MeshStandardMaterial({ map: mkT(c, true), roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide });
    })();

    extraCache = {
      ithilmar: new THREE.MeshStandardMaterial({ map: ithT.map, bumpMap: ithT.bumpMap, bumpScale: 0.008, roughnessMap: ithT.roughnessMap, metalness: 0.72, roughness: 0.34 }),
      pearlWood: new THREE.MeshStandardMaterial({ map: pearlT.map, bumpMap: pearlT.bumpMap, bumpScale: 0.014, metalness: 0.08, roughness: 0.56 }),
      deSteel: new THREE.MeshStandardMaterial({ map: buildMetal('#565b6e', 'rgba(18,16,28,0.28)', 'rgba(195,205,230,0.16)', 355).map, bumpMap: ithT.bumpMap, bumpScale: 0.012, roughnessMap: ithT.roughnessMap, metalness: 0.66, roughness: 0.42 }),
      slaaLacquer: new THREE.MeshStandardMaterial({ map: slaaT.map, bumpMap: slaaT.bumpMap, bumpScale: 0.010, roughnessMap: slaaT.roughnessMap, metalness: 0.42, roughness: 0.34 }),
      roseGold: new THREE.MeshStandardMaterial({ map: roseT.map, bumpMap: roseT.bumpMap, bumpScale: 0.009, roughnessMap: roseT.roughnessMap, metalness: 0.76, roughness: 0.36 }),
      slaaGlow: new THREE.MeshStandardMaterial({ color: 0xc248d8, emissive: 0x8e1aa8, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.1 }),
      heBanner, deBanner, slaaBanner, chaosBanner, gobChecker, sailTex,
      fur: (() => {
        const c = mkC(256, 256), g = c.getContext('2d'), b = mkC(256, 256), bg = b.getContext('2d'), R = rng(461);
        g.fillStyle = '#332318'; g.fillRect(0, 0, 256, 256); bg.fillStyle = '#686868'; bg.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 1400; i++) {
          const x = R() * 256, y = R() * 256, len = 10 + R() * 22;
          g.strokeStyle = R() < 0.45 ? 'rgba(18,12,8,0.62)' : R() < 0.82 ? 'rgba(92,66,44,0.48)' : 'rgba(136,108,78,0.34)';
          g.lineWidth = 1.4 + R() * 2.0;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - 0.5) * 8, y + len * 0.5, x + (R() - 0.5) * 10, y + len); g.stroke();
          bg.strokeStyle = R() < 0.5 ? '#303030' : '#b8b8b8'; bg.lineWidth = 1.6;
          bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + (R() - 0.5) * 6, y + len); bg.stroke();
        }
        return new THREE.MeshStandardMaterial({ map: mkT(c, true), bumpMap: mkT(b, false), bumpScale: 0.045, roughness: 0.96, metalness: 0.0 });
      })(),
      patchGreen: new THREE.MeshStandardMaterial({ map: buildMetal('#3f582c', 'rgba(14,22,8,0.30)', 'rgba(140,168,90,0.16)', 373).map, bumpMap: ithT.bumpMap, bumpScale: 0.02, roughness: 0.86, metalness: 0.14 }),
    };
    return extraCache;
  }

  // Geometry helpers
  function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m); return m;
  }
  function addBevelBox(parent, w, h, d, bevel, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, uvScale = 0.55) {
    const bw = Math.max(0.02, w - bevel * 2), bh = Math.max(0.02, h - bevel * 2), bd = Math.max(0.02, d - bevel * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-bw / 2, -bh / 2); sh.lineTo(bw / 2, -bh / 2); sh.lineTo(bw / 2, bh / 2); sh.lineTo(-bw / 2, bh / 2); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: bd, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
    geo.translate(0, 0, -bd / 2); H.normalizeBoxUV(geo, uvScale);
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m); return m;
  }
  function addCyl(parent, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m); return m;
  }
  function addRing(parent, r, tube, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 24) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, seg), mat);
    m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m); return m;
  }
  function addScytheBlade(parent, mat, len, w, x, y, z, rx = 0, ry = 0, rz = 0) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -w * 0.45);
    sh.quadraticCurveTo(len * 0.55, -w * 0.25, len, w * 0.52);
    sh.quadraticCurveTo(len * 0.48, w * 0.12, 0, w * 0.42);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    g.translate(0, 0, -0.0125); H.normalizeBoxUV(g, 1.2);
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    parent.add(m); return m;
  }
  function addExtrudedHull(parent, pts2D, height, bevel, mat, y = 0) {
    const sh = new THREE.Shape();
    pts2D.forEach(([px, pz], i) => i ? sh.lineTo(px, pz) : sh.moveTo(px, pz));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: height, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); H.normalizeBoxUV(g, 0.55);
    const m = new THREE.Mesh(g, mat); m.position.y = y;
    parent.add(m); return m;
  }
  function addCurvedSail(parent, w, h, curveDepth, mat, x, y, z, ry = 0) {
    const g = new THREE.PlaneGeometry(w, h, 14, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i) / (w / 2), py = p.getY(i) / (h / 2);
      p.setZ(i, Math.cos(py * Math.PI * 0.5) * (0.4 + 0.6 * Math.cos(px * Math.PI * 0.45)) * curveDepth);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry;
    parent.add(m); return m;
  }

  // ===== 1. High Elf — Lothern Skycutter =====
  function buildLothernSkycutter() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    // Sculpted swirling wind-mist vortex ribbons under hovering Skycutter (no spilled white pebbles!)
    const windMat = new THREE.MeshStandardMaterial({ color: 0x627c98, emissive: 0x162b42, emissiveIntensity: 0.22, roughness: 0.78, metalness: 0.12, transparent: true, opacity: 0.62 });
    const swirlG = new THREE.Group(); root.add(swirlG);
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * Math.PI * 2;
      const pts = [];
      for (let s = 0; s <= 10; s++) {
        const u = s / 10, ang = a0 + u * 2.2, rr = 0.88 - u * 0.42;
        pts.push([Math.cos(ang) * rr, 0.06 + u * 0.68, Math.sin(ang) * rr * 1.15]);
      }
      H.addTube(swirlG, pts, 0.055 * (1 - i * 0.06), windMat, 20);
    }
    addRing(root, 0.92, 0.028, M.gold, 0, 0.05, 0, Math.PI / 2, 0, 0, 32);
    addRing(root, 0.56, 0.020, E.ithilmar, 0, 0.08, 0, Math.PI / 2, 0, 0, 28);

    const ship = new THREE.Group(); ship.position.y = 0.85; root.add(ship);
    // Sleek tapered elven skiff hull
    addExtrudedHull(ship, [
      [0, 1.48], [0.34, 0.95], [0.56, 0.15], [0.50, -0.82], [0.24, -1.28],
      [-0.24, -1.28], [-0.50, -0.82], [-0.56, 0.15], [-0.34, 0.95],
    ], 0.32, 0.035, E.pearlWood, 0);
    // Upper gilded gunwale rails
    for (const sx of [-1, 1]) {
      H.addTube(ship, [[sx * 0.04, 0.42, 1.52], [sx * 0.40, 0.46, 0.88], [sx * 0.60, 0.42, 0.10], [sx * 0.52, 0.52, -0.86], [sx * 0.22, 0.62, -1.28]], 0.032, M.gold, 24);
      // Swept swan-wing stabilizers
      addScytheBlade(ship, E.ithilmar, 0.92, 0.42, sx * 0.52, 0.24, -0.15, Math.PI / 2 - 0.12, sx > 0 ? -0.18 : Math.PI + 0.18, 0.12 * sx);
      addScytheBlade(ship, M.gold, 0.68, 0.14, sx * 0.54, 0.28, -0.05, Math.PI / 2 - 0.10, sx > 0 ? -0.22 : Math.PI + 0.22, 0.12 * sx);
      // Side heraldic blue shields
      addCyl(ship, 0.17, 0.17, 0.03, 12, M.blueCloth, sx * 0.58, 0.22, 0.15, 0, 0, Math.PI / 2);
      addRing(ship, 0.17, 0.018, M.gold, sx * 0.595, 0.22, 0.15, 0, Math.PI / 2, 0, 16);
    }
    // Eagle-head golden prow figurehead + forward twin yoke spars
    H.addTube(ship, [[0, 0.22, 1.38], [0, 0.56, 1.72], [0, 0.66, 1.88]], 0.068, M.gold, 14);
    addCyl(ship, 0.01, 0.055, 0.22, 8, E.ithilmar, 0, 0.66, 1.98, Math.PI / 2 + 0.2, 0, 0);
    // Eagle-Eye Bolt Thrower nose swivel
    addCyl(ship, 0.055, 0.075, 0.24, 10, M.gold, 0, 0.46, 0.92);
    const bt = new THREE.Group(); bt.position.set(0, 0.62, 0.92); ship.add(bt);
    addBevelBox(bt, 0.10, 0.08, 0.72, 0.01, E.ithilmar, 0, 0, 0.12);
    H.addTube(bt, [[-0.44, 0.02, 0.34], [0, 0.03, 0.44], [0.44, 0.02, 0.34]], 0.022, M.gold, 14);
    H.addTube(bt, [[-0.44, 0.02, 0.34], [0, 0.02, -0.10], [0.44, 0.02, 0.34]], 0.010, M.rope, 8);
    // Swept arched mast + billowing Ulthuan canvas sail + rear pennant
    H.addTube(ship, [[0, 0.28, -0.25], [0, 1.25, -0.45], [0, 2.08, -0.18]], 0.036, M.gold, 16);
    H.addTube(ship, [[-0.86, 1.80, -0.16], [0, 1.94, -0.02], [0.86, 1.80, -0.16]], 0.022, E.ithilmar, 16);
    addCurvedSail(ship, 1.56, 1.05, 0.28, E.sailTex, 0, 1.38, -0.06, 0);
    H.addTube(ship, [[0, 1.94, -0.20], [0, 2.48, -0.44]], 0.018, M.gold, 8);
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.68), E.heBanner);
    pen.position.set(0, 2.26, -0.60); pen.rotation.y = Math.PI / 2; ship.add(pen);
    // Rigging lines
    for (const sx of [-1, 1]) {
      H.addTube(ship, [[sx * 0.80, 1.78, -0.16], [sx * 0.48, 0.42, -0.78]], 0.010, M.rope, 6);
      H.addTube(ship, [[sx * 0.80, 1.78, -0.16], [sx * 0.36, 0.44, 0.88]], 0.010, M.rope, 6);
    }

    const anim = (t) => {
      ship.position.y = 0.88 + Math.sin(t * 1.9) * 0.09;
      ship.rotation.z = Math.sin(t * 1.3) * 0.035;
      swirlG.rotation.y = t * 0.65;
      pen.rotation.y = Math.PI / 2 + Math.sin(t * 3.8) * 0.16;
    };
    return { root: H.enableShadow(root), anim, height: 3.3, radius: 1.55, centerY: 1.55, snapDist: 6.4, snapYaw: 0.72, snapPitch: 0.20 };
  }

  // ===== 2. High Elf — Tiranoc Chariot =====
  function buildTiranocChariot() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    // Heavy gilded axle & twin graceful spoked wheels
    addCyl(root, 0.055, 0.055, 1.78, 12, M.gold, 0, 0.46, -0.18, 0, 0, Math.PI / 2);
    const wheels = [];
    for (const sx of [-1, 1]) {
      const wh = H.makeSpokedWheel(M, 0.46, 0.085, 10);
      wh.position.set(sx * 0.84, 0.46, -0.18); root.add(wh); wheels.push(wh);
      addRing(root, 0.46, 0.022, E.ithilmar, sx * 0.84, 0.46, -0.18, 0, Math.PI / 2, 0, 28);
      addCyl(root, 0.08, 0.03, 0.22, 8, M.gold, sx * 0.96, 0.46, -0.18, 0, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    // Curved pearl-ivory platform deck matching horseshoe arc (zero boxy front overhang!)
    addExtrudedHull(root, [
      [0, 0.72], [0.42, 0.56], [0.64, 0.24], [0.68, -0.22], [0.56, -0.78],
      [-0.56, -0.78], [-0.68, -0.22], [-0.64, 0.24], [-0.42, 0.56],
    ], 0.15, 0.025, E.pearlWood, 0.44);
    addExtrudedHull(root, [
      [0, 0.62], [0.34, 0.46], [0.54, 0.18], [0.56, -0.22], [0.46, -0.68],
      [-0.46, -0.68], [-0.56, -0.22], [-0.54, 0.18], [-0.34, 0.46],
    ], 0.04, 0.01, M.wood, 0.58);
    // Open-back curved Tiranoc war-chariot apron (horseshoe arc, NOT a closed striped drum!)
    const arcPts = [];
    for (let i = -5; i <= 5; i++) {
      const a = (i / 5) * (Math.PI * 0.60); // open rear!
      const px = Math.sin(a) * 0.64, pz = -0.08 + Math.cos(a) * 0.68;
      arcPts.push([px, 1.18 - Math.abs(i) * 0.03, pz]);
      if (i < 5) {
        const a2 = ((i + 0.5) / 5) * (Math.PI * 0.60);
        const h = 0.66 - Math.abs(i + 0.5) * 0.03;
        addBevelBox(root, 0.28, h, 0.07, 0.015, E.pearlWood, Math.sin(a2) * 0.63, 0.58 + h / 2, -0.08 + Math.cos(a2) * 0.66, 0.06, a2, 0);
      }
    }
    // Swept golden upper gunwale rail + lower trim band
    H.addTube(root, arcPts, 0.036, M.gold, 24);
    H.addTube(root, arcPts.map(([x, y, z]) => [x * 1.03, 0.62, z * 1.02]), 0.028, M.blueCloth, 24);
    // Embossed sapphire-and-gold oval shields on flanks & sculpted corner finials
    for (const sx of [-1, 1]) {
      addCyl(root, 0.22, 0.22, 0.035, 16, M.blueCloth, sx * 0.66, 0.90, -0.08, 0, 0, Math.PI / 2);
      addRing(root, 0.22, 0.022, M.gold, sx * 0.68, 0.90, -0.08, 0, Math.PI / 2, 0, 18);
      addCyl(root, 0.055, 0.075, 0.16, 8, M.gold, sx * 0.62, 1.10, -0.26);
      // Curved bronze undercarriage brace
      H.addTube(root, [[sx * 0.44, 0.46, -0.18], [sx * 0.40, 0.48, 0.42], [0, 0.46, 0.92]], 0.028, M.gold, 12);
    }
    // Front golden eagle crest shield
    addCyl(root, 0.26, 0.26, 0.04, 16, M.blueCloth, 0, 0.92, 0.64, Math.PI / 2, 0, 0);
    addRing(root, 0.26, 0.024, M.gold, 0, 0.92, 0.66, 0, 0, 0, 20);
    addCyl(root, 0.015, 0.075, 0.22, 8, E.ithilmar, 0, 0.92, 0.72, Math.PI / 2, 0, 0);
    // Quiver rack of elven spears + dragon banner
    for (const sx of [-0.52, 0.52]) {
      for (let j = 0; j < 2; j++) {
        addCyl(root, 0.015, 0.015, 1.35, 6, E.ithilmar, sx, 1.22, -0.32 - j * 0.16, -0.22, 0, sx > 0 ? -0.16 : 0.16);
      }
      addCyl(root, 0.04, 0.03, 0.28, 8, M.leather, sx, 0.92, -0.38);
    }
    // Twin draft-pole yoke sweeping forward
    H.addTube(root, [[0, 0.44, 0.40], [0, 0.46, 1.15], [0, 0.58, 1.80]], 0.042, E.pearlWood, 16);
    H.addTube(root, [[-0.56, 0.62, 1.66], [0, 0.64, 1.78], [0.56, 0.62, 1.66]], 0.030, M.gold, 14);
    for (const sx of [-0.42, 0.42]) addRing(root, 0.16, 0.02, M.leather, sx, 0.56, 1.70, Math.PI / 2 - 0.2, 0, 0, 16);
    // Rear standard pole + waving Ulthuan banner
    addCyl(root, 0.022, 0.028, 1.68, 8, M.gold, 0.0, 1.44, -0.78);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.88), E.heBanner);
    flag.position.set(0, 1.98, -1.04); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => { flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.4) * 0.14; };
    return { root: H.enableShadow(root), anim, height: 2.55, radius: 1.5, centerY: 1.05, snapDist: 5.8, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 3. Dark Elf — Scourgerunner Chariot =====
  function buildScourgerunnerChariot() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    addCyl(root, 0.06, 0.06, 1.94, 10, M.obsidian, 0, 0.46, -0.20, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) {
      const wh = H.makeSpokedWheel(M, 0.46, 0.09, 8);
      wh.position.set(sx * 0.88, 0.46, -0.20); root.add(wh);
      // Cruel serrated bronze wheel-scythes
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addScytheBlade(root, M.iron, 0.56, 0.14, sx * 0.94, 0.46, -0.20, a, sx > 0 ? 0.12 : Math.PI - 0.12, 0.18 * sx);
      }
      addCyl(root, 0.11, 0.02, 0.30, 6, M.obsidian, sx * 1.06, 0.46, -0.20, 0, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    // Sharp angular blued-steel & gilded Naggaroth wedge hull (reads crisply in shadow!)
    addExtrudedHull(root, [
      [0, 0.92], [0.58, 0.36], [0.70, -0.24], [0.50, -0.94], [-0.50, -0.94], [-0.70, -0.24], [-0.58, 0.36],
    ], 0.20, 0.028, E.deSteel, 0.44);
    for (const sx of [-1, 1]) {
      addBevelBox(root, 0.09, 0.72, 1.18, 0.018, E.deSteel, sx * 0.58, 0.92, -0.22, 0, sx * 0.12, sx * -0.14);
      // Bright brass gunwale edge rails & Naggaroth crimson flank shields
      H.addTube(root, [[sx * 0.66, 1.28, -0.78], [sx * 0.60, 1.26, 0.38], [0, 1.06, 0.84]], 0.028, M.brass, 16);
      addCyl(root, 0.20, 0.20, 0.036, 14, M.velvet, sx * 0.65, 0.88, -0.18, 0, 0, Math.PI / 2);
      addRing(root, 0.20, 0.020, M.brass, sx * 0.67, 0.88, -0.18, 0, Math.PI / 2, 0, 16);
      H.addBoltRow(root, [[sx * 0.64, 0.68, -0.62], [sx * 0.64, 0.68, -0.22], [sx * 0.64, 0.68, 0.18]], 0.028, M.gold);
      // Swept forward steel prow blades
      addScytheBlade(root, E.ithilmar, 0.78, 0.18, sx * 0.34, 0.62, 0.50, 0, Math.PI / 2 - sx * 0.30, 0.1);
    }
    // Swivel Ravager Harpoon Launcher raised higher with polished steel & brass trim
    addCyl(root, 0.075, 0.11, 0.62, 10, E.deSteel, 0, 0.94, 0.15);
    const harp = new THREE.Group(); harp.position.set(0, 1.28, 0.18); root.add(harp);
    addBevelBox(harp, 0.16, 0.12, 1.12, 0.018, E.deSteel, 0, 0, 0.15);
    H.addTube(harp, [[-0.64, 0.02, 0.44], [0, 0.04, 0.64], [0.64, 0.02, 0.44]], 0.032, M.gold, 16);
    H.addTube(harp, [[-0.64, 0.02, 0.44], [0, 0.02, -0.30], [0.64, 0.02, 0.44]], 0.013, M.rope, 8);
    // Barbed polished steel harpoon bolt
    addCyl(harp, 0.020, 0.026, 1.32, 8, E.ithilmar, 0, 0.08, 0.28, Math.PI / 2, 0, 0);
    addCyl(harp, 0.0, 0.078, 0.26, 4, E.ithilmar, 0, 0.08, 0.98, Math.PI / 2, 0, 0);
    // Twin chained yoke + dark crimson pennant
    H.addTube(root, [[0, 0.46, 0.65], [0, 0.48, 1.65]], 0.046, M.blackWood, 12);
    H.addTube(root, [[-0.52, 0.56, 1.56], [0, 0.58, 1.66], [0.52, 0.56, 1.56]], 0.032, M.obsidian, 12);
    H.addChain(root, [-0.52, 0.56, 1.52], [-0.45, 0.62, 0.42], 9, 0.032, M.iron);
    H.addChain(root, [0.52, 0.56, 1.52], [0.45, 0.62, 0.42], 9, 0.032, M.iron);
    addCyl(root, 0.024, 0.032, 1.85, 6, M.obsidian, -0.40, 1.48, -0.78);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.92), E.deBanner);
    flag.position.set(-0.40, 2.02, -1.06); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => { flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.9) * 0.15; };
    return { root: H.enableShadow(root), anim, height: 2.6, radius: 1.6, centerY: 1.08, snapDist: 6.1, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 4. Warriors of Chaos — Gorebeast Chariot =====
  function buildGorebeastChariot() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    addCyl(root, 0.09, 0.09, 2.18, 12, M.darkIron, 0, 0.54, -0.18, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) {
      const wh = H.makeSpokedWheel(M, 0.54, 0.16, 8);
      wh.position.set(sx * 0.98, 0.54, -0.18); root.add(wh);
      addRing(root, 0.54, 0.038, M.obsidian, sx * 0.98, 0.54, -0.18, 0, Math.PI / 2, 0, 24);
      // Heavy scythe blade spikes
      addScytheBlade(root, M.iron, 0.68, 0.19, sx * 1.06, 0.54, -0.18, 0, sx > 0 ? 0 : Math.PI, 0);
      addCyl(root, 0.13, 0.02, 0.34, 6, M.brass, sx * 1.18, 0.54, -0.18, 0, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    // Brutal heavy riveted iron fortress-box body
    addBevelBox(root, 1.48, 0.22, 1.56, 0.03, M.obsidian, 0, 0.62, -0.18);
    addBevelBox(root, 1.44, 0.88, 0.14, 0.025, M.darkIron, 0, 1.08, 0.52);
    const brs = [];
    for (const sx of [-1, 1]) {
      addBevelBox(root, 0.14, 0.78, 1.38, 0.025, M.darkIron, sx * 0.68, 1.02, -0.16);
      H.addBoltRow(root, [[sx * 0.77, 0.78, -0.68], [sx * 0.77, 0.78, -0.18], [sx * 0.77, 0.78, 0.32], [sx * 0.77, 1.24, -0.68], [sx * 0.77, 1.24, -0.18], [sx * 0.77, 1.24, 0.32]], 0.028, M.brass);
      // Glowing iron skull-braziers on rear corners
      const br = H.makeBrazier(M, sx * 0.64, 1.40, -0.78);
      root.add(br.g); brs.push(...br.flames);
      // Massive spiked plow-horns forward
      addScytheBlade(root, M.brass, 0.78, 0.22, sx * 0.52, 0.72, 0.60, 0.12, Math.PI / 2 - sx * 0.28, 0);
    }
    // Heavy Chaos-star ramming shield on prow
    addBevelBox(root, 0.86, 0.68, 0.08, 0.02, M.brass, 0, 1.08, 0.62);
    addRing(root, 0.24, 0.026, M.obsidian, 0, 1.08, 0.67, 0, 0, 0, 18);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addCyl(root, 0.008, 0.032, 0.28, 4, M.obsidian, Math.cos(a) * 0.32, 1.08 + Math.sin(a) * 0.32, 0.67, 0, 0, a - Math.PI / 2);
    }
    // Chained heavy yoke beam
    H.addTube(root, [[0, 0.50, 0.52], [0, 0.48, 1.62]], 0.072, M.darkIron, 10);
    H.addTube(root, [[-0.64, 0.62, 1.54], [0, 0.64, 1.64], [0.64, 0.62, 1.54]], 0.052, M.brass, 12);
    H.addChain(root, [-0.60, 0.60, 1.48], [-0.58, 0.92, 0.56], 9, 0.036, M.iron);
    H.addChain(root, [0.60, 0.60, 1.48], [0.58, 0.92, 0.56], 9, 0.036, M.iron);
    // Tall Chaos war banner
    addCyl(root, 0.03, 0.042, 2.05, 8, M.darkIron, 0, 1.72, -0.78);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.08), E.chaosBanner);
    flag.position.set(0, 2.24, -1.10); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => {
      flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.1) * 0.12;
      brs.forEach((f, i) => { f.scale.y = 0.85 + Math.sin(t * 10 + i * 1.9) * 0.24; });
    };
    return { root: H.enableShadow(root), anim, height: 2.95, radius: 1.7, centerY: 1.25, snapDist: 6.4, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 5. Beastmen — Razorgor Chariot =====
  function buildRazorgorChariot() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    addCyl(root, 0.075, 0.08, 2.05, 8, M.wood, 0, 0.48, -0.18, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) {
      const wh = H.makeSpokedWheel(M, 0.48, 0.15, 7);
      wh.position.set(sx * 0.92, 0.48, -0.18); root.add(wh);
      // Crude jagged rust-iron wheel blades
      for (let i = 0; i < 2; i++) {
        addScytheBlade(root, M.darkRust, 0.52, 0.16, sx * 1.0, 0.48, -0.18, i * Math.PI, sx > 0 ? 0.12 : Math.PI - 0.12, 0.1);
      }
      // Lashings
      addRing(root, 0.11, 0.022, M.rope, sx * 0.74, 0.48, -0.18, 0, Math.PI / 2, 0, 12);
    }
    // Weathered timber plank floor + crooked stake palisade sides
    for (let i = 0; i < 6; i++) {
      addBevelBox(root, 0.22, 0.09, 1.46, 0.015, i % 2 ? M.wood : M.skavWood, -0.55 + i * 0.22, 0.56, -0.16, 0, 0, (i % 2 ? 0.02 : -0.02));
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        addCyl(root, 0.025, 0.055, 0.78 + (i % 2) * 0.18, 6, M.wood, sx * 0.62, 0.94, -0.68 + i * 0.30, (i - 2) * 0.06, 0, sx * -0.12);
      }
      // Fur-draped side railing
      addBevelBox(root, 0.12, 0.34, 1.24, 0.03, E.fur, sx * 0.60, 0.88, -0.14);
      H.addTube(root, [[sx * 0.60, 1.18, -0.78], [sx * 0.66, 1.12, 0.48]], 0.036, M.rope, 10);
    }
    // Heavy spiked log prow + sculpted horned beast-skull trophy (with carved eye sockets & jaw!)
    addBevelBox(root, 1.32, 0.62, 0.12, 0.02, M.skavWood, 0, 0.88, 0.50);
    const skullG = new THREE.Group(); skullG.position.set(0, 1.02, 0.62); root.add(skullG);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), M.bone);
    cranium.scale.set(0.95, 1.05, 0.88); skullG.add(cranium);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.18, 0.22), M.bone);
    snout.position.set(0, -0.14, 0.10); skullG.add(snout);
    const sockMat = new THREE.MeshStandardMaterial({ color: 0x160f0a, roughness: 1.0 });
    for (const sx of [-1, 1]) {
      const sock = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), sockMat);
      sock.position.set(sx * 0.09, 0.01, 0.16); skullG.add(sock);
      H.addTube(skullG, [[sx * 0.14, 0.12, 0.04], [sx * 0.44, 0.30, 0.18], [sx * 0.62, 0.52, 0.04]], 0.050, M.bone, 12);
      addCyl(root, 0.01, 0.045, 0.65, 5, M.darkRust, sx * 0.48, 0.68, 0.78, Math.PI / 2 - 0.12, 0, 0);
    }
    // Rough-hewn timber yoke & braided hemp ropes
    H.addTube(root, [[0, 0.50, 0.50], [0, 0.48, 1.58]], 0.062, M.wood, 10);
    H.addTube(root, [[-0.58, 0.56, 1.48], [0, 0.60, 1.58], [0.58, 0.56, 1.48]], 0.046, M.wood, 10);
    H.addTube(root, [[-0.52, 0.56, 1.45], [-0.46, 0.85, 0.55]], 0.022, M.rope, 6);
    H.addTube(root, [[0.52, 0.56, 1.45], [0.46, 0.85, 0.55]], 0.022, M.rope, 6);
    // Jagged Brayherd totem banner
    addCyl(root, 0.026, 0.042, 1.98, 6, M.wood, -0.36, 1.56, -0.74, 0, 0, 0.06);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.96), E.chaosBanner);
    flag.position.set(-0.38, 2.04, -1.04); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => { flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.5) * 0.14; };
    return { root: H.enableShadow(root), anim, height: 2.7, radius: 1.65, centerY: 1.15, snapDist: 6.2, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 6. Daemons of Slaanesh — Hellflayer of Slaanesh =====
  function buildHellflayer() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    // Forward spinning brass threshing scythe-roller drum!
    const roller = new THREE.Group(); roller.position.set(0, 0.42, 0.98); root.add(roller);
    addCyl(roller, 0.22, 0.22, 1.62, 14, E.slaaLacquer, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      for (const bx of [-0.55, -0.18, 0.18, 0.55]) {
        addScytheBlade(roller, E.roseGold, 0.34, 0.10, bx, Math.cos(a) * 0.20, Math.sin(a) * 0.20, a, Math.PI / 2, 0);
      }
    }
    for (const sx of [-1, 1]) {
      addBevelBox(root, 0.10, 0.16, 1.24, 0.02, E.roseGold, sx * 0.86, 0.44, 0.42);
      const wh = H.makeSpokedWheel(M, 0.46, 0.09, 9);
      wh.position.set(sx * 0.86, 0.46, -0.34); root.add(wh);
      addRing(root, 0.46, 0.024, E.roseGold, sx * 0.86, 0.46, -0.34, 0, Math.PI / 2, 0, 24);
      addScytheBlade(root, E.ithilmar, 0.58, 0.14, sx * 0.94, 0.46, -0.34, 0, sx > 0 ? 0.1 : Math.PI - 0.1, 0);
    }
    // Decadent lacquered plum-obsidian crescent chassis
    addExtrudedHull(root, [
      [0, 0.72], [0.68, 0.42], [0.76, -0.30], [0.50, -0.96], [-0.50, -0.96], [-0.76, -0.30], [-0.68, 0.42],
    ], 0.20, 0.03, E.slaaLacquer, 0.46);
    // Filigree rose-gold ribs & violet daemon rune core
    for (const sx of [-1, 1]) {
      H.addTube(root, [[sx * 0.68, 0.66, 0.40], [sx * 0.74, 1.26, -0.10], [sx * 0.46, 1.04, -0.92]], 0.034, E.roseGold, 16);
      H.addTube(root, [[sx * 0.46, 1.04, -0.92], [0, 1.56, -0.78]], 0.032, E.roseGold, 14);
    }
    // Arcane gyro-censer cage instead of bare crystal octahedron
    const cage = new THREE.Group(); cage.position.set(0, 1.14, -0.35); root.add(cage);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), E.slaaGlow); cage.add(core);
    const rA = addRing(cage, 0.28, 0.024, E.roseGold, 0, 0, 0, 0.4, 0, 0, 24);
    const rB = addRing(cage, 0.22, 0.020, M.gold, 0, 0, 0, Math.PI / 2, 0.4, 0, 22);
    // Tall Slaanesh banner
    addCyl(root, 0.022, 0.032, 1.85, 8, E.roseGold, 0, 1.62, -0.82);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.90), E.slaaBanner);
    flag.position.set(0, 2.08, -1.08); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => {
      roller.rotation.x = t * 2.2;
      rA.rotation.y = t * 1.4; rB.rotation.z = -t * 1.8;
      flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.6) * 0.14;
    };
    return { root: H.enableShadow(root), anim, height: 2.7, radius: 1.65, centerY: 1.15, snapDist: 6.2, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 7. Daemons of Slaanesh — Exalted Seeker Chariot =====
  function buildExaltedSeekerChariot() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    // Twin counter-rotating wide scythe-rollers!
    const rollers = [];
    for (const [rz, ry] of [[1.18, 0.40], [0.42, 0.46]]) {
      const rG = new THREE.Group(); rG.position.set(0, ry, rz); root.add(rG); rollers.push(rG);
      addCyl(rG, 0.22, 0.22, 2.18, 16, E.slaaLacquer, 0, 0, 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        for (const bx of [-0.82, -0.40, 0, 0.40, 0.82]) {
          addScytheBlade(rG, E.roseGold, 0.36, 0.10, bx, Math.cos(a) * 0.20, Math.sin(a) * 0.20, a, Math.PI / 2, 0);
        }
      }
    }
    for (const sx of [-1, 1]) {
      addBevelBox(root, 0.12, 0.18, 2.38, 0.025, E.roseGold, sx * 1.14, 0.48, 0.06);
      const wh = H.makeSpokedWheel(M, 0.56, 0.13, 10);
      wh.position.set(sx * 1.18, 0.56, -0.58); root.add(wh);
      addRing(root, 0.56, 0.032, E.roseGold, sx * 1.18, 0.56, -0.58, 0, Math.PI / 2, 0, 26);
      addScytheBlade(root, E.ithilmar, 0.68, 0.16, sx * 1.26, 0.56, -0.58, 0, sx > 0 ? 0 : Math.PI, 0);
    }
    // Two-tier opulent Slaaneshi dais: velvet carpet + sculpted gilded throne steps + filigree rail (NO chunky hex pancake!)
    addExtrudedHull(root, [
      [0, 0.92], [0.98, 0.36], [1.06, -0.48], [0.76, -1.28], [-0.76, -1.28], [-1.06, -0.48], [-0.98, 0.36],
    ], 0.24, 0.035, E.slaaLacquer, 0.50);
    addCyl(root, 0.68, 0.78, 0.14, 24, M.velvet, 0, 0.80, -0.56);
    addRing(root, 0.74, 0.034, E.roseGold, 0, 0.86, -0.56, Math.PI / 2, 0, 0, 32);
    addCyl(root, 0.44, 0.56, 0.18, 20, E.slaaLacquer, 0, 0.94, -0.56);
    addRing(root, 0.50, 0.028, M.gold, 0, 1.02, -0.56, Math.PI / 2, 0, 0, 28);
    // Curved velvet rear side drapes
    for (const sx of [-1, 1]) {
      addBevelBox(root, 0.08, 0.48, 0.92, 0.02, M.velvet, sx * 0.96, 0.98, -0.58, 0, 0, sx * 0.16);
      H.addTube(root, [[sx * 0.98, 1.24, -1.04], [sx * 0.98, 1.22, -0.10]], 0.032, E.roseGold, 10);
    }
    // Grand lotus filigree arches & rotating Slaaneshi astrolabe censer
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      H.addTube(root, [[Math.cos(a) * 0.72, 0.86, -0.56 + Math.sin(a) * 0.64], [Math.cos(a) * 0.90, 1.88, -0.56 + Math.sin(a) * 0.74], [0, 2.42, -0.56]], 0.034, E.roseGold, 16);
    }
    const censer = new THREE.Group(); censer.position.set(0, 1.68, -0.56); root.add(censer);
    censer.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), E.slaaGlow));
    const cR1 = addRing(censer, 0.36, 0.026, E.roseGold, 0, 0, 0, 0.45, 0, 0, 28);
    const cR2 = addRing(censer, 0.28, 0.022, M.gold, 0, 0, 0, Math.PI / 2, 0.35, 0, 24);
    const glow = new THREE.PointLight(0xd44ee8, 0.55, 4.5); glow.position.set(0, 1.68, -0.56); root.add(glow);
    // Twin draped silk banners
    for (const sx of [-0.62, 0.62]) {
      addCyl(root, 0.024, 0.034, 2.05, 8, E.roseGold, sx, 1.72, -1.12);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.96), E.slaaBanner);
      fl.position.set(sx, 2.26, -1.38); fl.rotation.y = Math.PI / 2; root.add(fl);
    }
    const anim = (t) => {
      rollers[0].rotation.x = t * 2.4;
      rollers[1].rotation.x = -t * 2.0;
      cR1.rotation.y = t * 1.2; cR2.rotation.z = -t * 1.6;
      censer.position.y = 1.68 + Math.sin(t * 2.2) * 0.05;
      glow.intensity = 0.45 + Math.sin(t * 3.1) * 0.14;
    };
    return { root: H.enableShadow(root), anim, height: 2.95, radius: 1.95, centerY: 1.32, snapDist: 7.1, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 8. Orc & Goblin — Snotling Pump Wagon =====
  function buildSnotlingPumpWagon() {
    const M = H.mats(), E = extraMats(), root = new THREE.Group();
    // Mismatched cobbled wheels (front tiny spiked, rear huge wobbly!)
    const whF = [], whR = [];
    for (const sx of [-1, 1]) {
      const wf = H.makeSpokedWheel(M, 0.30, 0.12, 6);
      wf.position.set(sx * 0.66, 0.30, 0.68); root.add(wf); whF.push(wf);
      const wr = H.makeSpokedWheel(M, 0.46, 0.15, 8);
      wr.position.set(sx * 0.74, 0.46, -0.58); root.add(wr); whR.push(wr);
    }
    // Front spiked crushing roller log
    const log = new THREE.Group(); log.position.set(0, 0.26, 1.06); root.add(log);
    addCyl(log, 0.22, 0.22, 1.36, 10, M.skavWood, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      addCyl(log, 0.0, 0.04, 0.18, 4, M.darkRust, -0.54 + (i % 7) * 0.18, Math.cos(a) * 0.26, Math.sin(a) * 0.26, a, 0, 0);
    }
    // Crooked scrap-plank cart frame with iron patch straps
    addBevelBox(root, 1.18, 0.14, 1.62, 0.015, M.wood, 0, 0.48, 0.02, 0.05, 0, 0);
    for (const sx of [-1, 1]) {
      addBevelBox(root, 0.10, 0.62, 1.48, 0.015, sx > 0 ? M.skavWood : M.wood, sx * 0.56, 0.80, 0.0, 0.05, sx * 0.03, sx * -0.05);
      addBevelBox(root, 0.14, 0.24, 0.56, 0.012, sx > 0 ? E.patchGreen : M.darkRust, sx * 0.59, 0.84, 0.18, 0.04, 0, sx * 0.08);
      addBevelBox(root, 0.10, 0.14, 0.68, 0.01, M.darkIron, sx * 0.62, 0.40, 0.86, 0.24, 0, 0);
      H.addBoltRow(root, [[sx * 0.63, 0.92, -0.35], [sx * 0.63, 0.92, 0.18], [sx * 0.63, 0.66, 0.35]], 0.024, M.brass);
    }
    addBevelBox(root, 1.18, 0.52, 0.10, 0.015, M.skavWood, 0, 0.72, 0.76);
    addBevelBox(root, 0.56, 0.26, 0.06, 0.01, E.patchGreen, -0.22, 0.76, 0.82, 0, 0, 0.12);
    addBevelBox(root, 1.14, 0.48, 0.10, 0.015, M.wood, 0, 0.80, -0.74);
    // Iconic rocking hand-pump beam & upright fulcrum!
    addBevelBox(root, 0.16, 0.92, 0.16, 0.015, M.darkIron, 0, 1.00, 0.05);
    const pump = new THREE.Group(); pump.position.set(0, 1.42, 0.05); root.add(pump);
    addBevelBox(pump, 0.14, 0.12, 1.24, 0.015, M.wood, 0, 0, 0);
    for (const sz of [-0.56, 0.56]) {
      addCyl(pump, 0.032, 0.032, 0.58, 8, M.darkRust, 0, 0, sz, 0, 0, Math.PI / 2);
    }
    // Crooked patched checkerboard sail/banner mast
    addCyl(root, 0.032, 0.045, 1.72, 6, M.skavWood, 0.36, 1.46, -0.56, -0.06, 0, -0.10);
    addCyl(root, 0.022, 0.024, 0.78, 6, M.wood, 0.34, 2.08, -0.58, 0, 0, Math.PI / 2 - 0.12);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.86), E.gobChecker);
    sail.position.set(0.32, 1.72, -0.64); sail.rotation.y = Math.PI * 0.12; root.add(sail);
    const anim = (t) => {
      pump.rotation.x = Math.sin(t * 4.6) * 0.28;
      log.rotation.x = t * 1.9;
      whF.forEach((w) => (w.rotation.x = t * 2.4));
      whR.forEach((w) => (w.rotation.x = t * 1.55));
    };
    return { root: H.enableShadow(root), anim, height: 2.45, radius: 1.45, centerY: 1.05, snapDist: 5.8, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ===== 9. Skaven — Ratling Gun Weapon Team =====
  function buildRatlingGun() {
    const M = H.mats(), root = new THREE.Group();
    // Iron-rimmed timber handcart chassis
    const wh = [];
    for (const sx of [-1, 1]) {
      const w = H.makeSpokedWheel(M, 0.32, 0.09, 8);
      w.position.set(sx * 0.48, 0.32, 0.05); root.add(w); wh.push(w);
    }
    addCyl(root, 0.045, 0.045, 1.06, 10, M.darkIron, 0, 0.32, 0.05, 0, 0, Math.PI / 2);
    addBevelBox(root, 0.68, 0.12, 0.96, 0.015, M.skavWood, 0, 0.42, -0.02);
    // Rear skid legs
    for (const sx of [-0.28, 0.28]) {
      addBevelBox(root, 0.08, 0.08, 0.74, 0.01, M.skavWood, sx, 0.22, -0.58, 0.48, 0, 0);
    }
    // Riveted brass gun shield
    addBevelBox(root, 0.76, 0.56, 0.06, 0.015, M.darkRust, 0, 0.72, 0.28, -0.18, 0, 0);
    H.addBoltRow(root, [[-0.28, 0.90, 0.30], [0, 0.92, 0.30], [0.28, 0.90, 0.30], [-0.28, 0.56, 0.34], [0.28, 0.56, 0.34]], 0.024, M.brass);
    // 6-barrel rotating lathe-turned bronze gatling cluster!
    const cluster = new THREE.Group(); cluster.position.set(0, 0.74, 0.24); root.add(cluster);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bG = new THREE.Group();
      bG.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.0);
      bG.rotation.x = Math.PI / 2;
      H.addLatheBarrel(bG, [[0.036, 0], [0.034, 0.45], [0.030, 0.88], [0.042, 0.96], [0.022, 1.02]], M.brass, M.darkIron, 10);
      cluster.add(bG);
    }
    for (const bz of [0.22, 0.58, 0.86]) {
      addRing(cluster, 0.125, 0.018, M.darkIron, 0, 0, bz, 0, 0, 0, 18);
    }
    // Brass breech housing & glowing warpstone ammo hopper + coiled power tube
    addBevelBox(root, 0.34, 0.32, 0.52, 0.02, M.darkIron, 0, 0.74, -0.06);
    addCyl(root, 0.11, 0.08, 0.36, 10, M.brass, 0.22, 0.96, -0.08);
    const warpCore = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.30, 10), M.warpstone);
    warpCore.position.set(0.22, 0.96, -0.08); root.add(warpCore);
    H.addTube(root, [[0.22, 1.12, -0.08], [0.34, 1.06, -0.34], [0.16, 0.76, -0.34]], 0.028, M.rope, 12);
    // Brass hand crank & rear wooden warp-ammo crate
    addCyl(root, 0.02, 0.02, 0.24, 6, M.brass, -0.26, 0.74, -0.14, 0, 0, Math.PI / 2);
    addBevelBox(root, 0.34, 0.26, 0.28, 0.015, M.skavWood, -0.12, 0.58, -0.46);
    const warpLight = new THREE.PointLight(0x30ff52, 0.42, 3.2); warpLight.position.set(0.22, 0.98, -0.08); root.add(warpLight);
    // Skaven banner flag
    addCyl(root, 0.018, 0.024, 1.24, 6, M.darkRust, -0.32, 1.02, -0.48);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.52), M.skavBanner);
    flag.position.set(-0.32, 1.36, -0.66); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => {
      cluster.rotation.z = t * 1.4;
      warpLight.intensity = 0.36 + Math.sin(t * 9.5) * 0.14;
      flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.8) * 0.12;
    };
    return { root: H.enableShadow(root), anim, height: 1.75, radius: 1.15, centerY: 0.72, snapDist: 4.5, snapYaw: 0.74, snapPitch: 0.22 };
  }

  MODELS3D.register({
    'lothern-skycutter': buildLothernSkycutter,
    'tiranoc-chariot': buildTiranocChariot,
    'scourgerunner-chariot': buildScourgerunnerChariot,
    'gorebeast-chariot': buildGorebeastChariot,
    'razorgor-chariot': buildRazorgorChariot,
    'hellflayer-of-slaanesh': buildHellflayer,
    'exalted-seeker-chariot-of-slaanesh': buildExaltedSeekerChariot,
    'snotling-pump-wagon': buildSnotlingPumpWagon,
    'weapon-team-ratling': buildRatlingGun,
  });
})();
