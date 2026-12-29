// ===== Studio-Grade Procedural Three.js 3D Models — Tier 1 (High-Detail PBR Overhaul) =====
// Uses MODELS3D.helpers().mats() directly — ALL surfaces carry 512px procedural PBR texture trios
// (map + bumpMap + roughnessMap) with crevice AO, grime, wear, wood grain, cracked ashlar & damask.
// Upgraded silhouettes with beveled plates (normalizeBoxUV), lathe-sculpted barrels, rivets,
// catenary chains, wrought iron straps, soot interiors, and animated smoke plumes.
//
// Registers 17 custom PBR rigs onto MODELS3D:
//   Artillery & Rockets: mortar, grudge-thrower, flame-cannon, bolt-thrower-dwarf,
//                        hobgoblin-bolt-thrower, fire-rain-rocket, deathshrieker-rocket-launcher,
//                        dreadquake-mortar, plagueclaw-catapult
//   Engines & Flyers:    gyrobomber, iron-daemon, gnoblar-scraplauncher, skull-cannon-of-khorne,
//                        corpse-cart
//   Altars & Coaches:    casket-of-souls, black-coach, mortis-engine

(function () {
  if (typeof MODELS3D === 'undefined' || !MODELS3D.register || !MODELS3D.helpers) return;
  const H = MODELS3D.helpers();

  function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  // Beveled miniature slab with world-scaled box UVs (eliminates harsh 90-deg toy block edges!)
  function addBevelBox(parent, w, h, d, bevel, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, uvScale = 0.55) {
    const bw = Math.max(0.02, w - bevel * 2);
    const bh = Math.max(0.02, h - bevel * 2);
    const bd = Math.max(0.02, d - bevel * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-bw / 2, -bh / 2);
    sh.lineTo(bw / 2, -bh / 2);
    sh.lineTo(bw / 2, bh / 2);
    sh.lineTo(-bw / 2, bh / 2);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: bd,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -bd / 2);
    H.normalizeBoxUV(geo, uvScale);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  function addCyl(parent, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  function addRing(parent, r, tube, mat, x, y, z, rx = 0, ry = 0, rz = 0, seg = 24) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, seg), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  function addSkull(parent, M, x, y, z, s = 1, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), M.bone);
    cr.scale.set(0.88, 1.0, 1.06); g.add(cr);
    addBevelBox(g, 0.12, 0.085, 0.11, 0.015, M.bone, 0, -0.068, 0.052, 0, 0, 0, 1.4);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), M.blackWood);
      eye.position.set(sx * 0.042, -0.01, 0.098); g.add(eye);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), M.bone);
      cheek.position.set(sx * 0.068, -0.042, 0.068); g.add(cheek);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.045, 4), M.blackWood);
    nose.position.set(0, -0.038, 0.106); g.add(nose);
    parent.add(g);
    return g;
  }

  function addRocket(parent, M, x, y, z, len, r, matBody, matTip, matBand, rx = -0.35, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.set(rx, ry, 0);
    const bG = new THREE.Group(); bG.rotation.x = Math.PI / 2; bG.position.z = -len * 0.5;
    H.addLatheBarrel(bG, [
      [r * 0.85, 0], [r, 0.05], [r, len * 0.42], [r * 1.12, len * 0.46],
      [r, len * 0.50], [r * 0.94, len * 0.94], [r * 1.06, len],
    ], matBody, null, 14);
    g.add(bG);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 1.18, len * 0.36, 12), matTip);
    tip.rotation.x = Math.PI / 2; tip.position.z = len * 0.68; g.add(tip);
    addRing(g, r * 1.04, r * 0.16, matBand || M.gold, 0, 0, len * 0.48, 0, 0, 0, 14);
    // Stabilizing tail fins
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const f = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 0.85, len * 0.28), matBand || M.iron);
      f.position.set(Math.sin(a) * r * 1.15, Math.cos(a) * r * 1.15, -len * 0.34);
      f.rotation.z = -a; g.add(f);
    }
    parent.add(g);
    return g;
  }

  // ==================== 1. EMPIRE MORTAR ====================
  function buildMortar() {
    const M = H.mats(), root = new THREE.Group();
    // Heavy iron-bound oak siege bed with beveled timber & corner iron brackets
    addBevelBox(root, 1.36, 0.22, 1.82, 0.028, M.wood, 0, 0.11, 0, 0, 0, 0, 0.5);
    addBevelBox(root, 1.24, 0.07, 1.66, 0.014, M.darkIron, 0, 0.23, 0, 0, 0, 0, 0.6);
    for (const sx of [-0.62, 0.62]) {
      addBevelBox(root, 0.15, 0.26, 1.88, 0.02, M.darkIron, sx, 0.13, 0);
      H.addBoltRow(root, [
        [sx + Math.sign(sx) * 0.078, 0.16, -0.74], [sx + Math.sign(sx) * 0.078, 0.16, -0.24],
        [sx + Math.sign(sx) * 0.078, 0.16, 0.24], [sx + Math.sign(sx) * 0.078, 0.16, 0.74],
      ], 0.024, M.brass);
      // Cheek brackets with stepped rear profile
      addBevelBox(root, 0.16, 0.44, 0.92, 0.022, M.wood, sx * 0.60, 0.43, 0.02);
      addBox(root, 0.18, 0.06, 0.96, M.brass, sx * 0.60, 0.65, 0.02);
      addCyl(root, 0.10, 0.10, 0.24, 12, M.darkIron, sx * 0.60, 0.58, 0.05, 0, 0, Math.PI / 2);
      addRing(root, 0.10, 0.02, M.brass, sx * 0.60 + Math.sign(sx) * 0.11, 0.58, 0.05, 0, Math.PI / 2, 0, 12);
    }
    // Elevating wooden quoin wedge & iron aiming bolt
    addBevelBox(root, 0.46, 0.14, 0.34, 0.015, M.wood, 0, 0.32, -0.44, 0.22, 0, 0);
    addBevelBox(root, 1.32, 0.09, 0.16, 0.014, M.brass, 0, 0.25, 0.88);
    // Towing rings on front cheeks
    addRing(root, 0.08, 0.02, M.darkIron, -0.44, 0.20, 0.96, 0.2, 0, 0, 12);
    addRing(root, 0.08, 0.02, M.darkIron, 0.44, 0.20, 0.96, 0.2, 0, 0, 12);
    // Lathe-sculpted wide-mouthed bronze/brass siege mortar barrel with astragal rings & cascabel
    const barrelG = new THREE.Group();
    barrelG.position.set(0, 0.58, 0.05); barrelG.rotation.x = -0.68;
    root.add(barrelG);
    H.addLatheBarrel(barrelG, [
      [0.0, -0.26], [0.09, -0.25], [0.10, -0.18], [0.06, -0.14],
      [0.24, -0.11], [0.33, 0.02], [0.36, 0.06], [0.33, 0.10],
      [0.34, 0.44], [0.38, 0.48], [0.35, 0.52], [0.37, 0.78],
      [0.42, 0.84], [0.40, 0.90], [0.30, 0.90], [0.27, 0.74], [0.0, 0.72],
    ], M.brass, null, 28);
    for (const [ry, rr] of [[0.06, 0.365], [0.48, 0.385], [0.84, 0.422]]) {
      addRing(barrelG, rr, 0.024, M.gold, 0, ry, 0, Math.PI / 2, 0, 0, 28);
    }
    // Soot-blackened recessed bore
    addCyl(barrelG, 0.275, 0.275, 0.05, 22, M.blackWood, 0, 0.80, 0);
    // Lifting dolphin loops on top of barrel
    for (const sx of [-0.14, 0.14]) {
      H.addTube(barrelG, [[sx, 0.32, 0.32], [sx, 0.46, 0.42], [sx, 0.60, 0.32]], 0.024, M.gold, 8);
    }
    // Stacked iron mortar shells + hooped powder barrel + rammer/swab
    for (const [bx, by, bz] of [[0.92, 0.14, 0.38], [0.92, 0.14, 0.02], [0.92, 0.33, 0.20]]) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), M.darkIron);
      ball.position.set(bx, by, bz); root.add(ball);
      addCyl(root, 0.032, 0.036, 0.06, 8, M.brass, bx, by + 0.13, bz);
    }
    addCyl(root, 0.19, 0.18, 0.42, 16, M.wood, -0.92, 0.21, -0.35);
    for (const hy of [0.09, 0.21, 0.34]) addRing(root, 0.192, 0.018, M.obsidian, -0.92, hy, -0.35, Math.PI / 2, 0, 0, 18);
    addCyl(root, 0.025, 0.025, 1.42, 8, M.wood, -0.84, 0.46, 0.44, 0.25, 0, 0.14);
    addCyl(root, 0.065, 0.065, 0.18, 10, M.rope, -0.92, 1.06, 0.60, 0.25, 0, 0.14);
    return { root: H.enableShadow(root), anim: () => {}, height: 1.5, radius: 1.45, centerY: 0.68, snapDist: 4.9, snapYaw: 0.72, snapPitch: 0.26 };
  }

  // ==================== 2. DWARF GRUDGE THROWER ====================
  function buildGrudgeThrower() {
    const M = H.mats(), root = new THREE.Group();
    for (const sx of [-0.56, 0.56]) {
      addBevelBox(root, 0.17, 0.21, 1.98, 0.02, M.wood, sx, 0.30, 0);
      addBevelBox(root, 0.16, 0.80, 0.20, 0.02, M.wood, sx, 0.72, 0.18, -0.18, 0, 0);
      addBevelBox(root, 0.15, 0.74, 0.17, 0.018, M.wood, sx, 0.68, -0.36, 0.35, 0, 0);
      // Forged iron corner gusset brackets with bolts
      addBevelBox(root, 0.20, 0.14, 0.26, 0.016, M.darkIron, sx, 0.40, 0.18);
      addBevelBox(root, 0.20, 0.14, 0.24, 0.016, M.brass, sx, 1.09, 0.10);
      H.addBoltRow(root, [
        [sx + Math.sign(sx) * 0.095, 0.30, -0.78], [sx + Math.sign(sx) * 0.095, 0.30, -0.26],
        [sx + Math.sign(sx) * 0.095, 0.30, 0.68],
      ], 0.024, M.gold);
      const wh = H.makeSpokedWheel(M, 0.35, 0.13, 8);
      wh.position.set(sx + Math.sign(sx) * 0.17, 0.35, 0.22); root.add(wh);
    }
    addBevelBox(root, 1.36, 0.19, 0.24, 0.02, M.wood, 0, 0.30, 0.78);
    addBevelBox(root, 1.36, 0.19, 0.24, 0.02, M.wood, 0, 0.30, -0.80);
    // Dwarven rune-plated iron & gold crossbar + bronze shield medallion
    addBevelBox(root, 1.32, 0.26, 0.16, 0.02, M.darkIron, 0, 0.99, 0.14);
    addBevelBox(root, 0.46, 0.28, 0.20, 0.02, M.gold, 0, 0.99, 0.18);
    addCyl(root, 0.11, 0.11, 0.06, 12, M.cathayShield, 0, 0.99, 0.28, Math.PI / 2, 0, 0);
    addRing(root, 0.11, 0.018, M.brass, 0, 0.99, 0.29, 0, 0, 0, 12);
    // Multi-coil dark hemp torsion rope skein + iron retaining straps + ratchet wheel
    for (let i = -3; i <= 3; i++) addRing(root, 0.135, 0.026, M.rope, i * 0.075, 0.42, 0.22, 0, Math.PI / 2, 0, 14);
    for (const sx of [-0.28, 0.28]) addRing(root, 0.155, 0.018, M.darkIron, sx, 0.42, 0.22, 0, Math.PI / 2, 0, 14);
    addCyl(root, 0.22, 0.22, 0.06, 12, M.darkIron, 0.66, 0.42, 0.22, 0, 0, Math.PI / 2);
    // Throwing arm + forged iron-banded sling cup + rune boulder (positive rotation raises -Z arm UP!)
    const arm = new THREE.Group();
    arm.position.set(0, 0.44, 0.20);
    arm.rotation.x = 0.52;
    root.add(arm);
    addBevelBox(arm, 0.15, 0.15, 1.58, 0.018, M.wood, 0, 0.08, -0.64);
    addBevelBox(arm, 0.18, 0.06, 0.64, 0.01, M.iron, 0, 0.15, -1.16);
    H.addBoltRow(arm, [[0, 0.19, -0.96], [0, 0.19, -1.16], [0, 0.19, -1.36]], 0.022, M.brass);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.18, 0.24, 14), M.darkIron);
    cup.position.set(0, 0.21, -1.34); arm.add(cup);
    addRing(arm, 0.29, 0.028, M.brass, 0, 0.31, -1.34, Math.PI / 2, 0, 0, 16);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 1), M.granite);
    rock.position.set(0, 0.35, -1.34); arm.add(rock);
    addRing(arm, 0.21, 0.022, M.gold, 0, 0.35, -1.34, 0.4, 0, 0.2, 14);
    // Iron tension chains from frame top to bed rear
    for (const sx of [-0.56, 0.56]) H.addChain(root, [sx, 0.98, 0.14], [sx, 0.36, -0.78], 8, 0.024, M.obsidian);
    const anim = (t) => { arm.rotation.x = 0.52 + Math.sin(t * 1.4) * 0.04; };
    return { root: H.enableShadow(root), anim, height: 1.5, radius: 1.48, centerY: 0.66, snapDist: 5.2, snapYaw: 0.72, snapPitch: 0.24 };
  }

  // ==================== 3. DWARF FLAME CANNON ====================
  function buildFlameCannon() {
    const M = H.mats(), root = new THREE.Group();
    addBevelBox(root, 0.92, 0.20, 1.50, 0.024, M.wood, 0, 0.34, -0.10);
    for (const sx of [-0.54, 0.54]) {
      const wh = H.makeSpokedWheel(M, 0.43, 0.15, 8);
      wh.position.set(sx, 0.43, 0.18); root.add(wh);
      addBevelBox(root, 0.13, 0.25, 1.54, 0.018, M.darkIron, sx * 0.76, 0.38, -0.12);
      H.addBoltRow(root, [[sx * 0.76 + Math.sign(sx) * 0.072, 0.42, -0.72], [sx * 0.76 + Math.sign(sx) * 0.072, 0.42, -0.22], [sx * 0.76 + Math.sign(sx) * 0.072, 0.42, 0.42]], 0.022, M.brass);
    }
    // Sculpted LatheGeometry flared copper-and-brass flame barrel + reinforcing rings
    const barrelG = new THREE.Group();
    barrelG.position.set(0, 0.63, 0.20); barrelG.rotation.x = 0.08;
    root.add(barrelG);
    const bWrap = new THREE.Group(); bWrap.rotation.x = Math.PI / 2;
    H.addLatheBarrel(bWrap, [
      [0.24, -0.12], [0.27, 0.06], [0.23, 0.16], [0.21, 0.54], [0.24, 0.58],
      [0.19, 0.88], [0.26, 1.02], [0.33, 1.18], [0.31, 1.24], [0.23, 1.22], [0.20, 0.96],
    ], M.copper, null, 24);
    barrelG.add(bWrap);
    for (const [bz, br] of [[0.06, 0.27], [0.58, 0.245], [1.18, 0.33]]) addRing(barrelG, br, 0.026, M.gold, 0, 0, bz, 0, 0, 0, 24);
    const maw = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), M.ember);
    maw.position.set(0, 0, 1.16); barrelG.add(maw);
    // Pilot flame igniter hood above muzzle
    H.addTube(barrelG, [[0, 0.28, 0.88], [0, 0.42, 1.12], [0, 0.32, 1.24]], 0.025, M.brass, 8);
    // Riveted rear pressure boiler cauldron with gauge dial & chimney smoke
    const boiler = new THREE.Mesh(new THREE.SphereGeometry(0.39, 20, 16), M.iron);
    boiler.position.set(0, 0.72, -0.52); root.add(boiler);
    addRing(root, 0.40, 0.036, M.brass, 0, 0.72, -0.52, Math.PI / 2, 0, 0, 24);
    addRing(root, 0.395, 0.026, M.brass, 0, 0.72, -0.52, 0, Math.PI / 2, 0, 24);
    addCyl(root, 0.085, 0.115, 0.46, 12, M.obsidian, 0, 1.20, -0.52);
    addRing(root, 0.105, 0.024, M.brass, 0, 1.42, -0.52, Math.PI / 2, 0, 0, 14);
    const chGlow = new THREE.Mesh(new THREE.CircleGeometry(0.068, 10), M.ember);
    chGlow.rotation.x = -Math.PI / 2; chGlow.position.set(0, 1.43, -0.52); root.add(chGlow);
    // Twin curved copper pressure feed pipes + valves
    for (const sx of [-1, 1]) {
      H.addTube(root, [[sx * 0.34, 0.76, -0.45], [sx * 0.48, 0.90, -0.04], [sx * 0.24, 0.72, 0.28]], 0.042, M.copper, 12);
      addRing(root, 0.07, 0.014, M.gold, sx * 0.48, 0.92, -0.04, 0, Math.PI / 2, 0, 10);
    }
    const puffs = H.addSmokePlume(root, M, 0, 1.46, -0.52, 3);
    const anim = (t) => {
      maw.material.emissiveIntensity = 0.75 + Math.sin(t * 9) * 0.2;
      puffs.forEach((p) => { p.position.y = p.userData.baseY + ((t * 0.55 + p.userData.ph) % 0.45); });
    };
    return { root: H.enableShadow(root), anim, height: 1.65, radius: 1.45, centerY: 0.72, snapDist: 5.0, snapYaw: 0.74, snapPitch: 0.22 };
  }

  // ==================== 4. DWARF & HOBGOBLIN BOLT THROWERS ====================
  function buildBoltThrower(isHobgoblin = false) {
    const M = H.mats(), root = new THREE.Group();
    const wood = isHobgoblin ? M.skavWood : M.wood;
    const metal = isHobgoblin ? M.darkRust : M.iron;
    const trim = isHobgoblin ? M.obsidian : M.gold;
    // Grounded heavy tripod legs angled firmly to y=0 with iron spade feet
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (isHobgoblin ? 0.4 : 0);
      const fx = Math.sin(a) * 0.70, fz = Math.cos(a) * 0.70;
      H.addTube(root, [[0, 0.56, 0], [fx, 0.045, fz]], 0.068, wood, 6);
      addBevelBox(root, 0.18, 0.065, 0.22, 0.012, metal, fx, 0.032, fz, 0, a, 0);
      // Cross brace collar mid-leg
      addRing(root, 0.085, 0.018, metal, fx * 0.5, 0.30, fz * 0.5, Math.PI / 2, 0, 0, 10);
    }
    addCyl(root, 0.18, 0.27, 0.56, 10, metal, 0, 0.42, 0);
    addRing(root, 0.22, 0.025, trim, 0, 0.64, 0, Math.PI / 2, 0, 0, 14);
    // Beveled riveted front mantlet shield
    addBevelBox(root, 0.62, 0.46, 0.075, 0.015, isHobgoblin ? M.darkIron : M.cathayShield, 0, 0.50, 0.38);
    if (!isHobgoblin) {
      addBevelBox(root, 0.66, 0.065, 0.095, 0.01, trim, 0, 0.70, 0.40);
      addCyl(root, 0.08, 0.08, 0.04, 12, M.gold, 0, 0.50, 0.43, Math.PI / 2, 0, 0);
      H.addBoltRow(root, [[-0.24, 0.60, 0.42], [0.24, 0.60, 0.42], [-0.24, 0.38, 0.42], [0.24, 0.38, 0.42]], 0.02, M.brass);
    }
    // Ballista stock, winch windlass, heavy composite prod arms & bowstring
    const top = new THREE.Group(); top.position.set(0, 0.74, 0); root.add(top);
    addBevelBox(top, 0.24, 0.17, 1.46, 0.02, wood, 0, 0, 0.10);
    addBevelBox(top, 0.28, 0.09, 0.30, 0.015, trim, 0, 0.02, 0.74);
    addCyl(top, 0.09, 0.09, 0.44, 10, M.rope, 0, -0.02, -0.52, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) {
      H.addTube(top, [[sx * 0.12, 0.02, 0.70], [sx * 0.58, 0.04, 0.62], [sx * 1.00, 0.05, 0.34]], 0.058, isHobgoblin ? metal : M.brass, 12);
      addCyl(top, 0.085, 0.085, 0.22, 8, M.rope, sx * 0.28, 0.03, 0.66, 0, 0, Math.PI / 2);
      H.addTube(top, [[sx * 0.98, 0.05, 0.34], [0, 0.07, -0.34]], 0.015, M.rope, 4);
      if (isHobgoblin) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.30, 6), M.iron);
        sp.rotation.x = Math.PI / 2; sp.position.set(sx * 0.58, 0.06, 0.86); top.add(sp);
      }
    }
    // Loaded iron-headed siege bolt with fletching
    addCyl(top, 0.028, 0.028, 1.44, 8, wood, 0, 0.105, 0.26, Math.PI / 2, 0, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.28, 4), isHobgoblin ? M.obsidian : M.iron);
    tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.105, 1.08); top.add(tip);
    for (const sx of [-1, 1]) addBox(top, 0.08, 0.016, 0.24, M.redCloth, sx * 0.04, 0.105, -0.34, 0, sx * 0.2, 0);
    if (isHobgoblin) addSkull(root, M, 0.30, 0.68, 0.46, 0.95, 0.25);
    return { root: H.enableShadow(root), anim: () => {}, height: 1.2, radius: 1.28, centerY: 0.56, snapDist: 4.5, snapYaw: 0.72, snapPitch: 0.26 };
  }

  // ==================== 5. GRAND CATHAY FIRE RAIN ROCKET ====================
  function buildFireRainRocket() {
    const M = H.mats(), root = new THREE.Group();
    for (const sx of [-0.64, 0.64]) {
      const wh = H.makeSpokedWheel(M, 0.55, 0.15, 10);
      wh.position.set(sx, 0.55, 0); root.add(wh);
      addBevelBox(root, 0.13, 0.19, 1.62, 0.018, M.wood, sx * 0.78, 0.55, -0.16);
      H.addBoltRow(root, [[sx * 0.78 + Math.sign(sx) * 0.07, 0.55, -0.82], [sx * 0.78 + Math.sign(sx) * 0.07, 0.55, 0.48]], 0.024, M.gold);
    }
    addBevelBox(root, 1.32, 0.19, 0.96, 0.022, M.wood, 0, 0.55, 0);
    addBevelBox(root, 1.36, 0.08, 1.00, 0.012, M.gold, 0, 0.65, 0);
    // Angled ornate beveled Cathay rocket rack holding 12 lathe-turned crimson-and-gold dragon rockets
    const rack = new THREE.Group();
    rack.position.set(0, 1.12, 0.04); rack.rotation.x = -0.34;
    root.add(rack);
    addBevelBox(rack, 1.22, 0.90, 0.80, 0.028, M.cathayShield, 0, 0, 0, 0, 0, 0, 0.24);
    addBevelBox(rack, 1.28, 0.09, 0.86, 0.016, M.gold, 0, 0.46, 0);
    addBevelBox(rack, 1.28, 0.09, 0.86, 0.016, M.gold, 0, -0.46, 0);
    // Curved Cathayan pagoda roof cap with upturned dragon eaves
    addBevelBox(rack, 1.44, 0.11, 1.00, 0.024, M.obsidian, 0, 0.56, 0);
    for (const sx of [-1, 1]) {
      H.addTube(rack, [[sx * 0.64, 0.56, 0.44], [sx * 0.84, 0.72, 0.54]], 0.028, M.gold, 8);
      H.addTube(rack, [[sx * 0.64, 0.56, -0.44], [sx * 0.84, 0.72, -0.54]], 0.028, M.gold, 8);
    }
    // 4×3 grid of protruding dragonfire rocket warheads with fins & brass collars
    for (let ry = 0; ry < 3; ry++) {
      for (let rx = 0; rx < 4; rx++) {
        addRocket(rack, M, -0.38 + rx * 0.253, -0.24 + ry * 0.24, 0.28, 0.74, 0.056, M.bombRed, M.gold, M.brass, 0);
      }
    }
    // Side brass elevation arcs
    for (const sx of [-0.66, 0.66]) addRing(root, 0.34, 0.024, M.gold, sx, 0.82, 0.04, 0, Math.PI / 2, 0, 14);
    addCyl(root, 0.024, 0.034, 1.56, 8, M.gold, 0.60, 1.28, -0.72);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.82, 2, 4), M.cathayBanner);
    flag.position.set(0.60, 1.66, -0.96); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => { flag.rotation.y = Math.PI / 2 + Math.sin(t * 2.5) * 0.12; };
    return { root: H.enableShadow(root), anim, height: 2.15, radius: 1.5, centerY: 0.98, snapDist: 5.4, snapYaw: 0.65, snapPitch: 0.20 };
  }

  // ==================== 6. CHAOS DWARF DEATHSHRIEKER ROCKET LAUNCHER ====================
  function buildDeathshrieker() {
    const M = H.mats(), root = new THREE.Group();
    for (const sx of [-0.64, 0.64]) {
      const wh = H.makeSpokedWheel(M, 0.53, 0.17, 8);
      wh.position.set(sx, 0.53, 0.08); root.add(wh);
      addBevelBox(root, 0.16, 0.24, 1.60, 0.02, M.darkIron, sx * 0.78, 0.53, -0.16);
      H.addBoltRow(root, [[sx * 0.78 + Math.sign(sx) * 0.086, 0.56, -0.78], [sx * 0.78 + Math.sign(sx) * 0.086, 0.56, 0.48]], 0.026, M.brass);
    }
    addBevelBox(root, 1.28, 0.26, 1.18, 0.028, M.obsidian, 0, 0.55, -0.05);
    // Barred glowing Hashut furnace core under launch rails
    const fCore = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.52), M.magma);
    fCore.position.set(0, 0.76, -0.18); root.add(fCore);
    for (let bx = -0.26; bx <= 0.27; bx += 0.13) addBox(root, 0.032, 0.38, 0.56, M.obsidian, bx, 0.76, -0.18);
    // Beveled obsidian launch cradle with 3 massive lathe-sculpted brass-finned rockets
    const cradle = new THREE.Group();
    cradle.position.set(0, 1.12, 0.08); cradle.rotation.x = -0.44;
    root.add(cradle);
    addBevelBox(cradle, 1.18, 0.18, 1.48, 0.024, M.obsidian, 0, -0.12, 0);
    for (const sx of [-0.46, 0, 0.46]) {
      addBevelBox(cradle, 0.09, 0.18, 1.42, 0.012, M.brass, sx, 0.0, 0);
      addRocket(cradle, M, sx, 0.23, 0.16, 1.24, 0.135, M.darkIron, M.brass, M.gold, 0);
      const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.30, 8), M.magma);
      exhaust.rotation.x = -Math.PI / 2; exhaust.position.set(sx, 0.23, -0.58); cradle.add(exhaust);
    }
    for (const sx of [-1, 1]) {
      H.addTube(cradle, [[sx * 0.60, 0.02, 0.40], [sx * 0.86, 0.26, 0.54], [sx * 0.76, 0.58, 0.64]], 0.048, M.gold, 10);
      H.addChain(root, [sx * 0.60, 0.96, -0.46], [sx * 0.64, 0.56, -0.82], 6, 0.026, M.obsidian);
    }
    const anim = (t) => { fCore.material.emissiveIntensity = 0.72 + Math.sin(t * 7) * 0.22; };
    return { root: H.enableShadow(root), anim, height: 1.98, radius: 1.58, centerY: 0.92, snapDist: 5.5, snapYaw: 0.68, snapPitch: 0.22 };
  }

  // ==================== 7. CHAOS DWARF DREADQUAKE MORTAR ====================
  function buildDreadquake() {
    const M = H.mats(), root = new THREE.Group();
    // Massive beveled dark armored crawler plinth with brass rivets & corner spikes
    addBevelBox(root, 1.88, 0.34, 2.34, 0.04, M.darkIron, 0, 0.19, 0, 0, 0, 0, 0.38);
    addBevelBox(root, 1.96, 0.09, 2.42, 0.018, M.brass, 0, 0.36, 0, 0, 0, 0, 0.45);
    addBevelBox(root, 1.44, 0.28, 1.56, 0.036, M.obsidian, 0, 0.50, -0.06, 0, 0, 0, 0.42);
    // Barred glowing magma firebox front grille
    const fb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.44), M.magma);
    fb.position.set(0, 0.48, 0.74); root.add(fb);
    for (let bx = -0.30; bx <= 0.31; bx += 0.15) addBox(root, 0.04, 0.28, 0.48, M.obsidian, bx, 0.48, 0.74);
    H.addBoltRow(root, [
      [-0.86, 0.36, 1.18], [-0.42, 0.36, 1.18], [0.42, 0.36, 1.18], [0.86, 0.36, 1.18],
      [-0.86, 0.36, -1.18], [0.86, 0.36, -1.18],
    ], 0.032, M.gold);
    for (const sx of [-0.98, 0.98]) {
      for (const sz of [-0.74, 0, 0.74]) {
        addCyl(root, 0.25, 0.25, 0.19, 14, M.obsidian, sx, 0.25, sz, 0, 0, Math.PI / 2);
        addRing(root, 0.24, 0.025, M.brass, sx + Math.sign(sx) * 0.08, 0.25, sz, 0, Math.PI / 2, 0, 14);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.24, 6), M.brass);
        cap.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; cap.position.set(sx + Math.sign(sx) * 0.17, 0.25, sz); root.add(cap);
      }
      addBox(root, 0.08, 0.18, 0.92, M.magma, sx * 0.95, 0.20, -0.10);
      H.addChain(root, [sx * 0.78, 0.62, 0.72], [sx * 0.92, 0.38, 1.10], 5, 0.028, M.obsidian);
      H.addChain(root, [sx * 0.78, 0.62, -0.72], [sx * 0.92, 0.38, -1.10], 5, 0.028, M.obsidian);
    }
    // Colossal LatheGeometry flared blackened-iron & bronze siege mortar barrel
    const barG = new THREE.Group();
    barG.position.set(0, 0.88, 0.05); barG.rotation.x = -0.62;
    root.add(barG);
    H.addLatheBarrel(barG, [
      [0.0, -0.34], [0.18, -0.30], [0.40, -0.14], [0.46, 0.02], [0.51, 0.08], [0.46, 0.14],
      [0.48, 0.56], [0.53, 0.62], [0.49, 0.68], [0.52, 1.06], [0.59, 1.16], [0.55, 1.24], [0.40, 1.22], [0.36, 0.98],
    ], M.obsidian, null, 28);
    for (const [ry, rr] of [[0.08, 0.52], [0.62, 0.54], [1.16, 0.595]]) addRing(barG, rr, 0.040, M.brass, 0, ry, 0, Math.PI / 2, 0, 0, 28);
    const maw = new THREE.Mesh(new THREE.CircleGeometry(0.38, 18), M.magma);
    maw.rotation.x = -Math.PI / 2; maw.position.y = 1.08; barG.add(maw);
    // Flanking copper boiler pipes + towering spiked chimneys + smoke
    const puffs = [];
    for (const sx of [-1, 1]) {
      H.addTube(root, [[sx * 0.70, 0.44, -0.82], [sx * 0.82, 0.92, -0.60], [sx * 0.54, 0.96, -0.12]], 0.068, M.copper, 12);
      addCyl(root, 0.115, 0.145, 0.68, 12, M.darkIron, sx * 0.70, 1.04, -0.84);
      addRing(root, 0.135, 0.028, M.brass, sx * 0.70, 1.36, -0.84, Math.PI / 2, 0, 0, 14);
      puffs.push(...H.addSmokePlume(root, M, sx * 0.70, 1.42, -0.84, 3));
    }
    const anim = (t) => {
      maw.material.emissiveIntensity = 0.72 + Math.sin(t * 6.5) * 0.22;
      puffs.forEach((p) => { p.position.y = p.userData.baseY + ((t * 0.48 + p.userData.ph) % 0.5); });
    };
    return { root: H.enableShadow(root), anim, height: 2.15, radius: 1.8, centerY: 1.0, snapDist: 6.2, snapYaw: 0.72, snapPitch: 0.26 };
  }

  // ==================== 8. SKAVEN PLAGUECLAW CATAPULT ====================
  function buildPlagueclaw() {
    const M = H.mats(), root = new THREE.Group();
    for (const sx of [-0.58, 0.58]) {
      addBevelBox(root, 0.16, 0.20, 2.12, 0.018, M.skavWood, sx, 0.30, 0);
      addBevelBox(root, 0.15, 0.96, 0.20, 0.018, M.skavWood, sx, 0.78, 0.18, -0.22, 0, 0);
      addBevelBox(root, 0.14, 0.86, 0.16, 0.015, M.skavWood, sx, 0.70, -0.44, 0.38, 0, 0);
      const wh = H.makeSpokedWheel(M, 0.37, 0.14, 6);
      wh.position.set(sx + Math.sign(sx) * 0.17, 0.37, 0.28); root.add(wh);
      // Rust iron binding straps & hanging chains
      addRing(root, 0.11, 0.02, M.darkRust, sx, 1.12, 0.08, 0, Math.PI / 2, 0, 10);
      H.addChain(root, [sx, 1.08, 0.08], [sx, 0.38, -0.78], 8, 0.026, M.darkRust);
    }
    addBevelBox(root, 1.36, 0.18, 0.22, 0.018, M.skavWood, 0, 0.30, 0.82);
    addBevelBox(root, 1.36, 0.18, 0.22, 0.018, M.skavWood, 0, 0.30, -0.84);
    addBevelBox(root, 1.42, 0.22, 0.20, 0.02, M.darkRust, 0, 1.20, 0.08);
    // Warpstone counterweight lashed inside frame
    const wt = new THREE.Mesh(new THREE.OctahedronGeometry(0.23, 0), M.warpstone);
    wt.scale.set(0.85, 1.38, 0.85); wt.position.set(0, 0.72, 0.34); root.add(wt);
    addRing(root, 0.20, 0.026, M.darkRust, 0, 0.72, 0.34, Math.PI / 2, 0, 0, 10);
    // Twisted iron/wood arm holding dripping glowing green plague cauldron (raised UP!)
    const arm = new THREE.Group();
    arm.position.set(0, 0.48, 0.22); arm.rotation.x = 0.48;
    root.add(arm);
    addBevelBox(arm, 0.15, 0.15, 1.68, 0.018, M.skavWood, 0, 0.08, -0.68);
    addCyl(arm, 0.34, 0.22, 0.32, 14, M.darkRust, 0, 0.24, -1.36);
    addRing(arm, 0.33, 0.028, M.obsidian, 0, 0.38, -1.36, Math.PI / 2, 0, 0, 16);
    const sludge = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10), M.plague);
    sludge.scale.set(1, 0.52, 1); sludge.position.set(0, 0.37, -1.36); arm.add(sludge);
    for (const [dx, dy, dz] of [[-0.24, 0.16, -1.24], [0.25, 0.12, -1.42], [0.05, 0.08, -1.56]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), M.plague);
      b.position.set(dx, dy, dz); arm.add(b);
    }
    addCyl(root, 0.024, 0.034, 1.54, 8, M.brass, 0.58, 1.14, -0.70);
    addSkull(root, M, 0.58, 1.94, -0.70, 0.88, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.68), M.skavBanner);
    flag.position.set(0.58, 1.50, -0.90); flag.rotation.y = Math.PI / 2; root.add(flag);
    const anim = (t) => {
      sludge.scale.y = 0.48 + Math.sin(t * 4.5) * 0.08;
      flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.1) * 0.14;
    };
    return { root: H.enableShadow(root), anim, height: 2.0, radius: 1.62, centerY: 0.9, snapDist: 5.8, snapYaw: 0.72, snapPitch: 0.24 };
  }

  // ==================== 9. DWARF GYROBOMBER ====================
  function buildGyrobomber() {
    const M = H.mats(), root = new THREE.Group();
    const craft = new THREE.Group(); craft.position.y = 1.05; root.add(craft);
    const prof = [
      new THREE.Vector2(0.0, 1.24), new THREE.Vector2(0.32, 1.14), new THREE.Vector2(0.52, 0.82),
      new THREE.Vector2(0.58, 0.20), new THREE.Vector2(0.54, -0.52), new THREE.Vector2(0.38, -0.92),
      new THREE.Vector2(0.20, -1.16), new THREE.Vector2(0.0, -1.20),
    ];
    const hull = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), M.iron);
    hull.rotation.x = Math.PI / 2; hull.scale.set(1.02, 1.0, 0.90); craft.add(hull);
    for (const [bz, br] of [[0.82, 0.52], [0.20, 0.58], [-0.52, 0.54], [-0.92, 0.38]]) {
      const band = addRing(craft, br + 0.01, 0.032, M.brass, 0, 0, bz, 0, 0, 0, 28);
      band.scale.set(1.02, 0.90, 1);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 5), M.gold);
        rv.position.set(Math.cos(a) * (br + 0.025) * 1.02, Math.sin(a) * (br + 0.025) * 0.90, bz); craft.add(rv);
      }
    }
    // Armored furnace nose + lathe clattergun barrel
    addRing(craft, 0.23, 0.04, M.obsidian, 0, -0.02, 1.22, 0, 0, 0, 18);
    const nose = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), M.ember);
    nose.position.set(0, -0.02, 1.21); craft.add(nose);
    const gunG = new THREE.Group(); gunG.position.set(0, -0.32, 1.00); gunG.rotation.x = Math.PI / 2;
    H.addLatheBarrel(gunG, [[0.095, 0], [0.09, 0.24], [0.11, 0.28], [0.072, 0.56], [0.118, 0.68], [0.08, 0.70]], M.darkIron, null, 18);
    craft.add(gunG);
    // Slung twin copper boilers + beveled wings + 6 iron-strapped crimson bombs
    for (const sx of [-0.56, 0.56]) {
      addCyl(craft, 0.20, 0.20, 0.94, 16, M.copper, sx, -0.02, -0.08, Math.PI / 2, 0, 0);
      for (const tz of [-0.36, 0.20]) addRing(craft, 0.208, 0.024, M.obsidian, sx, -0.02, tz, 0, 0, 0, 18);
      addBevelBox(craft, 1.00, 0.08, 0.54, 0.014, M.wood, sx * 1.38, -0.18, 0.04, 0, 0, sx > 0 ? -0.08 : 0.08);
      for (const bz of [-0.32, 0.04, 0.40]) {
        const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), M.bombRed);
        bomb.scale.set(0.88, 0.88, 1.40); bomb.position.set(sx * 0.92, -0.44, bz); craft.add(bomb);
        addRing(craft, 0.125, 0.018, M.brass, sx * 0.92, -0.44, bz, 0, 0, 0, 14);
      }
      H.addTube(craft, [[sx * 0.40, -0.48, 0.52], [sx * 0.54, -0.92, 0.62], [sx * 0.54, -0.92, -0.62], [sx * 0.40, -0.48, -0.48]], 0.036, M.obsidian, 12);
      H.addTube(craft, [[sx * 0.56, 0.16, -0.30], [sx * 0.72, 0.48, -0.62], [sx * 0.74, 0.82, -0.74]], 0.05, M.obsidian, 10);
      addRing(craft, 0.058, 0.018, M.brass, sx * 0.74, 0.82, -0.74, Math.PI / 2, 0, 0, 12);
    }
    addCyl(craft, 0.11, 0.21, 1.48, 14, M.iron, 0, 0.08, -1.72, Math.PI / 2, 0, 0);
    addBevelBox(craft, 0.075, 0.66, 0.48, 0.012, M.blueCloth, 0, 0.38, -2.38, -0.14, 0, 0);
    addBox(craft, 0.085, 0.64, 0.06, M.gold, 0, 0.38, -2.16, -0.14, 0, 0);
    addBevelBox(craft, 1.20, 0.065, 0.36, 0.012, M.wood, 0, 0.10, -2.28);
    addCyl(craft, 0.10, 0.14, 0.64, 14, M.brass, 0, 0.74, -0.05);
    const mainR = new THREE.Group(); mainR.position.set(0, 1.06, -0.05); craft.add(mainR);
    addCyl(mainR, 0.18, 0.18, 0.14, 14, M.gold, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.y = (i / 4) * Math.PI * 2;
      addBox(arm, 1.98, 0.04, 0.24, M.wood, 1.04, 0, 0, 0.15, 0, 0);
      addBox(arm, 0.34, 0.052, 0.25, M.obsidian, 1.88, 0, 0, 0.15, 0, 0);
      mainR.add(arm);
    }
    const tailR = new THREE.Group(); tailR.position.set(0.14, 0.40, -2.44); craft.add(tailR);
    for (let i = 0; i < 4; i++) addBox(tailR, 0.024, 0.64, 0.08, M.wood, 0, 0, 0, (i / 4) * Math.PI * 2, 0, 0);
    const pilot = H.makeDwarfCrew(M, { armor: M.blueCloth, helm: M.brass, goggles: true, horns: true });
    pilot.position.set(0, 0.24, 0.48); pilot.scale.setScalar(0.86); craft.add(pilot);
    const puffs = H.addSmokePlume(craft, M, 0.74, 0.86, -0.74, 3);
    const anim = (t) => {
      mainR.rotation.y = t * 11.5; tailR.rotation.x = t * 18.0;
      craft.position.y = 1.05 + Math.sin(t * 1.8) * 0.08;
      craft.rotation.z = Math.sin(t * 1.2) * 0.03;
      puffs.forEach((p) => { p.position.y = p.userData.baseY + ((t * 0.55 + p.userData.ph) % 0.45); });
    };
    return { root: H.enableShadow(root), anim, height: 2.38, radius: 2.15, centerY: 1.15, snapDist: 7.4, snapYaw: 0.62, snapPitch: 0.30 };
  }

  // ==================== 10. CHAOS DWARF IRON DAEMON ====================
  function buildIronDaemon() {
    const M = H.mats(), root = new THREE.Group();
    // Heavy beveled obsidian locomotive chassis with brass trim & rivet rows
    addBevelBox(root, 1.60, 0.48, 2.84, 0.04, M.obsidian, 0, 0.56, 0, 0, 0, 0, 0.36);
    addBevelBox(root, 1.66, 0.07, 2.88, 0.015, M.brass, 0, 0.80, 0, 0, 0, 0, 0.45);
    for (const sx of [-0.85, 0.85]) {
      for (const sz of [-0.82, 0, 0.82]) {
        const wh = H.makeSpokedWheel(M, 0.43, 0.19, 8);
        wh.position.set(sx, 0.43, sz); root.add(wh);
      }
      addBevelBox(root, 0.08, 0.10, 1.76, 0.014, M.brass, sx + Math.sign(sx) * 0.13, 0.34, 0);
      H.addBoltRow(root, [
        [sx + Math.sign(sx) * 0.175, 0.34, -0.82], [sx + Math.sign(sx) * 0.175, 0.34, 0], [sx + Math.sign(sx) * 0.175, 0.34, 0.82],
      ], 0.032, M.gold);
      // Twin LatheGeometry brass carronades
      const cG = new THREE.Group(); cG.position.set(sx * 0.78, 0.98, 0.48); cG.rotation.x = Math.PI / 2;
      H.addLatheBarrel(cG, [[0.14, 0], [0.13, 0.38], [0.15, 0.42], [0.11, 0.74], [0.15, 0.86], [0.095, 0.88]], M.brass, null, 18);
      root.add(cG);
      addBevelBox(root, 0.19, 0.54, 0.22, 0.02, M.darkIron, sx * 0.78, 0.86, 0.48);
      // Side chains to cowcatcher
      H.addChain(root, [sx * 0.78, 0.70, 1.24], [sx * 0.52, 0.46, 1.68], 6, 0.028, M.obsidian);
    }
    // Cylindrical riveted boiler barrel with astragal brass bands
    const bWrap = new THREE.Group(); bWrap.position.set(0, 1.18, -0.64); bWrap.rotation.x = Math.PI / 2;
    H.addLatheBarrel(bWrap, [
      [0.54, 0], [0.57, 0.20], [0.55, 0.78], [0.57, 0.82], [0.54, 1.40], [0.57, 1.60], [0.50, 1.64],
    ], M.darkIron, null, 26);
    root.add(bWrap);
    for (const bz of [-0.42, 0.18, 0.78]) addRing(root, 0.575, 0.042, M.brass, 0, 1.18, bz, 0, 0, 0, 26);
    // Spiked armored Hashut bull-head cowcatcher prow + barred magma furnace grille
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.76, 4), M.obsidian);
    prow.rotation.x = Math.PI / 2; prow.rotation.y = Math.PI / 4; prow.position.set(0, 0.54, 1.70); root.add(prow);
    const faceGlow = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), M.magma);
    faceGlow.position.set(0, 1.18, 1.01); root.add(faceGlow);
    for (let bx = -0.22; bx <= 0.23; bx += 0.11) addBox(root, 0.032, 0.56, 0.05, M.obsidian, bx, 1.18, 1.03);
    for (const sx of [-1, 1]) {
      H.addTube(root, [[sx * 0.34, 1.24, 1.02], [sx * 0.70, 1.48, 1.14], [sx * 0.80, 1.86, 1.08]], 0.062, M.gold, 10);
    }
    // Towering spiked bronze smokestack & beveled armored cab + animated smoke
    addCyl(root, 0.22, 0.27, 1.02, 16, M.darkIron, 0, 2.00, 0.54);
    addRing(root, 0.25, 0.048, M.brass, 0, 2.50, 0.54, Math.PI / 2, 0, 0, 16);
    addBevelBox(root, 1.50, 0.94, 0.98, 0.034, M.obsidian, 0, 1.24, -0.92, 0, 0, 0, 0.42);
    addBevelBox(root, 1.60, 0.13, 1.10, 0.02, M.brass, 0, 1.74, -0.92, 0, 0, 0, 0.45);
    const puffs = H.addSmokePlume(root, M, 0, 2.56, 0.54, 4);
    const anim = (t) => {
      faceGlow.material.emissiveIntensity = 0.74 + Math.sin(t * 7.5) * 0.2;
      puffs.forEach((p) => { p.position.y = p.userData.baseY + ((t * 0.5 + p.userData.ph) % 0.55); });
    };
    return { root: H.enableShadow(root), anim, height: 2.65, radius: 1.92, centerY: 1.2, snapDist: 7.0, snapYaw: 0.72, snapPitch: 0.20 };
  }

  // ==================== 11. OGRE GNOBLAR SCRAPLAUNCHER ====================
  function buildScraplauncher() {
    const M = H.mats(), root = new THREE.Group();
    addBevelBox(root, 1.42, 0.24, 2.28, 0.026, M.wood, 0, 0.44, 0, 0, 0, 0, 0.48);
    for (const sx of [-0.76, 0.76]) {
      const wh = H.makeSpokedWheel(M, 0.53, 0.17, 8);
      wh.position.set(sx, 0.53, -0.18); root.add(wh);
      addBevelBox(root, 0.15, 0.74, 1.52, 0.02, M.skavWood, sx * 0.88, 0.88, -0.10);
      addBevelBox(root, 0.17, 0.86, 0.20, 0.02, M.skavWood, sx * 0.78, 0.92, 0.48, -0.18, 0, 0);
      H.addChain(root, [sx * 0.78, 0.88, 0.48], [sx * 0.78, 0.52, -0.84], 8, 0.026, M.darkRust);
    }
    // Crossbow-style catapult arm loaded with spiky junk scrap pile (raised UP!)
    const arm = new THREE.Group();
    arm.position.set(0, 0.72, 0.28); arm.rotation.x = 0.44;
    root.add(arm);
    addBevelBox(arm, 0.18, 0.15, 1.82, 0.018, M.wood, 0, 0.08, -0.72);
    addBevelBox(arm, 0.96, 0.25, 0.72, 0.02, M.darkRust, 0, 0.22, -1.28);
    for (let i = 0; i < 8; i++) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.14 + (i % 3) * 0.08, 0.30, 0.08), i % 2 ? M.iron : M.darkRust);
      sh.position.set((i - 3.5) * 0.11, 0.42 + (i % 2) * 0.09, -1.28 + ((i * 7) % 3 - 1) * 0.16);
      sh.rotation.set(i * 0.5, i * 0.9, i * 0.4); arm.add(sh);
    }
    for (const sx of [-1, 1]) {
      H.addTube(root, [[sx * 0.62, 0.96, 0.52], [sx * 1.06, 1.20, 0.42]], 0.068, M.wood, 6);
      H.addTube(root, [[sx * 1.04, 1.18, 0.42], [0, 0.86, -0.35]], 0.022, M.rope, 4);
    }
    addCyl(root, 0.032, 0.042, 1.72, 8, M.wood, 0.58, 1.32, -0.98);
    addSkull(root, M, 0.58, 2.16, -0.98, 1.28, 0);
    return { root: H.enableShadow(root), anim: () => {}, height: 2.28, radius: 1.72, centerY: 0.98, snapDist: 6.2, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ==================== 12. KHORNE SKULL CANNON ====================
  function buildSkullCannon() {
    const M = H.mats(), root = new THREE.Group();
    addBevelBox(root, 1.44, 0.30, 2.24, 0.035, M.obsidian, 0, 0.62, -0.05, 0, 0, 0, 0.42);
    for (const sx of [-0.84, 0.84]) {
      const wh = H.makeSpokedWheel(M, 0.68, 0.21, 8);
      wh.position.set(sx, 0.68, 0.16); root.add(wh);
      // Giant serrated Khorne brass scythe blades around wheels
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bl = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.44, 4), M.brass);
        bl.position.set(sx + Math.sign(sx) * 0.13, 0.68 + Math.sin(a) * 0.84, 0.16 + Math.cos(a) * 0.84);
        bl.rotation.x = -a + Math.PI / 2; root.add(bl);
      }
      H.addChain(root, [sx * 0.74, 0.80, 0.96], [sx * 0.52, 0.98, 1.28], 5, 0.028, M.brass);
    }
    // Massive LatheGeometry brass demonic skull-maw barrel (NO smiley face!)
    const barG = new THREE.Group();
    barG.position.set(0, 1.04, -0.10); barG.rotation.x = -0.14;
    root.add(barG);
    const bWrap = new THREE.Group(); bWrap.rotation.x = Math.PI / 2;
    H.addLatheBarrel(bWrap, [
      [0.42, -0.26], [0.46, 0.10], [0.49, 0.20], [0.43, 0.30], [0.41, 0.86],
      [0.46, 0.94], [0.39, 1.04], [0.38, 1.38], [0.46, 1.48], [0.42, 1.54], [0.32, 1.50],
    ], M.brass, null, 24);
    barG.add(bWrap);
    addRing(barG, 0.40, 0.088, M.obsidian, 0, 0, 1.48, 0, 0, 0, 22);
    addRing(barG, 0.30, 0.036, M.darkIron, 0, 0, 1.44, 0, 0, 0, 20);
    const maw = new THREE.Mesh(new THREE.CircleGeometry(0.27, 16), M.bloodFire);
    maw.position.set(0, 0, 1.38); barG.add(maw);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 4), M.gold);
      tooth.position.set(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 1.52);
      tooth.rotation.z = a + Math.PI / 2; barG.add(tooth);
    }
    // Angry glowing eye slits & sculpted dark obsidian brow ridges + curved bull horns
    for (const sx of [-1, 1]) {
      addBox(barG, 0.20, 0.07, 0.12, M.bloodFire, sx * 0.19, 0.32, 1.24, 0, 0, sx * -0.35);
      addBevelBox(barG, 0.24, 0.07, 0.18, 0.012, M.obsidian, sx * 0.19, 0.38, 1.26, 0, 0, sx * -0.38);
      H.addTube(barG, [[sx * 0.36, 0.26, 1.22], [sx * 0.74, 0.58, 1.04], [sx * 0.84, 0.96, 1.28]], 0.072, M.obsidian, 12);
    }
    addBevelBox(root, 0.88, 0.74, 0.20, 0.024, M.redCloth, 0, 1.14, -1.06);
    addBevelBox(root, 0.94, 0.13, 0.24, 0.018, M.gold, 0, 1.50, -1.06);
    addSkull(root, M, 0, 1.64, -1.04, 1.25, 0);
    const anim = (t) => { maw.material.emissiveIntensity = 0.74 + Math.sin(t * 9) * 0.25; };
    return { root: H.enableShadow(root), anim, height: 2.22, radius: 1.88, centerY: 0.98, snapDist: 6.4, snapYaw: 0.70, snapPitch: 0.20 };
  }

  // ==================== 13. VAMPIRE COUNTS CORPSE CART ====================
  function buildCorpseCart() {
    const M = H.mats(), root = new THREE.Group();
    addBevelBox(root, 1.42, 0.22, 2.48, 0.025, M.skavWood, 0, 0.48, 0, 0, 0, 0, 0.5);
    for (const sx of [-0.74, 0.74]) {
      const wh = H.makeSpokedWheel(M, 0.49, 0.13, 8);
      wh.position.set(sx, 0.49, -0.18); root.add(wh);
      // Slatted weathered timber cart side rails
      for (const sy of [0.68, 0.92, 1.12]) addBevelBox(root, 0.08, 0.09, 2.38, 0.012, M.skavWood, sx * 0.90, sy, 0);
      for (const pz of [-1.06, -0.34, 0.34, 1.06]) addBox(root, 0.10, 0.66, 0.10, M.darkRust, sx * 0.90, 0.86, pz);
    }
    // Mottled grim rag, mud & bone mound inside cart bed (organic rough clumps, not pale eggs)
    for (let i = 0; i < 12; i++) {
      const mMat = i % 4 === 0 ? M.corpseCloth : (i % 3 === 0 ? M.leather : M.ratSkin);
      const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.20 + (i % 3) * 0.03, 0), mMat);
      lump.scale.set(1.25, 0.52, 0.95);
      lump.rotation.set(i * 0.6, i * 1.1, i * 0.4);
      lump.position.set(((i % 3) - 1) * 0.32, 0.72 + Math.floor(i / 4) * 0.14, -0.78 + (i % 4) * 0.48);
      root.add(lump);
    }
    for (const [sx, sy, sz] of [[-0.24, 0.96, 0.25], [0.22, 0.92, -0.18], [0.0, 0.88, 0.68], [-0.30, 0.88, -0.58]]) {
      addSkull(root, M, sx, sy, sz, 0.65, sx * 3.0);
    }
    // Towering iron gibbet Balefire cage suspended on chains + eerie green-teal flame
    addCyl(root, 0.045, 0.068, 1.72, 10, M.obsidian, 0, 1.56, -0.22);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.32, 8), M.obsidian);
    cage.position.set(0, 2.34, -0.22); root.add(cage);
    addRing(root, 0.32, 0.028, M.brass, 0, 2.48, -0.22, Math.PI / 2, 0, 0, 14);
    for (const [cx, cz] of [[-0.64, 1.12], [0.64, 1.12], [-0.64, -1.12], [0.64, -1.12]]) {
      addCyl(root, 0.026, 0.036, 1.06, 8, M.obsidian, cx, 1.24, cz);
      addSkull(root, M, cx, 1.80, cz, 0.78, 0);
      H.addChain(root, [cx, 1.66, cz], [0, 2.28, -0.22], 9, 0.024, M.darkRust);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.58, 8), M.spectral);
    flame.position.set(0, 2.70, -0.22); root.add(flame);
    const glow = new THREE.PointLight(0x30dca4, 0.62, 4.2);
    glow.position.set(0, 2.60, -0.22); root.add(glow);
    const anim = (t) => {
      flame.scale.y = 0.90 + Math.sin(t * 7) * 0.16;
      glow.intensity = 0.52 + Math.sin(t * 6.5) * 0.14;
    };
    return { root: H.enableShadow(root), anim, height: 3.0, radius: 1.68, centerY: 1.28, snapDist: 7.4, snapYaw: 0.70, snapPitch: 0.18 };
  }

  // ==================== 14. TOMB KINGS CASKET OF SOULS ====================
  function buildCasketOfSouls() {
    const M = H.mats(), root = new THREE.Group();
    // Cracked frieze-carved sandstone stepped dais with gold cornices
    addBevelBox(root, 2.24, 0.25, 2.04, 0.032, M.sandstone, 0, 0.125, 0, 0, 0, 0, 0.42);
    addBevelBox(root, 1.82, 0.25, 1.62, 0.028, M.sandstone, 0, 0.375, 0, 0, 0, 0, 0.42);
    addBevelBox(root, 1.88, 0.07, 1.68, 0.014, M.gold, 0, 0.50, 0, 0, 0, 0, 0.5);
    // Corner carved sandstone obelisk pillars with lapis collars + iron chains + amber braziers
    const allFlames = [];
    for (const [px, pz] of [[-0.88, -0.70], [0.88, -0.70], [-0.88, 0.70], [0.88, 0.70]]) {
      addBevelBox(root, 0.30, 0.78, 0.30, 0.024, M.sandstone, px, 0.52, pz, 0, 0, 0, 0.65);
      addBevelBox(root, 0.34, 0.09, 0.34, 0.014, M.lapis, px, 0.86, pz, 0, 0, 0, 0.8);
      addBevelBox(root, 0.36, 0.05, 0.36, 0.01, M.gold, px, 0.92, pz);
      const bz = H.makeBrazier(M, px, 0.94, pz);
      root.add(bz.g); allFlames.push(...bz.flames);
    }
    H.addChain(root, [-0.88, 0.76, 0.70], [-0.88, 0.76, -0.70], 11, 0.024, M.gold);
    H.addChain(root, [0.88, 0.76, 0.70], [0.88, 0.76, -0.70], 11, 0.024, M.gold);
    // Ornate beveled golden Ark / Casket inlaid with lapis & glowing turquoise runes
    addBevelBox(root, 1.16, 0.58, 0.76, 0.028, M.gold, 0, 0.82, 0.06, 0, 0, 0, 0.65);
    addBevelBox(root, 1.24, 0.13, 0.84, 0.02, M.lapis, 0, 1.12, 0.06, 0, 0, 0, 0.65);
    addBevelBox(root, 0.98, 0.28, 0.79, 0.015, M.turquoise, 0, 0.82, 0.06, 0, 0, 0, 0.8);
    // Corner winged jackal/skull ornaments on ark lid
    for (const sx of [-0.46, 0.46]) addSkull(root, M, sx, 1.24, 0.06, 0.85, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    // Rising wispy spectral soul tendrils escaping the ark
    const wisps = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      wisps.push(H.addTube(root, [
        [Math.cos(a) * 0.14, 1.16, 0.06 + Math.sin(a) * 0.12],
        [Math.cos(a + 0.8) * 0.34, 1.56, 0.06 + Math.sin(a + 0.8) * 0.24],
        [Math.cos(a + 1.8) * 0.20, 1.98, 0.06 + Math.sin(a + 1.8) * 0.16],
        [Math.cos(a + 2.6) * 0.08, 2.34, 0.06 + Math.sin(a + 2.6) * 0.08],
      ], 0.022, M.spectral, 16));
    }
    const soulLight = new THREE.PointLight(0x28e2c4, 0.65, 4.2);
    soulLight.position.set(0, 1.58, 0.12); root.add(soulLight);
    const anim = (t) => {
      wisps.forEach((w, i) => { w.rotation.y = t * 1.4 + i * 0.8; w.position.y = Math.sin(t * 2.5 + i) * 0.08; });
      soulLight.intensity = 0.56 + Math.sin(t * 3.5) * 0.16;
      allFlames.forEach((f) => { f.scale.y = 0.88 + Math.sin(t * 10 + f.userData.ph) * 0.18; });
    };
    return { root: H.enableShadow(root), anim, height: 2.42, radius: 1.58, centerY: 1.08, snapDist: 6.2, snapYaw: 0.56, snapPitch: 0.22 };
  }

  // ==================== 15. VAMPIRE COUNTS BLACK COACH ====================
  function buildBlackCoach() {
    const M = H.mats(), root = new THREE.Group();
    // Ebony chassis + 4 tall gothic spoked carriage wheels
    addBevelBox(root, 1.42, 0.18, 2.52, 0.022, M.blackWood, 0, 0.56, 0, 0, 0, 0, 0.45);
    for (const sx of [-0.80, 0.80]) {
      const rw = H.makeSpokedWheel(M, 0.63, 0.13, 10); rw.position.set(sx, 0.63, -0.78); root.add(rw);
      const fw = H.makeSpokedWheel(M, 0.45, 0.12, 8); fw.position.set(sx, 0.45, 0.86); root.add(fw);
      H.addChain(root, [sx * 0.72, 0.68, 0.90], [sx * 0.72, 0.56, -0.78], 11, 0.022, M.gold);
    }
    // Beveled ebony hearse cab with embossed crimson damask velvet curtains & gothic mullion bars
    addBevelBox(root, 1.28, 1.06, 1.76, 0.032, M.blackWood, 0, 1.18, -0.22, 0, 0, 0, 0.48);
    addBevelBox(root, 1.36, 0.11, 1.84, 0.018, M.gold, 0, 1.71, -0.22, 0, 0, 0, 0.6);
    // Visible ebony-and-gold coffin inside front end window hint
    addBevelBox(root, 0.56, 0.28, 1.18, 0.02, M.obsidian, 0, 0.92, -0.22);
    // Vaulted ribbed gothic roof with corner wrought-iron finials & brass carriage lamps
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.69, 1.80, 16, 1, false, 0, Math.PI), M.obsidian);
    roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 0.46, 1); roof.position.set(0, 1.71, -0.22); root.add(roof);
    for (const [cx, cz] of [[-0.66, -1.10], [0.66, -1.10], [-0.66, 0.64], [0.66, 0.64]]) {
      addCyl(root, 0.016, 0.056, 0.50, 8, M.gold, cx, 1.98, cz);
      addBevelBox(root, 0.13, 0.18, 0.13, 0.014, M.brass, cx * 1.08, 1.50, cz);
      const lGlow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), M.ember);
      lGlow.position.set(cx * 1.08, 1.50, cz); root.add(lGlow);
    }
    for (const sx of [-0.655, 0.655]) {
      addBox(root, 0.04, 0.58, 1.00, M.velvet, sx, 1.24, -0.22);
      for (const bz of [-0.54, -0.22, 0.10]) addBox(root, 0.06, 0.62, 0.05, M.gold, sx, 1.24, bz);
    }
    for (const rz of [-0.90, -0.22, 0.46]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.032, 8, 16, Math.PI), M.gold);
      rib.scale.set(1, 0.47, 1); rib.position.set(0, 1.71, rz); root.add(rib);
    }
    // Cresting ridge rail along roof peak
    addBox(root, 0.05, 0.14, 1.66, M.gold, 0, 2.04, -0.22);
    // Coachman driver seat + wraith driver silhouette
    addBevelBox(root, 1.12, 0.38, 0.54, 0.02, M.blackWood, 0, 1.08, 0.88);
    addBevelBox(root, 1.16, 0.18, 0.09, 0.014, M.gold, 0, 1.32, 1.14);
    addCyl(root, 0.105, 0.17, 0.54, 10, M.blackWood, 0, 1.50, 0.86);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.28, 10), M.blackWood);
    hood.position.set(0, 1.84, 0.84); hood.rotation.x = -0.2; root.add(hood);
    return { root: H.enableShadow(root), anim: () => {}, height: 2.32, radius: 1.82, centerY: 1.08, snapDist: 6.8, snapYaw: 0.72, snapPitch: 0.18 };
  }

  // ==================== 16. VAMPIRE COUNTS MORTIS ENGINE ====================
  function buildMortisEngine() {
    const M = H.mats(), root = new THREE.Group();
    // Layered slender swirling spirit wisps supporting floating obsidian & bone shrine
    const swirl = new THREE.Group(); root.add(swirl);
    for (let s = 0; s < 3; s++) {
      const a0 = (s / 3) * Math.PI * 2;
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, ang = a0 + t * Math.PI * 1.45;
        const r = 0.88 - t * 0.28;
        pts.push([Math.cos(ang) * r, 0.14 + t * 0.56 + Math.sin(t * Math.PI * 2) * 0.08, Math.sin(ang) * r * 1.18]);
      }
      H.addTube(swirl, pts, 0.046 - s * 0.008, M.spectral, 22);
    }
    const dais = new THREE.Group(); dais.position.y = 0.72; root.add(dais);
    addBevelBox(dais, 1.66, 0.26, 2.24, 0.032, M.obsidian, 0, 0, 0, 0, 0, 0, 0.42);
    addBevelBox(dais, 1.74, 0.07, 2.32, 0.014, M.brass, 0, 0.13, 0, 0, 0, 0, 0.45);
    const allFlames = [];
    // 4 towering aged-bone gothic ribcage arches cradling floating emerald soul-reliquary
    for (const [cx, cz] of [[-0.70, -0.86], [0.70, -0.86], [-0.70, 0.86], [0.70, 0.86]]) {
      H.addTube(dais, [[cx, 0.14, cz], [cx * 1.12, 1.24, cz * 0.82], [0, 2.16, 0]], 0.068, M.bone, 14);
      // Secondary gothic rib arch
      H.addTube(dais, [[cx * 0.88, 0.14, cz * 0.88], [cx * 0.72, 1.02, cz * 0.56], [0, 1.88, 0]], 0.034, M.obsidian, 10);
      H.addChain(dais, [cx, 0.16, cz], [0, 1.18, 0], 11, 0.022, M.gold);
      const bz = H.makeBrazier(M, cx, 0.15, cz);
      dais.add(bz.g); allFlames.push(...bz.flames);
    }
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.43, 1), M.spectral);
    orb.position.set(0, 1.18, 0); dais.add(orb);
    const ring1 = addRing(dais, 0.57, 0.038, M.gold, 0, 1.18, 0, 0, 0, 0, 26);
    const ring2 = addRing(dais, 0.57, 0.038, M.gold, 0, 1.18, 0, 0, Math.PI / 2, 0, 26);
    addCyl(dais, 0.02, 0.125, 0.78, 8, M.obsidian, 0, 2.50, 0);
    const soulLight = new THREE.PointLight(0x28e2b0, 0.68, 4.8);
    soulLight.position.set(0, 1.24, 0); dais.add(soulLight);
    const anim = (t) => {
      dais.position.y = 0.72 + Math.sin(t * 1.6) * 0.08;
      swirl.rotation.y = t * 0.75;
      orb.rotation.y = t * 1.4;
      ring1.rotation.z = t * 0.9;
      ring2.rotation.x = t * 1.1;
      soulLight.intensity = 0.58 + Math.sin(t * 3.8) * 0.16;
      allFlames.forEach((f) => { f.scale.y = 0.88 + Math.sin(t * 10 + f.userData.ph) * 0.18; });
    };
    return { root: H.enableShadow(root), anim, height: 3.5, radius: 1.92, centerY: 1.68, snapDist: 8.4, snapYaw: 0.64, snapPitch: 0.16 };
  }

  MODELS3D.register({
    'mortar': buildMortar,
    'grudge-thrower': buildGrudgeThrower,
    'flame-cannon': buildFlameCannon,
    'bolt-thrower-dwarf': () => buildBoltThrower(false),
    'hobgoblin-bolt-thrower': () => buildBoltThrower(true),
    'fire-rain-rocket': buildFireRainRocket,
    'deathshrieker-rocket-launcher': buildDeathshrieker,
    'dreadquake-mortar': buildDreadquake,
    'plagueclaw-catapult': buildPlagueclaw,
    'gyrobomber': buildGyrobomber,
    'iron-daemon': buildIronDaemon,
    'gnoblar-scraplauncher': buildScraplauncher,
    'skull-cannon-of-khorne': buildSkullCannon,
    'corpse-cart': buildCorpseCart,
    'casket-of-souls': buildCasketOfSouls,
    'black-coach': buildBlackCoach,
    'mortis-engine': buildMortisEngine,
  });
})();
