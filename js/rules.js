// ===== Core tables & dice (Warhammer: The Old World, 1.5) =====
const MM = 1 / 25.4; // mm -> inches
const TABLE_W = 72, TABLE_H = 48;

// Troop type table (models per rank for rank bonus, max rank bonus, unit strength per model)
const TROOP = {
  RI:  { name: 'Regular Infantry',   mpr: 5, maxRB: 2, us: 1, inf: true, rules: ['Press of Battle', 'Massed Infantry', 'Parry'] },
  HI:  { name: 'Heavy Infantry',     mpr: 4, maxRB: 2, us: 1, inf: true, rules: ['Press of Battle', 'Massed Infantry', 'Parry', 'Steady in the Ranks'] },
  MI:  { name: 'Monstrous Infantry', mpr: 3, maxRB: 2, us: 3, inf: true, rules: [] },
  LCa: { name: 'Light Cavalry',      mpr: 5, maxRB: 1, us: 2, cav: true, rules: [] },
  HCa: { name: 'Heavy Cavalry',      mpr: 4, maxRB: 1, us: 2, cav: true, rules: [] },
  MCa: { name: 'Monstrous Cavalry',  mpr: 3, maxRB: 1, us: 3, cav: true, rules: [] },
  LCh: { name: 'Light Chariot',      mpr: 3, maxRB: 1, us: 3, chariot: true, rules: [] },
  HCh: { name: 'Heavy Chariot',      mpr: 0, maxRB: 0, us: 5, chariot: true, rules: [] },
  MCr: { name: 'Monstrous Creature', mpr: 0, maxRB: 0, us: 'W', rules: [] },
  Be:  { name: 'Behemoth',           mpr: 0, maxRB: 0, us: 'W', rules: [] },
  WM:  { name: 'War Machine',        mpr: 0, maxRB: 0, us: 'W', rules: [] },
  Sw:  { name: 'Swarm',              mpr: 0, maxRB: 0, us: 3, rules: ['Immune to Psychology', 'Unbreakable'] },
};

// Default base sizes in mm [width, depth] by troop type (override per unit where known)
const BASE_MM = { RI: [25, 25], HI: [25, 25], MI: [40, 40], LCa: [25, 50], HCa: [30, 60], MCa: [50, 75], LCh: [50, 100], HCh: [50, 100], MCr: [50, 50], Be: [50, 100], WM: [60, 60], Sw: [40, 40] };

// WS vs WS to-hit table (rows attacker 1-10, cols defender 1-10)
const TO_HIT_CC = [
  [4,4,5,5,5,5,5,5,5,5],
  [3,4,4,4,5,5,5,5,5,5],
  [2,3,4,4,4,4,5,5,5,5],
  [2,3,3,4,4,4,4,4,5,5],
  [2,2,3,3,4,4,4,4,4,4],
  [2,2,3,3,3,4,4,4,4,4],
  [2,2,2,3,3,3,4,4,4,4],
  [2,2,2,3,3,3,3,4,4,4],
  [2,2,2,2,3,3,3,3,4,4],
  [2,2,2,2,3,3,3,3,3,4],
];
// S vs T to-wound table (0 = impossible)
const TO_WOUND = [
  [4,5,6,6,6,6,0,0,0,0],
  [3,4,5,6,6,6,6,0,0,0],
  [2,3,4,5,6,6,6,6,0,0],
  [2,2,3,4,5,6,6,6,6,0],
  [2,2,2,3,4,5,6,6,6,6],
  [2,2,2,2,3,4,5,6,6,6],
  [2,2,2,2,2,3,4,5,6,6],
  [2,2,2,2,2,2,3,4,5,6],
  [2,2,2,2,2,2,2,3,4,5],
  [2,2,2,2,2,2,2,2,3,4],
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function toHitCC(ws, wsDef) { return TO_HIT_CC[clamp(ws,1,10)-1][clamp(wsDef,1,10)-1]; }
function toWound(s, t) { return TO_WOUND[clamp(s,1,10)-1][clamp(t,1,10)-1]; }
// BS to-hit: BS1 6+, BS2 5+, BS3 4+, BS4 3+, BS5 2+ (BS6+ handled as 2+ with modifiers on first roll only - simplified to 2+)
function toHitBS(bs) { return clamp(7 - bs, 2, 6); }

// Weapons (rulebook profiles)
const WEAPONS = {
  hand:     { name: 'Hand weapon', cc: true },
  ahw:      { name: 'Additional hand weapon', cc: true, extraA: 1, twoHands: true },
  great:    { name: 'Great weapon', cc: true, s: 2, ap: -2, bane: 1, twoHands: true, strikeLast: true },
  halberd:  { name: 'Halberd', cc: true, s: 1, ap: -1, apChargedTarget: -2, bane: 1, twoHands: true },
  spear:    { name: 'Thrusting spear', cc: true, extraRank: true, noSupportOnCharge: true, iWhenCharged: 1 },
  cavspear: { name: 'Cavalry spear', cc: true, sCharge: 1, apCharge: -1, extraRank: true, noSupportOnCharge: true },
  lance:    { name: 'Lance', cc: true, sCharge: 2, apCharge: -2, baneCharge: 1 },
  flail:    { name: 'Flail', cc: true, sCharge: 2, ap: -2, baneCharge: 1, twoHands: true },
  polearm:  { name: 'Polearm', cc: true, extraRank: true, noSupportOnCharge: true },
  mstar:    { name: 'Morning star', cc: true, ap: -1, sCharge: 1, baneCharge: 1 },
  longspear:{ name: 'Long spear', cc: true, extraRank: true, noSupportOnCharge: true, firstVsCharge: true },
  asrai:    { name: 'Asrai spear', cc: true, ap: -1, extraRank: true, noSupportOnCharge: true, iWhenCharged: 1 },
  throwspear:{ name: 'Throwing spear', cc: true, sCharge: 1, apCharge: -1, extraRank: true, chargeOnly: true },
  wolfhammer:{ name: 'Wolf hammer', cc: true, s: 1, sCharge: 1, ap: -2, twoHands: true },
  // ranged
  handgun:  { name: 'Handgun', range: 24, rs: 4, ap: -1, bane: 1, ponderous: true },
  crossbow: { name: 'Crossbow', range: 30, rs: 4, ap: 0, bane: 2, ponderous: true },
  longbow:  { name: 'Longbow', range: 30, rs: 3, ap: 0, bane: 1, volley: true },
  warbow:   { name: 'Warbow', range: 24, rs: 'S', ap: 0, volley: true },
  shortbow: { name: 'Shortbow', range: 18, rs: 3, ap: 0, quick: true, volley: true },
  pistol:   { name: 'Pistol', range: 12, rs: 4, ap: -1, bane: 1, quick: true },
  brace:    { name: 'Brace of pistols', range: 12, rs: 4, ap: -1, bane: 1, shots: 2, quick: true, ccExtraA: 1 },
  repeater: { name: 'Repeater handgun', range: 24, rs: 4, ap: -1, bane: 1, shots: 3, ponderous: true, unverified: true },
  rxbow:    { name: 'Repeater crossbow', range: 24, rs: 3, ap: 0, bane: 1, shots: 2 },
  javelin:  { name: 'Javelin', range: 12, rs: 'S', ap: 0, quick: true, run: true },
  axes:     { name: 'Throwing axe', range: 9, rs: 'S+1', ap: 0, quick: true },
  throwing: { name: 'Throwing weapon', range: 9, rs: 'S', ap: 0, quick: true, shots: 2, run: true },
  sling:    { name: 'Sling', range: 18, rs: 3, ap: 0, shots: 2 },
};
const ARMOUR = { light: 6, heavy: 5, plate: 4 };

// Parse an equipment string like "Hand weapons, Lances, Shields" into weapon keys + armour bits
function parseKit(str) {
  const s = str.toLowerCase();
  const k = { cc: [], ranged: [], shield: false, armour: 7, barding: false };
  const has = (re) => re.test(s);
  if (has(/additional hand weapon/)) k.cc.push('ahw');
  if (has(/great weapon/)) k.cc.push('great');
  if (has(/halberd/)) k.cc.push('halberd');
  if (has(/thrusting spear/)) k.cc.push('spear');
  if (has(/cavalry spear/)) k.cc.push('cavspear');
  if (has(/\blances?\b/)) k.cc.push('lance');
  if (has(/\bflails?\b/)) k.cc.push('flail');
  if (has(/wolf hammer/)) k.cc.push('wolfhammer');
  if (has(/polearms?\b/)) k.cc.push('polearm');
  // other armies' weapons, mapped to the closest standard weapon
  if (!k.cc.includes('great') && has(/great (hammers?|axes?)|gromril great axe|two-handed|executioner'?s? (axe|blade)|draich|great blade|greatswords?/)) k.cc.push('great');
  if (!k.cc.includes('spear') && !k.cc.includes('cavspear')) { if (has(/hunting spears?/)) k.cc.push('cavspear'); else if (has(/long spears?/)) k.cc.push('longspear'); else if (has(/asrai spears?/)) k.cc.push('asrai'); else if (has(/throwing spears?/)) k.cc.push('throwspear'); else if (has(/(^|, )(spears|elven spears|ithilmar spears|handmaiden's spear)\b/)) k.cc.push('spear'); }
  if (!k.cc.includes('halberd') && has(/glaives?|bill|swords? of hoeth/)) k.cc.push('halberd');
  if (!k.ranged.length && has(/drakegun|leadbelcher|iron hail gun|crane gun|jezzail|warplock|blunderbuss|fireglaive|hailshot|handgonne|fire lance/)) k.ranged.push('handgun');
  if (!k.ranged.length && has(/repeater crossbow|repeating crossbow/)) k.ranged.push('rxbow');
  if (!k.ranged.length && has(/crossbows?/)) k.ranged.push('crossbow');
  if (!k.ranged.length && has(/(^|, )(bows|elven bows|asrai longbows|great bows?)\b/)) k.ranged.push('longbow');
  if (!k.ranged.length && has(/slings?\b/)) k.ranged.push('sling');
  if (!k.ranged.length && has(/javelins?|throwing axes|throwing stars|throwing knives|blowpipes?/)) k.ranged.push(has(/javelin/) ? 'javelin' : has(/throwing axe/) ? 'axes' : 'throwing');
  if (has(/morning star/)) k.cc.push('mstar');
  if (has(/shields?\b/)) k.shield = true;
  if (has(/repeater handgun/)) k.ranged.push('repeater');
  else if (has(/handgun/)) k.ranged.push('handgun');
  if (has(/crossbow/) && !k.ranged.includes('rxbow')) k.ranged.push('crossbow');
  if (has(/longbow/)) k.ranged.push('longbow');
  if (has(/warbow/)) k.ranged.push('warbow');
  if (has(/shortbow/)) k.ranged.push('shortbow');
  if (has(/brace of pistols/)) k.ranged.push('brace');
  else if (has(/\bpistols?\b/)) k.ranged.push('pistol');
  if (has(/throwing weapons/)) k.ranged.push('throwing');
  if (has(/full plate/)) k.armour = 4; else if (has(/heavy armour/)) k.armour = 5; else if (has(/light armour/)) k.armour = 6;
  const m = s.match(/(\d)\+/); if (m) k.armour = +m[1];
  if (has(/barding/)) k.barding = true;
  return typeof bigKit === 'function' ? bigKit(s, k) : k;
}

// ===== Dice with log =====
let RNG = Math.random;
function d6() { return 1 + Math.floor(RNG() * 6); }
function roll(n) { const r = []; for (let i = 0; i < n; i++) r.push(d6()); return r; }
function sum(a) { return a.reduce((x, y) => x + y, 0); }
// Dice shown to the player: the numbers are rolled here, then the UI (if any) animates them; when it's the player's roll the UI waits for a tap.
let DICE_HOOK = null;
async function rollShow(n, info = {}) { const r = roll(n); if (DICE_HOOK && n > 0) await DICE_HOOK(r, info); return r; }
async function d6Show(info) { return (await rollShow(1, info))[0]; }

// ===== Geometry (all units in inches; screen y grows downward) =====
const V = {
  add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y }),
  sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y }),
  mul: (a, k) => ({ x: a.x * k, y: a.y * k }),
  dot: (a, b) => a.x * b.x + a.y * b.y,
  len: (a) => Math.hypot(a.x, a.y),
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  rot: (a, t) => ({ x: a.x * Math.cos(t) - a.y * Math.sin(t), y: a.x * Math.sin(t) + a.y * Math.cos(t) }),
};
const fwd = (a) => ({ x: Math.cos(a), y: Math.sin(a) });
const rightV = (a) => ({ x: -Math.sin(a), y: Math.cos(a) }); // unit's own right-hand side
function normAng(t) { while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t; }

// A footprint: front-centre p, facing a, width w, depth d.
function corners(fp) {
  const f = fwd(fp.a), r = rightV(fp.a);
  // NOTE: with screen y-down, rightV is the unit's left when viewed from above facing f; we name corners explicitly
  const L = V.sub(fp.p, V.mul(r, fp.w / 2)), R = V.add(fp.p, V.mul(r, fp.w / 2));
  return { fl: L, fr: R, br: V.sub(R, V.mul(f, fp.d)), bl: V.sub(L, V.mul(f, fp.d)) };
}
function poly(fp) { const c = corners(fp); return [c.fl, c.fr, c.br, c.bl]; }
function centre(fp) { return V.sub(fp.p, V.mul(fwd(fp.a), fp.d / 2)); }

// two convex shapes: do they overlap? (no memory is used, this runs very often)
function polysOverlap(A, B, eps = 1e-6) {
  for (let s = 0; s < 2; s++) { const P = s ? B : A, n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1 === n ? 0 : i + 1], x = a.y - b.y, y = b.x - a.x; let a1 = Infinity, a2 = -Infinity, b1 = Infinity, b2 = -Infinity; for (let k = 0; k < A.length; k++) { const v = A[k].x * x + A[k].y * y; if (v < a1) a1 = v; if (v > a2) a2 = v; } for (let k = 0; k < B.length; k++) { const v = B[k].x * x + B[k].y * y; if (v < b1) b1 = v; if (v > b2) b2 = v; } if (a2 <= b1 + eps || b2 <= a1 + eps) return false; } }
  return true;
}
function segPointDist(p, a, b) {
  const ab = V.sub(b, a), t = clamp(V.dot(V.sub(p, a), ab) / (V.dot(ab, ab) || 1e-9), 0, 1);
  return V.dist(p, V.add(a, V.mul(ab, t)));
}
function segSegDist(a, b, c, d) {
  if (segIntersect(a, b, c, d)) return 0;
  return Math.min(segPointDist(a, c, d), segPointDist(b, c, d), segPointDist(c, a, b), segPointDist(d, a, b));
}
function segIntersect(p1, p2, p3, p4) {
  const d = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}
function polyDist(A, B) { // convex shapes that do not overlap are nearest at a corner of one of them
  if (polysOverlap(A, B)) return 0; let m = Infinity;
  for (let s = 0; s < 2; s++) { const P = s ? B : A, Q = s ? A : B, n = Q.length; for (let j = 0; j < n; j++) { const a = Q[j], b = Q[j + 1 === n ? 0 : j + 1], ex = b.x - a.x, ey = b.y - a.y, L = ex * ex + ey * ey || 1e-9; for (let i = 0; i < P.length; i++) { const px = P[i].x - a.x, py = P[i].y - a.y; let t = (px * ex + py * ey) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = px - t * ex, dy = py - t * ey, d = dx * dx + dy * dy; if (d < m) m = d; } } }
  return Math.sqrt(m);
}
function pointInPoly(p, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if (((a.y > p.y) !== (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) inside = !inside;
  }
  return inside;
}
function segHitsPoly(a, b, P) {
  if (pointInPoly(a, P) || pointInPoly(b, P)) return true;
  for (let i = 0; i < P.length; i++) if (segIntersect(a, b, P[i], P[(i + 1) % P.length])) return true;
  return false;
}
// Local coords of point q relative to footprint: x = along unit's rightV, y = forward from front edge
function local(fp, q) { const d = V.sub(q, fp.p); return { x: V.dot(d, rightV(fp.a)), y: V.dot(d, fwd(fp.a)) }; }

// Which arc of footprint fp contains point q. Arcs are bounded by lines extended diagonally (45 deg) from the corners.
function arcOf(fp, q) {
  const l = local(fp, q); // y forward from front edge; back edge at y = -d
  const hw = fp.w / 2, cy = -fp.d / 2;
  // shift so centre at origin; corner diagonals at 45 degrees from each corner
  const x = l.x, y = l.y;
  if (y >= 0 && Math.abs(x) - hw <= y) return 'front';
  if (y <= -fp.d && Math.abs(x) - hw <= (-fp.d - y)) return 'rear';
  if (y > -fp.d && y < 0) return x < 0 ? 'left' : 'right';
  // in diagonal wedges beyond corners: decide by which is closer to the 45 line
  if (y >= 0) return x < 0 ? 'left' : 'right';
  return x < 0 ? 'left' : 'right';
}
// Is any part of target polygon inside the front arc of fp?
function inFrontArc(fp, targetPoly) {
  const pts = [];
  for (let i = 0; i < targetPoly.length; i++) { const a = targetPoly[i], b = targetPoly[(i + 1) % targetPoly.length]; for (let t = 0; t <= 1.0001; t += 0.125) pts.push(V.add(a, V.mul(V.sub(b, a), t))); }
  return pts.some((q) => { const l = local(fp, q); return l.y > 0 && Math.abs(l.x) - fp.w / 2 <= l.y; });
}
function insideTable(P, margin = 0) { return P.every((q) => q.x >= -margin && q.x <= TABLE_W + margin && q.y >= -margin && q.y <= TABLE_H + margin); }

// ===== Game state & rules engine =====
const G = { turnNo: 0, units: [], combats: [], round: 1, active: 0, phase: 'deploy', sub: '', logLines: [], first: 0, sides: [], uidSeq: 1, over: false, onLog: null, onChange: null };
function log(msg, cls = '') { G.logLines.push({ msg, cls, r: G.round, s: G.active }); if (G.onLog) G.onLog(msg, cls); }
const fmt = (x) => (Math.round(x * 100) / 100).toFixed(2) + '"';
const dstr = (a) => '[' + a.join(',') + ']';

// ---------- Unit construction ----------
function tplOf(army, id) { return UNIT_DATA[army][id]; }
function parseRules(str) { // split on commas not inside parentheses
  const out = []; let depth = 0, cur = '';
  for (const ch of str || '') { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) out.push(cur.trim());
  return out.map((r) => r.replace(/^"|"$/g, '').replace(/\s*\{.*?\}/g, ''));
}
function splitProfiles(tpl) { // first line: the rider (or the chariot); a line without Toughness and Leadership is the beast; a chariot's other lines are its crew
  const ps = tpl.profiles, tt = tpl.tt || 'RI', rest = ps.slice(1), count = (p) => +((p.name.match(/x(\d)/) || [0, 1])[1]); const out = { rf: ps[0], champ: null, mount: null, body: null, crew: null, crews: [] };
  if (/Ca$|Ch$/.test(tt)) out.mount = rest.find((p) => p.t == null && p.w == null && p.ld == null) || null;
  if (tt === 'WM') { const c = ps[1] || ps[0]; out.rf = { ...c, w: ps[0].w, a: c.a || 3 }; out.mech = { t: ps[0].t, name: ps[0].name }; return out; }
  if (/^(MCr|Be)$/.test(tt)) { out.crews = rest.filter((p) => p.ws != null).map((p) => ({ prof: p, n: count(p) })); out.crew = out.crews.length ? out.crews[0].prof : null; return out; }
  if (/Ch$/.test(tt)) { out.body = ps[0]; out.crews = rest.filter((p) => p !== out.mount && p.ws != null && !/^master/i.test(p.name)).map((p) => ({ prof: p, n: count(p) })); out.crew = out.crews.length ? out.crews[0].prof : null; }
  else out.champ = rest.find((p) => p !== out.mount) || null;
  return out;
}

// battles saved by an older version get their riders, beasts and crews looked up again
function reprofile(u) { const t = (UNIT_DATA[u.army] || {})[u.tpl]; if (!t) return; const pr = splitProfiles(t); u.champProf = pr.champ; u.mountProf = pr.mount; u.crewProf = pr.crew; u.crews = pr.crews; u.mech = pr.mech || null; if (pr.crew && !u.crewN) u.crewN = pr.crews[0].n; if (pr.mount && pr.body) u.mountN = +((pr.mount.name.match(/x(\d)/) || [0, 1])[1]); }
function buildUnit(side, army, e) {
  const t = tplOf(army, e.tpl);
  const pr = splitProfiles(t);
  let tt = t.tt || 'RI';
  let soloMount = null;
  if (e.size === 0 && e.chars && e.chars.length === 1 && e.chars[0].mount) {
    const mt = (tplOf(army, e.chars[0].tpl).mounts || []).find((m) => m[0] === e.chars[0].mount);
    if (mt) {
      soloMount = typeof MOUNTS !== 'undefined' ? MOUNTS.resolve(mt) : null;
      const mtt = (soloMount && soloMount.tt) || mt[4];
      if (mtt && TROOP[mtt]) tt = mtt;
    }
  }
  const kitStr = [e.kit || (t.equipment.find((x) => x[3]) || [''])[0], e.armour || (t.armor.find((x) => x[3]) || [''])[0], ...(e.extras || [])].join(', ');
  const kit = parseKit(kitStr);
  const bmm = e.base || BASE_MM[tt] || [25, 25];
  const u = {
    uid: G.uidSeq++, side, army, tpl: e.tpl, name: e.label || t.name.replace(/\s*\{.*?\}/g, ''), tt, troop: TROOP[tt],
    base: { w: bmm[0] * MM, d: bmm[1] * MM }, baseMM: bmm,
    mech: pr.mech || null, prof: pr.rf, champProf: pr.champ, mountProf: pr.mount, bodyProf: pr.body, crewProf: pr.crew,
    crews: pr.crews, crewN: pr.crew ? pr.crews[0].n + (e.extraCrew || 0) : 0,
    mountN: pr.mount && pr.body ? +(pr.mount.name.match(/x(\d)/) || [0, 1])[1] : 1,
    kit, kitStr, rules: parseRules(t.rules).concat(vowRules(t.rules), e.extraRules || []),
    rf: Math.max(0, e.size - (e.champ ? 1 : 0)), champ: !!e.champ, std: !!e.std, mus: !!e.mus, rfDmg: 0, champDmg: 0,
    chars: [], files: Math.max(1, e.files || Math.min(e.size, 5)), p: { x: 0, y: 0 }, a: 0,
    st: freshState(), points: unitPoints(army, e), dead: false, fled: false,
  };
  for (const c of e.chars || []) { const h = buildChar(army, c); if (h.wizard && !(h.wizard.spells && h.wizard.fixed)) autoSpells(h); u.chars.push(h); }
  // Solo mounted character inherits mount profile, T/W/M stacking, armour/barding, and mount rules (Fly, Terror, Stomp, Impact Hits, Swiftstride, Large Target, Armoured Hide)
  if (e.size === 0 && u.chars.length === 1 && u.chars[0].mountProf) {
    const h = u.chars[0];
    u.mountProf = h.mountProf;
    u.mountTT = h.mountTT || tt;
    if (h.combinedProf) u.prof = { ...u.prof, t: h.combinedProf.t, w: h.combinedProf.w, m: h.combinedProf.mNum || u.prof.m, name: h.name };
    if (h.kit) {
      const isSplitHeavy = ['Be', 'MCr', 'LCh', 'HCh'].includes(tt);
      if (isSplitHeavy) {
        // TOW 1.5: choose better of rider armour vs mount armour (no Armoured Hide stacking)
        const rAv = (h.kit.armour != null ? h.kit.armour : 7) - (h.kit.shield ? 1 : 0);
        const ahR = (h.mountRules || []).find((r) => /^Armoured Hide/i.test(r));
        const mAv = ahR ? 7 - +(ahR.match(/\((\d)\)/) || [0, 1])[1] : 7;
        u.kit.armour = mAv < rAv ? mAv : h.kit.armour;
        u.kit.shield = mAv < rAv ? false : !!h.kit.shield;
        u.kit.barding = false;
      } else {
        u.kit.armour = Math.min(u.kit.armour, h.kit.armour);
        if (h.kit.shield) u.kit.shield = true;
        if (h.kit.barding) u.kit.barding = true;
      }
    }
    for (const r of h.rules || []) {
      const key = r.toLowerCase().split('(')[0].trim();
      if (!u.rules.some((x) => x.toLowerCase().split('(')[0].trim() === key)) u.rules.push(r);
    }
    // Wire Breath Weapon from mounted monster (e.g. Star/Moon/Sun/Black/Forest/Chaos/Zombie Dragon)
    if ((h.mountRules || []).some((r) => /^Breath Weapon/i.test(r)) && !u.kit.ranged.includes('breath')) {
      u.kit.ranged.unshift('breath');
    }
  }
  if (hasRule(u, 'Monster Handlers')) u.handlers = u.crewN; if (hasRule(u, 'Scintillating Sorcery')) u.bound = { name: nameS(u), bound: true, prof: u.prof, rules: [], kit: u.kit, wizard: { level: 1, lore: 'daemons', spells: ['pink'] } };
  if (hasRule(u, 'Close Order') && !hasRule(u, 'Lance Formation') && u.troop.mpr) while (ranks(u) > u.files) u.files++; // battle lines are never deeper than wide
  u.startModels = modelCount(u); u.startRf = u.rf;
  u.startUS = unitStrength(u);
  return u;
}
function buildChar(army, c) {
  const t = tplOf(army, c.tpl);
  const kit = parseKit([c.kit || 'Hand weapon', c.armour || (t.armor.find((x) => x[3]) || [''])[0], ...(c.extras || [])].join(', '));
  if (/Braystaff/.test(t.rules)) kit.armour = Math.min(kit.armour, 5);
  let mountProf = null, mountTT = null, mountRules = [], maxW = t.profiles[0].w || 1, combinedProf = null;
  const rules = parseRules(t.rules);
  if (c.mount) {
    const m = (t.mounts || []).find((x) => x[0] === c.mount);
    const info = m && typeof MOUNTS !== 'undefined' ? MOUNTS.resolve(m) : null;
    if (info) {
      mountProf = info.prof;
      mountTT = info.tt;
      mountRules = info.rules || [];
      if (info.barding) kit.barding = true;
      combinedProf = MOUNTS.combine(t.profiles[0], kit, info);
      if (combinedProf) maxW = combinedProf.w;
      for (const r of mountRules) {
        const key = r.toLowerCase().split('(')[0].trim();
        if (!rules.some((x) => x.toLowerCase().split('(')[0].trim() === key)) rules.push(r);
      }
    } else if (m) {
      if (m[3] && m[3].length) mountProf = m[3][0];
      if (/barded|bretonnian warhorse/i.test(c.mount)) kit.barding = true;
    }
  }
  return { name: c.label || t.name.replace(/\s*\{.*?\}/g, ''), prof: t.profiles[0], combinedProf, kit, w: maxW, maxW, general: !!c.general, bsb: !!c.bsb, rules, mountRules, mountProf, mountTT, mount: c.mount || null, points: charPoints(army, c), wizard: c.wizard ? { ...c.wizard } : null, tpl: c.tpl };
}
function charPoints(army, c) {
  const t = tplOf(army, c.tpl); let p = t.pts;
  const find = (arr, name) => (arr.find((x) => x[0].toLowerCase() === (name || '').toLowerCase()) || [0, 0])[1] || 0;
  p += find(t.equipment, c.kit); p += find(t.armor, c.armour);
  for (const x of c.extras || []) p += find(t.options, x);
  if (c.mount) p += find(t.mounts, c.mount);
  if (c.bsb) p += (t.command.find((x) => /battle standard/i.test(x[0])) || [0, 0])[1] || 0;
  if (c.wizard) p += wizCost(c.tpl, c.wizard.level);
  return p;
}
function unitPoints(army, e) {
  const t = tplOf(army, e.tpl); let per = t.pts;
  const find = (arr, name) => arr.find((x) => x[0].toLowerCase() === (name || '').toLowerCase());
  const k = e.kit ? find(t.equipment, e.kit) : t.equipment.find((x) => x[3]); if (k) per += k[1] || 0;
  const ar = e.armour ? find(t.armor, e.armour) : t.armor.find((x) => x[3]); if (ar) per += ar[1] || 0;
  let flat = 0;
  for (const x of e.extras || []) { const o = find(t.options, x); if (o) { if (o[2]) per += o[1] || 0; else flat += o[1] || 0; } }
  let pts = per * e.size + flat;
  const cmd = (re) => (t.command.find((x) => re.test(x[0])) || [0, 0])[1];
  if (e.champ) pts += cmd(/champion/i); if (e.std) pts += cmd(/standard/i); if (e.mus) pts += cmd(/musician/i);
  for (const c of e.chars || []) pts += charPoints(army, c);
  return pts;
}
function freshState() { return { charged: false, chargeIn: 0, chargeEdge: null, moved: false, marched: false, fleeing: false, stupid: false, shot: false, reformed: false, startPhaseModels: 0, fearTested: false, fearFailed: false, panicked: false, chargedBy: [] }; }
function modelCount(u) { return u.rf + (u.champ ? 1 : 0) + u.chars.length; }
function unitStrength(u) { const per = u.troop.us; if (per === 'W') return u.rf === 0 && u.chars.length === 1 ? (u.chars[0].maxW || u.chars[0].prof.w || 1) : (u.prof.w || 1) * (u.rf + (u.champ ? 1 : 0)) + u.chars.reduce((s, c) => s + (c.maxW || c.prof.w || 1), 0); return per * (u.rf + (u.champ ? 1 : 0)) + u.chars.reduce((s, c) => s + (c.mountTT === 'MCa' ? 3 : c.mountProf ? 2 : 1), 0); }
function ranks(u) { return Math.max(1, Math.ceil(modelCount(u) / Math.max(1, u.files))); }
function fpOf(u, over = {}) { const files = Math.min(over.files || u.files, modelCount(u)) || 1; const rk = Math.ceil(modelCount(u) / files); return { p: over.p || u.p, a: over.a != null ? over.a : u.a, w: files * u.base.w, d: rk * u.base.d }; }
function polyOf(u) { return poly(fpOf(u)); }
function alive(u) { return !u.dead && !u.fled && modelCount(u) > 0; }
function liveUnits(side) { return G.units.filter((u) => alive(u) && (side == null || u.side === side)); }
function Ld(u) { let l = Math.max(u.prof.ld || 0, u.champProf && u.champ ? u.champProf.ld || 0 : 0, u.crewProf ? u.crewProf.ld || 0 : 0, ...u.chars.map((c) => profOf(c).ld)); return l; }
function generalOf(side) { for (const u of liveUnits(side)) for (const c of u.chars) if (c.general) return { unit: u, char: c }; return null; }
// the friendly battle standard within Command range that this unit may use (royal: the Undead version of the rule)
function bsbOf(u) { if (hasRule(u, 'Levies')) return null; for (const v of liveUnits(u.side)) for (const c of v.chars) if (c.bsb && !v.st.fleeing && unitDist(v, u) <= 12) return { u: v, c, royal: c.rules.some((r) => /^(Banner of the King|Wight Banner|Banner of the Count)/i.test(r)) }; return null; }
function bsbNear(u) { return !!bsbOf(u); }
function indomitable(u) { let n = 0; for (const rs of [u.rules, ...u.chars.map((c) => c.rules)]) for (const r of rs) { const m = r.match(/^Indomitable \((\d)\)/i); if (m) n = Math.max(n, +m[1]); } return n; }
function unitDist(a, b) { return polyDist(polyOf(a), polyOf(b)); }
// deeper than wide: a marching column. No rank or close order bonus and no charges, but it marches at three times its Movement
function isColumn(u) { return u.troop.mpr > 0 && hasRule(u, 'Close Order') && !hasRule(u, 'Lance Formation') && ranks(u) > Math.min(u.files, modelCount(u)); }
function rankBonus(u) {
  if (!u.troop.mpr || hasRule(u, 'Skirmishers') || u.st.disrupted || isColumn(u)) return 0;
  const n = modelCount(u), f = u.files; if (f < u.troop.mpr) return 0;
  let full = 0; let rem = n - f; // models behind first rank
  while (rem >= u.troop.mpr) { full++; rem -= f; }
  return Math.min(u.troop.maxRB + (hasRule(u, 'Horde') ? 1 : 0), full);
}

// ---------- Saves ----------

// ---------- Applying wounds ----------
// returns {slain, wounds}
// Blessings of the Lady: 6+ ward (5+ against Strength 5 or more) for blessed Bretonnian units; lost once the unit has fled
function vowRules(str) { const out = []; str = str || '';
  if (/(nehekharan|necromantic) undead/i.test(str)) out.push('Fear', 'Immune to Psychology', 'Unbreakable', 'Unstable', 'No March');
  if (/(^|, )Daemonic(\s*\{[^}]*\})?(,|$)/i.test(str)) out.push('Fear', 'Immune to Psychology', 'Unbreakable', 'Daemonic Instability');
 if (/questing vow|grail vow/i.test(str || '')) out.push('Stubborn'); if (/grail vow/i.test(str || '')) out.push('Immune to Psychology'); return out; }
function vowed(u) { return [u.rules, ...u.chars.map((c) => c.rules)].some((rs) => rs.some((r) => /^(the knight's vow|the questing vow|the grail vow)/i.test(r))); }
function isBlessed(u) { return hasRule(u, 'Blessings of the Lady') && !u.lostBlessing && !!(G.sides[u.side].blessed || hasRule(u, 'The Grail Vow')); }
function blessedWard(u, S) { return isBlessed(u) ? (S >= 5 ? 5 : 6) : 0; }
function lanceActive(u) { return hasRule(u, 'Lance Formation') && !u.st.disrupted && !u.st.fleeing && modelCount(u) >= 3 && !engagedWith(u).some((e) => e.myEdge !== 'front'); }
function destroyUnit(u, why) {
  if (u.dead) return; if (modelCount(u)) u.lastFp = fpOf(u); u.lastFoes = engagedWith(u).map((e) => e.uid); u.diedTurn = G.turnNo || 0; u.dead = true; log(`✖ ${u.name} ${why}.`, 'bad');
  for (const c of u.chars) { if (c.general) G.sides[u.side].generalDead = true; if (c.bsb) G.sides[u.side].bsbDead = true; }
  removeFromCombats(u); (G.wiped = G.wiped || []).push(u);
}

// ---------- Movement planning ----------
// steps: {t:'fwd'|'back'|'wheel'|'turn'|'reform', d, deg, files}
function planMove(u, steps, opts = {}) {
  let fp = fpOf(u), files = u.files, cost = 0; const M = u.st.moveM || moveOf(u);
  const samples = [poly(fp)];
  for (const s of steps) {
    if (s.t === 'fwd' || s.t === 'back' || s.t === 'left' || s.t === 'right') {
      const dir = s.t === 'fwd' ? fwd(fp.a) : s.t === 'back' ? V.mul(fwd(fp.a), -1) : s.t === 'right' ? rightV(fp.a) : V.mul(rightV(fp.a), -1);
      if (s.t === 'fwd') samples.push(poly({ ...fp, p: V.add(fp.p, V.mul(dir, s.d)), d: fp.d + s.d })); else if (s.t === 'back') samples.push(poly({ ...fp, d: fp.d + s.d })); else samples.push(poly({ ...fp, p: V.add(fp.p, V.mul(dir, s.d / 2)), w: fp.w + s.d }));
      fp = { ...fp, p: V.add(fp.p, V.mul(dir, s.d)) };
      cost += s.t === 'fwd' ? s.d : s.d * 2; // backwards/sideways at half rate
    } else if (s.t === 'wheel') {
      const th = s.deg * Math.PI / 180; const c = corners(fp); const pivot = th > 0 ? c.fr : c.fl;
      const n = Math.max(1, Math.ceil(Math.abs(s.deg) / 5));
      for (let i = 1; i <= n; i++) { const t = th * i / n; samples.push(poly({ ...fp, p: V.add(pivot, V.rot(V.sub(fp.p, pivot), t)), a: fp.a + t })); }
      fp = { ...fp, p: V.add(pivot, V.rot(V.sub(fp.p, pivot), th)), a: fp.a + th };
      cost += fp.w * Math.abs(th);
    } else if (s.t === 'turn') {
      const th = s.deg * Math.PI / 180; const ctr = centre(fp);
      const nm = modelCount(u); const rk = Math.ceil(nm / files);
      if (Math.abs(s.deg) === 90) files = Math.min(nm, rk);
      const w = files * u.base.w, d = Math.ceil(nm / files) * u.base.d; const a = fp.a + th;
      fp = { p: V.add(ctr, V.mul(fwd(a), d / 2)), a, w, d }; samples.push(poly(fp));
      cost += M * Math.abs(s.deg) / 360; // quarter of Movement per 90 degrees
    } else if (s.t === 'reform') {
      const ctr = centre(fp); files = clamp(s.files, 1, modelCount(u));
      const w = files * u.base.w, d = Math.ceil(modelCount(u) / files) * u.base.d;
      fp = { p: V.add(ctr, V.mul(fwd(fp.a), d / 2)), a: fp.a, w, d }; samples.push(poly(fp));
      cost += Math.abs(files - u.files) > 5 ? M : hasRule(u, 'Drilled') ? 0 : M / 2; // up to five files more or fewer: redress the ranks for half the move (free if Drilled); more is a full reform
    }
  }
  if (flyOf(u)) samples.splice(0, samples.length, poly(fp)); // a flier passes over everything and only has to land well
  const res = { fp, files, cost, samples, valid: true, reason: '' };
  const rough = roughFor(u), difficult = !!G.map && samples.some((S) => polyInTerr(S, rough)); res.difficult = difficult;
  const Me = difficult && !hasRule(u, 'Move Through Cover') ? Math.max(1, M - 1) : M;
  if (hasRule(u, 'No March') || isWM(u) || fxm(u, 'noMarch')) opts = { ...opts, march: false };
  const maxMove = opts.march ? Me * marchRate(u) : Me;
  if (cost > maxMove + 0.005) { res.valid = false; res.reason = `Needs ${fmt(cost)} but max is ${fmt(maxMove)}${difficult ? ' (difficult terrain: Movement −1)' : ''}`; }
  if (res.valid && G.map && samples.some((S) => polyInTerr(S, (T) => T.impassable))) { res.valid = false; res.reason = 'Nobody gets through there'; }
  const P = poly(fp);
  if (res.valid && !insideTable(P)) { res.valid = false; res.reason = 'Would leave the table'; }
  if (res.valid) for (const v of G.units) {
    if (v === u || !alive(v)) continue; const Q = polyOf(v);
    if (samples.some((S) => polysOverlap(S, Q))) { res.valid = false; res.reason = `Path collides with ${v.name}`; break; }
    const dd = polyDist(P, Q); if (dd <= 1 + 1e-6) { res.valid = false; res.reason = `Ends within 1" of ${v.name} (${fmt(dd)})`; break; }
  }
  return res;
}
const marchRate = (u) => (isColumn(u) ? 3 : 2);
function moveOf(u) { const fl = flyOf(u); if (fl) return fl; const m = u.mountProf ? u.mountProf.m : u.prof.m || (u.crewProf ? u.crewProf.m : 4) || 4; return u.fxc ? Math.max(1, m + fxm(u, 'm')) : m; }
function enemyWithin(u, d) { return liveUnits(1 - u.side).some((v) => !v.st.fleeing && unitDist(u, v) <= d); }

// ---------- Charges ----------
// A charging unit may wheel once (the path of its outer corner counts), goes straight on until the two units touch and then closes up with a second, free wheel.
// Units that charge the same side of one enemy move together and share the room, so that as many models as possible touch.
function edgeInfo(t, edge) {
  const fp = fpOf(t), c = corners(fp);
  if (edge === 'front') return { a: c.fl, b: c.fr, face: fp.a + Math.PI };
  if (edge === 'rear') return { a: c.br, b: c.bl, face: fp.a };
  if (edge === 'left') return { a: c.bl, b: c.fl, face: fp.a + Math.PI / 2 };   // -rightV side
  return { a: c.fr, b: c.br, face: fp.a - Math.PI / 2 };                           // +rightV side
}
const CHM = { key: '', m: new Map() };
function geoKey() { let s = G.turnNo + '|' + (G.map ? G.map.seed : 0); for (const u of G.units) if (alive(u)) s += '|' + u.uid + ',' + u.p.x.toFixed(3) + ',' + u.p.y.toFixed(3) + ',' + u.a.toFixed(4) + ',' + u.files + ',' + modelCount(u) + (u.st.ereWeGo ? 'e' : '') + (u.fx && u.fx.length ? u.fx.map((e) => e.k).join('.') : ''); if (G.vort) for (const v of G.vort) s += '~' + v.id + ',' + v.p.x.toFixed(2) + ',' + v.p.y.toFixed(2); return s; }
function chMemo(k, fn) { const g = geoKey(); if (CHM.key !== g) { CHM.key = g; CHM.m.clear(); } if (!CHM.m.has(k)) CHM.m.set(k, fn()); return CHM.m.get(k); }
function isSwift(u) { return hasRule(u, 'Swiftstride') && !fxm(u, 'noSwift') && !u.chars.some((c) => !c.mountProf && !['Be', 'MCr', 'MCa', 'HCh', 'LCh'].includes(u.tt)); }
// max: how far away a charge may be declared; top: the best possible roll; avg: a normal roll
function chargeSpan(u) { const M = moveOf(u), swift = isSwift(u), e = u.st.ereWeGo ? 1 : 0, q = quickSl(u); return { M, swift, max: M + 6 + q + (swift ? 3 : 0) + 3 * e, top: M + 6 + q + (swift ? 6 : 0) + 3 * e, avg: M + 4.47 + q + (swift ? 3.5 : 0) + 2 * e }; }
const CBIN = 0.1, LEAD = [0, 3, 6];
// the wheel by th after s1 inches ahead, then straight on: where does the front first touch the target?
function chargeTrack(fp, T, s1, th) {
  const f0 = fwd(fp.a), p0 = V.add(fp.p, V.mul(f0, s1)); let p1 = p0, a1 = fp.a; if (th) { const c = corners({ ...fp, p: p0 }), pv = th > 0 ? c.fr : c.fl; p1 = V.add(pv, V.rot(V.sub(p0, pv), th)); a1 = fp.a + th; }
  const f1 = fwd(a1), r1 = rightV(a1), h = fp.w / 2; let bs = 1e9, bX = null, bq = 0; const hit = (s, X, q) => { if (s > -1e-6 && s < bs - 1e-9) { bs = s; bX = X; bq = q; } };
  for (const X of T) { const dx = X.x - p1.x, dy = X.y - p1.y, q = dx * r1.x + dy * r1.y; if (q <= h + 1e-9 && q >= -h - 1e-9) hit(dx * f1.x + dy * f1.y, X, q); }
  for (const q of [-h, h]) { const cx = p1.x + r1.x * q, cy = p1.y + r1.y * q; for (let i = 0; i < T.length; i++) { const A = T[i], B = T[(i + 1) % T.length], ex = B.x - A.x, ey = B.y - A.y, den = f1.x * ey - f1.y * ex; if (Math.abs(den) < 1e-9) continue; const gx = A.x - cx, gy = A.y - cy, k = (gx * f1.y - gy * f1.x) / den; if (k < -1e-6 || k > 1 + 1e-6) continue; const s = (gx * ey - gy * ex) / den; hit(s, { x: cx + f1.x * s, y: cy + f1.y * s }, q); } }
  return bX && { s: Math.max(0, bs), X: bX, q: bq, p1, a1, f1, s1, th };
}
// every place along one side of the target that a unit can reach, with the shortest way to it (one list per length of the straight start)
function chargeReach(u, t, edge) {
  return chMemo('r' + u.uid + ',' + t.uid + edge, () => {
    const fp = fpOf(u), T = poly(fpOf(t)), E = edgeInfo(t, edge), L = V.dist(E.a, E.b), dir = V.mul(V.sub(E.b, E.a), 1 / L), N = V.mul(fwd(E.face), -1), rd = V.dot(rightV(E.face), dir), w = fp.w, m0 = -w / 2, n = Math.round((L + w) / CBIN) + 1, near = polyDist(poly(fp), T) < w * 1.1, top = chargeSpan(u).top + .01;
    const R = { fly: !!flyOf(u), rough: roughFor(u), edge, a: E.a, face: E.face, dir, L, w, d: fp.d, fp, T, m0, n, lv: [] };
    for (const s1 of LEAD) {
      const cost = new Float64Array(n).fill(1e9), ang = new Float64Array(n); let prev = null, any = false;
      if (!(s1 && polysOverlap(poly({ ...fp, p: V.add(fp.p, V.mul(fwd(fp.a), s1)), d: fp.d + s1 }), T))) for (let g = -90; g <= 90; g += 2.5) {
        const th = g * Math.PI / 180, wc = s1 + w * Math.abs(th); let o = null;
        if (wc < top) { const k = chargeTrack(fp, T, s1, th); if (k && -V.dot(k.f1, N) > .08) { const e = V.sub(k.X, E.a), hh = V.dot(e, N), ex = V.dot(e, dir); if (Math.abs(hh) < .02 && ex > -.02 && ex < L + .02) { o = { m: ex - k.q * rd, cost: wc + k.s, th }; if (near && th) { const c = corners({ ...fp, p: V.add(fp.p, V.mul(fwd(fp.a), s1)) }), pv = th > 0 ? c.fr : c.fl, p0 = V.add(fp.p, V.mul(fwd(fp.a), s1)); for (let z = 1; z <= 6 && o; z++) if (polysOverlap(poly({ ...fp, p: V.add(pv, V.rot(V.sub(p0, pv), th * z / 6)), a: fp.a + th * z / 6 }), T, .01)) o = null; } } } }
        const put = (j, c, a) => { if (j >= 0 && j < n && c < cost[j]) { cost[j] = c; ang[j] = a; any = true; } };
        if (o) { if (prev && Math.abs(o.m - prev.m) < 2.4) { const x = Math.min(o.m, prev.m), y = Math.max(o.m, prev.m); for (let j = Math.ceil((x - m0) / CBIN - 1e-6); j <= Math.floor((y - m0) / CBIN + 1e-6); j++) { const q = y - x < 1e-6 ? 0 : (m0 + j * CBIN - prev.m) / (o.m - prev.m); put(j, prev.cost + (o.cost - prev.cost) * q, prev.th + (o.th - prev.th) * q); } } put(Math.round((o.m - m0) / CBIN), o.cost, o.th); }
        prev = o;
      }
      if (any) R.lv.push({ s1, cost, ang });
    }
    let lo = 1e9; for (const l of R.lv) for (const c of l.cost) if (c < lo) lo = c; R.min = lo; return R;
  });
}
function chargeObstacles(u, t, skip) { if (flyOf(u)) skip = new Set([...(skip || []), ...G.units.map((v) => v.uid)].filter((id) => { const v = unitById(id); return !v || polyDist(polyOf(v), polyOf(t)) > 6; })); const a = centre(fpOf(u)), b = centre(fpOf(t)), c = V.mul(V.add(a, b), .5), rad = V.dist(a, b) / 2 + Math.hypot(fpOf(u).w, fpOf(u).d) + 1; return G.units.filter((v) => v !== u && v !== t && alive(v) && !(skip && skip.has(v.uid)) && !passes(u, v, t) && V.dist(centre(fpOf(v)), c) < rad + Math.hypot(fpOf(v).w, fpOf(v).d) / 2).map(polyOf); }
const passes = (u, v, t) => letsThrough(v, u) && polyDist(polyOf(v), polyOf(t)) > fpOf(u).d + .5;
const houseIn = (P) => !!G.map && polyInTerr(P, (T) => T.impassable);
// the ground a charge passes over: straight start, wheel, run
function chargeSweep(fp, T, s1, th) { const k = chargeTrack(fp, T, s1, th); if (!k) return null; const out = []; const p0 = V.add(fp.p, V.mul(fwd(fp.a), s1)); if (s1) out.push(poly({ ...fp, p: p0, d: fp.d + s1 })); if (th) { const c = corners({ ...fp, p: p0 }), pv = th > 0 ? c.fr : c.fl, z = Math.max(1, Math.ceil(Math.abs(th) / .22)); for (let i = 1; i <= z; i++) out.push(poly({ ...fp, p: V.add(pv, V.rot(V.sub(p0, pv), th * i / z)), a: fp.a + th * i / z })); } const s = Math.max(0, k.s - .02); out.push(poly({ ...fp, p: V.add(k.p1, V.mul(k.f1, s)), a: k.a1, d: fp.d + s })); return { k, polys: out, end: { ...fp, p: V.add(k.p1, V.mul(k.f1, s)), a: k.a1 } }; }
// can the unit end at place j? (its last position must be free, and so must the way there)
function chargeFit(R, j, max, ob, taken) {
  const fp = { p: V.add(R.a, V.mul(R.dir, R.m0 + j * CBIN)), a: R.face, w: R.w, d: R.d }; let P = null;
  for (const l of R.lv) { if (l.cost[j] > max + 1e-6) continue; if (!P) { P = poly(fp); if (!insideTable(P, .01) || houseIn(P) || ob.some((Q) => polysOverlap(P, Q, .02)) || taken.some((Q) => polysOverlap(P, Q, .02))) return null; } const sw = ob.length || G.map ? chargeSweep(R.fp, R.T, l.s1, l.ang[j]) : null; if (sw && sw.polys.some((S) => ob.some((Q) => polysOverlap(S, Q, .03)) || houseIn(S))) continue; return { fp, cost: l.cost[j], s1: l.s1, th: l.ang[j] }; } return null;
}
// how many models of both sides touch (corner to corner counts)
function touching(u, t, R, m) { const l = m - R.w / 2, r = m + R.w / 2, bt = R.edge === 'front' || R.edge === 'rear' ? t.base.w : t.base.d; let a = 0, b = 0; for (let x = l; x < r - .02; x += u.base.w) if (x + u.base.w > -.03 && x < R.L + .03) a++; for (let x = 0; x < R.L - .02; x += bt) if (x + bt > l - .03 && x < r + .03) b++; return { a, b, n: a + b }; }
// share out one side of the target between several chargers. list: [{u, max}]
function solveCharge(list, t, edge, skip, taken = []) {
  const it = list.map((o) => { const R = chargeReach(o.u, t, edge), ob = chargeObstacles(o.u, t, skip), C = []; if (R.min <= o.max + 1e-6) for (let j = 0; j < R.n; j++) { if (!R.lv.some((l) => l.cost[j] <= o.max + 1e-6)) continue; const f = chargeFit(R, j, o.max, ob, taken); if (!f) continue; const m = R.m0 + j * CBIN, k = touching(o.u, t, R, m); if (k.a) C.push({ ...f, k, l: m - R.w / 2, r: m + R.w / 2, v: k.n - .004 * (m - R.L / 2) ** 2 - .004 * f.cost }); } return { u: o.u, C, e: V.dot(V.sub(centre(fpOf(o.u)), R.a), R.dir) }; });
  if (it.some((x) => !x.C.length)) return null;
  const dp = (seq) => { let prev = null; for (const x of seq) { const cur = []; for (const c of x.C) { let back = null; if (prev) { let lo = 0, hi = prev.length; while (lo < hi) { const k = (lo + hi) >> 1; if (prev[k].r <= c.l - .04) lo = k + 1; else hi = k; } if (!lo) continue; back = prev[lo - 1].best; } cur.push({ r: c.r, tot: (back ? back.tot : 0) + c.v, c, back, u: x.u }); } if (!cur.length) return null; cur.sort((a, b) => a.r - b.r); let b = null; for (const q of cur) { if (!b || q.tot > b.tot) b = q; q.best = b; } prev = cur; } const end = prev[prev.length - 1].best, out = []; for (let q = end; q; q = q.back) out.unshift({ u: q.u, ...q.c }); return { tot: end.tot, out }; };
  it.sort((a, b) => a.e - b.e); let best = dp(it); if (!best && it.length > 1 && it.length < 5) { const perm = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]))); for (const s of perm(it)) { const r = dp(s); if (r && (!best || r.tot > best.tot)) best = r; } } return best && best.out;
}
// no room to line up: the unit still reaches the enemy, but only a corner touches and the charge is disordered (no Initiative bonus)
function angledCharge(u, t, edge, max, skip, taken = []) { const R = chargeReach(u, t, edge), ob = chargeObstacles(u, t, skip); let best = null; for (const l of R.lv) for (let j = 0; j < R.n; j += 2) { if (l.cost[j] > max + 1e-6 || (best && l.cost[j] >= best.cost)) continue; const sw = chargeSweep(R.fp, R.T, l.s1, l.ang[j]); if (!sw || sw.polys.some((S) => ob.some((Q) => polysOverlap(S, Q, .03)) || taken.some((Q) => polysOverlap(S, Q, .03)) || houseIn(S)) || !insideTable(poly(sw.end), .01)) continue; best = { u, fp: sw.end, cost: l.cost[j], s1: l.s1, th: l.ang[j], dis: true, k: { a: 1, b: 1, n: 2 } }; } return best; }
// can u charge t, and how? decls: charges already declared this turn (they share the room, and do not stand in the way)
function computeCharge(u, t, decls = []) {
  return chMemo('c' + u.uid + ',' + t.uid + '|' + decls.map((d) => d.u.uid + '>' + d.t.uid).join(), () => {
    const fp = fpOf(u), S = chargeSpan(u), edge = arcOf(fpOf(t), fp.p), gap = unitDist(u, t), no = (reason) => ({ ok: false, reason, edge, dist: gap, gap, ...S, maxR: S.max });
    if (!inFrontArc(fp, poly(fpOf(t)))) return no('It is not in front of this unit'); if (gap > S.max + 1e-6) return no(`Too far: ${fmt(gap)}, and the longest charge is ${S.max}″`); if (isColumn(u)) return no('A marching column cannot charge'); const skip = new Set([u.uid, ...decls.map((d) => d.u.uid)]); const los = losInfo(u, t, skip); if (!los.ok) return no(los.reason === 'Not in front arc' ? 'It is not in front of this unit' : 'It cannot see the target: ' + (los.reason || '').replace(/^Line of sight blocked( by )?/i, 'the view is blocked$1'));
    const mates = decls.filter((d) => d.u !== u && d.t === t && arcOf(fpOf(t), d.u.p) === edge && alive(d.u)); const R = chargeReach(u, t, edge); if (R.min > S.top + 1e-6) return no(`The way there is ${R.min < 1e8 ? fmt(R.min) : 'too'} long`);
    // shortest way that is open
    const ob = chargeObstacles(u, t, skip), ways = []; for (const l of R.lv) for (let j = 0; j < R.n; j++) if (l.cost[j] <= S.top + 1e-6) ways.push([l.cost[j], j]); ways.sort((a, b) => a[0] - b[0]); let first = null; const seen = new Set(); for (const [c, j] of ways) { if (seen.has(j)) continue; seen.add(j); const f = chargeFit(R, j, S.top, ob, []); if (f && (!first || f.cost < first.cost)) { first = f; if (f.cost <= c + 1e-6) break; } }
    if (!first && !mates.length) { const f = angledCharge(u, t, edge, S.top, skip); return f ? { ok: true, reason: '', edge, dist: f.cost, gap, ...S, maxR: S.max, fp: f.fp, sol: [f], dis: true, dif: !!G.map && roughWay(R, f), mates: [], touch: f.k } : no('Something is in the way'); }
    if (!first) return no('Something is in the way'); const all = [{ u, max: S.top }, ...mates.map((d) => ({ u: d.u, max: chargeSpan(d.u).top }))]; let sol = null; const get = () => sol || (sol = solveCharge(all.map((x) => ({ u: x.u, max: Math.max(chargeSpan(x.u).avg, x.u === u ? first.cost : 0) })), t, edge, skip) || solveCharge(all, t, edge, skip));
    if (mates.length && !get()) return no(`No room left on that side beside ${mates.map((d) => nameS(d.u)).join(' and ')}`);
    // the exact last positions are only worked out when somebody asks for them
    const out = { ok: true, reason: '', edge, dist: first.cost, gap, ...S, maxR: S.max, dis: false, dif: !!G.map && roughWay(R, first), mates: mates.map((d) => d.u) }; const me = () => get().find((x) => x.u === u); return Object.defineProperties(out, { sol: { get }, fp: { get: () => me().fp }, touch: { get: () => me().k } });
  });
}
const roughWay = (R, f) => { if (R.fly) return false; const sw = chargeSweep(R.fp, R.T, f.s1, f.th); return !!sw && sw.polys.some((S) => polyInTerr(S, R.rough)); };
// a pursuer that runs into someone lines up where it touched
function snapTo(u, t) { const edge = arcOf(fpOf(t), u.p), E = edgeInfo(t, edge), L = V.dist(E.a, E.b), dir = V.mul(V.sub(E.b, E.a), 1 / L), fp = fpOf(u), e = clamp(V.dot(V.sub(u.p, E.a), dir), -fp.w / 2 + .3, L + fp.w / 2 - .3); for (let k = 0; k < 90; k++) { const m = e + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .25; if (m < -fp.w / 2 || m > L + fp.w / 2) continue; const q = { p: V.add(E.a, V.mul(dir, m)), a: E.face, w: fp.w, d: fp.d }, P = poly(q); if (insideTable(P, .01) && !houseIn(P) && !G.units.some((v) => v !== u && v !== t && alive(v) && polysOverlap(P, polyOf(v), .02))) return { edge, fp: q }; } return null; }
async function chargeRoll(u, swift, need, difficult) {
  const M = difficult && !hasRule(u, 'Move Through Cover') ? Math.max(1, moveOf(u) - 1) : moveOf(u);
  let r = await rollShow(2, { title: `${u.name} charge roll`, step: difficult ? `Difficult terrain: Movement ${M}${M < moveOf(u) ? ' (−1)' : ''} + the LOWER dice${swift ? ' (+D6 Swiftstride)' : ''}` : `Movement ${M} + the higher dice${swift ? ' (+D6 Swiftstride)' : ''}`, roller: u.side, keepHigh: true, keepLow: !!difficult, move: M, swift: !!swift || !!u.st.ereWeGo, need }); let hi = difficult ? Math.min(...r) : Math.max(...r); let extra = 0, sd = null;
  if (hasRule(u, 'Finest Warhorses') && r.includes(1)) { const r0 = r; r = r.map((x) => (x === 1 ? d6() : x)); hi = difficult ? Math.min(...r) : Math.max(...r); log(`  Finest Warhorses: ${u.name} re-rolls a 1 on the charge roll ${dstr(r0)} → ${dstr(r)}`); }
  if (swift) { sd = await d6Show({ title: `${u.name} charge roll`, step: 'Swiftstride +D6', roller: u.side, sum: true, base: M + hi, need }); extra = sd; }
  let ewg = 0; if (u.st.ereWeGo) { ewg = Math.ceil(d6() / 2); extra += ewg; } extra += quickSl(u);
  return { r, hi, sd, ewg, total: M + hi + extra, difficult: !!difficult, M };
}

// ---------- Combats ----------
function engagedWith(u) { const out = []; for (const c of G.combats) for (const k of c.links) { if (k.a === u.uid) out.push({ uid: k.b, myEdge: k.ea, theirEdge: k.eb, link: k, combat: c }); if (k.b === u.uid) out.push({ uid: k.a, myEdge: k.eb, theirEdge: k.ea, link: k, combat: c }); } return out; }
function isEngaged(u) { return engagedWith(u).length > 0; }
function unitById(id) { return G.units.find((u) => u.uid === id); }
function addContact(a, b, ea, eb) {
  let ca = G.combats.find((c) => c.units.includes(a.uid)), cb = G.combats.find((c) => c.units.includes(b.uid));
  let c = ca || cb;
  if (!c) { c = { id: Math.random(), units: [], links: [], round: 0 }; G.combats.push(c); }
  if (ca && cb && ca !== cb) { ca.units.push(...cb.units); ca.links.push(...cb.links); G.combats = G.combats.filter((x) => x !== cb); c = ca; }
  for (const x of [a, b]) if (!c.units.includes(x.uid)) c.units.push(x.uid);
  c.links.push({ a: a.uid, b: b.uid, ea, eb });
}
function removeFromCombats(u) {
  for (const c of G.combats) { c.links = c.links.filter((k) => k.a !== u.uid && k.b !== u.uid); c.units = c.units.filter((x) => x !== u.uid); }
  // split / drop empty combats
  G.combats = G.combats.filter((c) => c.links.length > 0);
  for (const c of G.combats) c.units = c.units.filter((id) => c.links.some((k) => k.a === id || k.b === id));
}

// Model layout: positions of every model (rank r, file f) in world space; champion & characters in the centre of the front rank
function modelSlots(u) {
  const fp = fpOf(u), f = fwd(fp.a), r = rightV(fp.a); const n = modelCount(u); const files = Math.min(u.files, n);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const rk = Math.floor(i / files); const inRank = Math.min(files, n - rk * files); const fi = i % files;
    const off = (files - inRank) / 2; // centre incomplete rear rank
    const lx = -fp.w / 2 + (fi + off + 0.5) * u.base.w, ly = -(rk + 0.5) * u.base.d;
    const c = V.add(fp.p, V.add(V.mul(r, lx), V.mul(f, ly)));
    slots.push({ rk, fi, c, poly: poly({ p: V.add(c, V.mul(f, u.base.d / 2)), a: fp.a, w: u.base.w, d: u.base.d }) });
  }
  // assign who stands where: special models (chars, champion) at front-centre
  const order = []; const centreIdx = [...Array(Math.min(files, n)).keys()].sort((a, b) => Math.abs(a - (files - 1) / 2) - Math.abs(b - (files - 1) / 2));
  const specials = [...u.chars.map((c, i) => ({ kind: 'char', i })), ...(u.champ ? [{ kind: 'champ' }] : [])];
  const who = Array(n).fill(null).map(() => ({ kind: 'rf' }));
  specials.forEach((s, k) => { if (k < centreIdx.length) who[centreIdx[k]] = s; });
  // if more specials than front slots, put the rest in the 2nd rank (rare)
  let extra = specials.slice(centreIdx.length); for (let i = files; i < n && extra.length; i++) who[i] = extra.shift();
  // standard & musician beside the champion
  if (u.std) { const k = centreIdx.find((ix) => who[ix].kind === 'rf'); if (k != null) who[k] = { kind: 'rf', std: true }; }
  if (u.mus) { const k = centreIdx.find((ix) => who[ix].kind === 'rf' && !who[ix].std); if (k != null) who[k] = { kind: 'rf', mus: true }; }
  return slots.map((s, i) => ({ ...s, who: who[i] }));
}

// ===== Combat phase =====
function ccWeapon(kit) { const w = kit.cc.find((x) => x !== 'ahw') || (kit.cc.includes('ahw') ? 'ahw' : 'hand'); return w; }
function weaponMods(wk, kit, charged, targetCharged) {
  const W = WEAPONS[wk] || WEAPONS.hand; let s = W.s || 0, ap = W.ap || 0, bane = W.bane || 0, extraA = W.extraA || 0;
  if (charged && W.sCharge) s += W.sCharge; if (charged && W.apCharge) ap += W.apCharge; if (charged && W.baneCharge) bane = Math.max(bane, W.baneCharge);
  if (W.apChargedTarget && charged) ap = W.apChargedTarget; // better against enemy models the wielder charged
  if (kit.ranged.includes('brace') && wk === 'hand') extraA += 1; // brace of pistols combat profile
  return { s, ap, bane, extraA, strikeLast: !!W.strikeLast, twoHands: !!W.twoHands, W };
}
function chargeIBonus(u) { if (!u.st.charged || u.st.disordered) return 0; const cap = u.st.chargeEdge === 'front' ? 3 : 4; return Math.min(cap, Math.floor(u.st.chargeIn)); }

// Some rules name who they belong to, e.g. "Armour Bane (1 - Cold One only)": split them between rider and mount
function rulesOf(rules, mountName) { const out = { rider: [], mount: [] }; for (const r of rules) { const m = r.match(/\((?:(\d)\s*-\s*)?([^()]*?) only\)/i); const mine = m && mountName && mountName.toLowerCase().includes(m[2].toLowerCase().split(' ')[0]) && m[2].toLowerCase().split(' ').every((w) => mountName.toLowerCase().includes(w)); if (mine) out.mount.push(r.slice(0, m.index).trim() + (m[1] ? ` (${m[1]})` : '')); else out.rider.push(r); } return out; }
// crewmen whose weapons are named apart, e.g. "Great weapons (Bestigor Crew), Cavalry spears (Gor Crew)"
function crewKit(u, p) { if (!/crew\)/i.test(u.kitStr || '')) return u.kit; const nm = p.name.replace(/ \(x\d\)/, '').toLowerCase(), k = parseKit(u.kitStr.split(', ').filter((x) => !/\(.*crew\)/i.test(x) || x.toLowerCase().includes('(' + nm)).join(', ')); return { ...k, armour: u.kit.armour }; }
// Build the list of attack groups a unit makes against engaged enemies, given current models.


// ----- duels: a character or champion may challenge an enemy one; only one challenge per fight -----
function fighters(u) { if (!engagedWith(u).some((e) => e.myEdge === 'front')) return []; const out = []; for (const s of modelSlots(u)) { if (s.rk) continue; if (s.who.kind === 'char') { const c = u.chars[s.who.i]; if (c && u.st.retired !== c) out.push({ u, kind: 'char', c, name: c.name, prof: profOf(c), kit: c.kit, rules: c.rules, w: c.w }); } else if (s.who.kind === 'champ' && u.st.retired !== 'champ') { const p = u.champProf || u.prof; out.push({ u, kind: 'champ', c: null, name: p.name, prof: p, kit: u.kit, rules: u.rules, w: (p.w || 1) - u.champDmg }); } } return out; }
function duelAlive(d) { const ok = (x) => alive(x.u) && isEngaged(x.u) && (x.kind === 'champ' ? x.u.champ : x.u.chars.includes(x.c)); return !!d && ok(d.a) && ok(d.b); }
function duelFoe(u, who) { const d = G.duel; if (!d) return null; for (const [x, y] of [[d.a, d.b], [d.b, d.a]]) if (x.u === u && (who.kind === 'champ' ? x.kind === 'champ' : who.kind === 'char' && x.kind === 'char' && u.chars[who.i] === x.c)) return y; return null; }
function duelistOf(u) { const d = G.duel; return d ? (d.a.u === u ? d.a : d.b.u === u ? d.b : null) : null; }
function othersLeft(u) { return modelCount(u) - (duelistOf(u) ? 1 : 0); }
function duelWoundsPerRound(a, b) { const wm = weaponMods(ccWeapon(a.kit), a.kit, a.u.st.charged); const p = (ws, S, ap) => { const nw = toWound(clamp(S, 1, 10), b.prof.t || 3), sv = saveTarget(b.kit, b.u.tt, ap, true, b.rules, true); return (7 - toHitCC(ws || 1, b.prof.ws || 1)) / 6 * (nw ? (7 - nw) / 6 : 0) * (sv > 6 ? 1 : (sv - 1) / 6); }; const m = a.c && a.c.mountProf; return ((a.prof.a || 1) + wm.extraA) * p(a.prof.ws, (a.prof.s || 3) + wm.s, wm.ap) + (m ? (m.a || 1) * p(m.ws, m.s || 3, 0) : 0); }
function duelOdds(a, b) { return (duelWoundsPerRound(a, b) / Math.max(1, b.w) + 0.01) / (duelWoundsPerRound(b, a) / Math.max(1, a.w) + 0.01); }
async function offerDuel(c, decide) {
  if (duelAlive(c.duel)) { G.duel = c.duel; log(`  The duel between ${c.duel.a.name} and ${c.duel.b.name} goes on.`); await ANIM.duelStart(c.duel.a, c.duel.b); return; } c.duel = null; G.duel = null;
  const us = c.units.map(unitById).filter((u) => u && alive(u)); const F = [0, 1].map((s) => us.filter((u) => u.side === s).flatMap(fighters)); if (!F[0].length || !F[1].length) return;
  for (const s of [G.active, 1 - G.active]) {
    const near = F[s].filter((x) => engagedWith(x.u).some((e) => F[1 - s].some((y) => y.u.uid === e.uid))); if (!near.length) continue; const me = await decide('challenge', { side: s, fighters: near, foes: F[1 - s] }); if (!me) continue;
    const foes = F[1 - s].filter((y) => engagedWith(me.u).some((e) => e.uid === y.u.uid)); log(`  ${me.name} (${nameS(me.u)}) steps forward and issues a challenge!`, 'hdr'); const ans = await decide('accept', { side: 1 - s, challenger: me, fighters: foes });
    if (!ans) { const shy = foes.slice().sort((a, b) => (b.kind === 'char') - (a.kind === 'char') || b.prof.a - a.prof.a)[0]; shy.u.st.retired = shy.kind === 'char' ? shy.c : 'champ'; log(`  The challenge is refused. ${shy.name} retires to the rear ranks and does not fight this round.`, 'bad'); return; }
    c.duel = G.duel = { a: me, b: ans }; log(`  ${ans.name} (${nameS(ans.u)}) accepts. The two fight only each other.`, 'hdr'); await ANIM.duelStart(me, ans); return;
  }
}
// wounds on one duelist; wounds beyond his last one count as overkill (up to +5 combat result)
// ----- automatic hits in a fight (stomping feet), resolved with wound and armour rolls
// ----- impact hits: each charging model that moved 3″ or more and touches the enemy -----
// ----- pushed back, following up, running on -----
const PUSH = { front: (u) => V.mul(fwd(u.a), -1), rear: (u) => fwd(u.a), left: (u) => rightV(u.a), right: (u) => V.mul(rightV(u.a), -1) };
function slide(u, v, max, ignore) { const P0 = u.p, foes = ignore.filter((w) => w.side !== u.side); let best = 0; for (let d = 0.25; d <= max + 1e-9; d += 0.25) { const P = poly({ ...fpOf(u), p: V.add(P0, V.mul(v, d)) }); if (!insideTable(P) || (G.map && polyInTerr(P, (T) => T.impassable))) break; if (G.units.some((w) => { if (w === u || !alive(w) || foes.includes(w)) return false; const q = polyDist(P, polyOf(w)), was = polyDist(polyOf(u), polyOf(w)); if (q > 0 && q >= was - 1e-6) return false; return q <= 0.02 || (w.side !== u.side && q < 1); })) break; best = d; } return best; }
function dropLooseLinks(c) { c.links = c.links.filter((k) => { const a = unitById(k.a), b = unitById(k.b); return a && b && alive(a) && alive(b) && polyDist(polyOf(a), polyOf(b)) < 0.12; }); G.combats = G.combats.filter((x) => x.links.length > 0); c.units = c.units.filter((id) => c.links.some((k) => k.a === id || k.b === id)); }
async function giveGround(c, givers, decide) {
  const inFight = c.units.map(unitById).filter((u) => u && alive(u)); const plan = new Map(); for (const w of inFight) { if (givers.includes(w) || w.side === givers[0].side) continue; const t = engagedWith(w).map((e) => unitById(e.uid)).find((x) => givers.includes(x)); if (!t) continue; let go = await decide('follow', { unit: w, target: t }); if (!go) { const r = await ldTest(w, Ld(w), 'Restraint test (to hold its ground)'); if (!r.ok) { go = true; log(`  ${w.name} cannot be held back.`); } } plan.set(w, go ? t : null); }
  const moved = new Map(); for (const u of givers) { let v = { x: 0, y: 0 }; for (const e of engagedWith(u)) v = V.add(v, PUSH[e.myEdge](u)); const L = V.len(v); if (L < 0.2) { log(`  ${u.name} has nowhere to go and stands its ground.`); moved.set(u, null); continue; } v = V.mul(v, 1 / L); const d = slide(u, v, 2, inFight); u.p = V.add(u.p, V.mul(v, d)); moved.set(u, { v, d }); if (d) log(`  ${u.name} gives ground ${fmt(d)}.`); }
  for (const [w, t] of plan) { const m = t && moved.get(t); if (t && m && m.d) { const d = slide(w, m.v, m.d, inFight); w.p = V.add(w.p, V.mul(m.v, d)); w.followedTurn = G.turnNo; log(`  ${w.name} follows up.`); } else if (!t) log(`  ${w.name} holds its ground.`); }
  dropLooseLinks(c);
}
// run straight on after a fight: reaching a fresh enemy counts as a charge for the next round of combat
async function pursueMove(p, dist, ang) {
  if (ang != null) pivotClear(p, ang); const f = fwd(p.a); let gone = 0; while (gone + 0.1 <= dist + 1e-9) { const np = V.add(p.p, V.mul(f, 0.1)), P = poly({ ...fpOf(p), p: np }); if (!insideTable(P) || (G.map && polyInTerr(P, (T) => T.impassable)) || G.units.some((v) => v !== p && alive(v) && v.side === p.side && polyDist(P, polyOf(v)) <= 0.5)) break; const hit = G.units.find((v) => alive(v) && v.side !== p.side && polyDist(P, polyOf(v)) <= 0.05);
    if (hit) { if (hit.st.fleeing) { log(`  ${p.name} rides down the fleeing ${hit.name}!`, 'ok'); destroyUnit(hit, 'destroyed while fleeing'); p.p = np; gone += 0.1; continue; } const c = snapTo(p, hit); if (!c) break; p.p = c.fp.p; p.a = c.fp.a; addContact(p, hit, 'front', c.edge); Object.assign(p.st, { charged: true, chargeIn: gone, chargeEdge: c.edge, pursuitCharge: true }); log(`  ${p.name} crashes into ${hit.name}! They fight in the next turn.`, 'hdr'); return gone; } p.p = np; gone += 0.1; }
  if (G.units.some((v) => alive(v) && v.side !== p.side && polyDist(polyOf(p), polyOf(v)) < 1)) { let k = 0; while (k++ < 12 && G.units.some((v) => alive(v) && v.side !== p.side && polyDist(polyOf(p), polyOf(v)) < 1)) { const was = p.p; p.p = V.sub(p.p, V.mul(f, 0.1)); if (G.units.some((v) => v !== p && alive(v) && polysOverlap(polyOf(p), polyOf(v)))) { p.p = was; break; } } } return gone;
}
async function pursuitRoll(p, title, need) { const pr = await rollShow(2, { title, step: need ? `needs ${need}+ to catch them` : '2D6 inches straight ahead', sum: true, min: need, roller: p.side, good: 'pass' }); let d = sum(pr) + quickSl(p), t = `2D6 ${dstr(pr)}=${d}`; if (fxHas(p, 'rage') && hasRule(p, 'Blood Greed')) { d = pr[0]; t = `Blood Greed: only one die ${dstr([pr[0]])}`; } if (hasRule(p, 'Resolute')) { d = Math.max(1, d - 1); t += ' −1 Resolute'; } if (hasRule(p, 'Finest Warhorses') && pr.includes(1)) { const r2 = pr.map((x) => (x === 1 ? d6() : x)); d = sum(r2); t += ` (Finest Warhorses re-roll 1s: ${dstr(r2)}=${d})`; } if (hasRule(p, 'Swiftstride')) { const x = await d6Show({ title, step: 'Swiftstride: +D6', roller: p.side, sum: true }); d += x; t += ` +${x} Swiftstride = ${d}`; } return { d, t }; }
async function endCombatAfterWipe(c, decide) {
  for (const id of [...c.units]) { const u = unitById(id); if (u && !alive(u)) removeFromCombats(u); } const rest = c.units.map(unitById).filter((u) => u && alive(u)); const last = G.wiped && G.wiped[G.wiped.length - 1]; for (const u of rest) removeFromCombats(u); if (rest.length) log(`  The enemy is wiped out. ${rest.map((u) => u.name).join(', ')} stand victorious.`, 'hdr'); await settleWiped(); if (rest[0]) ANIM.cheer(rest[0]);
  for (const u of rest) { if (isEngaged(u) || u.bodyProf) continue; let go = await decide('overrun', { unit: u, from: last }); if (!go) { const r = await ldTest(u, Ld(u), 'Restraint test (not to overrun)'); go = !r.ok; if (!go) { faceEnemy(u); log(`  ${u.name} holds back and reforms.`); } } if (go) { const q = await pursuitRoll(u, `${nameS(u)}: overrun`); log(`  ${u.name} overruns: ${q.t}`); await pursueMove(u, q.d, null); await settleWiped(); } }
}
// the computer's answers (also used for both sides in automatic test games)
async function autoDecide(kind, o) {
  if (kind === 'reaction') return AI.reaction(o.charger, o.target, o.options, o.dist, o.chargers); if (kind === 'standAt' || kind === 'counterAt') return o.list.slice().sort((a, b) => unitPower(b) - unitPower(a))[0];
  if (kind === 'redirect') { let best = null; for (const { t, c } of o.cs) { const q = (c.dist <= c.avg ? 1 : .4) * unitPower(o.u) * (c.edge === 'front' ? 1 : 2.2) / Math.max(1, unitPower(t)); if (q > .9 && (!best || q > best.q)) best = { t, q }; } return best && best.t; }
  if (kind === 'evade') return o.dist + 4 > o.range || (o.dist <= o.range / 2 && o.dist + 4 > o.range / 2) || unitPower(o.u) * 2 < unitPower(o.from); if (kind === 'vanguard') return true; if (kind === 'dispel') return AIMagic.dispel(o);
  if (kind === 'challenge') { let best = null; for (const a of o.fighters) { if (a.c && a.c.wizard) continue; const foes = o.foes.filter((y) => engagedWith(a.u).some((e) => e.uid === y.u.uid)); if (!foes.length) continue; const q = Math.min(...foes.map((b) => duelOdds(a, b))); if (q > 1.2 && (!best || q > best.q)) best = { a, q }; } return best && best.a; }
  if (kind === 'accept') { const L = o.fighters.map((a) => ({ a, q: duelOdds(a, o.challenger) })).sort((x, y) => y.q - x.q); if (L[0].q > 0.6) return L[0].a; const ch = L.find((x) => x.a.kind === 'champ'); return ch ? ch.a : L[0].q > 0.35 && !(L[0].a.c && L[0].a.c.wizard) ? L[0].a : null; }
  if (kind === 'stubborn') return o.ld - o.diff < 8; if (kind === 'follow') return !(shooterWeapon(o.unit) && !o.unit.troop.cav && unitPower(o.unit) < unitPower(o.target));
  if (kind === 'overrun') { const u = o.unit, f = fwd(u.a); const ahead = liveUnits(1 - u.side).filter((v) => { const l = local(fpOf(u), centre(fpOf(v))); return l.y > 0 && l.y < 12 && Math.abs(l.x) < fpOf(u).w / 2 + fpOf(v).w / 2; }).sort((a, b) => unitDist(u, a) - unitDist(u, b))[0]; return !!ahead && unitPower(u) * (arcOf(fpOf(ahead), u.p) === 'front' ? 1 : 2) > unitPower(ahead) * 0.9; }
  if (kind === 'waaagh') return isEngaged(o.u) || Math.random() < .7; if (kind === 'will') return isEngaged(o.u) ? 'ws' : 'm'; if (kind === 'gaze') return G.round <= 3 ? o.list.find((x) => !x.c.wizard && Math.random() < .6) || null : null; if (kind === 'support') return o.options.includes('fire') && !(o.options.includes('charge') && fightOdds([{ u: o.unit, edge: 'left' }], o.foes[0]).value > 15) ? 'fire' : o.options.includes('charge') && fightOdds([{ u: o.unit, edge: 'left' }], o.foes[0]).value > 0 ? 'charge' : null; if (kind === 'arrow') return o.g.char.w <= 2 || Math.random() < .5; if (kind === 'assail') return true; if (kind === 'pursue') return true; return true;
}
async function fightCombat(c, decide) { await ANIM.focus(c.units.map(unitById).filter(Boolean)); await fightCombat0(c, decide); G.duel = null; for (const x of [...G.combats]) closeRanks(x); await settleWiped(); unstick(); await ANIM.settle(); await ANIM.unfocus(); }
async function fightCombat0(c, decide) {
  c.round++; G.curRound = c.round; G.duel = null; const units = () => c.units.map(unitById).filter((u) => u && alive(u)); const of = (s) => units().filter((u) => u.side === s);
  log(`⚔ Combat: ${of(0).map((u) => u.name).join(' + ')} vs ${of(1).map((u) => u.name).join(' + ')} (round ${c.round})`, 'hdr'); for (const u of units()) { u.st.retired = null; shelter(u); }
  // Disrupted: engaged in the flank or rear by Unit Strength 5+ (heavy infantry: 10+), or a quarter in difficult ground
  for (const u of units()) { const flankD = engagedWith(u).some((e) => e.myEdge !== 'front' && unitStrength(unitById(e.uid)) >= (u.tt === 'HI' ? 10 : 5)); const terrD = !!G.map && fracIn(u, roughFor(u)) >= 0.25; u.st.disrupted = u.st.shaken === G.turnNo || flankD || terrD; if (u.st.disrupted) log(`  ${u.name} is Disrupted (${flankD ? 'engaged in flank or rear' : 'a quarter or more of it is in difficult terrain'}): no rank bonus`); }
  if (typeof onCombatStart === 'function') await onCombatStart(c);
  for (const u of units()) { const foes = engagedWith(u).map((e) => unitById(e.uid)).filter((v) => v && scares(v, u) && !hasRule(u, 'Immune to Psychology')); if (foes.length && !u.st.fearTested) { u.st.fearTested = true; const r = await ldTest(u, effectiveLd(u), 'Fear test'); if (!r.ok) u.st.fearFailedVs = foes.map((v) => v.uid); } }
  const causes = {}; G.spellCR = {}; G.over5 = [0, 0]; for (const u of units()) await impactHits(u, c, causes);
  await beforeBlows(units(), decide); if (of(0).length && of(1).length) await offerDuel(c, decide);
  for (const u of units()) for (const ch of [...u.chars]) if (ch.wizard) for (const s of spellsOf(ch)) if (canCastNow(u, ch, s, 'combat')) { const ts = spellTargets(u, ch, s); if (ts.length && (await decide('assail', { u, c: ch, s, t: ts[0] }))) await castSpell(u, ch, s, ts[0], decide); }
  // attacks in Initiative order; everyone of the same Initiative strikes even if his unit has just taken losses
  for (let I = 10; I >= 1; I--) {
    const gs = units().flatMap(attackGroups).filter((g) => g.I === I);
    gs.sort((a, b) => !!b.duel - !!a.duel);
    if (gs.length && typeof SFX === 'function') SFX('clash');
    if (((typeof UI !== 'undefined' && UI.diceMode) || 'combined') === 'detailed' || typeof resolveCombinedGroup !== 'function') {
      for (const g of gs) await resolveAttacks(g, c.round, causes);
    } else {
      // Merge compatible non-duel, non-special groups WITHIN THE SAME UNIT targeting the same enemy at Initiative I
      const buckets = [], map = new Map();
      for (const g of gs) {
        if (g.duel || g.special || !g.target) { buckets.push([g]); continue; }
        const key = `${g.u.uid}|${g.target.uid}`;
        if (!map.has(key)) { const arr = []; map.set(key, arr); buckets.push(arr); }
        map.get(key).push(g);
      }
      for (const b of buckets) await resolveCombinedGroup(b, c.round, causes);
    }
  }
  for (const u of units()) await stomps(u, causes);
  await curses(causes);
  for (const s of [0, 1]) if (G.spellCR[s]) causes[s] = (causes[s] || 0) + G.spellCR[s];
  // ---- combat result ----
  const score = [0, 0], parts = [[], []];
  for (const s of [0, 1]) {
    const add = (n, t) => { if (n) { score[s] += n; parts[s].push(`${t} ${t === 'wounds' ? '' : '+'}${n}`); } }; score[s] += causes[s] || 0; parts[s].push(`wounds ${causes[s] || 0}`); const us = of(s); add(G.over5[s], 'overkill'); if (!us.length) continue; if (c.round === 1) add(us.reduce((a, u) => a + (u.st.stoodShot || 0), 0), 'stand & shoot');
    const eng = us.flatMap((u) => engagedWith(u)); add(Math.max(0, ...us.map(rankBonus)), 'ranks'); add(us.some((u) => u.std) ? 1 : 0, 'standard'); add(us.some((u) => u.chars.some((x) => x.bsb)) ? 1 : 0, 'battle standard'); add(eng.some((e) => e.theirEdge === 'left' || e.theirEdge === 'right') ? 1 : 0, 'flank'); add(eng.some((e) => e.theirEdge === 'rear') ? 2 : 0, 'rear'); add(us.some((u) => hasRule(u, 'Close Order') && unitStrength(u) >= 10 && !u.st.disrupted && !isColumn(u)) ? 1 : 0, 'close order');
    add(G.map && us.some((u) => onHill(u) >= 0.5) && !of(1 - s).some((u) => onHill(u) >= 0.5) ? 1 : 0, 'high ground'); add(us.some((u) => lanceActive(u) && unitStrength(u) >= 5) ? 1 : 0, 'lance formation'); add(Math.max(0, ...us.map((u) => fxm(u, 'cr'))), 'Waaagh!');
  }
  const US = [0, 1].map((s) => of(s).reduce((a, u) => a + unitStrength(u), 0)); for (const s of [0, 1]) if (US[s] > US[1 - s] && of(s).some((u) => TROOP[u.tt].rules.includes('Massed Infantry'))) { score[s]++; parts[s].push('massed infantry +1'); }
  log(`  Combat result — ${G.sides[0].name}: ${score[0]} (${parts[0].join(', ')}) | ${G.sides[1].name}: ${score[1]} (${parts[1].join(', ')})`, 'hdr');
  if (!of(0).length || !of(1).length) { await endCombatAfterWipe(c, decide); return; }
  if (typeof onCombatResult === 'function') await onCombatResult(score, parts, [0, 1].map((s) => of(s).map((u) => u.name).join(' + ')));
  for (const u of units()) u.st.stoodShot = 0; if (score[0] === score[1]) { log('  Combat is a draw — both sides remain engaged.'); return; }
  const win = score[0] > score[1] ? 0 : 1, lose = 1 - win, diff = Math.abs(score[0] - score[1]); const winners = of(win), losers = of(lose); const winUS = US[win], loseUS = US[lose]; ANIM.cheer(winners[0]);
  const broke = [], give = [];
  for (const u of losers) {
    if (hasRule(u, 'Implacable') && !u.st.usedImplacable && !u.implacable && engagedWith(u).some((e) => unitById(e.uid).st.charged)) { u.implacable = true; log(`  ${u.name} is Implacable: it does not give an inch.`, 'ok'); continue; }
    if (hasRule(u, 'Daemonic Instability')) { const ld = effectiveLd(u), bs = bsbNear(u); let r = await rollShow(2, { title: `${nameS(u)}: Daemonic Instability`, step: `2D6 + ${diff} must be ${ld} or less`, sum: true, plus: diff, max: ld - diff, roller: u.side, good: 'pass' }); if (bs && sum(r) + diff > ld) r = await rollShow(2, { title: `${nameS(u)}: Daemonic Instability`, step: 'The battle standard allows a re-roll', sum: true, plus: diff, max: ld - diff, roller: u.side, good: 'pass' }); const tot = sum(r) + diff;
      if (r[0] === 6 && r[1] === 6) { log(`  ${u.name} Daemonic Instability: double 6 — the unit is banished!`, 'bad'); destroyUnit(u, 'banished back to the Realm of Chaos'); continue; }
      if (tot <= ld) log(`  ${u.name} Daemonic Instability: ${dstr(r)} + ${diff} = ${tot} vs Ld ${ld} — holds.`, 'ok'); else { const fv = favour(u), w = Math.max(0, tot - ld - fv); log(`  ${u.name} Daemonic Instability: ${dstr(r)} + ${diff} = ${tot} vs Ld ${ld} — loses ${w} Wound${w === 1 ? '' : 's'}${fv ? ` (${fv} fewer: Infernal Favour)` : ''}.`, 'bad'); await applyWounds(u, w, false, { raw: true }); } if (alive(u)) give.push(u); continue; }
    if (hasRule(u, 'Unstable')) { const ind = indomitable(u), bs = bsbOf(u); let less = ind; if (bs && bs.royal) less = Math.max(less, Math.ceil(d6() / 2)); const n = Math.max(0, diff - less); log(`  ${u.name} is Unstable: lost by ${diff}${less ? `, less ${less} (its will to serve)` : ''} — ${n} more Wound${n === 1 ? '' : 's'}, no saves.`, 'bad'); if (n) await applyWounds(u, n, false, { raw: true }); if (!alive(u)) continue; }
    if (hasRule(u, 'Unbreakable')) { log(`  ${u.name} is Unbreakable and gives ground.`); give.push(u); continue; }
    const ld = effectiveLd(u) - (!causesTerror(u) && winners.some((w) => causesTerror(w) && engagedWith(w).some((e) => e.uid === u.uid)) ? 1 : 0); if (hasRule(u, 'Stubborn') && !u.st.usedStubborn) { u.st.usedStubborn = true; if (await decide('stubborn', { u, ld, diff })) { log(`  ${u.name} is Stubborn: it takes no Break test and falls back in good order.`); broke.push({ u, res: 'fbigo' }); continue; } }
    const go = async (re) => { const r = await rollShow(2, { title: `${nameS(u)}: Break test`, step: re ? 'The battle standard allows a re-roll' : `Lost by ${diff}. ${ld - diff} or less: gives ground. Over ${ld}: runs`, sum: true, brk: { ld, diff }, roller: u.side }); const n = sum(r); return { r, n, res: r[0] === 1 && r[1] === 1 ? 'give' : n > ld ? 'flee' : n + diff > ld ? 'fbigo' : 'give' }; };
    let q = await go(), txt = `  ${u.name} Break test: 2D6 ${dstr(q.r)}=${q.n} +${diff} (lost by) = ${q.n + diff} vs Ld ${ld}`; if (bsbNear(u) && (q.res === 'flee' || (q.res === 'fbigo' && (ld - diff >= 7 || winUS > 2 * loseUS)))) { q = await go(true); txt += ` → battle standard re-roll ${dstr(q.r)}=${q.n} (+${diff}=${q.n + diff})`; } let res = q.res;
    if (res === 'fbigo' && hasRule(u, 'Shieldwall') && !u.shieldwallUsed && u.kit.shield && hasRule(u, 'Close Order') && engagedWith(u).some((e) => { const v = unitById(e.uid); return v && v.st.charged; })) { u.shieldwallUsed = true; res = 'give'; txt += ' (Shieldwall: gives ground instead, once per game)'; }
    if (res === 'fbigo' && winUS > 2 * loseUS) { res = 'flee'; txt += ` (winners' Unit Strength ${winUS} is more than twice ${loseUS}: breaks instead)`; }
    log(txt + ' → ' + { flee: 'BREAKS AND FLEES', fbigo: 'FALLS BACK IN GOOD ORDER', give: 'GIVES GROUND' }[res], res === 'give' ? 'ok' : 'bad'); if (res === 'give') give.push(u); else broke.push({ u, res });
  }
  for (const { u, res } of broke) {
    if (!alive(u)) continue; if (isWM(u) && res === 'flee') { log(`  The crew of ${u.name} run, and the machine is wrecked.`, 'bad'); destroyUnit(u, 'is wrecked'); for (const w of winners) if (alive(w) && !isEngaged(w)) faceEnemy(w); continue; } const from = winners.slice().sort((a, b) => unitStrength(b) - unitStrength(a))[0], chasers = winners.filter((w) => !isWM(w) && engagedWith(w).some((e) => e.uid === u.uid)); const away = awayFrom(u, from); removeFromCombats(u); await panicNearby(u, res === 'flee' ? 'breaks and flees' : 'falls back'); let d; if (res === 'flee') { typeof SFX === 'function' && SFX('flee'); u.st.fleeing = true; u.lostBlessing = true; const f = await fleeDistance(u); d = f.d; log(`  ${u.name} flees ${f.d}″ ${f.t}`, 'bad'); } else { const r = await rollShow(2, { title: `${nameS(u)}: falls back`, step: 'the higher of 2D6 inches', roller: u.side, keepHigh: true }); d = Math.max(1, Math.max(...r) - (hasRule(u, 'Resolute') ? 1 : 0)); }
    let caught = false; for (const p of chasers) {
      if (caught || isEngaged(p) || !alive(p)) continue; if (!(await decide('pursue', { pursuer: p, target: u, res }))) { const r = await ldTest(p, Ld(p), 'Restraint test (not to pursue)'); if (r.ok) { if (!isEngaged(p)) { faceEnemy(p); log(`  ${p.name} holds back and reforms.`); } continue; } } const q = await pursuitRoll(p, `${nameS(p)}: pursuit`, d); log(`  ${p.name} pursues: ${q.t} vs ${d}`);
      if (q.d < d) { await pursueMove(p, q.d, away); continue; } caught = true; if (res === 'flee') { log(`  ${u.name} is caught and cut down!`, 'bad'); destroyUnit(u, 'destroyed while fleeing'); await pursueMove(p, d, away); } else { log(`  ${u.name} is caught by the pursuers. The fight goes on.`, 'bad'); moveStraight(u, d, away, true); if (!alive(u)) break; const ch = snapTo(p, u); if (ch) { p.p = ch.fp.p; p.a = ch.fp.a; addContact(p, u, 'front', ch.edge); Object.assign(p.st, { charged: true, chargeIn: d, chargeEdge: ch.edge, pursuitCharge: true }); } else { await pursueMove(p, d, away); faceEnemy(u); } }
    }
    if (!caught && alive(u)) { await fleeMove(u, d, away); if (alive(u) && res === 'fbigo') { log(`  ${u.name} falls back ${d}″, rallies and turns to face the enemy.`); u.st.fellBack = true; faceEnemy(u); } }
  }
  closeRanks(c); const G2 = give.filter((u) => alive(u) && isEngaged(u)); if (G2.length) await giveGround(c, G2, decide);
}
// last resort: two units that ended up on top of each other are nudged apart by the shortest free way
function unstick() {
  const L = G.units.filter(alive); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { if (!polysOverlap(polyOf(L[i]), polyOf(L[j]), 0.03)) continue; const linked = engagedWith(L[i]).some((e) => e.uid === L[j].uid); const o = [L[i], L[j]].sort((a, b) => engagedWith(a).length - engagedWith(b).length || modelCount(a) - modelCount(b)); let done = false;
    for (const u of o) { if (done) break; const p0 = u.p; for (let d = 0.1; d <= 9 && !done; d += 0.1) for (let k = 0; k < 16 && !done; k++) { u.p = V.add(p0, V.mul(fwd(u.a + k * Math.PI / 8), d)); const P = polyOf(u); if (insideTable(P) && !(G.map && polyInTerr(P, (T) => T.impassable)) && !L.some((w) => w !== u && polysOverlap(P, polyOf(w), 0.02)) && (!linked || polyDist(P, polyOf(u === L[i] ? L[j] : L[i])) < 0.12)) done = true; } if (!done) u.p = p0; } }
}
// turn on the spot as far as the neighbours allow
function pivotClear(u, ang) { const a0 = u.a, p0 = u.p, da = normAng(ang - a0); const bad = () => !insideTable(polyOf(u)) || (G.map && polyInTerr(polyOf(u), (T) => T.impassable)) || G.units.some((v) => v !== u && alive(v) && polysOverlap(polyOf(u), polyOf(v))); for (let k = 1; k > 0; k -= 0.125) { pivotTo(u, a0 + da * k); if (!bad()) return true; u.a = a0; u.p = p0; } return false; }
// shortest shift that brings polygon A into touch with B
function gapVector(A, B) { let best = null, bd = 1e9; const test = (p, a, b, sgn) => { const ab = V.sub(b, a), t = clamp(V.dot(V.sub(p, a), ab) / (V.dot(ab, ab) || 1e-9), 0, 1), q = V.add(a, V.mul(ab, t)), d = V.dist(p, q); if (d < bd) { bd = d; best = sgn > 0 ? V.sub(q, p) : V.sub(p, q); } }; for (const p of A) for (let i = 0; i < B.length; i++) test(p, B[i], B[(i + 1) % B.length], 1); for (const p of B) for (let i = 0; i < A.length; i++) test(p, A[i], A[(i + 1) % A.length], -1); return best; }
// when casualties open a gap between units that are fighting, one of them closes up again
function closeRanks(c) {
  for (const k of [...c.links]) { const a = unitById(k.a), b = unitById(k.b); if (!a || !b || !alive(a) || !alive(b)) continue; if (polyDist(polyOf(a), polyOf(b)) < 0.05) continue; const order = engagedWith(a).length <= engagedWith(b).length ? [a, b] : [b, a]; let ok = false;
    for (const x of order) { if (engagedWith(x).length > 1) continue; const y = x === a ? b : a; let v = gapVector(polyOf(x), polyOf(y)); const L = V.len(v); if (L > 4) continue; const p0 = x.p; x.p = V.add(x.p, V.mul(v, Math.max(0, L - 0.01) / (L || 1))); if (insideTable(polyOf(x)) && !G.units.some((w) => w !== x && alive(w) && polysOverlap(polyOf(x), polyOf(w), 0.02))) { ok = true; break; } x.p = p0; }
    if (!ok) { c.links = c.links.filter((q) => q !== k); log(`  ${nameS(a)} and ${nameS(b)} are no longer in reach of each other.`); } }
  G.combats = G.combats.filter((x) => x.links.length > 0); c.units = c.units.filter((id) => c.links.some((k) => k.a === id || k.b === id));
}
function pivotTo(u, ang) { const ctr = centre(fpOf(u)); const fp = fpOf(u); u.a = ang; u.p = V.add(ctr, V.mul(fwd(ang), fp.d / 2)); }
// move unit straight along angle; fleeing units pass through others but must not end overlapping; leaving the table destroys a fleeing unit
function moveStraight(u, dist, ang, fleeing = false) {
  if (ang != null) { if (fleeing) pivotTo(u, ang); else pivotClear(u, ang); }
  const f = fwd(u.a); let d = dist;
  const target = V.add(u.p, V.mul(f, d));
  if (fleeing) {
    u.p = target;
    let tries = 0; while (G.units.some((v) => v !== u && alive(v) && polysOverlap(polyOf(u), polyOf(v))) && tries < 40) { u.p = V.add(u.p, V.mul(f, 0.5)); tries++; }
    if (!insideTable(polyOf(u))) { u.lastFp = fpOf(u); u.diedTurn = G.turnNo || 0; u.fled = true; log(`  ${u.name} flees off the battlefield!`, 'bad'); removeFromCombats(u); }
    return d;
  }
  // non-fleeing: stop 1" short of anything
  const step = 0.1; let moved = 0;
  while (moved + step <= d + 1e-9) {
    const np = V.add(u.p, V.mul(f, step)); const P = poly({ ...fpOf(u), p: np });
    if (!insideTable(P) || G.units.some((v) => v !== u && alive(v) && polyDist(P, polyOf(v)) <= 1)) break;
    u.p = np; moved += step;
  }
  return moved;
}
function unitStartUS(u) { return u.startUS || unitStrength(u); }
// distance a fleeing unit runs: 2D6, plus D6 with Swiftstride, one less if Resolute
async function fleeDistance(u, title) { const r = await rollShow(2, { title: title || `${u.name} flees`, step: '2D6 inches', sum: true, roller: u.side }); let d = sum(r), t = dstr(r); if (hasRule(u, 'Swiftstride')) { const x = await d6Show({ title: title || `${u.name} flees`, step: 'Swiftstride: +D6', roller: u.side, sum: true }); d += x; t += ` +${x} Swiftstride`; } if (hasRule(u, 'Resolute')) { d = Math.max(1, d - 1); t += ' −1 Resolute'; } if (hasRule(u, 'Scurry Away')) { d += 1; t += ' +1 Scurry Away'; } if (isWM(u)) { d = Math.max(1, d - 1); t += ' −1 for a war machine'; } return { d, t }; }
// run or fall back; friends that are run through take a Panic test
async function fleeMove(u, d, ang) { const a = poly(fpOf(u)); moveStraight(u, d, ang, true); const b = poly(alive(u) ? fpOf(u) : u.lastFp || fpOf(u)); const path = [...a, ...b]; for (const v of liveUnits(u.side)) { if (v === u || v.st.fleeing || v.st.panicked || isEngaged(v) || hasRule(v, 'Immune to Psychology')) continue; if (!hullHits(path, polyOf(v))) continue; if (panicExempt(v, u)) continue; await panicTest(v, `Panic test (${nameS(u)} ran through it)`, nearestEnemy(v), 'fled'); } }
function nameS(u) { return u.name.replace(/\s*\(.*\)/, ''); }
function hullHits(pts, Q) { // convex hull of the run against another unit
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y), c = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); const half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && c(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; const H = [...half(p), ...half(p.slice().reverse())]; return H.length > 2 && polysOverlap(H, Q); }
function nearestEnemy(u) { return liveUnits(1 - u.side).filter((v) => !v.st.fleeing).sort((a, b) => unitDist(u, a) - unitDist(u, b))[0] || null; }
function awayFrom(u, v) { const a = centre(fpOf(u)), b = v ? centre(fpOf(v)) : V.add(a, fwd(u.a)); return Math.atan2(a.y - b.y, a.x - b.x); }
// after rallying a unit turns to face the nearest enemy if there is room
function faceEnemy(u) { const e = nearestEnemy(u); if (!e || !alive(u)) return; const keep = { p: u.p, a: u.a }; const want = awayFrom(u, e) + Math.PI; for (const d of [0, .3, -.3, .7, -.7, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4]) { pivotTo(u, normAng(want + d)); if (insideTable(polyOf(u)) && !G.units.some((v) => v !== u && alive(v) && polysOverlap(polyOf(u), polyOf(v)))) return; Object.assign(u, { p: keep.p, a: keep.a }); } }
async function fallBack(u, fromU, title) { const r = await rollShow(2, { title: title || `${u.name} falls back`, step: 'the higher of 2D6 inches', roller: u.side, keepHigh: true }); const d = Math.max(1, Math.max(...r) - (hasRule(u, 'Resolute') ? 1 : 0)); await fleeMove(u, d, awayFrom(u, fromU)); if (alive(u)) { log(`  ${u.name} falls back ${d}″ ${dstr(r)} in good order and rallies.`); u.st.moved = true; u.st.fellBack = true; faceEnemy(u); } return d; }
// failed Panic test: more than half of the unit left = falls back in good order, half or less = flees
async function makeFlee(u, fromU) { u.st.fleeing = true; u.lostBlessing = true; typeof SFX === 'function' && SFX('flee', { u, x: u.p.x, z: u.p.y }); const f = await fleeDistance(u); log(`  ${u.name} flees ${f.d}″ ${f.t}`, 'bad'); await fleeMove(u, f.d, awayFrom(u, fromU)); }
// friends within 6″ of a unit that was destroyed test too; destroyUnit() only notes them, this runs them at a safe moment
async function settleWiped() { while (G.wiped && G.wiped.length) { const u = G.wiped.shift(); if (await deathThroes(u)) continue; await panicNearby(u, 'is destroyed'); } }

// Why this many dice: a plain breakdown (text) and the matching spoken pieces
function groupExplain(g) {
  const mine = g.u.side === (typeof UI !== 'undefined' ? UI.playerSide : 0); const N = (n) => 'n' + clamp(n, 0, 60);
  const keys = ['ini', N(g.I)]; const txt = [`Initiative ${g.I}: ${g.label}`];
  if (g.support) { keys.push(mine ? 'your_support' : 'cpu_support', N(g.nSup), 'models_one_each'); txt.push(`${g.nSup} model${g.nSup === 1 ? '' : 's'} in the supporting rank behind, 1 attack each`); }
  else if (g.mount) { keys.push(mine ? 'your_mounts' : 'cpu_mounts'); txt.push(`the mounts in base contact attack too (${g.n})`); }
  else {
    keys.push(g.hero ? (mine ? 'your_hero' : 'cpu_hero') : (mine ? 'your_fighters' : 'cpu_fighters'));
    if (g.nFull) { keys.push(N(g.nFull), 'in_contact', N(g.aEach || 1), (g.aEach || 1) === 1 ? 'attack_each' : 'attacks_each'); if (g.bonusTxt && g.bonusTxt.length) keys.push('incl_bonus'); txt.push(`${g.nFull} in base contact × ${g.aEach || 1} attack${(g.aEach || 1) === 1 ? '' : 's'}${g.bonusTxt && g.bonusTxt.length ? ` (${g.baseA} ${g.bonusTxt.join(' ')})` : ''}`); }
    if (g.nOne) { keys.push('plus', N(g.nOne), 'more_front'); txt.push(`${g.nOne} more in the front rank, not touching, 1 attack each`); }
    if (g.nPress) { keys.push('plus', N(g.nPress), 'second_rank'); txt.push(`${g.nPress} in the second rank (Press of Battle), 1 attack each`); }
    if (g.nSup) { keys.push(mine ? 'your_support' : 'cpu_support', N(g.nSup), 'models_one_each'); txt.push(`${g.nSup} supporting from the rank behind, 1 attack each`); }
    if (g.nChamp) txt.push(`the champion ${g.nChamp}`);
  }
  keys.push('equals', N(g.n), g.n === 1 ? 'die1' : 'dice');
  return { keys, text: txt.join(' · ') + ` = ${g.n} ${g.n === 1 ? 'die' : 'dice'}` };
}

// ===== Shooting & turn flow =====
function shooterWeapon(u) { return u.kit.ranged[0] || null; }
// who shoots: the soldiers themselves, or the crew of a chariot (each of them)
const shotProf = (u) => (u.crewProf && u.prof.bs == null ? u.crewProf : u.prof);
function canShoot(u) { return alive(u) && !u.st.fleeing && !isEngaged(u) && (!u.st.marched || !!(WEAPONS[shooterWeapon(u)] || {}).run) && !u.st.charged && !u.st.failedCharge && !u.st.stupid && !!shooterWeapon(u) && !u.st.shot && !u.st.reformedNoShoot && !(u.jam && G.round <= u.jam) && !((modeOf(u) || WEAPONS[shooterWeapon(u)].heavy) && !WEAPONS[shooterWeapon(u)].free && (u.st.moved || u.st.rallied)); }
function losInfo(u, t, skip) {
  let fp = fpOf(u); const tP = polyOf(t); if (isWM(u)) { const c = centre(fp), a = Math.atan2(centre(fpOf(t)).y - c.y, centre(fpOf(t)).x - c.x); fp = { ...fp, a, p: V.add(c, V.mul(fwd(a), fp.d / 2)) }; } const tall = hasRule(u, 'Large Target') || hasRule(t, 'Large Target');
  if (!inFrontArc(fp, tP)) return { ok: false, reason: 'Not in front arc' };
  const c = corners(fp); const srcs = [c.fl, fp.p, c.fr];
  const tc = poly(fpOf(t)); const tgts = [centre(fpOf(t)), V.mul(V.add(tc[0], tc[1]), 0.5), V.mul(V.add(tc[2], tc[3]), 0.5), V.mul(V.add(tc[1], tc[2]), 0.5), V.mul(V.add(tc[3], tc[0]), 0.5)];
  let clear = 0, total = 0; let terrBlock = '';
  const uHill = G.map ? onHill(u) : 0, tHill = G.map ? onHill(t) : 0;
  // Arboreal Gloom: a wood blocks sight through it unless one of the two units is inside it; the farmhouse blocks; a hill blocks sight between units that are not on it
  const blockers = G.map ? terrain().filter((T) => (T.gloom && !inTerrFeature(u, T) && !inTerrFeature(t, T)) || T.blocks || (T.hill && !inTerrFeature(u, T) && !inTerrFeature(t, T))) : [];
  const ca = centre(fp), cb = centre(fpOf(t)), rad = (Math.hypot(fp.w, fp.d) + Math.hypot(fpOf(t).w, fpOf(t).d)) / 2, inWay = G.units.filter((v) => { if (v === u || v === t || !alive(v) || (skip && skip.has(v.uid)) || letsThrough(v, u) || (tall && !hasRule(v, 'Large Target'))) return false; const f = fpOf(v); if (segPointDist(centre(f), ca, cb) > rad + Math.hypot(f.w, f.d) / 2) return false; return !((uHill === 1 || tHill === 1) && G.map && onHill(v) === 0); }).map(polyOf);
  for (const s of srcs) for (const q of tgts) {
    total++;
    const tb = blockers.find((T) => T.polys.some((Q) => segHitsPoly(s, q, Q)));
    if (tb) { terrBlock = FEATURE_NAME[tb.kind] || 'terrain'; continue; }
    // Vantage Point: a unit entirely on a hill sees over (and is seen over) units that are not on a hill
    const blocked = inWay.some((Q) => segHitsPoly(s, q, Q));
    if (!blocked) clear++;
  }
  if (clear === 0) return { ok: false, reason: terrBlock ? `Line of sight blocked by the ${terrBlock.toLowerCase()}` : 'Line of sight blocked' };
  const hid = 1 - clear / total, cover = hid > 0.5 ? 2 : hid > 0.05 ? 1 : 0; return { ok: true, cover, partial: cover > 0 };
}
// skirmishers on foot (Unit Strength 1 each) are harder to hit
function scattered(t) { return hasRule(t, 'Skirmishers') && (t.troop.us === 1 || t.tt === 'WM'); }
function shotsAvailable(u, wk, moved) {
  const W = WEAPONS[wk]; const n = modelCount(u); const files = Math.min(u.files, n);
  let front = Math.min(files, u.rf + (u.champ ? 1 : 0));
  if (hasRule(u, 'Skirmishers') || hasRule(u, 'Open Order') && u.troop.cav) front = u.rf + (u.champ ? 1 : 0);
  if (W.crewOne || isBig(u) && !u.crewProf) return { front: 1, extra: 0, total: 1 };
  if (u.crewProf && u.prof.bs == null) return { front: front * u.crewN, extra: 0, total: front * u.crewN };
  let extra = 0;
  if (W.volley && !moved && !u.st.standShoot) { let rem = n - files; while (rem > 0) { const inRank = Math.min(files, rem); extra += Math.ceil(inRank / 2); rem -= inRank; } }
  if (G.map && onHill(u) === 1 && !hasRule(u, 'Skirmishers')) extra += Math.max(0, Math.min(files, n - files)); // Vantage Point: one extra rank shoots from a hill
  return { front, extra, total: Math.min(u.rf + (u.champ ? 1 : 0), front + extra) };
}
async function heavyCasualties(t, src) {
  if (!alive(t)) { t.st.phaseLosses = 0; await settleWiped(); return; }
  if (t.st.fleeing || hasRule(t, 'Immune to Psychology') || hasRule(t, 'Unbreakable')) return;
  const start = t.st.phaseStart || modelCount(t), lost = t.st.phaseLosses || 0;
  if (lost > start * 0.25 && !t.st.panicked) await panicTest(t, `Panic test (lost ${lost} of ${start})`, src && src.uid && alive(src) ? src : nearestEnemy(t), 'heavy');
  t.st.phaseLosses = 0; await settleWiped();
}
function startPhaseCount() { for (const u of G.units) { u.st.phaseStart = modelCount(u); u.st.phaseLosses = 0; } }

// ----- Strategy phase -----
async function rallyTest(u) {
  const n = modelCount(u), ld = Math.min(10, effectiveLd(u, { noWarband: true }) - (n < u.startModels / 2 ? 1 : 0) + (u.mus ? 1 : 0)); let ok = false;
  if (n < u.startModels / 4) { const go = async () => { const r = await rollShow(2, { title: `${u.name}: Rally test`, step: 'Less than a quarter left: only a double 1 rallies it', roller: u.side }); return { r, ok: r[0] === 1 && r[1] === 1 }; }; let q = await go(); if (!q.ok && bsbNear(u)) q = await go(); ok = q.ok; log(`${u.name} rally test (below 25%: needs a double 1) ${dstr(q.r)} ${ok ? 'RALLIES' : 'FAILED'}`, ok ? 'ok' : 'bad'); }
  else ok = (await ldTest(u, ld, 'Rally test')).ok;
  if (ok) { u.st.fleeing = false; u.st.rallied = true; faceEnemy(u); log(`  ${u.name} rallies and reforms to face the enemy. It cannot charge this turn, and it shoots as if it had moved.`, 'ok'); }
}
// ----- Compulsory moves: fleeing units flee -----
async function compulsoryMoves(...a) { const r = await compulsoryMoves0(...a); unstick(); await ANIM.settle(); return r; }
async function compulsoryMoves0(side) {
  for (const u of liveUnits(side)) if (u.st.fleeing && !u.st.rallied) {
    const enemies = liveUnits(1 - side); let near = enemies.sort((a, b) => unitDist(u, a) - unitDist(u, b))[0];
    const f = await fleeDistance(u, `${u.name} keeps fleeing`); log(`${u.name} is still fleeing: ${f.d}″ ${f.t}`, 'bad');
    const ang = near ? Math.atan2(centre(fpOf(u)).y - centre(fpOf(near)).y, centre(fpOf(u)).x - centre(fpOf(near)).x) : u.a;
    await fleeMove(u, f.d, ang); u.st.moved = true;
  }
  for (const u of liveUnits(side)) if (hasRule(u, 'Random Movement') && !u.st.fleeing && !isEngaged(u) && !u.st.moved) await rush(u, typeof playerDecide === 'function' && side === UI.playerSide ? playerDecide : autoDecide);
}
// ----- Victory points -----
function victoryPoints() {
  const vp = [0, 0], detail = [[], []];
  for (const u of G.units) {
    const enemy = 1 - u.side; let v = 0, why = '';
    if (u.dead || u.fled) { v = u.points; why = 'destroyed/fled'; }
    else if (u.st.fleeing) { v = u.points; why = 'fleeing at game end'; }
    else if (unitStrength(u) <= unitStartUS(u) * 0.25) { v = Math.ceil(u.points / 2); why = '25% or less of starting Unit Strength'; }
    if (v) { vp[enemy] += v; detail[enemy].push(`${u.name} ${v} (${why})`); }
  }
  for (const s of [0, 1]) { if (G.sides[s].generalDead) { vp[1 - s] += 100; detail[1 - s].push('enemy General slain 100'); } if (G.sides[s].bsbDead) { vp[1 - s] += 50; detail[1 - s].push('enemy BSB slain 50'); } }
  return { vp, detail };
}

// ===== Charges, turn flow and computer opponent =====
function canDeclareCharge(u) { return alive(u) && !isWM(u) && !fxm(u, 'noCharge') && !u.st.stepped && !hasRule(u, 'Random Movement') && !u.st.fleeing && !isEngaged(u) && !u.st.stupid && !u.st.rallied && !isColumn(u) && (u.prof.m || u.mountProf || u.crewProf || u.chars.length); }
function validTargets(u, decls = []) { const out = []; for (const t of liveUnits(1 - u.side)) { const c = computeCharge(u, t, decls); if (c.ok) out.push({ t, c }); } return out; }
const isMounted = (u) => !!(u.troop.cav || u.troop.chariot || ['MCr', 'Be'].includes(u.tt));

async function resolveCharges(...a) { const r = await resolveCharges0(...a); unstick(); await ANIM.settle(); if (a[1].length) await ANIM.unfocus(); return r; }
async function resolveCharges0(side, decls, decide) {
  if (!decls.length) return;
  log(`— Charges declared: ${decls.map((d) => `${d.u.name} → ${d.t.name}`).join('; ')}`, 'phase'); for (const t of new Set(decls.map((d) => d.t))) { const L = decls.filter((d) => d.t === t); if (L.length > 1) coach(`${L.length} units charge ${nameS(t)} together. Units that hit the same side move at the same time and share the room.`); }
  // Fear: charging a fear-causing enemy with higher Unit Strength requires a Ld test
  for (const d of decls) if (scares(d.t, d.u) && !hasRule(d.u, 'Immune to Psychology') && unitStrength(d.t) > unitStrength(d.u)) { const r = await ldTest(d.u, effectiveLd(d.u), `Fear test to charge ${d.t.name}`); if (!r.ok) { d.failedFear = true; d.u.st.moved = true; log(`  ${d.u.name} refuses to charge (counts as a failed charge).`); } }
  let live = decls.filter((d) => !d.failedFear);
  // one reaction per target, when all charges have been declared
  for (const t of [...new Set(live.map((d) => d.t))]) { const L = live.filter((d) => d.t === t && alive(d.u)); if (L.length && alive(t)) { const ran = t.st.fleeing; await chargeReaction(t, L, decide); for (const d of L) if (!ran && (t.st.fleeing || !alive(t))) await redirect(d, live, decide); if (!ran) await supportActions(t, L, decide); } }
  live = live.filter((d) => alive(d.u) && !d.u.st.fleeing && !d.u.st.fellBack);
  // charge moves: units that hit the same side of the same enemy go together
  const groups = new Map(); for (const d of live) { const k = d.t.uid + (d.t.st.fleeing ? 'x' + d.u.uid : arcOf(fpOf(d.t), d.u.p)); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(d); }
  const wait = new Set(live.map((d) => d.u.uid)); const order = [...groups.values()].sort((a, b) => Math.min(...a.map((d) => unitDist(d.u, d.t))) - Math.min(...b.map((d) => unitDist(d.u, d.t))));
  for (const L of order) { const t = L[0].t; if (!alive(t)) { for (const d of L) { log(`  ${d.u.name}'s target is gone. It stays where it is.`); d.u.st.moved = true; d.u.st.failedCharge = true; wait.delete(d.u.uid); } continue; } if (t.st.fleeing) await runDown(L[0].u, t, wait); else await chargeGroup(L, t, wait); for (const d of L) wait.delete(d.u.uid); }
  if (G.support && G.support.length) await supportCharges(decide);
}
// how the target answers. It shoots at one charger only and holds against the others; it runs from the strongest one.
async function chargeReaction(t, L, decide, second = false) {
  const far = (d) => unitDist(d.u, t), near = L.slice().sort((a, b) => far(a) - far(b))[0], strong = L.slice().sort((a, b) => unitStrength(b.u) - unitStrength(a.u) || Math.random() - .5)[0]; let options = ['hold'], guns = [], meet = [];
  if (!isEngaged(t) && !t.st.stupid && !t.st.fleeing) { const wk = shooterWeapon(t), W = WEAPONS[wk]; if (wk && !second && !W.mode && !W.heavy) guns = L.filter((d) => losInfo(t, d.u).ok && far(d) <= W.range); if (guns.length && (W.quick || !L.some((d) => far(d) < moveOf(d.u)))) { options.push('stand'); if (hasRule(t, 'Fire & Flee')) options.push('fireflee'); } if (!second && hasRule(t, 'Counter Charge') && t.st.countered !== G.turnNo) { meet = L.filter((d) => isMounted(d.u) && arcOf(fpOf(t), d.u.p) === 'front' && far(d) >= moveOf(d.u)); if (meet.length) options.push('counter'); } options.push('flee'); }
  if (options.includes('flee') && canRun(t) && !causesTerror(t)) { const w = L.find((d) => causesTerror(d.u)); if (w && (await terrorTest(t, w.u))) options = ['flee']; }
  if (t.st.fleeing) options = ['flee']; const r = t.st.fleeing || options[0] === 'flee' ? 'flee' : options.length === 1 ? 'hold' : await decide('reaction', { charger: strong.u, chargers: L.map((d) => d.u), target: t, options, dist: far(near) }); for (const d of L) d.reaction = r;
  log(`  ${t.name} reacts: ${({ hold: 'Hold', stand: 'Stand & Shoot', flee: 'Flee', fireflee: 'Fire & Flee', counter: 'Counter Charge' })[r]}`);
  if (r === 'stand' || r === 'fireflee') { const g = guns.length > 1 ? (await decide('standAt', { target: t, list: guns.map((d) => d.u) })) || guns[0].u : guns[0].u; if (L.length > 1) log(`  ${t.name} shoots at ${g.name} and holds against the rest.`); t.st.standShoot = true; const q = await shoot(t, g, { standShoot: true }); if (q.ok) t.st.stoodShot = (t.st.stoodShot || 0) + q.res.wounds; t.st.shot = false; t.st.standShoot = false; await heavyCasualties(g, t); }
  if (r === 'counter') { const g = meet.length > 1 ? (await decide('counterAt', { target: t, list: meet.map((d) => d.u) })) || meet[0].u : meet[0].u; t.st.countered = G.turnNo; pivotClear(t, awayFrom(t, g) + Math.PI); const x = await d6Show({ title: `${nameS(t)}: counter charge`, step: 'D3 + 1 inches towards them', roller: t.side, third: true, plus: 1 }); let go = 0; const D = Math.ceil(x / 2) + 1, f = fwd(t.a); while (go + .1 <= D + 1e-9) { const P = poly({ ...fpOf(t), p: V.add(t.p, V.mul(f, .1)) }); if (!insideTable(P) || houseIn(P) || G.units.some((v) => v !== t && alive(v) && polyDist(P, polyOf(v)) < .3)) break; t.p = V.add(t.p, V.mul(f, .1)); go += .1; } Object.assign(t.st, { charged: true, chargeIn: go, chargeEdge: 'front' }); log(`  ${t.name} spurs forward ${fmt(go)} to meet ${g.name}. Both count as charging.`, 'ok'); await ANIM.settle(); }
  if (r === 'flee' || r === 'fireflee') { if (!alive(t)) return; const old = t.st.fleeing; t.st.fleeing = true; t.lostBlessing = true; const ang = awayFrom(t, strong.u); let f; if (r === 'fireflee') { const q = await rollShow(2, { title: `${nameS(t)}: Fire & Flee`, step: 'the higher of 2D6 inches', roller: t.side, keepHigh: true }); f = { d: Math.max(...q), t: dstr(q) + ' higher die' }; } else f = await fleeDistance(t); log(`  ${t.name} ${old ? 'keeps running' : 'turns and flees'} ${f.d}″ ${f.t}`, 'bad'); await fleeMove(t, f.d, ang); }
}
// the target has run: a unit that passes a Leadership test may charge someone else instead (who can only hold or flee)
async function redirect(d, live, decide) {
  if (d.moved || !alive(d.u) || d.u.st.fleeing) return; const others = live.filter((x) => x !== d && alive(x.t) && !x.t.st.fleeing), c = validTargets(d.u, others).filter((x) => x.t !== d.t && !x.t.st.fleeing); if (!c.length) return; const t2 = await decide('redirect', { u: d.u, t: d.t, list: c.map((x) => x.t), cs: c }); if (!t2) return;
  const q = await ldTest(d.u, effectiveLd(d.u), 'Leadership test to redirect the charge'); if (!q.ok) { log(`  ${d.u.name} cannot be turned and chases ${d.t.name}.`); return; } const had = live.some((x) => x !== d && x.t === t2); d.t = t2; log(`  ${d.u.name} redirects its charge at ${t2.name}.`, 'ok'); if (!had) { await chargeReaction(t2, [d], decide, true); } else d.reaction = 'hold';
}
async function chargeDice(u, c, wait) { // the charge roll of one unit, with the Warband re-roll
  const cr = await chargeRoll(u, c.swift, c.dist, c.dif); let total = cr.total, run = cr.hi + (cr.sd || 0) + (cr.ewg || 0); let txt = `${u.name} charge roll: 2D6 ${dstr(cr.r)} keep ${cr.difficult ? 'lowest (difficult terrain)' : 'highest'} ${cr.hi}${cr.sd ? ` + Swiftstride D6 ${cr.sd}` : ''}${cr.ewg ? ` + 'Ere We Go D3 ${cr.ewg}` : ''} + M${cr.M} = ${cr.total}"`;
  if (total < c.dist - 1e-6 && hasRule(u, 'Warband')) { const c2 = await chargeRoll(u, c.swift, c.dist, c.dif); txt += `; Warband re-roll ${dstr(c2.r)}${c2.sd ? '+' + c2.sd : ''} = ${c2.total}"`; total = c2.total; run = c2.hi + (c2.sd || 0) + (c2.ewg || 0); } return { total, run, txt: txt + ` vs ${fmt(c.dist)} needed` };
}
async function chargeGroup(L, t, wait) {
  const edge = arcOf(fpOf(t), L[0].u.p), skip = new Set([...wait, ...L.map((d) => d.u.uid)]); const R = [];
  for (const d of L) { const u = d.u; await ANIM.settle(); await ANIM.chase(u, t); let c = computeCharge(u, t, L.filter((x) => x !== d).map((x) => ({ u: x.u, t }))); if (!c.ok) { const a = computeCharge(u, t); const r = chargeReach(u, t, edge); c = { ...c, dist: a.ok ? a.dist : r.min < 1e8 ? r.min : c.gap, blocked: !a.ok, dif: !!a.dif }; } const q = await chargeDice(u, c); u.chargedOnce = (u.chargedOnce || 0) + 1; R.push({ d, u, c, ...q, hit: !c.blocked && q.total >= c.dist - 1e-6 }); }
  // everyone who rolled far enough goes in; if there is no room for all of them, the shortest roll stays out
  let go = R.filter((x) => x.hit), sol = null; const stuck = new Set([...wait].filter((id) => !L.some((d) => d.u.uid === id))); const put = (list) => solveCharge(list.map((x) => ({ u: x.u, max: x.total })), t, edge, new Set(L.map((d) => d.u.uid)), []); while (go.length && !(sol = put(go))) go = go.slice().sort((a, b) => b.total - a.total).slice(0, -1); sol = sol || [];
  for (const x of R) if (x.hit && !sol.some((s) => s.u === x.u)) { const a = angledCharge(x.u, t, edge, x.total, new Set(L.map((d) => d.u.uid)), [...sol.map((s) => poly(s.fp)), ...L.filter((d) => d.u !== x.u && !sol.some((s) => s.u === d.u)).map((d) => polyOf(d.u))]); if (a) sol.push(a); }
  // a unit that falls short stays behind: nobody may end on top of it
  const bad = (s) => R.some((x) => !sol.some((q) => q.u === x.u) && polysOverlap(poly(s.fp), polyOf(x.u), .02)); sol = sol.filter((s) => !bad(s));
  const come = []; for (const x of R) { const s = sol.find((q) => q.u === x.u); if (!s) continue; const { u } = x; typeof SFX === 'function' && SFX('horn', { foe: u.side === 1 }); log(`${x.txt} — CHARGE SUCCEEDS${s.dis ? ' (no room to line up: disordered, no Initiative bonus)' : ''}`, 'ok'); coach(`The charge range ${x.total}" was at least the ${fmt(x.c.dist)} needed, so ${u.name} reaches ${t.name}. Chargers strike with an Initiative bonus this turn.`); }
  for (const s of sol) { const u = s.u; u.p = s.fp.p; u.a = s.fp.a; Object.assign(u.st, { charged: true, chargeIn: s.cost, chargeEdge: edge, moved: true, disordered: !!s.dis || !!fxm(t, 'wall') }); addContact(u, t, 'front', edge); come.push(u); if (hasRule(u, 'First Charge') && u.chargedOnce === 1) { t.st.shaken = G.turnNo; log(`  First Charge: ${t.name} is Disrupted this turn.`, 'ok'); } }
  for (const s of sol) for (const v of liveUnits(1 - s.u.side)) if (v !== t && !v.st.fleeing && polyDist(polyOf(s.u), polyOf(v)) < .03 && contactLen(s.u, v) > .4 && !engagedWith(s.u).some((e) => e.uid === v.uid)) { addContact(s.u, v, 'front', arcOf(fpOf(v), s.u.p)); log(`  ${s.u.name} also runs into ${v.name}, which joins the fight.`, 'hdr'); }
  if (sol.length > 1) log(`  ${sol.map((s) => nameS(s.u)).join(' and ')} hit ${t.name} side by side: ${sol.map((s) => `${s.k.a} models of ${nameS(s.u)}`).join(', ')} touch it.`, 'hdr'); if (come.length) await ANIM.charge(come, t);
  if (hasRule(t, 'Traps & Snares')) for (const u of come) await riskyGround(u, modelCount(u), 'traps and snares');
  for (const x of R) { if (sol.some((q) => q.u === x.u)) continue; const { u } = x, blocked = x.total >= x.c.dist - 1e-6; log(x.txt + (blocked ? ' — BUT THE WAY IS BLOCKED, the charge fails' : ' — CHARGE FAILS'), 'bad'); if (u.side === UI.playerSide && typeof toast === 'function') toast(blocked ? `${nameS(u)}: another unit is in the way` : `${nameS(u)} fall short: ${fmt(x.total)} of ${fmt(x.c.dist)}`); coach(blocked ? `${u.name} rolled far enough, but there is no room to reach its target.` : `${u.name} needed ${fmt(x.c.dist)} but only reached ${x.total}", so the charge fails and it stumbles forward by the charge roll.`); pivotClear(u, awayFrom(u, t) + Math.PI); const m = moveStraight(u, x.run, null); log(`  ${u.name} stumbles forward ${fmt(m)} (failed charge).`); u.st.moved = true; u.st.failedCharge = true; await ANIM.settle(); }
}
// length of the front of u that lies against v
function contactLen(u, v) { const c = corners(fpOf(u)), Q = polyOf(v); let n = 0; for (let i = 0; i <= 40; i++) { const p = V.add(c.fl, V.mul(V.sub(c.fr, c.fl), i / 40)); let m = 9; for (let k = 0; k < 4; k++) m = Math.min(m, segPointDist(p, Q[k], Q[(k + 1) % 4])); if (m < .04) n++; } return n / 40 * fpOf(u).w; }
// charging a unit that is running away: touching it is enough to destroy it
async function runDown(u, t, wait) {
  const skip = new Set([...wait, u.uid]), ob = chargeObstacles(u, t, skip); let best = null; for (const e of ['front', 'rear', 'left', 'right']) { const a = angledCharge(u, t, e, 99, skip); if (a && (!best || a.cost < best.cost)) best = a; } const S = chargeSpan(u); await ANIM.settle(); await ANIM.chase(u, t); const c = { swift: S.swift, dist: best ? best.cost : unitDist(u, t), dif: !!best && !!G.map && chargeRough(u, t, best) }; const q = await chargeDice(u, c); u.st.moved = true; u.st.charged = true; u.st.chargeIn = 0; u.chargedOnce = (u.chargedOnce || 0) + 1;
  const free = best && !G.units.some((v) => v !== u && v !== t && alive(v) && polysOverlap(poly(best.fp), polyOf(v), .02));
  if (best && free && q.total >= best.cost - 1e-6) { typeof SFX === 'function' && SFX('horn', { foe: u.side === 1 }); log(`${q.txt} — ${t.name} is caught and run down!`, 'ok'); u.p = best.fp.p; u.a = best.fp.a; await ANIM.charge([u], t); destroyUnit(t, 'was run down by the charge'); if ((await ldTest(u, effectiveLd(u), 'Leadership test to reform')).ok) { faceEnemy(u); log(`  ${u.name} reforms.`); } }
  else { log(`${q.txt} — ${t.name} gets away`, 'bad'); pivotClear(u, awayFrom(u, t) + Math.PI); const m = moveStraight(u, q.total, null); log(`  ${u.name} charges on ${fmt(m)} after them.`); await ANIM.settle(); }
}
const chargeRough = (u, t, f) => { const sw = chargeSweep(fpOf(u), polyOf(t), f.s1, f.th), rough = roughFor(u); return !!sw && sw.polys.some((S) => polyInTerr(S, rough)); };

// ---------- what a fight will probably look like (used by the hard computer, and for the hint when you declare a charge) ----------
const p6 = (n) => clamp(7 - n, 0, 5) / 6 + (n <= 6 ? 0 : 0); // chance to roll n or more on one die (a 1 always fails)
const chanceOver = (() => { const T = Array(14).fill(0); for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let n = 0; n <= 13; n++) if (a + b > n) T[n] += 1 / 36; return (n) => T[clamp(Math.floor(n), 0, 13)]; })(); // chance that 2D6 come up higher than n
const unitPrice = (u) => (u.points || 100) / Math.max(1, unitStartUS(u)); // points per point of Unit Strength
function blowsThrough(ws, S, ap, bane, v) { const d = v.bodyProf ? { ws: v.crewProf ? v.crewProf.ws : 3, t: v.bodyProf.t } : v.prof, nw = toWound(clamp(S, 1, 10), clamp((d.t || 3) + fxm(v, 't') - rotNear(v), 1, 10)), w = nw ? p6(nw) : 0, sv = saveTarget(v.kit, v.tt, ap - (bane ? bane / 3 : 0), true, v.rules, true); let q = p6(clamp(toHitCC(Math.max(1, ws || 1), Math.max(1, (d.ws || 1) + fxm(v, 'ws'))) + fxm(v, 'dodge'), 2, 6)) * w * (sv > 6 ? 1 : 1 - p6(Math.max(2, sv))); const ward = wardOf(v, v.rules, { magic: false }), reg = regenOf(v, v.rules, { magic: false }); if (ward) q *= 1 - p6(ward); if (reg) q *= 1 - p6(reg) * .8; return q; }
// wounds one unit should cause in one round
function hitPower(u, v, charged, width) {
  const n = modelCount(u), F = Math.min(u.files, n), W = WEAPONS[ccWeapon(u.kit)] || WEAPONS.hand, c = Math.min(F, Math.ceil((width || Math.min(fpOf(u).w, fpOf(v).w)) / u.base.w) + 1); let out = 0;
  if (u.bodyProf) { const wm = weaponMods(ccWeapon(u.kit), u.kit, charged); for (const q of u.crews || []) out += n * q.n * (q.prof.a || 1) * blowsThrough(q.prof.ws, (q.prof.s || 3) + wm.s, wm.ap, wm.bane, v); if (u.mountProf) out += n * u.mountN * (u.mountProf.a || 1) * blowsThrough(u.mountProf.ws, u.mountProf.s || 3, 0, 0, v); if (charged) out += n * 3.5 * blowsThrough(10, u.bodyProf.s || 4, 0, 0, v) / p6(toHitCC(10, (v.prof || {}).ws || 3)); return out; }
  const wm0 = weaponMods(ccWeapon(u.kit), u.kit, charged), wm = u.fxc ? { ...wm0, s: wm0.s + fxm(u, 's'), ap: wm0.ap - fxm(u, 'ap'), extraA: wm0.extraA + fxm(u, 'a') } : wm0, furious = charged && hasRule(u, 'Furious Charge') ? 1 : 0, frenzy = u.kit.frenzy || hasRule(u, 'Frenzy') ? 1 : 0, rf = Math.max(0, Math.min(F, u.rf + (u.champ ? 1 : 0))), touch = Math.min(rf, c), hate = hates(rulesNow(u), v) ? 1.3 : fxm(u, 're1') ? 1.12 : 1;
  const press = TROOP[u.tt].rules.includes('Press of Battle') && hasRule(u, 'Close Order') && !charged ? Math.min(F, Math.max(0, n - F)) : 0, sup = W.extraRank && !(W.noSupportOnCharge && charged) && !(W.chargeOnly && !charged) ? Math.min(F, Math.max(0, n - F - press)) : 0;
  out += (touch * ((u.prof.a || 1) + wm.extraA + furious + frenzy) + (rf - touch) + press + sup) * blowsThrough(Math.max(1, (u.prof.ws || 1) + fxm(u, 'ws')), (u.prof.s || 3) + wm.s, wm.ap, wm.bane, v) * hate; if (u.mountProf) out += (touch * (u.mountProf.a || 1) + (rf - touch)) * blowsThrough(u.mountProf.ws, u.mountProf.s || 3, 0, 0, v);
  for (const h of u.chars) { const k = weaponMods(ccWeapon(h.kit), h.kit, charged); out += ((h.prof.a || 1) + k.extraA) * blowsThrough(h.prof.ws, (h.prof.s || 3) + k.s, k.ap, k.bane, v); if (h.mountProf) out += (h.mountProf.a || 1) * blowsThrough(h.mountProf.ws, h.mountProf.s || 3, 0, 0, v); }
  const ih = charged && u.rules.find((r) => /^Impact Hits/i.test(r)); if (ih) out += touch * (/D3/i.test(ih) ? 2 : /D6/i.test(ih) ? 3.5 : +(ih.match(/\d/) || [1])[0]) * blowsThrough(10, u.prof.s || 3, 0, 0, v) / Math.max(.3, p6(toHitCC(10, v.prof.ws || 3))); return out;
}
// L: [{u, edge}] attack v, who may already be fighting `held` friends of ours. Returns the likely margin and what it is worth in points
function fightOdds(L, v, charged = true) {
  let mine = 0, back = 0, cr = 0, rank = 0, std = 0, us = 0, flank = 0, first = 0; const ini = v.bodyProf ? (v.crewProf || {}).i || 2 : v.prof.i || 3, width = fpOf(v).w / Math.max(1, L.filter((x) => x.edge === 'front').length || 1);
  for (const { u, edge } of L) { const w = hitPower(u, v, charged, edge === 'front' ? Math.min(width, fpOf(u).w) : Math.min(fpOf(v).d, fpOf(u).w)); mine += w; const late = (WEAPONS[ccWeapon(u.kit)] || {}).strikeLast ? 1 : (u.prof.i || 3) + (charged ? 3 : 0); if (late >= ini) first += w; rank = Math.max(rank, u.st.disrupted ? 0 : rankBonus(u)); std = std || (u.std ? 1 : 0) + (u.chars.some((c) => c.bsb) ? 1 : 0); us += unitStrength(u); if (edge !== 'front') flank = Math.max(flank, edge === 'rear' ? 2 : 1); }
  const w1 = (v.bodyProf || v.prof).w || 1, frontV = Math.min(v.files, modelCount(v)), thin = clamp(1 - first / w1 / Math.max(1, frontV * 2), .25, 1), tgt = L.slice().sort((a, b) => (b.edge === 'front') - (a.edge === 'front'))[0].u; back = hitPower(v, tgt, false) * thin * (L.some((x) => x.edge === 'front') ? 1 : .45);
  const dis = L.some((x) => x.edge !== 'front' && unitStrength(x.u) >= (v.tt === 'HI' ? 10 : 5)); cr = Math.min(mine, unitStrength(v) + 4) + rank + std + flank + (L.some((x) => hasRule(x.u, 'Close Order') && unitStrength(x.u) >= 10) ? 1 : 0) + (us > unitStrength(v) && L.some((x) => x.u.troop.inf) ? 1 : 0); const cv = back + (dis ? 0 : rankBonus(v)) + (v.std ? 1 : 0) + (v.chars.some((c) => c.bsb) ? 1 : 0) + (!dis && hasRule(v, 'Close Order') && unitStrength(v) >= 10 ? 1 : 0) + (us < unitStrength(v) && v.troop.inf ? 1 : 0);
  const d = cr - cv, runs = (x, m) => { if (m <= 0) return 0; if (hasRule(x, 'Unbreakable')) return 0; const ld = effectiveLd(x); return chanceOver(ld) + .55 * (chanceOver(ld - m) - chanceOver(ld)); }; const wipe = clamp(mine / Math.max(1, unitStrength(v)), 0, 1), pv = Math.max(runs(v, d), wipe > .9 ? 1 : 0), pu = runs(tgt, -d); const extra = hasRule(v, 'Unstable') || hasRule(v, 'Daemonic Instability') ? Math.max(0, d) : 0;
  return { d, mine, back, pv, pu, value: pv * v.points * .8 + (mine + extra) * unitPrice(v) - pu * tgt.points * .8 - back * unitPrice(tgt) };
}
const levelOf = (side) => (G.levels ? G.levels[side] : G.level == null ? 1 : G.level); // 0 easy, 1 normal, 2 hard

// ---------- the hard computer ----------
const HARD = {
  P: { good: .9, bad: .75, cap: 1.4, app: 3.2, stop: 11, thr: 12, gun: 45, edge: 1.5, risk: .8, pair: 12 },
  // could a unit standing at fp charge v next turn, and which side would it hit?
  reach(u, fp, v, more = 0) { if (!inFrontArc(fp, polyOf(v))) return null; const d = polyDist(poly(fp), polyOf(v)), S = chargeSpan(u); if (d > S.max + more) return null; return { d, edge: arcOf(fpOf(v), fp.p), p: d <= S.M + 2 ? .97 : d <= S.avg ? .7 : d <= S.top ? .35 : 0 }; },
  charges(side) {
    const opts = [], decls = [], free = new Set(); for (const u of liveUnits(side)) if (canDeclareCharge(u)) for (const { t, c } of validTargets(u)) { opts.push({ u, t, c }); free.add(u); } const odds = (c) => chargeOdds(c);
    const plans = []; for (const t of new Set(opts.map((o) => o.t))) { const L = opts.filter((o) => o.t === t && !(gunOf(o.u) && !o.u.troop.cav && t.tt !== 'WM' && unitDist(o.u, t) > 5)).map((o) => ({ ...o, p: odds(o.c), edge: o.c.edge })); const sets = L.map((x) => [x]); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { sets.push([L[i], L[j]]); for (let k = j + 1; k < L.length && L.length < 6; k++) sets.push([L[i], L[j], L[k]]); }
      for (const s of sets) { if (t.st.fleeing) { if (s.length === 1) plans.push({ t, s, v: s[0].p * t.points * .5 - 15 }); continue; } let v = 0; const full = s.reduce((a, x) => a * x.p, 1); v += full * fightOdds(s, t).value; if (s.length > 1) for (const x of s) v += x.p * (1 - full) / s.length * Math.min(0, fightOdds([x], t).value) * HARD.P.risk; else v -= (1 - full) * 25; plans.push({ t, s, v: v - (s.length - 1) * HARD.P.pair }); } }
    plans.sort((a, b) => b.v - a.v); const hit = new Set(); for (const p of plans) { if (p.v < HARD.P.thr || hit.has(p.t) || p.s.some((x) => !free.has(x.u))) continue; const got = []; for (const x of p.s) if (computeCharge(x.u, p.t, [...decls, ...got]).ok) got.push({ u: x.u, t: p.t }); if (got.length < p.s.length && got.length && fightOdds(got.map((g) => ({ u: g.u, edge: p.s.find((x) => x.u === g.u).edge })), p.t).value < HARD.P.thr) continue; for (const g of got) { decls.push(g); free.delete(g.u); } if (got.length) hit.add(p.t); } return decls;
  },
  // how good is it to stand at fp at the end of this turn?
  place(u, fp, foes, plan) {
    let good = 0, bad = 0, near = 1e9; const f0 = u.p, a0 = u.a, fl = u.files; u.p = fp.p; u.a = fp.a; const gun = gunOf(u) && WEAPONS[gunOf(u)];
    try { for (const v of foes) { const d = polyDist(poly(fp), polyOf(v)); near = Math.min(near, d); const r = d < 24 ? HARD.reach(u, fp, v) : null; if (r && r.p && !(gun && !u.troop.cav)) good = Math.max(good, r.p * Math.max(0, fightOdds([{ u, edge: r.edge }], v).value)); if (d < 22 && !isEngaged(v)) { const S = chargeSpan(v), q = d <= S.M + 2 ? 1 : d <= S.avg ? .75 : d <= S.top ? .3 : 0; if (q && inFrontArc(fpOf(v), poly(fp))) bad += q * Math.max(0, fightOdds([{ u: v, edge: arcOf(fp, v.p) }], u).value); } }
      const Q = HARD.P; let s = good * Q.good - Math.min(bad, u.points * Q.cap) * Q.bad; if (gun) { const t = foes.filter((v) => !isEngaged(v) && polyDist(poly(fp), polyOf(v)) <= gun.range && losInfo(u, v).ok); s += t.length ? Q.gun : -Math.max(0, near - gun.range) * 2; if (!u.troop.cav && near < 9) s -= 25; } else s -= Math.max(0, near - Q.stop) * Q.app;
      const mates = liveUnits(u.side).filter((x) => x !== u && !x.st.fleeing); const m = mates.length ? Math.min(...mates.map((x) => polyDist(poly(fp), polyOf(x)))) : 0; if (m > 9) s -= (m - 9) * 2; const gen = generalOf(u.side); if (gen && gen.unit !== u) { const g = unitDist(u, gen.unit); if (g > 12) s -= Math.min(20, g - 12); } return s; } finally { u.p = f0; u.a = a0; u.files = fl; }
  },
  async moveUnit(u, plan) {
    if (!alive(u) || u.st.fleeing || isEngaged(u) || u.st.moved || u.st.stupid || u.st.charged || u.st.failedCharge) return; const foes = liveUnits(1 - u.side).filter((v) => !v.st.fleeing); if (!foes.length) return;
    if (isWM(u)) return; const wk = gunOf(u), M = moveOf(u); let march = !(plan && plan.walk) && !hasRule(u, 'No March') && !(wk && !u.troop.cav && !(WEAPONS[wk] || {}).run); const near = Math.min(...foes.map((v) => unitDist(u, v))); if (march && near <= 8 && !hasRule(u, 'Drilled') && !flyOf(u)) march = near < 5 ? false : (await ldTest(u, effectiveLd(u), 'March test (enemy within 8")')).ok;
    const stay = HARD.place(u, fpOf(u), foes, plan) + (wk ? 14 : 0); let best = { s: stay, steps: null }; const seen = []; const c = centre(fpOf(u)), W = fpOf(u).w; const to = (v) => normAng(Math.atan2(centre(fpOf(v)).y - c.y, centre(fpOf(v)).x - c.x) - u.a) * 180 / Math.PI; const angs = new Set([0, 15, -15, 30, -30, 50, -50, 75, -75]); for (const v of foes.slice().sort((a, b) => unitDist(u, a) - unitDist(u, b)).slice(0, 4)) { const a = to(v); if (Math.abs(a) <= 90) angs.add(Math.round(a)); }
    for (const go of march ? [M, marchRate(u) * M] : [M]) for (const deg of angs) { const left = go - W * Math.abs(deg) * Math.PI / 180; if (left < 0) continue; for (const k of [1, .66, .33, 0]) { const steps = []; if (deg) steps.push({ t: 'wheel', deg }); if (k * left > .2) steps.push({ t: 'fwd', d: k * left }); if (!steps.length) continue; seen.push({ steps, march: go > M }); } }
    for (const k of [.25, .5]) seen.push({ steps: [{ t: 'back', d: M * k }], march: false }); for (const deg of [180, 90, -90]) seen.push({ steps: [{ t: 'turn', deg }], march: false });
    for (const o of seen) { const pl = planMove(u, o.steps, { march: o.march }); if (!pl.valid) continue; const keep = u.files; u.files = pl.files; const s = HARD.place(u, pl.fp, foes, plan) - (wk && o.march && !(WEAPONS[wk] || {}).run ? 25 : 0); u.files = keep; if (s > best.s + HARD.P.edge) best = { s, ...o, pl }; }
    if (best.steps) { u.p = best.pl.fp.p; u.a = best.pl.fp.a; u.files = best.pl.files; u.st.moved = true; u.st.marched = !!best.march; log(`${u.name} ${best.march ? 'marches' : 'moves'} (${best.steps.map((s) => (s.t === 'fwd' ? 'forward ' + fmt(s.d) : s.t === 'back' ? 'back ' + fmt(s.d) : s.t === 'turn' ? 'turns' : 'wheel ' + Math.round(s.deg) + '°')).join(', ')}; used ${fmt(best.pl.cost)})`); }
  },
  // shots go where they are worth most, and where they may start a panic
  target(u, T) { const W = WEAPONS[shooterWeapon(u)], S = W.rs === 'S' ? shotProf(u).s : W.rs === 'S+1' ? shotProf(u).s + 1 : W.rs; let best = null; for (const t of T) { const d = unitDist(u, t), n = shotsAvailable(u, shooterWeapon(u), u.st.moved).total * (W.shots || 1), need = toHitBS(shotProf(u).bs || 3) + (d > W.range / 2 ? 1 : 0) + (W.shots > 1 ? 1 : 0) + (u.st.moved && !W.quick ? 1 : 0) + ((losInfo(u, t) || {}).cover || 0) + (scattered(t) ? 1 : 0), nw = toWound(S, toughOf(t, true)), sv = saveTarget(t.kit, t.tt, W.ap || 0, false, t.rules, false), w = n * p6(Math.min(7, need)) * (nw ? p6(nw) : 0) * (sv > 6 ? 1 : 1 - p6(Math.max(2, sv))), kill = Math.min(w / ((t.bodyProf || t.prof).w || 1), modelCount(t)); const v = kill * t.points / Math.max(1, t.startModels) + (kill > modelCount(t) * .25 && !hasRule(t, 'Immune to Psychology') ? t.points * .15 : 0) + (d < 14 && !shooterWeapon(t) ? 4 : 0); if (!best || v > best.v) best = { t, v }; } return best && best.t; },
  reaction(charger, target, options, all) { const L = (all && all.length ? all : [charger]).map((u) => ({ u, edge: arcOf(fpOf(target), u.p) })), o = fightOdds(L, target); if (options.includes('counter') && L[0].edge === 'front') return 'counter'; const doomed = o.pv > .55 && o.value > target.points * .45; if (options.includes('fireflee') && o.value > 0) return 'fireflee'; if (doomed && options.includes('flee') && (target.points < 170 || o.pv > .8) && unitDist(charger, target) > 4) return 'flee'; return options.includes('stand') ? 'stand' : 'hold'; },
};
// chance that a charge described by computeCharge arrives
function chargeOdds(c, u) { const M = c.dif ? Math.max(1, c.M - 1) : c.M, need = c.dist - 1e-6; let n = 0, k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let s = 1; s <= (c.swift ? 6 : 1); s++) { n++; if (M + (c.dif ? Math.min(a, b) : Math.max(a, b)) + (c.swift ? s : 0) >= need) k++; } return k / n; }

// ---------- Computer opponent ----------
function unitPower(u) { const p = u.prof; const a = (u.rf + (u.champ ? 1 : 0)); return (p.ws + p.s + p.t) * Math.min(a, u.files * 2) * (p.a || 1) + unitStrength(u) * 2 + rankBonus(u) * 8 + u.chars.reduce((s, c) => s + c.prof.a * c.prof.s * 3, 0); }
const AI = {
  async charges(side) {
    const lv = levelOf(side); if (lv === 2) { const L = HARD.charges(side); for (const u of liveUnits(side)) if (hasRule(u, 'Impetuous') && canDeclareCharge(u) && !L.some((d) => d.u === u)) { const v = validTargets(u, L); if (v.length && !(await ldTest(u, effectiveLd(u, { noWarband: true }), 'Impetuous test')).ok) L.push({ u, t: v.sort((a, b) => a.c.dist - b.c.dist)[0].t }); } return L; }
    const decls = [], opts = new Map(), free = new Set(); for (const u of liveUnits(side)) if (canDeclareCharge(u)) { const v = validTargets(u); if (v.length) { opts.set(u, v); free.add(u); } }
    const chance = (c) => (c.dist <= c.avg ? 1 : c.dist <= c.top ? .4 : 0), worth = (u, c) => unitPower(u) * (c.edge === 'front' ? 1 : 2.2) * (c.dis ? .5 : 1), stays = (u, t) => gunOf(u) && !u.troop.cav && t.tt !== 'WM';
    const add = (u, t) => { const c = computeCharge(u, t, decls); if (!c.ok) return false; decls.push({ u, t }); free.delete(u); return true; }; const plans = [];
    for (const t of new Set([...opts.values()].flatMap((v) => v.map((x) => x.t)))) { const P = Math.max(1, unitPower(t)) * (t.st.fleeing ? 2.5 : 1), team = []; let sum = 0; const L = [...opts].map(([u, v]) => { const x = v.find((y) => y.t === t); return x && !stays(u, t) ? { u, s: chance(x.c) * worth(u, x.c) } : null; }).filter(Boolean).sort((a, b) => b.s - a.s); for (const x of L) { if (team.length >= 3 || sum > 1.8 * P || (team.length && x.s < .25 * P)) break; team.push(x); sum += x.s; } if (team.length) plans.push({ t, P, team, q: sum / P }); }
    plans.sort((a, b) => b.q * Math.sqrt(b.t.points || 1) - a.q * Math.sqrt(a.t.points || 1)); for (const p of plans) { const team = p.team.filter((x) => free.has(x.u)), q = team.reduce((a, x) => a + x.s, 0) / p.P; if (lv === 0) { if (team.length && team[0].s / p.P > 1.15 && Math.random() < .55) add(team[0].u, p.t); continue; } if (q > (team.length > 1 ? 1.1 : .9)) for (const x of team) add(x.u, p.t); }
    for (const [u, v] of opts) if (free.has(u) && hasRule(u, 'Impetuous')) { const q = await ldTest(u, effectiveLd(u, { noWarband: true }), 'Impetuous test'); if (!q.ok) for (const x of v.slice().sort((a, b) => a.c.dist - b.c.dist)) if (add(u, x.t)) break; }
    return decls;
  },
  reaction(charger, target, options, dist, all) {
    const lv = levelOf(target.side); if (lv === 2) return HARD.reaction(charger, target, options, all); if (lv === 0) return options.includes('stand') && Math.random() < .5 ? 'stand' : 'hold';
    if (options.includes('counter')) return 'counter'; const odds = unitPower(charger) / Math.max(1, unitPower(target));
    if (options.includes('fireflee') && odds > 1.2) return 'fireflee'; if (options.includes('stand') && WEAPONS[shooterWeapon(target)] && !target.troop.cav) return 'stand';
    if (options.includes('flee') && (hasRule(target, 'Fast Cavalry') || target.tt === 'WM') && odds > 1.5) return 'flee';
    if (options.includes('stand')) return 'stand';
    return 'hold';
  },
  async moveUnit(u) {
    if (!alive(u) || u.st.fleeing || isEngaged(u) || u.st.moved || u.st.stupid || u.st.charged || u.st.failedCharge) return; const lv = levelOf(u.side); if (lv === 2) return HARD.moveUnit(u, G.plan || {}); if (lv === 0 && Math.random() < .42) return;
    const enemies = liveUnits(1 - u.side).filter((v) => !v.st.fleeing); if (!enemies.length) return;
    if (isWM(u) || hasRule(u, 'Random Movement')) return; const M = moveOf(u); const wk = gunOf(u);
    const ctr = centre(fpOf(u));
    const target = enemies.sort((a, b) => V.dist(ctr, centre(fpOf(a))) - V.dist(ctr, centre(fpOf(b))))[0];
    const tc = centre(fpOf(target));
    const desired = Math.atan2(tc.y - ctr.y, tc.x - ctr.x);
    let dA = normAng(desired - u.a);
    // missile troops already in range and facing: stay still to shoot
    if (wk && !u.troop.cav) { const inArc = inFrontArc(fpOf(u), polyOf(target)); if (inArc && unitDist(u, target) <= WEAPONS[wk].range) return; }
    const dist = unitDist(u, target);
    const canMarch = !wk || u.troop.cav;
    let march = false;
    if (canMarch && dist > M + 8) { if (!enemyWithin(u, 8) || hasRule(u, 'Drilled') || flyOf(u)) march = true; else { const r = await ldTest(u, effectiveLd(u), 'March test (enemy within 8")'); march = r.ok; } }
    const maxM = march ? marchRate(u) * M : M;
    // don't end just short of a stronger enemy's charge: keep it simple — advance up to (dist - 1.2) for cavalry/infantry
    const deg = clamp(dA * 180 / Math.PI, -90, 90);
    const tries = [];
    if (Math.abs(deg) < 25) for (const frac of [1, 0.75, 0.5, 0.25]) tries.push([{ t: 'fwd', d: Math.min(maxM * frac, Math.max(0, dist - 1.2)) }]);
    for (const frac of [1, 0.75, 0.5, 0.25]) {
      const wheelDeg = Math.abs(deg) < 3 ? 0 : deg;
      const wheelCost = fpOf(u).w * Math.abs(wheelDeg) * Math.PI / 180;
      let fwdD = Math.max(0, (maxM - wheelCost) * frac);
      fwdD = Math.min(fwdD, Math.max(0, dist - 1.2));
      const steps = []; if (wheelDeg) steps.push({ t: 'wheel', deg: wheelDeg * Math.min(1, maxM / Math.max(wheelCost, 1e-6)) }); if (fwdD > 0.05) steps.push({ t: 'fwd', d: fwdD });
      tries.push(steps);
    }
    tries.push([{ t: 'wheel', deg: clamp(deg, -45, 45) / 2 }]);
    for (const steps of tries) { if (!steps.length) continue; const pl = planMove(u, steps, { march }); if (pl.valid) { u.p = pl.fp.p; u.a = pl.fp.a; u.files = pl.files; u.st.moved = true; u.st.marched = march; log(`${u.name} ${march ? 'marches' : 'moves'} (${steps.map((s) => s.t === 'fwd' ? 'forward ' + fmt(s.d) : 'wheel ' + Math.round(s.deg) + '°').join(', ')}; used ${fmt(pl.cost)})`); return; } }
  },
  // Reserve Move: after shooting, ride out of reach of the enemy or close in for the next turn
  async reserves(side) { if (levelOf(side) === 0) return; for (const u of liveUnits(side)) if (mayReserve(u)) { u.st.reserved = true; const e = nearestEnemy(u); if (!e) continue; const d = unitDist(u, e), back = shooterWeapon(u) && d < 10; const f = V.mul(fwd(u.a), back ? -1 : 1), M = back ? moveOf(u) / 2 : Math.min(moveOf(u), Math.max(0, d - 9)); let go = 0; while (go + .25 <= M) { const P = poly({ ...fpOf(u), p: V.add(u.p, V.mul(f, .25)) }); if (!insideTable(P) || houseIn(P) || G.units.some((v) => v !== u && alive(v) && polyDist(P, polyOf(v)) <= 1)) break; u.p = V.add(u.p, V.mul(f, .25)); go += .25; } if (go) { log(`${u.name} makes a Reserve Move: ${back ? 'back' : 'forward'} ${fmt(go)}.`); await ANIM.settle(3); } } },
  async shootAll(side) {
    for (const u of liveUnits(side)) {
      if (!canShoot(u) || (levelOf(side) === 0 && Math.random() < .3)) continue; const wk = shooterWeapon(u);
      const md = !!WEAPONS[wk].mode, opts = liveUnits(1 - side).filter((t) => (md ? !fireCheck(u, t) : !isEngaged(t) && losInfo(u, t).ok && unitDist(u, t) <= WEAPONS[wk].range));
      if (!opts.length) continue; if (md) { const b = opts.map((t) => ({ t, v: levelOf(side) === 0 ? Math.random() * 9 + 1 : fireWorth(u, t) })).sort((a, b) => b.v - a.v)[0]; if (b.v <= 0) continue; const was = new Set(liveUnits().map((x) => x.uid)); await fireMachine(u, b.t); await heavyCasualties(b.t, u); continue; }
      const t = levelOf(side) === 2 ? HARD.target(u, opts) : levelOf(side) === 0 ? opts[Math.floor(Math.random() * opts.length)] : opts.sort((a, b) => (unitDist(u, a) - unitDist(u, b)) + (b.troop.cav ? 3 : 0) - (a.troop.cav ? 3 : 0))[0];
      await shoot(u, t); await heavyCasualties(t, u);
    }
  },
};

// ---------- small armies: a hero with a line unit, shooters, something fast or big, about 750 points ----------
function smallList(key, target = 750) {
  const L = READY_LISTS[key], A = L.army, T = (e) => UNIT_DATA[A][e.tpl].tt || 'RI', pts = (e) => unitPoints(A, e), cl = (e) => JSON.parse(JSON.stringify(e)), clean = (n) => (n || '').replace(/\s*[({].*/, ''), nmOf = (e) => clean(e.label) || clean(UNIT_DATA[A][e.tpl].name), big = (e) => ['MI', 'MCa'].includes(T(e)), solo = (e) => /Ch|MCr|Be|WM/.test(T(e));
  const role = (e) => { const t = T(e); if (/Ca|Ch|MCr|Be/.test(t)) return 'fast'; const k = parseKit([e.kit || (UNIT_DATA[A][e.tpl].equipment.find((x) => x[3]) || [''])[0], ...(e.extras || [])].join(', ')); return k.ranged.length ? 'shoot' : t === 'MI' ? 'big' : 'foot'; };
  const lead = cl(L.units.find((e) => (e.chars || []).some((x) => x.bsb)) || L.units.find((e) => (e.chars || []).length)); lead.chars[0].general = true; delete lead.chars[0].bsb; lead.label = `${nmOf(lead)} (${clean(UNIT_DATA[A][lead.chars[0].tpl].name)})`;
  const fit = (e, max) => { const lo = big(e) ? 3 : solo(e) ? 1 : role(e) === 'fast' ? 5 : role(e) === 'shoot' ? 10 : unitPoints(A, { ...e, chars: [] }) / e.size > 12.5 ? 8 : 12, f = e.files || 5; if (big(e)) e.size = Math.min(e.size, 4); while (e.size > lo && pts(e) > max) e.size--; e.files = solo(e) ? 1 : role(e) === 'shoot' ? Math.ceil(e.size / 2) : big(e) ? 3 : Math.min(f, e.size); return e; };
  const out = [fit(lead, 250)], rest = L.units.filter((e) => !(e.chars || []).length).map(cl), left = () => target - out.reduce((a, e) => a + pts(e), 0);
  { const M = (e) => /WM|MCr|Be/.test(T(e)), B = rest.filter((e) => M(e) && pts(e) <= 235).sort((a, b) => (T(b) === 'WM') - (T(a) === 'WM') || pts(a) - pts(b))[0]; if (B) out.push(B); for (let i = rest.length - 1; i >= 0; i--) if (M(rest[i])) rest.splice(i, 1); } // one big piece
  const w0 = L.units.find((e) => (e.chars || []).some((c) => c.wizard)); if (w0) { const W = cl(w0), c0 = W.chars.find((c) => c.wizard).tpl, wz = SMALLWIZ[c0] || c0; W.chars = [{ tpl: wz, wizard: { level: 1 } }]; W.label = `${nmOf(w0)} (${clean(UNIT_DATA[A][wz].name)})`; out.push(fit(W, 200)); }
  for (const [r, m] of [['shoot', 130], ['fast', 170], ['foot', 170], ['big', 170], ['foot', 150], ['fast', 130], ['shoot', 110]]) { if (left() < 60 || out.length >= 5) break; const i = rest.findIndex((e) => role(e) === r && !out.some((o) => o.tpl === e.tpl)); if (i < 0) continue; const e = fit(rest.splice(i, 1)[0], Math.min(m, left())); if (pts(e) <= left() + 8) out.push(e); }
  for (let g = 0; g < 90 && left() > 6; g++) { const E = out.filter((e) => !solo(e) && !e.full && e.size < (big(e) ? 6 : role(e) === 'fast' ? 8 : 25)).sort((a, b) => big(a) - big(b) || a.size - b.size)[0]; if (!E) break; E.size++; if (left() < -8) { E.size--; E.full = 1; } } for (const e of out) { delete e.full; if (role(e) === 'foot') e.files = Math.max(5, Math.ceil(Math.sqrt(e.size + (e.chars ? 1 : 0)))); if (role(e) === 'shoot' && !big(e)) e.files = Math.ceil(e.size / 2); }
  return { name: L.name, army: A, colour: L.colour, units: out, small: true };
}
for (const k of Object.keys(READY_LISTS)) if (!/_[ts]$/.test(k)) Object.defineProperty(READY_LISTS, k + '_s', { get() { const v = smallList(k); Object.defineProperty(READY_LISTS, k + '_s', { value: v, enumerable: false }); return v; }, configurable: true, enumerable: false });

// ---------- Deployment ----------
function deployArmy(side, list) {
  const units = list.units.map((e) => buildUnit(side, list.army, e));
  const a = side === 0 ? -Math.PI / 2 : Math.PI / 2; for (const u of units) u.a = a;
  const gap = 3, avail = TABLE_W - 2;
  // line 1: deepest units; move the shallowest to line 2 until line 1 fits the table width
  let l1 = units.slice().sort((x, y) => fpOf(y).d - fpOf(x).d), l2 = [];
  const width = (arr) => arr.reduce((s, u) => s + fpOf(u).w, 0) + gap * Math.max(0, arr.length - 1);
  while (width(l1) > avail && l1.length > 1) l2.push(l1.pop());
  const d1 = Math.max(...l1.map((u) => fpOf(u).d));
  // line 2 units must fit in the remaining depth: widen them if necessary
  for (const u of l2) { while (fpOf(u).d > 12 - d1 - gap - 0.05 && u.files < modelCount(u)) u.files++; }
  if (width(l2) > avail) { while (width(l2) > avail && l2.length) l1.push(l2.pop()); }
  // order inside each line: cavalry and chariots on the flanks
  const arrange = (arr) => { const inf = arr.filter((u) => !u.troop.cav && !u.bodyProf), cav = arr.filter((u) => u.troop.cav || u.bodyProf); const out = []; cav.forEach((u, i) => (i % 2 ? out.push(u) : out.unshift(u))); out.splice(Math.ceil(out.length / 2), 0, ...inf); return out; };
  [[arrange(l1), 0], [arrange(l2), d1 + gap]].forEach(([line, back]) => {
    let x = (TABLE_W - width(line)) / 2;
    for (const u of line) { const fp = fpOf(u);
      if (side === 0) u.p = { x: x + fp.w / 2, y: TABLE_H - 12 + 0.05 + back };
      else u.p = { x: TABLE_W - (x + fp.w / 2), y: 12 - 0.05 - back };
      x += fp.w + gap; }
  });
  G.units.push(...units);
  return units;
}
// Scouts may be set up anywhere more than 12 inches from the enemy
const scoutsOk = (u) => { const P = polyOf(u); return hasRule(u, 'Scouts') && insideTable(P) && !houseIn(P) && liveUnits(1 - u.side).filter((v) => v.p.x > -20).every((v) => polyDist(P, polyOf(v)) > 12); };
function inDeployZone(u) { const P = polyOf(u); return scoutsOk(u) || P.every((q) => u.side === 0 ? q.y >= TABLE_H - 12 - 1e-6 && q.y <= TABLE_H : q.y <= 12 + 1e-6 && q.y >= 0) && insideTable(P); }

// before the first turn: the computer's scouts slip forward, and Vanguard units of both sides make a free move
async function beforeBattle(decide) {
  let any = false;
  for (const u of liveUnits()) if (!G.sides[u.side].human && hasRule(u, 'Scouts')) { const p0 = u.p, f = fwd(u.a); let best = p0; for (let d = 2; d <= 14; d += 1) for (const x of [0, -3, 3, -6, 6]) { u.p = V.add(V.add(p0, V.mul(f, d)), V.mul(rightV(u.a), x)); if (scoutsOk(u) && !G.units.some((v) => v !== u && alive(v) && polyDist(polyOf(u), polyOf(v)) <= 1)) { best = u.p; break; } } u.p = best; if (best !== p0) any = true; if (best !== p0) log(`Scouts: ${u.name} lie in wait ahead of the enemy line.`); }
  for (const u of liveUnits()) if (hasRule(u, 'Vanguard') && (await decide('vanguard', { u }))) { const d = moveStraight(u, moveOf(u), null); if (d) any = true; if (d) log(`Vanguard: ${u.name} moves up ${fmt(d)} before the battle.`); }
  if (any) await ANIM.settle(); await kurnous(decide); for (const s of [0, 1]) regiments(s);
}
const mayReserve = (u) => alive(u) && hasRule(u, 'Reserve Move') && !u.st.charged && !u.st.failedCharge && !u.st.marched && !u.st.fleeing && !u.st.rallied && !u.st.fellBack && !u.st.stupid && !u.st.reserved && !isEngaged(u);
async function undeadCrumble(side) {
  const gs = G.sides[side];
  if (!gs || !gs.generalDead) return;
  const list = liveUnits(side).filter((u) => hasRule(u, 'Necromantic Undead') || hasRule(u, 'Nehekharan Undead'));
  if (!list.length) return;
  log(`— ${gs.name}: Undead Crumble (General slain) —`, 'bad');
  for (const u of list) {
    if (!alive(u)) continue;
    const ld = effectiveLd(u);
    const r = await ldTest(u, ld, 'Leadership test (Crumble)');
    if (r.ok) continue;
    const diff = sum(r.r) - ld;
    const indR = rulesNow(u).find((x) => /^Indomitable/i.test(x));
    const ind = indR ? +(indR.match(/\((\d)\)/) || [0, 0])[1] : 0;
    const lost = Math.max(0, diff - ind);
    if (lost > 0) {
      log(`  ${u.name} crumbles by ${lost} Wound${lost === 1 ? '' : 's'}${ind ? ` (Indomitable −${ind})` : ''}.`, 'bad');
      await applyWounds(u, lost, false, { raw: true });
    }
  }
}
async function combatPhase(decide) {
  G.phase = 'combat'; log('— Combat phase —', 'phase');
  for (const c of [...G.combats]) { if (!G.combats.includes(c)) continue; await fightCombat(c, decide); }
  for (const x of [...G.combats]) closeRanks(x); for (const u of G.units) { if (!isEngaged(u)) u.st.disrupted = false; }
  await undeadCrumble(0); await undeadCrumble(1);
}
async function aiTurn(side, decide) {
  startPhaseCount(); await strategyPhase(side); await AIMagic.strategy(side, decide);
  G.phase = 'move'; log(`— ${G.sides[side].name}: Movement phase —`, 'phase');
  let snap = passSnap(); const decls = await AI.charges(side); await resolveCharges(side, decls, decide);
  await compulsoryMoves(side); await AIMagic.moving(side, decide, 'before');
  for (const u of liveUnits(side)) await AI.moveUnit(u);
  await AIMagic.moving(side, decide, 'after'); await passThrough(snap);
  G.phase = 'shoot'; log(`— ${G.sides[side].name}: Shooting phase —`, 'phase'); startPhaseCount(); await AIMagic.shooting(side, decide); await AI.shootAll(side); await AI.reserves(side);
  snap = passSnap(); await combatPhase(decide); await passThrough(snap);
}
function newGame(playerList, aiList, playerSide = 0) {
  G.units = []; G.combats = []; G.round = 1; G.logLines = []; G.uidSeq = 1; G.over = false; G.vort = []; G.support = []; G.curse = []; G.kurnous = null; G.tried = []; G.hitM = false;
  G.sides = [{ name: READY_LISTS[playerList].name.split(' — ')[0], list: playerList, colour: READY_LISTS[playerList].colour, human: true }, { name: READY_LISTS[aiList].name.split(' — ')[0], list: aiList, colour: READY_LISTS[aiList].colour, human: false }];
  G.reserve = [[], []]; G.firstDone = null; G.aiPlan = null; G.map = null;
  if (!arguments[3]) { deployArmy(0, READY_LISTS[playerList]); deployArmy(1, READY_LISTS[aiList]); G.deployMode = 'auto'; return; }
  const mode = arguments[3], style = arguments[4]; G.deployMode = mode;
  const u0 = READY_LISTS[playerList].units.map((e) => buildUnit(0, READY_LISTS[playerList].army, e));
  const u1 = READY_LISTS[aiList].units.map((e) => buildUnit(1, READY_LISTS[aiList].army, e));
  for (const u of [...u0, ...u1]) { u.p = { x: -50, y: -50 }; u.a = u.side === 0 ? -Math.PI / 2 : Math.PI / 2; }
  if (mode === 'auto') {
    const aiStyle = aiStyleFor(u1);
    if (!autoDeploy(0, u0, style)) { G.units = []; deployArmy(0, READY_LISTS[playerList]); } else G.units.push(...u0);
    if (!autoDeploy(1, u1, aiStyle)) { G.units = G.units.filter((u) => u.side === 0); deployArmy(1, READY_LISTS[aiList]); } else G.units.push(...u1);
    G.firstDone = null; G.aiStyle = aiStyle; // deployed together: nobody finished first
  } else { G.reserve = [u0, u1]; }
}

// ===== Deployment: one-by-one (alternating, you first) or auto layouts (Offensive / Defensive / Shooting) =====
function unitRole(u) { if (isWM(u) || (gunOf(u) && isBig(u))) return 'gun'; if (isBig(u)) return 'cav'; if (u.troop.cav || u.bodyProf) return 'cav'; if (shooterWeapon(u)) return 'missile'; return 'melee'; }
function zoneFront(side, back) { return side === 0 ? TABLE_H - 12 + 0.05 + back : 12 - 0.05 - back; }
function placeAt(u, side, x, back) { u.a = side === 0 ? -Math.PI / 2 : Math.PI / 2; u.p = { x: side === 0 ? x : TABLE_W - x, y: zoneFront(side, back) }; }
// lay one line of units centred on the table, `back` inches behind the front of the zone
function layLine(side, line, back, gap) { const w = line.reduce((s, u) => s + fpOf(u).w, 0) + gap * Math.max(0, line.length - 1); let x = (TABLE_W - w) / 2; for (const u of line) { const fw = fpOf(u).w; placeAt(u, side, x + fw / 2, back); x += fw + gap; } }
const lineWidth = (line, gap) => line.reduce((s, u) => s + fpOf(u).w, 0) + gap * Math.max(0, line.length - 1);
function flanks(centre, wings) { const L = [], R = []; wings.forEach((u, i) => (i % 2 ? R : L).push(u)); return [...L.reverse(), ...centre, ...R]; }
const DEPLOY_STYLES = {
  offensive: { name: 'Offensive', desc: 'Fighting blocks in the centre at the very front, cavalry and chariots on both flanks to charge early, shooters in a second line behind.' },
  defensive: { name: 'Defensive', desc: 'Shooters screen the front, the big fighting blocks wait a few inches back in the centre, cavalry held back on the flanks to counter-charge.' },
  shooting:  { name: 'Shooting', desc: 'Missile units form a wide gun line in the centre front with clear sight lines, fighting blocks guard its ends, cavalry on the far flanks.' },
};
function autoDeploy(side, units, style) {
  const gap = 2.5, avail = TABLE_W - 2;
  for (const u of units) { if (unitRole(u) === 'missile') u.files = Math.min(modelCount(u), Math.max(u.files, Math.ceil(modelCount(u) / 2))); }
  const melee = units.filter((u) => unitRole(u) === 'melee').sort((a, b) => unitPower(b) - unitPower(a));
  const missile = units.filter((u) => unitRole(u) === 'missile'), cav = units.filter((u) => unitRole(u) === 'cav');
  let l1, l2, back1 = 0, cavBack = 0;
  if (style === 'defensive') { l1 = missile; l2 = flanks(melee, cav); }
  else if (style === 'shooting') { const half = Math.ceil(melee.length / 2); l1 = flanks(flanks(missile, [...melee.slice(0, half), ...melee.slice(half)]), cav); l2 = []; }
  else { l1 = flanks(melee, cav); l2 = missile; }
  // overflow: move the outermost units of line 1 to line 2 until it fits
  while (lineWidth(l1, gap) > avail && l1.length > 1) { const u = l1.length % 2 ? l1.pop() : l1.shift(); l2.push(u); }
  while (lineWidth(l2, gap) > avail && l2.length > 1) l1.push(l2.pop());
  const d1 = l1.length ? Math.max(...l1.map((u) => fpOf(u).d)) : 0;
  for (const u of l2) while (fpOf(u).d > 12 - d1 - gap - 0.1 && u.files < modelCount(u)) u.files++;
  layLine(side, l1, back1, gap); layLine(side, l2, d1 + gap, gap);
  // rescue any unit the two lines could not fit: first free spot in the zone, front to back
  const clash = (u) => !inDeployZone(u) || units.some((v) => v !== u && polyDist(polyOf(u), polyOf(v)) <= 1);
  for (const u of units) if (clash(u)) { search: for (let back = 0; back < 12; back += 0.5) for (let k = 0; k < TABLE_W; k += 0.5) { const x = TABLE_W / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5 * 2; placeAt(u, side, x, back); if (!clash(u)) break search; } }
  const ok = units.every((u) => inDeployZone(u)) && units.every((u) => units.every((v) => v === u || polyDist(polyOf(u), polyOf(v)) > 1));
  return ok;
}
function aiStyleFor(units) { const m = units.filter((u) => unitRole(u) === 'missile').length; return m >= 3 ? 'shooting' : 'offensive'; }

// ---- one-by-one deployment (players alternate; human first) ----
function aiPickDeploy() {
  const res = G.reserve[1]; if (!res.length) return null;
  // planned slots from the AI's preferred layout, computed once
  if (!G.aiPlan) { const all = [...res]; const tmp = all.map((u) => ({ u, p: { ...u.p }, a: u.a, files: u.files })); autoDeploy(1, all, aiStyleFor(all)); G.aiPlan = all.map((u) => ({ uid: u.uid, p: { ...u.p }, a: u.a, files: u.files })); }
  // react: deploy cavalry opposite where the player has put cavalry, otherwise follow the plan order (centre first)
  const order = res.slice().sort((a, b) => Math.abs(planOf2(a).p.x - TABLE_W / 2) - Math.abs(planOf2(b).p.x - TABLE_W / 2));
  for (const u of order) { const pl = planOf2(u); u.p = { ...pl.p }; u.a = pl.a; u.files = pl.files; if (inDeployZone(u) && G.units.every((v) => polyDist(polyOf(u), polyOf(v)) > 1)) return u; }
  // fallback: scan the zone for a free spot
  const u = order[0];
  for (let back = 0; back < 10; back += 1) for (let x = 4; x < TABLE_W - 4; x += 1) { placeAt(u, 1, x, back); if (inDeployZone(u) && G.units.every((v) => polyDist(polyOf(u), polyOf(v)) > 1)) return u; }
  return u;
}
function planOf2(u) { return G.aiPlan.find((x) => x.uid === u.uid) || { p: u.p, a: u.a, files: u.files }; }
function commitDeploy(side, u) { G.reserve[side] = G.reserve[side].filter((x) => x !== u); G.units.push(u); log(`${G.sides[side].name} deploys ${u.name}.`); if (!G.reserve[side].length && G.firstDone == null) G.firstDone = side; }

// ===== Battlefield features =====
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function blobPoly(R, cx, cy, rx, ry, n = 18, jag = 0.22) { const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const k = 1 + (R() - 0.5) * 2 * jag; pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k }); } return pts; }
function buildMap(seed) {
  const R = mulberry(seed); const F = [];
  const nmY0 = 13.5, nmY1 = 34.5; // keep features in no-man's land, clear of both 12" deployment strips
  const lines = []; // sampled points of the river and road, which other features keep clear of
  const bez = (p, t) => { const u = 1 - t; return { x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x, y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y }; };
  const free = (cx, cy, r) => F.every((f) => !f.c || Math.hypot(f.c.x - cx, f.c.y - cy) > r + f.r + 1.5) && lines.every((q) => Math.hypot(q.x - cx, q.y - cy) > r * 1.25 + q.w);
  const place = (rMin, rMax, tries = 60) => { for (let i = 0; i < tries; i++) { const r = rMin + R() * (rMax - rMin); const cx = 3 + r + R() * (TABLE_W - 6 - 2 * r); const cy = nmY0 + r * 0.7 + R() * Math.max(0.1, nmY1 - nmY0 - 1.4 * r); if (free(cx, cy, r)) return { cx, cy, r }; } return null; };
  // river: enters from a side edge and winds into a pond
  if (R() < 0.8) { const left = R() < 0.5; let x = left ? -1 : TABLE_W + 1, y = nmY0 + 3 + R() * (nmY1 - nmY0 - 6); const pts = [{ x, y }]; let dir = left ? 0 : Math.PI; const len = 22 + R() * 16; for (let s = 0; s < len; s += 1.5) { dir += (R() - 0.5) * 0.5; const ny = y + Math.sin(dir) * 1.5; if (ny < nmY0 + 1.5 || ny > nmY1 - 1.5) dir = -dir; x += Math.cos(dir) * 1.5; y = clamp(y + Math.sin(dir) * 1.5, nmY0 + 1.5, nmY1 - 1.5); pts.push({ x, y }); } F.push({ kind: 'river', pts, w: 2.2 + R() * 1.2 }); pts.forEach((q) => lines.push({ x: q.x, y: q.y, w: 2.5 })); F.push({ kind: 'pond', c: { x, y }, r: 2.6 + R() * 1.5, poly: blobPoly(R, x, y, 3 + R() * 1.5, 2.2 + R() * 1.2, 16, 0.15) }); }
  // road: crosses the table from side to side
  { const y0 = nmY0 + 2 + R() * (nmY1 - nmY0 - 4), y3 = nmY0 + 2 + R() * (nmY1 - nmY0 - 4); const rp = [{ x: -2, y: y0 }, { x: 24, y: y0 + (R() - 0.5) * 14 }, { x: 48, y: y3 + (R() - 0.5) * 14 }, { x: TABLE_W + 2, y: y3 }]; F.push({ kind: 'road', p: rp, w: 1.6 }); for (let t = 0; t <= 1; t += 0.02) lines.push({ ...bez(rp, t), w: 1.6 }); }
  for (let i = 0; i < 2; i++) { const s = place(3.5, 5.5); if (s) F.push({ kind: 'hill', c: { x: s.cx, y: s.cy }, r: s.r, poly: blobPoly(R, s.cx, s.cy, s.r * 1.25, s.r * 0.85, 20, 0.12) }); }
  for (let i = 0; i < 3; i++) { const s = place(2.8, 4.5); if (s) { const poly = blobPoly(R, s.cx, s.cy, s.r * 1.1, s.r * 0.9, 16, 0.25); const trees = []; for (let k = 0; k < s.r * s.r * 1.6; k++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * s.r * 0.95; trees.push({ x: s.cx + Math.cos(a) * d * 1.1, y: s.cy + Math.sin(a) * d * 0.9, r: 0.55 + R() * 0.7 }); } F.push({ kind: 'wood', c: { x: s.cx, y: s.cy }, r: s.r, poly, trees }); } }
  { const s = place(3, 4); if (s) F.push({ kind: 'field', c: { x: s.cx, y: s.cy }, r: s.r, w: s.r * 2.2, h: s.r * 1.4, a: (R() - 0.5) * 0.8, tone: R() < 0.5 ? 0 : 1 }); }
  if (R() < 0.7) { const s = place(1.4, 1.6); if (s) F.push({ kind: 'house', c: { x: s.cx, y: s.cy }, r: s.r, a: (R() - 0.5) * 0.6 }); }
  const rocks = []; for (let i = 0; i < 26; i++) rocks.push({ x: R() * TABLE_W, y: R() * TABLE_H, r: 0.15 + R() * 0.35 }); F.push({ kind: 'rocks', list: rocks });
  return { seed, features: F };
}
let TERR = null, TERR_MAP = null;
const terrain = () => (G.vort && G.vort.length && G.map ? terrain0().concat(vortTerr()) : terrain0());
function terrain0() {
  if (!G.map) return [];
  if (TERR_MAP === G.map && TERR) return TERR;
  const out = [];
  for (const f of G.map.features) {
    if (f.kind === 'wood') out.push({ f, kind: 'wood', polys: [f.poly], difficult: true, gloom: true });
    else if (f.kind === 'pond') out.push({ f, kind: 'pond', polys: [f.poly], difficult: true });
    else if (f.kind === 'hill') out.push({ f, kind: 'hill', polys: [f.poly], hill: true });
    else if (f.kind === 'house') { const P = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.push({ x: f.c.x + Math.cos(a) * 1.4, y: f.c.y + Math.sin(a) * 1.4 }); } out.push({ f, kind: 'house', polys: [P], impassable: true, blocks: true }); }
    else if (f.kind === 'river') {
      const ps = [], h = f.w / 2;
      for (let i = 0; i < f.pts.length - 1; i++) { const a = f.pts[i], b = f.pts[i + 1]; const L = Math.hypot(b.x - a.x, b.y - a.y) || 1; const nx = -(b.y - a.y) / L * h, ny = (b.x - a.x) / L * h; const ex = (b.x - a.x) / L * 0.35, ey = (b.y - a.y) / L * 0.35; ps.push([{ x: a.x + nx - ex, y: a.y + ny - ey }, { x: b.x + nx + ex, y: b.y + ny + ey }, { x: b.x - nx + ex, y: b.y - ny + ey }, { x: a.x - nx - ex, y: a.y - ny - ey }]); }
      out.push({ f, kind: 'river', polys: ps, difficult: true });
    }
  }
  TERR_MAP = G.map; TERR = out; return out;
}
// true if two polygons touch (works for the irregular terrain outlines, not just convex shapes)
function polyTouch(A, B) {
  if (A.some((p) => pointInPoly(p, B)) || B.some((p) => pointInPoly(p, A))) return true;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (segIntersect(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true;
  return false;
}
function bbox(P) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of P) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; } return { x0, y0, x1, y1 }; }
function polyInTerr(P, pred) { const b = bbox(P); return terrain().some((T) => pred(T) && T.polys.some((Q, i) => { const q = (T.bb || (T.bb = T.polys.map(bbox)))[i]; if (b.x1 < q.x0 || b.x0 > q.x1 || b.y1 < q.y0 || b.y0 > q.y1) return false; return polyTouch(P, Q); })); }
function ptInTerr(p, T) { return T.polys.some((Q) => pointInPoly(p, Q)); }
function slotCentres(u) { return modelCount(u) > 0 ? modelSlots(u).map((s) => ({ x: s.poly.reduce((a, q) => a + q.x, 0) / s.poly.length, y: s.poly.reduce((a, q) => a + q.y, 0) / s.poly.length })) : []; }
function fracIn(u, pred) { const c = slotCentres(u); if (!c.length) return 0; const Ts = terrain().filter(pred); return c.filter((p) => Ts.some((T) => ptInTerr(p, T))).length / c.length; }
function onHill(u) { return fracIn(u, (T) => T.hill); } // share of models (0..1) standing on a hill
function inTerrFeature(u, T) { return slotCentres(u).some((p) => ptInTerr(p, T)); }
const TERRAIN_RULE = { wood: 'difficult terrain: −1 Movement, charges keep the lower dice, Disrupted (no rank bonus) with a quarter of the unit inside. Blocks sight through it.', river: 'shallow river, difficult terrain: −1 Movement, charges keep the lower dice, Disrupted with a quarter of the unit in it.', pond: 'difficult terrain: −1 Movement, charges keep the lower dice, Disrupted with a quarter of the unit in it.', hill: 'open ground. A unit on it shoots with one extra rank, sees over units not on a hill, and gets +1 combat result for the high ground. Blocks sight between units not on it.', house: 'impassable and blocks line of sight.', field: 'open ground.', road: 'open ground.' };
function ensureMap() { if (!G.map) G.map = buildMap((Math.random() * 2 ** 31) | 0); return G.map; }
function featureAt(w) {
  if (!G.map) return null; const F = G.map.features;
  for (const f of F) { if ((f.kind === 'wood' || f.kind === 'hill' || f.kind === 'pond') && pointInPoly(w, f.poly)) return f; if (f.kind === 'field' && Math.abs(local({ p: f.c, a: f.a + Math.PI / 2, w: 0, d: 0 }, w).x) < f.h / 2 + 0.01 && Math.hypot(w.x - f.c.x, w.y - f.c.y) < f.w / 2) return f; if (f.kind === 'river' && f.pts.some((q) => Math.hypot(q.x - w.x, q.y - w.y) < f.w / 2 + 0.4)) return f; if (f.kind === 'house' && Math.hypot(w.x - f.c.x, w.y - f.c.y) < 1.4) return f; }
  return null;
}
const FEATURE_NAME = { vortex: 'Cloud of magic', wood: 'Wood', hill: 'Hill', river: 'River', pond: 'Pond', field: 'Farm field', house: 'Farmhouse', road: 'Road' };

