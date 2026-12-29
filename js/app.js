// ===== Start screen, loading, menus, saved battles, and the choices you make in a fight =====
DICE_HOOK = showDice; let loadN = 0, loadMax = 1, bootP = null;
const bump = () => { loadN++; $('#load .bar i').style.width = Math.min(100, 100 * loadN / loadMax) + '%'; };
const boot = () => bootP || (bootP = V3.boot(bump).catch((e) => { console.warn(e); V3.failed = true; }));
const FULL = () => Object.keys(READY_LISTS).filter((k) => !/_[ts]$/.test(k) && !/^custom_/.test(k)); const shortA = (k) => (READY_LISTS[k] ? READY_LISTS[k].name.split(' — ')[0] : k);
const isCustomKey = (k) => /^(custom|gen|mp)_[01]$/.test(k);
let useCustomMe = false, useCustomFoe = false;
const ORDER = ['empire', 'orcs', 'bretonnia', 'dwarfs', 'highelves', 'darkelves', 'woodelves', 'skaven', 'vampires', 'tombkings', 'lizardmen', 'ogres', 'woc', 'daemons', 'beastmen', 'chaosdwarfs', 'cathay'];
let pickMe = store.get('me', 'empire'), pickFoe = store.get('foe', 'orcs'), pickSize = store.get('size', 'f'), pickPts = +(store.get('pts', '2000') || 2000), pickStyle = store.get('style', 'offensive'), pickLevel = +store.get('level', '1');
if (typeof UI !== 'undefined' && !UI.diceMode) UI.diceMode = store.get('diceMode', 'combined');
const SIZES = { s: '750 points a side, 5 rounds', f: '2,000 points a side, 6 rounds' }, LEVELS = ['Holds back and misses chances', 'Plays soundly', 'Thinks ahead before every move'];
const sizeDesc = (n) => `${Number(n).toLocaleString()} points a side, ${(typeof ARCHETYPES !== 'undefined' && ARCHETYPES.ROUNDS[n]) || 6} rounds`;
function home() {
  if (SV.timer) saveStep();
  UI.busy = false; UI.duel = null; closeTray(); G.phase = 'start'; G.over = false; G.units = []; G.combats = []; V3.fight = null; if (V3.on) V3.show(false); $('#board').style.display = 'none'; $('#plates').classList.add('hide'); $('#app').classList.remove('play'); for (const s of ['hud', 'side', 'dock']) $('#' + s).classList.add('hide'); $('#skip').classList.remove('show');
  const S = $('#start'); S.innerHTML = `<div class="art" style="background-image:url(art/cover_clash.jpg);background-position:62% center"></div><div class="menu"><div><h1>Old World Battles</h1><p class="sub">Unofficial fan trainer for Warhammer: The Old World</p></div></div>`; const M = S.querySelector('.menu'); const big = (t, s, fn, c = '') => { const b = btn(`<b>${t}</b><span>${s}</span>`, fn, 'big ' + c); M.append(b); };
  const sv = loadSave();
  const pcCount = typeof SAVES !== 'undefined' ? SAVES.count() : (sv ? 1 : 0);
  const mpCount = typeof MP !== 'undefined' && typeof localStorage !== 'undefined' ? (JSON.parse(localStorage.getItem('owb_mp_myrooms') || '[]') || []).length : 0;
  const totalActive = pcCount + mpCount;
  if (totalActive > 0 && typeof MP !== 'undefined') {
    big(`Continue / Active games (${totalActive})`, `${pcCount} vs. Computer · ${mpCount} Online — pick any ongoing battle`, () => { sndInit(); TUT.on = false; MP.openContinueHub(); }, 'cta');
  } else if (sv) {
    big('Continue battle', `${shortA(sv.lists[0])} against ${shortA(sv.lists[1])}, ${sv.g.phase === 'deploy' ? 'setting up' : 'round ' + sv.g.round}${ago(sv.t) ? ' · ' + ago(sv.t) : ''}`, () => { if (!SV.opening) { SV.opening = true; resume(sv).finally(() => { SV.opening = false; }); } }, 'cta');
  }
  big('Online multiplayer', 'Public lobby, invite codes, Quick (3–5m) & Long (12h) async games', () => { sndInit(); TUT.on = false; if (typeof MP !== 'undefined') MP.openLobby(); }, '');
  big('Learn to play', 'A small battle with a spoken guide', () => { sndInit(); TUT.on = true; go('empire_t', 'orcs_t', 'auto', 'shooting'); }, totalActive ? '' : 'cta'); big('New battle', 'Choose armies, size and enemy strength', () => { sndInit(); TUT.on = false; pickArmy(0); }, ''); big('Army builder', 'Customize units, heroes, mounts and points lists', () => { sndInit(); TUT.on = false; BUILDER.open({ slot: 0, baseKey: pickMe, fromKey: useCustomMe && READY_LISTS.custom_0 ? 'custom_0' : pickMe, size: pickSize, onApply: () => { useCustomMe = true; pickArmy(2); } }); }, ''); if (!sv && !SV.settled) M.append(el('<p class="fine" role="status">Looking for your saved battle…</p>')); const f = el('<div class="foot"></div>'); f.append(btn('Rules', () => openRules()), btn('Settings', () => openMenu()), btn('Credits', () => openCredits())); M.append(f, el('<p class="fine">Free fan game for the 1.5 rules. Not made or approved by Games Workshop.</p>')); S.classList.add('show'); clearTimeout(SND.warT); music('menu'); boot();
}
function pickArmy(step) {
  const S = $('#start'); S.innerHTML = `<div class="pick"><header></header><div class="arm"></div><div class="pfoot"></div></div>`; const H = S.querySelector('header'), A = S.querySelector('.arm'), F = S.querySelector('.pfoot'); H.append(btn(svg(IC.back, 22), () => (step ? pickArmy(step - 1) : home()), 'ib')); H.append(el(`<h2>${['Your army', 'Your enemy', 'The battle'][step]}</h2>`));
  if (step < 2) { for (const k of ORDER.filter((x) => READY_LISTS[x])) { if (step && k === pickMe) continue; const b = btn(`<b>${shortA(k)}</b>`, () => { if (step) { pickFoe = k; useCustomFoe = false; } else { pickMe = k; useCustomMe = false; } store.set(step ? 'foe' : 'me', k); pickArmy(step + 1); }, (step ? pickFoe : pickMe) === k ? 'on' : ''); b.style.backgroundImage = `url(art/a-${k}.webp)`; A.append(b); } if (step) { const r = btn('Surprise me', () => { const o = FULL().filter((k) => k !== pickMe); pickFoe = o[Math.floor(Math.random() * o.length)]; useCustomFoe = false; pickArmy(2); }, 'b2'); r.style.width = '100%'; F.append(r); } else F.remove(); return; }
  A.className = 'menu'; A.style.cssText = 'margin-top:14px;align-content:start;overflow-y:auto;touch-action:pan-y'; F.remove(); const big = (t, s, fn, c = '') => A.append(btn(`<b>${t}</b><span>${s}</span>`, fn, 'big ' + c)); const D = { offensive: ['Attack', 'Infantry in front, cavalry on both sides, shooters behind.'], defensive: ['Defend', 'Shooters in front, infantry waiting behind them.'], shooting: ['Gun line', 'All shooters in the middle with a clear view.'] };
  const activeMe = useCustomMe && READY_LISTS.custom_0 ? 'custom_0' : pickMe;
  const activeFoe = useCustomFoe && READY_LISTS.custom_1 ? 'custom_1' : pickFoe;
  const artMe = (READY_LISTS[activeMe] && READY_LISTS[activeMe].baseKey) || pickMe;
  const artFoe = (READY_LISTS[activeFoe] && READY_LISTS[activeFoe].baseKey) || pickFoe;
  const vs = el('<div class="versus"></div>'); [[activeMe, artMe, useCustomMe], [activeFoe, artFoe, useCustomFoe]].forEach(([k, ak, isC], i) => { const b = btn(`<b><small>${i ? 'Enemy' : 'You'}${isC ? ' · Custom' : ''}</small>${shortA(k)}</b>`, () => pickArmy(i)); b.style.backgroundImage = `url(art/a-${ak}.webp)`; vs.append(b); }); A.append(vs);
  const cRow = el('<div class="bld-vs-acts"></div>');
  const savedMe = READY_LISTS.custom_0 && (READY_LISTS.custom_0.baseKey === pickMe || !pickMe);
  cRow.append(
    btn(useCustomMe ? 'Edit my custom list' : (savedMe ? 'Use my custom list' : 'Customize my army'), () => {
      if (!useCustomMe && savedMe) { useCustomMe = true; pickArmy(2); return; }
      BUILDER.open({ slot: 0, baseKey: artMe, fromKey: activeMe, size: pickSize, onApply: () => { useCustomMe = true; pickArmy(2); } });
    }, 'b2' + (useCustomMe ? ' on' : '')),
    btn(useCustomFoe ? 'Edit enemy list' : 'Customize enemy', () => BUILDER.open({ slot: 1, baseKey: artFoe, fromKey: activeFoe, size: pickSize, onApply: () => { useCustomFoe = true; pickArmy(2); } }), 'b2' + (useCustomFoe ? ' on' : ''))
  );
  A.append(cRow);
  const col = (r) => { r.classList.add('col'); A.append(r); };
  const ptsOpts = [500, 750, 1000, 1500, 2000, 2500, 3000].map((n) => [String(n), n]);
  if (!ptsOpts.some((x) => x[1] === pickPts)) pickPts = 2000;
  col(seg('Battle size', useCustomMe || useCustomFoe ? 'Custom lists keep their own points limit' : sizeDesc(pickPts), ptsOpts, pickPts, (v) => { pickPts = +v; pickSize = pickPts <= 1000 ? 's' : 'f'; store.set('pts', String(pickPts)); store.set('size', pickSize); renderPreview(); return sizeDesc(pickPts); }));
  col(seg('Enemy', LEVELS[pickLevel], [['Easy', 0], ['Normal', 1], ['Hard', 2]], pickLevel, (v) => { pickLevel = v; store.set('level', String(v)); return LEVELS[v]; }));
  col(seg('Playstyle', (typeof ARCHETYPES !== 'undefined' && ARCHETYPES.MIX[pickStyle] ? ARCHETYPES.MIX[pickStyle].desc : ''), [['Attack', 'offensive'], ['Defend', 'defensive'], ['Gun line', 'shooting']], pickStyle, (v) => { pickStyle = v; store.set('style', v); renderPreview(); return ARCHETYPES.MIX[v].desc; }));
  const prevBox = el('<div class="arch-preview" style="padding:10px 12px;margin:6px 0 8px;border:1px solid rgba(220,182,108,.35);border-radius:8px;background:rgba(20,16,12,.72);font-size:13px;line-height:1.4"></div>');
  A.append(prevBox);
  function renderPreview() {
    if (useCustomMe || typeof ARCHETYPES === 'undefined' || !READY_LISTS[activeMe]) {
      prevBox.innerHTML = useCustomMe ? `<b>Custom army selected</b> · ${(READY_LISTS.custom_0 && READY_LISTS.custom_0.units.length) || 0} units` : '';
      return;
    }
    const gen = ARCHETYPES.generate(pickMe, pickPts, pickStyle);
    if (!gen) { prevBox.innerHTML = ''; return; }
    const army = gen.army;
    const names = gen.units.slice(0, 6).map((u) => {
      const tpl = UNIT_DATA[army] && UNIT_DATA[army][u.tpl];
      const nm = tpl ? tpl.name.replace(/\s*\{.*?\}/g, '') : u.tpl;
      return u.size > 0 ? `${nm} (${u.size})` : nm;
    });
    const more = gen.units.length > 6 ? ` +${gen.units.length - 6} more` : '';
    const warn = gen.limitedShooting ? `<div style="color:#ffb36b;margin-top:4px">⚠ Limited shooting faction — filled with available ranged/magic &amp; screens.</div>` : '';
    prevBox.innerHTML = `<div><b>${gen.name}</b> · <span style="color:#f0c975">${gen.total}/${pickPts} pts</span> · <span class="muted">Chars ${gen.cats.characters} · Core ${gen.cats.core} · Spec ${gen.cats.special} · Rare ${gen.cats.rare}</span></div><div class="muted" style="margin-top:3px">${names.join(', ')}${more}</div>${warn}`;
    const cBtn = btn('Customize this generated list in Builder', () => {
      READY_LISTS.custom_0 = gen;
      useCustomMe = true;
      BUILDER.open({ slot: 0, baseKey: pickMe, fromKey: 'custom_0', limit: pickPts, onApply: () => { useCustomMe = true; pickArmy(2); } });
    }, 'b2');
    cBtn.style.marginTop = '7px';
    prevBox.append(cBtn);
  }
  renderPreview();
  const gateBox = el('<div id="newBattleGate"></div>');
  A.append(gateBox);
  A.append(el('<h3>Line up and start</h3>'));
  const startBtns = [];
  for (const k of ['offensive', 'defensive', 'shooting']) {
    const b = big(D[k][0], D[k][1], () => go(activeMe, activeFoe, 'auto', k), k === pickStyle ? 'cta' : '');
    startBtns.push(b);
  }
  const manBtn = big('Place each unit myself', 'You and the computer take turns, one unit at a time.', () => go(activeMe, activeFoe, 'manual', pickStyle));
  startBtns.push(manBtn);
  let allowIgnoreRules = false;
  function refreshGate() {
    if (typeof ARCHETYPES === 'undefined' || !useCustomMe || !READY_LISTS.custom_0) {
      gateBox.innerHTML = '';
      startBtns.forEach((b) => { b.disabled = false; });
      return;
    }
    const L = READY_LISTS.custom_0;
    const v = ARCHETYPES.validateList(L, L.limit || pickPts);
    const bypassed = !!(L.freePlay || allowIgnoreRules);
    if (v.legal) {
      gateBox.innerHTML = `<div style="padding:7px 10px;margin:4px 0 6px;border-radius:6px;background:rgba(47,158,68,.16);border:1px solid rgba(47,158,68,.5);color:#9ef0ad;font-size:12px">✓ Custom list is legal under Warhammer: The Old World 1.5 rules (${v.total}/${v.limit} pts).</div>`;
      startBtns.forEach((b) => { b.disabled = false; });
    } else {
      const items = v.warnings.map((w) => `<li>${w}</li>`).join('');
      gateBox.innerHTML = `<div style="padding:9px 11px;margin:4px 0 6px;border-radius:6px;background:rgba(168,38,30,.22);border:1px solid rgba(232,96,80,.65);color:#ffc4bc;font-size:12px;line-height:1.4"><b>${bypassed ? '⚠ Free Play Active — Rules Bypassed' : '✕ Cannot start battle — illegal army list:'}</b><ul style="margin:4px 0 6px 18px;padding:0">${items}</ul><label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#ffe4a8"><input type="checkbox" id="nbIgnoreRules" ${bypassed ? 'checked' : ''}><span><b>Free Play (Ignore Rules)</b> — allow starting anyway</span></label></div>`;
      const cb = gateBox.querySelector('#nbIgnoreRules');
      if (cb) cb.onchange = () => { allowIgnoreRules = cb.checked; L.freePlay = cb.checked; refreshGate(); };
      startBtns.forEach((b) => { b.disabled = !bypassed; });
    }
  }
  refreshGate();
}
async function loading(lists, text) {
  loadMax = (V3.booted ? 0 : V3.steps) + 2; const at = V3.booted && !bootP ? 0 : loadN; loadN = Math.min(at, loadMax - 2); $('#load p').textContent = text; $('#load').classList.add('show'); $('#load .bar i').style.width = 100 * loadN / loadMax + '%'; await boot();
  if (!V3.failed) try { await V3.loadArmies(lists.map((k) => READY_LISTS[k].army), bump); } catch (e) { console.warn(e); V3.failed = true; } $('#load .bar i').style.width = '100%';
}
const TIPS = ['Hit a unit in the flank or rear: it loses its rank bonus and you gain points in the fight.', 'Two-finger twist turns the camera. Zoom out and it looks down like a map.', 'Tap a unit card to fly to that unit. Tap it again for its full profile.', 'Long charges fail often. Move closer first and charge next turn.', 'Keep your General near the line: units within 12″ use his Leadership.', 'A charge through woods or water keeps the lower die.'];
function enter() { music('calm'); setTimeout(drumLoad, 5000); $('#start').classList.remove('show'); $('#start').innerHTML = ''; $('#load').classList.remove('show'); $('#app').classList.add('play'); for (const s of ['hud', 'side', 'dock']) $('#' + s).classList.remove('hide'); $('#plates').classList.remove('hide'); $('#bMap').innerHTML = svg(IC.map, 21); $('#bMap').classList.remove('on'); PIC.clear(); TOP.clear(); cardSig = ''; MAPSEED = null; }
function show3D() { if (V3.failed) { V3.on = false; $('#board').style.display = 'block'; $('#bMap').classList.add('hide'); sizeMap(); fitMap(); draw(); toast('3D is not available in this browser, so you get the flat map'); return; } V3.reset(); V3.show(true); V3.viewArmy(); V3.tune(); }
async function go(p, a, mode, style) {
  let runP = p, runA = a;
  if (!TUT.on && typeof ARCHETYPES !== 'undefined') {
    const useStyle = style || pickStyle || 'offensive';
    if (!isCustomKey(p) && !/_[ts]$/.test(p) && READY_LISTS[p]) {
      const gp = ARCHETYPES.generate(p, pickPts, useStyle);
      if (gp) { READY_LISTS.gen_0 = gp; runP = 'gen_0'; }
    }
    if (!isCustomKey(a) && !/_[ts]$/.test(a) && READY_LISTS[a]) {
      const foeStyle = ARCHETYPES.FACTION_STYLE[READY_LISTS[a].army] || 'offensive';
      const ga = ARCHETYPES.generate(a, pickPts, foeStyle);
      if (ga) { READY_LISTS.gen_1 = ga; runA = 'gen_1'; }
    }
  } else if (!TUT.on && pickSize === 's') {
    if (!isCustomKey(p)) runP = p + '_s';
    if (!isCustomKey(a)) runA = a + '_s';
  }
  await loading([runP, runA], TIPS[Math.floor(Math.random() * TIPS.length)]); if (typeof SAVES !== 'undefined') SAVES.newSlot(); G.logLines = []; $('#loglist').innerHTML = ''; newGame(runP, runA, 0, mode, style); G.level = TUT.on ? 1 : pickLevel; if (G.level === 2) BRAIN.start(); G.wiped = []; G.turnNo = 0; G.phase = 'deploy'; G.sub = mode === 'manual' ? 'manual' : 'auto'; Object.assign(UI, { playerSide: 0, placing: null, sel: null, mp: null, decls: [], spell: null, spellTarget: null, spellSpot: null, castMove: null, snap: null, busy: false, duel: null, endSfx: 0, how: false }); ensureMap(); lastTitle = '';
  const pts = (s) => [...G.units, ...G.reserve[s]].filter((u) => u.side === s).reduce((t, u) => t + u.points, 0); log(`You command ${READY_LISTS[runP].name} (${pts(0)} points) against ${READY_LISTS[runA].name} (${pts(1)} points).`, 'hdr'); G.maxRounds = TUT.on ? 4 : ((typeof ARCHETYPES !== 'undefined' && ARCHETYPES.ROUNDS[pickPts]) || (READY_LISTS[runP].small ? 5 : 6)); enter(); show3D(); renderPanel(); draw(); title(shortA(runP), 'against ' + shortA(runA), 2200); if (TUT.on) { TUT.heard.clear(); narrate('intro'); narrate('deploy'); }
}
// ----- a battle is kept after every action: in this browser and, where the viewer has one, in their own Claude account -----
const SAVEKEYS = ['units', 'combats', 'round', 'active', 'phase', 'sub', 'first', 'sides', 'uidSeq', 'turnNo', 'maxRounds', 'deployMode', 'map', 'firstDone', 'level', 'levels', 'vort', 'reserve', 'support', 'curse', 'tried', 'kurnous'];
const SV = { last: null, doc: null, state: 'wait', next: null, writing: false, timer: 0, key: '', local: true, warned: false };
const packable = () => !TUT.on && !UI.busy && !G.over && G.units.length > 0 && $('#app').classList.contains('play') && (G.phase === 'deploy' || (isPlayerTurn() && ['magic', 'charge', 'move', 'shoot', 'combat'].includes(G.sub)));
function packGame(at) { const g = {}; for (const k of SAVEKEYS) g[k] = G[k]; const lists = G.sides.map((x) => x.list); const customLists = {}; for (const k of lists) if (isCustomKey(k) && READY_LISTS[k]) customLists[k] = READY_LISTS[k]; const ui = at === 'step' ? { decls: UI.decls.map((d) => ({ u: d.u.uid, t: d.t.uid, forced: !!d.forced })), tested: UI.marchTested, reserve: !!UI.reserve, snap: UI.snap ? [...UI.snap] : null } : null; return JSON.stringify({ v: 4, at, lists, customLists: Object.keys(customLists).length ? customLists : undefined, g, ui }, (k, v) => (k === 'duel' || k === 'troop' || k === 'retired' || k === 'lastFp' ? undefined : v)); }
function keep(body) { if (body === SV.key) return; SV.key = body; const rec = { t: Math.max(Date.now(), SV.last ? SV.last.t + 1 : 0), s: body }; SV.last = rec; try { localStorage.setItem('rf_save4', JSON.stringify(rec)); SV.local = localStorage.getItem('rf_save4') != null; } catch (e) { SV.local = false; } if (body && typeof SAVES !== 'undefined') SAVES.saveBody(body); SV.next = rec; cloudPush(); if (body && !SV.local && SV.state === 'none' && !SV.warned) { SV.warned = true; toast('This browser cannot keep your battle. Sign in to Claude to save it.'); } }
function saveGame() { if (TUT.on) return; try { keep(packGame('turn')); } catch (e) { console.warn(e); } }
function saveStep() { clearTimeout(SV.timer); SV.timer = 0; if (!packable()) return; try { keep(packGame('step')); } catch (e) { console.warn(e); } }
function saveSoon() { if (!SV.timer) SV.timer = setTimeout(saveStep, 350); }
function clearSave() { clearTimeout(SV.timer); SV.timer = 0; keep(''); }
const newest = (a, b) => (!a ? b : !b ? a : b.t > a.t ? b : a), goodRec = (r) => (r && typeof r.t === 'number' && typeof r.s === 'string' ? r : null);
function loadLocal() { try { const r = goodRec(JSON.parse(localStorage.getItem('rf_save4') || 'null')); if (r) return r; const old = localStorage.getItem('rf_save'); if (old) return { t: 1, s: old }; } catch (e) {} return null; }
function loadSave() { try { SV.last = newest(SV.last, loadLocal()); const r = SV.last; if (!r || !r.s) return null; const s = JSON.parse(r.s); if (s && s.customLists) for (const [k, v] of Object.entries(s.customLists)) if (v && v.army && Array.isArray(v.units)) READY_LISTS[k] = v; return s && (s.v === 3 || s.v === 4) && s.lists.every((k) => READY_LISTS[k]) && s.g.units.length ? Object.assign(s, { t: r.t }) : null; } catch (e) { return null; } }
const b64 = { to: (a) => { let o = ''; for (let i = 0; i < a.length; i += 8192) o += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(o); }, from: (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)) };
const pipe = async (data, T) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(T)).arrayBuffer());
async function squeeze(t) { if (!t) return { p: '' }; try { return { z: b64.to(await pipe(new TextEncoder().encode(t), new CompressionStream('gzip'))) }; } catch (e) { return { p: t }; } }
async function unsqueeze(d) { return d.z ? new TextDecoder().decode(await pipe(b64.from(d.z), new DecompressionStream('gzip'))) : String(d.p || ''); }
// one write at a time, always the newest state; a failed write is tried again with the next action
async function cloudPush() { if (!SV.doc || SV.writing || !SV.next) return; SV.writing = true; try { while (SV.next) { const r = SV.next; SV.next = null; try { await SV.doc.set({ t: r.t, ...(await squeeze(r.s)) }); SV.state = 'ok'; SV.fails = 0; } catch (e) { if (!SV.next) SV.next = r; SV.fails = (SV.fails || 0) + 1; if (e && ['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'quota_exceeded'].includes(e.code)) { SV.doc = null; SV.state = 'none'; } else if (SV.fails < 4) setTimeout(cloudPush, 2500 * SV.fails); break; } if (SV.next) await new Promise((k) => setTimeout(k, 1200)); } } finally { SV.writing = false; } }
async function cloudOpen() {
  const C = window.claude, done = (st) => { SV.state = st; SV.settled = true; if (G.phase === 'start' && $('#start .menu')) home(); }; if (!C || !C.use) return done('none'); const late = setTimeout(() => { if (!SV.settled) { SV.settled = true; if (G.phase === 'start' && $('#start .menu')) home(); } }, 10000);
  try { const [db, user] = await Promise.all([C.use('db'), C.use('user')]), id = db && user && await user.id(); if (!id) return done('none'); const doc = db.doc('data/users/' + id + '/battle'), snap = await doc.get(); if (snap.exists) { const d = snap.data(), r = goodRec({ t: d.t, s: await unsqueeze(d) }); if (r && (!SV.last || r.t > SV.last.t) && G.phase === 'start') { SV.last = r; SV.key = r.s; } } SV.last = newest(SV.last, loadLocal()); SV.doc = doc; if (!SV.next && SV.last && SV.last.s && (!snap.exists || snap.data().t < SV.last.t)) SV.next = SV.last; done('ok'); cloudPush(); } catch (e) { console.warn(e); done('none'); } finally { clearTimeout(late); }
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return t < 1e6 ? '' : m < 1 ? 'saved just now' : m < 60 ? `saved ${m} min ago` : m < 1440 ? `saved ${Math.round(m / 60)} h ago` : `saved ${new Date(t).toLocaleDateString()}`; };
async function resume(sv) { sndInit(); TUT.on = false; await loading(sv.lists, 'Your armies take the field again.'); Object.assign(G, { level: 1, vort: [] }, sv.g, { reserve: sv.g.reserve || [[], []], wiped: [], support: sv.g.support || [], curse: sv.g.curse || [], tried: sv.g.tried || [], striker: null, hitM: false, over: false, logLines: [] }); if (!G.vort) G.vort = []; for (const u of [...G.units, ...G.reserve.flat()]) { u.troop = TROOP[u.tt]; reprofile(u); if (u.kitStr) Object.assign(u.kit, parseKit(u.kitStr)); if (u.handlers == null && hasRule(u, 'Monster Handlers')) u.handlers = u.crewN; u.rules = u.rules.filter((x) => !(x === 'Ward (5+)' && u.rules.includes('Daemonic'))); if (u.ladyRegen) fxAdd(u, { k: 'ladysgift', n: "The Lady's Gift", until: 'end', m: { regen: u.ladyRegen } }); if (u.wrath) fxAdd(u, { k: 'wrath', n: "The Lady's Wrath", until: 'end', m: { s: 1, ap: 1 } }); u.ladyRegen = u.wrath = null; for (const c of u.chars) if (c.wizard) c.wizard.spells = (c.wizard.spells || []).filter((id) => SPELL.has(id)); fxCalc(u); if (isColumn(u) && !isEngaged(u)) while (ranks(u) > u.files) u.files++; } unstick(); Object.assign(UI, { playerSide: 0, placing: null, sel: null, mp: null, decls: [], spell: null, busy: false, duel: null, history: [], ghost: null, plan: [], marchTested: {}, endSfx: 0 }); $('#loglist').innerHTML = ''; log(sv.g.phase === 'deploy' ? 'You go on setting up your army.' : `The battle continues in round ${G.round}.`, 'hdr'); lastTitle = ''; G.phase = 'strategy'; G.sub = 'magic'; enter(); show3D(); draw(); if (sv.ui || sv.at === 'step') return resumeStep(sv); await beginTurn(); }
// back to the very step he left
function resumeStep(sv) { const x = sv.ui || {}, g = sv.g; UI.history = []; UI.mp = null; UI.sel = null; UI.plan = []; UI.ghost = null; dropSpell(); UI.castMove = null; UI.shootTarget = UI.chargeTarget = null; UI.march = false; UI.decls = (x.decls || []).map((d) => ({ u: unitById(d.u), t: unitById(d.t), forced: d.forced })).filter((d) => d.u && d.t); UI.marchTested = x.tested || {}; UI.reserve = !!x.reserve; UI.snap = x.snap ? new Map(x.snap) : null; G.phase = g.phase; G.sub = g.sub; UI.busy = false; renderPanel(); draw(); }
// ----- choices during fights -----
const pct = (q) => (q > 2 ? 'very good odds' : q > 1.15 ? 'good odds' : q > .8 ? 'even odds' : q > .45 ? 'poor odds' : 'very poor odds'); const who = (f) => `${f.name}`;
async function playerDecide(kind, o) {
  const mine = { waaagh: () => o.u.side, will: () => o.u.side, gaze: () => o.list[0].u.side, support: () => o.unit.side, arrow: () => o.u.side, standAt: () => o.target.side, rush: () => o.u.side, counterAt: () => o.target.side, redirect: () => o.u.side, evade: () => o.u.side, vanguard: () => o.u.side, reaction: () => o.target.side, dispel: () => o.side, assail: () => o.u.side, pursue: () => o.pursuer.side, follow: () => o.unit.side, overrun: () => o.unit.side, stubborn: () => o.u.side, challenge: () => o.side, accept: () => o.side }[kind];
  if (!mine || mine() !== UI.playerSide) {
    // Online Quick mode (3-5 min): send live 20s reaction/dispel prompt to opponent; Long (12h) mode auto-resolves via AI!
    if (typeof MP !== 'undefined' && MP.isOnlineGame() && (kind === 'reaction' || kind === 'dispel')) {
      const liveAns = await MP.requestLiveReaction(kind, o);
      if (liveAns != null) return liveAns;
    }
    return autoDecide(kind, o);
  }
  const ask = (t, x, L) => { $('#tray').classList.remove('show'); return modal(t, x, L); };
  if (kind === 'reaction') { narrate('react', true); if (V3.on && UI.animSpeed) V3.act.watch(o.target, o.charger); const T = { hold: 'Hold the line', stand: 'Stand and shoot', flee: 'Flee', fireflee: 'Fire, then flee', counter: 'Counter charge' }, C = (o.chargers || [o.charger]).map(nm), many = C.length > 1; return ask(`${many ? C.slice(0, -1).join(', ') + ' and ' + C[C.length - 1] : C[0]} charge${!many && !/(s|z|men)$/i.test(C[0]) ? 's' : ''} your ${nm(o.target)}!`, `${many ? `The nearest is ${fmt(o.dist)} away.` : `They are ${fmt(o.dist)} away.`} ${o.options.includes('stand') ? `You have time for one volley${many ? ' at one of them' : ''}. ` : ''}${o.options.includes('counter') ? 'You can ride out to meet them: then you count as charging too. ' : ''}${o.options.includes('flee') ? 'If you flee, you give up the ground but may escape.' : 'There is no way out, so you hold.'}`, o.options.map((k) => [T[k], k])); }
  if (kind === 'standAt') return ask('Shoot at whom?', 'You can shoot at one of the chargers. Against the others you hold.', o.list.map((v) => [`${nm(v)}, ${fmt(unitDist(o.target, v))} away`, v]));
  if (kind === 'rush') return ask(`${nm(o.u)} runs wild`, 'It rolls 3D6 inches and runs in a straight line. Whoever it reaches is charged.', o.list.map((v) => [`At the ${nm(v)} (${fmt(unitDist(o.u, v))})`, v]));
  if (kind === 'counterAt') return ask('Counter charge whom?', 'You ride out to meet one of them. Against the others you hold.', o.list.map((v) => [nm(v), v]));
  if (kind === 'redirect') return ask(`${nm(o.t)} run!`, `Your ${nm(o.u)} can turn on someone else instead. That takes a Leadership test. If it fails, they must chase the runners.`, [...o.cs.slice(0, 3).map(({ t, c }) => [`Charge ${nm(t)}, ${fmt(c.dist)}`, t]), ['Chase the runners', null]]);
  if (kind === 'evade') return ask(`${nm(o.from)} take aim at your ${nm(o.u)}`, `They are Evasive: once a turn they may fall back before the shots are fired. The shooters are ${fmt(o.dist)} away and reach ${o.range}″.`, [['Fall back', true], ['Stay', false]]);
  if (kind === 'vanguard') return ask(`${nm(o.u)}: Vanguard`, `Before the battle begins they may move up to ${moveOf(o.u)}″ straight ahead.`, [['Move up', true], ['Stay back', false]]);
  if (kind === 'waaagh') return ask('Waaagh!', `${o.c.name} can bellow a Waaagh! once in the battle. If he passes a Leadership test, ${nm(o.u)} re-roll 1s to hit and get +1 in the fight until your next turn.`, [['WAAAGH!', true], ['Not yet', false]]);
  if (kind === 'will') return ask('My Will Be Done', `If ${o.c.name} passes a Leadership test, his unit is better at one thing until your next turn.`, [['+1 Weapon Skill', 'ws'], ['+D3 Movement', 'm'], ['+D3 Initiative', 'i'], ['Nothing', null]]);
  if (kind === 'gaze') return ask('Gaze of the Gods', 'A champion may call on the dark gods. A D6 decides: 1 is Stupidity for the rest of the battle, everything else makes him faster, tougher or stronger.', [...o.list.map((x) => [`${x.c.name} <span class="muted small">${nm(x.u)}</span>`, x]), ['Nobody', null]]);
  if (kind === 'support') return ask(`${nm(o.reg)} are charged!`, `Your ${nm(o.unit)} stand beside them as their detachment and may help.`, [...(o.options.includes('fire') ? [['Shoot at the chargers', 'fire']] : []), ...(o.options.includes('charge') ? [['Charge whoever hits them', 'charge']] : []), ['Stay out of it', null]]);
  if (kind === 'arrow') return ask('The Arrow of Kurnous', `${o.c.name} has a clear shot at ${o.g.char.name}: one hit at Strength 3, no armour save. But the enemy then gets +1 on the roll for the first turn.`, [['Shoot', true], ['Hold the arrow', false]]);
  if (kind === 'dispel') { const L = [], ch = (add) => pc(chanceOver(o.result - add)); if (o.dispellers.length) L.push([`${o.dispellers[0].c.name}: 2D6 + ${o.dispellers[0].add} <span class="muted small">${ch(o.dispellers[0].add)}</span>`, 'wizard']); if (o.fated) L.push([`Fated dispel: 2D6, once per turn <span class="muted small">${ch(0)}</span>`, 'fated']); L.push(['Let it happen', 'none']); return ask(`Enemy spell: ${o.spell.name}`, `${o.target && o.target.side === UI.playerSide ? `Aimed at your ${nm(o.target)}. ` : ''}Cast with a total of ${o.result}. You must roll higher to stop it.<br><span class="muted">${o.spell.desc}</span>`, L); }
  if (kind === 'assail') return ask(`Cast ${o.s.name}?`, `${o.s.desc} You need ${cvNow(o.u, o.s)}+ on 2D6 + ${sum(castBonus(o.u, o.c).map((x) => x[1]))} (${pc(pCast(o.u, o.c, o.s, o.t))}).`, [['Cast it', true], ['Not now', false]]);
  if (kind === 'pursue') return ask(o.res === 'flee' ? `${nm(o.target)} run!` : `${nm(o.target)} fall back`, o.res === 'flee' ? 'Catch them and they are destroyed. To stay put you must pass a Leadership test.' : 'Catch them and the fight goes on. To stay put you must pass a Leadership test.', [['Pursue', true], ['Hold back', false]]);
  if (kind === 'follow') return ask(`${nm(o.target)} give ground`, `Press on and the fight continues next turn. Hold back (Leadership test) and you break off, free to charge again.`, [['Follow up', true], ['Hold back', false]]);
  if (kind === 'overrun') return ask('The way is clear!', `${nm(o.unit)} can overrun: run 2D6″ straight ahead. If they reach a new enemy, they fight it next turn. To stay put they must pass a Leadership test.`, [['Overrun', true], ['Hold back', false]]);
  if (kind === 'stubborn') return ask(`${nm(o.u)} are Stubborn`, `You lost by ${o.diff}. Once per battle they may fall back in good order without a test. In a Break test, ${o.ld - o.diff} or less on 2D6 stands firm, over ${o.ld} runs.`, [['Fall back in good order', true], ['Take the Break test', false]]);
  if (kind === 'challenge') { const L = o.fighters.map((f) => { const foes = o.foes.filter((y) => engagedWith(f.u).some((e) => e.uid === y.u.uid)); return [`${who(f)} <span class="muted small">${foes.length ? pct(Math.min(...foes.map((b) => duelOdds(f, b)))) : ''}</span>`, f]; }); return ask('Issue a challenge?', `The enemy has ${o.foes.map(who).join(' and ')}. In a duel the two fight only each other. Wounds beyond the last one count as extra points.`, [...L, ['No duel', null]]); }
  if (kind === 'accept') return ask(`${who(o.challenger)} challenges you!`, 'If you refuse, your best fighter hides in the rear ranks and does not fight this round.', [...o.fighters.map((f) => [`${who(f)} <span class="muted small">${pct(duelOdds(f, o.challenger))}</span>`, f]), ['Refuse', null]]);
  return true;
}
// ----- menus -----
function seg(label, sub, opts, val, fn) { const r = el(`<div class="set"><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="seg"></div></div>`), g = r.querySelector('.seg'); for (const [t, v] of opts) g.append(btn(t, () => { const s = fn(v); if (typeof s === 'string') r.querySelector('small').textContent = s; for (const b of g.children) b.classList.toggle('on', b === me); }, v === val ? 'on' : '')); for (const b of g.children) { const f = b.onclick; b.onclick = (e) => { me = b; f(e); }; } let me = null; return r; }
function testRow() { const r = el('<div class="set"><div><b>Sound test</b><small>A horn, then swords</small></div><div class="seg"></div></div>'), s = r.querySelector('small'); r.querySelector('.seg').append(btn('Play', async () => { s.textContent = 'Listen…'; const ok = await soundTest(); s.textContent = ok ? 'Heard nothing? Turn the volume up with the side buttons, switch off silent mode, and check that no headphones or speaker are connected.' : 'This browser does not let the page play sound. Close the page, open it again and tap Play first.'; })); return r; }
function setSound(v) { SND.mode = v; store.set('sound', v); if (v !== 'off') sndInit(); applySoundMode(); }
function openMenu() {
  const M = $('#menuIn'); M.innerHTML = ''; const play = G.phase !== 'start'; const link = (t, fn) => { const b = btn(t, fn, 'lnk'); M.append(b); };
  M.append(seg('Fight animations', 'Off skips the camera flights as well', [['Normal', 1], ['Fast', 2], ['Off', 0]], UI.animSpeed, (v) => { UI.animSpeed = v; store.set('anim', v); }), seg('Dice', 'Tap: you press the button for each roll', [['Tap', 'tap'], ['Auto', 'auto'], ['Skip', 'fast']], UI.speed, (v) => { UI.speed = v; store.set('dice', v); }), seg('Dice grouping', 'Combined: color-coded fast-roll (General/Champ/Unit/Mount together)', [['Combined', 'combined'], ['Turbo', 'turbo'], ['Detailed', 'detailed']], UI.diceMode || 'combined', (v) => { UI.diceMode = v; store.set('diceMode', v); }), seg('Sound', '', [['All', 'all'], ['No music', 'fx'], ['Off', 'off']], SND.mode, setSound), testRow(), seg('Hints', '', [['On', true], ['Off', false]], UI.coach, (v) => { UI.coach = v; store.set('coach', v ? '1' : '0'); if (play) renderPanel(); }));
  if (!V3.failed && V3.quality) M.append(seg('Picture', 'Auto finds the best your device can draw smoothly', [['Auto', 'a'], ['Best', 0], ['Light', 7]], V3.quality.auto ? 'a' : V3.quality.st > 2 ? 7 : 0, (v) => V3.quality.pick(v)));
  if (play) { link('Battle log', () => { sheet('menu', false); sheet('log'); }); link('Measure a distance', () => { sheet('menu', false); UI.measureOn = true; UI.measure = null; $('#bRule').classList.add('on'); toast('Tap two points on the table'); }); } link('Rules in this game', () => openRules()); link('Credits and licences', () => openCredits()); if (play) link('Leave this battle', async () => { sheet('menu', false); if (await modal('Leave this battle?', G.over || TUT.on || !loadSave() ? 'You go back to the title screen.' : 'You can continue it later from the start of your last turn.', [['Leave', true], ['Keep fighting', false]])) { if (UI.busy || trayResolve) { UI.leave = true; V3.act && V3.act.skip(); if (trayResolve) trayResolve(); toast('Leaving as soon as this step is done'); } else home(); } }); sheet('menu');
}
function openRules() { sheet('rules'); } function openCredits() { sheet('credits'); }
for (const h of document.querySelectorAll('.sheet header')) h.append(btn(svg(IC.x, 20), () => h.parentElement.classList.remove('show'), 'ib'));
$('#bMenu').innerHTML = svg(IC.menu, 21); $('#bMenu').onclick = openMenu; $('#bMap').innerHTML = svg(IC.map, 21); $('#bMap').onclick = () => flat(V3.on);
$('#bAll').innerHTML = svg(IC.all, 21); $('#bAll').onclick = () => { if (!V3.on) { UI.sel = null; fitMap(); draw(); return; } if (V3.cam.dist > 60) V3.viewArmy(.8); else V3.viewAll(); }; $('#bNorth').innerHTML = svg(IC.north, 21); $('#bNorth').onclick = () => V3.on && V3.north(); $('#bRule').innerHTML = svg(IC.ruler, 21); $('#bRule').onclick = () => { UI.measureOn = !UI.measureOn; UI.measure = null; $('#bRule').classList.toggle('on', UI.measureOn); if (UI.measureOn) toast('Tap two points on the table'); draw(); };
$('#trayBtn').onclick = () => { if (typeof TALK !== 'undefined') TALK.stop(); if (trayResolve) trayResolve(); }; $('#tray').addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('.die3d-wrap')) return; if (typeof TALK !== 'undefined') TALK.stop(); if (trayResolve) trayResolve(); }); $('#skip').onclick = () => { if (typeof TALK !== 'undefined') TALK.stop(); if (TUT && TUT.queue) TUT.queue = []; V3.act && V3.act.skip(); if (trayResolve) trayResolve(); }; SND.mode = store.get('sound', 'all');
{ const f = onTap; onTap = (w) => { const t0 = UI.shootTarget || UI.chargeTarget || UI.spellTarget; f(w); const t1 = UI.shootTarget || UI.chargeTarget || UI.spellTarget; if (V3.on && t1 && t1 !== t0 && UI.sel && t1 !== UI.sel && !UI.busy) V3.frame(UI.sel, t1); if (UI.measureOn && UI.measure && UI.measure.b) toast(`${fmt(V.dist(UI.measure.a, UI.measure.b))}`); }; const b = beginTurn; beginTurn = async () => { if (!UI.leave && !G.over && G.round <= (G.maxRounds || 6)) saveGame(); return b(); }; }
window.addEventListener('resize', () => { if (!V3.on && $('#app').classList.contains('play')) { sizeMap(); fitMap(); draw(); } }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw());
{ const rp = renderPanel; renderPanel = function () { const v = rp.apply(this, arguments); saveSoon(); return v; }; }
const flushSave = () => { if (SV.timer) saveStep(); else if (typeof packable === 'function' && packable()) saveStep(); cloudPush(); }; window.addEventListener('beforeunload', flushSave); window.addEventListener('pagehide', flushSave); document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });
home(); cloudOpen();
// after an update of this page a running battle comes back by itself
{ const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) { try { hot.snapshot(() => ({ battle: G.phase !== 'start' && !G.over && !TUT.on ? 1 : 0 })); hot.ready && hot.ready((d) => { const s = d && d.battle && loadSave(); if (s) resume(s); }); } catch (e) {} } }
