// ===== The hard computer thinks ahead: it plays the next turns out in its head, with the real rules, and takes the plan that ends best =====
// Runs in a background worker when the browser allows it, so the picture keeps moving. The same file is loaded by the page (to ask) and by the worker (to think).
const BRAIN = {
  KEYS: ['units', 'combats', 'round', 'active', 'phase', 'sub', 'first', 'sides', 'uidSeq', 'turnNo', 'maxRounds', 'deployMode', 'firstDone', 'level', 'levels', 'reserve', 'vort', 'tried', 'support'], ms: 2600, plays: 0,
  pack() { const g = {}; for (const k of this.KEYS) g[k] = G[k]; return JSON.stringify(g, (k, v) => (k === 'duel' || k === 'troop' || k === 'retired' || k === 'lastFp' ? undefined : v)); },
  load(s) { const map = G.map; Object.assign(G, JSON.parse(s), { map, duel: null, wiped: [], over5: [0, 0], spellCR: {}, caster: null, striker: null, curse: [], hitM: false, curRound: 0, logLines: [], onLog: null, over: false }); for (const u of G.units) u.troop = TROOP[u.tt]; },
  // what the table is worth to one side, in points
  worth(side) { let v = 0; for (const u of G.units) { const s = u.side === side ? 1 : -1; let q = 0; if (alive(u)) { q = .2 + .8 * unitStrength(u) / unitStartUS(u); if (u.st.fleeing) q *= .35; } v += s * u.points * q; } for (const s of [0, 1]) { if (G.sides[s].generalDead) v += s === side ? -100 : 100; if (G.sides[s].bsbDead) v += s === side ? -50 : 50; }
    for (const c of G.combats) { const us = c.units.map(unitById).filter((u) => u && alive(u)), A = us.filter((u) => u.side === side), B = us.filter((u) => u.side !== side); if (!A.length || !B.length) continue; const f = (X, Y) => { const o = fightOdds(X.map((u) => ({ u, edge: (engagedWith(u).find((e) => e.uid === Y.uid) || {}).theirEdge || 'front' })), Y, false); return o.value; }; v += A.length >= B.length ? .45 * f(A, B[0]) : -.45 * f(B, A[0]); } return v; },
  // even dice: in every six rolls each number comes once, so one look ahead is close to what usually happens
  even(seed) { const R = this.mul(seed); let B = []; return () => { if (!B.length) { B = [0, 1, 2, 3, 4, 5]; for (let i = 5; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; } } return (B.pop() + R()) / 6; }; },
  mul(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
  // play on from a packed table: first() makes the choice, then the ordinary computer plays both sides for `more` turns
  async play(state, side, first, more, seed) {
    this.load(state); this.plays++; G.levels = [1, 1]; const r0 = RNG, h0 = DICE_HOOK; RNG = this.even(seed); DICE_HOOK = null; try { await first(); let s = side; for (let i = 0; i < more; i++) { s = 1 - s; if (!liveUnits(0).length || !liveUnits(1).length) break; if (s === G.first) { G.round++; if (G.round > (G.maxRounds || 6)) break; } G.active = s; G.turnNo++; await aiTurn(s, autoDecide); } return this.worth(side); } finally { RNG = r0; DICE_HOOK = h0; }
  },
  // the rest of a turn after the charges, or after the moves
  async rest(side, from) { const snap = passSnap(); if (from === 'charge') { await compulsoryMoves(side); for (const u of liveUnits(side)) await AI.moveUnit(u); } await passThrough(snap); G.phase = 'shoot'; startPhaseCount(); await AIMagic.shooting(side, autoDecide); await AI.shootAll(side); await AI.reserves(side); await combatPhase(autoDecide); },
  // options: [{name, run}], tried in rounds; weak ones drop out early
  async choose(state, side, options, more, lim, from) {
    const t0 = Date.now(), O = options.map((o) => ({ ...o, sum: 0, n: 0 })); let live = O.slice(), k = 0; while (Date.now() - t0 < lim && k < 14) { for (const o of live) { if (k > 1 && Date.now() - t0 > lim) break; o.sum += await this.play(state, side, async () => { await o.run(); await this.rest(side, from); }, more, 1000 + k * 77); o.n++; } k++; if (k >= 2 && live.length > 2) { live.sort((a, b) => b.sum / b.n - a.sum / a.n); live = live.slice(0, Math.max(2, Math.ceil(live.length * .6))); } if (live.length < 2) break; } live.sort((a, b) => b.sum / b.n - a.sum / a.n); return live[0];
  },
  async charges(state, side, ms) {
    this.load(state); const uids = (L) => L.map((d) => [d.u.uid, d.t.uid]), key = (L) => uids(L).map((x) => x.join('>')).sort().join(), seen = new Set(), opts = []; const add = (L, name) => { const k = key(L); if (seen.has(k)) return; seen.add(k); const ids = uids(L); opts.push({ name, ids, run: async () => { const D = ids.map(([u, t]) => ({ u: unitById(u), t: unitById(t) })); await resolveCharges(side, D, autoDecide); } }); };
    const all = []; for (const u of liveUnits(side)) if (canDeclareCharge(u)) for (const { t, c } of validTargets(u)) all.push({ u, t, c, v: chargeOdds(c) * fightOdds([{ u, edge: c.edge }], t).value }); if (!all.length) return []; const lv = G.levels, plain = await (async () => { G.levels = [1, 1]; try { return await AI.charges(side); } finally { G.levels = lv; } })(), smart = HARD.charges(side);
    add(smart, 'smart'); add(plain, 'plain'); add([], 'none'); for (const t of new Set(all.map((x) => x.t))) { const L = all.filter((x) => x.t === t && !(shooterWeapon(x.u) && !x.u.troop.cav && t.tt !== 'WM')).sort((a, b) => b.v - a.v).slice(0, 3); if (L.length > 1) { const two = []; for (const x of L) if (computeCharge(x.u, t, two).ok) two.push({ u: x.u, t }); if (two.length > 1) { add([...smart.filter((d) => d.t !== t && !two.some((q) => q.u === d.u)), ...two], 'together'); } } } all.sort((a, b) => b.v - a.v); for (const x of all.slice(0, 3)) add([{ u: x.u, t: x.t }], 'one'); if (smart.length > 1) for (const d of smart) add(smart.filter((x) => x !== d), 'less');
    const best = await this.choose(state, side, opts.slice(0, 9), 1, ms, 'charge'); return best.ids;
  },
  // movement: whole-army plans first, then single units that might stand better
  async moves(state, side, ms) {
    this.load(state); const snap = () => liveUnits(side).filter((u) => u.st.moved && !u.st.charged).map((u) => [u.uid, u.p, u.a, u.files, !!u.st.marched]), t0 = Date.now(); const plans = []; const make = async (name, fn) => { this.load(state); G.levels = [1, 1]; await fn(); plans.push({ name, pos: snap() }); }; const lay = (pos) => { for (const [id, p, a, f, m] of pos) { const u = unitById(id); if (!u || !alive(u)) continue; u.p = p; u.a = a; u.files = f; u.st.moved = true; u.st.marched = m; } };
    await make('advance', async () => { for (const u of liveUnits(side)) await AI.moveUnit(u); }); await make('careful', async () => { for (const u of liveUnits(side)) await HARD.moveUnit(u, {}); }); await make('wait', async () => { for (const u of liveUnits(side)) if (u.troop.cav || u.bodyProf) await HARD.moveUnit(u, {}); }); await make('riders wait', async () => { for (const u of liveUnits(side)) if (!u.troop.cav && !u.bodyProf) await AI.moveUnit(u); });
    const run = (pos) => async () => { lay(pos); for (const u of liveUnits(side)) if (!pos.some((x) => x[0] === u.uid)) u.st.moved = true; }; let best = await this.choose(state, side, plans.map((p) => ({ ...p, run: run(p.pos) })), 2, ms * .55, 'move');
    // try to improve the best plan unit by unit
    let pos = best.pos, val = null; const seeds = [11, 12, 13]; const judge = async (P) => { let s = 0; for (const k of seeds) s += await this.play(state, side, async () => { await run(P)(); await this.rest(side, 'move'); }, 2, k * 131); return s / seeds.length; }; const ids = pos.map((x) => x[0]).concat(plans.flatMap((p) => p.pos.map((x) => x[0]))).filter((x, i, a) => a.indexOf(x) === i); const order = ids.map((id) => { this.load(state); return unitById(id); }).filter(Boolean).sort((a, b) => b.points - a.points).map((u) => u.uid);
    for (const id of order) { if (Date.now() - t0 > ms) break; const alts = []; for (const p of plans) { const x = p.pos.find((q) => q[0] === id) || null, k = JSON.stringify(x); if (!alts.some((a) => a.k === k)) alts.push({ k, x }); } const cur = JSON.stringify(pos.find((q) => q[0] === id) || null); for (const a of alts) { if (a.k === cur || Date.now() - t0 > ms) continue; const P = pos.filter((q) => q[0] !== id).concat(a.x ? [a.x] : []); this.load(state); lay(P); const L = G.units.filter(alive); if (L.some((u, i) => L.some((v, j) => j > i && polysOverlap(polyOf(u), polyOf(v), .03)))) continue; if (val == null) val = await judge(pos); const v = await judge(P); if (v > val + 6) { val = v; pos = P; break; } } }
    return pos;
  },
};
// carry out one move of a plan in the real game. Marching close to an enemy still needs its real test.
BRAIN.put = async (u, x) => {
  if (!x || !alive(u) || u.st.fleeing || isEngaged(u) || u.st.moved || u.st.charged || u.st.failedCharge) return; const [, p, a, f, m] = x;
  if (m && enemyWithin(u, 8) && !hasRule(u, 'Drilled') && !(await ldTest(u, effectiveLd(u), 'March test (enemy within 8")')).ok) return HARD.moveUnit(u, { walk: true });
  const was = u.p, d = V.dist(centre(fpOf(u)), centre({ ...fpOf(u), p, a })); u.p = { ...p }; u.a = a; u.files = f; u.st.moved = true; u.st.marched = m; if (d > .3 || was.x !== p.x) log(`${u.name} ${m ? 'marches' : 'moves'} ${d > .3 ? fmt(d) : 'on the spot'}`);
};
// ----- on the page: a worker thinks, the picture keeps moving -----
let THINK = null;
if (typeof document !== 'undefined') {
  let W = null, n = 0, dead = false; const wait = new Map(); const end = (e) => { if (e) console.warn('thinking stopped', e.message || e); dead = true; W = null; for (const f of [...wait.values()]) f(null); wait.clear(); };
  BRAIN.time = { charges: 1100, moves: 1700 };
  BRAIN.start = () => { if (!W && !dead) try { W = new Worker('js/brain.js'); W.onmessage = (e) => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.err) console.warn(e.data.err); if (f) f(e.data.err ? null : e.data.r); }; W.onerror = end; } catch (e) { end(e); } return W; };
  THINK = (job, side) => new Promise((ok) => { if (levelOf(side) !== 2 || !BRAIN.start()) return ok(null); const id = ++n, ms = BRAIN.time[job], t = setTimeout(() => { if (wait.delete(id)) ok(null); }, ms * 2 + 4000); wait.set(id, (r) => { clearTimeout(t); ok(r); }); W.postMessage({ id, job, side, state: BRAIN.pack(), map: JSON.parse(JSON.stringify(G.map)), ms }); });
}
// ----- inside the worker -----
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  self.ANIM = new Proxy({}, { get: (t, k) => (k === 'on' ? () => false : k === 'then' ? undefined : async () => {}) }); self.UI = { playerSide: 0 }; importScripts('data.js', 'rules.js', 'war.js', 'wave_a.js', 'wave_b.js', 'wave_c.js', 'mounts.js');
  // rules.js and data.js use top-level const, which later scripts of this worker can see
  onmessage = async (e) => { const { id, job, state, side, map, ms } = e.data; try { G.map = map; postMessage({ id, r: await BRAIN[job](state, side, ms) }); } catch (err) { postMessage({ id, err: String(err && err.stack || err) }); } };
}
