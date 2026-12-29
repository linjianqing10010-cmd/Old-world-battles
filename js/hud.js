// ===== The screen: top bar, unit cards, panels, dice, start screen =====
const $ = (s) => document.querySelector(s); const cv = $('#board'); let ctx = cv.getContext('2d'); const view = { scale: 8, ox: 0, oy: 0 };
const UI = { pieces: true, history: [], mp: null, coach: true, sel: null, plan: [], march: null, marchTested: {}, decls: [], measure: null, measureOn: false, ghost: null, busy: false, playerSide: 0, shootTarget: null, chargeTarget: null, speed: 'tap', animSpeed: 1, more: false, how: false };
const store = { get(k, d) { try { const v = localStorage.getItem('rf_' + k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('rf_' + k, v); } catch (e) {} } };
UI.animSpeed = +store.get('anim', 1); UI.speed = store.get('dice', 'tap'); UI.coach = store.get('coach', '1') === '1';
const svg = (d, w = 20, sw = 2) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = { magic: '<path d="M12 2l2.6 6.6L21 11l-6.4 2.4L12 20l-2.6-6.6L3 11l6.4-2.4z"/>', move: '<path d="M4 12h15M13 6l6 6-6 6"/>', shoot: '<path d="M7 3c8 3 11 9 11 18M7 3l11 18M3 16L15 5M15 5h-4M15 5v4"/>', fight: '<path d="M4 4l13 13M20 4L7 17M14 20l6-6M4 14l6 6"/>', map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', all: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', north: '<circle cx="12" cy="12" r="9"/><path d="M12 5l3 7H9z" fill="currentColor"/><path d="M12 19l-3-7h6z"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>', back: '<path d="M15 5l-7 7 7 7"/>', flag: '<path d="M6 21V4M6 4h12l-3 4 3 4H6"/>', ud: '<path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/>', turn: '<path d="M4 12a8 8 0 1 0 3-6.2M7 2v4h4"/>', ruler: '<path d="M3 17L17 3l4 4L7 21zM8 12l2 2M11 9l2 2M14 6l2 2"/>', cube: '<path d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>' };
const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']; const nm = (u) => u.name.replace(/\s*\(.*\)/, ''); const side = (s) => READY_LISTS[G.sides[s].list].name.split(' — ')[0];
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
function btn(label, fn, cls = '') { const b = document.createElement('button'); b.innerHTML = label; b.className = cls; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; }
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function modal(title, text, opts) { return new Promise((res) => { if (UI.leave) return res(opts[0][1]); const m = $('#dlg'); m.innerHTML = `<div class="mbox fr"><h3>${title}</h3><p>${text}</p><div class="row"></div></div>`; const r = m.querySelector('.row'); for (const [l, v] of opts) r.appendChild(btn(l, () => { m.classList.remove('show'); res(v); })); m.classList.add('show'); }); }
function sheet(id, on = true) { $('#' + id).classList.toggle('show', on); }
function appendLog(msg, cls) { if (cls === 'coach' && !UI.coach) return; const L = $('#loglist'), d = document.createElement('div'); d.className = 'l ' + cls; d.textContent = msg; L.appendChild(d); if (L.childElementCount > 900) L.firstChild.remove(); }
G.onLog = appendLog;

// tell the camera which part of the screen is free
function setPad() { UI.hudB = $('#hud').getBoundingClientRect().bottom || 56; const s = V3.size, r = $('#stage').getBoundingClientRect(), wide = r.width > r.height, T = $('#tray'), box = T.classList.contains('show') ? T : $('#dock'), b = box.getBoundingClientRect(); V3.pad = !b.height ? { l: 0, t: 60, r: 0, b: 0 } : wide ? { l: b.right, t: 56, r: 0, b: 0 } : { l: 0, t: 60, r: 0, b: r.bottom - b.top }; if (V3.on) V3.kick(); }
if (window.ResizeObserver) { const ro = new ResizeObserver(() => setPad()); ro.observe($('#dock')); ro.observe($('#tray')); }
// a quick double tap must not press the next phase's button as well
$('#actions').addEventListener('click', (e) => { if (performance.now() < (UI.armed || 0)) { e.stopPropagation(); e.preventDefault(); } }, true);
// ---------- top bar ----------
const PH = [['magic', 'Magic', () => G.phase === 'strategy'], ['move', 'Movement', () => G.phase === 'move'], ['shoot', 'Shooting', () => G.phase === 'shoot'], ['fight', 'Combat', () => G.phase === 'combat']];
let lastTitle = '';
function renderTop() {
  $('#hRound').textContent = G.phase === 'deploy' ? 'Deploy' : G.phase === 'roll' ? 'Round I' : G.over ? 'The end' : 'Round ' + (ROM[Math.min(G.round, G.maxRounds || 6)] || G.round); $('#hWho').textContent = G.phase === 'deploy' ? 'Set up your army' : G.phase === 'roll' ? 'Who goes first?' : G.over ? '' : isPlayerTurn() ? 'Your turn' : 'Enemy turn';
  const at = PH.findIndex((p) => p[2]()); $('#hPh').innerHTML = G.phase === 'deploy' || G.phase === 'roll' || G.over ? '' : PH.map((p, i) => `<i class="${i === at ? 'on' : i < at ? 'dn' : ''}" title="${p[1]}">${svg(IC[p[0]], 17, 2.3)}</i>`).join('');
  const st = G.sub === 'start' && G.phase === 'strategy', me = isPlayerTurn(), key = [G.turnNo, G.active, G.phase, me ? G.sub : ''].join();
  if (key !== lastTitle && G.round && !G.over && G.turnNo) { const T = st ? (me ? 'Your turn' : side(G.active)) : UI.reserve ? 'Reserve moves' : { strategy: 'Magic', move: G.sub === 'charge' ? 'Charges' : 'Movement', shoot: 'Shooting', combat: 'Combat' }[G.phase]; if (T && (me || st)) title(T, (st ? (me ? '' : 'Enemy turn · ') : 'Your turn · ') + 'Round ' + G.round); lastTitle = key; }
}
let titleT; function title(a, b, ms = 1300) { const t = $('#title'); t.innerHTML = `<b>${a}</b><span>${b || ''}</span>`; t.classList.add('show'); clearTimeout(titleT); titleT = setTimeout(() => t.classList.remove('show'), ms); }

// ---------- pictures of the units, taken from the 3D figures ----------
const PIC = new Map();
function customPicInfo(u, who) {
  if (typeof MODELS3D === 'undefined' || !u) return null;
  if (u.chars && u.chars.length) {
    const ch = who && who.kind === 'char' ? u.chars[who.i] : (u.rf === 0 ? u.chars[0] : null);
    const mt = ch && MODELS3D.mountTpl ? MODELS3D.mountTpl(ch.mount || '') : null;
    if (mt) return { tpl: mt, mount: ch.mount || '', char: true };
  }
  if (MODELS3D.has(u.tpl)) return { tpl: u.tpl, mount: '', char: u.rf === 0 && !!(u.chars && u.chars.length) };
  return null;
}
const picKey = (u) => {
  const ch = u.chars.length && u.rf === 0 ? 0 : -1;
  const who = ch < 0 ? { kind: 'rf' } : { kind: 'char', i: 0 };
  const ci = customPicInfo(u, who);
  if (ci) return `custom|${ci.tpl}|${ci.char ? 1 : 0}|${ci.mount}`;
  const f = V3.ready && V3.figFor(u, who);
  return f && f.name ? f.key + '|' + f.name : '';
};
function pic(u, w = 144, h = 144) { const k = picKey(u); if (!k) return null; const kk = k + w; if (!PIC.has(kk)) { const p = k.split('|'); let c = null; try { c = p[0] === 'custom' ? V3.snapshot('', p[1], { w: w / 2, h: h / 2, tpl: p[1], char: p[2] === '1', mount: p[3] || '' }) : V3.snapshot(p[0], p[1], { w: w / 2, h: h / 2 }); } catch (e) { console.warn(e); } if (!c) return null; PIC.set(kk, c); } return PIC.get(kk); }
const copy = (c) => { if (!c) return document.createElement('canvas'); const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };

// ---------- unit cards ----------
let cardSig = ''; const CARD = new Map();
function renderCards() {
  const B = $('#cards');
  const reserve = G.phase === 'deploy' && G.deployMode === 'manual' && G.reserve && G.reserve[UI.playerSide] ? G.reserve[UI.playerSide] : [];
  const placed = G.units.filter((u) => u.side === UI.playerSide);
  const list = [...placed, ...reserve];
  if (!list.length || G.over) { B.innerHTML = ''; cardSig = ''; return; }
  const resSet = new Set(reserve.map((u) => u.uid));
  const sig = list.map((u) => `${u.uid}:${resSet.has(u.uid) ? 'r' : 'p'}`).join();
  if (sig !== cardSig) {
    cardSig = sig; B.innerHTML = ''; CARD.clear();
    for (const u of list) {
      const c = el('<button class="c"><span class="g"></span><span class="q"></span><span class="n"></span><span class="h"><i></i></span></button>');
      c.setAttribute('aria-label', nm(u));
      const p = pic(u);
      if (p) c.prepend(copy(p));
      c.onclick = () => resSet.has(u.uid) ? reserveCardTap(u) : cardTap(u);
      B.appendChild(c); CARD.set(u.uid, c);
    }
  }
  for (const u of list) {
    const c = CARD.get(u.uid);
    const isRes = resSet.has(u.uid);
    const n = isRes ? countOf(u) : (alive(u) ? countOf(u) : 0);
    c.querySelector('.q').textContent = isRes ? 'Place' : (n ? countTxt(u) : '✕');
    c.querySelector('.n').textContent = nm(u);
    c.querySelector('.h i').style.width = 100 * n / fullOf(u) + '%';
    const act = !isRes && alive(u) && isPlayerTurn() && G.phase !== 'deploy' && !UI.busy;
    const sel = isRes ? UI.placing === u : UI.sel === u;
    c.className = 'c' + (isRes ? ' res' : '') + (sel ? ' on' : '') + (!isRes && !alive(u) ? ' dead' : act ? (canActNow(u) ? ' can' : ' done') : '');
    c.querySelector('.g').innerHTML = !isRes && alive(u) ? fxMark(u) + (u.st.fleeing ? svg(IC.flag, 16, 2.4) : isEngaged(u) ? svg(IC.fight, 16, 2.4) : '') : '';
  }
}
function reserveCardTap(u) {
  const key = 'res:' + u.uid;
  if (UI.placing === u && !UI.busy && UI.cardKey === key) { openUnit(u); return; }
  UI.cardKey = key;
  if (!UI.busy) { UI.placing = u; UI.sel = null; renderPanel(); draw(); }
}
function cardTap(u) { if (!alive(u)) return; const key = [u.uid, G.sub, G.turnNo].join(); if (UI.sel === u && !UI.busy && UI.cardKey === key) { openUnit(u); return; } UI.cardKey = key; if (UI.busy) { if (V3.on) V3.gotoUnit(u); return; } const c = centre(fpOf(u)); if (G.phase === 'deploy') { UI.sel = u; renderPanel(); draw(); } else { onTap(c); if (UI.sel !== u) { UI.sel = u; renderPanel(); draw(); } } if (V3.on) { const go = G.phase === 'move' || G.phase === 'shoot' || G.phase === 'strategy'; V3.gotoUnit(u, .6, clamp(V3.cam.dist, go ? 22 : 14, 32), go ? 4.5 : 0); } else { const r = cv.getBoundingClientRect(); view.ox = r.width / 2 - c.x * view.scale; view.oy = r.height * .4 - c.y * view.scale; draw(); } }
function openUnit(u) { $('#unitIn').innerHTML = ''; $('#unitIn').appendChild(el('<div>' + unitCard(u) + '</div>')); const p = pic(u, 224, 224); const h = $('#unitIn .uhead'); if (h && p) h.prepend(copy(p)); $('#unitH').textContent = nm(u); sheet('unit'); }

// ---------- floating plates and handles over the battlefield ----------
// lone models show the Wounds they have left, everybody else the number of models
const solo = (u) => u.startModels === 1, countOf = (u) => (solo(u) ? (alive(u) ? woundsLeft(u) : 0) : modelCount(u)), fullOf = (u) => (solo(u) ? woundsOf(u) : u.startModels), countTxt = (u) => (solo(u) && woundsOf(u) > 1 ? `${countOf(u)}/${fullOf(u)}` : countOf(u));
const PL = new Map(); let hdEls = [];
function plates() {
  const box = $('#plates'), big = V3.on ? V3.cam.dist : 0, S = V3.size; const show = V3.on && !(V3.fight && big < 8) && G.phase !== 'start'; const tg = new Set(((UI.hl && UI.hl.list) || []).map((u) => u.uid)); const seen = new Set(), at = [];
  if (show) for (const u of G.units) { if (!alive(u)) continue; if (V3.fight && !V3.fight.has(u.uid)) continue; const c = centre(fpOf(u)), h = isWM(u) ? 2.3 : isBig(u) ? V3.tall(u) : u.troop.cav ? 2.9 : u.tt === 'MI' ? 2.8 : 2.1, s = V3.toScreen(c, h); if (s.z > 1 || s.x < -30 || s.x > S.w + 30 || s.y < (UI.hudB || 56) + 26 || s.y > S.h + 10) continue; seen.add(u.uid); let p = PL.get(u.uid); if (!p) { p = el('<div class="pl"><b></b><u><i></i></u></div>'); PL.set(u.uid, p); box.appendChild(p); p.k = ''; }
    const n = countOf(u), sel = UI.sel === u, cls = 'pl' + (u.side === UI.playerSide ? '' : ' foe') + (sel ? ' sel' : '') + (tg.has(u.uid) ? ' tgt' : '') + (u.st.fleeing ? ' flee' : '') + (u.side === UI.playerSide && !UI.busy && isPlayerTurn() && G.phase !== 'deploy' && canActNow(u) ? ' can' : ''); const fm = fxMark(u), k = cls + n + (big < 26 || sel) + fm; if (k !== p.k) { p.k = k; p.w0 = 0; p.className = cls; p.firstChild.innerHTML = fm + (u.st.fleeing ? svg(IC.flag, 12, 3) : isEngaged(u) ? svg(IC.fight, 12, 3) : isCaster(u) ? svg(IC.magic, 12, 3) : shooterWeapon(u) ? svg(IC.shoot, 12, 2.6) : '') + (big < 26 || sel ? nm(u) + ' ' : '') + countTxt(u); p.lastChild.firstChild.style.width = 100 * n / fullOf(u) + '%'; } p.style.display = ''; at.push({ p, x: s.x, y: s.y, w: p.w0 || (p.w0 = p.offsetWidth || 60) }); }
  at.sort((a, b) => b.y - a.y); for (let i = 0; i < at.length; i++) { const a = at[i]; let up = 0; for (let t = 0; t < 4; t++) { const hit = at.slice(0, i).find((b) => Math.abs(b.x - a.x) < (a.w + b.w) / 2 + 3 && Math.abs(b.y - b.up - (a.y - up)) < 25); if (!hit) break; up = a.y - (hit.y - hit.up) + 26; } a.up = up; const p = a.p; p.up = p.up == null ? up : p.up + (up - p.up) * .3; p.style.transform = `translate(${a.x.toFixed(1)}px,${(a.y - p.up).toFixed(1)}px) translate(-50%,-100%)`; }
  for (const [k, p] of PL) if (!seen.has(k)) p.style.display = 'none';
  const H = V3.on && G.sub === 'move' && isPlayerTurn() && !UI.busy ? moveHandles() : []; while (hdEls.length < H.length) { const e = el('<div class="hd"></div>'); box.appendChild(e); hdEls.push(e); } hdEls.forEach((e, i) => { const h = H[i]; if (!h) { e.style.display = 'none'; return; } const s = V3.toScreen(h.w, .1); e.style.display = ''; if (e.k !== h.kind) { e.k = h.kind; e.className = 'hd' + (h.kind === 'fwd' ? '' : ' wh'); e.innerHTML = svg(IC[h.kind === 'fwd' ? 'ud' : 'turn'], h.kind === 'fwd' ? 22 : 18, 2.4); } const f = h.kind === 'fwd' ? V3.toScreen(V.add(h.w, fwd((UI.ghost ? UI.ghost.fp : fpOf(UI.sel)).a)), .1) : null; e.style.transform = `translate(${s.x}px,${s.y}px)` + (f ? ` rotate(${Math.atan2(f.x - s.x, s.y - f.y)}rad)` : h.kind === 'wheelL' ? ' scaleX(-1)' : ''); });
}
V3.onFrame = plates;
function popNum(u, n) { if (!V3.on) return; const s = V3.toScreen(centre(u.lastFp && !alive(u) ? u.lastFp : fpOf(u)), isBig(u) ? V3.tall(u) * .8 : 1.6); const e = el(`<div class="num">−${n}</div>`); e.style.left = s.x - 14 + 'px'; e.style.top = s.y - 30 + 'px'; $('#plates').appendChild(e); setTimeout(() => e.remove(), 1600); }

// ---------- markings on the ground (3D) and the flat map ----------
const GOLD = '#ffd98a', FOE = '#e8694a';
function draw() {
  if (V3.on && !V3.painting) { V3.dirty(); return; } const P3 = V3.painting; if (!P3) { const r = cv.getBoundingClientRect(); ctx.clearRect(0, 0, r.width, r.height); drawMap(); } if ((!G.units.length && !(G.reserve && G.reserve[0].length)) || (P3 && (V3.fight || V3.cine))) return;
  if (G.phase === 'deploy') { const y = UI.playerSide === 0 ? TABLE_H - 12 : 0, a = W2S({ x: 0, y }), b = W2S({ x: TABLE_W, y: y + 12 }); ctx.fillStyle = 'rgba(255,217,138,.10)'; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); ctx.strokeStyle = 'rgba(255,217,138,.75)'; ctx.lineWidth = 2; ctx.setLineDash([10, 7]); ctx.strokeRect(a.x + 1, a.y + 1, b.x - a.x - 2, b.y - a.y - 2); ctx.setLineDash([]); }
  { const a = W2S({ x: 0, y: 0 }), b = W2S({ x: TABLE_W, y: TABLE_H }); ctx.strokeStyle = 'rgba(233,201,135,.5)'; ctx.lineWidth = 2; ctx.strokeRect(a.x + 1, a.y + 1, b.x - a.x - 2, b.y - a.y - 2); }
  drawVortices(); for (const u of G.units) if (alive(u)) drawUnit(u); drawSpellAids(); const zv = UI.chargeTarget || (UI.sel && UI.sel.side !== UI.playerSide ? UI.sel : null); if (zv && G.phase !== 'deploy') drawZones(zv); drawMoveAids(); drawShootAids();
  if (UI.ghost && UI.sel) { pathPoly(poly(UI.ghost.fp)); ctx.fillStyle = UI.ghost.valid ? 'rgba(255,217,138,.30)' : 'rgba(232,70,50,.40)'; ctx.fill(); ctx.strokeStyle = UI.ghost.valid ? '#ffe9bd' : '#ff6b52'; ctx.lineWidth = 2.5; ctx.stroke(); arrow(centre(fpOf(UI.sel)), centre(UI.ghost.fp), '#ffe9bd', 2.5); }
  const gh = G.sub === 'charge' && isPlayerTurn() && !UI.busy ? chargeGhosts() : []; for (const s of gh) { pathPoly(poly(s.fp)); ctx.fillStyle = 'rgba(255,150,80,.26)'; ctx.fill(); ctx.setLineDash([9, 6]); ctx.strokeStyle = '#ffc08a'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]); arrow(fpOf(s.u).p, s.fp.p, s.u === UI.sel ? '#ff9a5a' : '#ff7a45', 4); }
  for (const [u, t, col] of [[UI.sel, UI.chargeTarget, '#ff9a5a'], [UI.sel, UI.shootTarget, '#a8d4ff'], ...UI.decls.map((d) => [d.u, d.t, '#ff7a45'])]) if (u && t && alive(t) && !gh.some((s) => s.u === u)) arrow(fpOf(u).p, centre(fpOf(t)), col, 4);
  for (const v of ((UI.hl && UI.hl.list) || [])) { if (!alive(v)) continue; const f = fpOf(v), c = (UI.hl.cols && UI.hl.cols[v.uid]) || UI.hl.col; pathPoly(poly({ ...f, w: f.w + .5, d: f.d + .5, p: V.add(f.p, V.mul(fwd(f.a), .25)) })); ctx.strokeStyle = c; ctx.lineWidth = 3.5; ctx.stroke(); }
  if (UI.strikers && UI.strikers.polys) { ctx.strokeStyle = UI.strikers.side === UI.playerSide ? '#ffe08a' : '#ff8a6a'; ctx.lineWidth = 2; for (const P of UI.strikers.polys) { pathPoly(P); ctx.stroke(); } }
  if (UI.measure && UI.measure.a) { const s = W2S(UI.measure.a); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, 7); ctx.fill(); if (UI.measure.b) { const e = W2S(UI.measure.b); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.beginPath(); ctx.arc(e.x, e.y, 4, 0, 7); ctx.fill(); } }
}
const VCOL = { fire: '255,120,40', chaos: '240,70,170', dark: '150,60,230', storm: '110,210,235', crystal: '170,200,255', ghost: '110,240,170', foot: '120,230,60', wood: '110,170,60', plague: '150,220,60', rain: '110,180,230' };
function drawVortices() { for (const v of G.vort || []) { const s = W2S(v.p), R = v.r * view.scale, c = VCOL[v.look] || '200,150,255'; const ring = (r, a, w, dash) => { ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.strokeStyle = `rgba(${c},${a})`; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }; ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, 7); ctx.fillStyle = `rgba(${c},${V3.painting ? .22 : .45})`; ctx.fill(); ring(R, .95, 2.5); for (const k of ['slow', 'ld', 'rot', 'fright']) if (v[k]) ring((v.r + v[k]) * view.scale, .5, 1.5, [7, 7]); if (!V3.painting) { ctx.font = `700 12px 'Alegreya Sans', sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,5,.85)'; ctx.strokeText(v.n, s.x, s.y - R - 5); ctx.fillStyle = `rgb(${c})`; ctx.fillText(v.n, s.x, s.y - R - 5); ctx.textAlign = 'left'; } } }
function drawSpellAids() { if (!UI.spell || UI.busy || !isPlayerTurn()) return; const { u, c, s } = UI.spell, R = rangeOf(u, c, s) || (s.to === 'near' ? cmdRange(c) : 0), sc = view.scale; if (R && alive(u)) { const C = corners(fpOf(u)), Q = [[C.fl, u.a - Math.PI / 2], [C.fr, u.a], [C.br, u.a + Math.PI / 2], [C.bl, u.a + Math.PI]]; ctx.beginPath(); Q.forEach(([p, a], i) => { for (let k = 0; k <= 8; k++) { const q = W2S(V.add(p, V.mul(fwd(a + k / 8 * Math.PI / 2), R))); i || k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } }); ctx.closePath(); ctx.fillStyle = 'rgba(200,164,255,.08)'; ctx.fill(); ctx.setLineDash([9, 7]); ctx.strokeStyle = 'rgba(214,184,255,.75)'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.setLineDash([]); }
  if (UI.spellSpot) { if (s.then === 'step' && UI.spellTarget) { const t = UI.spellTarget; pathPoly(poly({ ...fpOf(t), p: UI.spellSpot })); ctx.fillStyle = 'rgba(200,164,255,.3)'; ctx.fill(); ctx.strokeStyle = '#e2ccff'; ctx.lineWidth = 2.5; ctx.stroke(); arrow(centre(fpOf(t)), centre({ ...fpOf(t), p: UI.spellSpot }), '#c8a4ff', 3); } else { const q = W2S(UI.spellSpot); ctx.beginPath(); ctx.arc(q.x, q.y, (s.vort ? s.vort.r : 1) * sc, 0, 7); ctx.fillStyle = 'rgba(200,164,255,.35)'; ctx.fill(); ctx.strokeStyle = '#e2ccff'; ctx.lineWidth = 3; ctx.stroke(); } } if (UI.spellTarget && UI.spellTarget !== u && alive(UI.spellTarget) && !UI.spellSpot) arrow(centre(fpOf(u)), centre(fpOf(UI.spellTarget)), '#c8a4ff', 4); }
function arrow(a, b, col, w) { const s = W2S(a), e = W2S(b), d = Math.hypot(e.x - s.x, e.y - s.y); if (d < 6) return; const ux = (e.x - s.x) / d, uy = (e.y - s.y) / d, h = Math.min(16, d * .4); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = w + 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(e.x - ux * h, e.y - uy * h); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - ux * h - uy * h * .6, e.y - uy * h + ux * h * .6); ctx.lineTo(e.x - ux * h + uy * h * .6, e.y - uy * h - ux * h * .6); ctx.closePath(); ctx.fill(); ctx.lineCap = 'butt'; }
function drawUnit(u) {
  const mine = u.side === UI.playerSide, sel = UI.sel === u, fp = fpOf(u);
  const canA = canActNow(u) && G.phase !== 'deploy';
  const P = poly({ ...fp, w: fp.w + .22, d: fp.d + .22, p: V.add(fp.p, V.mul(fwd(fp.a), .11)) });
  const Pi = poly({ ...fp, w: Math.max(.2, fp.w - .08), d: Math.max(.2, fp.d - .08), p: V.add(fp.p, V.mul(fwd(fp.a), -.04)) });
  if (!V3.painting) drawBlock(u, fp);
  // Premium dark-beveled tabletop movement tray (replaces harsh flat white box)
  pathPoly(P);
  ctx.fillStyle = sel ? 'rgba(255,217,138,.18)' : mine ? 'rgba(24,18,12,.38)' : 'rgba(42,14,10,.38)';
  ctx.fill();
  ctx.lineWidth = sel ? 4.5 : 3.2;
  ctx.strokeStyle = 'rgba(10,8,6,.55)';
  ctx.stroke();
  ctx.lineWidth = sel ? 2.6 : 1.6;
  ctx.strokeStyle = sel ? '#ffe9bd' : mine ? (canA ? 'rgba(128,224,96,.92)' : 'rgba(196,158,92,.62)') : 'rgba(198,84,58,.78)';
  ctx.stroke();
  // Subtle inner metallic rim
  pathPoly(Pi);
  ctx.lineWidth = 1.0;
  ctx.strokeStyle = sel ? 'rgba(255,235,180,.55)' : mine ? 'rgba(218,184,116,.28)' : 'rgba(232,120,90,.28)';
  ctx.stroke();
  // Brass corner rivets on movement tray
  const cns = corners({ ...fp, w: fp.w + .10, d: fp.d + .10, p: V.add(fp.p, V.mul(fwd(fp.a), .05)) });
  ctx.fillStyle = sel ? '#ffe9bd' : mine ? 'rgba(220,182,108,.78)' : 'rgba(224,112,84,.78)';
  for (const pt of [cns.fl, cns.fr, cns.bl, cns.br]) {
    const sc = W2S(pt);
    ctx.beginPath(); ctx.arc(sc.x, sc.y, sel ? 3.2 : 2.1, 0, 7); ctx.fill();
  }
  // Directional front chevron
  const f = fwd(fp.a), r = rightV(fp.a), t = W2S(V.add(fp.p, V.mul(f, .80))), l = W2S(V.add(V.add(fp.p, V.mul(f, .20)), V.mul(r, -.44))), q = W2S(V.add(V.add(fp.p, V.mul(f, .20)), V.mul(r, .44)));
  ctx.fillStyle = sel ? '#ffe9bd' : mine ? 'rgba(226,192,118,.86)' : 'rgba(228,108,76,.88)';
  ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(l.x, l.y); ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.fill();
}
function drawShootAids() { const u = UI.sel; if (!u || G.sub !== 'shoot' || u.side !== UI.playerSide || !isPlayerTurn() || !canShoot(u) || UI.spell) return; const W = WEAPONS[shooterWeapon(u)], fp = fpOf(u), c = corners(fp); if (W.mode) drawMark(u, W); if (isWM(u)) { const s = W2S(centre(fp)); for (const [R, col] of [[W.range, 'rgba(190,224,255,.5)'], ...(W.min ? [[W.min, 'rgba(255,120,80,.6)']] : [])]) { ctx.beginPath(); ctx.arc(s.x, s.y, R * view.scale, 0, 7); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); } return; } for (const [R, a] of W.mode === 'flame' || W.mode === 'dirge' ? [[W.range, .10]] : [[W.range, .10], [W.range / 2, .10]]) { ctx.beginPath(); const s = W2S(c.fl); ctx.moveTo(s.x, s.y); const a0 = fp.a - Math.PI / 4, a1 = fp.a + Math.PI / 4; for (let k = 0; k <= 10; k++) { const t = a0 + (Math.PI / 4) * k / 10, p = W2S(V.add(c.fl, V.mul(fwd(t), R))); ctx.lineTo(p.x, p.y); } for (let k = 0; k <= 10; k++) { const t = fp.a + (Math.PI / 4) * k / 10, p = W2S(V.add(c.fr, V.mul(fwd(t), R))); ctx.lineTo(p.x, p.y); } const e = W2S(c.fr); ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fillStyle = `rgba(168,212,255,${a})`; ctx.fill(); ctx.strokeStyle = 'rgba(190,224,255,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); } }
function drawMoveAids() { const u = UI.sel; if (!u || G.sub !== 'move' || !canMove(u) || !UI.mp || !isPlayerTurn()) return; const fp = fpOf(u), B = budget(); pathPoly(poly({ p: V.add(fp.p, V.mul(fwd(fp.a), B)), a: fp.a, w: fp.w, d: B })); ctx.fillStyle = 'rgba(255,217,138,.16)'; ctx.fill(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,217,138,.8)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.setLineDash([]); if (!UI.march) { pathPoly(poly({ p: V.sub(fp.p, V.mul(fwd(fp.a), fp.d)), a: fp.a, w: fp.w, d: B / 2 })); ctx.fillStyle = 'rgba(255,217,138,.08)'; ctx.fill(); }
  if (!V3.painting) for (const h of moveHandles()) { const s = W2S(h.w); ctx.beginPath(); ctx.arc(s.x, s.y, 15, 0, 7); ctx.fillStyle = h.kind === 'fwd' ? '#3a2c12' : '#222a33'; ctx.fill(); ctx.strokeStyle = h.kind === 'fwd' ? '#f2cf87' : '#b9c6d4'; ctx.lineWidth = 2; ctx.stroke(); } }
const EDGE_TXT = { front: 'front', left: 'left flank', right: 'right flank', rear: 'rear' };
function drawZones(v) {
  if (!alive(v)) return; const fp = fpOf(v), c = corners(fp), f = fwd(fp.a), r = rightV(fp.a), L = 16, d = (a, b) => V.add(a, V.mul(V.add(V.mul(f, b[0]), V.mul(r, b[1])), L)); const Z = { front: [c.fl, c.fr, d(c.fr, [1, 1]), d(c.fl, [1, -1])], right: [c.fr, d(c.fr, [1, 1]), d(c.br, [-1, 1]), c.br], rear: [c.br, c.bl, d(c.bl, [-1, -1]), d(c.br, [-1, 1])], left: [c.bl, d(c.bl, [-1, -1]), d(c.fl, [1, -1]), c.fl] }, col = { front: 'rgba(255,190,110,.12)', left: 'rgba(255,80,50,.16)', right: 'rgba(255,80,50,.16)', rear: 'rgba(210,30,20,.24)' }, lab = { front: 'Front', left: 'Flank +1', right: 'Flank +1', rear: 'Rear +2' };
  for (const k in Z) { pathPoly(Z[k]); ctx.fillStyle = col[k]; ctx.fill(); } const ctr = centre(fp), lp = { front: V.add(fp.p, V.mul(f, 5)), rear: V.sub(fp.p, V.mul(f, fp.d + 5)), left: V.sub(ctr, V.mul(r, fp.w / 2 + 4)), right: V.add(ctr, V.mul(r, fp.w / 2 + 4)) }; ctx.save(); ctx.font = `700 ${V3.painting ? 24 : 14}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; const flip = V3.painting && Math.cos(V3.cam.yaw) < 0; for (const k in lp) { const s = W2S(lp[k]); ctx.save(); ctx.translate(s.x, s.y); if (V3.painting) ctx.rotate(-V3.cam.yaw); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(lab[k], 0, 0); ctx.fillStyle = '#ffe9bd'; ctx.fillText(lab[k], 0, 0); ctx.restore(); } ctx.restore();
}
// the flat map: the same ground seen from straight above, with the figures as pieces
let MAPIMG = null, MAPSEED = null; const TOP = new Map();
function drawMap() { ensureMap(); if (MAPSEED !== G.map.seed && V3.ready) { try { MAPIMG = V3.topView(2016, 1344); MAPSEED = G.map.seed; } catch (e) { MAPIMG = null; } } const a = W2S({ x: 0, y: 0 }); if (MAPIMG && MAPSEED === G.map.seed) { ctx.imageSmoothingEnabled = true; ctx.drawImage(MAPIMG, a.x, a.y, TABLE_W * view.scale, TABLE_H * view.scale); } else { ctx.fillStyle = '#4a5a30'; ctx.fillRect(a.x, a.y, TABLE_W * view.scale, TABLE_H * view.scale); for (const f of G.map.features) { ctx.fillStyle = { wood: '#2c4020', hill: '#6d7a3e', pond: '#2f5f6b', house: '#6a4a34', field: '#7a6236' }[f.kind]; if (f.poly && ctx.fillStyle) { pathPoly(f.poly); ctx.fill(); } if (f.kind === 'river') { ctx.strokeStyle = '#2f5f6b'; ctx.lineWidth = f.w * view.scale; ctx.beginPath(); f.pts.forEach((q, i) => { const s = W2S(q); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); } } } }
function topPic(u, who) {
  if (!V3.ready) return null;
  const ci = customPicInfo(u, who);
  if (ci) {
    const ck = `custom|${ci.tpl}|${ci.char ? 1 : 0}|${ci.mount}|top`;
    if (!TOP.has(ck)) {
      let c = null;
      try { c = V3.snapshot('', ci.tpl, { w: 72, h: 72, map: true, tpl: ci.tpl, char: ci.char, mount: ci.mount, pitch: 1.02, cy: Math.PI }); } catch (e) {}
      if (!c) return null;
      TOP.set(ck, c);
    }
    return TOP.get(ck);
  }
  const f = V3.figFor(u, who); if (!f || !f.name) return null; const k = [f.key, f.name, who.kind, who.std, who.mus].join(); if (!TOP.has(k)) { let c = null; try { const cav = u.troop.cav || u.bodyProf; c = V3.snapshot(f.key, f.name, { w: 56, h: 56, who, map: isWM(u) || isBig(u) || u.tpl === 'ironblaster', pitch: 1.02, cy: Math.PI, yaw: 0, ty: cav ? .75 : .55, d: cav ? 9 : 6.6 }); } catch (e) {} TOP.set(k, c); } return TOP.get(k);
}
function drawBlock(u, fp) { const col = u.side === UI.playerSide ? 'rgba(40,30,14,.62)' : 'rgba(58,16,10,.62)'; pathPoly(poly(fp)); ctx.fillStyle = col; ctx.fill(); const k = view.scale, big = Math.max(u.base.w * 1.75, u.base.d * 1.3) * k; for (const s of modelSlots(u).slice().sort((a, b) => a.c.y - b.c.y)) { const p = W2S(s.c), im = topPic(u, s.who); if (!im) { pathPoly(s.poly); ctx.strokeStyle = 'rgba(233,201,135,.5)'; ctx.lineWidth = 1; ctx.stroke(); continue; } ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(u.a + Math.PI / 2 + (u.st.fleeing ? 0 : 0)); if (u.st.fleeing) ctx.globalAlpha = .6; const sz = im.R ? im.R * k : big; ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore(); }
  const n = nm(u) + ' ' + countTxt(u), b = W2S(V.sub(centre(fp), V.mul(fwd(fp.a), fp.d / 2 + .8))); ctx.font = `700 ${clamp(k * .85, 11, 15)}px 'Alegreya Sans', sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,8,5,.85)'; ctx.strokeText(n, b.x, b.y + 4); ctx.fillStyle = u.side === UI.playerSide ? '#ffe9bd' : '#ffc2ae'; ctx.fillText(n, b.x, b.y + 4); ctx.textAlign = 'left'; }
function sizeMap() { const r = $('#stage').getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); }
function fitMap() { const r = $('#stage').getBoundingClientRect(), wide = r.width > r.height, w = wide ? r.width * .54 : r.width, x0 = r.width - w, h = wide ? r.height - 70 : r.height - 250; view.scale = clamp(wide ? Math.min(w / (TABLE_W + 2), h / (TABLE_H + 2)) : Math.max(w / (TABLE_W * .62), h / (TABLE_H + 4)), 4, 40); const me = UI.sel && alive(UI.sel) ? centre(fpOf(UI.sel)) : { x: TABLE_W / 2, y: TABLE_H / 2 }; view.ox = wide ? x0 + (w - TABLE_W * view.scale) / 2 : clamp(w / 2 - me.x * view.scale, w - (TABLE_W + 1) * view.scale, view.scale); view.oy = 62 + (h - TABLE_H * view.scale) / 2; }
function flat(on) { if (on === !V3.on) return; if (on) { V3.show(false); sizeMap(); fitMap(); $('#bMap').innerHTML = svg(IC.cube, 21); $('#bMap').classList.add('on'); } else { V3.show(true); $('#bMap').innerHTML = svg(IC.map, 21); $('#bMap').classList.remove('on'); } $('#plates').classList.toggle('hide', on); draw(); }
{ const pts = new Map(); let g = null; const at = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }; // touch on the flat map
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); const p = at(e); pts.set(e.pointerId, { ...p, x0: p.x, y0: p.y }); if (pts.size === 1) { const w = S2W(p.x, p.y), u = unitAt(w); g = { k: 'pan', v: { ...view }, w }; const h = isPlayerTurn() && !UI.busy ? handleAt(p.x, p.y) : null; if (h) { g.k = 'handle'; g.h = h; } else if (G.phase === 'deploy' && G.deployMode !== 'manual' && u && u.side === UI.playerSide) { g.k = 'deploy'; g.u = u; g.p0 = { ...u.p }; } } else { const [a, b] = [...pts.values()]; g = { k: 'pinch', moved: true, d: Math.hypot(a.x - b.x, a.y - b.y), v: { ...view }, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; } });
  cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p || !g) return; Object.assign(p, at(e)); if (Math.hypot(p.x - p.x0, p.y - p.y0) > 7) g.moved = true; if (g.k === 'pinch' && pts.size > 1) { const [a, b] = [...pts.values()], s = clamp(g.v.scale * Math.hypot(a.x - b.x, a.y - b.y) / g.d, 4, 60), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; view.scale = s; view.ox = mx - (g.mx - g.v.ox) / g.v.scale * s; view.oy = my - (g.my - g.v.oy) / g.v.scale * s; draw(); return; } if (!g.moved) return; if (g.k === 'handle') dragHandle(g.h, S2W(p.x, p.y)); else if (g.k === 'deploy') { const w = S2W(p.x, p.y); g.u.p = { x: g.p0.x + w.x - g.w.x, y: g.p0.y + w.y - g.w.y }; UI.sel = g.u; draw(); } else if (g.k === 'pan') { view.ox = g.v.ox + p.x - p.x0; view.oy = g.v.oy + p.y - p.y0; draw(); } });
  const end = (e) => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (!g) return; if (g.k === 'deploy' && g.moved) { const u = g.u; if (!inDeployZone(u) || G.units.some((v) => v !== u && alive(v) && polyDist(polyOf(u), polyOf(v)) < 1)) { u.p = g.p0; toast('Stay in your deployment zone and 1″ from other units'); } renderPanel(); draw(); } else if (g.k === 'handle') { renderPanel(); draw(); } else if (!g.moved && p && !pts.size) onTap(S2W(p.x, p.y)); if (!pts.size) g = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const p = at(e), w = S2W(p.x, p.y); view.scale = clamp(view.scale * Math.exp(-e.deltaY * .0012), 4, 60); view.ox = p.x - w.x * view.scale; view.oy = p.y - w.y * view.scale; draw(); }, { passive: false }); }

// ---------- the panel above the cards ----------
const say = (a, b) => (TUT.on ? b : a); // button names the spoken guide uses
const HOW = {
  manual: ['Place your army', 'Pick a unit, then tap where it should stand in the lit strip.', 'You and the computer take turns placing one unit. Fighting blocks belong in the middle, cavalry on the flanks, shooters where they can see. Once placed, a unit stays put.'],
  deploy: ['Set up your army', 'Drag units inside the lit strip, then start.', 'Keep infantry blocks in the middle and fast cavalry on the sides. Wizards are safest inside a big unit. When you are happy, start the battle: both sides roll off to see who goes first.'],
  magic: ['Magic', 'Tap a wizard’s unit, then pick a spell.', 'You roll 2D6 and add half the wizard’s level; the total must reach the casting value. The enemy then tries to dispel by rolling higher than your total. A wizard casts up to its Level in spells each turn.'],
  charge: ['Declare charges', 'Tap your unit, then the enemy it should charge. Several units may charge the same enemy.', 'Your charge range is Movement plus the higher of 2D6, so a long charge can fail. Charging gives extra Initiative, so you often strike first. Hitting a flank or the rear is worth bonus points in the fight. Units that hit the same side share the room, so that as many models as possible touch.'],
  move: ['Move', 'Tap a unit, then drag its arrow or tap where it should go.', 'The lit band shows how far the unit can go straight ahead. Drag the round corner handles to wheel. It never goes past its limit or within 1″ of another unit. Backwards costs double. A march doubles the move, but the unit cannot shoot.'],
  shoot: ['Shooting', 'Tap a shooting unit, then its target.', 'The lit area shows the range; past the inner line it is long range, −1 to hit. Moving is also −1. Shooters need a clear line of sight. A unit that loses more than a quarter of its models takes a Panic test.'],
  combat: ['Combat', 'Every unit touching the enemy fights.', 'Fighters strike in Initiative order; chargers get a bonus. Then both sides add up wounds, ranks, standards and flank bonuses. The loser takes a Break test: if it fails, it runs, and the winner may chase it down.'],
  enemy: ['Enemy turn', 'Watch the enemy. You choose how to react when it charges you.', 'If the enemy charges, you can Hold, Stand & Shoot, or Flee. You can also try to dispel its spells.'] };
function head(key, more = '') { const c = HOW[key]; if (TUT.on && TUT.lastText && !G.over) { const d = el(`<div><h4>Trainer</h4><p class="hint">${TUT.lastText}</p><div class="row"></div></div>`); d.querySelector('.row').append(btn('Hear again', replayNarration, 'b2')); return d; } const d = el(`<div><h4>${c[0]}<small>${more}</small></h4>${UI.coach ? `<p class="hint">${c[1]} <span class="muted">${UI.how ? c[2] : ''}</span></p>` : ''}</div>`); if (UI.coach) { const b = btn(UI.how ? 'Less' : 'How?', () => { UI.how = !UI.how; renderPanel(); }); b.style.cssText = 'color:var(--gold);font-weight:700;padding:4px 0 4px 8px;text-decoration:underline;text-underline-offset:3px'; d.querySelector('p').append(b); } return d; }
// one line for each spell or ability that is changing the unit just now
const fxLines = (u) => { const L = (u.fx || []).filter((e) => e.k !== 'regiment'); return L.length ? `<p class="fx small">${L.map((e) => `<span class="${e.side === u.side && e.k !== 'quake' ? 'bls' : 'hex'}">${e.side === u.side && e.k !== 'quake' ? '▲' : '▼'}</span> <b>${e.n}</b>: ${fxText(e.m, e.r)}`).join('<br>')}</p>` : ''; };
const fxMark = (u) => { const L = (u.fx || []).filter((e) => e.k !== 'regiment'), good = L.some((e) => e.side === u.side && e.k !== 'quake'), bad = L.some((e) => e.side !== u.side || e.k === 'quake'); return (good ? '<em class="bls">▲</em>' : '') + (bad ? '<em class="hex">▼</em>' : ''); };
function strip(u) { const p = u.bodyProf || u.prof, c = u.crewProf || {}, sv = saveTarget(u.kit, u.tt, 0, true, u.rules, true), mv = u.mountProf ? u.mountProf.m : p.m; const ch = (k, x) => { const d = fxm(u, k); return x == null || !d || typeof x !== 'number' ? x : `<span class="${d > 0 ? 'ok' : 'bad'}">${Math.max(1, x + d)}</span>`; }, v = [['M', ch('m', mv)], ['WS', ch('ws', p.ws != null ? p.ws : c.ws)], ['BS', ch('bs', p.bs != null ? p.bs : c.bs)], ['S', ch('s', p.s != null ? p.s : c.s)], ['T', u.mech ? `${u.mech.t}/${p.t}` : ch('t', p.t)], ['W', solo(u) ? countTxt(u) : p.w], ['I', ch('i', p.i != null ? p.i : c.i)], ['A', ch('a', p.a != null ? p.a : c.a)], ['Ld', effectiveLd(u)], ['Save', sv > 6 ? '–' : sv + '+']]; const d = el(`<div><h4><span style="${u.side === UI.playerSide ? '' : 'color:var(--foe)'}">${nm(u)}</span><small>${solo(u) ? `${countOf(u)} of ${fullOf(u)} Wounds left` : `${modelCount(u)} of ${u.startModels}`}${u.chars.length && u.rf ? ' · ' + u.chars.map((x) => x.name).join(', ') : ''}</small></h4><div class="st">${v.map(([k, x]) => `<div><small>${k}</small>${x == null ? '–' : x}</div>`).join('')}</div>${fxLines(u)}</div>`); d.onclick = () => openUnit(u); d.style.cursor = 'pointer'; return d; }
function renderPanel() {
  refreshHighlights(); renderTop(); renderCards(); const P = $('#panel'), A = $('#actions'); P.innerHTML = ''; A.innerHTML = ''; P.classList.remove('hide'); $('#skip').classList.toggle('show', !!UI.busy && G.phase !== 'deploy' && G.phase !== 'roll' && !G.over); { const k = G.turnNo + G.phase + G.sub; if (k !== UI.panelKey) { UI.panelKey = k; UI.armed = G.phase === 'deploy' ? 0 : performance.now() + 350; } }
  if (!UI.busy) { V3.skipping = false; if (UI.leave) { UI.leave = false; setTimeout(home, 0); return; } } if (G.over) return endScreen(); if (UI.busy && !(G.phase === 'deploy')) { P.classList.add('hide'); return; }
  if (G.phase === 'deploy' && G.deployMode === 'manual') return renderManualDeploy(P, A);
  if (G.phase === 'deploy') { if (!UI.sel) P.append(head('deploy')); else { P.append(strip(UI.sel)); if (UI.sel.side === UI.playerSide && !solo(UI.sel)) { const r = el('<div class="row"></div>'); r.append(btn('Narrower', () => setFiles(UI.sel, -1), 'b2'), btn(`${UI.sel.files} wide`, () => openUnit(UI.sel), 'b2 on'), btn('Wider', () => setFiles(UI.sel, 1), 'b2')); P.append(r); } } wizardLine(P); A.append(btn(say('Start the battle', 'Deployment done'), startBattle, 'cta')); return; }
  if (!isPlayerTurn()) { P.append(head('enemy')); return; }
  if (G.sub === 'magic') renderMagic(P, A, 'strategy'); else if (G.sub === 'charge') renderCharge(P, A); else if (G.sub === 'move') renderMove(P, A); else if (G.sub === 'shoot') renderShoot(P, A);
  else if (G.sub === 'combat') { P.append(head('combat', G.combats.length ? `${G.combats.length} fight${G.combats.length === 1 ? '' : 's'}` : 'no fights')); if (UI.sel) P.append(strip(UI.sel)); A.append(btn(G.combats.length ? say('Fight', 'Fight combats') : 'End turn', doCombat, 'cta')); }
}
// your wizards and what they know; before the battle you may choose their lore and swap a spell
const myWizards = () => [...G.units, ...(G.reserve ? G.reserve[UI.playerSide] : [])].filter((u) => u.side === UI.playerSide).flatMap((u) => u.chars.filter((c) => c.wizard && !c.wizard.fixed).map((c) => ({ u, c })));
function wizardLine(P) { if (TUT.on) return; for (const { u, c } of myWizards()) { if (UI.sel && UI.sel !== u) continue; const d = el(`<div class="spell"><b>${c.name} <span class="muted small">Level ${c.wizard.level} · ${LORES[c.wizard.lore].name}</span></b><span class="muted small">Knows ${c.wizard.spells.map((id) => SPELL.get(id).name).join(', ')}.</span></div>`); if (!c.wizard.set) d.append(btn('Choose spells', () => chooseSpells(c), 'b2')); P.append(d); } }
async function chooseSpells(c) {
  const I = wizInfo(c), w = c.wizard, name = (id) => SPELL.get(id).name, tell = (id) => { const s = SPELL.get(id); return `<b>${s.name}</b> <span class="muted">(${s.cv}+)</span> ${s.desc}`; };
  if (!w.drawn) { const lore = await modal(`${c.name}: which lore?`, `He is a Level ${w.level} wizard, so he draws ${w.level === 1 ? 'one spell' : w.level + ' spells'} by chance. One of them he may swap afterwards for the first spell of the lore${I.own ? ` or a spell of his own people (${LORES[I.own].name})` : ''}.`, [...I.lores.map((l) => [`<b>${LORES[l].name}</b><br><span class="muted small">${LORES[l].text}</span>`, l]), ['Leave it as it is', null]]); if (!lore) return; drawSpells(c, lore); w.drawn = true; SFX('spell'); renderPanel(); }
  const into = await modal(`${c.name} draws`, `${w.spells.map(tell).join('<br>')}<br><br>He may give ${w.spells.length === 1 ? 'it' : 'one of them'} back and take one of these instead:`, [...swapsFor(c).map((s) => [`<b>${s.name}</b> <span class="muted small">${s.cv}+ · ${s.desc}</span>`, s.id]), ['Keep them', null]]); if (into) { const out = w.spells.length > 1 ? await modal('Which one does he give back?', '', w.spells.map((id) => [`<b>${name(id)}</b>`, id])) : w.spells[0]; swapSpell(c, out, into); } w.set = true; renderPanel(); draw();
}
function renderManualDeploy(P, A) {
  const mine = G.reserve[UI.playerSide], foe = G.reserve[1 - UI.playerSide];
  if (!mine.length && !foe.length) { P.append(el(`<div><h4>Both armies stand ready</h4><p class="hint">${G.firstDone === UI.playerSide ? 'You finished first: +1 on the roll for the first turn.' : 'The computer finished first and gets +1 on the roll for the first turn.'}</p></div>`)); if (UI.sel) P.append(strip(UI.sel)); wizardLine(P); A.append(btn(say('Start the battle', 'Deployment done'), startBattle, 'cta')); return; }
  if (!mine.length) { P.append(el(`<div><h4>Your army is down</h4><p class="hint">The computer places its last ${foe.length}.</p></div>`)); return; }
  const u = UI.placing; P.append(head('manual', `${mine.length} left · enemy ${foe.length}`));
  if (u) {
    const wrap = el('<div class="dep-sel"></div>');
    const p = pic(u, 144, 144);
    if (p) { const th = el('<div class="dep-pic"></div>'); th.append(copy(p)); wrap.append(th); }
    wrap.append(strip(u));
    P.append(wrap);
    const r = el('<div class="row"></div>');
    if (!solo(u)) r.append(btn('Narrower', () => { u.files = Math.max(1, u.files - 1); renderPanel(); }, 'b2'), btn(`${u.files} wide`, () => openUnit(u), 'b2 on'), btn('Wider', () => { u.files = Math.min(modelCount(u), u.files + 1); renderPanel(); }, 'b2'));
    r.append(btn('Details', () => openUnit(u), 'b2'), btn('Other unit', () => { UI.placing = null; renderPanel(); }, 'b2'));
    P.append(r);
    return;
  }
  const r = el('<div class="dep-list"></div>');
  for (const x of mine) {
    const b = btn('', () => { UI.placing = x; UI.sel = null; renderPanel(); draw(); }, 'b2 dep-btn');
    const p = pic(x, 96, 96);
    if (p) b.append(copy(p));
    b.append(el(`<span><b>${nm(x)}</b><small class="muted">${countTxt(x)}${solo(x) && woundsOf(x) > 1 ? ' W' : ''}</small></span>`));
    r.append(b);
  }
  P.append(r);
}
// lasting spells of the enemy that one of my wizards may try to end
function renderRip(P) {
  const L = ripList(UI.playerSide); if (!L.length) return; const w = dispellersOf(UI.playerSide, null, null)[0], d = el('<div><h4>Enemy magic at work</h4></div>'); for (const x of L) { const ok = w && canTry(UI.playerSide, x), r = el(`<div class="spell ${ok ? '' : 'off'}"><b>${x.n} <span class="muted small">${x.txt}</span></b><span class="muted small">${ok ? `${w.c.name} needs more than ${x.cv} on 2D6 + ${w.add} (${pc(chanceOver(x.cv - w.add))})` : w ? 'Tried this turn.' : 'You have nobody who could end it.'}</span></div>`); if (ok) r.append(btn('End it', async () => { UI.busy = true; renderPanel(); await endSpell(UI.playerSide, x); UI.busy = false; renderPanel(); draw(); }, 'b2')); d.append(r); } P.append(d); }
const pc = (p) => Math.round(100 * clamp(p, 0, 1)) + '%';
const KIND = { hex: 'curse', enchant: 'blessing', missile: 'attack', vortex: 'cloud', assailment: 'in a fight', convey: 'while moving', raise: 'raising' }, WHEN = { strategy: 'now', move: 'in the movement phase', shoot: 'in the shooting phase', combat: 'in a fight' };
function renderMagic(P, A, phase) {
  const u = UI.sel; if (!u || u.side !== UI.playerSide || !isCaster(u)) { if (phase === 'strategy') { P.append(head('magic')); renderRip(P); if (u) P.append(strip(u)); A.append(btn('Done with magic', () => startCharges(), 'cta')); } return false; }
  for (const c of castersIn(u)) { const left = G.sides[u.side].drained === G.turnNo ? 0 : Math.max(0, c.wizard.level - (c.castCount || 0)), d = el(`<div><h4>${c.name}<small>${c.bound ? 'casts by itself' : `Level ${c.wizard.level}`} · ${left} left to cast</small></h4></div>`); for (const s of spellsOf(c)) { const ok = canCastNow(u, c, s, phase) && spellTargets(u, c, s).length, on = UI.spell && UI.spell.s === s && UI.spell.c === c, now = PHASE[s.type] === phase, cv = cvNow(u, s), R = rangeOf(u, c, s), r = el(`<div class="spell ${ok ? '' : 'off'}"><b>${s.name} <span class="muted small">${cv ? cv + '+' : 'Leadership test'}${R ? ' · ' + R + '″' : ''} · ${KIND[s.type]}</span></b><span class="muted small">${s.desc}${now ? '' : ` <i>Cast ${WHEN[PHASE[s.type]]}.</i>`}</span></div>`); if (ok) r.append(btn(on ? 'Chosen' : 'Choose', () => { UI.spell = { u, c, s }; UI.spellSpot = null; UI.spellTarget = s.to === 'self' || s.to === 'near' ? u : null; renderPanel(); draw(); }, 'b2' + (on ? ' on' : ''))); d.append(r); } P.append(d); }
  const S = UI.spell && UI.spell.u === u && PHASE[UI.spell.s.type] === phase ? UI.spell : null; if (S) { const { c, s } = S, t = UI.spellTarget, R = rangeOf(u, c, s), spot = UI.spellSpot, need = s.to === 'spot' ? !spot : !t || (s.then === 'step' && !spot), tell = (x) => P.prepend(el(`<p class="hint warn">${x}</p>`));
    if (need) tell(s.to === 'spot' ? `Now tap a free place within ${R}″.` : t ? `Now tap where ${nm(t)} should step out: up to 12″ away, more than 6″ from the enemy.` : s.to === 'friend' ? `Now tap one of your units within ${R}″${spellTargets(u, c, s).includes(u) ? ', or this one' : ''}.` : s.to === 'hero' ? `Now tap an enemy unit with a character in it, within ${R}″.` : `Now tap an enemy within ${R}″.`); else if (s.to !== 'spot' && !spellTargets(u, c, s).includes(t)) P.prepend(el('<p class="bad">That unit is out of range or out of sight.</p>')); else { const mr = t && t.side !== u.side ? magicResist(t) : 0; tell(`${t && t !== u ? nm(t) + ' · ' : ''}${s.cv ? `Chance to cast: ${pc(pCast(u, c, s, t))}${mr ? ` (Magic Resistance −${mr})` : ''}. The enemy may still dispel it.` : ''}`); A.append(btn(`Cast ${s.name}`, async () => { const back = u.st.moved; UI.busy = true; renderPanel(); await castSpell(u, c, s, s.to === 'spot' ? u : t, playerDecide, spot || undefined); UI.busy = false; dropSpell(); UI.castMove = null; if (phase === 'move') { UI.sel = null; UI.mp = null; UI.ghost = null; } renderPanel(); draw(); }, 'cta')); } }
  if (phase === 'strategy') { if (!UI.spell) renderRip(P); A.append(btn('Done', () => startCharges(), A.childElementCount ? '' : 'cta')); } return true;
}
function renderCharge(P, A) {
  const u = UI.sel, t = UI.chargeTarget, others = UI.decls.filter((d) => d.u !== u), andS = (L) => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
  if (!u || u.side !== UI.playerSide || !t) {
    P.append(head('charge', UI.decls.length ? `${UI.decls.length} declared` : '')); if (u) { P.append(strip(u)); if (u.side === UI.playerSide && !UI.decls.some((d) => d.u === u) && !(canDeclareCharge(u) && validTargets(u, UI.decls).length)) P.append(el('<p class="muted">No enemy this unit can reach.</p>')); }
    else if (UI.decls.length) { const last = UI.decls[UI.decls.length - 1].t, more = liveUnits(UI.playerSide).filter((v) => canDeclareCharge(v) && !UI.decls.some((d) => d.u === v) && validTargets(v, UI.decls).some((x) => x.t === last)); if (more.length) { P.append(el(`<p>More units can join the charge on the <span style="color:var(--foe)">${nm(last)}</span>:</p>`)); const r = el('<div class="row"></div>'); for (const v of more.slice(0, 4)) r.append(btn('+ ' + nm(v), () => { UI.sel = v; UI.chargeTarget = last; if (V3.on) V3.frame(v, last); renderPanel(); draw(); }, 'b2')); P.append(r); } }
  } else {
    const c = computeCharge(u, t, others), side = c.ok && (c.edge === 'front' ? 'You hit its front.' : `<span class="ok">You hit its ${EDGE_TXT[c.edge]}: +${c.edge === 'rear' ? 2 : 1} in the fight, and it loses its rank bonus.</span>`); let touch = '';
    if (c.ok) { const mine = c.sol.reduce((n, s) => n + s.k.a, 0); touch = c.mates.length ? `Together with ${andS(c.mates.map(nm))}: ${andS([c.sol.find((s) => s.u === u), ...c.sol.filter((s) => s.u !== u)].map((s) => `${s.k.a} of ${nm(s.u)}`))} will touch it.` : c.dis ? 'No room to line up: only a corner touches, and there is no Initiative bonus.' : `About ${mine} of your models and ${c.touch.b} of theirs will touch.`; }
    P.append(el(`<div><h4>${nm(u)} → <span style="color:var(--foe)">${nm(t)}</span></h4><p>${c.ok ? side + ' ' + touch : `<span class="bad">${c.reason}.</span>`}</p>${c.ok ? `<p class="muted">${fmt(c.dist)} to go · ${chargeNeed(u, c)}${c.dif ? ' · rough ground: the lower die counts' : ''}</p>` : ''}</div>`)); if (c.ok) A.append(btn('Declare charge', () => { UI.decls.push({ u, t }); UI.chargeTarget = null; UI.sel = null; renderPanel(); draw(); }, 'cta')); }
  if (UI.decls.length) { const by = new Map(); for (const d of UI.decls) by.set(d.t, [...(by.get(d.t) || []), nm(d.u)]); P.append(el(`<p class="muted small">${[...by].map(([v, L]) => `${andS(L)} → ${nm(v)}`).join(' · ')}</p>`)); A.append(btn('Undo', () => { UI.decls.pop(); renderPanel(); draw(); })); } A.append(btn(UI.decls.length ? 'Charge!' : say('No charges', 'Charges done'), doCharges, t ? '' : 'cta'));
}
// chance of a charge, counted over every possible roll
function chargeChance(u, c) { const M = c.dif && !hasRule(u, 'Move Through Cover') ? Math.max(1, c.M - 1) : c.M, need = c.dist - 1e-6; let n = 0, k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let s = 1; s <= (c.swift ? 6 : 1); s++) for (let e = 1; e <= (u.st.ereWeGo ? 3 : 1); e++) { n++; if (M + (c.dif ? Math.min(a, b) : Math.max(a, b)) + (c.swift ? s : 0) + (u.st.ereWeGo ? e : 0) >= need) k++; } const p = k / n; return hasRule(u, 'Warband') ? 1 - (1 - p) ** 2 : p; }
function chargeNeed(u, c) { const p = chargeChance(u, c); if (p > .999) return 'any roll reaches it'; const M = c.dif && !hasRule(u, 'Move Through Cover') ? Math.max(1, c.M - 1) : c.M, n = Math.ceil(c.dist - M - 1e-6); return `you need ${c.swift || u.st.ereWeGo ? `${n} on the ${c.dif ? 'lower' : 'higher'} of two dice plus ${c.swift ? 'D6' : 'D3'}` : `a ${n}+ on the ${c.dif ? 'lower' : 'higher'} of two dice`} (${Math.round(p * 100)}%)`; }
// where the declared charges will end if the dice are kind
function chargeGhosts() { const all = UI.decls.map((d) => ({ u: d.u, t: d.t })); if (UI.sel && UI.chargeTarget && UI.sel.side === UI.playerSide && !all.some((d) => d.u === UI.sel)) all.push({ u: UI.sel, t: UI.chargeTarget }); const out = [], done = new Set(); for (const d of all) { if (done.has(d.u) || !alive(d.u) || !alive(d.t)) continue; const c = computeCharge(d.u, d.t, all.filter((x) => x !== d)); if (c.ok) for (const s of c.sol) if (!done.has(s.u)) { done.add(s.u); out.push({ ...s, t: d.t }); } } return out; }
function renderMove(P, A) {
  const u = UI.sel, endT = UI.reserve ? 'Done' : 'End movement'; if (!u) { if (UI.reserve) P.append(el(`<div><h4>Reserve moves</h4><p class="hint">After shooting, ${liveUnits(UI.playerSide).filter(mayReserve).map(nm).join(' and ') || 'nobody else'} may move once more. Tap the unit, then where it should go.</p></div>`)); else P.append(head('move')); if (UI.history.length) A.append(btn('Undo', undoMove)); A.append(btn(endT, endMovement, 'cta')); return; }
  const conv = !UI.reserve && u.side === UI.playerSide && isCaster(u) && castable(u, 'move'), magicBtn = () => btn(`${svg(IC.magic, 15, 2.4)} Spells`, () => { UI.castMove = u.uid; UI.mp = null; UI.ghost = null; UI.plan = []; renderPanel(); draw(); }, 'b2'); if (conv && UI.castMove === u.uid) { renderMagic(P, A, 'move'); A.append(btn('Back', () => { UI.castMove = null; dropSpell(); renderPanel(); draw(); })); return; }
  if (u.side !== UI.playerSide || !canMove(u)) { P.append(strip(u)); if (conv) { const r = el('<div class="row"></div>'); r.append(magicBtn()); P.append(r); } P.append(el(`<p class="muted">${u.side !== UI.playerSide ? 'Enemy unit. The red areas are its flanks and rear.' : 'This unit is done moving.'}</p>`)); if (UI.history.length) A.append(btn('Undo', undoMove)); A.append(btn(endT, endMovement, 'cta')); return; }
  if (!UI.mp) selectForMove(u); const M = moveOf(u), mp = UI.mp; P.append(el(`<div><h4>${nm(u)}<small>${UI.march ? 'Marching ' + marchRate(u) * M : 'Moves ' + M}″${isColumn(u) ? ' · marching column' : ''}</small></h4><div class="meter"><div id="meterbar" style="width:${UI.ghost ? Math.min(100, UI.ghost.cost / budget() * 100) : 0}%"></div></div><div id="readout">${readoutText()}</div></div>`)); if (UI.ghost && !UI.ghost.valid) P.append(el(`<p class="bad">${UI.ghost.reason}</p>`));
  const r = el('<div class="row"></div>'); if (conv) r.append(magicBtn()); if (!UI.reserve && marchRate(u) > 1 && !flyOf(u) && !fxm(u, 'noMarch')) r.append(btn(UI.march ? 'Marching' : 'March', toggleMarch, 'b2' + (UI.march ? ' on' : ''))); r.append(btn('Clear', () => { UI.mp = { wheel: 0, fwd: 0, man: null }; replan(); renderPanel(); draw(); }, 'b2'), btn(UI.more ? 'Fewer orders' : 'More orders', () => { UI.more = !UI.more; renderPanel(); }, 'b2'), btn('Details', () => openUnit(u), 'b2')); P.append(r);
  if (UI.more) { const s = el('<div class="row"></div>'), man = (m) => { if (UI.march) { toast('Not while marching'); return; } UI.mp = { wheel: 0, fwd: 0, man: m }; replan(); if (UI.ghost && !UI.ghost.valid) { toast(UI.ghost.reason); UI.mp.man = null; replan(); } renderPanel(); draw(); }; const n = (k, d, t) => btn(t, () => setMove(k, d), 'b2'); s.append(n('fwd', Math.round((mp.fwd - .5) * 2) / 2, 'Back ½″'), n('fwd', Math.round((mp.fwd + .5) * 2) / 2, 'Forward ½″'), n('wheel', Math.round(mp.wheel / 5) * 5 - 5, 'Wheel left 5°'), n('wheel', Math.round(mp.wheel / 5) * 5 + 5, 'Wheel right 5°'), btn('Turn left', () => man({ t: 'turn', deg: -90 }), 'b2'), btn('Turn right', () => man({ t: 'turn', deg: 90 }), 'b2'), btn('About face', () => man({ t: 'turn', deg: 180 }), 'b2'), btn('Narrower', () => man({ t: 'reform', files: u.files - 1 }), 'b2'), btn('Wider', () => man({ t: 'reform', files: u.files + 1 }), 'b2')); P.append(s); }
  if (UI.history.length) A.append(btn('Undo', undoMove)); A.append(btn(endT, endMovement)); if (UI.ghost) A.append(btn('Move here', confirmMove, 'cta'));
}
// ----- cannons, catapults and fiery breath: what the shot does, and where to aim it -----
const MODE = {
  ball: (W) => `It lands 2 to 10″ past your mark, then bounces on for up to 10″, hitting one model in every rank on its way.${W.quake ? ' Units within 2D6″ of the mark are shaken: −1 Movement.' : ''}`, stone: (W) => `It can drift up to 10″. The model in the middle takes Strength ${W.rs2}; the others under the ${W.r * 2}″ circle are hit on 4+.${W.scream ? ' A unit it hurts takes a Panic test.' : ''}`, zap: () => 'A straight line of 8D6″. An artillery die is its Strength, and everybody on the line is hit.',
  bolt: (W) => (W.rapid ? `One big bolt that hits a model in every rank, or ${W.rapid.dice} small ones at Strength ${W.rapid.rs}.` : 'The bolt hits a model in every rank, a little weaker each time.'), multi: (W) => (W.barrels ? 'Three artillery dice are the number of shots. One ✸ costs −1 to hit, two mean a misfire, three fire all 30 shots and wreck the gun.' : 'Two artillery dice are the number of shots. One ✸ costs −1 to hit, two mean a misfire.'), flame: (W) => `Everybody under the flames is hit on 4+.${W.breath ? ' It can do this once each turn.' : ''}`, dirge: () => '2D6 + 2 against its Leadership: one Wound for every point over, no armour saves.' };
const markOf = (u, t) => { const W = WEAPONS[shooterWeapon(u)], k = u.uid + '/' + t.uid; if (!UI.mark || UI.mark.k !== k) { const a = aimBall(u, t, W); UI.mark = { k, m: a ? a.m : Math.round(unitDist(u, t)), best: a ? a.m : 0 }; } return UI.mark; };
function renderMachine(P, A, u, t) {
  const W = WEAPONS[shooterWeapon(u)], why = fireCheck(u, t), rapid = UI.rapid != null && UI.rapid.u === u.uid ? UI.rapid.on : W.rapid ? rapidBetter(u, t, W) : false, stat = W.mode === 'dirge' ? '' : W.rapid && rapid ? `Strength ${W.rapid.rs}, Armour Piercing −${-W.rapid.ap} · ` : `Strength ${W.rs}${W.rs2 ? ` (${W.rs2} in the middle)` : ''}, Armour Piercing −${-W.ap}${W.mw ? `, ${W.mw} Wounds a hit` : ''} · `;
  let v = 0; if (!why) { const K = W.mode === 'ball' ? markOf(u, t) : null; v = K ? (aimBall(u, t, W, K.m) || { v: 0 }).v : W.rapid ? (rapid ? rapidWorth(u, t, W) : boltWorth(u, t, W)) * unitPrice(t) : fireWorth(u, t); v = Math.min(v, t.points); }
  P.append(el(`<div><h4>${nm(u)} → <span style="color:var(--foe)">${nm(t)}</span></h4><p>${why ? `<span class="bad">${why}.</span>` : `${stat}${fmt(unitDist(u, t))} away`}</p>${why ? '' : `<p class="muted">${MODE[W.mode](W)} <b class="${v > 25 ? 'ok' : v < 4 ? 'bad' : ''}">On average worth ${v < 1 ? 'nothing' : `about ${v < 12 ? Math.round(v) : Math.round(v / 5) * 5} of its ${t.points} points`}.</b></p>`}</div>`)); if (why) return;
  if (W.mode === 'ball') { const K = markOf(u, t), go = (d) => () => { K.m = clamp(K.m + d, 1, W.range); renderPanel(); draw(); }, r = el('<div class="row"></div>'); r.append(btn('Nearer', go(-1), 'b2'), btn(`Mark at ${K.m}″`, () => { K.m = K.best; renderPanel(); draw(); }, 'b2' + (K.m === K.best ? ' on' : '')), btn('Farther', go(1), 'b2')); P.append(r); }
  if (W.rapid) { const r = el('<div class="row"></div>'), set = (on) => () => { UI.rapid = { u: u.uid, on }; renderPanel(); }; r.append(btn('One big bolt', set(false), 'b2' + (rapid ? '' : ' on')), btn(`${W.rapid.dice} small bolts`, set(true), 'b2' + (rapid ? ' on' : ''))); P.append(r); }
  const near = W.scatter && unitDist(u, t) < 8, scat = near && (UI.scat != null ? UI.scat : scatterBetter(u, t, W)); if (near) { const r = el('<div class="row"></div>'), set = (on) => () => { UI.scat = on; renderPanel(); }; r.append(btn('Cannon ball', set(false), 'b2' + (scat ? '' : ' on')), btn('Scatter shot', set(true), 'b2' + (scat ? ' on' : ''))); P.append(r); }
  A.append(btn(W.breath || W.fail === 'self' ? 'Attack' : 'Fire!', async () => { const o = { mark: W.mode === 'ball' ? markOf(u, t).m : undefined, rapid, scatter: !!scat }; UI.busy = true; renderPanel(); for (const v of G.units) startPhaseCountFor(v); const r = await shoot(u, t, o); if (!r.ok) toast(r.reason); else if (alive(t)) await heavyCasualties(t, u); UI.shootTarget = null; UI.sel = null; UI.mark = null; UI.scat = null; await ANIM.unfocus(); UI.busy = false; renderPanel(); draw(); }, 'cta'));
}
// the line of a cannon ball, the circle of a rock, the tongue of a flame
function drawMark(u, W) {
  const t = UI.shootTarget; if (!t || !alive(t) || fireCheck(u, t)) return; const A = centre(fpOf(u)), dir = unitV(V.sub(centre(fpOf(t)), A)), at = (d) => V.add(A, V.mul(dir, d)), sc = view.scale, ring = (c, r, col, w = 2) => { const s = W2S(c); ctx.beginPath(); ctx.arc(s.x, s.y, r * sc, 0, 7); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }, line = (a, b, col, w) => { const p = W2S(at(a)), q = W2S(at(b)); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = col; ctx.lineWidth = w * sc; ctx.stroke(); };
  if (W.mode === 'zap') line(1, 28, 'rgba(120,255,140,.5)', .5); else if (W.mode === 'ball') { const m = markOf(u, t).m; line(1, m, 'rgba(255,217,138,.75)', .12); line(m + 2, m + 10, 'rgba(255,120,50,.60)', .75); line(m + 10, m + 20, 'rgba(255,120,50,.22)', .5); ring(at(m), .55, '#ffd98a', 3); ring(at(m), .16, '#ffd98a', 3); }
  else if (W.mode === 'stone') { const c = centre(fpOf(t)); ring(c, W.r, '#ff9a5a', 3); const s = W2S(c); ctx.beginPath(); ctx.arc(s.x, s.y, W.r * sc, 0, 7); ctx.fillStyle = 'rgba(255,130,60,.25)'; ctx.fill(); ctx.setLineDash([6, 6]); ring(c, 10, 'rgba(255,217,138,.45)', 1.5); ctx.setLineDash([]); }
  else if (W.mode === 'flame') { const P0 = fpOf(u).p, dr = unitV(V.sub(centre(fpOf(t)), P0)), d = W.breath ? .05 : clamp(unitDist(u, t) - 3, 0, 14); pathPoly(flameShape(V.add(P0, V.mul(dr, d)), dr)); ctx.fillStyle = 'rgba(255,120,40,.35)'; ctx.fill(); ctx.strokeStyle = '#ff9a5a'; ctx.lineWidth = 2; ctx.stroke(); }
}
function renderShoot(P, A) {
  const u = UI.sel; if (u && u.side === UI.playerSide && isCaster(u) && castersIn(u).some((c) => spellsOf(c).some((s) => s.type === 'missile' || s.type === 'vortex'))) renderMagic(P, A, 'shoot');
  if (u && u.side === UI.playerSide && !UI.spell && UI.shootTarget && canShoot(u) && modeOf(u)) renderMachine(P, A, u, UI.shootTarget);
  else if (u && u.side === UI.playerSide && !UI.spell && UI.shootTarget && canShoot(u)) { const t = UI.shootTarget, W = WEAPONS[shooterWeapon(u)], los = losInfo(u, t), rng = unitDist(u, t), mvd = u.st.moved || u.st.rallied, sh = shotsAvailable(u, shooterWeapon(u), mvd); const why = []; if (hasRule(u, 'Arrows of Asaph')) why.push('Arrows of Asaph: nothing spoils their aim'); else { if (rng > W.range / 2 && !W.steady) why.push('long range −1'); if (los.cover && !anyRule(u, 'Ignores Cover')) why.push(`cover −${los.cover}`); if (mvd && !W.quick) why.push(`moved ${W.ponderous ? '−2' : '−1'}`); if ((W.shots > 1 || W.dice) && !W.steady) why.push('several shots −1'); if (fxm(t, 'dodge')) why.push('magic haze −1'); if (fxm(u, 'aim') || ashNear(u)) why.push('blinded −1'); } const ok = los.ok && rng <= W.range; P.append(el(`<div><h4>${nm(u)} → <span style="color:var(--foe)">${nm(t)}</span></h4><p>${ok ? `${W.dice ? `${sh.total} × ${W.dice}` : sh.total * (W.shots || 1)} shots with ${/s$/.test(W.name) || W.dice === 'D6+1' ? W.name.toLowerCase() : W.name.toLowerCase() + 's'} at ${fmt(rng)}` : `<span class="bad">${rng > W.range ? `Out of range: ${fmt(rng)} of ${W.range}″` : los.reason}</span>`}</p>${why.length && ok ? `<p class="muted">${why.join(' · ')}</p>` : ''}</div>`)); if (ok) A.append(btn('Shoot', async () => { UI.busy = true; renderPanel(); startPhaseCountFor(t); const r = await shoot(u, t); if (!r.ok) toast(r.reason); else await heavyCasualties(t, u); UI.shootTarget = null; UI.sel = null; await ANIM.unfocus(); UI.busy = false; renderPanel(); draw(); }, 'cta')); }
  else if (!(u && UI.spell)) { P.append(head('shoot')); if (u) { P.append(strip(u)); if (u.side === UI.playerSide && !canShoot(u)) P.append(el(`<p class="muted">${!shooterWeapon(u) ? 'No missile weapons.' : u.st.shot ? 'Already shot.' : u.jam && G.round <= u.jam ? `Jammed: it can shoot again in round ${u.jam + 1}.` : (modeOf(u) || WEAPONS[shooterWeapon(u)].heavy) && !WEAPONS[shooterWeapon(u)].free && u.st.moved ? 'It moved, so it cannot shoot this turn.' : u.st.marched ? 'It marched, so it cannot shoot.' : isEngaged(u) ? 'In combat.' : u.st.charged || u.st.failedCharge ? 'It charged this turn.' : 'It cannot shoot now.'}</p>`)); } }
  A.append(btn('End shooting', endShooting, UI.shootTarget || UI.spell ? '' : 'cta'));
}
function endScreen() { const v = victoryPoints(), me = UI.playerSide, d = v.vp[me] - v.vp[1 - me], w = d > 0 ? 'Victory' : d < 0 ? 'Defeat' : 'A draw'; if (!UI.endSfx) { UI.endSfx = 1; clearSave(); clearTimeout(SND.warT); music('calm'); SFX(d >= 0 ? 'win' : 'lose'); title(w, '', 2600); } $('#skip').classList.remove('show'); $('#panel').append(el(`<div><h4>${w}<small>${v.vp[me]} to ${v.vp[1 - me]} victory points</small></h4><details><summary>Where the points come from</summary><p><b>${side(me)}</b><br><span class="muted">${v.detail[me].join('<br>') || 'none'}</span></p><p><b>${side(1 - me)}</b><br><span class="muted">${v.detail[1 - me].join('<br>') || 'none'}</span></p></details></div>`)); $('#actions').append(btn('Battle log', () => sheet('log')), btn('New battle', () => home(), 'cta')); }

// ---------- dice ----------
const GOODWORD = { hit: ['hit', 'hits', 'miss', 'misses'], wound: ['wound', 'wounds', 'no wound', 'no wound'], saved: ['saved', 'saved', 'get through', 'get through'] }; const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
function dieOK(info, r, i) { const n = info.needs ? info.needs[i] : info.need; if (n == null) return null; if (n >= 7) return false; if (info.good === 'hit') return r !== 1 && (r === 6 || r >= n); return r !== 1 && r >= n; }
var trayResolve = null; function waitTap(label, soft) { return new Promise((res) => { const b = $('#trayBtn'); b.innerHTML = label; b.className = soft === '' || soft ? 'soft' : ''; b.style.display = ''; trayResolve = () => { b.style.display = 'none'; trayResolve = null; res(); }; }); }
function duelBars() { const T = $('#tray'), d = UI.duel; const V_ = T.querySelector('.vs'), B = T.querySelector('.bars'); if (!d) { V_.classList.add('hide'); B.classList.add('hide'); return; } const me = d.a.side === UI.playerSide ? d.a : d.b, en = me === d.a ? d.b : d.a; V_.classList.remove('hide'); B.classList.remove('hide'); V_.innerHTML = `<span>${nm(me)} ${countTxt(me)}</span><span>${countTxt(en)} ${nm(en)}</span>`; B.innerHTML = [me, en].map((u) => `<div><i style="width:${100 * countOf(u) / fullOf(u)}%"></i></div>`).join(''); }
const STEP = { hit: ['Roll to hit', 'to hit'], wound: ['Roll to wound', 'to wound'], saved: ['Roll saves', 'to save'] };
async function showDice(rolls, info) {
  if (UI.leave || ((UI.speed === 'fast' || V3.skipping) && !TUT.on)) return;
  const mine = info.roller === UI.playerSide, T = $('#tray');
  const use3D = typeof DICE3D !== 'undefined';
  const theme = use3D ? DICE3D.themeForSide(info.roller) : null;
  if (use3D) DICE3D.applyTheme(T, theme, rolls.length);
  T.classList.add('show'); $('#dock').classList.add('hide'); duelBars();
  const w = STEP[info.good]; const box = T.querySelector('.dice'), n = rolls.length;
  if (!use3D) box.style.setProperty('--ds', (n > 34 ? 25 : n > 20 ? 30 : n > 12 ? 35 : 42) + 'px');
  T.querySelector('.tt').textContent = UI.duel && w ? '' : (info.title || 'Dice') + (theme ? ` · ${theme.name}` : '');
  T.querySelector('.tt').classList.toggle('hide', !!(UI.duel && w));
  T.querySelector('.ts').innerHTML = `<em class="${mine ? '' : 'foe'}">${mine ? 'You' : 'Enemy'}:</em> ${UI.duel && w ? `${n} ${n === 1 ? 'die' : 'dice'} ${w[1]}${info.need ? (info.need > 6 ? ', impossible' : `, ${info.need}+ needed`) : ''}` : info.step || ''}`;
  // Dedicated color-legend strip right above the felt tray (shows color dot + role + live success count)
  const thEl = T.querySelector('.th');
  if (use3D && info.tags && info.tags.length) {
    thEl.innerHTML = `<div class="legend-strip">${DICE3D.renderColorChips(info, rolls, false)}</div>`;
  } else {
    thEl.innerHTML = info.legend ? `<div class="dice-legend">${info.legend}</div>` : '';
  }
  // Start with an EMPTY felt tray (no pre-placed dice until rolled!)
  box.innerHTML = use3D ? '<div class="tray-empty-hint">Ready to roll…</div>' : '';
  T.querySelector('.tr').textContent = '';
  // Put extra explanation words cleanly in the subtle footer caption outside the dice area
  const footerNote = info.explain ? info.explain.text : (info.hint || '');
  T.querySelector('.texp').textContent = footerNote;
  const tut = TUT.on; let dk = null; UI.strikers = info.strikers ? { polys: info.strikers, side: info.roller } : null; draw();
  if (tut) {
    $('#skip').classList.add('show');
    dk = dvKind(info); let intro = dvIntro(dk); if (info.explain && intro && intro.startsWith('short-')) intro = null;
    const keys = [...(intro ? [intro] : []), ...(info.explain ? info.explain.keys : [])];
    if (keys.length) { T.querySelector('.texp').textContent = dvText(keys); await dvSpeak(keys); }
  }
  if (mine && UI.speed === 'tap') { if (!tut) narrate('dice', true); await waitTap(w ? w[0] : n === 1 ? 'Roll the die' : 'Roll the dice'); } else await sleepMs(220);
  SFX('dice', { n });
  // Now spawn & throw the 3D dice INTO the empty tray with a staggered ~1.3s bounce & tumble!
  box.innerHTML = rolls.map((r, i) => use3D
    ? DICE3D.makeDieHTML(r, theme, info.tags && info.tags[i], info.faces ? info.faces[r - 1] : null)
    : `<div class="die${info.tags && info.tags[i] ? ' d-' + info.tags[i] : ''}">6</div>`).join('');
  const E = [...box.children];
  if (use3D) {
    E.forEach((d, i) => {
      const val = rolls[i];
      const cube = d.querySelector('.cube3d');
      const delay = Math.min(360, (i % 10) * 38);
      d.style.animationDelay = delay + 'ms';
      d.classList.add('throwing');
      if (cube) {
        cube.style.setProperty('--end-rot', DICE3D.FACE_ROT[val] || DICE3D.FACE_ROT[1]);
        cube.style.animationDelay = delay + 'ms';
        cube.classList.add('tumble-in');
      }
    });
    // Wait for the ~1.3s staggered throw, bounce & tumble animation to finish
    await sleepMs(1320);
    if (info.rerollMask && info.rerollMask.some(Boolean)) {
      E.forEach((d, i) => { if (info.rerollMask[i]) d.classList.add('reroll'); });
      await sleepMs(320);
    }
    E.forEach((d, i) => {
      d.classList.remove('throwing', 'tumble', 'roll');
      const val = rolls[i];
      const cube = d.querySelector('.cube3d');
      if (cube) {
        cube.classList.remove('tumble-in');
        cube.style.transform = DICE3D.FACE_ROT[val] || DICE3D.FACE_ROT[1];
      } else {
        const sp = d.querySelector('.die-special');
        if (sp) sp.textContent = info.faces ? info.faces[val - 1] : val;
      }
      if (info.faces && /[✸◎]/.test(info.faces[val - 1])) d.classList.add(info.faces[val - 1] === '✸' ? 'bad' : 'good');
      const ok = dieOK(info, val, i);
      if (ok === true) d.classList.add(info.good === 'saved' ? 'saved' : 'good');
      else if (ok === false) d.classList.add('bad');
      const tip = DICE3D.tooltipText(val, info, i);
      d.title = tip;
      d.onclick = (ev) => { ev.stopPropagation(); toast(tip); };
    });
    // Update dedicated color-legend header strip with exact per-color success counts!
    if (info.tags && info.tags.length) {
      thEl.innerHTML = `<div class="legend-strip">${DICE3D.renderColorChips(info, rolls, true)}</div>`;
    }
  } else {
    E.forEach((d) => { d.classList.add('roll'); d.style.animationDelay = -Math.random() * 300 + 'ms'; });
    const t0 = performance.now();
    while (performance.now() - t0 < 520) { E.forEach((d) => { const k = Math.floor(Math.random() * 6); d.textContent = info.faces ? info.faces[k] : 1 + k; }); await sleepMs(60); }
    E.forEach((d, i) => { d.classList.remove('roll'); d.textContent = info.faces ? info.faces[rolls[i] - 1] : rolls[i]; if (info.faces && /[✸◎]/.test(d.textContent)) d.classList.add(d.textContent === '✸' ? 'bad' : 'good'); const ok = dieOK(info, rolls[i], i); if (ok === true) d.classList.add(info.good === 'saved' ? 'saved' : 'good'); else if (ok === false) d.classList.add('bad'); });
  }
  let res = '';
  if (info.say) res = info.say(rolls);
  else if (info.keepHigh) { const hi = info.keepLow ? Math.min(...rolls) : Math.max(...rolls), k = rolls.indexOf(hi); E.forEach((e, i) => e.classList.add(i === k ? 'good' : 'bad')); res = info.move ? `${info.move} + ${hi} = ${info.move + hi}″${info.need ? ` of ${fmt(info.need)}` : ''}` : (info.keepLow ? 'Lower die: ' : 'Higher die: ') + hi; }
  else if (info.brk) { const n = rolls.reduce((a, b) => a + b, 0), { ld, diff } = info.brk, hold = n + diff <= ld || n === 2; res = `Rolled ${n} · ` + (n > ld && n !== 2 ? '<span class="bad">they run!</span>' : hold ? '<span class="ok">they give ground</span>' : '<span class="warn">they fall back</span>'); }
  else if (info.third) { const n = rolls.reduce((a, x) => a + Math.ceil(x / 2), 0) + (info.plus || 0); res = `D3: ${rolls.map((x) => Math.ceil(x / 2)).join(' + ')}${info.plus ? ` + ${info.plus} = ${n}` : ''}`; }
  else if (info.sum) { let drop = 0; if (info.dropHigh && n > 2) { drop = Math.max(...rolls); E[rolls.indexOf(drop)].classList.add('bad'); } const raw = rolls.reduce((a, b) => a + b, 0) - drop, tot = raw + (info.plus || 0); res = `Total ${tot}`; if (info.max != null) res += raw <= info.max ? ` · <span class="ok">passed</span>` : ` · <span class="bad">failed</span>`; if (info.max != null) res += ` <span class="muted small">(${info.max} or less)</span>`; if (info.min != null) res += tot >= info.min ? ` · <span class="ok">caught</span>` : ` · <span class="bad">not enough</span>`; }
  else if (info.need != null) { const k = rolls.filter((r, i) => dieOK(info, r, i)).length, g = GOODWORD[info.good] || ['success', 'successes', 'fail', 'fail']; res = info.good === 'saved' ? `${k} saved · <span class="bad">${n - k} get through</span>` : `${k} ${k === 1 ? g[0] : g[1]}`; }
  else if (/double 1/.test(info.step || '')) res = rolls.every((x) => x === 1) ? '<span class="ok">rallied!</span>' : '<span class="bad">they keep running</span>';
  T.querySelector('.tr').innerHTML = res; draw();
  // Keep dice sitting in the tray so players can clearly inspect every die & count!
  if (tut && dk) {
    const keys = dvResult(dk, rolls, info);
    if (keys.length) { T.querySelector('.texp').textContent = dvText(keys); await dvSpeak(keys); }
    await waitTap('Continue', '');
  } else if (UI.speed === 'tap') {
    await waitTap('Continue', '');
  } else {
    await sleepMs(UI.speed === 'auto' ? 2200 : 1200);
  }
  closeTray(); UI.strikers = null; draw();
}
function closeTray() { $('#tray').classList.remove('show'); $('#dock').classList.remove('hide'); }
async function onCombatResult(score, parts, names) { if (UI.leave || (UI.speed === 'fast' && !TUT.on)) return; const T = $('#tray'), me = UI.playerSide; T.classList.add('show'); $('#dock').classList.add('hide'); duelBars(); T.querySelector('.tt').classList.remove('hide'); T.querySelector('.tt').textContent = 'Who won the fight?'; T.querySelector('.ts').textContent = ''; T.querySelector('.th').textContent = ''; const short = (p) => p.map((x) => x.replace(/^./, (c) => c.toUpperCase())).join(', '); T.querySelector('.dice').innerHTML = `<div class="score">${[me, 1 - me].map((s) => `<div class="${score[s] > score[1 - s] ? 'win' : ''}"><small>${s === me ? 'You' : 'Enemy'}</small><div class="big">${score[s]}</div><small>${short(parts[s])}</small></div>`).join('')}</div>`; T.querySelector('.tr').innerHTML = score[0] === score[1] ? 'A draw. The fight goes on.' : score[me] > score[1 - me] ? `You win by ${score[me] - score[1 - me]}` : `The enemy wins by ${score[1 - me] - score[me]}`; T.querySelector('.texp').textContent = ''; if (TUT.on) { const k = dvScore(score, parts); T.querySelector('.texp').textContent = dvText(k); await dvSpeak(k); await waitTap('Continue', ''); } else if (UI.speed === 'tap') await waitTap('Continue', ''); else await sleepMs(1700); closeTray(); }
async function onCombatStart(c) { if (!TUT.on) return; const i = dvIntro('combat'); if (!i) return; const T = $('#tray'); T.classList.add('show'); $('#dock').classList.add('hide'); T.querySelector('.tt').classList.remove('hide'); T.querySelector('.tt').textContent = 'How close combat works'; for (const k of ['ts', 'th', 'dice', 'tr']) T.querySelector('.' + k).textContent = ''; T.querySelector('.texp').textContent = dvText([i]); await dvSpeak([i]); await waitTap('Continue', ''); closeTray(); }
function onScratch(u, n) { SFX('hurt', { u, n }); if (ANIM.on() && V3.act.scratch) V3.act.scratch(u, n); popNum(u, n); if (UI.duel) duelBars(); }
function onCasualties(u, polys, n) { SFX('hurt', { u, n }); ANIM.deaths(u, n); popNum(u, n); if (UI.duel) duelBars(); }
function focusOn() {}

// ---------- fights acted out: what the rules engine calls ----------
const gunny = (w) => /gun|pistol|jezzail|glaive|repeater|brace/i.test(w || '');
var ANIM = {
  on: () => V3.on && V3.act && V3.act.live(), async focus(us) { V3.skipping = false; if (!this.on()) return; V3.fight = new Set(us.map((u) => u.uid)); $('#app').classList.add('fighting'); V3.dirty(); clearTimeout(SND.warT); music('war'); await V3.act.focus(us); }, async unfocus() { clearTimeout(SND.warT); SND.warT = setTimeout(() => { if (SND.scene === 'war') music('calm'); }, 6000); UI.duel = null; closeTray(); V3.fight = null; $('#app').classList.remove('fighting'); if (this.on()) await V3.act.unfocus(); },
  duel(a, b) { UI.duel = { a, b }; }, async scene(g) { if (this.on() && V3.fight) await V3.act.scene(!!g.duel, [...V3.fight].map(unitById).filter(Boolean)); }, async strike(g, hits) { if (this.on()) { V3.act.setVictims(V3.act.front(g.u, g.target)); await V3.act.strike(g.u, g.target, g.polys, hits, g.n, { charge: g.u.st.charged && !g.u.st.shook, duel: g.duel ? [g.duelMe, g.duel] : null }); g.u.st.shook = true; } }, async wound(g, n) { if (this.on()) await V3.act.wound(g.target, g.u, n, g.duel); }, async save(g, ok) { if (this.on()) await V3.act.save(g.target, g.u, ok, g.duel); },
  async duelStart(a, b) { if (UI.speed !== 'fast') title('Duel', `${a.name} against ${b.name}`, 1700); if (this.on()) await V3.act.duel(a, b); }, async raise(u, t, n) { if (this.on()) await V3.act.raise(u, t, n); else draw(); },
  async after(res) { if (this.on() && res && res.slain) await V3.act.wait(1.3); }, async volley(sh, tg, n, wk) { if (this.on() && alive(sh) && alive(tg)) await V3.act.volley(sh, tg, n, gunny(wk) ? 'gun' : /throw/.test(wk || '') ? 'throw' : 'bow'); else SFX('volley', { n: modelCount(sh), gun: gunny(wk) }); }, async watch(a, b) { if (this.on()) await V3.act.watch(a, b); }, async machine(u, t, o) { if (this.on() && alive(u)) await V3.act.machine(u, t, o); else SFX(o.k === 'multi' ? 'gun' : o.k === 'bolt' ? 'bow' : 'cannon', {}); }, async misfire(u, r, powder) { if (this.on()) await V3.act.misfire(u, r, powder); else SFX('fizzle', {}); }, async fall(u, t) { if (this.on()) await V3.act.fall(u, t); }, async overview(us) { if (this.on()) await V3.act.overview(us); }, async caster(u) { if (this.on()) await V3.act.caster(u); }, async chase(a, b) { if (this.on()) await V3.act.chase(a, b); }, async charge(a, b) { if (this.on()) await V3.act.charge(a, b); else draw(); }, async spell(c, t, o) { if (this.on() && t && alive(t)) await V3.act.spell(c && c.uid && alive(c) ? c : null, t, o || {}); }, async burst(at, r, col) { if (this.on()) await V3.act.blast(at, r, col); else SFX('explode', {}); }, async vortex(u, v, from) { if (this.on()) await V3.act.vortex(u && u.uid && alive(u) ? u : null, v, from); else draw(); }, async jump(u) { if (this.on()) await V3.act.jump(u); else draw(); },
  deaths(u, n) { if (V3.ready && V3.act) V3.act.deaths(u, n); }, async settle(m) { if (this.on()) await V3.act.settle(m); else draw(); }, cheer(u) { if (this.on() && u && alive(u)) V3.act.cheer(u); }, impact(a, d) { if (this.on()) V3.act.impact(a, d); }, async wait(s) { if (this.on()) await V3.act.wait(s); } };
