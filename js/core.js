// ===== Table helpers, taps, movement planning and turn flow =====
const W2S = (p) => ({ x: view.ox + p.x * view.scale, y: view.oy + p.y * view.scale });
const S2W = (x, y) => ({ x: (x - view.ox) / view.scale, y: (y - view.oy) / view.scale });

function pathPoly(P) { ctx.beginPath(); P.forEach((q, i) => { const s = W2S(q); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.closePath(); }
const COL = { act: '#2f9e44', done: '#6b7178', enemy: '#9a7252', char: '#e6b422' };
function canActNow(u) { if (UI.actCache && UI.actCacheKey === actKey()) return UI.actCache.has(u.uid); return canActNowRaw(u); }
function actKey() { return [G.turnNo, G.sub, G.phase, UI.busy, UI.decls.length, UI.history.length, G.logLines.length].join('|'); }
function canActNowRaw(u) {
  if (u.side !== UI.playerSide || !alive(u)) return false;
  if (G.phase === 'deploy') return true;
  if (!isPlayerTurn() || UI.busy) return false;
  if (u.st.fleeing) return false;
  if (G.sub === 'magic') return castable(u, 'strategy');
  if (G.sub === 'charge') return canDeclareCharge(u) && !UI.decls.some((d) => d.u === u) && validTargets(u, UI.decls).length > 0;
  if (G.sub === 'move') return canMove(u) || (!UI.reserve && castable(u, 'move'));
  if (G.sub === 'shoot') { const wk = shooterWeapon(u); const gun = canShoot(u) && liveUnits(1 - u.side).some((t) => (WEAPONS[wk].mode ? !fireCheck(u, t) : !isEngaged(t) && unitDist(u, t) <= WEAPONS[wk].range && losInfo(u, t).ok)); return gun || castable(u, 'shoot'); }
  if (G.sub === 'combat') return isEngaged(u);
  return false;
}
function isCaster(u) { return castersIn(u).length > 0; }
const castable = (u, phase) => castersIn(u).some((c) => spellsOf(c).some((s) => canCastNow(u, c, s, phase) && spellTargets(u, c, s).length));
const dropSpell = () => { UI.spell = null; UI.spellTarget = null; UI.spellSpot = null; };
// a tap while a spell is chosen: a friend, an enemy, or a place on the table
function spellTap(w, u) {
  const { u: cu, c, s } = UI.spell, mine = u && u.side === UI.playerSide;
  if (s.to === 'spot') { if (u) { toast('It has to be a free place'); return; } if (spotOk(cu, c, s, w)) UI.spellSpot = w; else toast(`Within ${rangeOf(cu, c, s)}″ of the wizard, and touching nobody`); return; }
  if (s.then === 'step' && UI.spellTarget && !u) { const t = UI.spellTarget, p = V.add(w, V.mul(fwd(t.a), fpOf(t).d / 2)); if (stepOk(t, p)) UI.spellSpot = p; else toast('Up to 12″ away, more than 6″ from the enemy, with room for everybody'); return; }
  if (u && (s.to === 'friend' ? mine : !mine)) { if (spellTargets(cu, c, s).includes(u)) { UI.spellTarget = u; UI.spellSpot = null; return; } toast(s.to === 'friend' ? 'The spell cannot reach or help that unit' : 'That unit is out of range or out of sight'); return; }
  if (mine) { UI.sel = u; if (u !== cu) dropSpell(); }
}
function shortName(u) { const n = modelCount(u); return u.name.replace(/\s*\(.*\)/, '') + ' ' + (n < u.startModels ? n + '/' + u.startModels : n); }
function shade(hex, amt) { if (hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16); const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255); return `rgb(${r},${g},${b})`; }
function unitAt(w) { const us = G.units.filter((u) => alive(u) && pointInPoly(w, polyOf(u))); return us[0] || null; }

function onTap(w) {
  if (UI.busy) return;
  if (UI.measureOn) { if (!UI.measure || UI.measure.b) UI.measure = { a: w }; else UI.measure.b = w; draw(); return; }
  const u = unitAt(w);
  if (!u && typeof featureAt === 'function' && !(G.sub === 'move' && UI.sel && canMove(UI.sel)) && !(G.deployMode === 'manual' && UI.placing)) { const f = featureAt(w); if (f) toast(`${FEATURE_NAME[f.kind]}: ${TERRAIN_RULE[f.kind] || 'decoration only.'}`); }
  if (G.phase === 'deploy') { if (G.deployMode === 'manual' && UI.placing && !u) { placeManual(w); return; } UI.sel = u; renderPanel(); draw(); return; }
  if (!isPlayerTurn()) { UI.sel = u; renderPanel(); draw(); return; }
  if (UI.spell && ['magic', 'shoot', 'move'].includes(G.sub)) spellTap(w, u);
  else if (G.sub === 'magic') UI.sel = u; else if (G.sub === 'charge') {
    if (u && u.side === UI.playerSide) { UI.sel = u; UI.chargeTarget = null; }
    else if (u && UI.sel) UI.chargeTarget = u;
    else UI.sel = u;
  } else if (G.sub === 'move') {
    if (u && u.side === UI.playerSide && u !== UI.sel) { selectForMove(u); }
    else if (!u && UI.sel && canMove(UI.sel)) { faceAndGo(w); }
    else if (u && u.side !== UI.playerSide) { UI.sel = u; UI.mp = null; UI.plan = []; UI.ghost = null; }
    else if (u && u === UI.sel) { /* keep */ }
  } else if (G.sub === 'shoot') {
    if (u && u.side === UI.playerSide) { UI.sel = u; UI.shootTarget = null; }
    else if (u && UI.sel && UI.sel.side === UI.playerSide) UI.shootTarget = u;
    else UI.sel = u;
  } else UI.sel = u;
  renderPanel(); draw();
}
function isPlayerTurn() { return G.active === UI.playerSide && !G.over; }

// ---------- movement helpers ----------
function canMove(u) { if (UI.reserve) return !!u && u.side === UI.playerSide && mayReserve(u); return u && u.side === UI.playerSide && alive(u) && !u.st.moved && !u.st.fleeing && !isEngaged(u) && !u.st.stupid && !u.st.charged && !u.st.failedCharge; }
// ----- movement plan: optional manoeuvre (turn/reform), then a wheel, then forward (negative = back) -----
function selectForMove(u) { UI.sel = u; UI.mp = { wheel: 0, fwd: 0, man: null }; UI.march = false; UI.shootTarget = null; UI.chargeTarget = null; replan(); }
function stepsOf(mp) { const s = []; if (mp.man) s.push(mp.man); if (Math.abs(mp.wheel) > 0.05) s.push({ t: 'wheel', deg: mp.wheel }); if (mp.fwd > 0.004) s.push({ t: 'fwd', d: mp.fwd }); else if (mp.fwd < -0.004) s.push({ t: 'back', d: -mp.fwd }); return s; }
function budget() { const u = UI.sel; const M = moveOf(u); return UI.march ? marchRate(u) * M : M; }
function planOf(mp) { const u = UI.sel; const pl = planMove(u, stepsOf(mp), { march: UI.march }); if (UI.march && ((mp.man && !(mp.man.t === 'turn' && hasRule(u, 'Fast Cavalry'))) || mp.fwd < 0)) { pl.valid = false; pl.reason = 'Marching units may only wheel and move forward'; } return pl; }
function replan() { const u = UI.sel; if (!u || !UI.mp) { UI.ghost = null; return; } UI.plan = stepsOf(UI.mp); UI.ghost = UI.plan.length ? planOf(UI.mp) : null; }
// largest value in [0, target] (same sign) for which the plan stays legal (monotone search)
function clampValue(key, target) {
  const mp = UI.mp; const test = (v) => planOf({ ...mp, [key]: v }).valid;
  if (test(target)) return target;
  let lo = 0, hi = target; if (!test(0)) return mp[key];
  for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (test(mid)) lo = mid; else hi = mid; }
  return key === 'wheel' ? Math.trunc(lo * 10) / 10 : Math.trunc(lo * 100) / 100;
}
function setMove(key, val) { const mp = UI.mp; if (!mp) return; if (key === 'fwd' && val < 0 && UI.march) { toast('Marching units cannot move backwards'); val = 0; } if (key === 'wheel') { const keep = mp.fwd; mp.fwd = 0; mp.wheel = clampValue('wheel', val); mp.fwd = keep ? clampValue('fwd', keep) : 0; } else mp[key] = clampValue(key, val); replan(); renderPanel(); draw(); }
function wheelCost(mp) { const u = UI.sel; const pre = mp.man ? planMove(u, [mp.man]).fp : fpOf(u); return pre.w * Math.abs(mp.wheel) * Math.PI / 180; }
function faceAndGo(w) {
  const u = UI.sel; const base = UI.mp.man ? planMove(u, [UI.mp.man]).fp : fpOf(u);
  const l = local(base, w); let deg = clamp(Math.atan2(l.x, l.y) * 180 / Math.PI, -90, 90);
  if (l.y < 0 && Math.abs(l.x) < base.w) { // point is behind: offer to step back instead
    UI.mp.wheel = 0; UI.mp.fwd = clampValue('fwd', Math.max(-budget() / 2, l.y)); replan(); return;
  }
  UI.mp.fwd = 0; UI.mp.wheel = clampValue('wheel', Math.round(deg * 10) / 10);
  const after = planOf(UI.mp).fp; const l2 = local(after, w);
  UI.mp.fwd = clampValue('fwd', Math.max(0, Math.floor(l2.y * 100) / 100)); replan();
}
function canMoveFwd() { return true; }
// handles in screen space for the selected unit (front arrow on the ghost, front corners on the start position)
function moveHandles() {
  const u = UI.sel; if (!u || G.sub !== 'move' || !canMove(u) || !UI.mp) return [];
  const pre = UI.mp.man ? planMove(u, [UI.mp.man]).fp : fpOf(u); const c = corners(pre);
  const g = UI.ghost ? UI.ghost.fp : pre; const tip = V.add(g.p, V.mul(fwd(g.a), 1.2));
  return [{ kind: 'fwd', w: tip }, { kind: 'wheelR', w: V.add(c.fl, V.mul(fwd(pre.a), 0.0)), pivot: c.fr }, { kind: 'wheelL', w: c.fr, pivot: c.fl }];
}
function handleAt(sx, sy) { for (const h of moveHandles()) { const s = W2S(h.w); if (Math.hypot(s.x - sx, s.y - sy) <= 22) return h; } return null; }
function dragHandle(h, w, start) {
  const u = UI.sel; const pre = UI.mp.man ? planMove(u, [UI.mp.man]).fp : fpOf(u);
  if (h.kind === 'fwd') { const g = planOf({ ...UI.mp, fwd: 0 }).fp; const along = V.dot(V.sub(w, g.p), fwd(g.a)) - 1.2; const v = Math.round(along * 20) / 20; UI.mp.fwd = clampValue('fwd', clamp(v, UI.march ? 0 : -budget() / 2, budget())); }
  else { const a0 = Math.atan2(h.w.y - h.pivot.y, h.w.x - h.pivot.x), a1 = Math.atan2(w.y - h.pivot.y, w.x - h.pivot.x); let deg = normAng(a1 - a0) * 180 / Math.PI; if (h.kind === 'wheelR') deg = Math.max(0, deg); else deg = Math.min(0, deg); const keep = UI.mp.fwd; UI.mp.fwd = 0; UI.mp.wheel = clampValue('wheel', clamp(Math.round(deg), -90, 90)); UI.mp.fwd = keep ? clampValue('fwd', keep) : 0; }
  replan(); draw(); renderReadout();
}
function readoutText() {
  const mp = UI.mp, g = UI.ghost; if (!mp) return '';
  const parts = [];
  if (mp.man) parts.push(mp.man.t === 'turn' ? `${mp.man.deg === 180 ? 'About face' : 'Turn ' + (mp.man.deg > 0 ? 'right' : 'left') + ' 90°'} (${fmt(moveOf(UI.sel) * Math.abs(mp.man.deg) / 360)})` : `${Math.abs(mp.man.files - UI.sel.files) > 5 ? 'Reform' : 'Redress the ranks'} to ${mp.man.files} wide (${Math.abs(mp.man.files - UI.sel.files) > 5 ? 'uses the whole move' : hasRule(UI.sel, 'Drilled') ? 'free: Drilled' : fmt(moveOf(UI.sel) / 2)})`);
  if (Math.abs(mp.wheel) > 0.05) parts.push(`Wheel ${mp.wheel > 0 ? 'right' : 'left'} ${Math.abs(mp.wheel)}° (${fmt(wheelCost(mp))})`);
  if (mp.fwd > 0.004) parts.push(`Forward ${fmt(mp.fwd)}`); if (mp.fwd < -0.004) parts.push(`Back ${fmt(-mp.fwd)} (= ${fmt(-2 * mp.fwd)} of your move)`);
  return parts.length ? `${parts.join(' + ')} = <b>${fmt(g ? g.cost : 0)}</b> of ${fmt(budget())}` : 'No move planned yet';
}
function renderReadout() { const r = document.getElementById('readout'); if (r) r.innerHTML = readoutText(); const m = document.getElementById('meterbar'); if (m && UI.ghost) m.style.width = Math.min(100, UI.ghost.cost / budget() * 100) + '%'; const f = document.getElementById('vFwd'); if (f) f.textContent = (UI.mp.fwd < 0 ? 'Back ' : '') + fmt(Math.abs(UI.mp.fwd)); const wv = document.getElementById('vWheel'); if (wv) wv.textContent = (UI.mp.wheel > 0 ? 'Right ' : UI.mp.wheel < 0 ? 'Left ' : '') + Math.abs(UI.mp.wheel) + '°'; }

async function placeManual(w) {
  const u = UI.placing; if (!u) return;
  u.a = UI.playerSide === 0 ? -Math.PI / 2 : Math.PI / 2; u.p = { x: w.x, y: w.y };
  if (!inDeployZone(u) || G.units.some((v) => polyDist(polyOf(u), polyOf(v)) <= 1)) { u.p = { x: -50, y: -50 }; toast(hasRule(u, 'Scouts') ? 'Scouts go anywhere more than 12″ from the enemy, and more than 1″ from other units' : 'It must fit completely inside your 12″ strip and stay more than 1″ from other units'); return; }
  commitDeploy(UI.playerSide, u); UI.placing = null; UI.busy = true; renderPanel(); draw();
  const aiTurns = G.reserve[UI.playerSide].length ? 1 : G.reserve[1 - UI.playerSide].length;
  for (let i = 0; i < aiTurns; i++) { await sleep(450); const v = aiPickDeploy(); if (!v) break; commitDeploy(1 - UI.playerSide, v); draw(); }
  UI.busy = false; renderPanel(); draw();
}
function setFiles(u, d) { const old = u.files; u.files = clamp(u.files + d, 1, modelCount(u)); if (!inDeployZone(u) || G.units.some((v) => v !== u && alive(v) && polyDist(polyOf(u), polyOf(v)) < 1)) { u.files = old; toast('No room for that frontage here'); } renderPanel(); draw(); }
const stepTxt = (s) => s.t === 'fwd' ? `forward ${fmt(s.d)}` : s.t === 'back' ? `back ${fmt(s.d)}` : s.t === 'wheel' ? `wheel ${s.deg > 0 ? 'right' : 'left'} ${Math.abs(s.deg)}°` : s.t === 'turn' ? (s.deg === 180 ? 'about face' : `turn ${s.deg > 0 ? 'right' : 'left'} 90°`) : `reform ${s.files} wide`;
async function toggleMarch() {
  if (UI.busy) return; const u = UI.sel; if (UI.march) { UI.march = false; UI.mp.fwd = clampValue('fwd', UI.mp.fwd); replan(); renderPanel(); draw(); return; }
  if (UI.marchTested[u.uid] === false) { toast('This unit already failed its March test this turn'); return; }
  if (enemyWithin(u, 8) && !hasRule(u, 'Drilled') && UI.marchTested[u.uid] == null) { UI.busy = true; const r = await ldTest(u, effectiveLd(u), 'March test (enemy within 8")'); UI.busy = false; UI.marchTested[u.uid] = r.ok; if (!r.ok) { toast('March test failed — normal move only'); renderPanel(); return; } }
  UI.march = true; UI.mp.man = null; if (UI.mp.fwd < 0) UI.mp.fwd = 0; replan(); renderPanel(); draw();
}
function confirmMove() {
  const u = UI.sel, g = UI.ghost; if (!g || !g.valid) { toast(g ? g.reason : 'Plan a move first'); return; }
  UI.history.push({ u, p: { ...u.p }, a: u.a, files: u.files, marched: u.st.marched, moved: u.st.moved, reserved: u.st.reserved });
  u.p = g.fp.p; u.a = g.fp.a; u.files = g.files; if (UI.reserve) u.st.reserved = true; else { u.st.moved = true; u.st.marched = UI.march; }
  log(`${u.name} ${UI.march ? 'marches' : 'moves'}: ${UI.plan.map(stepTxt).join(' → ')} (used ${fmt(g.cost)} of ${fmt(budget())})`);
  UI.plan = []; UI.mp = null; UI.ghost = null; UI.sel = null; UI.showMore = false; renderPanel(); draw();
}
function undoMove() { const h = UI.history.pop(); if (!h) return; const u = h.u; u.p = h.p; u.a = h.a; u.files = h.files; u.st.moved = !!h.moved; u.st.reserved = !!h.reserved; u.st.marched = h.marched; log(`${u.name}'s move is taken back.`); UI.sel = null; UI.mp = null; UI.ghost = null; renderPanel(); draw(); }
function startPhaseCountFor(t) { if (t.st.phaseStart == null) t.st.phaseStart = modelCount(t); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function startBattle() {
  if (UI.busy || G.phase !== 'deploy') return; for (const u of liveUnits(UI.playerSide)) if (!inDeployZone(u)) { toast(`${u.name} is outside your deployment zone`); return; }
  UI.busy = true; UI.sel = null; G.phase = 'roll'; G.sub = 'roll'; renderPanel(); draw(); await beforeBattle(playerDecide); draw();
  const bret = [0, 1].filter((x) => READY_LISTS[G.sides[x].list].army === 'kingdom-of-bretonnia');
  if (bret.length === 1) { // Blessings of the Lady: pray instead of rolling for the first turn (not against another Bretonnian army)
    const bs = bret[0]; const pray = G.sides[bs].human ? await modal('Pray to the Lady?', 'Your knights can kneel in prayer instead of rolling for the first turn. If you pray, the enemy takes the first turn, and every unit with <b>Blessings of the Lady</b> gets a <b>6+ ward save</b> (5+ against Strength 5 or more) until it flees. Grail Knights are blessed either way.', [['Pray (the enemy goes first)', true], ['Roll for the first turn', false]]) : true;
    if (pray) { G.sides[bs].blessed = true; log(`${G.sides[bs].name} kneel and pray to the Lady: their knights are blessed (6+ ward, 5+ against S5+). ${G.sides[1 - bs].name} takes the first turn.`, 'hdr'); G.first = 1 - bs; G.round = 1; G.active = G.first; await beginTurn(); return; }
  }
  const fd = G.firstDone; const me = UI.playerSide; // null = both armies deployed together (Auto): no +1 for anyone
  const kur = (s) => (G.kurnous || []).filter((x) => x !== s).length, myB = (fd === me ? 1 : 0) + kur(me), cpuB = (fd != null && fd !== me ? 1 : 0) + kur(1 - me);
  let myT, cpuT;
  for (;;) {
    const r0 = await d6Show({ title: 'Roll for the first turn', step: `Your roll${myB ? ` (+${myB}${kur(me) ? ' for the enemy’s Arrow of Kurnous' : ' for finishing deployment first'})` : ''}`, roller: me, sum: true, plus: myB || undefined });
    const r1 = await d6Show({ title: 'Roll for the first turn', step: `Computer's roll${cpuB ? ` (+${cpuB}${kur(1 - me) ? ' for your Arrow of Kurnous' : ' for finishing deployment first'})` : ''}`, roller: 1 - me, sum: true, plus: cpuB || undefined, myTotal: r0 + myB, cpuBonus: cpuB, tieMe: fd === me });
    myT = r0 + myB; cpuT = r1 + cpuB; log(`Roll for first turn: you ${r0}${myB ? '+' + myB : ''} = ${myT}, computer ${r1}${cpuB ? '+' + cpuB : ''} = ${cpuT}`, 'hdr');
    if (myT !== cpuT || fd != null) break;
    log('Tie — roll again.', 'hdr');
  }
  G.first = myT === cpuT ? fd : myT > cpuT ? me : 1 - me; log(`${G.sides[G.first].name} takes the first turn.`, 'hdr');
  G.round = 1; G.active = G.first; await beginTurn();
}
async function beginTurn() {
  if (G.round > (G.maxRounds || 6)) { G.over = true; G.phase = 'over'; log(`Game over after ${G.maxRounds || 6} rounds.`, 'hdr'); narrate('end', true); renderPanel(); draw(); return; }
  G.turnNo++; UI.reserve = false; UI.history = []; UI.mp = null; UI.sel = null; UI.decls = []; UI.marchTested = {}; UI.plan = []; UI.ghost = null; dropSpell(); UI.castMove = null; UI.snap = null; G.phase = 'strategy'; G.sub = 'start';
  if (UI.leave) { UI.busy = false; renderPanel(); return; }
  if (!G.sides[G.active].human) {
    UI.busy = true; narrate('enemy', true); renderPanel(); draw();
    await aiTurnAnimated(G.active);
    UI.busy = false; return nextTurn();
  }
  if (typeof MP !== 'undefined' && MP.isOnlineGame() && G.active !== MP.mySide()) {
    UI.busy = false; renderPanel(); draw();
    return;
  }
  UI.busy = true; renderPanel(); draw(); startPhaseCount(); await strategyPhase(G.active); UI.busy = false; if (UI.leave) { renderPanel(); return; }
  if (liveUnits(G.active).some((u) => castable(u, 'strategy')) || ripList(G.active).some((x) => canTry(G.active, x))) { G.phase = 'strategy'; G.sub = 'magic'; narrate('magic'); renderPanel(); draw(); return; }
  await startCharges();
}
async function startCharges() {
  if (UI.busy) return; UI.busy = true; narrate('charge');
  G.phase = 'move'; G.sub = 'charge'; UI.sel = null; dropSpell(); log(`— ${G.sides[G.active].name}: Movement phase —`, 'phase');
  // impetuous units must test
  for (const u of liveUnits(G.active)) if (hasRule(u, 'Impetuous') && canDeclareCharge(u)) { const opts = validTargets(u, UI.decls); if (opts.length) { const r = await ldTest(u, effectiveLd(u, { noWarband: true }), 'Impetuous test'); if (!r.ok) { const t = opts.sort((a, b) => a.c.dist - b.c.dist)[0].t; UI.decls.push({ u, t, forced: true }); log(`  ${u.name} must charge ${t.name}!`, 'bad'); } } }
  UI.busy = false; renderPanel(); draw();
}
async function doCharges() { if (UI.busy) return; UI.busy = true; renderPanel(); const snap = passSnap(); await resolveCharges(G.active, UI.decls, playerDecide); UI.decls = []; UI.chargeTarget = null; await compulsoryMoves(G.active); await passThrough(snap); UI.snap = passSnap(); G.sub = 'move'; UI.busy = false; narrate('move'); renderPanel(); draw(); }
async function endMovement() { if (UI.busy) return; dropSpell(); UI.castMove = null; if (UI.snap && G.vort && G.vort.length) { UI.busy = true; UI.mp = null; UI.sel = null; UI.ghost = null; UI.plan = []; renderPanel(); draw(); await passThrough(UI.snap); await ANIM.unfocus(); UI.busy = false; } UI.snap = null; if (UI.reserve) { UI.history = []; UI.mp = null; UI.sel = null; UI.ghost = null; UI.plan = []; for (const u of liveUnits(UI.playerSide)) u.st.reserved = true; return endShooting(); } UI.history = []; UI.mp = null; G.phase = 'shoot'; G.sub = 'shoot'; UI.sel = null; UI.ghost = null; UI.plan = []; log(`— ${G.sides[G.active].name}: Shooting phase —`, 'phase'); startPhaseCount(); narrate('shoot'); renderPanel(); draw(); }
function endShooting() { if (UI.busy) return; dropSpell(); if (!UI.reserve && liveUnits(UI.playerSide).some(mayReserve)) { UI.reserve = true; UI.snap = passSnap(); UI.march = false; G.sub = 'move'; UI.history = []; UI.sel = null; UI.shootTarget = null; UI.mp = null; UI.ghost = null; UI.plan = []; renderPanel(); draw(); return; } UI.reserve = false; narrate(G.combats.length ? 'combat' : 'nocombat'); G.phase = 'combat'; G.sub = 'combat'; UI.sel = null; UI.shootTarget = null; renderPanel(); draw(); }
async function doCombat() { if (UI.busy) return; UI.busy = true; renderPanel(); const snap = passSnap(); await combatPhase(playerDecide); await passThrough(snap); UI.busy = false; draw(); nextTurn(); }
function nextTurn() {
  if (!liveUnits(0).length || !liveUnits(1).length) { G.over = true; G.phase = 'over'; if (typeof MP !== 'undefined' && MP.isOnlineGame()) MP.commitTurnToRoom(G.active); narrate('end', true); renderPanel(); draw(); return; }
  if (G.active !== G.first) G.round++;
  G.active = 1 - G.active;
  if (typeof MP !== 'undefined' && MP.isOnlineGame()) {
    MP.commitTurnToRoom(G.active);
    renderPanel(); draw();
    return;
  }
  beginTurn();
}
async function aiTurnAnimated(side) {
  const pause = () => { draw(); renderTop(); return sleep(350); };
  startPhaseCount(); await strategyPhase(side); await AIMagic.strategy(side, playerDecide); await pause();
  G.phase = 'move'; log(`— ${G.sides[side].name}: Movement phase —`, 'phase');
  const think = async (job) => { if (levelOf(side) !== 2) return null; const t = setTimeout(() => $('#think').classList.add('show'), 200); const r = await THINK(job, side); clearTimeout(t); $('#think').classList.remove('show'); return r; };
  const ids = await think('charges'), decls = ids ? ids.map(([u, t]) => ({ u: unitById(u), t: unitById(t) })).filter((d) => d.u && d.t && alive(d.u) && alive(d.t)) : await AI.charges(side); if (ids) for (const u of liveUnits(side)) if (hasRule(u, 'Impetuous') && canDeclareCharge(u) && !decls.some((d) => d.u === u)) { const v = validTargets(u, decls); if (v.length && !(await ldTest(u, effectiveLd(u, { noWarband: true }), 'Impetuous test')).ok) decls.push({ u, t: v.sort((a, b) => a.c.dist - b.c.dist)[0].t }); } UI.decls = decls; await pause(); let snap = passSnap(); await resolveCharges(side, decls, playerDecide); UI.decls = []; await pause();
  await compulsoryMoves(side); await AIMagic.moving(side, playerDecide, 'before'); await pause();
  const plan = await think('moves'); await ANIM.overview(liveUnits(side)); for (const u of liveUnits(side)) { if (plan) await BRAIN.put(u, plan.find((x) => x[0] === u.uid)); else await AI.moveUnit(u); draw(); if (ANIM.on() && !V3.skipping) await sleep(160 / UI.animSpeed); } await ANIM.settle(7); await ANIM.unfocus(); // the whole enemy line advances together
  await AIMagic.moving(side, playerDecide, 'after'); await passThrough(snap);
  G.phase = 'shoot'; log(`— ${G.sides[side].name}: Shooting phase —`, 'phase'); startPhaseCount(); await AIMagic.shooting(side, playerDecide); await AI.shootAll(side); await AI.reserves(side); await pause();
  snap = passSnap(); await combatPhase(playerDecide); await passThrough(snap); await pause();
}

