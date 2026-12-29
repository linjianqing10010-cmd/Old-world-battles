// ===== Studio-Grade Procedural Three.js 3D Models (High-Detail Miniature Overhaul) =====
// Every material uses real procedural 512px PBR textures (map + bumpMap + roughnessMap)
// with crevice AO darkening, edge wear, grime drips, rust/verdigris, and surface grain.
// Models face +Z, grounded at y=0, calibrated for Old World Battles' ACESFilmic + custom grade.

const MODELS3D = (() => {
  const SUPPORTED = new Set(['sky-lantern', 'gyrocopter', 'steam-tank', 'anvil-of-doom', 'doomwheel']);
  const TEX = new Map();
  let envRT = null;

  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function finishTex(c, srgb, rx = 1, ry = 1) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    t.needsUpdate = true;
    return t;
  }

  function normalizeBoxUV(geo, scale = 0.42) {
    geo.computeVertexNormals();
    const pos = geo.attributes.position, norm = geo.attributes.normal;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(norm.getX(i)), ny = Math.abs(norm.getY(i)), nz = Math.abs(norm.getZ(i));
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (nx >= ny && nx >= nz) { uv[i * 2] = z * scale; uv[i * 2 + 1] = y * scale; }
      else if (ny >= nx && ny >= nz) { uv[i * 2] = x * scale; uv[i * 2 + 1] = z * scale; }
      else { uv[i * 2] = x * scale; uv[i * 2 + 1] = y * scale; }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geo;
  }

  // Subtle gritty studio PMREM environment for crisp realistic specular highlights without blowing out dark metals
  function getEnv(renderer) {
    if (envRT || !renderer || !THREE.PMREMGenerator) return envRT;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(20, 28, 18),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: `varying vec3 vP; void main(){
            float y = vP.y;
            vec3 sky = mix(vec3(0.10,0.09,0.08), vec3(0.30,0.29,0.27), smoothstep(-0.2,0.8,y));
            float sun = pow(max(dot(vP, normalize(vec3(-0.6,0.65,0.55))), 0.0), 20.0);
            float rim = pow(max(dot(vP, normalize(vec3(0.75,0.35,-0.6))), 0.0), 10.0);
            float floorBounce = smoothstep(0.0, -0.5, y) * 0.08;
            vec3 col = sky + vec3(0.88,0.74,0.54)*sun + vec3(0.36,0.36,0.38)*rim + vec3(floorBounce*1.1, floorBounce*0.95, floorBounce*0.75);
            gl_FragColor = vec4(col,1.0);
          }`,
        })
      );
      envScene.add(dome);
      envRT = pmrem.fromScene(envScene, 0.025);
      pmrem.dispose();
    } catch (e) {
      envRT = null;
    }
    return envRT;
  }

  // ----- Rich Procedural 512x512 PBR Texture Trio Builders -----
  function getMetalTex(key, baseHex, darkHex, rustHex, rivets, seed, wearHex) {
    const ck = `metal:${key}`;
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 512, H = 512, R = mulberry(seed);
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    const rgh = makeCanvas(W, H), rg = rgh.getContext('2d');
    cg.fillStyle = baseHex; cg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    rg.fillStyle = '#8c8c8c'; rg.fillRect(0, 0, W, H);

    // Subtle satin-forged mottling (smooth studio rolloff, NOT noisy foil)
    for (let i = 0; i < 240; i++) {
      const x = R() * W, y = R() * H, r = 14 + R() * 52;
      const g = cg.createRadialGradient(x, y, 0, x, y, r);
      const dk = R() < 0.52;
      g.addColorStop(0, dk ? 'rgba(0,0,0,0.09)' : (wearHex || 'rgba(215,208,195,0.04)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cg.fillStyle = g; cg.fillRect(x - r, y - r, r * 2, r * 2);
      bg.fillStyle = dk ? 'rgba(110,110,110,0.12)' : 'rgba(148,148,148,0.10)';
      bg.beginPath(); bg.arc(x, y, r * 0.55, 0, Math.PI * 2); bg.fill();
      rg.fillStyle = dk ? 'rgba(182,182,182,0.16)' : 'rgba(110,110,110,0.12)';
      rg.beginPath(); rg.arc(x, y, r * 0.7, 0, Math.PI * 2); rg.fill();
    }
    // Fine battle-scratches & scuff marks
    for (let i = 0; i < 95; i++) {
      const x = R() * W, y = R() * H, dx = (R() - 0.5) * 44, dy = (R() - 0.5) * 14;
      cg.strokeStyle = R() < 0.25 ? (wearHex || 'rgba(220,215,205,0.09)') : 'rgba(8,8,8,0.18)';
      cg.lineWidth = 0.6 + R() * 1.1;
      cg.beginPath(); cg.moveTo(x, y); cg.lineTo(x + dx, y + dy); cg.stroke();
      bg.strokeStyle = 'rgba(80,80,80,0.22)';
      bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + dx, y + dy); bg.stroke();
    }
    // Soft soot/rust grime streaks
    if (rustHex) {
      for (let i = 0; i < 36; i++) {
        const x = R() * W, y = R() * H, len = 28 + R() * 110, wd = 8 + R() * 22;
        const dg = cg.createLinearGradient(x, y, x, y + len);
        dg.addColorStop(0, rustHex); dg.addColorStop(1, 'rgba(0,0,0,0)');
        cg.fillStyle = dg; cg.fillRect(x, y, wd, len);
        rg.fillStyle = 'rgba(220,220,220,0.34)'; rg.fillRect(x, y, wd, len * 0.8);
      }
    }
    // Clean forged armor panel seams with subtle AO + rivets
    if (rivets) {
      const step = 256;
      for (let p = 0; p < W; p += step) {
        const aoH = cg.createLinearGradient(0, p - 12, 0, p + 15);
        aoH.addColorStop(0, 'rgba(0,0,0,0)'); aoH.addColorStop(0.5, 'rgba(0,0,0,0.30)'); aoH.addColorStop(1, 'rgba(0,0,0,0)');
        cg.fillStyle = aoH; cg.fillRect(0, p - 12, W, 27);
        const aoV = cg.createLinearGradient(p - 12, 0, p + 15, 0);
        aoV.addColorStop(0, 'rgba(0,0,0,0)'); aoV.addColorStop(0.5, 'rgba(0,0,0,0.30)'); aoV.addColorStop(1, 'rgba(0,0,0,0)');
        cg.fillStyle = aoV; cg.fillRect(p - 12, 0, 27, H);
        cg.fillStyle = darkHex; cg.fillRect(p, 0, 3, H); cg.fillRect(0, p, W, 3);
        cg.fillStyle = wearHex || 'rgba(215,208,195,0.09)'; cg.fillRect(p + 3, 0, 1.5, H); cg.fillRect(0, p + 3, W, 1.5);
        bg.fillStyle = '#383838'; bg.fillRect(p, 0, 4, H); bg.fillRect(0, p, W, 4);
        for (let r = 36; r < W; r += 56) {
          for (const [rx, ry] of [[p + 16, r], [p + step - 16, r], [r, p + 16], [r, p + step - 16]]) {
            cg.fillStyle = 'rgba(0,0,0,0.42)'; cg.beginPath(); cg.arc(rx + 1.5, ry + 1.5, 5.2, 0, Math.PI * 2); cg.fill();
            cg.fillStyle = baseHex; cg.beginPath(); cg.arc(rx, ry, 4.4, 0, Math.PI * 2); cg.fill();
            cg.fillStyle = wearHex || 'rgba(235,228,215,0.16)'; cg.beginPath(); cg.arc(rx - 1.2, ry - 1.2, 1.8, 0, Math.PI * 2); cg.fill();
            bg.fillStyle = '#c8c8c8'; bg.beginPath(); bg.arc(rx, ry, 4.2, 0, Math.PI * 2); bg.fill();
          }
        }
      }
    }
    const res = { map: finishTex(col, true), bumpMap: finishTex(bmp, false), roughnessMap: finishTex(rgh, false) };
    TEX.set(ck, res); return res;
  }

  function getWoodTex(key, baseHex, darkHex, seed, grainCol) {
    const ck = `wood:${key}`;
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 512, H = 512, R = mulberry(seed);
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    const rgh = makeCanvas(W, H), rg = rgh.getContext('2d');
    cg.fillStyle = baseHex; cg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    rg.fillStyle = '#cbcbcb'; rg.fillRect(0, 0, W, H);
    // Plank variation
    for (let p = 0; p < H; p += 64) {
      cg.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(220,175,120,0.05)';
      cg.fillRect(0, p, W, 64);
    }
    // Wavy wood grain fibers
    for (let y = 0; y < H; y += 2) {
      const wave = Math.sin(y * 0.09 + R() * 0.4) * 0.5 + R() * 0.5;
      cg.fillStyle = wave > 0.5 ? 'rgba(0,0,0,0.26)' : (grainCol || 'rgba(195,140,85,0.07)');
      cg.fillRect(0, y, W, 1 + R() * 2);
      bg.fillStyle = wave > 0.5 ? '#424242' : '#9c9c9c'; bg.fillRect(0, y, W, 2);
    }
    // Wood knots & dark weathered streaks
    for (let i = 0; i < 16; i++) {
      const kx = R() * W, ky = R() * H, kr = 5 + R() * 11;
      cg.strokeStyle = 'rgba(0,0,0,0.38)'; cg.lineWidth = 2;
      cg.beginPath(); cg.ellipse(kx, ky, kr * 2.2, kr * 0.65, 0, 0, Math.PI * 2); cg.stroke();
    }
    for (let p = 0; p < H; p += 64) {
      cg.fillStyle = darkHex; cg.fillRect(0, p, W, 5);
      cg.fillStyle = 'rgba(210,175,130,0.07)'; cg.fillRect(0, p + 5, W, 2);
      bg.fillStyle = '#0e0e0e'; bg.fillRect(0, p, W, 6);
    }
    // Nail heads along plank ends
    for (let p = 32; p < H; p += 64) {
      for (const nx of [20, 240, 272, 492]) {
        cg.fillStyle = '#181412'; cg.beginPath(); cg.arc(nx, p, 3.2, 0, Math.PI * 2); cg.fill();
        bg.fillStyle = '#d0d0d0'; bg.beginPath(); bg.arc(nx, p, 3, 0, Math.PI * 2); bg.fill();
      }
    }
    const res = { map: finishTex(col, true), bumpMap: finishTex(bmp, false), roughnessMap: finishTex(rgh, false) };
    TEX.set(ck, res); return res;
  }

  function getStoneTex(key, baseHex, darkHex, seed, frieze) {
    const ck = `stone:${key}`;
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 512, H = 512, R = mulberry(seed);
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    const rgh = makeCanvas(W, H), rg = rgh.getContext('2d');
    cg.fillStyle = baseHex; cg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    rg.fillStyle = '#dedede'; rg.fillRect(0, 0, W, H);
    // Block-by-block tone variation
    for (let y = 0; y < H; y += 64) {
      const off = (y / 64) % 2 ? 48 : 0;
      for (let x = -48; x < W + 48; x += 96) {
        const bx = x + off;
        cg.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.06 + R() * 0.16})` : `rgba(215,195,165,${0.04 + R() * 0.08})`;
        cg.fillRect(bx, y, 96, 64);
      }
    }
    // Mineral speckles & weathering pits
    for (let i = 0; i < 2600; i++) {
      const x = R() * W, y = R() * H, r = 2 + R() * 12;
      const v = R();
      cg.fillStyle = v < 0.58 ? `rgba(0,0,0,${0.08 + R() * 0.24})` : `rgba(200,185,160,${0.04 + R() * 0.09})`;
      cg.fillRect(x, y, r, r * (0.4 + R() * 0.8));
      bg.fillStyle = v < 0.5 ? '#404040' : '#b2b2b2'; bg.fillRect(x, y, r, r * 0.6);
    }
    // Fine cracks
    for (let i = 0; i < 35; i++) {
      let cx = R() * W, cy = R() * H;
      cg.strokeStyle = darkHex; cg.lineWidth = 1.6;
      cg.beginPath(); cg.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) { cx += (R() - 0.5) * 32; cy += (R() - 0.5) * 24; cg.lineTo(cx, cy); }
      cg.stroke();
    }
    // Deep recessed ashlar mortar joints
    for (let y = 0; y < H; y += 64) {
      cg.fillStyle = darkHex; cg.fillRect(0, y, W, 5);
      cg.fillStyle = 'rgba(220,205,180,0.06)'; cg.fillRect(0, y + 5, W, 2);
      bg.fillStyle = '#0f0f0f'; bg.fillRect(0, y, W, 6);
      const off = (y / 64) % 2 ? 48 : 0;
      for (let x = off; x < W; x += 96) {
        cg.fillStyle = darkHex; cg.fillRect(x, y, 5, 64);
        bg.fillStyle = '#0f0f0f'; bg.fillRect(x, y, 6, 64);
      }
    }
    // Optional carved Egyptian/Tomb Kings gold & lapis frieze strip
    if (frieze) {
      cg.fillStyle = '#122c52'; cg.fillRect(0, 224, W, 44);
      cg.fillStyle = '#b48a34'; cg.fillRect(0, 220, W, 6); cg.fillRect(0, 266, W, 6);
      for (let gx = 16; gx < W; gx += 48) {
        cg.strokeStyle = '#c9a148'; cg.lineWidth = 3;
        cg.strokeRect(gx, 232, 24, 28);
      }
    }
    const res = { map: finishTex(col, true), bumpMap: finishTex(bmp, false), roughnessMap: finishTex(rgh, false) };
    TEX.set(ck, res); return res;
  }

  function getFabricTex(key, baseHex, patternHex, goldHex, style, seed) {
    const ck = `fab:${key}`;
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 256, H = 256, R = mulberry(seed);
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    cg.fillStyle = baseHex; cg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    // Woven cloth fibers
    for (let y = 0; y < H; y += 3) {
      cg.fillStyle = y % 6 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,220,0.03)';
      cg.fillRect(0, y, W, 1);
      bg.fillStyle = y % 6 ? '#6a6a6a' : '#949494'; bg.fillRect(0, y, W, 1);
    }
    if (style === 'damask') {
      cg.strokeStyle = patternHex; cg.lineWidth = 3;
      for (let y = 0; y < H; y += 64) {
        for (let x = 0; x < W; x += 64) {
          cg.beginPath();
          cg.moveTo(x + 32, y + 8); cg.lineTo(x + 56, y + 32); cg.lineTo(x + 32, y + 56); cg.lineTo(x + 8, y + 32); cg.closePath();
          cg.stroke();
          cg.fillStyle = goldHex; cg.beginPath(); cg.arc(x + 32, y + 32, 4, 0, Math.PI * 2); cg.fill();
        }
      }
    } else if (style === 'cathay') {
      cg.strokeStyle = goldHex; cg.lineWidth = 2.5;
      for (let y = 16; y < H; y += 48) {
        for (let x = 0; x < W; x += 64) {
          cg.beginPath(); cg.arc(x + 32, y, 22, 0, Math.PI); cg.stroke();
          cg.beginPath(); cg.arc(x + 32, y, 12, 0, Math.PI); cg.stroke();
        }
      }
    } else {
      for (let i = 0; i < 400; i++) {
        cg.fillStyle = R() < 0.6 ? 'rgba(0,0,0,0.15)' : patternHex;
        cg.fillRect(R() * W, R() * H, 4 + R() * 14, 4 + R() * 14);
      }
    }
    // Vignette edge grime
    const vg = cg.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(0,0,0,0.28)'); vg.addColorStop(0.5, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.34)');
    cg.fillStyle = vg; cg.fillRect(0, 0, W, H);
    const res = { map: finishTex(col, true), bumpMap: finishTex(bmp, false) };
    TEX.set(ck, res); return res;
  }

  function getRopeTex() {
    const ck = 'rope:braid_v5';
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 256, H = 256;
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    cg.fillStyle = '#4a351f'; cg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    for (let i = -H; i < W + H; i += 20) {
      cg.strokeStyle = '#26190c'; cg.lineWidth = 6;
      cg.beginPath(); cg.moveTo(i, 0); cg.lineTo(i + H * 0.5, H); cg.stroke();
      cg.strokeStyle = '#62482c'; cg.lineWidth = 4;
      cg.beginPath(); cg.moveTo(i + 7, 0); cg.lineTo(i + 7 + H * 0.5, H); cg.stroke();
      bg.strokeStyle = '#383838'; bg.lineWidth = 6;
      bg.beginPath(); bg.moveTo(i, 0); bg.lineTo(i + H * 0.5, H); bg.stroke();
    }
    const res = { map: finishTex(col, true, 2, 2), bumpMap: finishTex(bmp, false, 2, 2) };
    TEX.set(ck, res); return res;
  }

  function getBoneTex() {
    const ck = 'bone:aged';
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 256, H = 256, R = mulberry(401);
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    cg.fillStyle = '#6e5e44'; cg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      const x = R() * W, y = R() * H, r = 2 + R() * 14;
      cg.fillStyle = R() < 0.55 ? 'rgba(28,18,8,0.22)' : 'rgba(155,138,105,0.12)';
      cg.beginPath(); cg.ellipse(x, y, r, r * 0.45, R() * 3, 0, Math.PI * 2); cg.fill();
      bg.fillStyle = R() < 0.5 ? '#555' : '#aaa'; bg.fillRect(x, y, r * 0.5, 2);
    }
    for (let i = 0; i < 24; i++) {
      cg.strokeStyle = 'rgba(24,16,8,0.45)'; cg.lineWidth = 1.2;
      cg.beginPath(); const sx = R() * W, sy = R() * H; cg.moveTo(sx, sy); cg.lineTo(sx + (R() - 0.5) * 44, sy + (R() - 0.5) * 28); cg.stroke();
    }
    const res = { map: finishTex(col, true), bumpMap: finishTex(bmp, false) };
    TEX.set(ck, res); return res;
  }

  function getBannerTex(style) {
    const ck = `banner_v3:${style}`;
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 256, H = 512, c = makeCanvas(W, H), g = c.getContext('2d');
    if (style === 'cathay') {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#4a0d09'); gr.addColorStop(0.5, '#721610'); gr.addColorStop(1, '#2b0705');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#c4983e'; g.lineWidth = 14; g.strokeRect(18, 18, W - 36, H - 36);
      g.fillStyle = '#122f4d';
      g.beginPath(); g.moveTo(W / 2, 108); g.lineTo(W - 46, 222); g.lineTo(W / 2, 336); g.lineTo(46, 222); g.closePath(); g.fill();
      g.strokeStyle = '#d4aa50'; g.lineWidth = 7; g.stroke();
      g.fillStyle = '#d4aa50'; g.beginPath(); g.arc(W / 2, 222, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#721610'; g.beginPath(); g.arc(W / 2, 222, 15, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c4983e'; g.lineWidth = 5;
      for (const y of [380, 412, 444]) { g.beginPath(); g.moveTo(46, y); g.quadraticCurveTo(W / 2, y - 18, W - 46, y); g.stroke(); }
    } else if (style === 'empire') {
      const gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#62120e'); gr.addColorStop(0.5, '#7a1912'); gr.addColorStop(1, '#3b0906');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#121620'; g.fillRect(0, 0, W / 2, H);
      g.strokeStyle = '#b98f3a'; g.lineWidth = 12; g.strokeRect(12, 12, W - 24, H - 24);
      g.fillStyle = '#c99f44';
      g.fillRect(W / 2 - 14, 108, 28, 224); g.fillRect(W / 2 - 78, 198, 156, 28);
      g.beginPath(); g.arc(W / 2, 212, 36, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5e110c'; g.beginPath(); g.arc(W / 2, 212, 17, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = '#3b0d0a'; g.fillRect(0, 0, W, H);
      const R = mulberry(33);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = R() < 0.65 ? 'rgba(0,0,0,0.28)' : 'rgba(34,88,24,0.16)';
        g.fillRect(R() * W, R() * H, 8 + R() * 28, 8 + R() * 34);
      }
      g.strokeStyle = '#26cf3e'; g.lineWidth = 14;
      g.beginPath(); g.moveTo(W / 2, 95); g.lineTo(W - 44, 305); g.lineTo(44, 305); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(46, 200); g.lineTo(W - 46, 200); g.moveTo(W / 2, 95); g.lineTo(W / 2, 380); g.stroke();
    }
    for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y, W, 1); }
    const t = finishTex(c, true); TEX.set(ck, t); return t;
  }

  function getLanternSilkTex() {
    const ck = 'silk:lantern_v3';
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 1024, H = 512;
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const em = makeCanvas(W, H), eg = em.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    const g = cg.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, '#0c1118'); g.addColorStop(0.32, '#111924'); g.addColorStop(0.68, '#191d23'); g.addColorStop(0.86, '#5a280e'); g.addColorStop(1.0, '#9c4510');
    cg.fillStyle = g; cg.fillRect(0, 0, W, H);
    const ge = eg.createLinearGradient(0, 0, 0, H);
    ge.addColorStop(0.0, '#000'); ge.addColorStop(0.62, '#0a0401'); ge.addColorStop(0.86, '#642404'); ge.addColorStop(1.0, '#d87216');
    eg.fillStyle = ge; eg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    const panels = 8, pw = W / panels;
    for (let i = 0; i < panels; i++) {
      const x0 = i * pw, cx = x0 + pw / 2;
      // Subtle quilted silk weave per panel
      for (let y = 0; y < H; y += 6) { cg.fillStyle = 'rgba(255,235,200,0.018)'; cg.fillRect(x0 + 4, y, pw - 8, 1); }
      cg.strokeStyle = '#1f5080'; cg.lineWidth = 7;
      cg.beginPath(); cg.moveTo(x0 + 16, 224); cg.bezierCurveTo(cx - 26, 150, cx + 26, 298, x0 + pw - 16, 212); cg.stroke();
      cg.strokeStyle = '#4f92cc'; cg.lineWidth = 2.5;
      cg.beginPath(); cg.moveTo(x0 + 20, 224); cg.bezierCurveTo(cx - 20, 164, cx + 20, 280, x0 + pw - 20, 214); cg.stroke();
      cg.strokeStyle = '#c2963e'; cg.lineWidth = 4;
      cg.beginPath(); cg.moveTo(cx, 118); cg.lineTo(cx + 30, 166); cg.lineTo(cx, 214); cg.lineTo(cx - 30, 166); cg.closePath(); cg.stroke();
      cg.fillStyle = '#163a5f'; cg.fill();
      cg.fillStyle = '#d4ad54'; cg.beginPath(); cg.arc(cx, 166, 8, 0, Math.PI * 2); cg.fill();
      eg.fillStyle = '#143250'; eg.beginPath(); eg.arc(cx, 166, 11, 0, Math.PI * 2); eg.fill();
      cg.strokeStyle = '#b4873a'; cg.lineWidth = 2.5; cg.strokeRect(x0 + 18, 326, pw - 36, 56);
      cg.fillStyle = '#aa8336'; cg.fillRect(x0 - 2.5, 0, 5, H);
      cg.fillStyle = '#100b06'; cg.fillRect(x0 - 6, 0, 3.5, H); cg.fillRect(x0 + 2.5, 0, 3.5, H);
      bg.fillStyle = '#e8e8e8'; bg.fillRect(x0 - 4, 0, 8, H);
      eg.fillStyle = '#000'; eg.fillRect(x0 - 6, 0, 12, H);
    }
    for (const [hy, hh, colH] of [[42, 12, '#b48d3e'], [100, 7, '#224f7c'], [310, 7, '#b48d3e'], [400, 12, '#b48d3e'], [456, 8, '#224f7c']]) {
      cg.fillStyle = colH; cg.fillRect(0, hy, W, hh);
      bg.fillStyle = '#d0d0d0'; bg.fillRect(0, hy, W, hh);
      eg.fillStyle = '#0d0702'; eg.fillRect(0, hy, W, hh);
    }
    const res = { map: finishTex(col, true), emissiveMap: finishTex(em, true), bumpMap: finishTex(bmp, false) };
    TEX.set(ck, res); return res;
  }

  function getRuneAnvilTex() {
    const ck = 'metal:runeAnvil_v3';
    if (TEX.has(ck)) return TEX.get(ck);
    const W = 512, H = 256;
    const col = makeCanvas(W, H), cg = col.getContext('2d');
    const em = makeCanvas(W, H), eg = em.getContext('2d');
    const bmp = makeCanvas(W, H), bg = bmp.getContext('2d');
    cg.fillStyle = '#1f2228'; cg.fillRect(0, 0, W, H);
    eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
    const R = mulberry(91);
    for (let i = 0; i < 800; i++) {
      cg.fillStyle = R() < 0.58 ? 'rgba(0,0,0,0.28)' : 'rgba(130,138,150,0.08)';
      cg.fillRect(R() * W, R() * H, 4 + R() * 24, 2 + R() * 8);
      bg.fillStyle = R() < 0.5 ? '#484848' : '#b0b0b0'; bg.fillRect(R() * W, R() * H, 4 + R() * 14, 4);
    }
    const drawRune = (ctx, x, y, s, idx) => {
      ctx.beginPath();
      if (idx % 4 === 0) { ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.moveTo(x - s * 0.6, y - s * 0.4); ctx.lineTo(x + s * 0.6, y + s * 0.2); ctx.moveTo(x - s * 0.5, y + s * 0.6); ctx.lineTo(x + s * 0.5, y - s * 0.5); }
      else if (idx % 4 === 1) { ctx.moveTo(x - s * 0.6, y - s); ctx.lineTo(x + s * 0.6, y - s); ctx.lineTo(x, y + s); ctx.closePath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s * 0.4); }
      else if (idx % 4 === 2) { ctx.moveTo(x - s * 0.5, y + s); ctx.lineTo(x - s * 0.5, y - s); ctx.lineTo(x + s * 0.5, y - s * 0.3); ctx.lineTo(x - s * 0.5, y + s * 0.2); ctx.lineTo(x + s * 0.5, y + s); }
      else { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.6, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.6, y); ctx.closePath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
      ctx.stroke();
    };
    for (let i = 0; i < 8; i++) {
      const rx = 38 + i * 62, ry = 128;
      cg.strokeStyle = '#d96c1a'; cg.lineWidth = 5; drawRune(cg, rx, ry, 28, i);
      eg.strokeStyle = '#dc4c08'; eg.lineWidth = 9; drawRune(eg, rx, ry, 28, i);
      eg.strokeStyle = '#ff9c2e'; eg.lineWidth = 3; drawRune(eg, rx, ry, 28, i);
      bg.strokeStyle = '#121212'; bg.lineWidth = 7; drawRune(bg, rx, ry, 28, i);
    }
    const res = { map: finishTex(col, true), emissiveMap: finishTex(em, true), bumpMap: finishTex(bmp, false) };
    TEX.set(ck, res); return res;
  }

  // ----- Shared Studio-Grade Textured Material Set (Satin Miniature Calibration) -----
  function mats() {
    const ironT = getMetalTex('iron_v5', '#6e6c69', '#252422', 'rgba(92,50,24,0.28)', true, 11, 'rgba(195,188,178,0.10)');
    const darkIronT = getMetalTex('darkiron_v5', '#4c4b49', '#191817', 'rgba(78,38,18,0.26)', true, 23, 'rgba(165,160,152,0.09)');
    const obsT = getMetalTex('obsidian_v5', '#302f32', '#101012', 'rgba(58,30,16,0.22)', true, 31, 'rgba(130,128,125,0.08)');
    const brassT = getMetalTex('brass_v5', '#b48b40', '#483412', 'rgba(42,78,64,0.22)', false, 37, 'rgba(235,205,130,0.14)');
    const copperT = getMetalTex('copper_v5', '#9d5e39', '#381e10', 'rgba(42,96,80,0.34)', false, 53, 'rgba(220,155,105,0.14)');
    const goldT = getMetalTex('gold_v5', '#c89b44', '#503810', 'rgba(60,40,12,0.18)', false, 67, 'rgba(248,220,135,0.16)');
    const rustT = getMetalTex('rust_v5', '#583824', '#22140a', 'rgba(120,56,20,0.48)', true, 73, 'rgba(155,120,90,0.10)');
    const woodT = getWoodTex('oak_v5', '#68482c', '#241509', 71);
    const ebonyT = getWoodTex('ebony_v5', '#211f22', '#0b0a0c', 79, 'rgba(95,90,92,0.05)');
    const skavWoodT = getWoodTex('skav_v5', '#4c3420', '#180f07', 89, 'rgba(120,88,52,0.06)');
    const stoneT = getStoneTex('dwarf_v5', '#58544e', '#22201d', 101, false);
    const sandT = getStoneTex('sand_v5', '#7c643e', '#322412', 113, true);
    const boneT = getBoneTex();
    const ropeT = getRopeTex();
    const velT = getFabricTex('velvet_v5', '#4a0f14', 'rgba(20,2,4,0.38)', 'rgba(190,146,60,0.30)', 'damask', 127);
    const catFabT = getFabricTex('cathay_v5', '#1b3e62', 'rgba(8,18,32,0.26)', 'rgba(196,152,66,0.34)', 'cathay', 131);
    const bluFabT = getFabricTex('blue_v5', '#1d3a5c', 'rgba(8,16,28,0.30)', 'rgba(190,150,70,0.28)', 'damask', 137);
    const redFabT = getFabricTex('red_v5', '#681912', 'rgba(28,4,2,0.34)', 'rgba(196,152,66,0.26)', 'plain', 149);

    return {
      iron: new THREE.MeshStandardMaterial({ map: ironT.map, bumpMap: ironT.bumpMap, bumpScale: 0.012, roughnessMap: ironT.roughnessMap, metalness: 0.56, roughness: 0.56 }),
      darkIron: new THREE.MeshStandardMaterial({ map: darkIronT.map, bumpMap: darkIronT.bumpMap, bumpScale: 0.014, roughnessMap: darkIronT.roughnessMap, metalness: 0.54, roughness: 0.58 }),
      obsidian: new THREE.MeshStandardMaterial({ map: obsT.map, bumpMap: obsT.bumpMap, bumpScale: 0.014, roughnessMap: obsT.roughnessMap, metalness: 0.34, roughness: 0.62 }),
      darkRust: new THREE.MeshStandardMaterial({ map: rustT.map, bumpMap: rustT.bumpMap, bumpScale: 0.018, roughnessMap: rustT.roughnessMap, metalness: 0.38, roughness: 0.78 }),
      brass: new THREE.MeshStandardMaterial({ map: brassT.map, bumpMap: brassT.bumpMap, bumpScale: 0.009, roughnessMap: brassT.roughnessMap, metalness: 0.72, roughness: 0.40 }),
      copper: new THREE.MeshStandardMaterial({ map: copperT.map, bumpMap: copperT.bumpMap, bumpScale: 0.010, roughnessMap: copperT.roughnessMap, metalness: 0.70, roughness: 0.44 }),
      gold: new THREE.MeshStandardMaterial({ map: goldT.map, bumpMap: goldT.bumpMap, bumpScale: 0.008, roughnessMap: goldT.roughnessMap, metalness: 0.76, roughness: 0.36 }),
      wood: new THREE.MeshStandardMaterial({ map: woodT.map, bumpMap: woodT.bumpMap, bumpScale: 0.022, roughnessMap: woodT.roughnessMap, metalness: 0.02, roughness: 0.86 }),
      blackWood: new THREE.MeshStandardMaterial({ map: ebonyT.map, bumpMap: ebonyT.bumpMap, bumpScale: 0.014, roughnessMap: ebonyT.roughnessMap, metalness: 0.12, roughness: 0.60 }),
      skavWood: new THREE.MeshStandardMaterial({ map: skavWoodT.map, bumpMap: skavWoodT.bumpMap, bumpScale: 0.026, roughnessMap: skavWoodT.roughnessMap, metalness: 0.02, roughness: 0.90 }),
      stone: new THREE.MeshStandardMaterial({ map: stoneT.map, bumpMap: stoneT.bumpMap, bumpScale: 0.028, roughnessMap: stoneT.roughnessMap, metalness: 0.02, roughness: 0.92 }),
      sandstone: new THREE.MeshStandardMaterial({ map: sandT.map, bumpMap: sandT.bumpMap, bumpScale: 0.032, roughnessMap: sandT.roughnessMap, metalness: 0.02, roughness: 0.92 }),
      granite: new THREE.MeshStandardMaterial({ map: stoneT.map, bumpMap: stoneT.bumpMap, bumpScale: 0.024, roughnessMap: stoneT.roughnessMap, color: 0x8a847b, metalness: 0.03, roughness: 0.90 }),
      bone: new THREE.MeshStandardMaterial({ map: boneT.map, bumpMap: boneT.bumpMap, bumpScale: 0.022, metalness: 0.02, roughness: 0.86 }),
      velvet: new THREE.MeshStandardMaterial({ map: velT.map, bumpMap: velT.bumpMap, bumpScale: 0.018, metalness: 0.03, roughness: 0.88, side: THREE.DoubleSide }),
      blueCloth: new THREE.MeshStandardMaterial({ map: bluFabT.map, bumpMap: bluFabT.bumpMap, bumpScale: 0.016, metalness: 0.03, roughness: 0.82, side: THREE.DoubleSide }),
      redCloth: new THREE.MeshStandardMaterial({ map: redFabT.map, bumpMap: redFabT.bumpMap, bumpScale: 0.016, metalness: 0.03, roughness: 0.84, side: THREE.DoubleSide }),
      cathayBlue: new THREE.MeshStandardMaterial({ map: catFabT.map, bumpMap: catFabT.bumpMap, bumpScale: 0.016, metalness: 0.12, roughness: 0.66, side: THREE.DoubleSide }),
      cathayShield: new THREE.MeshStandardMaterial({ map: catFabT.map, bumpMap: catFabT.bumpMap, bumpScale: 0.014, metalness: 0.12, roughness: 0.62 }),
      cathayBanner: new THREE.MeshStandardMaterial({ map: getBannerTex('cathay'), roughness: 0.78, metalness: 0.03, side: THREE.DoubleSide }),
      empireBanner: new THREE.MeshStandardMaterial({ map: getBannerTex('empire'), roughness: 0.78, metalness: 0.03, side: THREE.DoubleSide }),
      skavBanner: new THREE.MeshStandardMaterial({ map: getBannerTex('skaven'), roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide }),
      rope: new THREE.MeshStandardMaterial({ map: ropeT.map, bumpMap: ropeT.bumpMap, bumpScale: 0.028, roughness: 0.96, metalness: 0.0 }),
      skin: new THREE.MeshStandardMaterial({ color: 0x7d553a, roughness: 0.84, metalness: 0.0 }),
      ratSkin: new THREE.MeshStandardMaterial({ color: 0x3b2c23, roughness: 0.92, metalness: 0.0 }),
      corpseCloth: new THREE.MeshStandardMaterial({ map: stoneT.map, color: 0x454038, roughness: 0.96, metalness: 0.0 }),
      beardWhite: new THREE.MeshStandardMaterial({ color: 0x8a8275, roughness: 0.94, metalness: 0.0 }),
      beardAuburn: new THREE.MeshStandardMaterial({ color: 0x5c2c14, roughness: 0.94, metalness: 0.0 }),
      leather: new THREE.MeshStandardMaterial({ color: 0x26180f, roughness: 0.88, metalness: 0.03 }),
      warpstone: new THREE.MeshStandardMaterial({ color: 0x0f6e1c, emissive: 0x0c8a22, emissiveIntensity: 0.48, roughness: 0.28, metalness: 0.14 }),
      warpArc: new THREE.MeshStandardMaterial({ color: 0x1bb836, emissive: 0x14aa2c, emissiveIntensity: 0.65, roughness: 0.2 }),
      flameOuter: new THREE.MeshStandardMaterial({ color: 0x8f2406, emissive: 0x881c04, emissiveIntensity: 0.56, roughness: 0.5, transparent: true, opacity: 0.86 }),
      flameInner: new THREE.MeshStandardMaterial({ color: 0xc2620c, emissive: 0xaa4406, emissiveIntensity: 0.64, roughness: 0.4 }),
      ember: new THREE.MeshStandardMaterial({ color: 0x7a2206, emissive: 0x902804, emissiveIntensity: 0.55, roughness: 0.55 }),
      smoke: new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 1.0, transparent: true, opacity: 0.24, depthWrite: false }),
      bombRed: new THREE.MeshStandardMaterial({ map: rustT.map, color: 0x8a2418, roughness: 0.54, metalness: 0.28 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x5885ad, roughness: 0.18, metalness: 0.28, transparent: true, opacity: 0.72 }),
      verdigris: new THREE.MeshStandardMaterial({ map: copperT.map, color: 0x3e6f62, roughness: 0.66, metalness: 0.36 }),
      lapis: new THREE.MeshStandardMaterial({ map: catFabT.map, color: 0x1e4472, roughness: 0.56, metalness: 0.18 }),
      turquoise: new THREE.MeshStandardMaterial({ map: catFabT.map, color: 0x125a54, emissive: 0x0a3c38, emissiveIntensity: 0.26, roughness: 0.38, metalness: 0.18 }),
      spectral: new THREE.MeshStandardMaterial({ color: 0x166e58, emissive: 0x0a5644, emissiveIntensity: 0.36, transparent: true, opacity: 0.58, roughness: 0.35, side: THREE.DoubleSide, depthWrite: false }),
      plague: new THREE.MeshStandardMaterial({ map: stoneT.map, color: 0x2a6a0c, emissive: 0x1b4e06, emissiveIntensity: 0.36, roughness: 0.42, metalness: 0.08 }),
      bloodFire: new THREE.MeshStandardMaterial({ color: 0x7e1806, emissive: 0x861602, emissiveIntensity: 0.46, roughness: 0.48 }),
      magma: new THREE.MeshStandardMaterial({ color: 0x8e2806, emissive: 0x8e2204, emissiveIntensity: 0.48, roughness: 0.48 }),
      jade: new THREE.MeshStandardMaterial({ map: catFabT.map, color: 0x1c5246, roughness: 0.58, metalness: 0.18 }),
    };
  }

  function enableShadow(root) {
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return root;
  }

  function addTube(parent, pts, r, mat, seg = 14) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat);
    parent.add(m); return m;
  }

  // ----- Sculpted Miniature Micro-Detail Helpers -----
  function addBoltRow(parent, pts, r, mat) {
    const g = new THREE.SphereGeometry(r, 6, 5);
    for (const [x, y, z] of pts) {
      const b = new THREE.Mesh(g, mat); b.position.set(x, y, z); parent.add(b);
    }
  }

  function addChain(parent, p1, p2, links, linkR, mat) {
    const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const g = new THREE.TorusGeometry(linkR, linkR * 0.28, 5, 8);
    const up = new THREE.Vector3(0, 1, 0);
    const qBase = new THREE.Quaternion().setFromUnitVectors(up, dir);
    for (let i = 0; i < links; i++) {
      const t = (i + 0.5) / links;
      const m = new THREE.Mesh(g, mat);
      m.position.lerpVectors(a, b, t);
      // Slight natural catenary sag
      m.position.y -= Math.sin(t * Math.PI) * a.distanceTo(b) * 0.08;
      m.quaternion.copy(qBase);
      if (i % 2) m.rotateY(Math.PI / 2);
      parent.add(m);
    }
  }

  // Authentic sculpted LatheGeometry cannon/mortar barrel with astragal rings, flare & cascabel knob
  function addLatheBarrel(parent, profilePairs, mat, trimMat, seg = 24) {
    const pts = profilePairs.map(([r, y]) => new THREE.Vector2(r, y));
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);
    parent.add(mesh);
    if (trimMat) {
      for (const [r, y] of profilePairs) {
        if (r > 0.09 && y > profilePairs[0][1] + 0.08 && y < profilePairs[profilePairs.length - 1][1] - 0.06) {
          // Optional reinforcing ring at key stations
        }
      }
    }
    return mesh;
  }

  function addSmokePlume(parent, M, x, y, z, count = 4) {
    const puffs = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + i * 0.065, 1), M.smoke);
      m.position.set(x + Math.sin(i * 1.4) * 0.05, y + 0.14 + i * 0.22, z - i * 0.09);
      m.userData.baseY = m.position.y; m.userData.ph = i * 1.3;
      parent.add(m); puffs.push(m);
    }
    return puffs;
  }

  function makeDwarfCrew(M, o = {}) {
    const g = new THREE.Group();
    const boots = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.20), M.leather);
    boots.position.y = 0.045; g.add(boots);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.30, 12), o.armor || M.iron);
    body.position.y = 0.23; g.add(body);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.025, 6, 14), M.gold);
    belt.rotation.x = Math.PI / 2; belt.position.y = 0.16; g.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), M.gold);
    buckle.position.set(0, 0.16, 0.17); g.add(buckle);
    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), o.trim || M.brass);
      sh.scale.set(1.18, 0.85, 1.0); sh.position.set(sx * 0.18, 0.32, 0); g.add(sh);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.015, 6, 12), M.gold);
      rim.position.set(sx * 0.18, 0.30, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.19, 8), o.armor || M.iron);
      arm.position.set(sx * 0.21, 0.22, 0.05); arm.rotation.z = sx * 0.22; arm.rotation.x = -0.35; g.add(arm);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), M.skin);
    head.position.y = 0.44; g.add(head);
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.106, 0.12, 10), o.helm || M.gold);
    helm.position.y = 0.49; g.add(helm);
    const helmRim = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.016, 6, 12), M.brass);
    helmRim.rotation.x = Math.PI / 2; helmRim.position.y = 0.45; g.add(helmRim);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.09, 0.18), M.redCloth);
    crest.position.y = 0.56; g.add(crest);
    if (o.horns) {
      for (const sx of [-1, 1]) addTube(g, [[sx * 0.09, 0.49, 0], [sx * 0.16, 0.54, 0.01], [sx * 0.19, 0.63, 0.02]], 0.02, M.bone, 8);
    }
    if (o.goggles) {
      for (const sx of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.009, 6, 10), M.copper);
        rim.position.set(sx * 0.038, 0.455, 0.088); g.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), M.glass);
        lens.position.set(sx * 0.038, 0.455, 0.092); g.add(lens);
      }
    }
    const beardMat = o.beard || M.beardWhite;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.118, 0.28, 10), beardMat);
    beard.rotation.x = Math.PI - 0.12; beard.position.set(0, 0.27, 0.108); g.add(beard);
    for (const sx of [-1, 1]) {
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.015, 0.22, 6), beardMat);
      braid.position.set(sx * 0.058, 0.26, 0.122); braid.rotation.z = sx * -0.15; g.add(braid);
      const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 6), M.gold);
      clasp.position.set(sx * 0.070, 0.19, 0.122); g.add(clasp);
    }
    if (o.cape) {
      const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.40, 8, 1, true, Math.PI * 0.65, Math.PI * 0.7), M.redCloth);
      cape.position.set(0, 0.22, -0.02); g.add(cape);
    }
    return g;
  }

  function makeBrazier(M, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 0.24, 8), M.darkIron);
    stand.position.y = 0.12; g.add(stand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.085, 0.13, 10), M.obsidian);
    bowl.position.y = 0.26; g.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.022, 6, 12), M.brass);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.32; g.add(rim);
    // Decorative iron prongs around fire bowl
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pr = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.024), M.iron);
      pr.position.set(Math.cos(a) * 0.17, 0.34, Math.sin(a) * 0.17); g.add(pr);
    }
    const coals = new THREE.Mesh(new THREE.SphereGeometry(0.125, 8, 6), M.ember);
    coals.scale.set(1, 0.42, 1); coals.position.y = 0.31; g.add(coals);
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.060 - i * 0.008, 0.24 + (i % 2) * 0.06, 7), M.flameOuter);
      const a = (i / 4) * Math.PI * 2;
      outer.position.set(Math.cos(a) * 0.04, 0.41, Math.sin(a) * 0.04); outer.userData.ph = i * 1.6;
      g.add(outer); flames.push(outer);
    }
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.050, 0.18, 7), M.flameInner);
    core.position.set(0, 0.39, 0); core.userData.ph = 0.8;
    g.add(core); flames.push(core);
    return { g, flames };
  }

  // High-detail iron-tired spoked wheel with hub bolts & spoke sockets
  function makeSpokedWheel(M, r, width, spokes) {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(r, width * 0.34, 10, 32), M.darkIron);
    tire.rotation.y = Math.PI / 2; g.add(tire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, width * 0.30, 8, 32), M.wood);
    rim.rotation.y = Math.PI / 2; g.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.26, width * 1.55, 14), M.iron);
    hub.rotation.z = Math.PI / 2; g.add(hub);
    const hubBand = new THREE.Mesh(new THREE.TorusGeometry(r * 0.25, width * 0.09, 6, 14), M.brass);
    hubBand.rotation.y = Math.PI / 2; hubBand.position.x = width * 0.62; g.add(hubBand);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 10, 8), M.gold);
    cap.scale.set(0.65, 1, 1); cap.position.x = width * 0.78; g.add(cap);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.046, r * 1.72, 7), M.wood);
      sp.rotation.x = a; g.add(sp);
      // Outer tire bolt head at each spoke end
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), M.brass);
      bolt.position.set(width * 0.32, Math.sin(a) * r * 0.99, Math.cos(a) * r * 0.99); g.add(bolt);
    }
    return g;
  }

  // ==================== 1. GRAND CATHAY SKY LANTERN (Overhauled) ====================
  function buildSkyLantern(o = {}) {
    const M = mats(), root = new THREE.Group(), floatG = new THREE.Group();
    root.add(floatG);
    const silkT = getLanternSilkTex();
    const silkMat = new THREE.MeshStandardMaterial({
      map: silkT.map, bumpMap: silkT.bumpMap, bumpScale: 0.05,
      emissive: new THREE.Color(0xc86010), emissiveMap: silkT.emissiveMap, emissiveIntensity: 0.62,
      roughness: 0.78, metalness: 0.08,
    });
    const prof = [
      new THREE.Vector2(0.0, 2.02), new THREE.Vector2(0.46, 2.10), new THREE.Vector2(0.72, 2.44),
      new THREE.Vector2(0.96, 2.98), new THREE.Vector2(1.09, 3.58), new THREE.Vector2(0.98, 4.14),
      new THREE.Vector2(0.68, 4.50), new THREE.Vector2(0.24, 4.65), new THREE.Vector2(0.0, 4.68),
    ];
    floatG.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), silkMat));
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const pts = prof.slice(1, -1).map((p) => [Math.cos(ang) * (p.x + 0.024), p.y, Math.sin(ang) * (p.x + 0.024)]);
      addTube(floatG, pts, 0.024, M.wood, 18);
      addTube(floatG, [
        [Math.cos(ang) * 0.56, 2.12, Math.sin(ang) * 0.56],
        [Math.cos(ang) * 0.84, 1.96, Math.sin(ang) * 0.84],
        [Math.cos(ang) * 0.90, 2.12, Math.sin(ang) * 0.90],
      ], 0.026, M.gold, 8);
      // Hanging corner lantern tassel
      addChain(floatG, [Math.cos(ang) * 0.84, 1.96, Math.sin(ang) * 0.84], [Math.cos(ang) * 0.84, 1.72, Math.sin(ang) * 0.84], 4, 0.022, M.gold);
      const tBell = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), M.bombRed);
      tBell.position.set(Math.cos(ang) * 0.84, 1.69, Math.sin(ang) * 0.84); floatG.add(tBell);
    }
    for (const [ry, rr] of [[2.12, 0.48], [2.68, 0.84], [3.55, 1.10], [4.36, 0.83]]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.030, 8, 32), M.gold);
      hoop.rotation.x = Math.PI / 2; hoop.position.y = ry; floatG.add(hoop);
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.38, 8), M.obsidian);
    cap.position.y = 4.78; floatG.add(cap);
    const capTrim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.030, 6, 8), M.gold);
    capTrim.rotation.x = Math.PI / 2; capTrim.position.y = 4.61; floatG.add(capTrim);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.06, 0.50, 8), M.gold);
    spire.position.y = 5.12; floatG.add(spire);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), M.gold);
    orb.position.y = 4.96; floatG.add(orb);

    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.22, 0.24, 12), M.brass);
    burner.position.y = 1.82; floatG.add(burner);
    const fireCore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), M.flameInner);
    fireCore.position.y = 1.94; floatG.add(fireCore);
    const lanternLight = new THREE.PointLight(0xff7e20, 0.60, 4.0);
    lanternLight.position.y = 1.88; floatG.add(lanternLight);

    const gond = new THREE.Group(); gond.position.y = 0.62; floatG.add(gond);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 1.66), M.wood);
    hull.position.y = 0.17; gond.add(hull);
    const keel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 1.44), M.obsidian);
    keel.position.y = -0.02; gond.add(keel);
    // Dragon-head sculpted prow finial
    const dNeck = addTube(gond, [[0, 0.20, 0.88], [0, 0.36, 1.18], [0, 0.50, 1.26]], 0.09, M.gold, 8);
    const dHorn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 6), M.gold);
    dHorn.position.set(0, 0.60, 1.24); dHorn.rotation.x = 0.4; gond.add(dHorn);

    for (const sz of [-1, 1]) {
      const prow = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.40, 0.40, 8), M.cathayBlue);
      prow.scale.set(1.06, 1, 0.55); prow.position.set(0, 0.22, sz * 0.88); gond.add(prow);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.22, 0.06), M.gold);
      rail.position.set(0, 0.44, sz * 0.82); gond.add(rail);
      for (const sx of [-1, 1]) {
        addTube(gond, [[sx * 0.60, 0.40, sz * 0.80], [sx * 0.76, 0.60, sz * 0.98], [sx * 0.80, 0.78, sz * 1.00]], 0.028, M.gold, 8);
      }
    }
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 1.60), M.obsidian);
      side.position.set(sx * 0.63, 0.38, 0); gond.add(side);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 1.68), M.gold);
      trim.position.set(sx * 0.63, 0.55, 0); gond.add(trim);
      // Lathe-sculpted long Crane Guns with brass flared muzzles
      const gunG = new THREE.Group(); gunG.position.set(sx * 0.42, 0.46, 0.86); gunG.rotation.x = Math.PI / 2;
      addLatheBarrel(gunG, [[0, 0], [0.048, 0.02], [0.042, 0.35], [0.052, 0.38], [0.036, 0.72], [0.062, 0.84], [0.045, 0.85]], M.darkIron);
      gond.add(gunG);
      // Slung iron-banded crimson dragonfire bombs
      for (const bz of [-0.38, 0, 0.38]) {
        const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), M.bombRed);
        bomb.position.set(sx * 0.38, -0.15, bz); gond.add(bomb);
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.018, 6, 14), M.brass);
        strap.position.set(sx * 0.38, -0.15, bz); gond.add(strap);
      }
      // Side armored shields with rivets & gold trim frames
      for (const sz of [-0.48, 0, 0.48]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.36), M.cathayShield);
        sh.position.set(sx * 0.68, 0.34, sz); gond.add(sh);
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), M.gold);
        boss.position.set(sx * 0.71, 0.34, sz); gond.add(boss);
        addBoltRow(gond, [
          [sx * 0.71, 0.47, sz - 0.12], [sx * 0.71, 0.47, sz + 0.12],
          [sx * 0.71, 0.21, sz - 0.12], [sx * 0.71, 0.21, sz + 0.12],
        ], 0.018, M.brass);
      }
    }
    // 8 catenary suspension iron chains linking gondola corners to balloon lower hoop
    for (const [gx, gz, ang] of [
      [-0.58, -0.76, -Math.PI * 0.75], [0.58, -0.76, -Math.PI * 0.25],
      [-0.58, 0.76, Math.PI * 0.75], [0.58, 0.76, Math.PI * 0.25],
      [-0.60, 0, Math.PI], [0.60, 0, 0], [0, -0.80, -Math.PI / 2], [0, 0.80, Math.PI / 2],
    ]) {
      addChain(floatG, [gx, 1.15, gz], [Math.cos(ang) * 0.48, 2.12, Math.sin(ang) * 0.48], 11, 0.022, M.brass);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 1.50, 8), M.gold);
    mast.position.set(0, 1.05, -0.76); gond.add(mast);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.50, 8), M.gold);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.68, -0.98); gond.add(bar);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.98, 2, 6), M.cathayBanner);
    banner.position.set(0, 1.18, -0.98); banner.rotation.y = Math.PI / 2; gond.add(banner);

    const isMagistrate = o.mount || o.char;
    const crewPos = isMagistrate
      ? [[0, 0.34, 0.40, true], [-0.32, 0.34, -0.26, false], [0.32, 0.34, -0.26, false]]
      : [[-0.30, 0.34, 0.26, false], [0.30, 0.34, 0.26, false], [0, 0.34, -0.26, false]];
    for (const [cx, cy, cz, leader] of crewPos) {
      const fig = new THREE.Group(); fig.position.set(cx, cy, cz);
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.36, 10), leader ? M.redCloth : M.cathayBlue);
      robe.position.y = 0.18; fig.add(robe);
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.022, 6, 12), M.gold);
      sash.rotation.x = Math.PI / 2; sash.position.y = 0.22; fig.add(sash);
      for (const sx of [-1, 1]) {
        const pauld = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.095), leader ? M.gold : M.iron);
        pauld.position.set(sx * 0.11, 0.31, 0); pauld.rotation.z = sx * -0.35; fig.add(pauld);
      }
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), M.skin); hd.position.y = 0.42; fig.add(hd);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, leader ? 0.20 : 0.14, leader ? 0.10 : 0.07, 10), leader ? M.obsidian : M.iron);
      brim.position.y = 0.48; fig.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, leader ? 0.16 : 0.06, 8), leader ? M.gold : M.brass);
      crown.position.y = leader ? 0.57 : 0.53; fig.add(crown);
      if (leader) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.26, 6), M.redCloth);
        plume.position.set(0, 0.66, -0.05); plume.rotation.x = -0.5; fig.add(plume);
        const fan = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10, 0, Math.PI), M.gold);
        fan.position.set(0.17, 0.34, 0.12); fan.rotation.y = 0.35; fig.add(fan);
      }
      gond.add(fig);
    }

    const anim = (t) => {
      floatG.position.y = Math.sin(t * 1.1) * 0.10;
      floatG.rotation.z = Math.sin(t * 0.7) * 0.025;
      floatG.rotation.x = Math.cos(t * 0.55) * 0.016;
      fireCore.scale.setScalar(0.92 + Math.sin(t * 8.5) * 0.08);
      lanternLight.intensity = 0.52 + Math.sin(t * 9.0) * 0.12;
      banner.rotation.y = Math.PI / 2 + Math.sin(t * 2.6) * 0.14;
    };
    return { root: enableShadow(root), anim, height: 5.2, radius: 2.35, centerY: 2.65, snapDist: 10.5, snapYaw: 0.62, snapPitch: 0.12 };
  }

  // ==================== 2. DWARF GYROCOPTER (Overhauled) ====================
  function buildGyrocopter() {
    const M = mats(), root = new THREE.Group(), craft = new THREE.Group();
    craft.position.y = 0.92; root.add(craft);
    const hullProf = [
      new THREE.Vector2(0.0, 0.96), new THREE.Vector2(0.28, 0.90), new THREE.Vector2(0.44, 0.64),
      new THREE.Vector2(0.51, 0.16), new THREE.Vector2(0.47, -0.34), new THREE.Vector2(0.32, -0.68),
      new THREE.Vector2(0.18, -0.92), new THREE.Vector2(0.0, -0.96),
    ];
    const hull = new THREE.Mesh(new THREE.LatheGeometry(hullProf, 24), M.iron);
    hull.rotation.x = Math.PI / 2; hull.scale.set(1.0, 1.0, 0.92); craft.add(hull);
    for (const [bz, br] of [[0.64, 0.44], [0.16, 0.51], [-0.34, 0.47], [-0.68, 0.32]]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(br + 0.008, 0.028, 8, 28), M.brass);
      band.position.z = bz; band.scale.set(1, 0.92, 1); craft.add(band);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rv = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 5), M.gold);
        rv.position.set(Math.cos(a) * (br + 0.022), Math.sin(a) * (br + 0.022) * 0.92, bz); craft.add(rv);
      }
    }
    const grilleRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 18), M.obsidian);
    grilleRing.position.set(0, -0.04, 0.94); craft.add(grilleRing);
    const furnace = new THREE.Mesh(new THREE.CircleGeometry(0.20, 16), M.ember);
    furnace.position.set(0, -0.04, 0.92); craft.add(furnace);
    for (let bx = -0.14; bx <= 0.141; bx += 0.07) {
      const hBar = Math.sqrt(Math.max(0.02, 0.20 * 0.20 - bx * bx)) * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.026, hBar, 0.04), M.obsidian);
      bar.position.set(bx, -0.04, 0.95); craft.add(bar);
    }
    // Lathe-sculpted flared steam gun
    const gunG = new THREE.Group(); gunG.position.set(0, -0.29, 0.84); gunG.rotation.x = Math.PI / 2;
    addLatheBarrel(gunG, [[0.09, 0], [0.095, 0.12], [0.068, 0.16], [0.064, 0.44], [0.082, 0.48], [0.125, 0.66], [0.088, 0.67]], M.darkIron);
    craft.add(gunG);
    const wShape = new THREE.Shape();
    wShape.moveTo(0, -0.22); wShape.lineTo(0.86, -0.12); wShape.lineTo(0.82, 0.14); wShape.lineTo(0, 0.22); wShape.closePath();
    const wGeoR = normalizeBoxUV(new THREE.ExtrudeGeometry(wShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 }), 0.7);
    wGeoR.rotateX(Math.PI / 2);

    for (const sx of [-1, 1]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.76, 16), M.copper);
      tank.rotation.x = Math.PI / 2; tank.position.set(sx * 0.54, -0.04, -0.06); craft.add(tank);
      for (const tz of [-0.32, 0.20]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), M.brass);
        cap.position.set(sx * 0.54, -0.04, tz); craft.add(cap);
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.022, 6, 18), M.obsidian);
        strap.position.set(sx * 0.54, -0.04, tz * 0.45); craft.add(strap);
      }
      addTube(craft, [[sx * 0.54, 0.12, -0.22], [sx * 0.66, 0.36, -0.46], [sx * 0.68, 0.68, -0.58]], 0.050, M.obsidian, 10);
      const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.018, 6, 12), M.brass);
      stackRim.rotation.x = Math.PI / 2; stackRim.position.set(sx * 0.68, 0.68, -0.58); craft.add(stackRim);
      const wing = new THREE.Mesh(wGeoR, M.wood);
      wing.scale.x = sx; wing.position.set(sx * 0.36, -0.18, 0.04); wing.rotation.z = sx * -0.08; craft.add(wing);
      addTube(craft, [[sx * 0.34, -0.40, 0.38], [sx * 0.46, -0.78, 0.52], [sx * 0.46, -0.78, -0.48], [sx * 0.34, -0.40, -0.34]], 0.034, M.obsidian, 12);
    }
    const skidBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.94, 8), M.iron);
    skidBar.rotation.z = Math.PI / 2; skidBar.position.set(0, -0.76, 0.04); craft.add(skidBar);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.195, 1.38, 12), M.iron);
    boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.06, -1.42); craft.add(boom);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.44), M.blueCloth);
    fin.position.set(0, 0.34, -2.02); fin.rotation.x = -0.14; craft.add(fin);
    const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.06), M.gold);
    finTrim.position.set(0, 0.34, -1.82); finTrim.rotation.x = -0.14; craft.add(finTrim);
    const hstab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.28), M.wood);
    hstab.position.set(0, 0.08, -1.94); craft.add(hstab);

    const tailRotor = new THREE.Group(); tailRotor.position.set(0.11, 0.36, -2.08); craft.add(tailRotor);
    const tHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.10, 10), M.brass);
    tHub.rotation.z = Math.PI / 2; tailRotor.add(tHub);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.56, 0.078), M.wood);
      b.rotation.x = (i / 4) * Math.PI * 2; tailRotor.add(b);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.13, 0.56, 12), M.brass);
    mast.position.set(0, 0.66, -0.05); craft.add(mast);
    const mainRotor = new THREE.Group(); mainRotor.position.set(0, 0.94, -0.05); craft.add(mainRotor);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), M.gold);
    cap.scale.set(1, 0.64, 1); mainRotor.add(cap);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.y = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 0.22), M.wood);
      blade.position.x = 0.88; blade.rotation.x = 0.15; arm.add(blade);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.048, 0.23), M.obsidian);
      tip.position.x = 1.58; tip.rotation.x = 0.15; arm.add(tip);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.052, 0.095), M.brass);
      brace.position.x = 0.29; arm.add(brace);
      mainRotor.add(arm);
    }
    const cockpitRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16), M.leather);
    cockpitRim.rotation.x = Math.PI / 2; cockpitRim.position.set(0, 0.42, 0.34); craft.add(cockpitRim);
    const windShield = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.16, 12, 1, true, -Math.PI * 0.4, Math.PI * 0.8), M.glass);
    windShield.position.set(0, 0.50, 0.36); craft.add(windShield);
    const pilot = makeDwarfCrew(M, { armor: M.blueCloth, helm: M.brass, goggles: true, horns: true, beard: M.beardAuburn });
    pilot.position.set(0, 0.16, 0.33); pilot.scale.setScalar(0.84); craft.add(pilot);
    const puffs = addSmokePlume(craft, M, 0.68, 0.72, -0.58, 3);
    const anim = (t) => {
      mainRotor.rotation.y = t * 14.0; tailRotor.rotation.x = t * 20.0;
      craft.position.y = 0.92 + Math.sin(t * 2.1) * 0.07;
      craft.rotation.z = Math.sin(t * 1.4) * 0.036;
      craft.rotation.x = Math.cos(t * 1.7) * 0.022;
      puffs.forEach((p) => { p.position.y = p.userData.baseY + ((t * 0.6 + p.userData.ph) % 0.45); });
    };
    return { root: enableShadow(root), anim, height: 2.15, radius: 1.9, centerY: 1.1, snapDist: 6.2, snapYaw: 0.62, snapPitch: 0.34 };
  }

  // ==================== 3. EMPIRE STEAM TANK (Overhauled) ====================
  function buildSteamTank() {
    const M = mats(), root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const sh = new THREE.Shape();
    sh.moveTo(-1.42, 0.26); sh.lineTo(1.22, 0.26); sh.lineTo(1.58, 0.54); sh.lineTo(1.32, 0.94);
    sh.lineTo(0.32, 1.08); sh.lineTo(-0.98, 1.08); sh.lineTo(-1.40, 0.80); sh.closePath();
    const hullGeo = normalizeBoxUV(new THREE.ExtrudeGeometry(sh, { depth: 1.46, bevelEnabled: true, bevelThickness: 0.085, bevelSize: 0.065, bevelSegments: 2 }), 0.32);
    hullGeo.translate(0, 0, -0.73); hullGeo.rotateY(-Math.PI / 2);
    body.add(new THREE.Mesh(hullGeo, M.darkIron));

    // Side armored sponsons, brass bolt rows, wheel guards & heavy bolted war-wheels
    for (const sx of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 2.58), M.iron);
      skirt.position.set(sx * 0.81, 0.42, -0.05); body.add(skirt);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 2.54), M.gold);
      trim.position.set(sx * 0.81, 0.61, -0.05); body.add(trim);
      const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 2.52), M.brass);
      lowerTrim.position.set(sx * 0.81, 0.25, -0.05); body.add(lowerTrim);
      addBoltRow(body, [
        [sx * 0.90, 0.42, -1.10], [sx * 0.90, 0.42, -0.55], [sx * 0.90, 0.42, 0], [sx * 0.90, 0.42, 0.55], [sx * 0.90, 0.42, 1.08]
      ], 0.025, M.brass);
      const rw = makeSpokedWheel(M, 0.58, 0.22, 10); rw.position.set(sx * 0.84, 0.58, -0.72); body.add(rw);
      const fw = makeSpokedWheel(M, 0.38, 0.18, 8); fw.position.set(sx * 0.78, 0.38, 0.70); body.add(fw);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.13), M.brass);
      lamp.position.set(sx * 0.58, 0.76, 1.34); body.add(lamp);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 8), M.ember);
      lens.position.set(sx * 0.58, 0.76, 1.408); body.add(lens);
      // Side armored towing chain
      addChain(body, [sx * 0.76, 0.54, 1.18], [sx * 0.76, 0.42, 0.62], 6, 0.028, M.obsidian);
    }
    const ram = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.48, 4), M.brass);
    ram.rotation.x = Math.PI / 2; ram.rotation.y = Math.PI / 4; ram.position.set(0, 0.44, 1.58); body.add(ram);
    const shieldPlate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.08), M.gold);
    shieldPlate.position.set(0, 0.73, 1.38); shieldPlate.rotation.x = -0.58; body.add(shieldPlate);
    const bowG = new THREE.Group(); bowG.position.set(0, 0.66, 1.24); bowG.rotation.x = Math.PI / 2;
    addLatheBarrel(bowG, [[0.11, 0], [0.10, 0.25], [0.12, 0.28], [0.088, 0.48], [0.115, 0.54], [0.075, 0.55]], M.iron);
    body.add(bowG);

    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.55, 1.16, 24), M.iron);
    boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 1.16, -0.22); body.add(boiler);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.49, 24, 14), M.iron);
    dome.position.set(0, 1.16, -0.80); body.add(dome);
    for (const bz of [-0.64, -0.18, 0.26]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 8, 28), M.brass);
      band.position.set(0, 1.16, bz); body.add(band);
    }
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.96, 18), M.obsidian);
    stack.position.set(0, 1.74, -0.58); body.add(stack);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.048, 8, 18), M.brass);
    crown.rotation.x = Math.PI / 2; crown.position.set(0, 2.20, -0.58); body.add(crown);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), M.ember);
    glow.rotation.x = -Math.PI / 2; glow.position.set(0, 2.18, -0.58); body.add(glow);
    const puffs = addSmokePlume(body, M, 0, 2.28, -0.58, 4);

    for (const sx of [-1, 1]) {
      addTube(body, [[sx * 0.48, 1.26, -0.58], [sx * 0.68, 1.24, -0.05], [sx * 0.64, 0.98, 0.46]], 0.048, M.copper, 12);
    }
    const turret = new THREE.Group(); turret.position.set(0, 1.10, 0.46); body.add(turret);
    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.58, 0.50, 12), M.obsidian);
    tBase.position.y = 0.25; turret.add(tBase);
    const tRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.040, 8, 20), M.gold);
    tRing.rotation.x = Math.PI / 2; tRing.position.y = 0.48; turret.add(tRing);
    // Lathe-sculpted main Steam Cannon
    const barG = new THREE.Group(); barG.position.set(0, 0.30, 0.14); barG.rotation.x = Math.PI / 2;
    addLatheBarrel(barG, [[0.14, 0], [0.13, 0.42], [0.15, 0.46], [0.11, 0.92], [0.13, 0.96], [0.095, 1.16], [0.132, 1.24], [0.088, 1.26]], M.iron);
    turret.add(barG);

    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), M.brass);
    hatch.position.y = 0.54; turret.add(hatch);
    const cmd = new THREE.Group(); cmd.position.set(0, 0.54, 0);
    const cBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.24, 10), M.redCloth);
    cBody.position.y = 0.12; cmd.add(cBody);
    const cArmor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.16), M.iron);
    cArmor.position.set(0, 0.18, 0.02); cmd.add(cArmor);
    const cHd = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M.skin); cHd.position.y = 0.30; cmd.add(cHd);
    const cHelm = new THREE.Mesh(new THREE.SphereGeometry(0.084, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), M.darkIron);
    cHelm.position.y = 0.31; cmd.add(cHelm);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 6), M.gold);
    plume.rotation.x = -0.5; plume.position.set(0, 0.43, -0.06); cmd.add(plume);
    turret.add(cmd);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 1.32, 6), M.gold);
    pole.position.set(0.46, 1.58, -1.06); body.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.74), M.empireBanner);
    flag.position.set(0.46, 1.90, -1.30); flag.rotation.y = Math.PI / 2; body.add(flag);

    const anim = (t) => {
      body.position.y = Math.sin(t * 26) * 0.006;
      turret.rotation.y = Math.sin(t * 0.6) * 0.15;
      glow.material.emissiveIntensity = 0.76 + Math.sin(t * 7) * 0.2;
      flag.rotation.y = Math.PI / 2 + Math.sin(t * 2.8) * 0.12;
      puffs.forEach((p) => { p.position.y = p.userData.baseY + ((t * 0.5 + p.userData.ph) % 0.55); });
    };
    return { root: enableShadow(root), anim, height: 2.55, radius: 1.95, centerY: 1.12, snapDist: 6.9, snapYaw: 0.72, snapPitch: 0.22 };
  }

  // ==================== 4. DWARF ANVIL OF DOOM (Overhauled) ====================
  function buildAnvilOfDoom() {
    const M = mats(), root = new THREE.Group();
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.26, 2.12), M.stone); step1.position.y = 0.13; root.add(step1);
    const step1Trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.05, 2.16), M.brass); step1Trim.position.y = 0.26; root.add(step1Trim);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 1.68), M.stone); step2.position.y = 0.38; root.add(step2);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.06, 1.74), M.gold); trim.position.y = 0.50; root.add(trim);
    // Corner bronze shield medallions on dais
    for (const sx of [-0.65, 0, 0.65]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10), M.brass);
      m.rotation.x = Math.PI / 2; m.position.set(sx, 0.14, 1.07); root.add(m);
    }
    const allFlames = [];
    const pillarPts = [[-0.88, -0.82], [0.88, -0.82], [-0.88, 0.82], [0.88, 0.82]];
    for (const [px, pz] of pillarPts) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.66, 0.30), M.stone); pil.position.set(px, 0.44, pz); root.add(pil);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.08, 0.37), M.brass); cap.position.set(px, 0.78, pz); root.add(cap);
      const bz = makeBrazier(M, px, 0.80, pz); root.add(bz.g); allFlames.push(...bz.flames);
    }
    // Draped iron chains connecting side pillars
    addChain(root, [-0.88, 0.68, 0.82], [-0.88, 0.68, -0.82], 12, 0.025, M.obsidian);
    addChain(root, [0.88, 0.68, 0.82], [0.88, 0.68, -0.82], 12, 0.025, M.obsidian);

    const runeT = getRuneAnvilTex();
    const anvilMat = new THREE.MeshStandardMaterial({
      map: runeT.map, bumpMap: runeT.bumpMap, bumpScale: 0.018,
      emissive: new THREE.Color(0xe6510a), emissiveMap: runeT.emissiveMap, emissiveIntensity: 0.78,
      metalness: 0.56, roughness: 0.50,
    });
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.14, 0.70), M.obsidian); foot.position.set(0, 0.58, 0.16); root.add(foot);
    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.46), M.obsidian); waist.position.set(0, 0.80, 0.16); root.add(waist);
    const anvilBody = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.34, 0.54), anvilMat); anvilBody.position.set(0, 1.10, 0.16); root.add(anvilBody);
    const face = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.065, 0.58), M.iron); face.position.set(0, 1.28, 0.16); root.add(face);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.56, 12), M.obsidian);
    hornL.rotation.z = Math.PI / 2; hornL.position.set(-0.76, 1.14, 0.16); root.add(hornL);
    const heelR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.46), M.obsidian); heelR.position.set(0.66, 1.15, 0.16); root.add(heelR);

    const runeLight = new THREE.PointLight(0xe85a10, 0.68, 4.0);
    runeLight.position.set(0, 1.40, 0.30); root.add(runeLight);

    const lord = makeDwarfCrew(M, { armor: M.obsidian, trim: M.gold, helm: M.gold, horns: true, cape: true, beard: M.beardWhite });
    lord.position.set(0, 0.52, -0.44); lord.scale.setScalar(1.18);
    const hammerArm = new THREE.Group(); hammerArm.position.set(0.24, 0.36, 0.06);
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.64, 8), M.wood); haft.position.y = 0.22; hammerArm.add(haft);
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.26), M.iron); hHead.position.y = 0.54; hammerArm.add(hHead);
    const hBand = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.05, 0.16), M.ember); hBand.position.y = 0.54; hammerArm.add(hBand);
    const hGold = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.16, 0.04), M.gold); hGold.position.set(0, 0.54, 0.12); hammerArm.add(hGold);
    hammerArm.rotation.x = 0.38; lord.add(hammerArm); root.add(lord);

    for (const sx of [-1, 1]) {
      const grd = makeDwarfCrew(M, { armor: M.blueCloth, trim: M.brass, helm: M.iron, beard: sx < 0 ? M.beardAuburn : M.beardWhite });
      grd.position.set(sx * 0.56, 0.52, -0.34); grd.scale.setScalar(0.95);
      const shG = new THREE.Group(); shG.position.set(sx * 0.20, 0.24, 0.14); shG.rotation.y = sx * -0.25;
      const shPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.032, 14), M.blueCloth);
      shPlate.rotation.x = Math.PI / 2; shG.add(shPlate);
      shG.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 6, 16), M.brass));
      const shBoss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), M.gold); shBoss.position.z = 0.02; shG.add(shBoss);
      grd.add(shG);
      const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.54, 6), M.wood);
      axe.position.set(-sx * 0.20, 0.34, 0.12); axe.rotation.x = 0.2; grd.add(axe);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.17, 0.14), M.iron);
      blade.position.set(-sx * 0.20, 0.54, 0.21); grd.add(blade);
      root.add(grd);
    }

    const anim = (t) => {
      anvilMat.emissiveIntensity = 0.74 + Math.sin(t * 2.8) * 0.24;
      runeLight.intensity = 0.60 + Math.sin(t * 3.4) * 0.18;
      hammerArm.rotation.x = 0.35 + Math.sin(t * 1.9) * 0.22;
      for (const f of allFlames) { f.scale.y = 0.85 + Math.sin(t * 11 + f.userData.ph) * 0.20; f.rotation.z = Math.cos(t * 7 + f.userData.ph) * 0.09; }
    };
    return { root: enableShadow(root), anim, height: 1.95, radius: 1.55, centerY: 0.92, snapDist: 5.8, snapYaw: 0.52, snapPitch: 0.24 };
  }

  // ==================== 5. SKAVEN DOOMWHEEL (Overhauled) ====================
  function buildDoomwheel() {
    const M = mats(), root = new THREE.Group(), frame = new THREE.Group();
    root.add(frame);
    const wheel = new THREE.Group(); wheel.position.set(0, 1.18, 0); frame.add(wheel);

    for (const sx of [-0.46, 0.46]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.10, 10, 32), M.skavWood);
      rim.rotation.y = Math.PI / 2; rim.position.x = sx; wheel.add(rim);
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.20, 0.04, 8, 32), M.darkRust);
      band.rotation.y = Math.PI / 2; band.position.x = sx; wheel.add(band);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 2.22, 7), M.skavWood);
        sp.rotation.x = a; sp.position.x = sx; wheel.add(sp);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.38, 5), M.darkRust);
        spike.position.set(sx * 1.15, Math.sin(a) * 1.30, Math.cos(a) * 1.30);
        spike.rotation.x = -a + Math.PI / 2 + 0.18; wheel.add(spike);
      }
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.20), i % 3 === 0 ? M.darkRust : M.skavWood);
      tread.position.set(0, Math.sin(a) * 1.10, Math.cos(a) * 1.10); tread.rotation.x = -a; wheel.add(tread);
    }
    for (const [rx, rz] of [[-0.22, 0.18], [0.22, -0.14], [0, 0.42]]) {
      const rat = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), M.ratSkin);
      rat.scale.set(0.85, 0.72, 1.5); rat.position.set(rx, -0.82, rz); wheel.add(rat);
    }
    const cage = new THREE.Group(); cage.position.set(0, 1.18, 0); frame.add(cage);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 1.62, 14), M.brass);
    axle.rotation.z = Math.PI / 2; cage.add(axle);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.90), M.skavWood); deck.position.y = -0.30; cage.add(deck);

    for (const sx of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.94, 0.18), M.brass);
      strut.position.set(sx * 0.68, -0.10, 0.16); strut.rotation.x = 0.25; cage.add(strut);
      const gen = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.64, 12), M.verdigris);
      gen.position.set(sx * 0.72, 0.26, 0.36); cage.add(gen);
      for (const cy of [0.10, 0.28, 0.46]) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.030, 6, 16), M.copper);
        coil.rotation.x = Math.PI / 2; coil.position.set(sx * 0.72, cy, 0.36); cage.add(coil);
      }
      addTube(cage, [[sx * 0.72, 0.36, 0.48], [sx * 0.66, 0.32, 1.02], [sx * 0.44, 0.26, 1.42]], 0.044, M.obsidian, 10);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), M.warpstone);
      tip.position.set(sx * 0.44, 0.26, 1.44); cage.add(tip);
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), M.warpstone);
      crys.scale.set(0.68, 1.55, 0.68); crys.position.set(sx * 0.72, 0.76, 0.36); cage.add(crys);
      addChain(cage, [sx * 0.68, -0.30, 0.28], [sx * 0.72, 0.10, 0.36], 5, 0.022, M.darkRust);
    }
    const arcs = [];
    for (let i = 0; i < 3; i++) {
      const yOff = (i - 1) * 0.08;
      arcs.push(addTube(cage, [[-0.44, 0.26, 1.44], [-0.22, 0.34 + yOff, 1.50], [-0.02, 0.18 - yOff, 1.45], [0.20, 0.36 + yOff * 0.5, 1.52], [0.44, 0.26, 1.44]], 0.011, M.warpArc, 14));
    }
    const warpLight = new THREE.PointLight(0x1ee83b, 0.64, 4.2); warpLight.position.set(0, 0.45, 1.15); cage.add(warpLight);
    const pilot = new THREE.Group(); pilot.position.set(0, -0.24, 0.05);
    const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.42, 8), M.redCloth); pBody.position.y = 0.21; pilot.add(pBody);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.16), M.brass); pack.position.set(0, 0.28, -0.15); pilot.add(pack);
    const pHood = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.28, 8), M.redCloth); pHood.position.set(0, 0.50, -0.02); pHood.rotation.x = -0.25; pilot.add(pHood);
    const pSnout = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.16, 7), M.ratSkin); pSnout.rotation.x = Math.PI / 2; pSnout.position.set(0, 0.42, 0.12); pilot.add(pSnout);
    for (const sx of [-1, 1]) {
      const gog = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), M.warpArc);
      gog.position.set(sx * 0.048, 0.455, 0.088); pilot.add(gog);
    }
    cage.add(pilot);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 1.12, 6), M.brass); pole.position.set(0, 0.85, -0.52); cage.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.66), M.skavBanner);
    flag.position.set(0, 1.18, -0.74); flag.rotation.y = Math.PI / 2; cage.add(flag);

    const anim = (t) => {
      wheel.rotation.x = t * 1.45; frame.position.y = Math.sin(t * 14) * 0.014;
      warpLight.intensity = 0.54 + Math.sin(t * 19) * 0.20;
      arcs.forEach((a, i) => { a.visible = Math.sin(t * 23 + i * 2.1) > -0.2; a.rotation.x = Math.sin(t * 31 + i) * 0.18; });
      flag.rotation.y = Math.PI / 2 + Math.sin(t * 3.8) * 0.15;
    };
    return { root: enableShadow(root), anim, height: 2.55, radius: 1.8, centerY: 1.25, snapDist: 7.2, snapYaw: 0.68, snapPitch: 0.18 };
  }

  const BUILDERS = {
    'sky-lantern': buildSkyLantern,
    'gyrocopter': buildGyrocopter,
    'steam-tank': buildSteamTank,
    'anvil-of-doom': buildAnvilOfDoom,
    'doomwheel': buildDoomwheel,
  };

  function register(map) {
    for (const [id, fn] of Object.entries(map || {})) {
      SUPPORTED.add(id); BUILDERS[id] = fn;
    }
  }

  function mountTpl(mountName) {
    const s = String(mountName || '');
    if (!s) return null;
    // Only override hard-surface custom mounts; all monster/dragon rides use the game's real baked 3D models
    if (/sky lantern/i.test(s)) return SUPPORTED.has('sky-lantern') ? 'sky-lantern' : null;
    return null;
  }

  return {
    has: (tpl) => (typeof WorldGLB !== 'undefined' && WorldGLB.has(tpl)) || SUPPORTED.has(tpl),
    mountTpl,
    list: () => [...new Set([...SUPPORTED, ...(typeof WorldGLB !== 'undefined' ? WorldGLB.listLoaded() : [])])],
    build: (tpl, opts) => {
      if (typeof WorldGLB !== 'undefined' && WorldGLB.has(tpl)) return WorldGLB.build(tpl, opts);
      return BUILDERS[tpl] ? BUILDERS[tpl](opts) : null;
    },
    getEnv,
    register,
    helpers: () => ({ mats, enableShadow, addTube, addBoltRow, addChain, addLatheBarrel, addSmokePlume, makeBrazier, makeSpokedWheel, normalizeBoxUV, makeDwarfCrew, getBannerTex }),
  };
})();
