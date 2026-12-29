// ===== What changes a unit for a while: spells and abilities =====
// u.fx: plain records, so that a battle can be saved. { k: key, n: name, by: the caster's unit, cn: his name, side, until, turn, cv, m: numbers, r: abilities }
//   until: 'eot' end of this turn, 'sot' the caster's next turn, 'rip' while the wizard keeps it going, 'end' the whole battle
//   m: ws bs s t i a ld m ap · arm (+2: armour two worse) · dodge (+1: enemies are −1 to hit it) · aim (−1 to hit) · ward, wardN (not against magic), regen (the save needed) · fly · cr · flags
const BESTLOW = { ward: 1, wardN: 1, regen: 1 };
const fxm = (u, k) => (u.fxc && u.fxc[k]) || 0;
function fxCalc(u) {
  const c = {}, R = []; for (const e of u.fx || []) { for (const k in e.m || {}) { const v = e.m[k]; c[k] = BESTLOW[k] ? Math.min(c[k] || 9, v) : k === 'fly' ? Math.max(c[k] || 0, v) : (c[k] || 0) + v; } if (e.r) R.push(...e.r); }
  u.fxc = u.fx && u.fx.length ? c : null; u.fxR = R.length ? R : null; for (const k of [u.kit, ...u.chars.map((x) => x.kit)]) if (k) k.am = c.arm || 0;
}
function fxAdd(u, e) { u.fx = (u.fx || []).filter((x) => x.k !== e.k); u.fx.push({ turn: G.turnNo, side: u.side, until: 'eot', ...e }); fxCalc(u); }
function fxDrop(u, test, quiet) { if (!u.fx || !u.fx.length) return 0; const out = u.fx.filter(test); if (!out.length) return 0; u.fx = u.fx.filter((x) => !out.includes(x)); fxCalc(u); if (!quiet) for (const e of out) if (e.until === 'rip') log(`  ${e.n} on ${u.name} fades.`); return out.length; }
const fxHas = (u, k) => !!(u.fx && u.fx.some((e) => e.k === k));
// what runs out when a new turn starts
function fxTick(side) { for (const u of G.units) fxDrop(u, (e) => (e.turn < G.turnNo && e.until === 'eot') || (e.until === 'sot' && e.side === side && e.turn < G.turnNo), true); }
const casterOf = (e) => { const u = unitById(e.by); return u && alive(u) ? u.chars.find((c) => c.name === e.cn && c.wizard) || null : null; };
// spells that need their wizard stop when he is gone
function fxHeld() { for (const u of G.units) fxDrop(u, (e) => e.until === 'rip' && !casterOf(e)); if (G.vort && G.vort.length) { const L = G.vort.filter((v) => !casterOf(v)); if (L.length) { G.vort = G.vort.filter((v) => casterOf(v)); for (const v of L) log(`  ${v.n} fades: its wizard is gone.`); } } }

// ---------- abilities, quickly ----------
const LOW = new WeakMap(); const lowOf = (a) => { let x = LOW.get(a); if (!x || x.length !== a.length) LOW.set(a, (x = a.map((r) => r.toLowerCase()))); return x; };
function hasRule(u, name) { const n = name.toLowerCase(); for (const r of lowOf(u.rules)) if (r.startsWith(n)) return true; if (u.fxR) for (const r of u.fxR) if (r.toLowerCase().startsWith(n)) return true; return false; }
const rulesNow = (u) => (u.fxR ? u.rules.concat(u.fxR) : u.rules);
const has = (rules, name) => { const n = name.toLowerCase(); return lowOf(rules).some((r) => r.startsWith(n)); };
const anyRule = (u, name) => hasRule(u, name) || u.chars.some((c) => has(c.rules, name)); // the unit or a character in it
const charWith = (u, name) => u.chars.find((c) => has(c.rules, name)) || null;
// a character's own numbers with combined split-profile T/W (TOW 1.5) and any temporary gifts
function profOf(c) {
  const base = c.combinedProf ? { ...c.prof, t: c.combinedProf.t, w: c.maxW || c.combinedProf.w } : c.prof;
  if (!c.gifts || !c.gifts.length) return base;
  const p = { ...base };
  for (const g of c.gifts) if (p[g.k] != null) p[g.k] = clamp(p[g.k] + g.n, 1, 10);
  return p;
}
const give = (c, k, n, until = 'end') => { (c.gifts = c.gifts || []).push({ k, n, until, turn: G.turnNo }); };
const single = (kit) => ccWeapon(kit) === 'hand' && !(kit.ranged || []).includes('brace'); // fights with one ordinary hand weapon

// ---------- magical or not ----------
const MAGICAL = /^(Magical Attacks|Daemonic$|Daemonic )/i;
const magicRules = (rules) => rules.some((r) => MAGICAL.test(r));
const isMagic = (u, rules, kit) => magicRules(rules) || u.chars.some((c) => has(c.rules, 'Aura of the Lady')) || (!!kit && single(kit) && rules.some((r) => /^(Ensorcelled|Warpstone) Weapons/i.test(r)));

// ---------- who hates whom ----------
const HATED = { 'high elves': 'high-elf-realms', 'dark elves': 'dark-elves', 'wood elves': 'wood-elf-realms', dwarfs: 'dwarfen-mountain-holds', 'orcs & goblins': 'orc-and-goblin-tribes', skaven: 'skaven', lizardmen: 'lizardmen', beastmen: 'beastmen-brayherds' };
function hates(rules, t, foeIsHero) { let h = !!foeIsHero && has(rules, 'Ancestral Grudge'); for (const r of rules) { if (h) break; const m = r.match(/^Hatred(?:\s*\(([^)]*)\))?/i); if (!m) continue; const w = (m[1] || 'all enemies').toLowerCase(); if (/all enem/.test(w)) h = true; else if (/enemy characters/.test(w)) h = h || !!foeIsHero; else if (HATED[w]) h = h || t.army === HATED[w]; else { const g = w.match(/khorne|nurgle|slaanesh|tzeentch/); if (g) h = h || rulesNow(t).some((x) => /daemons? of|mark of/i.test(x) && x.toLowerCase().includes(g[0])); } if (h) break; } if (!h) { const g = godOf(rules); h = !!g && godOf(rulesNow(t)) === GODHATE[g]; } return h; }
const GODHATE = { Khorne: 'Slaanesh', Nurgle: 'Tzeentch', Slaanesh: 'Khorne', Tzeentch: 'Nurgle' };
const godOf = (rules) => { for (const g in GODHATE) if (rules.some((r) => new RegExp('^Daemons? of ' + g, 'i').test(r))) return g; return null; };

// ---------- saves (strict TOW 1.5.1) ----------
function saveTarget(defKit, troopTT, ap, inCombat, rules, parryOk) {
  const TR = TROOP[troopTT];
  const isSplitHeavy = !!(TR && (TR.chariot || ['MCr', 'Be'].includes(troopTT)));
  const ah = rules.find((r) => /^Armoured Hide/i.test(r));
  const ahVal = ah ? +(ah.match(/\((\d)\)/) || [0, 1])[1] : 0;
  let av = defKit.armour;
  if (defKit.shield) av -= 1;
  if (isSplitHeavy) {
    // TOW 1.5: Ridden Monsters & Chariots choose the BETTER of rider armour vs mount armour (NO Armoured Hide stacking)
    if (ahVal) av = Math.min(av, 7 - ahVal);
  } else {
    if (defKit.barding) av -= 1;
    if (ahVal) av -= ahVal;
  }
  // TOW 1.5.1 Parry: Hand Weapon + Shield ONLY (NOT spears, halberds, lances, whips, or two-handed weapons)
  const hwOnly = !defKit.cc || defKit.cc.length === 0 || defKit.cc.every((w) => w === 'hand');
  if (inCombat && parryOk && defKit.shield && TR && TR.rules.includes('Parry') && hwOnly) av = av <= 3 ? av : Math.max(3, av - 1);
  if (!inCombat && !G.hitM && av > 2 && has(rules, 'Lion Cloak')) av--;
  av = Math.max(2, av + (defKit.am || 0)); // universal TOW 1.5 max armour cap is 2+
  return av - ap; // ap is zero or less
}
const near3 = (u, name, d) => G.units.some((v) => v !== u && alive(v) && hasRule(v, name) && unitDist(u, v) <= d);
// the best ward save against this wound, or 0
function wardOf(u, rules, o = {}) {
  let w = 0; const S = G.hitS || 0, mg = o.magic != null ? o.magic : !!G.hitM, fl = !!o.flaming, add = (v) => { if (v && (!w || v < w)) w = v; };
  for (const r of rules) { let m; if ((m = r.match(/^Ward \((\d)\+\)/i)) || (m = r.match(/^Chaos Armour \((\d)\+\)/i))) add(+m[1]); else if (/^Daemonic$/i.test(r)) { if (!mg) add(5); } else if (/^Talismanic Tattoos/i.test(r)) add(6); else if (/^(Runes of Protection|Witness to Destiny)/i.test(r)) { if (!mg) add(6); } else if (/^(Blessings of Asuryan|Blackshard Armour)/i.test(r)) { if (fl) add(5); } else if (/^Fire & Chaos/i.test(r)) { if (mg || fl) add(5); } }
  add(blessedWard(u, S)); add(fxm(u, 'ward')); if (!mg) add(fxm(u, 'wardN')); if (w && G.units.some((v) => v !== u && hasRule(v, 'Warpfire Aura')) && near3(u, 'Warpfire Aura', 3)) w = 0; return w;
}
// the best regeneration save, or 0. Fire only stops those who burn easily; magic goes through things of the warp
function regenOf(u, rules, o = {}) { if (o.noRegen) return 0; const mg = o.magic != null ? o.magic : !!G.hitM; if ((o.flaming && has(rules, 'Flammable')) || (mg && has(rules, 'Daemonic'))) return 0; const r = rules.find((x) => /^Regeneration/i.test(x)); let v = r ? +(r.match(/(\d)\+/) || [0, 0])[1] : 0; const f = fxm(u, 'regen'); if (f && (!v || f < v)) v = f; return v; }

// ---------- wounds ----------
function markGone(u, c) { if (c.general) G.sides[u.side].generalDead = true; if (c.bsb) G.sides[u.side].bsbDead = true; }
const killers = (u, c) => { if (c && has(c.rules, 'Curse of the Necropolis') && G.striker && alive(G.striker) && G.striker.side !== u.side) (G.curse = G.curse || []).push(G.striker); }; // the priest-kings of the dead do not fall unavenged
async function applyWounds(u, n, flaming, opts = {}) {
  let slain = 0, wounds = 0; const o = { flaming, magic: opts.raw ? false : !!G.hitM, noRegen: opts.noRegen || opts.raw }, rfW = u.bodyProf ? u.bodyProf.w : (u.prof.w || 1); if (modelCount(u) > 0) u.lastFp = fpOf(u); const R = u.rf > 0 || !u.chars[0] ? rulesNow(u) : u.chars[0].rules;
  if (n > 0 && !opts.raw && !o.magic && hasRule(u, 'Ethereal')) { log(`  ${u.name} cannot be hurt by ordinary weapons.`, 'ok'); return { slain: 0, wounds: 0 }; }
  const ward = opts.raw ? 0 : wardOf(u, R, o), slotsBefore = modelCount(u) > 0 ? modelSlots(u) : [];
  if (ward && n > 0) { const wr = await rollShow(n, { title: `${u.name} ward saves`, step: `${ward}+ ignores the wound`, need: ward, roller: u.side, good: 'saved' }); const s = wr.filter((r) => r >= ward).length; if (s) log(`  Ward save ${ward}+ ${dstr(wr)}: ${s} wound(s) saved`, 'ok'); n -= s; }
  const regenV = regenOf(u, R, o); let regenSaved = 0; if (regenV && n > 0) { const rr = await rollShow(n, { title: `${u.name} regeneration`, step: `${regenV}+ recovers the wound (still counts for combat result)`, need: regenV, roller: u.side, good: 'saved' }); regenSaved = rr.filter((r) => r >= regenV).length; if (regenSaved) log(`  Regeneration ${regenV}+ ${dstr(rr)}: ${regenSaved} wound(s) recovered (still count for combat result)`, 'ok'); }
  wounds += regenSaved; n -= regenSaved;
  if (flaming && n > 0 && !opts.raw && has(R, 'Dry as Dust')) { const r = await rollShow(n, { title: `${u.name}: dry as dust`, step: 'Fire: on a 4+ one more Wound', need: 4, roller: 1 - u.side, good: 'wound' }), k = r.filter((x) => x >= 4).length; if (k) { log(`  Dry as Dust ${dstr(r)}: ${k} more Wound${k === 1 ? '' : 's'}.`, 'bad'); n += k; } }
  if (n > 0 && !opts.raw && u.handlers > 0 && hasRule(u, 'Monster Handlers')) { const r = await rollShow(n, { title: `${u.name}: who is hit?`, step: '5 or 6: a handler instead of the monster', roller: 1 - u.side }); let k = Math.min(u.handlers, r.filter((x) => x >= 5).length); if (k) { u.handlers -= k; n -= k; wounds += k; log(`  ${k} handler${k === 1 ? ' is' : 's are'} hit instead of the monster ${dstr(r)}.`); } }
  for (let i = 0; i < n; i++) {
    if (modelCount(u) - (opts.skip ? 1 : 0) < 1) break; wounds++;
    if (u.rf > 0) { u.rfDmg++; if (u.rfDmg >= rfW) { u.rf--; u.rfDmg = 0; slain++; if (u.rf === 0) { u.std = false; u.mus = false; } } }
    else if (u.champ && !(opts.skip && opts.skip.kind === 'champ')) { u.champDmg++; if (u.champDmg >= (u.champProf ? u.champProf.w || 1 : 1)) { u.champ = false; slain++; } }
    else if (u.chars.some((x) => !opts.skip || opts.skip.c !== x)) { const c = u.chars.find((x) => !opts.skip || opts.skip.c !== x); c.w--; if (c.w <= 0) { u.chars.splice(u.chars.indexOf(c), 1); slain++; log(`  ${c.name} is slain!`, 'bad'); markGone(u, c); killers(u, c); } }
  }
  if (slain && typeof onCasualties === 'function') onCasualties(u, slotsBefore.slice(-slain).map((s) => s.poly), slain);
  if (!slain && wounds > regenSaved && modelCount(u) === 1 && typeof onScratch === 'function') onScratch(u, wounds - regenSaved);
  if (modelCount(u) === 0) destroyUnit(u, 'destroyed'); return { slain, wounds };
}
// one character takes hits of his own: a miscast, a curse, a blast right on top of him
async function charHits(u, c, n, S, ap, o = {}) {
  if (!n || !u.chars.includes(c)) return 0; G.hitS = S; const m0 = G.hitM; G.hitM = o.magic !== false; const T = Math.max(1, (profOf(c).t || 3) + fxm(u, 't')), need = toWound(S, T), T0 = o.title || `${c.name} is hit`; const wr = need ? await rollShow(n, { title: T0, step: `To wound ${c.name}`, need, roller: 1 - u.side, good: 'wound', hint: `Strength ${S} vs Toughness ${T}: wounds on ${need}+` }) : []; let w = wr.filter((x) => x !== 1 && x >= need).length;
  if (w && !o.noArmour) { const sv = saveTarget(c.kit, u.tt, ap, false, c.rules, false); if (sv <= 6) { const r = await rollShow(w, { title: `${c.name}: armour save`, step: '', need: sv, roller: u.side, good: 'saved' }); w = r.filter((x) => x === 1 || x < sv).length; } }
  if (w && o.mw) w = sum((await many(o.mw, w, { title: T0, roller: 1 - u.side })).map((x) => Math.min(x, profOf(c).w || 1))); const wd = w ? wardOf(u, c.rules, { flaming: o.flaming, magic: G.hitM }) : 0; if (wd) { const r = await rollShow(w, { title: `${c.name}: ward save`, step: `${wd}+ ignores the wound`, need: wd, roller: u.side, good: 'saved' }); w = r.filter((x) => x < wd).length; }
  const rg = w ? regenOf(u, c.rules, { flaming: o.flaming, magic: G.hitM, noRegen: o.noRegen }) : 0; if (rg) { const r = await rollShow(w, { title: `${c.name}: regeneration`, step: `${rg}+ recovers the wound`, need: rg, roller: u.side, good: 'saved' }); w = r.filter((x) => x < rg).length; } G.hitM = m0;
  if (!w) { log(`  ${c.name} is unhurt ${dstr(wr)}.`); return 0; } return hurtChar(u, c, w);
}
function hurtChar(u, c, w) { const k = Math.min(w, c.w); c.w -= k; log(`  ${c.name} loses ${k} Wound${k === 1 ? '' : 's'}.`, 'bad'); if (c.w <= 0) { u.lastFp = fpOf(u); const s = modelSlots(u).find((x) => x.who.kind === 'char' && u.chars[x.who.i] === c); u.chars.splice(u.chars.indexOf(c), 1); markGone(u, c); killers(u, c); log(`  ${c.name} is slain!`, 'bad'); if (typeof onCasualties === 'function') onCasualties(u, s ? [s.poly] : [], 1); if (modelCount(u) === 0) destroyUnit(u, 'destroyed'); fxHeld(); } return k; }
async function duelWounds(o, n, flaming, opts = {}) {
  const u = o.u, c = o.c, rs = c ? c.rules.concat(u.fxR || [], u.rules.filter((r) => /^Ward/i.test(r))) : rulesNow(u), X = { flaming, magic: !!G.hitM, noRegen: opts.noRegen }, ward = wardOf(u, rs, X), regen = regenOf(u, rs, X);
  if (ward && n) { const r = await rollShow(n, { title: `${o.name}: ward save`, step: `${ward}+ ignores the wound`, need: ward, roller: u.side, good: 'saved' }); n -= r.filter((x) => x >= ward).length; } let back = 0; if (regen && n) { const r = await rollShow(n, { title: `${o.name}: regeneration`, step: `${regen}+ recovers the wound`, need: regen, roller: u.side, good: 'saved' }); back = r.filter((x) => x >= regen).length; n -= back; }
  const left = c ? c.w : (o.prof.w || 1) - u.champDmg, lost = Math.min(n, left), over = Math.min(5, n - lost); let slain = 0; u.lastFp = fpOf(u); if (c) c.w -= lost; else u.champDmg += lost;
  if (lost >= left) { slain = 1; const s = modelSlots(u).find((x) => (c ? x.who.kind === 'char' && u.chars[x.who.i] === c : x.who.kind === 'champ')); if (c) { u.chars.splice(u.chars.indexOf(c), 1); markGone(u, c); killers(u, c); } else { u.champ = false; u.champDmg = 0; } log(`  ${o.name} is slain in the duel!${over ? ` Overkill +${over}.` : ''}`, 'bad'); if (typeof onCasualties === 'function') onCasualties(u, s ? [s.poly] : [], 1); if (modelCount(u) === 0) destroyUnit(u, 'destroyed'); }
  return { slain, wounds: lost + back, over: slain ? over : 0 };
}

// ---------- Leadership ----------
const gloomLd = (u) => (G.vort || []).some((v) => v.ld && v.side !== u.side && polyDist(polyOf(u), vortPoly(v)) <= v.ld); // the cold of a spiritual vortex
function effectiveLd(u, opts = {}) {
  let l = Ld(u); if (hasRule(u, 'Warband') && !u.st.fleeing && !opts.noWarband) l = Math.min(10, l + rankBonus(u)); const cold = gloomLd(u), tree = hasRule(u, 'Tree Spirit'), gen = cold || fxm(u, 'noGen') || hasRule(u, 'Levies') ? null : generalOf(u.side);
  if (gen && gen.unit !== u && !gen.unit.st.fleeing && (!tree || hasRule(gen.unit, 'Tree Spirit')) && unitDist(gen.unit, u) <= 12) l = Math.max(l, profOf(gen.char).ld);
  if (hasRule(u, 'Peasantry')) for (const v of liveUnits(u.side)) if (v !== u && !v.st.fleeing && vowed(v) && unitDist(v, u) <= 6) l = Math.max(l, Ld(v)); return Math.max(2, l + fxm(u, 'ld') - (cold ? 1 : 0));
}
// a Leadership test: 2D6, equal or less passes. Many abilities allow one second try
async function ldTest(u, target, label, reroll = false, why = '') {
  const panic = /panic/i.test(label), scare = /fear|terror/i.test(label), cb = hasRule(u, 'Cold Blooded') && (panic || scare), bs = bsbOf(u); let again = reroll ? 'One more try' : ''; if (bs && (/panic|rally/i.test(label) || bs.royal)) again = 'The battle standard allows a re-roll'; // Hold Your Ground: failed Panic and Rally tests; Undead banners: any failed Leadership test
  if (!again && hasRule(u, 'Veteran')) again = 'Veteran: one more try'; if (!again && (panic || scare) && anyRule(u, 'Mark of Chaos Undivided')) again = 'The mark of the dark gods: one more try'; if (!again && /impetuous/i.test(label) && liveUnits(u.side).some((v) => hasRule(v, 'Quell Impetuosity') && !v.st.fleeing && unitDist(u, v) <= 6)) again = 'The Black Orcs knock heads together: one more try'; if (!again && /restraint|redirect|reform/i.test(label) && anyRule(u, 'Harmony of Stone & Steel')) again = 'Harmony: one more try';
  if (!again && panic) { if ((why === 'heavy' || why === 'fled') && hasRule(u, 'Valour of Ages')) again = 'Valour of Ages: one more try'; else if ((why === 'dead' || why === 'fled') && anyRule(u, 'Will of the Dragons')) again = 'Will of the Dragons: one more try'; else { const L = liveUnits(u.side).filter((v) => !v.st.fleeing && (hasRule(v, 'Venerable') || (hasRule(u, 'Levies') && hasRule(v, 'Quell Panic'))) && unitDist(u, v) <= 6); if (L.length) again = `${nameS(L[0])} steady them: one more try`; } }
  const cut = (r) => (cb ? r.slice().sort((a, b) => a - b).slice(0, 2) : r), go = async (step) => cut(await rollShow(cb ? 3 : 2, { title: `${u.name}: ${label}`, step, sum: true, max: target, dropHigh: cb, roller: u.side, good: 'pass' })); let r = await go(`2D6 must be ${target} or less`), ok = sum(r) <= target, txt = `${u.name} ${label}${cb ? ' (Cold Blooded: 3 dice, highest dropped)' : ''}: 2D6 ${dstr(r)}=${sum(r)} vs Ld ${target}`;
  if (!ok && again) { const r2 = await go(again); txt += ` → second try (${again.split(':')[0].replace('The battle standard allows a re-roll', 'battle standard')}) ${dstr(r2)}=${sum(r2)}`; r = r2; ok = sum(r2) <= target; } log(txt + (ok ? ' PASSED' : ' FAILED'), ok ? 'ok' : 'bad'); return { ok, r };
}
// ---------- panic ----------
const panicExempt = (v, src) => hasRule(v, 'Ignore Panic') || (hasRule(src, 'Levies') && !hasRule(v, 'Levies')) || hasRule(src, 'Largely Insignificant') || (hasRule(src, 'Peasantry') && vowed(v)) || (hasRule(v, 'Ignore Goblin Panic') && /goblin|snotling/i.test(src.name));
async function panicTest(v, label, fromU, why = '') {
  v.st.panicked = true; const h = charWith(v, 'Hold the Line!'); if (h) { log(`  ${h.name} shouts "Hold the line!" and ${nameS(v)} do not even think of running.`, 'ok'); return; } const r = await ldTest(v, effectiveLd(v), label, false, why); if (r.ok) return; if (modelCount(v) > v.startModels / 2) await fallBack(v, fromU); else await makeFlee(v, fromU);
}
async function panicNearby(src, what) {
  if (unitStartUS(src) < 5) return; const sp = poly(alive(src) ? fpOf(src) : src.lastFp || fpOf(src)); for (const v of liveUnits(src.side)) { if (v === src || v.st.fleeing || isEngaged(v) || hasRule(v, 'Immune to Psychology') || v.st.panicked || panicExempt(v, src)) continue; if (polyDist(polyOf(v), sp) <= 6) await panicTest(v, `Panic test (${nameS(src)} ${what} nearby)`, nearestEnemy(v), /destroyed/.test(what) ? 'dead' : 'near'); }
}
// ===== Cannons, war machines and monsters =====
// Dice, templates and tables follow the published war machine rules, version 1.5.
Object.assign(WEAPONS, {
  cannon:      { name: 'Cannon', mode: 'ball', range: 48, rs: 8, ap: -2, bane: 2, mw: 'D3' },
  mortar:      { name: 'Mortar', mode: 'stone', min: 12, range: 48, rs: 2, rs2: 6, ap: -1, ap2: -3, r: 2.5, mw: 'D3' },
  steamcannon: { name: 'Steam cannon', mode: 'ball', range: 24, rs: 8, ap: -2, bane: 2, mw: 'D3', free: true },
  greatcannon: { name: 'Great cannon', mode: 'ball', range: 60, rs: 10, ap: -3, bane: 2, mw: 'D3+1' },
  grandcannon: { name: 'Grand cannon', mode: 'ball', range: 48, rs: 10, ap: -3, bane: 3, mw: 'D3+1', quake: true },
  warpcannon:  { name: 'Warp lightning cannon', mode: 'zap', range: 48, rs: '2 to 10', ap: -3 },
  skycannon:   { name: 'Cannon of the Sky-titans', mode: 'ball', range: 36, rs: 10, ap: -3, bane: 2, mw: 'D3+1', free: true, scatter: true, fail: 'sky' },
  organgun:    { name: 'Organ gun', mode: 'multi', range: 30, rs: 5, ap: -1, bane: 2 },
  helblaster:  { name: 'Helblaster', mode: 'multi', range: 24, rs: 5, ap: -1, bane: 2, barrels: 3 },
  helstorm:    { name: 'Helstorm Rocket Battery', mode: 'stone', min: 12, range: 48, rs: 3, rs2: 6, ap: -1, ap2: -3, r: 2.5, mw: 'D3', flaming: true },
  bombard:     { name: 'Bombard', mode: 'ball', range: 48, rs: 8, ap: -3, bane: 2, mw: 'D3' },
  anvil:       { name: 'Rune of Wrath & Ruin', mode: 'zap', range: 24, rs: '4 to 6', ap: -2, magic: true, free: true },
  stonethrower:{ name: 'Stone thrower', mode: 'stone', min: 12, range: 60, rs: 4, rs2: 8, ap: -1, ap2: -3, r: 1.5, mw: 'D3+1' },
  trebuchet:   { name: 'Field trebuchet', mode: 'stone', min: 12, range: 72, rs: 5, rs2: 10, ap: -1, ap2: -4, r: 1.5, mw: 'D3+1' },
  skullthrower:{ name: 'Screaming skull catapult', mode: 'stone', min: 12, range: 60, rs: 4, rs2: 8, ap: -1, ap2: -3, r: 1.5, mw: 'D3+1', flaming: true, magic: true, scream: true, skull: true },
  doomfire:    { name: 'Doomfire', mode: 'stone', min: 12, range: 60, rs: 5, rs2: 10, ap: -2, ap2: -5, r: 1.5, mw: 'D3', scream: true, blaze: true, free: true, fail: 'hell' },
  hurl:        { name: 'Hurled rock', mode: 'stone', min: 12, range: 36, rs: 4, rs2: 8, ap: -1, ap2: -3, r: 1.5, mw: 'D3+1', free: true, fail: 'self' },
  boltthrower: { name: 'Bolt thrower', mode: 'bolt', range: 48, rs: 6, ap: -3, mw: '2' },
  rboltthrower:{ name: 'Repeater bolt thrower', mode: 'bolt', range: 48, rs: 6, ap: -3, mw: '2', rapid: { n: 5, dice: 'D3+3', rs: 4, ap: -1, bane: 1 } },
  firethrower: { name: 'Fire thrower', mode: 'flame', range: 12, rs: 5, ap: -1, flaming: true },
  breath:      { name: 'Fiery breath', mode: 'flame', range: 8, rs: 4, ap: -1, flaming: true, breath: true, free: true },
  hydrabreath: { name: 'Fiery breath', mode: 'flame', range: 8, rs: 'its Wounds left', ap: -1, flaming: true, breath: true, free: true },
  warpbreath:  { name: 'Warpfire blast', mode: 'stone', min: 6, range: 24, rs: 4, rs2: 8, ap: -1, ap2: -3, r: 1.5, mw: 'D3+1', flaming: true, magic: true, blaze: true, free: true, fail: 'self' },
  dirge:       { name: 'Wailing dirge', mode: 'dirge', range: 8, breath: true, free: true },
  roots:       { name: 'Strangleroots', range: 12, rs: 'S', ap: -1, shots: 4, dice: 'D6+1', free: true },
  giantbow:    { name: 'Giant bow', range: 36, rs: 5, ap: -2, crewOne: true, mw: 'D3', venom: true },
  jezzail:     { name: 'Warplock jezzail', range: 36, rs: 6, ap: -3, heavy: true, magic: true, burst: true },
  crane:       { name: 'Crane gun', range: 36, rs: 6, ap: -2, bane: 2, heavy: true },
  ironhail:    { name: 'Iron hail gun', range: 12, rs: 3, ap: -1, quick: true, shots: 2, dice: 'D3', steady: true },
  leadbelch:   { name: 'Leadbelcher gun', range: 24, rs: 5, ap: -2, bane: 1, mw: '2', near: { range: 18, rs: 3, ap: 0, bane: 1, many: 'D3' } },
  fireglaive:  { name: 'Fireglaive', range: 18, rs: 4, ap: -1, bane: 1 },
  asraibow:    { name: 'Asrai longbow', range: 32, rs: 'S', ap: 0, bane: 1, volley: true },
  pinkflames:  { name: 'Flames of Tzeentch', range: 18, rs: 3, ap: 0, shots: 2, quick: true, flaming: true, magic: true },
  // blades and spears of one army
  dreadhalberd:{ name: 'Dread halberd', cc: true, s: 1, ap: -1, apChargedTarget: -2, bane: 1, twoHands: true, extraRank: true, noSupportOnCharge: true },
  ceremonial:  { name: 'Ceremonial halberd', cc: true, s: 1, ap: -1, bane: 1, twoHands: true, extraRank: true, noSupportOnCharge: true, magic: true },
  rangerglaive:{ name: 'Ranger’s glaive', cc: true, s: 2, ap: -2, twoHands: true },
  lionblade:   { name: 'Chracian great blade', cc: true, s: 2, ap: -3, twoHands: true, strikeLast: true },
  cathlance:   { name: 'Cathayan lance', cc: true, sCharge: 1, apCharge: -1, bane: 1, extraRank: true },
  hellblade:   { name: 'Hellblade', cc: true, ap: -1 },
  plaguesword: { name: 'Plaguesword', cc: true, bane: 1, rot: true },
  celestial:   { name: 'Celestial blade', cc: true, s: 1, ap: -1 },
  // teeth, claws and horns
  claws:       { name: 'Wicked claws', cc: true, ap: -2 },
  piercing:    { name: 'Piercing claws', cc: true, ap: -1, bane: 2, extraA: 1, twoHands: true },
  talons:      { name: 'Filth-encrusted talons', cc: true, ap: -1, bane: 1, venom: true },
  warpclaws:   { name: 'Warpstone claws', cc: true, ap: -1, bane: 1, magic: true },
  fangs:       { name: 'Claws and fangs', cc: true, unverified: true },
  horns:       { name: 'Great horns', cc: true, ap: -3 },
  limbs:       { name: 'Oaken fists', cc: true, ap: -2 },
  greatblade:  { name: 'Great blade', cc: true, ap: -2, bane: 1, twoHands: true },
  serrated:    { name: 'Serrated maw', cc: true, ap: 0, bane: 2, mw: '2' },
  rancid:      { name: 'Rancid maw', cc: true, ap: -2, bane: 1, mw: '2' },
});
const BIGKIT = [[/steam cannon/, 'steamcannon'], [/\bmortar\b/, 'mortar'], [/great cannon/, 'greatcannon'], [/grand cannon/, 'grandcannon'], [/warp lightning cannon/, 'warpcannon'], [/sky-titans/, 'skycannon'], [/helblaster/, 'helblaster'], [/helst(o?r|ro)m/, 'helstorm'], [/bombard/, 'bombard'], [/rune of wrath/, 'anvil'], [/organ gun/, 'organgun'], [/field trebuchet/, 'trebuchet'], [/screaming skull catapult/, 'skullthrower'], [/doomfire/, 'doomfire'], [/hurl attack/, 'hurl'], [/repeater bolt thrower/, 'rboltthrower'], [/bolt thrower/, 'boltthrower'], [/stone thrower/, 'stonethrower'], [/fire thrower/, 'firethrower'], [/warpfire blast/, 'warpbreath'], [/maws.*fiery breath/, 'hydrabreath'], [/fiery breath/, 'breath'], [/strangleroots/, 'roots'], [/giant bow/, 'giantbow'], [/rancid maw/, 'dirge'], [/^cannon\b/, 'cannon']];
const BIGCLAW = [[/great horns/, 'horns'], [/oaken fists/, 'limbs'], [/chracian great blade/, 'lionblade'], [/great blade/, 'greatblade'], [/piercing claws/, 'piercing'], [/warpstone claws/, 'warpclaws'], [/filth-encrusted/, 'talons'], [/wicked claws/, 'claws'], [/hand weapons? \(claws/, 'fangs'], [/claws|talons/, 'claws']];
// weapons that only one army carries: [what the list says, the key, the ordinary weapon it replaces]
const OWNGEAR = [[/dread halberd/, 'dreadhalberd', 'halberd'], [/ceremonial halberd/, 'ceremonial', 'halberd'], [/ranger's glaive/, 'rangerglaive', 'halberd'], [/cathayan lance/, 'cathlance', 'lance'], [/hellblade/, 'hellblade'], [/plaguesword/, 'plaguesword'], [/celestial blade/, 'celestial']];
const OWNGUN = [[/jezzail/, 'jezzail'], [/crane gun/, 'crane'], [/iron hail/, 'ironhail'], [/leadbelcher/, 'leadbelch'], [/fireglaive/, 'fireglaive'], [/asrai longbow/, 'asraibow'], [/flames of tzeentch/, 'pinkflames']];
function bigKit(s, k) {
  const g = BIGKIT.find(([re]) => re.test(s)), c = BIGCLAW.find(([re]) => re.test(s)), o = OWNGUN.find(([re]) => re.test(s)); if (/two hand weapons/.test(s) && !k.cc.includes('ahw')) k.cc.push('ahw');
  for (const [re, key, old] of OWNGEAR) if (re.test(s) && !k.cc.includes(key)) { if (old) k.cc = k.cc.filter((x) => x !== old); k.cc.unshift(key); } if (o) k.ranged = [o[1], ...k.ranged.filter((x) => !['handgun', 'longbow', 'rxbow', 'warbow', o[1]].includes(x))];
  if (g) k.ranged.unshift(g[1]); if (c && !(g && /thrower|cannon|catapult|gun/.test(s))) { if (c[1] === 'lionblade') k.cc = k.cc.filter((x) => x !== 'great'); k.cc.unshift(c[1]); } if (/serrated maw/.test(s)) k.maw = 'serrated'; if (/rancid maw/.test(s)) k.maw = 'rancid'; k.cc = [...new Set(k.cc)]; k.ranged = [...new Set(k.ranged)]; return k;
}

const isWM = (u) => u.tt === 'WM', isBig = (u) => u.tt === 'MCr' || u.tt === 'Be', modeOf = (u) => (WEAPONS[shooterWeapon(u)] || {}).mode || null;
const flyOf = (u) => { const r = u.rules.find((x) => /^Fly \(/i.test(x)); return r ? +(r.match(/\d+/) || [0])[0] : 0; };
// a gun line unit stays back to shoot; monsters with a breath or a bow on their back do not
const gunOf = (u) => { const w = shooterWeapon(u); return w && !(isBig(u) && !['doomfire', 'hurl', 'warpbreath'].includes(w)) ? w : null; };
const toughOf = (v, shot) => clamp((shot && v.mech ? v.mech.t : (v.bodyProf || (v.rf > 0 || !v.chars[0] ? v.prof : profOf(v.chars[0]))).t || 3) + fxm(v, 't') - rotNear(v), 1, 10);
const woundsOf = (v) => (v.bodyProf ? v.bodyProf.w : (v.rf > 0 || !v.chars[0] ? v.prof.w : (v.chars[0].maxW || v.chars[0].prof.w))) || 1;
const woundsLeft = (u) => (modelCount(u) !== 1 ? 0 : u.rf > 0 ? woundsOf(u) - u.rfDmg : u.chars[0] ? u.chars[0].w : 1); // for monsters and machines
const crewBS = (u) => u.prof.bs || (u.crewProf && u.crewProf.bs) || 3;

const shotTitle = (u, W) => { const a = nameS(u), b = W.name, x = a.toLowerCase(), y = b.toLowerCase(); return x.includes(y) || y.includes(x) ? a : `${a}: ${b}`; };

// ---------- special dice ----------
const ARTY = ['2', '4', '6', '8', '10', '✸']; // the artillery die: five distances and a misfire
async function artillery(u, title, step, say) {
  const go = async (st) => (await rollShow(1, { title, step: st, faces: ARTY, roller: u.side, say: (x) => (x[0] === 6 ? '<span class="bad">Misfire!</span>' : say ? say(x[0] * 2) : `${x[0] * 2}″`) }))[0]; let r = await go(step);
  if (r === 6) for (const v of liveUnits(u.side)) { const c = charWith(v, 'Infernal Engineer'); if (c && c.fixTurn !== G.turnNo && !v.st.fleeing && unitDist(u, v) <= cmdRange(c)) { c.fixTurn = G.turnNo; log(`  ${c.name} kicks the machine: the misfire is rolled again.`, 'ok'); r = await go('Infernal Engineer: one more try'); break; } } return r === 6 ? 0 : r * 2; }
async function many(mw, n, info) { if (!n) return []; if (/^\d+$/.test(mw)) return Array(n).fill(+mw); const m = mw.match(/^D(\d)(?:\+(\d))?/), d3 = m[1] === '3', k = +(m[2] || 0); const r = await rollShow(n, { ...info, step: `Each does ${mw} Wounds`, third: d3 && n === 1, plus: n === 1 ? k : undefined, sum: !d3 && n === 1 }); return r.map((x) => (d3 ? Math.ceil(x / 2) : x) + k); }
// hits from a machine or a monster: to wound, armour, several Wounds each
async function bigHits(u, v, n, S, ap, o = {}) {
  if (!n || !alive(v)) return { slain: 0, wounds: 0 }; const mg0 = G.hitM; if (o.magic != null) G.hitM = o.magic; const T = toughOf(v, !o.fight), need = toWound(clamp(S, 1, 10), T), T0 = o.title || `${nameS(u)}: ${nameS(v)}`; G.hitS = S;
  const wr = need ? await rollShow(n, { title: T0, step: `${n} hit${n === 1 ? '' : 's'} on ${nameS(v)}`, need, roller: u.side, good: 'wound', hint: `Strength ${S} vs Toughness ${T}: wounds on ${need}+` }) : [], w = wr.filter((x) => x !== 1 && x >= need); let un = w.length; const sv = [];
  if (!o.noArmour) { const needs = w.map((x) => saveTarget(v.kit, v.tt, ap - (x === 6 && o.bane ? o.bane : 0), !!o.fight, v.rules, !!o.parry)), can = needs.filter((x) => x <= 6); un = needs.length - can.length; if (can.length) { let r = await rollShow(can.length, { title: `${nameS(v)}: armour saves`, step: `against ${o.by || nameS(u)}`, need: can[0], needs: can, roller: v.side, good: 'saved' }); r = await steadySaves(v, v.rules, r, can, !!o.fight); r.forEach((x, i) => { sv.push(x); if (x === 1 || x < can[i]) un++; }); } }
  const W = woundsOf(v); let total = un; if (un && o.mw && W > 1) total = sum((await many(o.mw, un, { title: T0, roller: u.side })).map((x) => Math.min(x, W)));
  log(`  ${v.name}: ${n} hit${n === 1 ? '' : 's'} at S${S} vs T${T} ${need ? need + '+' : '—'} ${dstr(wr)} = ${w.length} wounds${sv.length ? `; saves ${dstr(sv)}` : ''} → ${un} unsaved${total !== un ? `, ${total} Wounds` : ''}`, 'shoot');
  v.st.phaseLosses = v.st.phaseLosses || 0; if (o.before) await o.before(total); const res = await applyWounds(v, total, !!o.flaming, { ...(o.fight ? { skip: duelistOf(v) } : {}), noRegen: o.noRegen }); G.hitM = mg0; res.unsaved = total; await ANIM.after(res); v.st.phaseLosses += res.slain; return res;
}
async function misfire(u, W) {
  const T0 = `${nameS(u)}: misfire!`; if (W.fail === 'self') { await ANIM.misfire(u, 3, true); log(`  ${u.name} is hurt by its own shot and loses a Wound.`, 'bad'); await applyWounds(u, 1, false, { raw: true }); return; } if (W.fail === 'hell') return hellRage(u);
  const powder = W.mode !== 'stone', sky = W.fail === 'sky', r = await d6Show({ title: T0, step: sky ? '1: destroyed · 2–3: useless from now on · 4–6: no shot now or next round' : '1: destroyed · 2–4: jammed · 5–6: no shot', roller: u.side, say: (x) => (x[0] === 1 ? '<span class="bad">It blows apart!</span>' : x[0] < (sky ? 4 : 5) ? `<span class="bad">${sky ? 'The barrel splits' : 'A crewman is caught in it'}</span>` : 'Nothing worse happens') }); await ANIM.misfire(u, r, powder);
  if (r === 1) { log(`  ${powder ? 'The powder goes up and ' : ''}${u.name} is blown apart!`, 'bad'); destroyUnit(u, 'destroyed by its own misfire'); }
  else if (sky) { u.jam = r < 4 ? 99 : G.round + 1; log(`  ${u.name}: ${r < 4 ? 'the great barrel splits. The cannon is useless for the rest of the battle.' : `no shot now, and none before round ${G.round + 2}.`}`, 'bad'); }
  else if (r < 5) { u.jam = G.round + 1; log(`  ${u.name} jams: one crewman is hurt, and it cannot fire again before round ${G.round + 2}.`, 'bad'); await applyWounds(u, 1, false, { raw: true }); } else log(`  ${u.name}: ${powder ? 'the fuse goes out' : 'something snaps'}. No shot this turn.`, 'bad');
}
// the daemon in the Hellcannon breaks its chains
async function hellRage(u) {
  const T0 = `${nameS(u)} rages`, r = await d6Show({ title: T0, step: '1: it bursts · 2–4: it eats a handler · 5–6: it breaks loose', roller: u.side, say: (x) => (x[0] === 1 ? '<span class="bad">It bursts!</span>' : x[0] < 5 ? '<span class="bad">It turns on its handlers</span>' : 'It breaks loose') });
  if (r === 1) { await ANIM.misfire(u, 1, true); log(`  ${u.name} bursts!`, 'bad'); const L = G.units.filter((v) => v !== u && alive(v) && unitDist(u, v) <= 9); const d = sum(await rollShow(3, { title: T0, step: '3D6 inches around it', roller: u.side, sum: true })); destroyUnit(u, 'destroyed by its own rage'); for (const v of L) if (alive(v) && polyDist(polyOf(v), poly(u.lastFp)) <= d) { const n = await d6Show({ title: T0, step: `D6 hits on ${nameS(v)}`, roller: u.side, sum: true }); await bigHits(u, v, n, 5, -1, { title: T0, magic: true }); await heavyCasualties(v, u); } return; }
  if (r < 5) { await ANIM.misfire(u, 3, false); if (u.handlers > 0) { u.handlers--; log(`  ${u.name} devours one of its handlers.`, 'bad'); } else { log(`  ${u.name} tears at its own chains and loses a Wound.`, 'bad'); await applyWounds(u, 1, false, { raw: true }); } return; }
  if (isEngaged(u)) { log(`  ${u.name} strains at its chains.`); return; } await rush(u, typeof playerDecide === 'function' && u.side === UI.playerSide ? playerDecide : autoDecide);
}

// ---------- where a shot lands ----------
// how far along A→B (0 to 1) the line enters a convex shape, or null
function segEnter(A, B, P) { let a = 0, b = 1; const dx = B.x - A.x, dy = B.y - A.y; let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p.x * q.y - q.x * p.y; } s = Math.sign(s) || 1; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], nx = -(q.y - p.y) * s, ny = (q.x - p.x) * s, d0 = (A.x - p.x) * nx + (A.y - p.y) * ny, dd = dx * nx + dy * ny; if (Math.abs(dd) < 1e-12) { if (d0 < 0) return null; continue; } const t = -d0 / dd; if (dd > 0) a = Math.max(a, t); else b = Math.min(b, t); if (a > b) return null; } return a; }
// everything a ball could meet on its line: one model per rank (from front or rear) or per file (from the side)
function ballLine(u, dir, len) {
  const A = centre(fpOf(u)), B = V.add(A, V.mul(dir, len)), all = []; for (const v of G.units) { if (v === u || !alive(v) || segEnter(A, B, polyOf(v)) == null) continue; const arc = arcOf(fpOf(v), A), deep = arc === 'front' || arc === 'rear', got = new Map(); for (const s of modelSlots(v)) { const t = segEnter(A, B, s.poly); if (t == null) continue; const k = deep ? s.rk : s.fi, d = t * len; if (!got.has(k) || got.get(k) > d) got.set(k, d); } for (const d of got.values()) all.push({ v, d, stop: isBig(v) }); }
  let wall = 1e9; const walls = []; if (G.map) for (const T of terrain()) if (T.hill || T.impassable) for (const Q of T.polys) { const t = segEnter(A, B, Q); if (t != null) walls.push({ d: t * len, Q }); } all.sort((a, b) => a.d - b.d); return { A, dir, all, walls };
}
function ballHits(L, from, to) { // hits between two distances, and where the ball stops
  let end = to; const S = V.add(L.A, V.mul(L.dir, from)); for (const w of L.walls) { if (pointInPoly(S, w.Q)) end = from; else if (w.d >= from && w.d < end) end = w.d; } const out = []; for (const h of L.all) { if (h.d > end + 1e-6) break; if (h.d < from - .8) continue; if (h.d < from && !modelSlots(h.v).some((s) => pointInPoly(S, s.poly))) continue; out.push(h); if (h.stop) { end = h.d; break; } } return { hits: out, end };
}
const pBig = (S, ap, v, bane, shot = true) => { const nw = toWound(clamp(S, 1, 10), toughOf(v, shot)), sv = saveTarget(v.kit, v.tt, ap, false, v.rules, false), wd = wardOf(v, v.rules, { magic: false }), rg = regenOf(v, v.rules, { magic: false }); let q = (nw ? p6(nw) : 0) * (sv > 6 ? 1 : 1 - p6(Math.max(2, sv))); if (wd) q *= 1 - p6(wd); if (rg) q *= 1 - p6(rg); return q; };
const mwAvg = (mw, W) => { if (!mw || W < 2) return 1; const L = mw === '2' ? [2] : mw === 'D3' ? [1, 2, 3] : mw === 'D3+1' ? [2, 3, 4] : [1, 2, 3, 4, 5, 6]; return L.reduce((a, x) => a + Math.min(x, W), 0) / L.length; };
const worthHit = (u, v, S, ap, W) => (v.side === u.side ? -1.4 : 1) * pBig(S, ap, v) * mwAvg(W.mw, woundsOf(v)) * unitPrice(v);
// the best mark for a cannon against a target, and what the shot is worth on average
function aimBall(u, t, W, only) {
  const A = centre(fpOf(u)), dir = unitV(V.sub(centre(fpOf(t)), A)), L = ballLine(u, dir, W.range + 21), val = L.all.map((h) => worthHit(u, h.v, W.rs, W.ap - (W.bane ? W.bane / 3 : 0), W)), near = Math.min(...L.all.filter((h) => h.v === t).map((h) => h.d), 1e9); if (near > 1e8) return null; let best = null;
  for (let m = only || Math.max(2, Math.ceil(near) - 11); m <= (only || Math.min(W.range, near + 6)); m++) { let v = 0; for (const a of [2, 4, 6, 8, 10]) { let end = 1e9; for (const w of L.walls) if (w.d >= m + a - 1e-6) end = Math.min(end, w.d); for (const b of [0, 2, 4, 6, 8, 10]) { let e = Math.min(end, m + a + b); for (let i = 0; i < L.all.length; i++) { const h = L.all[i]; if (h.d < m + a - .5) continue; if (h.d > e) break; v += val[i] / 36; if (h.stop) break; } } } if (!best || v > best.v + 1e-9) best = { m, v }; } return { ...best, dir, L, near };
}
const unitV = (v) => { const l = V.len(v) || 1; return V.mul(v, 1 / l); };
const slotGap = (c, P) => (pointInPoly(c, P) ? 0 : Math.min(...P.map((q, i) => segPointDist(c, q, P[(i + 1) % P.length]))));
function underBlast(c, r) { const out = []; for (const v of G.units) { if (!alive(v)) continue; const f = fpOf(v); if (V.dist(centre(f), c) > r + Math.hypot(f.w, f.d) / 2) continue; const S = modelSlots(v), n = S.filter((s) => slotGap(c, s.poly) < r - .01).length; if (n) out.push({ v, n, mid: S.some((s) => pointInPoly(c, s.poly)) }); } return out; }
// the teardrop template: 8 inches long, narrow at the weapon
function flameShape(p, dir, len = 8) { const r = V.rot(dir, Math.PI / 2), at = (d, w) => V.add(V.add(p, V.mul(dir, d)), V.mul(r, w)); return [at(0, .18), at(0, -.18), at(len * .6, -1.05), at(len * .85, -1.15), at(len, -.55), at(len, .55), at(len * .85, 1.15), at(len * .6, 1.05)].reverse(); }
function underFlame(P) { const out = []; for (const v of G.units) { if (!alive(v) || !polysOverlap(P, polyOf(v), .01)) continue; const n = modelSlots(v).filter((s) => polysOverlap(P, s.poly, .02)).length; if (n) out.push({ v, n }); } return out; }
const FIVE = async (u, n, v, T0) => { if (!n) return 0; const r = await rollShow(n, { title: T0, step: `${n} of ${nameS(v)} are under it: hit on 4+`, need: 4, roller: u.side, good: 'hit' }); return r.filter((x) => x >= 4).length; };

// ---------- firing ----------
const FIRE = {
  // a ball lands 2 to 10 inches past the mark and bounces on for another 2 to 10
  async ball(u, t, W, o) {
    if (W.scatter && (o.scatter != null ? o.scatter : scatterBetter(u, t, W))) return FIRE.flame(u, t, SCATTERSHOT, o); const aim = aimBall(u, t, W); if (!aim) return null; const m = clamp(o.mark != null ? o.mark : aim.m, 1, W.range), T0 = shotTitle(u, W); log(`💣 ${u.name} fires at ${t.name}, aiming ${fmt(m)} away.`, 'shoot'); const a = await artillery(u, T0, 'Where does the ball come down?', (d) => `It lands ${d}″ past the mark`); if (!a) return misfire(u, W); const from = m + a, H0 = ballHits(aim.L, from, from);
    const b = await artilleryBounce(u, T0), H = ballHits(aim.L, from, from + b); if (!b) H.hits = H0.hits; log(`  It lands ${a}″ past the mark${b ? ` and bounces ${b}″` : ' and sticks in the ground'}${H.end < from + b - .05 ? ', until something stops it' : ''}.`); const by = new Map(); for (const h of H.hits) by.set(h.v, (by.get(h.v) || 0) + 1); await ANIM.machine(u, t, { k: 'ball', A: aim.L.A, dir: aim.dir, from, to: H.end, hits: [...by].map(([v, n]) => ({ v, n })), }); if (W.quake) await quake(u, V.add(aim.L.A, V.mul(aim.dir, from))); if (!by.size) log('  It hits nobody.', 'bad'); return hitAll(u, t, [...by].map(([v, n]) => ({ v, n })), W, W.rs, W.ap);
  },
  // warp lightning: a straight line of 8D6 inches; everybody on it is hit as hard as the artillery die says
  async zap(u, t, W) {
    const T0 = shotTitle(u, W), A = centre(fpOf(u)); let dir = unitV(V.sub(centre(fpOf(t)), A)); log(`⚡ ${u.name} is turned on ${t.name}.`, 'shoot'); let S = await artillery(u, T0, 'How strong is the bolt?', (d) => `Strength ${d}`);
    if (!S) { const r = await d6Show({ title: `${nameS(u)}: misfire!`, step: '1: destroyed · 2–4: it fires wildly at Strength 6 · 5–6: no shot', roller: u.side, say: (x) => (x[0] === 1 ? '<span class="bad">It blows apart!</span>' : x[0] < 5 ? '<span class="bad">It fires in any direction!</span>' : 'It only hums') }); await ANIM.misfire(u, r, r === 1); if (r === 1) { log(`  ${u.name} is blown apart!`, 'bad'); destroyUnit(u, 'destroyed by its own misfire'); return null; } if (r > 4) { log(`  ${u.name} hums and falls silent. No shot this turn.`, 'bad'); return null; } S = 6; dir = fwd(RNG() * Math.PI * 2); log(`  ${u.name} spins round and fires wildly!`, 'bad'); }
    const len = sum(await rollShow(8, { title: T0, step: '8D6: how far it reaches', roller: u.side, sum: true })), L = lineModels(u, A, dir, len); log(`  The lightning is Strength ${S} and reaches ${len}″.`); await ANIM.machine(u, t, { k: 'ball', A, dir, from: Math.min(len, 60), to: Math.min(len, 60), hits: L, warp: true }); if (!L.length) { log('  It hits nobody.', 'bad'); return null; } return hitAll(u, t, L, W, S, W.ap);
  },
  async stone(u, t, W) {
    const T0 = shotTitle(u, W), c0 = centre(fpOf(t)); log(`🪨 ${u.name} ${W.name === 'Hurled rock' ? 'throws a rock' : 'shoots'} at ${t.name}.`, 'shoot'); const a = await artillery(u, T0, 'How far will it drift?', (d) => `Up to ${d}″ off`); if (!a) return misfire(u, W);
    const s = (await rollShow(1, { title: T0, step: 'Scatter die: two sides are a direct hit', faces: ['◎', '◎', '➤', '➤', '➤', '➤'], roller: u.side, say: (x) => (x[0] < 3 ? '<span class="ok">Right on target!</span>' : `It drifts ${a}″`) }))[0], ang = RNG() * Math.PI * 2, c = s < 3 ? c0 : V.add(c0, V.mul(fwd(ang), a)); if (s < 3) log('  Direct hit.', 'ok'); else log(`  It drifts ${a}″.`);
    const L = underBlast(c, W.r); await ANIM.machine(u, t, { k: 'stone', at: c, r: W.r, hits: L, skull: W.skull, fire: W.blaze, warp: W === WEAPONS.warpbreath }); if (!L.length) { log('  It lands on empty ground.', 'bad'); return null; } let main = null;
    for (const h of L) { const rest = h.n - (h.mid ? 1 : 0); let r0 = null; if (h.mid) r0 = await bigHits(u, h.v, 1, W.rs2, W.ap2, { title: `${T0}: right in the middle`, mw: W.mw, flaming: W.flaming, magic: !!W.magic }); const n = alive(h.v) ? await FIVE(u, rest, h.v, T0) : 0, r1 = await bigHits(u, h.v, n, W.rs, W.ap, { title: T0, flaming: W.flaming, magic: !!W.magic }); const q = { slain: r1.slain + (r0 ? r0.slain : 0), wounds: r1.wounds + (r0 ? r0.wounds : 0) }; if (h.v === t) main = q; else await heavyCasualties(h.v, u); if (W.scream && q.wounds && alive(h.v) && !h.v.st.panicked && !hasRule(h.v, 'Immune to Psychology') && !hasRule(h.v, 'Unbreakable') && !h.v.st.fleeing) await panicTest(h.v, `Panic test (${W.name.toLowerCase()})`, u); } return main;
  },
  // a bolt goes through the ranks: one hit for each, a little weaker every time
  async bolt(u, t, W, o) {
    if (W.rapid && (o.rapid != null ? o.rapid : rapidBetter(u, t, W))) { const R = W.rapid, k = await ruleNumber(R.dice, { title: shotTitle(u, W), roller: u.side, what: 'bolts' }), n = await toHit(u, t, W, k, `${nameS(u)}: ${k} bolts`, []); await ANIM.machine(u, t, { k: 'bolt', n: k, hits: [{ v: t, n }] }); return n ? bigHits(u, t, n, R.rs, R.ap, { title: `${nameS(u)}: ${k} bolts`, bane: R.bane }) : null; }
    const T0 = shotTitle(u, W), n = await toHit(u, t, W, 1, T0, []); if (!n) { await ANIM.machine(u, t, { k: 'bolt', n: 1, hits: [] }); log('  The bolt misses.', 'bad'); return null; } const arc = arcOf(fpOf(t), centre(fpOf(u))), deep = arc === 'front' || arc === 'rear' ? ranks(t) : Math.min(t.files, modelCount(t)); await ANIM.machine(u, t, { k: 'bolt', n: 1, hits: [{ v: t, n: 1 }] }); const all = { slain: 0, wounds: 0 };
    for (let i = 0; i < deep && alive(t); i++) { const S = W.rs - i; if (S < 1) break; const r = await bigHits(u, t, 1, S, W.ap, { title: i ? `${T0}: through the ranks` : T0, mw: W.mw }); all.slain += r.slain; all.wounds += r.wounds; if (woundsOf(t) > 3 && modelCount(t) < 2) break; } return all;
  },
  async multi(u, t, W) {
    const T0 = shotTitle(u, W), D = W.barrels || 2; log(`💥 ${u.name} fires at ${t.name}.`, 'shoot'); const r = await rollShow(D, { title: T0, step: `${D === 3 ? 'Three' : 'Two'} artillery dice: the number of shots`, faces: ARTY, roller: u.side, say: (x) => { const m = x.filter((q) => q === 6).length, n = sum(x.map((q) => (q === 6 ? 0 : q * 2))); return m === 3 ? '<span class="warn">All barrels at once: 30 shots, and it is wrecked!</span>' : m === 2 ? '<span class="bad">Misfire!</span>' : `${n} shots${m ? ', −1 to hit' : ''}`; } }), bad = r.filter((x) => x === 6).length, n = bad === 3 ? 30 : sum(r.map((x) => (x === 6 ? 0 : x * 2))); if (bad === 2) return misfire(u, W);
    const h = await toHit(u, t, W, n, T0, bad ? [[bad === 3 ? 'all at once' : 'a barrel fails', -1]] : []); await ANIM.machine(u, t, { k: 'multi', n, hits: [{ v: t, n: h }] }); const res = h ? await bigHits(u, t, h, W.rs, W.ap, { title: T0, bane: W.bane }) : null; if (bad === 3) { await ANIM.misfire(u, 1, true); log(`  ${u.name} has fired everything at once and falls apart.`, 'bad'); destroyUnit(u, 'wrecked by its last salvo'); } return res;
  },
  async flame(u, t, W) {
    const T0 = shotTitle(u, W), fp = fpOf(u), P0 = fp.p, dir = unitV(V.sub(centre(fpOf(t)), P0)), d = unitDist(u, t); let push = 0; if (!W.breath) { const want = clamp(d - 5, 0, W.range), a = await artillery(u, T0, 'How far does the fire leap?', (x) => `It leaps ${x}″ on`); if (!a) return misfire(u, W); push = want + a - 4; if (push < 0) push = 0; } log(`🔥 ${u.name} ${W === SCATTERSHOT ? 'fires a hail of scrap' : W.breath ? 'breathes fire' : 'spits fire'} at ${t.name}.`, 'shoot'); const FS = W === WEAPONS.hydrabreath ? Math.max(1, woundsLeft(u)) : W.rs;
    const P = flameShape(V.add(P0, V.mul(dir, push + .05)), dir), L = underFlame(P).filter((h) => h.v !== u); await ANIM.machine(u, t, { k: 'flame', at: V.add(P0, V.mul(dir, push)), dir, hits: L, col: W === SCATTERSHOT ? 'scrap' : 'fire' }); if (!L.length) { log('  The flames reach nobody.', 'bad'); return null; } let main = null; for (const h of L) { const n = await FIVE(u, h.n, h.v, T0), r = await bigHits(u, h.v, n, FS, W.ap, { title: T0, mw: W.mw, flaming: !!W.flaming }); if (h.v === t) main = r; else await heavyCasualties(h.v, u); } return main;
  },
  async dirge(u, t, W) { // a scream that kills the faint-hearted
    const T0 = shotTitle(u, W), ld = effectiveLd(t); log(`💀 ${u.name} screams at ${t.name}.`, 'shoot'); await ANIM.machine(u, t, { k: 'dirge', hits: [{ v: t, n: 3 }] }); const r = await rollShow(2, { title: T0, step: `2D6 + 2 against Leadership ${ld}`, sum: true, plus: 2, roller: u.side }), n = Math.max(0, sum(r) + 2 - ld); log(`  ${dstr(r)} + 2 = ${sum(r) + 2} against Leadership ${ld}: ${n} Wound${n === 1 ? '' : 's'}, no armour saves.`); if (!n) return null; G.hitM = true; G.hitS = 3; const q = await applyWounds(t, n, false, { noRegen: true }); G.hitM = false; t.st.phaseLosses = (t.st.phaseLosses || 0) + q.slain; await ANIM.after(q); return q;
  },
};
const SCATTERSHOT = { name: 'Scatter shot', mode: 'flame', range: 8, rs: 4, ap: -1, breath: true, free: true };
const scatterBetter = (u, t, W) => unitDist(u, t) < 7 && fireWorth(u, t, SCATTERSHOT) > fireWorth(u, t, { ...W, scatter: false });
// Thunderous Impact: the ground shakes where the great ball comes down
async function quake(u, p) { const d = sum(await rollShow(2, { title: shotTitle(u, WEAPONS[shooterWeapon(u)]), step: 'Thunderous impact: 2D6 inches around', sum: true, roller: u.side })), L = liveUnits().filter((v) => v !== u && slotGap(p, polyOf(v)) <= d); for (const v of L) fxAdd(v, { k: 'quake', n: 'Shaken ground', until: 'sot', side: u.side, m: { m: -1, noSwift: 1 } }); if (L.length) log(`  The ground shakes ${d}″ around: ${L.map((v) => v.name).join(', ')} lose 1″ of Movement and their Swiftstride until ${owner(G.sides[u.side].name)} next turn.`); }
// the models under a straight line: [{ v, n }]
function lineModels(u, A, dir, len) { const B = V.add(A, V.mul(dir, len)), out = []; for (const v of G.units) { if (v === u || !alive(v) || segEnter(A, B, polyOf(v)) == null) continue; const n = modelSlots(v).filter((s) => segEnter(A, B, s.poly) != null).length; if (n) out.push({ v, n }); } return out; }
async function artilleryBounce(u, T0) { const r = (await rollShow(1, { title: T0, step: 'How far does it bounce?', faces: ARTY, roller: u.side, say: (x) => (x[0] === 6 ? 'It sticks in the ground' : `It bounces ${x[0] * 2}″`) }))[0]; return r === 6 ? 0 : r * 2; }
async function hitAll(u, t, L, W, S, ap) { let main = null; for (const h of L) { const r = await bigHits(u, h.v, h.n, S, ap, { title: shotTitle(u, W), bane: W.bane, mw: W.mw, flaming: W.flaming, magic: !!W.magic }); if (h.v === t) main = r; else await heavyCasualties(h.v, u); } return main; }
function hitMods(u, t, W) { const los = losInfo(u, t), m = [], d = unitDist(u, t); if (fxm(t, 'dodge')) m.push(['magic haze', -fxm(t, 'dodge')]); if (fxm(u, 'aim') || ashNear(u)) m.push(['blinded', -1]); if (d > W.range / 2) m.push(['long range', -1]); if (los.cover) m.push([los.cover > 1 ? 'full cover' : 'partial cover', -los.cover]); if (scattered(t)) m.push(['skirmishers', -1]); if ((u.st.moved || u.st.rallied) && !W.quick) m.push(['moving', -1]); return m; }
async function toHit(u, t, W, n, T0, more) { const mods = [...hitMods(u, t, W), ...more, ...(n > 1 && W.mode === 'bolt' ? [['several shots', -1]] : [])], bs = crewBS(u), need = toHitBS(bs) - sum(mods.map((x) => x[1])); const r = await rollShow(n, { title: T0, step: `To hit · ${n} shot${n === 1 ? '' : 's'}`, need: Math.min(need, 7), roller: u.side, good: 'hit', hint: `BS${bs} hits on ${toHitBS(bs)}+${mods.length ? ', ' + mods.map((x) => `${x[0]} ${x[1]}`).join(', ') : ''} → ${need}+` }); let h = 0; if (need <= 6) h = r.filter((x) => x !== 1 && x >= need).length; else if (need < 10) { const s = r.filter((x) => x === 6).length, z = need - 3; if (s) h = (await rollShow(s, { title: T0, step: `${need}+: each 6 rolls again, needs ${z}+`, need: z, roller: u.side, good: 'hit' })).filter((x) => x >= z).length; } log(`  ${u.name}: ${n} shot${n === 1 ? '' : 's'}, BS${bs}${mods.length ? ' ' + mods.map((x) => `${x[0]} ${x[1]}`).join(', ') : ''}, need ${need}+ ${dstr(r)} = ${h} hit${h === 1 ? '' : 's'}`, 'shoot'); return h; }
const pHit = (u, t, W, x = 0) => { const need = toHitBS(crewBS(u)) - sum(hitMods(u, t, W).map((q) => q[1])) + x; return need <= 6 ? p6(Math.max(2, need)) : need < 10 ? p6(need - 3) / 6 : 0; };
const boltWorth = (u, t, W) => { const arc = arcOf(fpOf(t), centre(fpOf(u))), deep = arc === 'front' || arc === 'rear' ? ranks(t) : t.files; let v = 0, p = pHit(u, t, W); for (let i = 0; i < deep && i < 5; i++) { v += p * pBig(W.rs - i, W.ap, t) * mwAvg(W.mw, woundsOf(t)); if (woundsOf(t) > 3 && modelCount(t) < 2) break; } return v; };
const rapidWorth = (u, t, W) => W.rapid.n * pHit(u, t, W, 1) * pBig(W.rapid.rs, W.rapid.ap - W.rapid.bane / 3, t); const rapidBetter = (u, t, W) => rapidWorth(u, t, W) > boltWorth(u, t, W);
// can this weapon be fired at that unit now?
function fireCheck(u, t) { const W = WEAPONS[shooterWeapon(u)], d = unitDist(u, t); if (u.jam && G.round <= u.jam) return `Jammed until round ${u.jam + 1}`; if (isEngaged(t)) return 'Cannot shoot into combat'; if (d > W.range + (W.mode === 'flame' && !W.breath ? 6 : 0)) return `Out of range: ${fmt(d)} of ${W.range}″`; if (W.min && d < W.min) return `Too close: it needs at least ${W.min}″`; const los = losInfo(u, t); return los.ok ? '' : los.reason; }
async function fireMachine(u, t, o = {}) {
  const W = WEAPONS[shooterWeapon(u)], why = fireCheck(u, t); if (why) return { ok: false, reason: why }; if (isWM(u)) pivotClear(u, Math.atan2(centre(fpOf(t)).y - centre(fpOf(u)).y, centre(fpOf(t)).x - centre(fpOf(u)).x)); await ANIM.watch(u, t); const r = await FIRE[W.mode](u, t, W, o); u.st.shot = true; return { ok: true, res: r || { slain: 0, wounds: 0 } };
}
// what a shot is worth in points, for the computer's choice and for the hint in the shooting panel
function fireWorth(u, t, own) {
  const W = own || WEAPONS[shooterWeapon(u)], cap = t.points * .8, near = (c, r) => underBlast(c, r).reduce((a, h) => a + (h.mid ? worthHit(u, h.v, W.rs2, W.ap2, W) : 0) + (h.n - (h.mid ? 1 : 0)) * .5 * worthHit(u, h.v, W.rs, W.ap, { mw: '' }), 0); if (W.mode === 'ball') { const a = aimBall(u, t, W), s = W.scatter && unitDist(u, t) < 7 ? fireWorth(u, t, SCATTERSHOT) : 0; return Math.max(s, a ? Math.min(cap, a.v) : 0); } if (W.mode === 'zap') { const A = centre(fpOf(u)); return Math.min(cap, lineModels(u, A, unitV(V.sub(centre(fpOf(t)), A)), 28).reduce((a, h) => a + h.n * worthHit(u, h.v, 6, W.ap, W), 0) * .85); }
  if (W.mode === 'stone') { const c = centre(fpOf(t)); let v = near(c, W.r) / 3; for (let k = 0; k < 4; k++) v += near(V.add(c, V.mul(fwd(k * Math.PI / 2 + .4), 5)), W.r) / 6; return Math.min(cap, v); }
  if (W.mode === 'bolt') return Math.min(cap, Math.max(boltWorth(u, t, W), W.rapid ? rapidWorth(u, t, W) : 0) * unitPrice(t)); if (W.mode === 'multi') return Math.min(cap, (W.barrels ? 14 : 10) * pHit(u, t, W) * pBig(W.rs, W.ap - W.bane / 3, t) * unitPrice(t)); if (W.mode === 'flame') { const P0 = fpOf(u).p, dir = unitV(V.sub(centre(fpOf(t)), P0)), d = unitDist(u, t); return Math.min(cap, underFlame(flameShape(V.add(P0, V.mul(dir, W.breath ? .05 : clamp(d - 3, 0, 14))), dir)).reduce((a, h) => a + (h.v === u ? 0 : h.n * .5 * worthHit(u, h.v, W === WEAPONS.hydrabreath ? Math.max(1, woundsLeft(u)) : W.rs, W.ap, W)), 0)); }
  if (W.mode === 'dirge') { const ld = effectiveLd(t); let v = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) v += Math.max(0, a + b + 2 - ld) / 36; return Math.min(cap, v * unitPrice(t)); } return 0;
}
// ---------- monsters in a fight ----------
const tally = (causes, u, q) => { causes[u.side] = (causes[u.side] || 0) + q.wounds; return q.wounds; };
// an Initiative test for soldiers of a unit: equal or less passes, a 6 always fails
const quickEnough = (t) => { const p = t.rf > 0 ? t.bodyProf || t.prof : (t.champ && t.champProf) || (t.chars[0] && profOf(t.chars[0])) || t.prof; return clamp((p.i || 1) + fxm(t, 'i'), 1, 5); };
const canGrab = (t) => t.troop.inf && t.troop.us === 1 && othersLeft(t) > 0;
const SPECIAL = {
  // Giant Attacks: a D6 decides what he does; against foot soldiers he may start picking them up instead
  async giant(g, round, causes) {
    const u = g.u, t = g.target, S = clamp(u.prof.s + fxm(u, 's'), 1, 10), WHAT = ['', 'He headbutts one of them', 'He falls on them', 'He swings his club', 'He swings his club', 'He thumps one with the club', 'He jumps up and down on them'], T0 = `${nameS(u)}: giant attack`; if (!alive(t)) return 0; ANIM.duel(u, t); await ANIM.scene(g); G.striker = u;
    if (canGrab(t) && quickEnough(t) <= 2 && toWound(S, toughOf(t)) >= 2 && saveTarget(t.kit, t.tt, -2, true, t.rules, true) <= 4) return SPECIAL.grab(g, round, causes);
    const r = await d6Show({ title: T0, step: 'What does he do?', roller: u.side, say: (x) => WHAT[x[0]] }); log(`  ${u.name}: ${WHAT[r]} (${r}).`); const put = (q) => tally(causes, u, q), base = { ...g, special: null, plain: true };
    if (r === 1) { const n = Math.min(woundsOf(t), Math.ceil((await d6Show({ title: T0, step: 'D3 + 1 Wounds, no armour save', roller: u.side, third: true, plus: 1 })) / 2) + 1); await ANIM.strike(g, 1); G.hitS = S; const q = await applyWounds(t, n, false, { skip: duelistOf(t), noRegen: true }); log(`  Headbutt: ${q.wounds} Wound${q.wounds === 1 ? '' : 's'}.`); await ANIM.after(q); return put(q); }
    if (r === 2) { const c = edgeSpot(u, t, 1.5), L = underBlast(c, 1.5).filter((h) => h.v !== u); await ANIM.strike(g, 3); let w = 0; for (const h of L) { const n = await FIVE(u, h.n, h.v, T0), q = await bigHits(u, h.v, n, S, -2, { title: T0, fight: true }); if (h.v.side !== u.side) w += q.wounds; } return put({ wounds: w }); }
    if (r <= 4) { const n = (await d6Show({ title: T0, step: 'D6 + 1 swings', roller: u.side, sum: true, plus: 1 })) + 1; return resolveAttacks({ ...base, label: 'Mighty swing', n, wm: { s: 1, ap: -2, bane: 0, extraA: 0, W: WEAPONS.hand } }, round, causes); }
    if (r === 5) return resolveAttacks({ ...base, label: 'Thump with the club', n: 1, wm: { s: 4, ap: -4, bane: 0, extraA: 0, mw: 'D6', W: WEAPONS.hand } }, round, causes);
    const n = (await d6Show({ title: T0, step: 'D6 + 1 stamps, no armour save', roller: u.side, sum: true, plus: 1 })) + 1; await ANIM.strike(g, n); return put(await bigHits(u, t, n, S, 0, { title: T0, noArmour: true, fight: true }));
  },
  // Pick Up And...: whoever is too slow is gone, and on a 4+ he reaches for the next one
  async grab(g, round, causes) {
    const u = g.u, t = g.target, T0 = `${nameS(u)}: pick up and…`; let n = 0; log(`  ${u.name} reaches down to pick up one of ${nameS(t)}.`);
    for (let k = 0; k < 12 && alive(t) && othersLeft(t) > 0; k++) { const I = quickEnough(t), r = await d6Show({ title: T0, step: `Initiative test: ${I} or less gets out of his way`, roller: t.side, say: (x) => (x[0] <= I ? '<span class="ok">He slips through the fingers</span>' : '<span class="bad">Got him!</span>') }); if (r > I) { await ANIM.strike(g, 1); const q = await applyWounds(t, Math.max(1, woundsOf(t) - t.rfDmg), false, { skip: duelistOf(t), raw: true }); n += q.wounds; await ANIM.after(q); } if (!alive(t)) break; const go = await d6Show({ title: T0, step: '4 or more: he grabs for another', need: 4, roller: u.side, good: 'hit' }); if (go < 4) break; }
    log(`  ${n ? `${n} Wound${n === 1 ? '' : 's'} by hand.` : 'He catches nobody.'}`); return tally(causes, u, { wounds: n });
  },
  // Random Attacks: roll how many
  async random(g, round, causes) { const n = Math.max(1, (await ruleNumber(g.dice, { title: `${nameS(g.u)}: random attacks`, roller: g.u.side, what: 'attacks' })) + fxm(g.u, 'a')); return resolveAttacks({ ...g, special: null, plain: true, n }, round, causes); },
  // Abominable Attacks: it eats one of the big ones, buries a crowd under itself, or just claws at them
  async abom(g, round, causes) {
    const u = g.u, t = g.target, S = clamp(u.prof.s + fxm(u, 's'), 1, 10); if (!alive(t) || othersLeft(t) < 1) return 0; const W = woundsOf(t), one = pBig(S, -1, t, 0, false), c = edgeSpot(u, t, 1.5), L = underBlast(c, 1.5).filter((h) => h.v !== u && h.v.side !== u.side), k = L.reduce((a, h) => a + h.n * .5 * pBig(S, -2, h.v, 0, false), 0), feed = W > 1 ? Math.min(2, W) : 1, claw = 4.5 * p6(toHitCC(u.prof.ws || 3, (t.prof || {}).ws || 3)) * one, T0 = `${nameS(u)}: abominable attacks`; ANIM.duel(u, t); G.striker = u;
    if (feed > claw && feed > k) { await ANIM.scene(g); log(`  ${u.name} seizes one of ${nameS(t)} and feeds.`); const n = Math.min(W, Math.ceil((await d6Show({ title: T0, step: 'It feeds: D3 Wounds on one of them, no armour save', roller: u.side, third: true })) / 2)); await ANIM.strike(g, 2); G.hitS = S; G.hitM = true; const q = await applyWounds(t, n, false, { skip: duelistOf(t) }); G.hitM = false; await ANIM.after(q); return tally(causes, u, q); }
    if (k > claw) { await ANIM.scene(g); log(`  ${u.name} throws itself on ${nameS(t)}: an avalanche of flesh.`); await ANIM.strike(g, 4); let w = 0; for (const h of underBlast(c, 1.5).filter((x) => x.v !== u)) { const n = await FIVE(u, h.n, h.v, T0), q = await bigHits(u, h.v, n, S, -2, { title: T0, fight: true, magic: true }); if (h.v.side !== u.side) w += q.wounds; } return tally(causes, u, { wounds: w }); } return SPECIAL.random(g, round, causes);
  },
  // the Sentinel's sweep: 2D3 more attacks, but it strikes last
  async sweep(g, round, causes) { const r = await rollShow(2, { title: `${nameS(g.u)}: scything blow`, step: '2D3 more attacks', roller: g.u.side, third: true, plus: g.n }), n = g.n + sum(r.map((x) => Math.ceil(x / 2))); return resolveAttacks({ ...g, special: null, plain: true, n }, round, causes); },
  // Tree Whack: too slow, and the trunk comes down: D3 hits, no armour save
  async whack(g, round, causes) { const u = g.u, t = g.target, T0 = `${nameS(u)}: tree whack`; if (!alive(t) || othersLeft(t) < 1) return 0; ANIM.duel(u, t); await ANIM.scene(g); G.striker = u; const I = quickEnough(t), r = await rollShow(g.n, { title: T0, step: `Initiative test: ${I} or less jumps aside`, roller: t.side, say: (x) => { const k = x.filter((q) => q > I).length; return k ? `<span class="bad">${k} too slow</span>` : '<span class="ok">Out of the way in time</span>'; } }), k = r.filter((x) => x > I).length; if (!k) { log(`  ${u.name} brings a trunk down, but ${nameS(t)} jump aside ${dstr(r)}.`); return 0; } const n = sum((await rollShow(k, { title: T0, step: 'D3 hits', roller: u.side, third: true })).map((x) => Math.ceil(x / 2))); await ANIM.strike(g, n); return tally(causes, u, await bigHits(u, t, n, clamp(g.prof.s + fxm(u, 's'), 1, 10), 0, { title: T0, noArmour: true, fight: true, magic: magicRules(u.rules) })); },
};
// a point just inside the enemy where two units touch
function edgeSpot(u, t, deep) { const a = centre(fpOf(u)), b = centre(fpOf(t)), P = polyOf(t); let best = null, bd = 1e9; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], ab = V.sub(B, A), k = clamp(V.dot(V.sub(a, A), ab) / (V.dot(ab, ab) || 1), 0, 1), q = V.add(A, V.mul(ab, k)), d = V.dist(a, q); if (d < bd) { bd = d; best = q; } } return V.add(best, V.mul(unitV(V.sub(b, best)), deep * .6)); }
// "D6", "2D6", "D3+1", "2": a number out of a rule, rolled in the open
async function ruleNumber(txt, info = {}) { const m = String(txt || '1').match(/^\s*(\d*)D(\d)(?:\s*\+\s*(\d+))?/i), { what = 'hits', ...I } = info; if (!m) return +(String(txt).match(/\d+/) || [1])[0]; const n = +(m[1] || 1), d3 = m[2] === '3', k = +(m[3] || 0), r = await rollShow(n, { ...I, step: `${String(txt).trim()} ${what}`, third: d3, sum: !d3, plus: k || undefined }); return sum(r.map((x) => (d3 ? Math.ceil(x / 2) : x))) + k; }
// what great creatures do when they die
async function deathThroes(u) {
  const near = (d) => liveUnits().filter((v) => v !== u && polyDist(polyOf(v), poly(u.lastFp || fpOf(u))) <= d), foes = () => (u.lastFoes || []).map(unitById).filter((v) => v && alive(v));
  if (hasRule(u, 'Too Horrible to Die') && !u.rose) { u.rose = true; const r = await d6Show({ title: `${nameS(u)}: too horrible to die`, step: '4–5: rats pour out of it · 6: it gets up again', roller: u.side, need: 4 }), put = (rf, dmg) => { u.dead = false; u.rf = rf; u.rfDmg = dmg; u.p = u.lastFp.p; u.a = u.lastFp.a; if (G.units.some((v) => v !== u && alive(v) && polysOverlap(polyOf(u), polyOf(v), .03))) unstick(); };
    if (r === 6) { const n = Math.ceil((await d6Show({ title: nameS(u), step: 'It rises with D3 Wounds', roller: u.side, third: true })) / 2); put(1, woundsOf(u) - n); log(`  ${u.name} twitches, and gets up again with ${n} Wound${n === 1 ? '' : 's'}!`, 'hdr'); await ANIM.raise(u, u, 1); return true; } if (r > 3) log('  A tide of rats pours out of the carcass and scatters.', 'hdr'); }
  if (hasRule(u, 'Timmm-berrr')) { const L = foes(); if (L.length) { const c = centre(u.lastFp), arc = (v) => arcOf(u.lastFp, centre(fpOf(v))), t = L[Math.floor(RNG() * L.length)], side = arc(t); await ANIM.fall(u, t); for (const v of L.filter((x) => arc(x) === side)) { const n = await ruleNumber('D6', { title: `${nameS(u)} falls on ${nameS(v)}!`, roller: u.side }); log(`  Timmm-berrr! ${u.name} crashes down on ${v.name}: ${n} hits.`, 'hdr'); await bigHits(u, v, n, u.prof.s || 6, -1, { title: `${nameS(u)} falls`, fight: true }); } } }
  if (hasRule(u, 'Infested')) for (const v of foes()) { const n = await ruleNumber('D6', { title: `${nameS(u)} bursts open`, roller: u.side }); log(`  Things that lived inside ${u.name} swarm over ${v.name}: ${n} hits.`, 'hdr'); await bigHits(u, v, n, 2, -1, { title: 'Infested', fight: true }); }
  if (hasRule(u, 'Explosive Demise')) for (const v of near(6)) { const n = await ruleNumber('D6', { title: `${nameS(u)} goes up in warpfire`, roller: u.side }); log(`  ${u.name} bursts into warpfire and catches ${v.name}: ${n} hits.`, 'hdr'); await bigHits(u, v, n, 5, -2, { title: 'Explosive demise', magic: true }); }
  return false;
}
// Random Movement: it rolls, turns towards somebody and runs. Whoever it reaches is charged.
async function rush(u, decide) {
  const L = liveUnits(1 - u.side).filter((v) => !v.st.fleeing).sort((a, b) => unitDist(u, a) - unitDist(u, b)).slice(0, 4); if (!L.length) return; const pick = await decide('rush', { u, list: L }), t = pick && pick.uid ? pick : L[0], c = centre(fpOf(u)), q = centre(fpOf(t)), r = await rollShow(3, { title: `${nameS(u)} runs wild`, step: '3D6 inches', sum: true, roller: u.side }), d = sum(r); log(`${u.name} runs wild towards ${t.name}: 3D6 ${dstr(r)} = ${d}″`, 'hdr'); u.st.moved = true; const gone = await pursueMove(u, d, Math.atan2(q.y - c.y, q.x - c.x)); if (isEngaged(u)) { u.st.pursuitCharge = false; u.st.chargeIn = gone; for (const e of engagedWith(u)) { const v = unitById(e.uid); if (causesTerror(u) && !causesTerror(v)) await terrorTest(v, u); } }
}
const causesTerror = (u) => hasRule(u, 'Terror');
const canRun = (t) => !isEngaged(t) && !t.st.stupid && !t.st.fleeing && !hasRule(t, 'Immune to Psychology') && !hasRule(t, 'Unbreakable');
async function terrorTest(t, u) { if (!canRun(t)) return false; const r = await ldTest(t, effectiveLd(t), `Terror test (${nameS(u)})`); if (!r.ok) log(`  ${t.name} runs from ${u.name}!`, 'bad'); return !r.ok; }
// lone great monsters that are characters fight as one model
const isSolo = (u) => u.rf === 0 && !u.champ && u.chars.length === 1;
// ===== Fights: who strikes, with what, and what the abilities of each army add =====
const NOKIT = { cc: [], ranged: [] };
const handAP = (rules, kit, pf) => (single(kit) && rules.some((r) => /^(Ensorcelled Weapons|Warpstone Weapons|Gromril Weapons|Obsidian Blades|Khopesh)/i.test(r)) ? -1 : 0); // better blades: only with one ordinary hand weapon
const touchTerror = (t) => hasRule(t, 'Fear') || hasRule(t, 'Terror');
const bannerRage = (u) => (hasRule(u, 'Frenzy') || !!u.kit.frenzy) && (u.st.charged || u.followedTurn === G.turnNo - 1);
const bladeOf = (u, t) => { // the Sentinel's great blade: a sweep for crowds, one deadly blow for the big ones
  const S = u.prof.s + fxm(u, 's'), sweep = ((u.prof.a || 1) + 4) * pBig(S, -2, t, 0, false), stab = (u.prof.a || 1) * pBig(S + 1, -4, t, 0, false) * mwAvg('D3', woundsOf(t)); return stab > sweep ? 'stab' : 'sweep'; };
function attackGroups(u) {
  const eng = engagedWith(u); if (!eng.length) return []; const slots = modelSlots(u), groups = [], enemies = eng.map((e) => ({ ...e, v: unitById(e.uid) })).filter((e) => e.v && alive(e.v)); if (!enemies.length) return [];
  const M = moveOf(u), R = rulesNow(u), frontEng = enemies.filter((e) => e.myEdge === 'front'), fightIdx = new Set(), supportIdx = new Set(), contactIdx = new Map(), chilled = new Set(); for (const e of enemies) { const Q = polyOf(e.v), cold = hasRule(e.v, 'Blizzard Aura'); slots.forEach((s, i) => { if (polyDist(s.poly, Q) < 0.06) { contactIdx.set(i, e.v); if (cold) chilled.add(i); } }); }
  const press = TROOP[u.tt].rules.includes('Press of Battle') && hasRule(u, 'Close Order') && !u.st.charged && !isColumn(u), wk = ccWeapon(u.kit), wm = weaponMods(wk, u.kit, u.st.charged), lance = lanceActive(u), WK = WEAPONS[wk], sup = WK.extraRank && !(WK.noSupportOnCharge && u.st.charged) && !(WK.chargeOnly && !u.st.charged) && u.troop.mpr;
  if (frontEng.length) {
    const Qs = frontEng.map((e) => polyOf(e.v)), gap = (s) => Math.min(...Qs.map((Q) => polyDist(s.poly, Q))), two = press || (lance && u.st.charged); slots.forEach((s, i) => { if ((s.rk === 0 || (s.rk === 1 && two)) && gap(s) <= M) fightIdx.add(i); });
    if (sup) slots.forEach((s, i) => { if (s.rk === (two ? 2 : 1) && gap(s) <= M) supportIdx.add(i); }); // supporting attacks: weapons that fight in an extra rank, only from the rank right behind
  }
  for (const e of enemies.filter((x) => x.myEdge !== 'front')) { // flank or rear: the outer file or rank fights
    const Q = polyOf(e.v), lastF = Math.min(u.files, modelCount(u)) - 1, k = press ? 1 : 0, deep = (s) => (e.myEdge === 'rear' ? ranks(u) - 1 - s.rk : e.myEdge === 'left' ? s.fi : lastF - s.fi); slots.forEach((s, i) => { if (polyDist(s.poly, Q) > M) return; const d = deep(s); if (d <= k) fightIdx.add(i); else if (d === k + 1 && sup && has(R, 'Martial Prowess')) supportIdx.add(i); });
  }
  const pickTarget = (i) => contactIdx.get(i) || (frontEng.length ? frontEng : enemies).map((e) => [polyDist(slots[i].poly, polyOf(e.v)), e.v]).sort((a, b) => a[0] - b[0])[0][1];
  const chargedUs = enemies.some((e) => e.v.st.charged), frontCharge = frontEng.some((e) => e.v.st.charged), ib = chargeIBonus(u), stoic = has(R, 'Stoic Defenders') && chargedUs && !u.st.charged ? 1 : 0, wild = bannerRage(u) ? (has(R, 'Blood Greed') ? 2 : 1) : 0, fi = fxm(u, 'i'), fa = fxm(u, 'a'), slow = has(R, 'Strike Last');
  const quick = (base, wmods, rules, i, kit) => { const sf = has(rules, 'Strike First') || (wmods.W.firstVsCharge && !u.st.charged && frontCharge), sl = wmods.strikeLast || slow || chilled.has(i); if (sf && !sl) return 10; if (sl && !sf) return 1; let I = base + ib + fi + stoic; if ((G.curRound || 1) === 1 && has(rules, 'Elven Reflexes')) I++; if (kit && WEAPONS[ccWeapon(kit)].iWhenCharged && !u.st.charged && frontCharge) I++; return clamp(I, 1, 10); };
  const beastI = (p, i) => (slow || chilled.has(i) ? 1 : clamp((p.i || 1) + ib + fi, 1, 10)); const furious = (rules) => (u.st.charged && u.st.chargeIn >= 3 && has(rules, 'Furious Charge') ? 1 : 0);
  const addG = (o) => { for (const k of ['nFull', 'nOne', 'nPress', 'nSup', 'nChamp']) o[k] = o[k] || 0; o.polys = o.polys || []; if (!o.duel && othersLeft(o.target) < 1) return; const g = groups.find((x) => x.key === o.key && x.target === o.target); if (g) { g.n += o.n; for (const k of ['nFull', 'nOne', 'nPress', 'nSup', 'nChamp']) g[k] += o[k]; g.polys.push(...o.polys); if (o.aEach) g.aEach = o.aEach; } else groups.push(o); };
  const split = rulesOf(R, u.mountProf && u.mountProf.name);
  for (const i of fightIdx) {
    const s = slots[i], kind = s.who.kind, c = kind === 'char' ? u.chars[s.who.i] : null; if (kind === 'char' ? !c || u.st.retired === c : kind === 'champ' && u.st.retired === 'champ') continue; const foe = duelFoe(u, s.who), dk = foe ? { duel: foe, duelMe: G.duel.a === foe ? G.duel.b : G.duel.a } : {}, tgt = foe ? foe.u : pickTarget(i), inContact = !!foe || contactIdx.has(i) || (lance && u.st.charged && !u.bodyProf);
    if (u.bodyProf) { // a chariot: its crew and its beasts
      for (const { prof: cp, n: cn } of u.crews || (u.crewProf ? [{ prof: u.crewProf, n: u.crewN }] : [])) { const ck = crewKit(u, cp), cm = weaponMods(ccWeapon(ck), ck, u.st.charged), a = (cp.a || 1) + (inContact ? furious(split.rider) + wild + fa : 0); addG({ polys: [s.poly], nFull: cn, aEach: Math.max(1, a), key: 'crew' + cp.name, label: cp.name.replace(/ \(x\d\)/, ''), n: cn * (inContact ? Math.max(1, a) : 1), prof: cp, kit: ck, wm: { ...cm, ap: cm.ap + handAP(split.rider, ck) }, I: quick(cp.i || 1, cm, split.rider, i, ck), target: tgt, u, rules: split.rider }); }
      if (u.mountProf) { const tusk = has(R, 'Razor Tusks') && u.st.charged ? -1 : 0, boar = tusker(R, u.mountProf, u); addG({ polys: [s.poly], key: 'beast', label: u.mountProf.name.replace(/ \(x\d\)/, ''), n: u.mountN * (inContact ? u.mountProf.a || 1 : 1), prof: u.mountProf, wm: { ...weaponMods('hand', NOKIT, false), s: boar, ap: tusk - boar }, I: beastI(u.mountProf, i), target: tgt, u, rules: split.mount, mount: true }); } continue;
    }
    let prof = u.prof, kit = u.kit, label = u.prof.name, wmods = wm, rules = split.rider, champ = false; if (kind === 'champ') { prof = u.champProf || u.prof; if (!foe && prof.ws === u.prof.ws && prof.s === u.prof.s && prof.i === u.prof.i) champ = true; else label = prof.name; }
    if (c) { prof = profOf(c); kit = c.kit; label = c.name; rules = u.fxR ? c.rules.concat(u.fxR) : c.rules; wmods = weaponMods(ccWeapon(c.kit), c.kit, u.st.charged); }
    wmods = { ...wmods, ap: wmods.ap + handAP(rules, kit) }; const guard = has(rules, 'Guardians of the Wildwood') && touchTerror(tgt) ? 1 : 0; if (guard) wmods.mw = '2';
    const fur = furious(rules), rage = c && !has(c.rules, 'Frenzy') && !(u.fxR && has(u.fxR, 'Frenzy')) ? 0 : wild; let a = inContact ? Math.max(1, (prof.a || 1) + wmods.extraA + fur + rage + fa + stoic + guard) : 1; if (inContact && kind === 'rf' && has(R, 'Extra Attacks (+remaining')) a += (u.prof.w || 1) - u.rfDmg; const I = quick(prof.i || 1, wmods, rules, i, kit);
    if (kind === 'rf' && isBig(u)) {
      const left = hasRule(u, 'Monster Handlers') ? u.handlers || 0 : 99; for (const { prof: cp, n: cn } of u.crews || []) { const k = Math.min(cn, left); if (!k) continue; const hk = { cc: u.kit.crewCC || [], ranged: [] }, hm = weaponMods(ccWeapon(hk), hk, u.st.charged); addG({ polys: [s.poly], plain: true, key: 'crew' + cp.name, label: cp.name.replace(/ \(x\d\)/, ''), n: k * (cp.a || 1), prof: cp, kit: hk, wm: { ...hm, ap: hm.ap + handAP(split.rider, hk) }, I: quick(cp.i || 1, hm, [], i, hk), target: tgt, u, rules: split.mount }); }
      const sp = { polys: [s.poly], prof, kit, wm: wmods, I, target: tgt, u, rules }; if (has(R, 'Giant Attacks')) { addG({ ...sp, special: 'giant', key: 'giant', label: 'Giant', n: 1 }); continue; } if (has(R, 'Abominable Attacks')) { addG({ ...sp, special: 'abom', dice: u.prof.dice, key: 'abom', label, n: u.prof.a }); continue; } if (u.prof.dice) { addG({ ...sp, special: 'random', dice: u.prof.dice, key: 'random', label, n: u.prof.a }); continue; }
      if (wk === 'greatblade' && u.tt === 'Be') { const b = bladeOf(u, tgt); addG(b === 'stab' ? { ...sp, plain: true, key: 'stab', label: 'Deadly strike', n: a, wm: { ...wmods, s: 1, ap: -4, bane: 0, mw: 'D3' }, rules: rules.concat('Killing Blow', 'Monster Slayer') } : { ...sp, special: 'sweep', key: 'sweep', label: 'Scything blow', n: a, I: 1, wm: { ...wmods, s: 0, ap: -2, bane: 1 } }); continue; }
      if (has(R, 'Tree Whack') && inContact && a > 1) { a--; addG({ ...sp, special: 'whack', key: 'whack', label: 'Tree whack', n: 1 }); } if (kit.maw && inContact && a > 1) { const W = WEAPONS[kit.maw]; a--; addG({ ...sp, plain: true, key: 'maw', label: W.name, n: 1, wm: { ...wmods, s: 0, ap: W.ap || 0, bane: W.bane, mw: W.mw } }); }
    } else if (kind === 'rf' && has(R, 'Tree Whack') && inContact && a > 1) { a--; addG({ special: 'whack', key: 'whack', label: 'Tree whack', n: 1, prof, kit, wm: wmods, I, target: tgt, u, rules, polys: [s.poly] }); }
    else if (kind === 'rf' && has(R, 'Random Attacks') && u.prof.dice && inContact) { addG({ special: 'random', dice: u.prof.dice, key: 'random|' + i, label, n: u.prof.a, prof, kit, wm: wmods, I, target: tgt, u, rules, polys: [s.poly] }); continue; }
    const bonusTxt = inContact ? [wmods.extraA ? '+1 extra weapon' : '', fur ? '+1 Furious Charge' : '', rage ? `+${rage} Frenzy` : '', stoic ? '+1 Stoic Defenders' : '', guard ? '+1 Guardians' : '', fa > 0 ? `+${fa} magic` : fa < 0 ? `−${-fa} magic` : ''].filter(Boolean) : [];
    const rTag = c ? (c.general ? 'gen' : 'char') : kind === 'champ' ? 'champ' : 'unit';
    if (champ) addG({ key: label + '|' + I, label, n: a, prof: u.prof, kit, wm: wmods, I, target: tgt, u, rules, nChamp: a, baseA: u.prof.a || 1, bonusTxt, polys: [s.poly], roleTag: 'champ' }); else addG({ ...dk, key: (foe ? 'duel|' : '') + label + '|' + I, label, n: a, prof, kit, wm: wmods, I, target: tgt, u, rules, nFull: inContact ? 1 : 0, aEach: inContact ? a : undefined, baseA: prof.a || 1, bonusTxt, nOne: !inContact && s.rk === 0 ? 1 : 0, nPress: !inContact && s.rk === 1 ? 1 : 0, polys: [s.poly], hero: kind !== 'rf', roleTag: rTag });
    const mp = c ? c.mountProf : u.mountProf; if (mp) { const b = tusker(c ? c.rules.concat(R) : R, mp, u); addG({ ...dk, polys: [s.poly], key: (foe ? 'duel|' : '') + 'mount:' + mp.name, label: mp.name, n: inContact ? mp.a || 1 : 1, prof: mp, wm: { ...weaponMods('hand', NOKIT, false), s: b, ap: -b }, I: beastI(mp, i), target: tgt, u, rules: c ? (c.mountRules || []) : split.mount, mount: true, roleTag: 'mount' }); }
  }
  for (const i of supportIdx) { if (fightIdx.has(i) || slots[i].who.kind !== 'rf') continue; const wmods = { ...wm, ap: wm.ap + handAP(split.rider, u.kit) }, I = quick(u.prof.i || 1, wmods, split.rider, -1, u.kit); addG({ key: u.prof.name + '|' + I, label: u.prof.name, baseA: u.prof.a || 1, n: 1, prof: u.prof, kit: u.kit, wm: wmods, I, target: pickTarget(i), u, rules: split.rider, nSup: 1, polys: [slots[i].poly] }); }
  return groups;
}
const tusker = (R, mp, u) => (u.st.charged && has(R, 'Tusker Charge') && /boar/i.test(mp.name) ? 1 : 0); // boars hit harder when they charge
// how a unit is hit from: 'front', 'left', 'right' or 'rear' of the enemy
const edgeOn = (u, t) => (engagedWith(u).find((e) => e.uid === t.uid) || {}).theirEdge || 'front';

// ===== Color-Coded Combined Fast-Roll (TOW 1.5 legal: exact individual math, one tray per Initiative step) =====
const ROLE_LABEL = { gen: '♛ General', char: 'Character', champ: 'Champion', mount: 'Mount', unit: 'Unit' };
async function resolveCombinedGroup(bundle, round, causes) {
  if (!bundle || !bundle.length) return 0;
  if (bundle.length === 1) return resolveAttacks(bundle[0], round, causes);
  const mode = (typeof UI !== 'undefined' && UI.diceMode) || 'combined';
  if (mode === 'detailed') { let tot = 0; for (const g of bundle) tot += await resolveAttacks(g, round, causes); return tot; }
  const u = bundle[0].u, t = bundle[0].target;
  if (!alive(t) || othersLeft(t) < 1) return 0;
  ANIM.duel(u, t); await ANIM.scene(bundle[0]); G.striker = u;

  // Explain color-coding once per session in battle log
  if (!UI._diceNoteLogged) {
    UI._diceNoteLogged = true;
    log('ℹ Combined fast-roll: dice are color-coded (Gold = General, Blue = Champion, Emerald = Mount, Steel = Unit) because on the real tabletop models with different WS, S, AP or special rules keep separate rolls.', 'hdr');
  }

  const lead = t.rf < 1 && !t.champ ? t.chars[0] : null;
  const defProf = t.rf > 0 ? (t.bodyProf || t.prof) : t.champ ? (t.champProf || t.prof) : lead ? profOf(lead) : t.prof;
  const defWS = t.rf > 0 && t.bodyProf ? (t.crewProf ? t.crewProf.ws : 3) : defProf.ws;
  const theirWS = clamp((defWS || 1) + fxm(t, 'ws'), 1, 10);
  const defT = clamp((defProf.t || 3) + fxm(t, 't') - rotNear(t), 1, 10);
  const defKit = lead ? lead.kit : t.kit;
  const kitS = WEAPONS[ccWeapon(defKit)].twoHands ? { ...defKit, shield: false } : defKit;
  const dRules = lead ? lead.rules : t.rules;
  const soft = t.troop.inf || ['LCa', 'HCa'].includes(t.tt);

  // Build legend & per-die arrays across all groups in this unit at this Initiative
  const allRolls = [], allTags = [], allNeeds = [], allMeta = [], legendParts = [], rerollMask = [], rerollVals = [];
  const d6 = () => 1 + Math.floor(RNG() * 6);
  for (const g of bundle) {
    const rt = g.roleTag || (g.mount ? 'mount' : 'unit');
    const own = (n) => !g.mount && has(g.rules, n);
    const myWS = clamp((g.prof.ws || 1) + fxm(u, 'ws') + (round === 1 && own('Martial Prowess') ? 1 : 0), 1, 10);
    const mods = [];
    if (u.st.fearFailedVs && u.st.fearFailedVs.includes(t.uid)) mods.push(-1);
    if (fxm(t, 'dodge')) mods.push(-fxm(t, 'dodge'));
    if (fxm(u, 'aim') || ashNear(u)) mods.push(-1);
    const need = clamp(toHitCC(myWS, theirWS) - sum(mods), 2, 7);
    const hitFn = (r) => r !== 1 && (r === 6 || r >= need);
    const hate = !g.mount && (round === 1 || has(g.rules, 'Eternal Hatred')) && hates(g.rules.concat(u.fxR || []), t, !!lead);
    const back = own('Backstab') && edgeOn(u, t) !== 'front';
    const reAll = hate || back;
    const reOnes = !reAll && !g.mount && ((own('Primal Fury') && u.st.pfOk === G.turnNo) || !!fxm(u, 're1') || (own('Ithilmar Weapons') && single(g.kit || NOKIT)));
    const poisoned = g.rules.some((r) => /^Poisoned Attacks(?! \((Javelins|Steed))/i.test(r));
    const wild = own('Bestial Charge') && u.st.charged && u.st.chargeIn >= 3 ? 1 : 0;
    const blood = godOf(g.rules) === 'Khorne' && !g.mount && u.st.charged ? 1 : 0;
    const S = clamp((g.prof.s || 3) + g.wm.s + (g.mount ? Math.min(0, fxm(u, 's')) : fxm(u, 's')) + wild + blood, 1, 10);
    const forge = !g.mount && !!charWith(u, 'Forgefire');
    const choppas = own('Choppas') && u.st.charged;
    const ap = g.wm.ap - (g.mount ? 0 : fxm(u, 'ap')) - (choppas ? 1 : 0);
    const ub = g.rules.find((r) => /^Armour Bane/i.test(r));
    const baneX = Math.max(g.wm.bane || 0, forge ? 2 : 0, fxm(u, 'bane'), ub ? +(ub.match(/\((\d)/) || [0, 1])[1] : 0);
    const fl = forge || g.rules.some((r) => /^Flaming/i.test(r)) || (!g.mount && !!fxm(u, 'flame'));
    const mg = g.mount ? magicRules(u.rules) : isMagic(u, g.rules, g.kit);
    const kb = !g.mount && has(g.rules, 'Killing Blow') && soft;
    const ms = !g.mount && has(g.rules, 'Monster Slayer') && ['MCr', 'Be'].includes(t.tt);
    const cb = kb || ms || (!g.mount && has(g.rules, 'Cleaving Blow') && soft);

    legendParts.push(`<span class="lg-${rt}">${ROLE_LABEL[rt] || rt}: ${g.label} ×${g.n} (${need}+/S${S})</span>`);
    for (let k = 0; k < g.n; k++) {
      let r = d6();
      let rr = null;
      if ((reAll && !hitFn(r)) || (reOnes && r === 1)) {
        rr = d6();
        rerollMask.push(true);
        rerollVals.push(rr);
        r = rr;
      } else {
        rerollMask.push(false);
        rerollVals.push(null);
      }
      allRolls.push(r);
      allTags.push(rt);
      allNeeds.push(need);
      allMeta.push({ g, rt, hit: hitFn(r), pSix: poisoned && r === 6, S, ap, baneX, fl, mg, cb, kb, ms, choppas, own });
    }
  }
  const legendHtml = legendParts.join(' · ');
  const T0 = `${nameS(u)} attack ${nameS(t)}`;
  const sub0 = `Combined Initiative ${bundle[0].I} (${allRolls.length} dice)`;
  if (mode !== 'turbo' && typeof DICE_HOOK === 'function') {
    await DICE_HOOK(allRolls, { title: T0, step: `To hit · ${sub0}`, need: allNeeds[0], needs: allNeeds, tags: allTags, legend: legendHtml, rerollMask, rerollVals, roller: u.side, good: 'hit', strikers: bundle.flatMap((g) => g.polys || []), hint: `Color-coded fast-roll (exact individual WS, S, AP & rules)` });
  }

  // Step 2: Combined To Wound (preserving color tags & per-bucket attribution)
  const hitMeta = allMeta.filter((m) => m.hit);
  await ANIM.strike(bundle[0], hitMeta.length);
  const wRolls = [], wTags = [], wNeeds = [], wMeta = [];
  for (const m of hitMeta) {
    let wn = toWound(m.S, defT);
    if (m.own('Slayer') && (!wn || wn > 4)) wn = 4;
    if (m.pSix && wn) wn = Math.max(2, wn - 2);
    if (!wn) continue;
    let r = d6();
    const ok = r !== 1 && r >= wn;
    wRolls.push(r); wTags.push(m.rt); wNeeds.push(wn);
    wMeta.push({ ...m, r, wn, ok, cut: ok && m.cb && r === 6 });
  }
  if (mode !== 'turbo' && wRolls.length && typeof DICE_HOOK === 'function') {
    await DICE_HOOK(wRolls, { title: T0, step: `To wound · ${sub0}`, need: wNeeds[0], needs: wNeeds, tags: wTags, legend: legendHtml, roller: u.side, good: 'wound', hint: `Exact individual Strength vs T${defT}` });
  }

  const woundsList = wMeta.filter((m) => m.ok);
  await ANIM.wound(bundle[0], woundsList.length);

  // Step 3: Combined Armour Saves
  const svRolls = [], svTags = [], svNeeds = [];
  let unsavedNormal = 0, unsavedCut = 0, anyFl = false, anyMg = false;
  const contrib = {};
  for (const m of woundsList) {
    if (m.fl) anyFl = true;
    if (m.mg) anyMg = true;
    if (m.cut) {
      unsavedCut++;
      contrib[m.rt] = (contrib[m.rt] || 0) + 1;
      continue;
    }
    const sv = saveTarget(kitS, t.tt, m.ap - (m.r === 6 ? m.baneX : 0), true, dRules, true);
    if (sv > 6) {
      unsavedNormal++;
      contrib[m.rt] = (contrib[m.rt] || 0) + 1;
    } else {
      const sr = d6();
      svRolls.push(sr); svTags.push(m.rt); svNeeds.push(sv);
      if (sr === 1 || sr < sv) {
        unsavedNormal++;
        contrib[m.rt] = (contrib[m.rt] || 0) + 1;
      }
    }
  }
  if (mode !== 'turbo' && svRolls.length && typeof DICE_HOOK === 'function') {
    await DICE_HOOK(svRolls, { title: `${t.name} armour saves`, step: `vs ${nameS(u)} (I${bundle[0].I})`, need: svNeeds[0], needs: svNeeds, tags: svTags, legend: legendHtml, roller: t.side, good: 'saved' });
  }

  const totalUnsaved = unsavedNormal + unsavedCut;
  const genNote = contrib.gen ? ` · ♛ General contributed ${contrib.gen} wound${contrib.gen === 1 ? '' : 's'}` : '';
  const summaryParts = Object.entries(contrib).map(([k, v]) => `${ROLE_LABEL[k] || k} ${v}`).join(', ');
  log(`  ⚔ ${nameS(u)} (I${bundle[0].I} combined): ${allRolls.length} attacks → ${hitMeta.length} hits → ${woundsList.length} wounds → ${totalUnsaved} unsaved${summaryParts ? ` (${summaryParts})` : ''}${genNote}`, mode === 'turbo' ? 'hdr' : undefined);
  await ANIM.save(bundle[0], woundsList.length - totalUnsaved);

  G.hitM = anyMg;
  let totalW = 0;
  if (unsavedNormal > 0) {
    const res = await applyWounds(t, unsavedNormal, anyFl, { skip: duelistOf(t) });
    totalW += res.wounds; await ANIM.after(res);
  }
  if (unsavedCut > 0 && alive(t)) {
    const res2 = await applyWounds(t, unsavedCut, anyFl, { skip: duelistOf(t), noRegen: true });
    totalW += res2.wounds; await ANIM.after(res2);
  }
  G.hitM = false;
  causes[u.side] = (causes[u.side] || 0) + totalW;
  await curses(causes);
  return totalW;
}
async function resolveAttacks(g, round, causes) {
  if (g.special) return SPECIAL[g.special](g, round, causes); const u = g.u, t = g.target, opp = g.duel; if (!alive(t) || (opp ? !duelAlive(G.duel) : othersLeft(t) < 1)) return 0; ANIM.duel(u, t); await ANIM.scene(g); G.striker = u;
  const lead = t.rf < 1 && !t.champ ? t.chars[0] : null, defProf = opp ? opp.prof : t.rf > 0 ? (t.bodyProf || t.prof) : t.champ ? (t.champProf || t.prof) : lead ? profOf(lead) : t.prof, defWS = opp ? opp.prof.ws : t.rf > 0 && t.bodyProf ? (t.crewProf ? t.crewProf.ws : 3) : defProf.ws, own = (n) => !g.mount && has(g.rules, n), charged = u.st.charged;
  const myWS = clamp((g.prof.ws || 1) + fxm(u, 'ws') + (round === 1 && own('Martial Prowess') ? 1 : 0), 1, 10), theirWS = clamp((defWS || 1) + fxm(t, 'ws'), 1, 10), mods = []; if (u.st.fearFailedVs && u.st.fearFailedVs.includes(t.uid)) mods.push(['Fear', -1]); if (fxm(t, 'dodge')) mods.push(['magic haze', -fxm(t, 'dodge')]); if (fxm(u, 'aim') || ashNear(u)) mods.push(['blinded', -1]);
  const need = clamp(toHitCC(myWS, theirWS) - sum(mods.map((x) => x[1])), 2, 7), hit = (r) => r !== 1 && (r === 6 || r >= need), T0 = opp ? `Duel: ${g.duelMe.name} against ${opp.name}` : `${nameS(u)} attack ${nameS(t)}`, sub0 = `${g.label} · Initiative ${g.I}`;
  let rolls = await rollShow(g.n, { title: T0, step: `To hit · ${sub0}`, need, roller: u.side, good: 'hit', explain: g.plain ? null : groupExplain(g), strikers: g.polys, strikeKind: g.support ? 'sup' : g.mount ? 'mount' : 'front', hint: `WS${myWS} vs WS${theirWS}${mods.length ? ', ' + mods.map((x) => `${x[0]} ${x[1]}`).join(', ') : ''}: hits on ${need}+` });
  let txt = `  ${u.name}: ${g.label} ×${g.n} (I${g.I}) need ${need}+ to hit ${dstr(rolls)}`;
  // one second try at most: every miss, or only the ones
  const hate = !g.mount && (round === 1 || has(g.rules, 'Eternal Hatred')) && hates(g.rules.concat(u.fxR || []), t, opp && opp.kind === 'char' ? true : !!lead), back = own('Backstab') && !opp && edgeOn(u, t) !== 'front', ghost = own('Ghostsight') && (t.chars.length || rulesNow(t).some((r) => /^(Ward|Regeneration|Daemonic)/i.test(r)) || fxm(t, 'ward') || fxm(t, 'regen')), all = hate ? 'Hatred' : back ? 'Backstab' : ghost ? 'Ghostsight' : '';
  const ones = all || g.mount ? '' : own('Primal Fury') && u.st.pfOk === G.turnNo ? 'Primal Fury' : fxm(u, 're1') ? (u.fx.find((e) => e.m && e.m.re1) || {}).n : own('Ithilmar Weapons') && single(g.kit || NOKIT) ? 'Ithilmar' : ''; const bad = all ? rolls.filter((r) => !hit(r)).length : ones ? rolls.filter((r) => r === 1).length : 0;
  if (bad) { const rr = await rollShow(bad, { title: T0, step: all ? `${all}: re-roll misses` : `${ones}: re-roll 1s`, need, roller: u.side, good: 'hit' }); rolls = rolls.filter((r) => (all ? hit(r) : r !== 1)).concat(rr.map((r) => r + .01)); txt += ` ${all || ones} re-roll ${dstr(rr)}`; }
  if (rulesNow(t).some((r) => /^Daemons? of Nurgle/i.test(r))) { const k = rolls.filter((r) => r === 6).length; if (k) { const rr = await rollShow(k, { title: T0, step: 'Cloud of flies: 6s are rolled again', need, roller: u.side, good: 'hit' }); rolls = rolls.filter((r) => r !== 6).concat(rr); txt += ` cloud of flies ${dstr(rr)}`; } } rolls = rolls.map(Math.floor);
  let hits = rolls.filter(hit).length; const poisoned = g.rules.some((r) => /^Poisoned Attacks(?! \((Javelins|Steed))/i.test(r)); await ANIM.strike(g, hits); let pHits = 0; if (poisoned) { pHits = rolls.filter((r) => r === 6).length; hits -= pHits; } // a natural 6 to hit gives +2 to wound
  const wild = own('Bestial Charge') && charged && u.st.chargeIn >= 3 ? 1 : 0, blood = godOf(g.rules) === 'Khorne' && !g.mount && charged ? 1 : 0, S = clamp((g.prof.s || 3) + g.wm.s + (g.mount ? Math.min(0, fxm(u, 's')) : fxm(u, 's')) + wild + blood, 1, 10), T = clamp((defProf.t || 3) + fxm(t, 't') - rotNear(t), 1, 10); G.hitS = S; let wneed = toWound(S, T); if (own('Slayer') && (!wneed || wneed > 4)) wneed = 4; const pneed = wneed ? Math.max(2, wneed - 2) : 0;
  const choppas = own('Choppas') && charged, again = choppas ? 'Choppas' : own('Murderous') && single(g.kit || NOKIT) ? 'Murderous' : ''; let wounds = [], wrolls = [], pw = [];
  for (const [n, nd, what] of [[Math.max(0, hits), wneed, ''], [pHits, pneed, 'poisoned hits (+2) · ']]) { if (!n || !nd) continue; const r = await rollShow(n, { title: T0, step: `To wound · ${what}${sub0}`, need: nd, roller: u.side, good: 'wound', hint: `Strength ${S} vs Toughness ${T}: wounds on ${nd}+` }); if (what) pw = r; else wrolls = r; let ok = r.filter((x) => x !== 1 && x >= nd); const k = again ? r.filter((x) => x === 1).length : 0; if (k) { const rr = await rollShow(k, { title: T0, step: `${again}: re-roll 1s to wound`, need: nd, roller: u.side, good: 'wound' }); ok = ok.concat(rr.filter((x) => x !== 1 && x >= nd)); txt += ` ${again} re-roll 1s ${dstr(rr)}`; } wounds = wounds.concat(ok); }
  txt += ` → ${hits + pHits} hits${pHits ? ` (${pHits} poisoned: +2 to wound)` : ''}; S${S} vs T${T} need ${wneed ? wneed + '+' : 'impossible'} ${dstr(wrolls)}${pHits && pneed ? ` poisoned ${pneed}+ ${dstr(pw)}` : ''} → ${wounds.length} wounds`; await ANIM.wound(g, wounds.length);
  const forge = !g.mount && !!charWith(u, 'Forgefire'); let ap = g.wm.ap - (g.mount ? 0 : fxm(u, 'ap')) - (choppas ? 1 : 0); if (own('Foe Render') && u.st.pfOk === G.turnNo) ap = Math.min(ap, -2); const ub = g.rules.find((r) => /^Armour Bane/i.test(r)), baneX = Math.max(g.wm.bane || 0, forge ? 2 : 0, fxm(u, 'bane'), ub ? +(ub.match(/\((\d)/) || [0, 1])[1] : 0);
  const fl = forge || g.rules.some((r) => /^Flaming/i.test(r)) || (!g.mount && !!fxm(u, 'flame')); G.hitM = g.mount ? magicRules(u.rules) : isMagic(u, g.rules, g.kit);
  const defKit = opp ? opp.kit : lead ? lead.kit : t.kit, kitS = WEAPONS[ccWeapon(defKit)].twoHands ? { ...defKit, shield: false } : defKit, dRules = opp ? opp.rules : lead ? lead.rules : t.rules, soft = t.troop.inf || ['LCa', 'HCa'].includes(t.tt), kb = !g.mount && has(g.rules, 'Killing Blow') && soft, ms = !g.mount && has(g.rules, 'Monster Slayer') && ['MCr', 'Be'].includes(t.tt), cb = kb || ms || (!g.mount && has(g.rules, 'Cleaving Blow') && soft), cut = cb ? wounds.filter((x) => x === 6).length : 0; // a natural 6 to wound goes through armour and regeneration
  const L = wounds.filter((x) => !(cb && x === 6)), needs = L.map((x) => saveTarget(kitS, t.tt, ap - (x === 6 ? baneX : 0), true, dRules, true)), sv0 = saveTarget(kitS, t.tt, ap, true, dRules, true), can = needs.filter((x) => x <= 6), svRolls = needs.filter((x) => x > 6).map(() => '-'); let unsaved = needs.length - can.length;
  if (can.length) { let sr = await rollShow(can.length, { title: `${t.name} armour saves`, step: `vs ${u.name}`, need: can[0], needs: can, roller: t.side, good: 'saved', hint: `Armour save ${sv0 > 6 ? 'none' : sv0 + '+'}${baneX ? ' (worse vs wounds from natural 6s: Armour Bane)' : ''}` }); sr = await steadySaves(t, opp ? opp.rules : dRules, sr, can, true); sr.forEach((r, i) => { svRolls.push(r); if (r === 1 || r < can[i]) unsaved++; }); }
  unsaved += cut; txt += `; ${cut ? `${cut} ${kb ? 'Killing' : ms ? 'Monster Slaying' : 'Cleaving'} Blow${cut > 1 ? 's' : ''} without a save; ` : ''}save ${sv0 > 6 ? 'none' : sv0 + '+'}${baneX ? ` (Armour Bane ${baneX} on 6s)` : ''} ${dstr(svRolls)} → ${unsaved} unsaved`; log(txt); await ANIM.save(g, wounds.length - unsaved);
  let rest = unsaved - cut; if (g.wm.mw && rest && !opp && woundsOf(t) > 1) rest = sum((await many(g.wm.mw, rest, { title: T0, roller: u.side })).map((x) => Math.min(x, woundsOf(t)))); const deal = (n, o) => (opp ? duelWounds(opp, n, fl, o) : applyWounds(t, n, fl, { skip: duelistOf(t), ...o })); const res = await deal(rest);
  if (cut && alive(t) && (!opp || duelAlive(G.duel))) { const per = kb ? (opp ? opp.w : woundsOf(t)) : ms ? woundsOf(t) - (t.rf > 0 ? t.rfDmg : 0) : g.wm.mw && woundsOf(t) > 1 ? Math.ceil(mwAvg(g.wm.mw, woundsOf(t))) : 1, r2 = await deal(cut * per, { noRegen: true }); res.wounds += r2.wounds; res.slain = (res.slain || 0) + (r2.slain || 0); res.over = (res.over || 0) + (r2.over || 0); }
  G.hitM = false; if (res.over) G.over5[u.side] += res.over; await ANIM.after(res); causes[u.side] = (causes[u.side] || 0) + res.wounds;
  if (res.slain && has(t.rules, 'Deathblow') && !g.thorns && alive(u)) { const q = await bigHits(t, u, res.slain, 3, -1, { title: `${nameS(t)}: deathblow`, fight: true }); causes[t.side] = (causes[t.side] || 0) + q.wounds; } await curses(causes); return res.wounds;
}
// saves of 1 that may be rolled again: gromril, and a wall of shields that did not charge
async function steadySaves(t, rules, sr, needs, fight) { const why = has(rules, 'Gromril Armour') ? 'Gromril' : fight && has(rules, 'Defensive Stance') && !t.st.charged ? 'Defensive Stance' : ''; if (!why) return sr; const k = sr.filter((x) => x === 1).length; if (!k) return sr; const rr = await rollShow(k, { title: `${t.name} armour saves`, step: `${why}: re-roll 1s`, need: needs[0], roller: t.side, good: 'saved' }); let i = 0; return sr.map((x) => (x === 1 ? rr[i++] : x)); }
async function curses(causes) { while (G.curse && G.curse.length) { const u = G.curse.shift(); if (!alive(u)) continue; if ((await ldTest(u, effectiveLd(u), 'Leadership test (Curse of the Necropolis)')).ok) continue; const n = Math.ceil((await d6Show({ title: 'Curse of the Necropolis', step: 'D3 hits', roller: 1 - u.side, third: true })) / 2); G.hitM = true; const q = await bigHits(u, u, n, 2, 0, { title: 'Curse of the Necropolis', by: 'the curse' }); G.hitM = false; if (causes) causes[1 - u.side] = (causes[1 - u.side] || 0) + q.wounds; } }

// ----- what happens before anybody strikes -----
async function beforeBlows(us, decide) {
  for (const u of us) { if (!alive(u)) continue;
    if (anyRule(u, 'Primal Fury')) { const r = await ldTest(u, effectiveLd(u), 'Primal Fury test'); if (r.ok) { u.st.pfOk = G.turnNo; if (r.r[0] === r.r[1] && anyRule(u, 'Blood Rage')) { log(`  Blood Rage! ${u.name} are Frenzied.`, 'ok'); fxAdd(u, { k: 'rage', n: 'Blood Rage', until: 'eot', r: ['Frenzy'] }); } } }
  }
}
// ----- stomping feet, trampling hooves: automatic hits -----
async function autoHits(u, t, n, S, ap, o) { G.hitM = magicRules(u.rules); const q = await bigHits(u, t, n, S, ap, { fight: true, parry: true, ...o }); G.hitM = false; return q; }
async function stomps(u, causes) {
  const r = rulesNow(u).find((x) => /^Stomp Attacks/i.test(x)); if (!r || !alive(u)) return; const Xs = (r.match(/\(([^)]*)\)/) || [0, '1'])[1];
  for (const e of engagedWith(u)) { const t = unitById(e.uid); if (!t || !alive(t) || !(t.troop.inf || t.troop.cav) || othersLeft(t) < 1) continue; const Q = polyOf(t), k = modelSlots(u).filter((s) => polyDist(s.poly, Q) < .06).length; if (!k) continue; const n = k * (await ruleNumber(Xs, { title: `${nameS(u)}: stomp attacks`, roller: u.side })); log(`  ${u.name}: stomp attacks, ${n} automatic hit${n === 1 ? '' : 's'}.`); const sBase = u.mountProf && u.mountProf.s ? u.mountProf.s : (u.prof.s || 3); const res = await autoHits(u, t, n, clamp(sBase + fxm(u, 's'), 1, 10), 0, { title: `${nameS(u)}: stomp attacks` }); causes[u.side] = (causes[u.side] || 0) + res.wounds; return; }
}
// ----- impact hits: each charging model that moved 3″ or more and touches the enemy -----
async function impactHits(u, c, causes) {
  if (!u.st.charged || c.round !== 1 || (u.st.chargeIn || 0) < 3) return; const done = new Set(), R = rulesNow(u);
  for (const e of engagedWith(u)) {
    const t = unitById(e.uid); if (!t || !alive(t)) continue; const Q = polyOf(t), B = new Map(); modelSlots(u).forEach((s, i) => { if (done.has(i) || polyDist(s.poly, Q) > 0.06) return; const ch = s.who.kind === 'char' ? u.chars[s.who.i] : null, rs = ch ? ch.rules : R, r = rs.find((x) => /^Impact Hits/i.test(x)); if (!r) return; done.add(i); const S = clamp((u.bodyProf ? u.bodyProf.s || 4 : (ch ? (ch.mountProf && ch.mountProf.s ? ch.mountProf.s : profOf(ch).s) : (u.mountProf && u.mountProf.s ? u.mountProf.s : u.prof.s)) || 3) + Math.min(0, fxm(u, 's')), 1, 10), k = r.match(/\(([^)]*)\)/) ? r.match(/\(([^)]*)\)/)[1] : '1', ap = has(rs, 'Ogre Charge') ? -Math.max(rankBonus(u), has(rs, 'Bull Charge') ? 1 : 0) : has(rs, 'Bull-gors') || has(rs, 'Bull Charge') ? -1 : 0, key = k + '|' + S + '|' + ap; B.set(key, (B.get(key) || 0) + 1); }); if (!B.size) continue; ANIM.impact(u, t);
    for (const [key, k] of B) { if (!alive(t) || othersLeft(t) < 1) break; const [fRaw, St, ap] = key.split('|'), f = fRaw.replace(/\s*[-–].*$/, '').trim(), m = f.match(/^(\d*)D(\d)(?:\+(\d+))?/i); let n = 0; if (m) { const nd = Math.max(1, +(m[1] || 1)), sides = +m[2], add = +(m[3] || 0), r = await rollShow(k * nd, { title: `${nameS(u)}: impact hits`, step: `${f} hits${k > 1 ? ' each' : ''}`, roller: u.side, sum: sides === 6, plus: sides === 6 ? k * add : undefined, third: sides === 3 }); n = sum(r.map((x) => (sides === 3 ? Math.ceil(x / 2) : x))) + k * add; } else n = k * (+f || 1); log(`  ${u.name}: impact hits (${f}${k > 1 ? ` × ${k} models` : ''}) = ${n} automatic hits${+ap ? `, AP ${ap}` : ''}.`); const res = await autoHits(u, t, n, +St, +ap, { title: `${nameS(u)}: impact hits`, parry: false }); causes[u.side] = (causes[u.side] || 0) + res.wounds; }
  }
}
// ===== Magic: eight lores and the spells of each army =====
// Casting values, ranges and numbers as published for version 1.5; the words are my own.
//   to: self (the wizard's unit) · near (friends within the wizard's Command range) · friend · foe · hero (an enemy character) · spot (a place on the table)
//   until: eot this turn · sot until the wizard's next turn · rip as long as the wizard keeps it going
const S0 = (id, name, type, cv, range, to, v, desc, o = {}) => ({ id, name, type, cv, range, to, v, desc, ...o });
const TILL = { eot: 'this turn', sot: 'until your next turn', rip: 'until it is dispelled' };
const LORES = {
  battle: { name: 'Battle Magic', col: [2.1, .62, .10], text: 'Fire, fists of force and shields of oak', spells: [
    S0('hammerhand', 'Hammerhand', 'assailment', 7, 0, 'foe', 5, 'In a fight: 2D3 hits at Strength 4, AP −2.', { sig: true, hits: { n: '2D3', S: 4, ap: -2 } }),
    S0('fireball', 'Fireball', 'missile', 8, 24, 'foe', 8, '2D6 burning hits at Strength 4.', { hits: { n: '2D6', S: 4, ap: 0, fl: 1 }, look: 'fire' }),
    S0('arrows', 'Curse of Arrow Attraction', 'hex', 7, 21, 'foe', 4, 'Until your next turn everybody who shoots at this unit re-rolls 1s to hit.', { fx: { mark: 1 }, until: 'sot' }),
    S0('pillar', 'Pillar of Fire', 'vortex', 9, 12, 'spot', 7, 'A 3″ whirl of fire that wanders D6″ every turn. Enemies it touches take D3 + 3 burning hits at Strength 3, AP −2. Rough ground.', { until: 'rip', vort: { r: 1.5, rough: 1, move: 'D6', foes: 1, hit: { n: 'D3+3', S: 3, ap: -2, fl: 1 }, look: 'fire' } }),
    S0('urgency', 'Arcane Urgency', 'convey', 9, 15, 'friend', 5, 'In your movement phase: one friendly unit that has already moved may move again.', { only: (t) => t.st.moved && !t.st.charged && !t.st.failedCharge && !t.st.fleeing && !isEngaged(t) && !isWM(t) && !hasRule(t, 'Random Movement') }),
    S0('oaken', 'Oaken Shield', 'enchant', 7, 0, 'self', 7, 'The wizard and his unit get a 5+ ward save until your next turn.', { fx: { ward: 5 }, until: 'sot' }),
    S0('cowardly', 'Curse of Cowardly Flight', 'hex', 8, 15, 'foe', 3, 'The unit takes a Panic test, whatever its nerve. If it fails it gives ground.') ] },
  daemonology: { name: 'Daemonology', col: [1.9, .2, .8], text: 'Daemons answer the call and lend their strength', spells: [
    S0('summoning', 'The Summoning', 'missile', 9, 18, 'foe', 8, '2D6 hits at Strength 4, AP −1.', { sig: true, hits: { n: '2D6', S: 4, ap: -1 } }),
    S0('steed', 'Steed of Shadows', 'convey', 8, 15, 'friend', 5, 'In your movement phase: a friendly foot unit that has not moved yet may fly 12″ this turn.', { fx: { fly: 12 }, until: 'eot', only: (t) => t.troop.inf && !t.st.moved && !t.st.charged && !t.st.fleeing && !isEngaged(t) }),
    S0('gathering', 'Gathering Darkness', 'hex', 9, 12, 'foe', 6, '−2 Initiative and −2 Leadership until your next turn, and it cannot use its General’s Leadership.', { fx: { i: -2, ld: -2, noGen: 1 }, until: 'sot' }),
    S0('familiars', 'Daemonic Familiars', 'assailment', 8, 0, 'foe', 6, 'In a fight: 2D6 hits at Strength 2, no armour save.', { hits: { n: '2D6', S: 2, ap: 0, noArmour: 1 } }),
    S0('vessel', 'Daemonic Vessel', 'enchant', 9, 0, 'self', 7, 'The wizard’s unit gets +1 Strength, +1 Attack and +1 Armour Piercing this turn.', { fx: { s: 1, a: 1, ap: 1 }, until: 'eot' }),
    S0('vchaos', 'Vortex of Chaos', 'vortex', 8, 15, 'spot', 6, 'A 3″ whirl that wanders D6″ every turn. Every unit it touches, friend or foe, takes D6 + 1 hits at Strength 3. Rough ground.', { until: 'rip', vort: { r: 1.5, rough: 1, move: 'D6', hit: { n: 'D6+1', S: 3, ap: 0 }, look: 'chaos' } }),
    S0('vigour', 'Daemonic Vigour', 'enchant', 9, 15, 'friend', 5, 'One friendly unit gets +1 Movement, +1 Toughness and +1 Initiative this turn.', { fx: { m: 1, t: 1, i: 1 }, until: 'eot' }) ] },
  dark: { name: 'Dark Magic', col: [1.1, .12, 1.9], text: 'Pain, terror and black lightning', spells: [
    S0('doombolt', 'Doombolt', 'missile', 8, 24, 'foe', 7, 'A 3″ blast on the unit: those under it are hit on a 4+, Strength 3, AP −2.', { sig: true, blast: { r: 1.5, S: 3, ap: -2 }, look: 'bolt' }),
    S0('pain', 'Word of Pain', 'hex', 10, 18, 'foe', 8, '−1 Strength and −1 Toughness until your next turn.', { fx: { s: -1, t: -1 }, until: 'sot' }),
    S0('corruption', 'Stream of Corruption', 'assailment', 8, 0, 'foe', 5, 'In a fight: a gout of filth, 8″ long. Those under it are hit on a 4+, Strength 3, AP −1.', { gout: { S: 3, ap: -1 } }),
    S0('phantasm', 'Phantasmagoria', 'vortex', 9, 12, 'spot', 5, 'A 3″ window into nightmares that stays where it is. Enemies that end a move within 12″ of it take a Panic test. Dangerous ground.', { until: 'rip', vort: { r: 1.5, risky: 1, fright: 12, look: 'dark' } }),
    S0('battlelust', 'Battle Lust', 'enchant', 9, 12, 'friend', 6, 'One friendly unit is Frenzied and Hates everybody this turn.', { rules: ['Frenzy', 'Hatred (all enemies)'], until: 'eot' }),
    S0('souleater', 'Soul Eater', 'assailment', 7, 0, 'foe', 4, 'In a fight: one hit at Strength 3 that does 3 Wounds, no armour save.', { hits: { n: '1', S: 3, ap: 0, mw: '3', noArmour: 1 } }) ] },
  elementalism: { name: 'Elementalism', col: [.35, 1.5, 1.3], text: 'Storms, stone and living flame', spells: [
    S0('stormcall', 'Storm Call', 'hex', 7, 12, 'foe', 4, '−1 Movement and −1 Initiative until your next turn.', { sig: true, fx: { m: -1, i: -1 }, until: 'sot' }),
    S0('flamesword', 'Flaming Sword', 'assailment', 7, 0, 'foe', 5, 'In a fight: D6 + 1 burning hits at Strength 3.', { hits: { n: 'D6+1', S: 3, ap: 0, fl: 1 }, look: 'fire' }),
    S0('rust', 'Plague of Rust', 'hex', 9, 21, 'foe', 6, 'Its armour is two points worse until your next turn.', { fx: { arm: 2 }, until: 'sot' }),
    S0('spirit', 'Summon Elemental Spirit', 'vortex', 9, 15, 'spot', 7, 'A 3″ spirit that nobody can see through and that wanders D6″ every turn. Enemies it touches take D3 + 3 hits at Strength 4, AP −1. Rough ground.', { until: 'rip', vort: { r: 1.5, rough: 1, blocks: 1, move: 'D6', foes: 1, hit: { n: 'D3+3', S: 4, ap: -1 }, look: 'storm' } }),
    S0('ramparts', 'Earthen Ramparts', 'enchant', 9, 15, 'friend', 5, 'A bank of earth: a 5+ ward save until your next turn, and enemies that charge it get no Initiative bonus. The unit cannot march or charge.', { fx: { ward: 5, noMarch: 1, noCharge: 1, wall: 1 }, until: 'sot' }),
    S0('windblast', 'Wind Blast', 'missile', 8, 15, 'foe', 7, 'D3 + 3 hits at Strength 5, AP −1. Then the unit is blown back 2″.', { hits: { n: 'D3+3', S: 5, ap: -1 }, shove: 1, look: 'storm' }),
    S0('mystic', 'Travel Mystical Pathway', 'convey', 10, 9, 'friend', 5, 'In your movement phase: a friendly unit that has not moved vanishes and steps out again up to 12″ away, at least 6″ from the enemy.', { only: (t) => !t.st.moved && !t.st.charged && !t.st.fleeing && !isEngaged(t) && !isWM(t), then: 'step' }) ] },
  high: { name: 'High Magic', col: [.7, 1.2, 2.4], text: 'The oldest art: shields, white fire and still waters', spells: [
    S0('drain', 'Drain Magic', 'hex', 9, 0, 'self', 5, 'Enemy wizards within 24″ of the caster need 2 more to cast.', { sig: true, fx: { drain: 1 }, until: 'rip' }),
    S0('walk', 'Walk Between Worlds', 'convey', 10, 0, 'self', 3, 'In your movement phase: this turn the wizard’s unit is a mist that only magic can hurt. No ground slows it, and it may move once more after shooting.', { fx: { open: 1 }, rules: ['Ethereal', 'Reserve Move'], until: 'eot' }),
    S0('convocation', 'Fiery Convocation', 'missile', 10, 18, 'foe', 9, 'A 5″ blast that drifts D3 + 1″: those under it are hit on a 4+, burning, Strength 4, AP −2.', { blast: { r: 2.5, sc: 'D3+1', S: 4, ap: -2, fl: 1 }, look: 'fire' }),
    S0('tempest', 'Tempest', 'vortex', 9, 12, 'spot', 5, 'A 3″ storm that stays where it is. Within 6″ of it all ground is rough for the enemy. Dangerous ground.', { until: 'rip', vort: { r: 1.5, risky: 1, slow: 6, look: 'storm' } }),
    S0('unmaking', 'Corporeal Unmaking', 'assailment', 8, 0, 'foe', 5, 'In a fight: D3 hits at Strength 5, no armour save and no regeneration.', { hits: { n: 'D3', S: 5, ap: 0, noArmour: 1, noRegen: 1 } }),
    S0('fury', 'Fury of Khaine', 'enchant', 9, 12, 'friend', 6, 'One friendly unit gets +1 Attack this turn.', { fx: { a: 1 }, until: 'eot' }),
    S0('shield', 'Shield of Saphery', 'enchant', 8, 18, 'friend', 7, 'One friendly unit gets a 5+ ward save this turn.', { fx: { ward: 5 }, until: 'eot' }) ] },
  illusion: { name: 'Illusion', col: [1.5, .6, 2.2], text: 'Nothing is where it seems to be', spells: [
    S0('robe', 'Glittering Robe', 'enchant', 8, 0, 'self', 7, 'Enemies are −1 to hit the wizard’s unit until your next turn.', { sig: true, fx: { dodge: 1 }, until: 'sot' }),
    S0('razor', 'Mind Razor', 'missile', 7, 15, 'foe', 7, 'The unit takes a Leadership test. Passed: D3 hits at Strength 3. Failed: D3 + 3 hits at Strength 4, AP −3.'),
    S0('crystal', 'Column of Crystal', 'vortex', 10, 9, 'spot', 4, 'A 5″ pillar of crystal. Nobody walks through it or sees past it.', { until: 'rip', vort: { r: 2.5, wall: 1, blocks: 1, look: 'crystal' } }),
    S0('confound', 'Confounding Convocation', 'hex', 8, 9, 'foe', 6, 'The unit suffers from Stupidity.', { rules: ['Stupidity'], until: 'rip' }),
    S0('doppel', 'Spectral Doppelganger', 'assailment', 9, 0, 'foe', 6, 'In a fight: the wizard’s doubles strike, 2D6 hits with his own Strength and weapon.'),
    S0('mirage', 'Miasmic Mirage', 'hex', 10, 15, 'foe', 7, '−2 Movement until your next turn, and it cannot march or charge.', { fx: { m: -2, noMarch: 1, noCharge: 1 }, until: 'sot' }) ] },
  necromancy: { name: 'Necromancy', col: [.35, 1.8, .6], text: 'Grave hands, cold winds and the weight of years', spells: [
    S0('dwellers', 'The Dwellers Below', 'assailment', 7, 0, 'foe', 6, 'In a fight: dead hands reach up under a 3″ blast that drifts D3 + 1″. Hit on a 4+, Strength 3.', { sig: true, blast: { r: 1.5, sc: 'D3+1', S: 3, ap: 0 } }),
    S0('cabal', 'Deathly Cabal', 'enchant', 8, 0, 'self', 4, 'Until your next turn the wizard’s unit has a 6+ ward save against ordinary weapons and causes Fear (Terror if it already does).', { until: 'sot' }),
    S0('spirits', 'Unquiet Spirits', 'missile', 8, 15, 'foe', 7, '3D6 hits at Strength 2, no armour save.', { hits: { n: '3D6', S: 2, ap: 0, noArmour: 1 } }),
    S0('svortex', 'Spiritual Vortex', 'vortex', 10, 12, 'spot', 6, 'A 5″ hole of grave cold that stays where it is. Enemies within 8″ have −1 Leadership and cannot use their General’s. Dangerous ground.', { until: 'rip', vort: { r: 2.5, risky: 1, ld: 8, look: 'ghost' } }),
    S0('years', 'Curse of Years', 'hex', 9, 15, 'foe', 8, '−1 Movement, −1 Weapon Skill and −1 Toughness until your next turn.', { fx: { m: -1, ws: -1, t: -1 }, until: 'sot' }),
    S0('leech', 'Spirit Leech', 'hex', 8, 18, 'foe', 5, '−2 Leadership this turn, and no help from its General.', { fx: { ld: -2, noGen: 1 }, until: 'eot' }) ] },
  waaagh: { name: 'Waaagh! Magic', col: [.45, 2.2, .2], text: 'Green fists, green feet, loud noises', spells: [
    S0('fist', 'Fist of Gork', 'assailment', 8, 0, 'foe', 7, 'In a fight: a 5″ blast that drifts D3 + 1″. Hit on a 4+, Strength 4, AP −1.', { sig: true, blast: { r: 2.5, sc: 'D3+1', S: 4, ap: -1 } }),
    S0('glare', 'Vindictive Glare', 'missile', 8, 21, 'foe', 6, 'One hit at Strength 7 that does D3 Wounds, no armour save. He may even glare into a fight.', { any: 1, hits: { n: '1', S: 7, ap: 0, mw: 'D3', noArmour: 1 }, look: 'bolt' }),
    S0('badmoon', "Bad Moon Rizin'", 'hex', 10, 15, 'foe', 6, '−D3 Weapon Skill and −D3 Initiative this turn.', { until: 'eot' }),
    S0('evilsun', "Evil Sun Shinin'", 'enchant', 9, 0, 'near', 7, 'Friends within his Command range re-roll 1s to hit in a fight and get +1 Armour Piercing until your next turn.', { fx: { re1: 1, ap: 1 }, until: 'sot' }),
    S0('erewego', "'Ere We Go!", 'enchant', 8, 0, 'near', 6, 'Friends within his Command range can charge 3″ further and add D3 to the charge roll this turn.'),
    S0('footgork', 'Foot of Gork', 'vortex', 8, 15, 'spot', 7, 'A 5″ footprint that stamps 2D6″ around every turn. Every unit it touches, friend or foe, takes D3 + 3 hits at Strength 5, AP −1. Rough ground.', { until: 'rip', vort: { r: 2.5, rough: 1, move: '2D6', hit: { n: 'D3+3', S: 5, ap: -1 }, look: 'foot' } }) ] },
  // ----- spells of one army: a wizard may take one of these instead of a spell he drew -----
  lady: { name: 'Lore of the Lady', own: 1, col: [2.1, 1.8, .8], spells: [
    S0('ladysgift', "The Lady's Gift", 'enchant', 7, 12, 'friend', 8, 'One friendly unit, even in a fight, gets Regeneration 6+, or 5+ if the casting total is 10 or more.', { cv2: 10, any: 1, fx: { regen: 6 }, fx2: { regen: 5 }, until: 'rip' }),
    S0('gaze', 'Burning Gaze', 'missile', 9, 24, 'foe', 6, 'A line of holy light, 5D6″ long. Every enemy on it takes a Strength 4 hit, no armour save.', { line: { S: 4, ap: 0, noArmour: 1, foes: 1 }, look: 'beam' }),
    S0('wrath', "The Lady's Wrath", 'enchant', 9, 0, 'self', 7, 'The wizard’s unit gets +1 Strength and +1 Armour Piercing in fights.', { fx: { s: 1, ap: 1 }, until: 'rip' }) ] },
  saphery: { name: 'Lore of Saphery', own: 1, col: [.8, 1.4, 2.2], spells: [
    S0('khaine', 'Hand of Khaine', 'assailment', 7, 0, 'foe', 3, 'In a fight: one hit at Strength 4, no armour save.', { hits: { n: '1', S: 4, ap: 0, noArmour: 1 } }),
    S0('aenarion', 'Courage of Aenarion', 'enchant', 10, 15, 'friend', 7, 'One friendly unit is Unbreakable.', { rules: ['Unbreakable'], until: 'rip', any: 1 }) ] },
  naggaroth: { name: 'Lore of Naggaroth', own: 1, col: [.9, .1, 1.6], spells: [
    S0('cursing', 'Cursing Word', 'hex', 9, 12, 'foe', 5, '−1 Weapon Skill, or −1 Ballistic Skill if it is a unit of shooters.', { until: 'rip' }),
    S0('horror', 'Black Horror', 'vortex', 9, 18, 'spot', 7, 'A 5″ cloud that rolls 2D6″ every turn. Enemies it touches take D6 Strength tests and lose a Wound for each one they fail. Dangerous ground.', { until: 'rip', vort: { r: 2.5, risky: 1, move: '2D6', foes: 1, test: 'D6', look: 'dark' } }) ] },
  loren: { name: 'Lore of Athel Loren', own: 1, col: [.6, 1.9, .3], spells: [
    S0('treesing', 'Tree Singing', 'vortex', 7, 15, 'spot', 6, 'A 3″ wood grows (5″ with a casting total of 9 or more). Nobody sees through it, and it is dangerous ground for the enemy.', { cv2: 9, until: 'rip', vort: { r: 1.5, r2: 2.5, rough: 1, risky: 1, foes: 1, gloom: 1, look: 'wood' } }),
    S0('flock', 'Flock of Doom', 'missile', 8, 18, 'foe', 6, 'A 3″ blast of beaks and claws: hit on a 4+, Strength 3, AP −1.', { blast: { r: 1.5, S: 3, ap: -1 }, look: 'swarm' }) ] },
  hornedrat: { name: 'Lore of the Horned Rat', own: 1, col: [.4, 2.2, .5], spells: [
    S0('warplight', 'Warp Lightning', 'missile', 10, 18, 'foe', 8, 'D3 + 1 hits at Strength 5, AP −3.', { hits: { n: 'D3+1', S: 5, ap: -3 }, look: 'bolt' }),
    S0('cloud', 'Cloud of Corruption', 'vortex', 10, 9, 'spot', 6, 'A 3″ cloud that nobody can see through. Enemies within 3″ of it have −1 Toughness. Dangerous ground.', { until: 'rip', vort: { r: 1.5, risky: 1, blocks: 1, rot: 3, look: 'plague' } }) ] },
  undeath: { name: 'Lore of Undeath', own: 1, col: [.4, 1.8, .9], spells: [
    S0('danse', "Vanhal's Danse Macabre", 'enchant', 8, 12, 'friend', 7, 'One friendly undead unit gets +D3 Movement, or +D3 Weapon Skill if it is fighting. With a casting total of 12 or more it gets both, and +D3 Initiative.', { cv2: 12, any: 1, kin: /^Necromantic Undead/i, until: 'eot' }),
    S0('hellvigour', 'Hellish Vigour', 'enchant', 7, -1, 'friend', 5, 'One undead unit within his Command range may move once more after shooting this turn. With a casting total of 10 or more: all of them.', { cv2: 10, kin: /^Necromantic Undead/i, rules: ['Reserve Move'], until: 'eot', allBig: 1 }),
    S0('raisedead', 'Raise Dead', 'enchant', 10, 12, 'spot', 5, 'Zombies claw their way out of the ground: a new unit of 2D3.', { small: 1 }) ] },
  nehekhara: { name: 'Lore of Nehekhara', own: 1, col: [2.2, 1.5, .3], spells: [
    S0('djaf', "Djaf's Incantation", 'enchant', 7, 0, 'near', 7, 'Undead friends within his Command range re-roll 1s to hit in a fight until your next turn.', { kin: /^Nehekharan Undead/i, fx: { re1: 1 }, until: 'sot' }),
    S0('khsar', "Khsar's Incantation", 'enchant', 6, -1, 'friend', 5, 'One undead unit within his Command range may move once more after shooting this turn. With a casting total of 10 or more: all of them.', { cv2: 10, kin: /^Nehekharan Undead/i, rules: ['Reserve Move'], until: 'eot', allBig: 1 }),
    S0('usekhp', "Usekhp's Incantation", 'hex', 9, 15, 'foe', 7, '−1 Strength and −1 Toughness this turn.', { fx: { s: -1, t: -1 }, until: 'eot' }) ] },
  lustria: { name: 'Lore of Lustria', own: 1, col: [.3, 1.9, 1.6], spells: [
    S0('apoth', 'Apotheosis', 'enchant', 10, 24, 'friend', 3, 'A wounded friendly character gets D3 Wounds back, and his unit causes Fear until your next turn. With a casting total of 12 or more: D3 + 1 and Terror.', { cv2: 12, any: 1, only: (t) => t.chars.some((c) => c.w < (c.maxW || c.prof.w || 1)) }),
    S0('monsoon', 'Monsoon', 'vortex', 8, 15, 'spot', 6, 'A 5″ curtain of rain that wanders D6″ every turn. Nobody sees through it. Enemies it soaks are −1 to hit when they shoot this turn. Dangerous ground.', { until: 'rip', vort: { r: 2.5, risky: 1, blocks: 1, move: 'D6', foes: 1, wet: 1, look: 'rain' } }) ] },
  maw: { name: 'Lore of the Great Maw', own: 1, col: [1.8, .5, .2], spells: [
    S0('tooth', 'Toothcracker', 'enchant', 7, 12, 'friend', 8, 'One friendly unit gets +1 Toughness this turn, +2 with a casting total of 10 or more.', { cv2: 10, any: 1, fx: { t: 1 }, fx2: { t: 2 }, until: 'eot' }),
    S0('trollguts', 'Trollguts', 'enchant', 8, 15, 'friend', 8, 'One friendly unit gets Regeneration 6+ until your next turn, 5+ with a casting total of 11 or more.', { cv2: 11, any: 1, fx: { regen: 6 }, fx2: { regen: 5 }, until: 'sot' }) ] },
  chaoslore: { name: 'Lore of Chaos', own: 1, col: [2.2, .4, 1.1], spells: [
    S0('winds', 'Winds of Chaos', 'hex', 7, 21, 'foe', 6, '−1 Movement until your next turn, −2 with a casting total of 9 or more.', { cv2: 9, fx: { m: -1 }, fx2: { m: -2 }, until: 'sot' }) ] },
  daemons: { name: 'Lore of Daemons', own: 1, col: [2.3, .5, 1.7], spells: [
    S0('pink', 'Pink Fire of Tzeentch', 'missile', 8, 18, 'foe', 7, 'D3 + 3 burning hits at Strength 3.', { hits: { n: 'D3+3', S: 3, ap: 0, fl: 1 }, look: 'pinkfire' }),
    S0('mutation', 'Gift of Mutation', 'hex', 8, 12, 'foe', 7, '−D3 Toughness until your next turn. With a casting total of 12 or more also −D3 Strength.', { cv2: 12, until: 'sot' }) ] },
  beasts: { name: 'Lore of Beasts', own: 1, col: [1.6, .9, .2], spells: [
    S0('viletide', 'Viletide', 'missile', 9, 15, 'foe', 7, 'A tide of crawling things: 5D6 hits at Strength 1, AP −2.', { hits: { n: '5D6', S: 1, ap: -2 }, look: 'swarm' }),
    S0('devolve', 'Devolve', 'missile', 8, 15, 'foe', 6, 'The unit takes a Leadership test and loses a Wound for each point it fails by.'),
    S0('ghorok', 'Mantle of Ghorok', 'enchant', 8, 0, 'self', 4, 'The shaman gets +D6 Strength and Attacks this turn. On a 6 it tears him apart instead: no bonus, and he loses a Wound.', { any: 1 }) ] },
  hashut: { name: 'Lore of Hashut', own: 1, col: [2.4, .5, .05], spells: [
    S0('curseh', 'Curse of Hashut', 'missile', 9, 18, 'hero', 5, 'An enemy character takes a Toughness test. Passed: D3 hits at Strength 2. Failed: D3 + 2 hits at Strength 5, no armour save and no regeneration.', { look: 'bolt' }),
    S0('ash', 'Storm of Ash', 'hex', 10, 0, 'self', 7, 'Until your next turn enemies within 9″ of the sorcerer’s unit are −1 to hit.', { fx: { ash: 1 }, until: 'sot' }),
    S0('flamesh', 'Flames of Hashut', 'assailment', 9, 0, 'foe', 6, 'In a fight: D3 + 1 burning hits at Strength 4, AP −1.', { hits: { n: 'D3+1', S: 4, ap: -1, fl: 1 }, look: 'fire' }) ] },
  gork: { name: 'Lore of Gork', own: 1, col: [.45, 2.2, .2], spells: [
    S0('brain', 'Brain Bursta', 'assailment', 9, 0, 'foe', 5, 'In a fight: one hit at Strength 6 that does D3 Wounds, no armour save and no regeneration.', { hits: { n: '1', S: 6, ap: 0, mw: 'D3', noArmour: 1, noRegen: 1 } }),
    S0('gazegork', 'Gaze of Gork', 'missile', 9, 24, 'foe', 7, 'A beam 5D6″ long. Everybody on it, friend or foe, takes a Strength 5 hit, AP −3.', { line: { S: 5, ap: -3 }, look: 'beam' }) ] },
};
const SPELL = new Map(); for (const k in LORES) for (const s of LORES[k].spells) { s.lore = k; SPELL.set(s.id, s); }
// who may learn what: lores he can choose from (the first is the usual one), his army's own spells, the price of a higher Level
const WIZ = {
  astromancer: [['battle', 'elementalism', 'high', 'illusion']], 'daemonsmith-sorcerer': [['daemonology', 'dark', 'elementalism'], 'hashut'], 'daemonic-herald-of-tzeentch': [['daemonology', 'battle', 'dark', 'elementalism', 'illusion'], 'daemons'], butcher: [['battle', 'elementalism', 'illusion'], 'maw', { 2: 35 }], 'skink-priest': [['elementalism', 'battle', 'illusion'], 'lustria'], 'master-necromancer': [['necromancy', 'dark', 'illusion'], 'undeath', { 3: 0, 4: 30 }], 'grey-seer': [['dark', 'battle', 'daemonology', 'elementalism', 'illusion'], 'hornedrat', { 3: 0, 4: 30 }], sorceress: [['dark', 'battle', 'daemonology', 'elementalism', 'illusion'], 'naggaroth'], mage: [['high', 'battle', 'elementalism', 'illusion'], 'saphery'], spellsinger: [['elementalism', 'battle', 'high', 'illusion'], 'loren'], 'mortuary-priest': [['necromancy', 'elementalism', 'illusion'], 'nehekhara'], 'bray-shaman': [['daemonology', 'dark', 'elementalism'], 'beasts'], 'exalted-sorcerer': [['dark', 'battle', 'daemonology'], 'chaoslore'], damsel: [['battle', 'elementalism', 'illusion'], 'lady'], 'master-mage': [['battle', 'elementalism', 'illusion', 'dark', 'daemonology', 'necromancy']], 'orc-weirdboy': [['waaagh', 'battle', 'elementalism'], 'gork'],
};
WIZ['necromantic-acolyte'] = [['necromancy', 'dark', 'illusion'], 'undeath']; WIZ['warlock-engineer'] = [['battle', 'elementalism'], 'hornedrat'];
Object.assign(WIZ, {
  'daemonic-herald-of-nurgle': [['daemonology', 'dark', 'battle'], 'daemons', { 1: 30, 2: 60 }],
  'vampire-count': [['dark', 'illusion', 'necromancy'], 'undeath', { 1: 30, 2: 60 }],
  'wizard-lord': [['battle', 'elementalism', 'illusion', 'dark', 'daemonology', 'necromancy'], null, { 3: 0, 4: 30 }],
  'prophetess': [['battle', 'elementalism', 'illusion'], 'lady', { 3: 0, 4: 30 }],
  'outcast-wizard': [['battle', 'daemonology', 'dark', 'elementalism', 'illusion', 'necromancy'], null, { 1: 0, 2: 30 }],
  'lady-élisse-duachaard': [['elementalism'], 'lady', { 3: 0, 4: 0 }],
  'orc-weirdnob': [['waaagh', 'battle', 'elementalism'], 'gork', { 3: 0, 4: 30 }],
  'goblin-oddnob': [['waaagh', 'battle', 'elementalism'], 'gork', { 3: 0, 4: 30 }],
  'goblin-oddgit': [['waaagh', 'battle', 'elementalism'], 'gork', { 1: 0, 2: 30 }],
  'night-goblin-oddnob': [['waaagh', 'battle', 'elementalism'], 'gork', { 3: 0, 4: 30 }],
  'night-goblin-oddgit': [['waaagh', 'battle', 'elementalism'], 'gork', { 1: 0, 2: 30 }],
  'ogdruz-swampdigga': [['waaagh', 'battle', 'elementalism'], 'gork', { 3: 0, 4: 30 }],
  'troll-hag': [['waaagh', 'battle', 'elementalism'], 'gork', { 1: 0, 2: 30 }],
  'warpfire-dragon': [['battle', 'daemonology', 'dark'], 'chaoslore', { 1: 0, 2: 30, 3: 60 }],
});
const SMALLWIZ = { 'master-necromancer': 'necromantic-acolyte', 'grey-seer': 'warlock-engineer' }; // small armies cannot pay for the great ones
const wizInfo = (c) => { const w = WIZ[c.tpl] || [['battle']]; return { lores: w[0], own: w[1] || null }; };
const wizCost = (tpl, level) => { const w = (WIZ[tpl] || [])[2] || { 2: 30 }; return w[level] || 0; };
// draw as many spells as the wizard has Levels, at random; one of them may be given back for the lore's signature spell or one of the army's own
function drawSpells(c, lore) { const L = LORES[lore].spells.filter((s) => !s.sig).map((s) => s.id), out = []; for (let i = 0; i < c.wizard.level && L.length; i++) out.push(L.splice(Math.floor(RNG() * L.length), 1)[0]); c.wizard.lore = lore; c.wizard.spells = out; c.wizard.swap = null; return out; }
const swapsFor = (c) => [...LORES[c.wizard.lore].spells.filter((s) => s.sig), ...(wizInfo(c).own ? LORES[wizInfo(c).own].spells : [])].filter((s) => !c.wizard.spells.includes(s.id));
function swapSpell(c, out, into) { c.wizard.spells = c.wizard.spells.map((x) => (x === out ? into : x)); c.wizard.swap = into; }
function autoSpells(c) { const I = wizInfo(c), lore = c.wizard && c.wizard.lore && I.lores.includes(c.wizard.lore) ? c.wizard.lore : (RNG() < .6 ? I.lores[0] : I.lores[Math.floor(RNG() * I.lores.length)]); drawSpells(c, lore); const w = (id) => SPELL.get(id).v + RNG() * 4, low = c.wizard.spells.map((id) => [w(id), id]).sort((a, b) => a[0] - b[0])[0], hi = swapsFor(c).map((s) => [w(s.id), s.id]).sort((a, b) => b[0] - a[0])[0]; if (hi && low && hi[0] > low[0]) swapSpell(c, low[1], hi[1]); }

// ---------- wizards ----------
const COMMAND_RANGE = 12;
const cmdRange = (c) => (c.general || c.bsb ? COMMAND_RANGE : profOf(c).ld);
// Scintillating Sorcery: a unit of Pink Horrors throws one spell a turn all by itself, helped by its ranks
const castersIn = (u) => [...u.chars.filter((c) => c.wizard), ...(u.bound ? [u.bound] : [])];
function wizardsOf(side) { const out = []; for (const u of liveUnits(side)) for (const c of castersIn(u)) out.push({ u, c }); return out; }
function magicResist(t) { let n = 0; for (const rs of [t.rules, ...t.chars.map((c) => c.rules)]) for (const r of rs) { const m = r.match(/^Magic Resistance \(-?−?(\d)\)/i); if (m) n = Math.max(n, +m[1]); } return n; }
const lvlBonus = (c) => Math.ceil(c.wizard.level / 2);
function castBonus(u, c) { const L = c.bound ? [['ranks', rankBonus(u)]] : [[`Level ${c.wizard.level}`, lvlBonus(c)]]; if (!c.bound) { if (has(c.rules, 'Mob Rule') && unitStrength(u) >= 10) L.push(['Mob Rule', 1]); if (has(c.rules, 'Daemon of Tzeentch')) L.push(['Tzeentch', 1]); if (has(c.rules, 'Mastery of the Elemental Winds') && liveUnits(u.side).some((v) => v !== u && unitDist(u, v) <= 6 && v.chars.some((x) => has(x.rules, 'Mastery of the Elemental Winds')))) L.push(['shared mastery', 1]); } return L.filter((x) => x[1]); }
const drainOn = (u) => (liveUnits(1 - u.side).some((v) => fxm(v, 'drain') && unitDist(u, v) <= 24) ? 2 : 0);
const cvNow = (u, s) => s.cv + (s.cv ? drainOn(u) : 0);
const RAISE = { arise: S0('raise', 'Arise!', 'raise', 0, 12, 'friend', 9, 'Leadership test on the priest’s own Leadership. If passed, one friendly Undead unit within 12″ gets fallen warriors back: Level + D3 for infantry, Level + 1 for cavalry, Level for chariots and big undead.', { kin: /^Nehekharan Undead/i, any: 1 }), nehek: S0('raise', 'Invocation of Nehek', 'raise', 0, 12, 'friend', 9, 'Leadership test on the necromancer’s own Leadership. If passed, one friendly Undead unit within 12″ gets fallen warriors back: Level + D3 for infantry, Level + 1 for light cavalry, Level for knights and big undead.', { kin: /^Necromantic Undead/i, vc: true, any: 1 }) };
function spellsOf(c) { const L = (c.wizard.spells || []).map((id) => SPELL.get(id)).filter(Boolean), r = (c.rules || []).find((x) => /^(Arise!|Invocation of Nehek)/i.test(x)); if (r) L.unshift(RAISE[/^Arise/i.test(r) ? 'arise' : 'nehek']); return L; }
function raiseLoss(t) { const per = (t.bodyProf || t.prof).w || 1; return (t.startRf - t.rf) * per + t.rfDmg; }
async function raiseDead(u, c, s, t) { // the fallen stand up again: a Leadership test, no casting roll
  G.caster = u; c.raisedTurn = G.turnNo; const q = await ldTest(u, profOf(c).ld, s.name); if (!q.ok) { typeof SFX === 'function' && SFX('fizzle'); return false; } typeof SFX === 'function' && SFX('spell'); const L = c.wizard.level, tt = t.tt; let n = 1;
  if (tt === 'RI' || tt === 'HI') { const d = await d6Show({ title: s.name, step: `Level ${L} + D3 warriors stand up again`, roller: u.side, third: true, plus: L }); n = L + Math.ceil(d / 2); } else if (tt === 'LCa' || (tt === 'HCa' && !s.vc)) n = L + 1; else if (['HCa', 'MI', 'MCa', 'LCh'].includes(tt)) n = L;
  const per = (t.bodyProf || t.prof).w || 1, was = t.rf, more = hasRule(t, 'the Newly Dead') ? 999 : t.startRf; let left = n; while (left > 0) { if (t.rfDmg > 0) { t.rfDmg--; left--; continue; } if (t.rf >= more) break; t.rf++; if (!insideTable(polyOf(t)) || G.units.some((v) => v !== t && alive(v) && polysOverlap(polyOf(t), polyOf(v)))) { t.rf--; break; } const k = Math.min(per, left); t.rfDmg = per - k; left -= k; }
  log(`  ${s.name}: ${t.name} recovers ${n - left} Wound${n - left === 1 ? '' : 's'}${t.rf > was ? `, ${t.rf - was} back on their feet` : ''}.`, 'ok'); await ANIM.raise(u, t, t.rf - was); return true;
}
const PHASE = { hex: 'strategy', enchant: 'strategy', raise: 'strategy', convey: 'move', missile: 'shoot', vortex: 'shoot', assailment: 'combat' };
function canCastNow(u, c, s, phase) {
  if (!alive(u) || u.st.fleeing || u.st.stupid || PHASE[s.type] !== phase || (u.st.retired === c && u.st.sheltered !== c.name)) return false; const eng = isEngaged(u); if (s.type === 'raise') return !eng && c.raisedTurn !== G.turnNo;
  if (G.sides[u.side].drained === G.turnNo || (c.castCount || 0) >= c.wizard.level || (c.castThisTurn || []).includes(s.id)) return false; if (phase === 'strategy') return !eng || s.to === 'self'; if (phase === 'move') return !eng && !u.st.charged && !u.st.failedCharge; if (phase === 'shoot') return !eng && !u.st.marched; return eng;
}
const rangeOf = (u, c, s) => (s.range === -1 ? cmdRange(c) : s.range);
function spellTargets(u, c, s) {
  const R = rangeOf(u, c, s); if (s.to === 'self' || s.to === 'spot') return [u]; if (s.to === 'near') return [u]; if (s.type === 'raise') return liveUnits(u.side).filter((t) => t.rules.some((r) => s.kin.test(r)) && (t === u || unitDist(u, t) <= R) && (raiseLoss(t) > 0 || hasRule(t, 'the Newly Dead')) && !t.st.fleeing);
  if (s.to === 'friend') return liveUnits(u.side).filter((t) => (t === u || unitDist(u, t) <= R) && !t.st.fleeing && (s.any || !isEngaged(t)) && (!s.kin || t.rules.some((r) => s.kin.test(r))) && (!s.only || s.only(t)));
  if (s.type === 'assailment') return engagedWith(u).map((e) => unitById(e.uid)).filter((v) => v && alive(v)); return liveUnits(1 - u.side).filter((t) => unitDist(u, t) <= R && (s.to !== 'hero' || t.chars.length) && (s.type !== 'missile' || ((s.any || !isEngaged(t)) && losInfo(u, t).ok)));
}
function resetMagicTurn() { for (const u of G.units) for (const c of castersIn(u)) { c.castCount = 0; c.castThisTurn = []; } for (const s of G.sides) s.fatedUsed = false; G.tried = []; }

// ---------- casting ----------
async function castSpell(u, c, s, t, decide, spot) { const show = typeof ANIM !== 'undefined' && ANIM.caster && ANIM.on() && !V3.fight; if (show) await ANIM.caster(u); const r = await castSpell0(u, c, s, t, decide, spot); if (show && !V3.fight) await ANIM.unfocus(); return r; }
async function castSpell0(u, c, s, t, decide, spot) {
  if (s.type === 'raise') return raiseDead(u, c, s, t); G.caster = u; c.castCount = (c.castCount || 0) + 1; c.castThisTurn = (c.castThisTurn || []).concat(s.id); const eaten = !c.bound && liveUnits(1 - u.side).some((v) => hasRule(v, 'Soul-eater') && unitDist(u, v) <= 12) ? !(await ldTest(u, profOf(c).ld, 'Leadership test (a Soul-eater is near)')).ok : false;
  const mr = t && t.side !== u.side ? magicResist(t) : 0, L = castBonus(u, c), up = sum(L.map((x) => x[1])), bonus = up - mr, cv = cvNow(u, s), why = [...L.map((x) => `+${x[1]} ${x[0]}`), ...(mr ? [`−${mr} Magic Resistance`] : [])].join(', '); const go = (re) => rollShow(2, { title: `${c.name} casts ${s.name}`, step: re || `2D6${bonus ? ` ${bonus < 0 ? '−' : '+'} ${Math.abs(bonus)}` : ''} must reach ${cv}${cv > s.cv ? ' (Drain Magic +2)' : ''}`, hint: why, sum: true, plus: bonus, min: cv, roller: u.side, good: 'pass' });
  let r = await go(), res = sum(r) + bonus; const side = G.sides[u.side]; if (res < cv && !(r[0] === 6 && r[1] === 6) && !(r[0] === 1 && r[1] === 1)) { const lil = !c.bound && has(c.rules, "Lileath's Blessing") && c.lilTurn !== G.turnNo, hek = !c.bound && has(c.rules, "Hekarti's Blessing") && !c.hekUsed; if (lil || hek) { if (lil) c.lilTurn = G.turnNo; else c.hekUsed = true; log(`  ${lil ? 'Lileath' : 'Hekarti'} smiles on ${c.name}: ${dstr(r)} is rolled again.`, 'ok'); r = await go(`${lil ? "Lileath's" : "Hekarti's"} Blessing: one more try, ${cv} needed`); res = sum(r) + bonus; } }
  const txt = `✦ ${c.name} casts ${s.name}${t && t !== u ? ' on ' + t.name : ''}: 2D6 ${dstr(r)}${why ? ` (${why})` : ''} = ${res} vs casting value ${cv}+`, perfect = r[0] === 6 && r[1] === 6;
  if (r[0] === 1 && r[1] === 1 && !c.bound) { log(txt + ' — MISCAST!', 'bad'); coach('A double 1 on a casting roll is a miscast: the spell goes wrong.'); return miscast(u, c, s, t, false, spot); }
  if (res < cv && !perfect) { typeof SFX === 'function' && SFX('fizzle'); log(txt + ' — FAILS', 'bad'); if (eaten) { log('  The Soul-eater feeds on the failed spell.', 'bad'); return miscast(u, c, s, t, false, spot); } coach(`The total ${res} was below ${cv}, so the spell isn't cast.`); return false; }
  typeof SFX === 'function' && SFX('spell'); log(txt + (perfect ? ' — PERFECT INVOCATION (cannot be dispelled)' : ' — CAST'), 'ok'); if (!perfect && (await tryDispel(u, c, s, res, decide, t))) return false; await applySpell(u, c, s, t, { res: perfect ? 99 : res, spot, decide }); await settleWiped(); if (!G.duel && G.phase !== 'combat') mend(); return true;
}
// who can answer a spell: wizards (18″, from Level 3 on 24″) and runesmiths (18″). One who is fighting can only save his own unit.
function dispellersOf(side, u, t) { const out = []; for (const v of liveUnits(side)) { if (v.st.fleeing || (isEngaged(v) && t !== v)) continue; for (const c of v.chars) { const rune = has(c.rules, 'Rune Lore'), R = c.wizard ? (c.wizard.level >= 3 ? 24 : 18) : rune ? 18 : 0; if (R && (!u || unitDist(v, u) <= R)) out.push({ u: v, c, add: c.wizard ? lvlBonus(c) : 1 }); } } return out.sort((a, b) => b.add - a.add); }
async function tryDispel(u, c, s, res, decide, t) {
  const side = 1 - u.side, sd = G.sides[side], L = dispellersOf(side, u, t), choice = await decide('dispel', { side, caster: u, spell: s, result: res, dispellers: L, target: t, fated: !sd.fatedUsed }); if (!choice || choice === 'none') { log('  No dispel attempt.'); return false; }
  const w = choice === 'fated' ? null : L[0]; if (!w) sd.fatedUsed = true; const add = w ? w.add : 0, who = w ? `${w.c.name} (${w.c.wizard ? 'Wizardly dispel' : 'Rune Lore'})` : 'Fated dispel', r = await rollShow(2, { title: `${who} against ${s.name}`, step: `2D6${add ? ' + ' + add : ''} must beat ${res}`, sum: true, plus: add, min: res + 1, roller: side, good: 'pass' }), tot = sum(r) + add;
  if (w && w.c.wizard && r[0] === 1 && r[1] === 1) { log(`  ${who}: 2D6 ${dstr(r)} — double 1: outclassed in the art, the dispel fails and the dispeller miscasts!`, 'bad'); await miscast(w.u, w.c, null, null, true); return false; }
  const ok = (r[0] === 6 && r[1] === 6) || tot > res; log(`  ${who}: 2D6 ${dstr(r)}${add ? ' + ' + add : ''} = ${tot} vs ${res} — ${ok ? 'DISPELLED' : 'fails'}`, ok ? 'ok' : 'bad'); coach(ok ? 'The dispel roll beat the casting total, so the spell is cancelled.' : 'The dispel had to beat the casting total (not just equal it), so the spell goes off.'); return ok;
}
// a double 1: the magic bursts out of the wizard
async function miscast(u, c, s, t, dispelling = false, spot) {
  if (has(c.rules, "Sorcerer's Curse")) { const T = profOf(c).t, r = await d6Show({ title: `${c.name}: the Sorcerer's Curse`, step: `Toughness test: ${T} or less`, roller: u.side, say: (x) => (x[0] <= T && x[0] < 6 ? '<span class="ok">He resists it</span>' : '<span class="bad">His flesh turns to stone</span>') }); if (r > T || r === 6) { log(`  The Sorcerer's Curse: ${c.name} feels himself turn to stone. He loses a Wound but is tougher from now on (+1 Toughness).`, 'bad'); give(c, 't', 1); hurtChar(u, c, 1); await settleWiped(); return false; } }
  const r = await rollShow(2, { title: `${c.name}: miscast!`, step: 'The magic runs wild: 2D6', sum: true, roller: u.side, hint: '2–4 a great blast · 5–6 a blast · 7 it backfires · 8–12 the spell works, but at a price' }), n = sum(r), T = `  Miscast ${dstr(r)}=${n}: `;
  if (n <= 6) { const big = n <= 4, S = big ? 10 : 6, ap = big ? -4 : -2, R = big ? 2.5 : 1.5, sl = modelSlots(u).find((x) => x.who.kind === 'char' && u.chars[x.who.i] === c), at = sl ? sl.c : centre(fpOf(u)); log(`${T}a ${big ? '5' : '3'}″ blast of raw magic with ${c.name} in the middle, Strength ${S}, AP ${ap}!`, 'bad'); await ANIM.burst(at, R, [1.2, .5, 2.4]); const L = underBlast(at, R); await charHits(u, c, 1, S, ap, { title: `${c.name}: miscast!` }); for (const h of L) { const k = h.n - (h.v === u ? 1 : 0); if (k < 1 || !alive(h.v)) continue; const q = await FIVE({ side: 1 - h.v.side, name: 'The blast' }, k, h.v, 'The magic bursts out'); await bigHits({ side: 1 - h.v.side, name: 'The blast' }, h.v, q, S, ap, { title: 'The magic bursts out', magic: true, by: 'the blast' }); } await settleWiped(); for (const h of L) if (alive(h.v)) { startPhaseCountFor2(h.v); await heavyCasualties(h.v, u); } }
  else if (n === 7) { log(`${T}the spell backfires.`, 'bad'); await charHits(u, c, 1, 4, -1, { title: `${c.name}: miscast!` }); await settleWiped(); }
  else { if (n >= 10) G.sides[u.side].drained = G.turnNo; c.castCount = 99; const what = n >= 10 ? 'no more spells for this army this turn' : `no more spells for ${c.name} this turn`; if (s && !dispelling && (!t || alive(t))) { log(`${T}the spell takes effect, but there are ${what}.`, 'ok'); await applySpell(u, c, s, t, { res: n >= 10 ? 99 : s.cv, spot }); return true; } log(`${T}there are ${what}.`); } return false;
}

// ---------- what the spells do ----------
const bigOf = (s, res) => !!s.cv2 && res >= s.cv2;
async function spellHits(u, t, n, S, ap, o = {}) { if (!alive(t) || n < 1) return { wounds: 0, slain: 0 }; startPhaseCountFor2(t); await ANIM.spell(u, t, { col: o.col, look: o.look, n }); return bigHits(u, t, n, S, ap, { title: o.label, by: o.label, magic: true, fight: !!o.fight, flaming: !!o.fl, noArmour: !!o.noArmour, noRegen: !!o.noRegen, mw: o.mw }); }
const blastAt = async (u, t, s, B) => { // a round blast on a unit, perhaps drifting off
  const slots = modelSlots(t), front = slots.filter((x) => x.rk === 0); let at = s.type === 'assailment' ? (front[Math.floor(front.length / 2)] || slots[0]).c : centre(fpOf(t)); if (B.sc) { const d = await ruleNumber(B.sc, { title: s.name, roller: u.side, what: 'inches of drift' }), hit = (await rollShow(1, { title: s.name, step: 'Scatter die: two sides are a direct hit', faces: ['◎', '◎', '➤', '➤', '➤', '➤'], roller: u.side, say: (x) => (x[0] < 3 ? '<span class="ok">Right on target!</span>' : `It drifts ${d}″`) }))[0] < 3; if (!hit) at = V.add(at, V.mul(fwd(RNG() * Math.PI * 2), d)); }
  await ANIM.spell(u, t, { col: LORES[s.lore].col, look: s.look || 'blast', at, r: B.r }); const L = underBlast(at, B.r).filter((h) => h.v.side !== u.side), out = { wounds: 0, slain: 0 }; if (!L.length) log(`  ${s.name} hits nobody.`); for (const h of L) { startPhaseCountFor2(h.v); const n = (h.mid ? 1 : 0) + (await FIVE(u, h.n - (h.mid ? 1 : 0), h.v, s.name)), q = await bigHits(u, h.v, n, B.S, B.ap, { title: s.name, by: s.name, magic: true, flaming: !!B.fl, fight: s.type === 'assailment' }); out.wounds += q.wounds; out.slain += q.slain; if (s.type !== 'assailment') await heavyCasualties(h.v, u); } return out; };
const owner = (n) => (/s$/i.test(n) ? n + '’' : n + '’s'); // whose turn
const tillTxt = (s, u) => TILL[s.until] && (s.until === 'sot' ? `until ${owner(G.sides[u.side].name)} next turn` : s.until === 'rip' ? 'until it is dispelled' : 'this turn');
const FXW = { ws: 'Weapon Skill', bs: 'Ballistic Skill', s: 'Strength', t: 'Toughness', i: 'Initiative', a: 'Attack', ld: 'Leadership', m: 'Movement', ap: 'Armour Piercing' };
function fxText(m = {}, r) { const L = []; for (const k in m) { const v = m[k]; if (FXW[k]) L.push(`${v > 0 ? '+' : '−'}${Math.abs(v)} ${FXW[k]}`); else if (k === 'ward') L.push(`${v}+ ward save`); else if (k === 'wardN') L.push(`${v}+ ward save against ordinary weapons`); else if (k === 'regen') L.push(`Regeneration ${v}+`); else if (k === 'arm') L.push(`armour ${Math.abs(v)} ${v > 0 ? 'worse' : 'better'}`); else if (k === 'dodge') L.push('enemies are −1 to hit it'); else if (k === 'aim') L.push('−1 to hit'); else if (k === 'fly') L.push(`flies ${v}″`); else if (k === 'noMarch') L.push('cannot march'); else if (k === 'noCharge') L.push('cannot charge'); else if (k === 'noGen') L.push('no help from its General'); else if (k === 're1') L.push('re-rolls 1s to hit'); else if (k === 'mark') L.push('shots at it re-roll 1s'); else if (k === 'cr') L.push(`+${v} combat result`); else if (k === 'ash') L.push('enemies within 9″ are −1 to hit'); else if (k === 'drain') L.push('enemy wizards within 24″ need 2 more'); else if (k === 'wall') L.push('chargers get no Initiative bonus'); } return [...L, ...(r || [])].join(', '); }
async function lay(u, c, s, t, m, r, until) { // put a lasting effect on a unit
  const e = { k: s.id, n: s.name, by: u.uid, cn: c.name, side: u.side, until: until || s.until || 'sot', cv: s.cv, m, r }; if (e.until === 'rip') for (const v of G.units) fxDrop(v, (x) => x.k === s.id && x.by === u.uid && x.cn === c.name, true); fxAdd(t, e); log(`  ${s.name}: ${t.name}: ${fxText(m, r)} (${tillTxt({ until: e.until }, u)}).`, t.side === u.side ? 'ok' : ''); }
async function applySpell(u, c, s, t, o = {}) {
  const big = bigOf(s, o.res || 0), col = LORES[s.lore].col, good = t && t.side === u.side, show = (v) => ANIM.spell(u, v, { col, good: v.side === u.side, look: s.look || (v.side === u.side ? 'bless' : 'curse') }), fight = s.type === 'assailment', add = (q) => { if (fight) { G.spellCR = G.spellCR || {}; G.spellCR[u.side] = (G.spellCR[u.side] || 0) + q.wounds; } }; G.striker = u;
  const duel = fight && G.duel ? (G.duel.a.c === c ? G.duel.b : G.duel.b.c === c ? G.duel.a : null) : null; if (s.hits) {
    const H = s.hits, n = await ruleNumber(H.n, { title: s.name, roller: u.side }); if (duel) { if (duel.c) add({ wounds: await charHits(duel.u, duel.c, n, H.S, H.ap, { ...H, flaming: H.fl, title: s.name }) }); return; }
    const q = await spellHits(u, t, n, H.S, H.ap, { ...H, label: s.name, col, look: s.look, fight }); add(q); if (!fight) { if (s.shove && alive(t) && !isEngaged(t)) shoveBack(u, t); await heavyCasualties(t, u); } return; }
  if (s.blast) { add(await blastAt(u, t, s, s.blast)); return; }
  if (s.gout) { const sl = modelSlots(u).find((x) => x.who.kind === 'char' && u.chars[x.who.i] === c) || modelSlots(u)[0], dir = unitV(V.sub(centre(fpOf(t)), sl.c)), P = flameShape(sl.c, dir), L = underFlame(P).filter((h) => h.v.side !== u.side); await ANIM.spell(u, t, { col, look: 'gout' }); for (const h of L) { const n = await FIVE(u, h.n, h.v, s.name); add(await bigHits(u, h.v, n, s.gout.S, s.gout.ap, { title: s.name, by: s.name, magic: true, fight: true })); } return; }
  if (s.line) { const B = s.line, len = await ruleNumber('5D6', { title: s.name, roller: u.side, what: 'inches: the length of the beam' }), A = fpOf(u).p, dir = unitV(V.sub(centre(fpOf(t)), A)), L = lineModels(u, A, dir, len).filter((h) => !B.foes || h.v.side !== u.side); await ANIM.spell(u, t, { col, look: 'beam', dir, len }); if (!L.length) { log(`  ${s.name}: the beam is ${len}″ long and falls short.`); return; } for (const h of L) { startPhaseCountFor2(h.v); await bigHits(u, h.v, h.n, B.S, B.ap, { title: s.name, by: s.name, magic: true, noArmour: !!B.noArmour }); await heavyCasualties(h.v, u); } return; }
  if (s.vort) { await placeVortex(u, c, s, o.spot || bestSpot(u, c, s), big); return; }
  if (s.to === 'near') { const us = liveUnits(u.side).filter((v) => (v === u || unitDist(u, v) <= cmdRange(c)) && (!s.kin || v.rules.some((r) => s.kin.test(r)))); await show(u); for (const v of us) { if (s.id === 'erewego') v.st.ereWeGo = true; else fxAdd(v, { k: s.id, n: s.name, by: u.uid, cn: c.name, side: u.side, until: s.until, m: s.fx, r: s.rules }); } log(`  ${s.name}: ${us.map((v) => v.name).join(', ')}: ${s.id === 'erewego' ? '+3″ charge range and +D3 to charge rolls this turn' : `${fxText(s.fx, s.rules)} (${tillTxt(s, u)})`}.`, 'ok'); return; }
  if (s.allBig && big) { const us = liveUnits(u.side).filter((v) => (v === u || unitDist(u, v) <= cmdRange(c)) && v.rules.some((r) => s.kin.test(r))); await show(u); for (const v of us) await lay(u, c, s, v, undefined, s.rules); return; }
  if (s.fx || s.rules) { await show(t); await lay(u, c, s, t, big && s.fx2 ? s.fx2 : s.fx, s.rules); return; } const f = MAKE[s.id]; if (f) await f({ u, c, s, t, big, col, show, add, duel, ...o });
}
// blown or scared back 2 inches
function shoveBack(u, t) { const f = unitV(V.sub(centre(fpOf(t)), centre(fpOf(u)))), was = t.p; let d = 0; while (d < 2) { const P = poly({ ...fpOf(t), p: V.add(t.p, V.mul(f, .25)) }); if (!insideTable(P) || houseIn(P) || G.units.some((v) => v !== t && alive(v) && polyDist(P, polyOf(v)) < .3)) break; t.p = V.add(t.p, V.mul(f, .25)); d += .25; } if (d) log(`  ${t.name} is pushed back ${fmt(V.dist(was, t.p))}.`); }
const D3 = async (title, what, u) => ruleNumber('D3', { title, roller: u.side, what });
const MAKE = {
  async cowardly({ u, t, s, show }) { await show(t); const r = await ldTest(t, effectiveLd(t), 'Panic test (Curse of Cowardly Flight)'); if (!r.ok && !isEngaged(t)) shoveBack(u, t); },
  async urgency({ t, show }) { await show(t); t.st.moved = false; t.st.marched = false; log(`  ${t.name} may move again.`, 'ok'); },
  async mystic({ s, t, show, spot }) { const p = spot || stepSpot(t); if (!p) { log(`  ${s.name}: there is no room to step out.`); return; } await show(t); t.p = p; t.st.moved = true; t.st.stepped = true; log(`  ${t.name} steps out of the air somewhere else.`, 'ok'); if (ANIM.jump) await ANIM.jump(t); },
  async razor({ u, t, s, col }) { const ok = (await ldTest(t, effectiveLd(t), 'Leadership test (Mind Razor)')).ok, n = await ruleNumber(ok ? 'D3' : 'D3+3', { title: s.name, roller: u.side }); await spellHits(u, t, n, ok ? 3 : 4, ok ? 0 : -3, { label: s.name, col }); await heavyCasualties(t, u); },
  async doppel({ u, c, t, s, col, add, duel }) { const n = await ruleNumber('2D6', { title: s.name, roller: u.side }), wm = weaponMods(ccWeapon(c.kit), c.kit, u.st.charged), S = clamp(profOf(c).s + wm.s, 1, 10); if (duel) { if (duel.c) add({ wounds: await charHits(duel.u, duel.c, n, S, wm.ap, { title: s.name }) }); return; } add(await spellHits(u, t, n, S, wm.ap, { label: s.name, col, fight: true })); },
  async cabal({ u, c, s, show }) { await show(u); await lay(u, c, s, u, { wardN: 6 }, [hasRule(u, 'Fear') ? 'Terror' : 'Fear']); },
  async badmoon({ u, c, s, t, show }) { await show(t); const a = await D3(s.name, 'off Weapon Skill', u), b = await D3(s.name, 'off Initiative', u); await lay(u, c, s, t, { ws: -a, i: -b }); },
  async cursing({ u, c, s, t, show }) { await show(t); await lay(u, c, s, t, gunOf(t) && !isEngaged(t) ? { bs: -1 } : { ws: -1 }); },
  async danse({ u, c, s, t, big, show }) { await show(t); const f = isEngaged(t), m = {}; if (!f || big) m.m = await D3(s.name, 'Movement', u); if (f || big) m.ws = await D3(s.name, 'Weapon Skill', u); if (big) m.i = await D3(s.name, 'Initiative', u); await lay(u, c, s, t, m); },
  async mutation({ u, c, s, t, big, show }) { await show(t); const m = { t: -(await D3(s.name, 'off Toughness', u)) }; if (big) m.s = -(await D3(s.name, 'off Strength', u)); await lay(u, c, s, t, m); },
  async apoth({ u, c, s, t, big, show }) { await show(t); const h = t.chars.filter((x) => x.w < x.prof.w).sort((a, b) => b.points - a.points)[0]; if (h) { const n = Math.min(h.prof.w - h.w, (await D3(s.name, 'Wounds', u)) + (big ? 1 : 0)); h.w += n; log(`  ${h.name} gets ${n} Wound${n === 1 ? '' : 's'} back.`, 'ok'); } await lay(u, c, s, t, {}, [big ? 'Terror' : 'Fear'], 'sot'); },
  async devolve({ u, t, s, col }) { startPhaseCountFor2(t); const ld = effectiveLd(t), r = await rollShow(2, { title: s.name, step: `${nameS(t)}: Leadership test, ${ld} or less`, sum: true, max: ld, roller: t.side, good: 'pass' }), n = sum(r) - ld; if (n <= 0) { log(`  ${s.name}: ${t.name} keeps its shape ${dstr(r)}.`); return; } log(`  ${s.name}: ${t.name} fails by ${n} ${dstr(r)} and loses ${n} Wound${n === 1 ? '' : 's'}.`, 'bad'); await ANIM.spell(u, t, { col, n }); G.hitM = true; G.hitS = 3; const q = await applyWounds(t, n, false); G.hitM = false; t.st.phaseLosses = (t.st.phaseLosses || 0) + q.slain; await heavyCasualties(t, u); },
  async ghorok({ u, c, s, show }) { await show(u); const r = await d6Show({ title: s.name, step: 'D6 more Strength and Attacks; a 6 tears him apart', roller: u.side }); if (r === 6) { log(`  The beast inside breaks free: ${c.name} gets nothing and is hurt.`, 'bad'); hurtChar(u, c, 1); await settleWiped(); return; } give(c, 's', r, 'eot'); give(c, 'a', r, 'eot'); log(`  ${c.name} swells with bestial might: +${r} Strength and Attacks this turn.`, 'ok'); },
  async curseh({ u, t, s, col }) { const h = t.chars.slice().sort((a, b) => b.points - a.points)[0]; if (!h) return; const T = profOf(h).t, r = await d6Show({ title: `${h.name}: ${s.name}`, step: `Toughness test: ${T} or less`, roller: t.side, say: (x) => (x[0] <= T && x[0] < 6 ? '<span class="ok">He fights it off</span>' : '<span class="bad">He burns from inside</span>') }), ok = r <= T && r < 6, n = await ruleNumber(ok ? 'D3' : 'D3+2', { title: s.name, roller: u.side }); await ANIM.spell(u, t, { col, look: 'bolt' }); await charHits(t, h, n, ok ? 2 : 5, 0, { title: s.name, noArmour: !ok, noRegen: !ok }); await settleWiped(); },
  async raisedead({ u, c, s, show, spot }) { const tpl = 'zombies', n = sum((await rollShow(2, { title: s.name, step: '2D3 zombies', roller: u.side, third: true })).map((x) => Math.ceil(x / 2))), z = buildUnit(u.side, u.army, { tpl, size: n, files: Math.min(5, n), label: 'Risen Zombies' }); const p = spot || roomNear(u, z, 12); if (!p) { log('  The ground stirs, but there is no room.'); return; } z.p = p; z.a = u.a; z.points = 0; z.risen = true; z.st.moved = true; z.st.reserved = true; G.units.push(z); log(`  ${n} zombies claw their way out of the ground.`, 'ok'); await show(u); await ANIM.raise(u, z, n); },
};
// a free place for a new or a wandering unit
function roomNear(u, z, R) { const A = centre(fpOf(u)), P0 = polyOf(u); let best = null; for (let r = 2; r <= R + 4; r += 1) for (let k = 0; k < 20; k++) { const a = u.a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 10, p = V.add(A, V.mul(fwd(a), r)), P = poly({ ...fpOf(z), p, a: u.a }); if (polyDist(P, P0) > R || !insideTable(P) || houseIn(P) || G.units.some((v) => alive(v) && polyDist(P, polyOf(v)) <= 1.05)) continue; const d = Math.min(99, ...liveUnits(1 - u.side).map((v) => polyDist(P, polyOf(v)))); if (d < 1.1) continue; if (!best || d < best.d) best = { p, d }; } return best && best.p; }
const stepOk = (t, p) => { const P = poly({ ...fpOf(t), p }); return V.dist(p, t.p) <= 12.01 && insideTable(P) && !houseIn(P) && liveUnits(1 - t.side).every((v) => polyDist(P, polyOf(v)) > 6) && !G.units.some((v) => v !== t && alive(v) && polyDist(P, polyOf(v)) <= 1); };
function stepSpot(t) { const e = nearestEnemy(t); if (!e) return null; let best = null; for (let r = 3; r <= 12; r += 1.5) for (let k = -4; k <= 4; k++) { const p = V.add(t.p, V.mul(fwd(t.a + k * .3), r)); if (!stepOk(t, p)) continue; const d = V.dist(p, centre(fpOf(e))); if (!best || d < best.d) best = { p, d }; } return best && best.p; }

// ---------- whirls of magic on the table ----------
const circle = (p, r, n = 16) => Array.from({ length: n }, (_, i) => ({ x: p.x + Math.cos(i / n * Math.PI * 2) * r, y: p.y + Math.sin(i / n * Math.PI * 2) * r }));
const VPOLY = new Map(); function vortPoly(v) { const k = v.id + '|' + v.p.x.toFixed(2) + '|' + v.p.y.toFixed(2) + '|' + v.r; if (!VPOLY.has(k)) { if (VPOLY.size > 60) VPOLY.clear(); VPOLY.set(k, circle(v.p, v.r)); } return VPOLY.get(k); }
const VTERR = new Map(); function vortTerr() { const out = []; for (const v of G.vort || []) { const k = v.id + '|' + v.p.x.toFixed(2) + '|' + v.p.y.toFixed(2); if (!VTERR.has(k)) { if (VTERR.size > 60) VTERR.clear(); const f = { kind: 'vortex', v }, base = { f, kind: 'vortex', polys: [vortPoly(v)] }, L = [{ ...base, difficult: !v.wall, risky: !!v.risky, impassable: !!v.wall, blocks: !!v.blocks, gloom: !!v.gloom }]; if (v.slow) L.push({ f, kind: 'vortex', polys: [circle(v.p, v.r + v.slow, 20)], difficult: true, ok: v.side }); VTERR.set(k, L); } out.push(...VTERR.get(k)); } return out; }
const roughFor = (u) => { if (fxm(u, 'open') || hasRule(u, 'Ethereal')) return () => false; const wet = hasRule(u, 'Aquatic'); return (T) => T.difficult && T.ok !== u.side && !(wet && (T.kind === 'river' || T.kind === 'pond')); };
const rotNear = (v) => (G.vort && G.vort.some((x) => x.rot && x.side !== v.side && polyDist(polyOf(v), vortPoly(x)) <= x.rot) ? 1 : 0);
const ashNear = (v) => G.units.some((x) => x.side !== v.side && x.fxc && x.fxc.ash && alive(x) && unitDist(x, v) <= 9);
const vortFree = (v, p) => { const P = circle(p, v.r); return insideTable(P, -.01) && !G.units.some((u) => alive(u) && polyDist(polyOf(u), P) <= .02) && !(G.vort || []).some((x) => x.id !== v.id && V.dist(x.p, p) < x.r + v.r); };
const spotOk = (u, c, s, p, big) => { const d = Math.min(...polyOf(u).map((q, i, L) => segPointDist(p, q, L[(i + 1) % 4]))), r = s.vort ? (big && s.vort.r2) || s.vort.r : .8; return (pointInPoly(p, polyOf(u)) || d <= rangeOf(u, c, s)) && vortFree({ r, id: 0 }, p); };
// where the computer puts it: next to whoever it wants to hurt, and away from its own
function bestSpot(u, c, s) { let best = null; const R = rangeOf(u, c, s), r = s.vort ? s.vort.r : 1, foes = liveUnits(1 - u.side).filter((v) => unitDist(u, v) <= R + 6), own = liveUnits(u.side), W = s.vort || {}; for (const t of foes) for (let k = 0; k < 12; k++) for (const g of [.3, 1.4]) { const f = fpOf(t), q = centre(f), a = k / 12 * Math.PI * 2; let p = V.add(q, V.mul(fwd(a), Math.max(f.w, f.d) / 2 + r + 1.6)); const P = polyOf(t); for (let i = 0; i < 24 && polyDist(circle(p, r), P) > g; i++) p = V.add(p, V.mul(unitV(V.sub(q, p)), .4)); if (!spotOk(u, c, s, p)) continue; let v = 0; for (const x of foes) { const d = polyDist(polyOf(x), circle(p, r)); if (d < 4) v += (4 - d) * Math.min(300, x.points) / 100; const l = local(fpOf(x), p); if (l.y > 0 && l.y < 10 && Math.abs(l.x) < fpOf(x).w / 2 + r && (W.rough || W.risky || W.wall)) v += 2; } for (const x of own) { const d = polyDist(polyOf(x), circle(p, r)), m = W.move ? 6 : 2; if (d < m && !W.foes) v -= (m - d) * Math.min(300, x.points) / 90; } if (!best || v > best.v) best = { p, v }; } return best && best.v > 0 ? best.p : null; }
async function placeVortex(u, c, s, p, big) { if (!p) { log(`  ${s.name}: there is no place for it.`); return; } const W = s.vort; G.vort = (G.vort || []).filter((v) => !(v.k === s.id && v.by === u.uid && v.cn === c.name)); const v = { id: G.uidSeq++, k: s.id, n: s.name, by: u.uid, cn: c.name, side: u.side, cv: s.cv, p: { x: p.x, y: p.y }, ...W, r: (big && W.r2) || W.r }; delete v.r2; G.vort.push(v); log(`  ${s.name} appears on the battlefield. It stays until it is dispelled or its wizard falls.`, 'hdr'); await ANIM.vortex(u, v); }
async function touchVortex(v, t, moved) { // what happens to a unit that is run over by it, or that runs through it
  const u = unitById(v.by) || { side: v.side, name: v.n }; if (!alive(t) || (v.foes && t.side === v.side)) return; startPhaseCountFor2(t); if (v.hit) { const n = await ruleNumber(v.hit.n, { title: `${v.n}: ${nameS(t)}`, roller: v.side }); log(`  ${v.n} ${moved ? `rolls over ${t.name}` : `catches ${t.name}`}: ${n} hits.`, 'hdr'); await ANIM.spell(null, t, { look: v.look === 'fire' ? 'fire' : 'burst', col: LORES[SPELL.get(v.k).lore].col, n }); await bigHits({ side: v.side, name: v.n }, t, n, v.hit.S, v.hit.ap, { title: v.n, by: v.n, magic: true, flaming: !!v.hit.fl }); await heavyCasualties(t, u.uid ? u : null); }
  if (v.test) { const S = clamp(((t.bodyProf || t.prof).s || 3) + fxm(t, 's'), 1, 5), n = await ruleNumber(v.test, { title: `${v.n}: ${nameS(t)}`, roller: v.side, what: 'Strength tests' }), r = await rollShow(n, { title: `${v.n}: ${nameS(t)}`, step: `Strength tests: ${S} or less holds on`, roller: t.side, say: (x) => `${x.filter((q) => q > S).length} dragged under` }), k = r.filter((x) => x > S).length; log(`  ${v.n} rolls over ${t.name}: ${k} of ${n} Strength tests failed ${dstr(r)}.`, 'hdr'); if (k) { await ANIM.spell(null, t, { look: 'burst', col: [.7, .1, 1.3], n: k }); G.hitM = true; G.hitS = 4; const q = await applyWounds(t, k, false); G.hitM = false; t.st.phaseLosses = (t.st.phaseLosses || 0) + q.slain; await heavyCasualties(t, u.uid ? u : null); } }
  if (v.wet) { fxAdd(t, { k: 'wet', n: 'Soaked', side: v.side, until: 'eot', m: { aim: 1 } }); log(`  ${t.name} is soaked: −1 to hit when it shoots this turn.`); }
}
async function riskyGround(t, k, name) { if (k < 1 || !alive(t)) return; const r = await rollShow(k, { title: `${nameS(t)}: dangerous ground`, step: `${name}: each 1 costs a Wound`, roller: t.side, say: (x) => { const n = x.filter((q) => q === 1).length; return n ? `<span class="bad">${n} hurt</span>` : '<span class="ok">All get through</span>'; } }), n = r.filter((x) => x === 1).length; log(`  ${t.name} crosses dangerous ground (${name}): ${dstr(r)} → ${n} Wound${n === 1 ? '' : 's'}.`, n ? 'bad' : ''); if (n) { startPhaseCountFor2(t); const q = await applyWounds(t, n, false, { raw: true }); t.st.phaseLosses = (t.st.phaseLosses || 0) + q.slain; await heavyCasualties(t, null); } }
// at the start of every turn the restless ones wander
async function vortexTurn() {
  for (const v of [...(G.vort || [])]) { if (!v.move || !G.vort.includes(v)) continue; const d = await ruleNumber(v.move, { title: v.n, roller: v.side, what: 'inches, in any direction' }), p0 = v.p, dir = fwd(RNG() * Math.PI * 2), p1 = V.add(p0, V.mul(dir, d)); log(`${v.n} wanders ${d}″.`, 'hdr'); const path = [...circle(p0, v.r, 10), ...circle(p1, v.r, 10)], L = liveUnits().filter((t) => hullHits(path, polyOf(t))); v.p = p1; await ANIM.vortex(null, v, p0); for (const t of L) await touchVortex(v, t, true); if (!insideTable(circle(v.p, .1), v.r)) { G.vort = G.vort.filter((x) => x !== v); log(`  ${v.n} leaves the table and is gone.`); await ANIM.vortex(null, null); continue; }
    if (!vortFree(v, v.p)) { let q = null; for (let r = .25; r < 14 && !q; r += .25) for (let k = 0; k < 24; k++) { const c = V.add(v.p, V.mul(fwd(k / 24 * Math.PI * 2), r)); if (vortFree(v, c)) { q = c; break; } } if (q) v.p = q; else { G.vort = G.vort.filter((x) => x !== v); log(`  ${v.n} finds no room and is gone.`); } await ANIM.vortex(null, v); } await settleWiped(); }
  mend();
}
// who has run through one since the last look? snap = passSnap() before the moves
const passSnap = () => (G.vort && G.vort.length ? new Map(liveUnits().map((u) => [u.uid, { P: polyOf(u), c: modelSlots(u).map((s) => s.c) }])) : null);
async function passThrough(snap) {
  if (!snap || !G.vort || !G.vort.length) return; for (const u of liveUnits()) { const was = snap.get(u.uid); if (!was) continue; const c = modelSlots(u).map((s) => s.c), P = polyOf(u); if (!c.some((q, i) => V.dist(q, was.c[Math.min(i, was.c.length - 1)]) > .4)) continue; const fly = flyOf(u), pts = fly ? P : [...was.P, ...P];
    for (const v of [...G.vort]) { if (!alive(u) || !G.vort.includes(v)) continue; if (v.fright && v.side !== u.side && !isEngaged(u) && !u.st.fleeing && !u.st.panicked && !hasRule(u, 'Immune to Psychology') && !hasRule(u, 'Unbreakable') && polyDist(P, vortPoly(v)) <= v.fright) await panicTest(u, `Panic test (${v.n})`, unitById(v.by) || nearestEnemy(u)); if (!alive(u) || v.wall || !hullHits(pts, vortPoly(v))) continue; const k = c.filter((q, i) => segPointDist(v.p, fly ? q : was.c[Math.min(i, was.c.length - 1)], q) < v.r + u.base.w * .4).length; if (!k) continue; if (v.risky && !hasRule(u, 'Ethereal') && !(v.look === 'wood' && v.side === u.side)) await riskyGround(u, k, v.n); if (alive(u) && (v.hit || v.test || v.wet)) await touchVortex(v, u, false); } } await settleWiped(); mend();
}
const mend = () => { for (const c of [...G.combats]) closeRanks(c); };
// ---------- ending the enemy's lasting spells ----------
function ripList(side) { const out = []; for (const u of liveUnits()) for (const e of u.fx || []) if (e.until === 'rip' && e.side !== side && !out.some((x) => x.e && x.e.k === e.k && x.e.by === e.by && x.e.cn === e.cn)) out.push({ key: e.k + e.by + e.cn, n: e.n, cv: e.cv, u, e, txt: `on ${nameS(u)}` }); for (const v of G.vort || []) if (v.side !== side) out.push({ key: 'v' + v.id, n: v.n, cv: v.cv, v, txt: 'on the table' }); return out; }
const canTry = (side, x) => !(G.tried || []).includes(x.key) && dispellersOf(side, null, null).length > 0;
async function endSpell(side, x) { const w = dispellersOf(side, null, null)[0]; if (!w) return false; (G.tried = G.tried || []).push(x.key); const r = await rollShow(2, { title: `${w.c.name} against ${x.n}`, step: `2D6 + ${w.add} must beat ${x.cv}`, sum: true, plus: w.add, min: x.cv + 1, roller: side, good: 'pass' }), tot = sum(r) + w.add, ok = tot > x.cv || (r[0] === 6 && r[1] === 6); log(`✦ ${w.c.name} tries to end ${x.n}: 2D6 ${dstr(r)} + ${w.add} = ${tot} against ${x.cv} — ${ok ? 'IT IS GONE' : 'it goes on'}`, ok ? 'ok' : 'bad'); if (!ok) return false; typeof SFX === 'function' && SFX('fizzle'); if (x.v) { G.vort = G.vort.filter((v) => v !== x.v); await ANIM.vortex(null, null); } else for (const u of G.units) fxDrop(u, (e) => e.k === x.e.k && e.by === x.e.by && e.cn === x.e.cn && e.until === 'rip', true); return true; }
function startPhaseCountFor2(t) { if (t.st.phaseStart == null) t.st.phaseStart = modelCount(t); }
function coach(msg) { log('💡 ' + msg, 'coach'); }

// ---------- the computer's magic ----------
const avgN = (txt) => { const m = String(txt).match(/^(\d*)D(\d)(?:\+(\d+))?/i); return m ? (+m[1] || 1) * (m[2] === '3' ? 2 : 3.5) + +(m[3] || 0) : +txt; };
const pCast = (u, c, s, t) => { const b = sum(castBonus(u, c).map((x) => x[1])) - (t && t.side !== u.side ? magicResist(t) : 0); return chanceOver(cvNow(u, s) - b - 1); };
// what a spell is likely to be worth, in points
function spellGain(u, c, s, t) {
  const W = (v) => unitPrice(v), foe = t && t.side !== u.side, near = (v, d) => isEngaged(v) || enemyWithin(v, d), pow = (v) => Math.min(v.points, 320); let g = 0;
  if (s.hits) { const H = s.hits, n = avgN(H.n); g = n * pBig(H.S, H.noArmour ? -9 : H.ap, t) * mwAvg(H.mw || '', woundsOf(t)) * W(t); if (n > modelCount(t) * .5 && !hasRule(t, 'Immune to Psychology')) g += t.points * .06; } else if (s.blast) { const L = underBlast(centre(fpOf(t)), s.blast.r).filter((h) => h.v === t); g = (L[0] ? L[0].n : 1) * .5 * (s.blast.sc ? .75 : 1) * pBig(s.blast.S, s.blast.ap, t) * W(t); } else if (s.gout) g = Math.min(8, modelCount(t)) * .5 * pBig(s.gout.S, s.gout.ap, t) * W(t); else if (s.line) { const A = fpOf(u).p, L = lineModels(u, A, unitV(V.sub(centre(fpOf(t)), A)), 17); g = L.reduce((a, h) => a + (h.v.side === u.side ? (s.line.foes ? 0 : -1.4) : 1) * h.n * pBig(s.line.S, s.line.noArmour ? -9 : s.line.ap, h.v) * W(h.v), 0); } else if (s.vort) g = bestSpot(u, c, s) ? (s.vort.hit ? avgN(s.vort.hit.n) * 4 : 12) + (s.vort.move ? 5 : 0) : 0;
  else if (s.to === 'near') { const us = liveUnits(u.side).filter((v) => v === u || unitDist(u, v) <= cmdRange(c)); g = us.reduce((a, v) => a + (s.id === 'erewego' ? (canDeclareCharge(v) && enemyWithin(v, chargeSpan(v).max + 3) ? 9 : 0) : near(v, 9) ? pow(v) * .06 : 0), 0); }
  else { const w = (k) => (s.fx && s.fx[k]) || 0, v = t || u; if (foe) { const n = near(v, 14) ? 1 : .35; g = pow(v) * n * (.10 * -w('t') + .09 * -w('s') + .04 * -w('ws') + .03 * -w('i') + (w('arm') ? (v.kit.armour < 7 ? .10 : 0) : 0) + .035 * -w('ld') * (hasRule(v, 'Unbreakable') ? 0 : 1)) + (w('m') || w('noCharge') ? (canDeclareCharge(v) && enemyWithin(v, 22) ? pow(v) * (w('noCharge') ? .16 : .035 * -w('m')) : 2) : 0) + (w('mark') ? liveUnits(u.side).filter((x) => shooterWeapon(x) && !modeOf(x) && unitDist(x, v) <= (WEAPONS[shooterWeapon(x)].range || 0)).length * 5 : 0); if (s.rules) g += pow(v) * .10; if (['cowardly', 'badmoon', 'cursing', 'mutation', 'devolve', 'razor', 'curseh'].includes(s.id)) g += { cowardly: hasRule(v, 'Unbreakable') ? 0 : 5, badmoon: isEngaged(v) ? pow(v) * .12 : 3, cursing: 5, mutation: pow(v) * .16 * n, devolve: 3 * W(v) * clamp(9 - effectiveLd(v), 0, 5) / 2.5, razor: 3 * pBig(4, -2, v) * W(v), curseh: 14 }[s.id]; if (fxHas(v, s.id)) g = 0; }
    else { const act2 = isEngaged(v), n = act2 ? 1 : enemyWithin(v, 12) ? .75 : enemyWithin(v, 20) ? .3 : .05, big = pow(v); g = big * n * ((w('ward') ? .16 : 0) + (w('regen') ? .16 : 0) + .11 * w('t') + (w('dodge') ? .14 : 0) + (act2 || enemyWithin(v, 10) ? .10 * w('a') + .10 * w('s') + .03 * w('ap') : 0)); if (s.rules) g += s.id === 'battlelust' ? (act2 || validTargets(v).length ? big * .16 : 0) : s.id === 'aenarion' ? (act2 && !hasRule(v, 'Unbreakable') ? big * .2 : 0) : s.allBig ? 5 : 0; if (s.id === 'drain') g = liveUnits(1 - u.side).some((x) => castersIn(x).length && unitDist(u, x) <= 24) ? 14 : 0; if (s.id === 'ash') g = liveUnits(1 - u.side).filter((x) => unitDist(u, x) <= 10).length * 11; if (s.id === 'danse') g = act2 ? big * .1 : enemyWithin(v, 16) ? 9 : 2; if (s.id === 'cabal') g = big * .07 * n; if (s.id === 'apoth') g = 14; if (s.id === 'raisedead') g = 11; if (s.id === 'ghorok') g = act2 ? 12 : 0; if (s.id === 'walk') g = 0; if (fxHas(v, s.id)) g = 0; } }
  return g;
}
const AIMagic = {
  // cast the best thing first, then look again
  async run(side, phase, decide) { const lv = levelOf(side); for (let k = 0; k < 14; k++) { let best = null; for (const { u, c } of wizardsOf(side)) for (const s of spellsOf(c)) { if (!canCastNow(u, c, s, phase) || s.type === 'convey') continue; for (const t of spellTargets(u, c, s)) { let v; if (s.type === 'raise') v = 30 + raiseLoss(t) * t.points / t.startRf; else { v = spellGain(u, c, s, t) * pCast(u, c, s, t) - (c.bound ? 0 : 1.6); if (v < (lv === 2 ? 2.5 : 1.2)) continue; } if (lv === 0) v = Math.random() * 10; if (!best || v > best.v) best = { u, c, s, t, v }; } } if (!best) return; if (lv === 0 && best.s.type !== 'raise' && Math.random() < .45) { best.c.castCount = 99; continue; } const spot = best.s.vort ? bestSpot(best.u, best.c, best.s) : null; if (best.s.vort && !spot) { (best.c.castThisTurn = best.c.castThisTurn || []).push(best.s.id); continue; } await castSpell(best.u, best.c, best.s, best.s.vort ? best.u : best.t, decide, spot); } },
  async strategy(side, decide) { for (const x of ripList(side)) if (canTry(side, x) && (levelOf(side) > 0 || Math.random() < .5)) await endSpell(side, x); await this.run(side, 'strategy', decide); },
  async shooting(side, decide) { await this.run(side, 'shoot', decide); },
  // spells that move units: before the moves (flying, stepping) and after them (moving again)
  async moving(side, decide, when) {
    if (levelOf(side) === 0) return; for (const { u, c } of wizardsOf(side)) for (const s of spellsOf(c)) { if (s.type !== 'convey' || s.id === 'walk' || !canCastNow(u, c, s, 'move') || (when === 'after') !== (s.id === 'urgency') || pCast(u, c, s) < .3) continue; const L = spellTargets(u, c, s).filter((t) => !gunOf(t) && !isEngaged(t)).map((t) => ({ t, d: Math.min(99, ...liveUnits(1 - side).map((v) => unitDist(t, v))) })).filter((x) => x.d > 13 && x.d < 40).sort((a, b) => b.t.points - a.t.points)[0]; if (!L) continue; const step = s.id === 'mystic' ? stepSpot(L.t) : null; if (s.id === 'mystic' && !step) continue; const ok = await castSpell(u, c, s, L.t, decide, step); if (ok && s.id === 'urgency' && alive(L.t)) await AI.moveUnit(L.t); }
  },
  dispel(o) { if (levelOf(o.side) === 0 && Math.random() < .5) return 'none'; const w = o.dispellers[0]; if (w && chanceOver(o.result - w.add) > .02) return 'wizard'; if (o.fated && o.spell.v >= 5 && chanceOver(o.result) > .02) return 'fated'; return w ? 'wizard' : 'none'; },
};
// ===== What makes each army different =====
const deciderFor = (side) => (typeof playerDecide === 'function' && side === UI.playerSide ? playerDecide : autoDecide);
const ELVES = new Set(['high-elf-realms', 'dark-elves', 'wood-elf-realms']);
function causesFear(u) { return rulesNow(u).some((r) => /^(Fear|Terror)\b(?! of)/i.test(r)); }
const scares = (v, u) => (causesFear(v) && !causesFear(u)) || (hasRule(u, 'Fear of Elves') && ELVES.has(v.army));

// ---------- the start of a turn ----------
async function strategyPhase(side) {
  G.phase = 'strategy'; log(`— ${G.sides[side].name}: Strategy phase —`, 'phase'); const ask = deciderFor(side); fxTick(side); giftTick(side);
  for (const u of liveUnits(side)) { const keep = { usedStubborn: u.st.usedStubborn, fleeing: u.st.fleeing }; if (u.st.pursuitCharge) Object.assign(keep, { charged: true, chargeIn: u.st.chargeIn, chargeEdge: u.st.chargeEdge }); u.st = Object.assign(freshState(), keep); }
  resetMagicTurn(); fxHeld(); for (const u of liveUnits(1 - side)) { if (u.st.pursuitCharge) u.st.pursuitCharge = false; else u.st.charged = false; u.st.stoodShot = 0; u.st.fearTested = false; u.st.fearFailedVs = null; u.st.panicked = false; }
  if (G.vort && G.vort.length) await vortexTurn(); for (const s of [0, 1]) regiments(s);
  for (const u of liveUnits(side)) { // creatures with a will of their own
    if (hasRule(u, 'Caged Fury') && !u.st.fleeing) { const r = await ldTest(u, effectiveLd(u), 'Leadership test (Caged Fury)'); if (!r.ok) await hellRage(u); }
    if (alive(u) && hasRule(u, 'Drunken') && !u.st.fleeing) { const r = await d6Show({ title: `${nameS(u)} have been drinking`, step: '1: they stagger off · 6: they are Frenzied', roller: side, say: (x) => (x[0] === 1 ? '<span class="bad">They stagger off</span>' : x[0] === 6 ? '<span class="ok">They are Frenzied!</span>' : 'They hold their drink') }); if (r === 6) { fxAdd(u, { k: 'drunk', n: 'Drunken rage', until: 'eot', r: ['Frenzy'] }); log(`  ${u.name} are roaring drunk: Frenzied this turn.`, 'ok'); } else if (r === 1 && !isEngaged(u)) { const d = await ruleNumber('D6+2', { title: `${nameS(u)} stagger`, roller: side, what: 'inches straight ahead' }), m = moveStraight(u, d, null); u.st.moved = true; u.st.failedCharge = true; log(`  ${u.name} stagger forward ${fmt(m)} and do nothing else this turn.`, 'bad'); } }
  }
  for (const u of liveUnits(side)) if (anyRule(u, 'Stupidity') && !u.st.fleeing && !isEngaged(u)) { const r = await ldTest(u, effectiveLd(u), 'Stupidity test'); if (!r.ok) { u.st.stupid = true; log(`  ${u.name} succumbs to Stupidity: cannot move, shoot or charge this turn.`); } }
  // Command: calls, orders and prayers of characters
  for (const u of liveUnits(side)) if (!u.st.fleeing && !isEngaged(u)) for (const c of u.chars) { if (!has(c.rules, 'Rallying Cry')) continue; const v = liveUnits(side).filter((x) => x !== u && x.st.fleeing && !x.st.rallied && unitDist(u, x) <= cmdRange(c)).sort((a, b) => b.points - a.points)[0]; if (v) { log(`  ${c.name} shouts a Rallying Cry to ${v.name}.`); await rallyTest(v); } }
  await commands(side, ask); for (const u of liveUnits(side)) if (u.st.fleeing) await rallyTest(u);
}
async function commands(side, ask) {
  for (const u of liveUnits(side)) { if (u.st.fleeing) continue; for (const c of [...u.chars]) {
    if (has(c.rules, 'Waaagh!') && !c.waaagh && (isEngaged(u) || (canDeclareCharge(u) && validTargets(u).length)) && (await ask('waaagh', { u, c }))) { c.waaagh = true; const r = await ldTest(u, profOf(c).ld, 'Leadership test (Waaagh!)'); if (r.ok) { fxAdd(u, { k: 'waaagh', n: 'Waaagh!', until: 'sot', m: { re1: 1, cr: 1 } }); log(`  WAAAGH! ${u.name} re-roll 1s to hit and get +1 combat result until the next ${G.sides[side].name} turn.`, 'ok'); ANIM.cheer(u); } }
    if (has(c.rules, 'My Will Be Done')) { const pick = await ask('will', { u, c }); if (pick) { const r = await ldTest(u, profOf(c).ld, 'Leadership test (My Will Be Done)'); if (r.ok) { const n = pick === 'ws' ? 1 : await ruleNumber('D3', { title: 'My Will Be Done', roller: side, what: pick === 'm' ? 'Movement' : 'Initiative' }); await lay(u, c, { id: 'will', name: 'My Will Be Done', cv: 0 }, u, { [pick]: n }, undefined, 'sot'); } } } } }
  const L = liveUnits(side).filter((u) => !u.st.fleeing).flatMap((u) => u.chars.filter((c) => has(c.rules, 'Gaze of the Gods')).map((c) => ({ u, c }))); while (L.length) { const x = await ask('gaze', { list: L }); if (!x) break; L.splice(L.indexOf(x), 1); await godsGaze(x.u, x.c); if (levelOf(side) === 0 && !G.sides[side].human) break; }
}
// the dark gods look down: what they give is a matter of luck
async function godsGaze(u, c) {
  const W = ['', 'Damned: Stupidity for the rest of the battle', 'Unnatural quickness: +1 Initiative until his next turn', 'Iron skin: +1 Toughness until his next turn', 'Murderous mutation: +1 Weapon Skill', 'Dark fury: +1 Attack', 'Apotheosis: +1 Strength and +1 Leadership'], r = await d6Show({ title: `${c.name}: the gods are watching`, step: 'Gaze of the Gods', roller: u.side, say: (x) => (x[0] === 1 ? `<span class="bad">${W[1]}</span>` : `<span class="ok">${W[x[0]]}</span>`) }); log(`  Gaze of the Gods: ${c.name}: ${W[r]}.`, r === 1 ? 'bad' : 'ok');
  if (r === 1) { if (has(c.rules, 'Stupidity')) give(c, 'ld', -1); else c.rules = [...c.rules, 'Stupidity']; } else if (r === 2) give(c, 'i', 1, 'sot'); else if (r === 3) give(c, 't', 1, 'sot'); else if (r === 4) give(c, 'ws', 1); else if (r === 5) give(c, 'a', 1); else { give(c, 's', 1); give(c, 'ld', 1); } fxCalc(u);
}
// Regimental psychology: a detachment near its regiment shares its temper
const detachOf = (d, r) => d !== r && d.side === r.side && hasRule(d, 'Detachment') && hasRule(r, 'Regimental Unit') && d.startModels < r.startModels && unitDist(d, r) <= 3;
function regiments(side) { const L = liveUnits(side); for (const d of L) { if (!hasRule(d, 'Detachment')) continue; const R = L.find((r) => detachOf(d, r)), get = R ? R.rules.filter((r) => /^(Frenzy|Hatred|Immune to Psychology|Stubborn)/i.test(r) && !has(d.rules, r)) : []; if (get.length) fxAdd(d, { k: 'regiment', n: `Beside ${nameS(R)}`, until: 'eot', r: get }); else fxDrop(d, (e) => e.k === 'regiment', true); } }
// Supporting actions: when a regiment is charged, its detachments beside it shoot, or charge the chargers in turn
async function supportActions(t, L, decide) {
  if (!alive(t) || t.st.fleeing || !hasRule(t, 'Regimental Unit')) return; for (const d of liveUnits(t.side)) { if (!detachOf(d, t) || isEngaged(d) || d.st.fleeing || d.st.stupid || d.st.supported === G.turnNo || L.some((x) => x.t === d)) continue; const W = WEAPONS[shooterWeapon(d)], foes = L.map((x) => x.u).filter(alive), guns = W && !W.mode && !W.heavy ? foes.filter((v) => losInfo(d, v).ok && unitDist(d, v) <= W.range && (W.quick || unitDist(d, v) >= moveOf(v))) : [], opts = [...(guns.length ? ['fire'] : []), ...(isWM(d) || isColumn(d) ? [] : ['charge'])]; if (!opts.length) continue;
    const pick = await decide('support', { unit: d, reg: t, options: opts, foes }); if (!pick) continue; d.st.supported = G.turnNo; if (pick === 'fire') { const g = guns.sort((a, b) => unitPower(b) - unitPower(a))[0]; log(`  Supporting fire: ${d.name} shoot at ${g.name} to help ${nameS(t)}.`, 'ok'); d.st.standShoot = true; await shoot(d, g, { standShoot: true }); d.st.shot = false; d.st.standShoot = false; await heavyCasualties(g, d); } else { log(`  ${d.name} make ready to charge whoever hits ${nameS(t)}.`); (G.support = G.support || []).push({ d: d.uid, r: t.uid }); } }
}
async function supportCharges(decide) { const L = G.support || []; G.support = []; for (const x of L) { const d = unitById(x.d), r = unitById(x.r); if (!d || !r || !alive(d) || !alive(r) || isEngaged(d) || d.st.fleeing) continue; const t = engagedWith(r).map((e) => unitById(e.uid)).filter((v) => v && alive(v) && v.st.charged && computeCharge(d, v).ok).sort((a, b) => computeCharge(d, a).dist - computeCharge(d, b).dist)[0]; if (!t) { log(`  ${d.name} find nobody to charge.`); continue; } log(`  Supporting charge: ${d.name} throw themselves at ${t.name}!`, 'hdr'); await resolveCharges0(d.side, [{ u: d, t }], decide); } }

// ---------- before the battle ----------
// the Arrow of Kurnous: one shot at the enemy General before anybody moves. It costs the archers the first move, perhaps
async function kurnous(decide) { for (const u of liveUnits()) for (const c of u.chars) { if (!has(c.rules, 'The Arrow of Kurnous')) continue; const g = generalOf(1 - u.side); if (!g || unitDist(u, g.unit) > 36 || !(await decide('arrow', { u, c, g }))) continue; G.kurnous = [...(G.kurnous || []), u.side]; log(`${c.name} looses the Arrow of Kurnous at ${g.char.name}.`, 'hdr'); await ANIM.spell(u, g.unit, { col: [.7, 2, .4], look: 'bolt' }); await charHits(g.unit, g.char, 1, 3, 0, { title: 'The Arrow of Kurnous', noArmour: true, noRegen: true }); await settleWiped(); } }

// ---------- shooting ----------
const D3s = (r) => r.map((x) => Math.ceil(x / 2));
async function shoot(u, t, opts = {}) {
  const wk = shooterWeapon(u); let W = WEAPONS[wk]; if (W.mode) return fireMachine(u, t, opts); const range = unitDist(u, t), los = losInfo(u, t); if (!los.ok) return { ok: false, reason: los.reason }; if (range > W.range) return { ok: false, reason: `Out of range (${fmt(range)} > ${W.range}")` }; if (isEngaged(t)) return { ok: false, reason: 'Cannot shoot into combat' };
  if (!opts.standShoot && !opts.again && hasRule(t, 'Evasive') && t.st.evaded !== G.turnNo && !t.st.fleeing && !t.st.stupid && (await (typeof playerDecide === 'function' ? playerDecide : autoDecide)('evade', { u: t, from: u, dist: range, range: W.range }))) { t.st.evaded = G.turnNo; log(`  ${t.name} is Evasive and falls back from the shooters.`); await fallBack(t, u); await ANIM.settle(); if (!alive(t)) return { ok: true, res: { slain: 0, wounds: 0 } }; if (unitDist(u, t) > W.range || !losInfo(u, t).ok) { log(`  ${u.name} shoot, but ${t.name} is already out of reach.`); u.st.shot = true; return { ok: true, res: { slain: 0, wounds: 0 } }; } return shoot(u, t, { ...opts, again: true }); }
  if (W.near && range <= W.near.range) { const N = W.near, a = pBig(W.rs, W.ap - W.bane / 3, t) * mwAvg(W.mw, woundsOf(t)), b = 2 * pBig(N.rs, N.ap - N.bane / 3, t); if (b > a) { W = { ...W, ...N, mw: undefined, name: `${W.name}, scatter shot` }; } }
  await ANIM.watch(u, t); const moved = (u.st.moved || u.st.rallied) && !opts.standShoot, sh = shotsAvailable(u, wk, moved || opts.standShoot), R = u.crewProf && u.prof.bs == null ? u.rules : rulesNow(u), P = shotProf(u), bs = Math.max(1, (P.bs || 3) + fxm(u, 'bs')), base = toHitBS(bs), T0 = `${u.name} ${opts.standShoot ? 'stand & shoot at' : 'shoot at'} ${t.name}`, mods = [];
  if (moved) { const m = W.quick ? 0 : W.ponderous ? -2 : -1; if (m) mods.push(['moving', m]); } if (range > W.range / 2 && !opts.standShoot && !W.steady) mods.push(['long range', -1]); if (opts.standShoot && !W.steady && !has(R, 'Dwarf Crafted')) mods.push(['stand & shoot', -1]); if (los.cover && !anyRule(u, 'Ignores Cover')) mods.push([los.cover > 1 ? 'full cover' : 'partial cover', -los.cover]); if (scattered(t)) mods.push(['skirmishers', -1]); if (((W.shots || 1) > 1 || W.dice) && !W.steady) mods.push(['multiple shots', -1]);
  if (fxm(t, 'dodge')) mods.push(['magic haze', -fxm(t, 'dodge')]); if (fxm(u, 'aim') || ashNear(u)) mods.push(['blinded', -1]); const asaph = has(R, 'Arrows of Asaph') && mods.length > 0, need = base - (asaph ? 0 : sum(mods.map((x) => x[1]))); if (asaph) mods.splice(0, 99, ['Arrows of Asaph: no modifiers', 0]);
  const men = sh.total, n = W.dice ? (W.dice === 'D3' ? sum(D3s(await rollShow(men, { title: T0, step: 'D3 shots each', roller: u.side, third: true }))) : await ruleNumber(W.dice, { title: T0, roller: u.side, what: 'shots' })) : men * (W.shots || 1), later = (nd) => nd - 3;
  let rolls = await rollShow(n, { title: T0, step: `To hit · ${W.name}`, need: Math.min(need, 7), roller: u.side, good: 'hit', hint: `BS${bs} hits on ${base}+${mods.length ? ', ' + mods.map((x) => `${x[0]}${x[1] ? ' ' + x[1] : ''}`).join(', ') : ''} → ${need <= 6 ? need + '+' : need + '+ (a 6, then another roll)'}` }), hits = 0, txt = ''; const jam = W.burst ? rolls.filter((r) => r === 1).length : 0;
  if (fxm(t, 'mark') && need <= 6) { const ones = rolls.filter((r) => r === 1).length; if (ones) { const rr = await rollShow(ones, { title: T0, step: 'Arrow Attraction: re-roll 1s', need, roller: u.side, good: 'hit' }); rolls = rolls.filter((r) => r !== 1).concat(rr); txt += ` (Arrow Attraction: re-rolled 1s ${dstr(rr)})`; } }
  const venom = W.venom || R.some((r) => /^Poisoned Attacks(?! \(Steed)/i.test(r) && (!/Javelins/i.test(r) || wk === 'javelin' || /thr/.test(wk))); let pSix = 0; if (need <= 6) { hits = rolls.filter((r) => r !== 1 && r >= need).length; if (venom) { pSix = rolls.filter((r) => r === 6).length; hits -= pSix; } } else if (need < 10) { const s = rolls.filter((r) => r === 6).length, nd = later(need), r2 = s ? await rollShow(s, { title: T0, step: `${need}+: each 6 rolls again, needs ${nd}+`, need: nd, roller: u.side, good: 'hit' }) : []; hits = r2.filter((r) => r >= nd).length; txt += ` (${need}+: sixes re-rolled ${dstr(r2)} need ${nd}+)`; } else txt += ' (impossible to hit)';
  if (W.many && hits) { const r = await rollShow(hits, { title: T0, step: 'Scatter shot: D3 hits each', roller: u.side, third: true }); hits = sum(D3s(r)); txt += ` D3 hits each ${dstr(D3s(r))}`; }
  const S = clamp((W.rs === 'S' ? P.s : W.rs === 'S+1' ? P.s + 1 : W.rs) + (/S/.test(String(W.rs)) ? fxm(u, 's') : 0), 1, 10), T = toughOf(t, true); G.hitS = S; G.hitM = !!W.magic || magicRules(R); const fl = !!W.flaming || R.some((r) => /^Flaming/i.test(r)), wneed = toWound(S, T), wr = wneed && hits ? await rollShow(hits, { title: T0, step: 'To wound', need: wneed, roller: u.side, good: 'wound', hint: `Strength ${S} vs Toughness ${T}: wounds on ${wneed}+` }) : []; let wounds = wr.filter((r) => r !== 1 && r >= wneed);
  if (pSix && wneed) { const pn = Math.max(2, wneed - 2), pr = await rollShow(pSix, { title: T0, step: `Poison: each 6 to hit wounds on ${pn}+`, need: pn, roller: u.side, good: 'wound' }); wounds = wounds.concat(pr.filter((r) => r !== 1 && r >= pn)); hits += pSix; txt += ` (${pSix} poisoned, ${pn}+ ${dstr(pr)})`; }
  let uns = 0; const svr = [], needs = wounds.map((w) => saveTarget(t.kit, t.tt, (W.ap || 0) - (w === 6 && W.bane ? W.bane : 0), false, t.rules, false)), can = needs.filter((x) => x <= 6), sv0 = saveTarget(t.kit, t.tt, W.ap || 0, false, t.rules, false); uns = needs.length - can.length; if (can.length) { let sr = await rollShow(can.length, { title: `${t.name} armour saves`, step: `vs ${u.name}`, need: can[0], needs: can, roller: t.side, good: 'saved' }); sr = await steadySaves(t, t.rules, sr, can, false); sr.forEach((r, i) => { svr.push(r); if (r === 1 || r < can[i]) uns++; }); }
  log(`🏹 ${u.name} ${opts.standShoot ? 'stand & shoot' : 'shoot'} ${W.name} at ${t.name}: range ${fmt(range)}, ${men} model${men === 1 ? '' : 's'}${n !== men ? `, ${n} shots` : ''}${sh.extra ? ` (incl. ${sh.extra} volley fire)` : ''}. BS${bs} ${base}+${mods.length ? ' ' + mods.map((x) => `${x[0]}${x[1] ? ' ' + x[1] : ''}`).join(', ') : ''} → need ${need}+ ${dstr(rolls)}${txt} = ${hits} hits; S${S} vs T${T} ${wneed ? wneed + '+' : '—'} ${dstr(wr)} = ${wounds.length} wounds; save ${sv0 > 6 ? 'none' : sv0 + '+'} ${dstr(svr)} → ${uns} unsaved`, 'shoot');
  t.st.phaseLosses = t.st.phaseLosses || 0; if (W.mw && uns && woundsOf(t) > 1) uns = sum((await many(W.mw, uns, { title: T0, roller: u.side })).map((x) => Math.min(x, woundsOf(t)))); G.striker = u; await ANIM.volley(u, t, uns, wk); const res = await applyWounds(t, uns, fl); G.hitM = false; await ANIM.after(res); t.st.phaseLosses += res.slain; u.st.shot = true;
  if (jam && alive(u)) { const r = await rollShow(jam, { title: `${nameS(u)}: the guns overheat`, step: 'Each 1 kills its shooter', roller: u.side }), k = r.filter((x) => x === 1).length; if (k) { log(`  ${k} jezzail${k === 1 ? '' : 's'} blow up in the face of the shooters.`, 'bad'); await applyWounds(u, k * woundsOf(u), false, { raw: true }); } } await curses(null); return { ok: true, res };
}

// ---------- who sees and walks through whom ----------
const letsThrough = (v, u) => v.side === u.side && ((hasRule(u, 'Skirmish Screen') && hasRule(v, 'Skirmishers')) || (!!u.troop.chariot && hasRule(v, 'Chariot Runners')));

// ---------- small numbers ----------
const favour = (u) => { let n = 0; for (const rs of [u.rules, ...u.chars.map((c) => c.rules)]) for (const r of rs) { const m = r.match(/^Infernal Favour \((\d)\)/i); if (m) n = Math.max(n, +m[1]); } return n; };
const quickSl = (u) => (godOf(u.rules) === 'Slaanesh' ? 1 : 0); // the children of the Dark Prince are always a step faster
// wizards of high standing keep to the rear ranks of a big unit: they do not fight and cannot be challenged, but they still cast
function shelter(u) { if (hasRule(u, 'Cathayan Cataphracts') && u.followedTurn === G.turnNo - 1 && !u.st.charged) { Object.assign(u.st, { charged: true, chargeIn: 3, chargeEdge: 'front' }); log(`  Cathayan Cataphracts: ${u.name} have followed up and count as charging.`, 'ok'); } u.st.sheltered = null; if (unitStrength(u) < 10) return; const c = u.chars.find((x) => x.wizard && (has(x.rules, 'Shield of the Lady') || has(x.rules, 'Verminous Valour'))); if (c && modelCount(u) > 5) { u.st.retired = c; u.st.sheltered = c.name; } }
// gifts to characters that wear off
function giftTick(side) { for (const u of G.units) for (const c of u.chars) if (c.gifts) c.gifts = c.gifts.filter((g) => !(g.turn < G.turnNo && (g.until === 'eot' || (g.until === 'sot' && u.side === side)))); }

// ---------- profiles and points (Old World Builder, CC BY 4.0) ----------
for (const [a, U] of Object.entries({"empire-of-man":{"great-cannon":{"id":"great-cannon","name":"Great Cannon {empire}","cat":"special","pts":125,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":3,"i":null,"a":null,"ld":null,"name":"Great Cannon"},{"m":4,"ws":3,"bs":3,"s":3,"t":3,"w":3,"i":3,"a":3,"ld":7,"name":"Gun Crew"}],"rules":"Skirmishers","equipment":[["Great cannon, Hand weapons",0,null,true]],"armor":[],"options":[],"command":[],"mounts":[]}},"dwarfen-mountain-holds":{"cannon":{"id":"cannon","name":"Cannon {dwarfs}","cat":"special","pts":95,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":7,"w":3,"i":null,"a":null,"ld":null,"name":"Cannon"},{"m":3,"ws":3,"bs":3,"s":3,"t":4,"w":3,"i":2,"a":3,"ld":9,"name":"Dwarf Crew"}],"rules":"Hatred (Orcs & Goblins), Magic Resistance (-1), Skirmishers, Stubborn","equipment":[["Cannon, Hand weapons",0,null,true]],"armor":[["Light armour",0,null,true]],"options":[],"command":[],"mounts":[]},"organ-gun":{"id":"organ-gun","name":"Organ Gun","cat":"rare","pts":115,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":7,"w":3,"i":null,"a":null,"ld":null,"name":"Organ Gun"},{"m":3,"ws":3,"bs":3,"s":3,"t":4,"w":3,"i":2,"a":3,"ld":9,"name":"Dwarf Crew"}],"rules":"Hatred (Orcs & Goblins), Magic Resistance (-1), Skirmishers, Stubborn","equipment":[["Organ gun {weapon}, Hand weapons",0,null,true]],"armor":[["Light armour",0,null,true]],"options":[],"command":[],"mounts":[]}},"high-elf-realms":{"eagle-claw-bolt-thrower":{"id":"eagle-claw-bolt-thrower","name":"Eagle-Claw Bolt Thrower","cat":"rare","pts":70,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":2,"i":null,"a":null,"ld":null,"name":"Eagle-Claw Bolt Thrower"},{"m":5,"ws":4,"bs":4,"s":3,"t":3,"w":2,"i":4,"a":2,"ld":8,"name":"Sea Guard Crew"}],"rules":"Elven Reflexes, Skirmishers, Valour of Ages","equipment":[["Repeater Bolt Thrower, Hand weapons",0,true,true]],"armor":[["Light armour",0,true,true]],"options":[],"command":[],"mounts":[]},"frostheart-phoenix-":{"id":"frostheart-phoenix-","name":"Frostheart Phoenix","cat":"rare","pts":205,"min":null,"tt":"MCr","profiles":[{"m":2,"ws":6,"bs":0,"s":6,"t":6,"w":5,"i":3,"a":4,"ld":8,"name":"Frostheart Phoenix"}],"rules":"Blizzard Aura, Close Order, Fear, Fly (9), Large Target, Stomp Attacks (2), Swiftstride","equipment":[["Wicked claws",0,null,true]],"armor":[["Full plate armour",0,null,true]],"options":[],"command":[],"mounts":[]}},"dark-elves":{"reaper-bolt-throwers":{"id":"reaper-bolt-throwers","name":"Reaper Bolt Thrower","cat":"rare","pts":80,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":2,"i":null,"a":null,"ld":null,"name":"Reaper Bolt Thrower"},{"m":5,"ws":4,"bs":4,"s":3,"t":3,"w":2,"i":4,"a":2,"ld":8,"name":"Dark Elf Crew"}],"rules":"Elven Reflexes, Hatred (High Elves), Skirmishers","equipment":[["Repeater bolt thrower, Hand weapons",0,true,true]],"armor":[["Light armour",0,true,true]],"options":[],"command":[],"mounts":[]},"war-hydra":{"id":"war-hydra","name":"War Hydra","cat":"rare","pts":200,"min":null,"tt":"Be","profiles":[{"m":6,"ws":4,"bs":0,"s":5,"t":5,"w":5,"i":3,"a":2,"ld":6,"name":"War Hydra"},{"m":6,"ws":4,"bs":null,"s":3,"t":null,"w":null,"i":4,"a":1,"ld":8,"name":"Beastmaster Handlers (x2)"}],"rules":"Close Order, Extra Attacks (+remaining Wounds), Immune to Psychology, Large Target, Monster Handlers, Regeneration (5+), Stomp Attacks (D3), Terror","equipment":[["Wicked claws, Serrated maws {renegade}, Fiery breath {dark elves}, Hand weapons, Whips",0,true,true]],"armor":[["5+",0,true,true]],"options":[],"command":[],"mounts":[]}},"wood-elf-realms":{"treeman":{"id":"treeman","name":"Treeman","cat":"rare","pts":215,"min":null,"tt":"Be","profiles":[{"m":5,"ws":6,"bs":4,"s":5,"t":6,"w":5,"i":2,"a":5,"ld":9,"name":"Treeman"}],"rules":"Armour Bane (1), Close Order, Flammable, Immune to Psychology, Large Target, Magical Attacks, Move Through Cover, Regeneration (5+), Stomp Attacks (D3), Stubborn, Terror, Timmm-berrr!, Tree Spirit, Tree Whack","equipment":[["Oaken fists, Strangleroots",0,null,true]],"armor":[["Full plate armour (Arboreal armour)",0,null,true]],"options":[],"command":[],"mounts":[]},"giant-eagle":{"id":"giant-eagle","name":"Great Eagle","cat":"rare","pts":60,"min":null,"tt":"MCr","profiles":[{"m":2,"ws":5,"bs":0,"s":4,"t":4,"w":3,"i":4,"a":3,"ld":6,"name":"Great Eagle"}],"rules":"Close Order, Fear, Fly (10), Stomp Attacks (1), Swiftstride","equipment":[["Wicked claws, Serrated maw",0,true,true]],"armor":[],"options":[],"command":[],"mounts":[]}},"skaven":{"warp-lightning-cannon":{"id":"warp-lightning-cannon","name":"Warp Lightning Cannon","cat":"rare","pts":110,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":4,"i":null,"a":null,"ld":null,"name":"Warp Lightning Cannon"},{"m":5,"ws":3,"bs":3,"s":3,"t":3,"w":3,"i":3,"a":3,"ld":6,"name":"Engineer & Crew"}],"rules":"Skirmishers","equipment":[["Warp Lightning Cannon {renegade}, Hand weapons",0,true,true]],"armor":[["Light armour",0,true,true]],"options":[],"command":[],"mounts":[]},"hell-pit-abomination":{"id":"hell-pit-abomination","name":"Hell Pit Abomination {renegade}","cat":"rare","pts":210,"min":null,"tt":"Be","profiles":[{"m":10,"ws":3,"bs":1,"s":6,"t":5,"w":6,"i":4,"a":4,"ld":8,"name":"Hell Pit Abomination","dice":"D6+1"}],"rules":"Abominable Attacks, Close Order, Immune to Psychology, Large Target, Magic Resistance (-1), Random Attacks, Random Movement, Regeneration (5+), Stomp Attacks (D3+1), Terror, Timmm-berrr!, Too Horrible to Die, Unbreakable","equipment":[["Warpstone claws",0,true,true]],"armor":[],"options":[],"command":[],"mounts":[]},"warlock-engineer":{"id":"warlock-engineer","name":"Warlock Engineer","cat":"characters","pts":35,"min":null,"tt":"RI","profiles":[{"m":5,"ws":3,"bs":3,"s":3,"t":3,"w":2,"i":4,"a":2,"ld":5,"name":"Warlock Engineer"}],"rules":"Lore of the Horned Rat {renegade}, Magical Attacks, Scurry Away, Verminous Valour, Warband, Warpstone Weapons","equipment":[["Hand weapon",0,null,true],["Hand weapon, Warplock musket",9,null,null],["Hand weapon, Warplock pistol",6,null,null]],"armor":[],"options":[],"command":[["General",0]],"mounts":[],"lores":["battle-magic","elementalism"]}},"vampire-counts":{"terrorgheist":{"id":"terrorgheist","name":"Terrorgheist","cat":"rare","pts":205,"min":null,"tt":"Be","profiles":[{"m":6,"ws":3,"bs":0,"s":5,"t":6,"w":6,"i":3,"a":4,"ld":4,"name":"Terrorgheist"}],"rules":"Close Order, Fly (9), Indomitable (1), Infested, Large Target, Necromantic Undead, Regeneration (5+), Stomp Attacks (D6), Swiftstride, Terror, Wailing Dirge {renegade}","equipment":[["Filth-encrusted talons, Rancid maw",0,true,true]],"armor":[["Calloused hide (light armour)",0,true,true]],"options":[],"command":[],"mounts":[]},"necromantic-acolyte":{"id":"necromantic-acolyte","name":"Necromantic Acolyte","cat":"characters","pts":60,"min":null,"tt":"RI","profiles":[{"m":4,"ws":3,"bs":3,"s":3,"t":3,"w":2,"i":3,"a":1,"ld":7,"name":"Necromantic Acolyte"}],"rules":"Level 1 (or 2) Wizard, Dark Vitality {renegade}, Indomitable (1), Invocation of Nehek, Lore of Undeath {renegade}, Necromantic Undead, Regeneration (5+)","equipment":[["Hand weapon",0,true,true]],"armor":[],"options":[],"command":[["General",0]],"mounts":[],"lores":["dark-magic","illusion","necromancy"]}},"tomb-kings-of-khemri":{"screaming-skull-catapult":{"id":"screaming-skull-catapult","name":"Screaming Skull Catapult","cat":"rare","pts":105,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":3,"i":null,"a":null,"ld":null,"name":"Screaming Skull Catapult"},{"m":4,"ws":2,"bs":2,"s":3,"t":3,"w":3,"i":2,"a":3,"ld":5,"name":"Skeleton Crew"}],"rules":"Dry as Dust, Indomitable (1), Nehekharan Undead, Regeneration (6+), Skirmishers","equipment":[["Screaming skull catapult {weapon}, Hand weapons",0,true,true]],"armor":[["Light armour",0,true,true]],"options":[],"command":[],"mounts":[]},"khemrian-warsphinx":{"id":"khemrian-warsphinx","name":"Khemrian Warsphinx","cat":"special","pts":175,"min":null,"tt":"Be","profiles":[{"m":6,"ws":4,"bs":null,"s":5,"t":6,"w":5,"i":1,"a":4,"ld":null,"name":"Khemrian Warsphinx"},{"m":null,"ws":3,"bs":3,"s":4,"t":null,"w":null,"i":3,"a":1,"ld":8,"name":"Tomb Guard Crew (x2)"}],"rules":"Arrows of Asaph, Cleaving Blow (Tomb Guard Crew only), Close Order, Howdah, Indomitable (2), Khopesh (Tomb Guard Crew only), Large Target, Nehekharan Undead, Regeneration (6+), Stomp Attacks (D3), Terror","equipment":[["Wicked claws (Warsphinx), Hand weapons (Tomb Guard Crew only), Cavalry spears (Tomb Guard Crew only), Shortbows (Tomb Guard Crew only)",0,true,true]],"armor":[["5+",0,null,true]],"options":[],"command":[],"mounts":[]}},"lizardmen":{"stegadon":{"id":"stegadon","name":"Stegadon","cat":"special","pts":215,"min":null,"tt":"Be","profiles":[{"m":6,"ws":3,"bs":null,"s":5,"t":6,"w":5,"i":2,"a":4,"ld":null,"name":"Stegadon"},{"m":null,"ws":2,"bs":3,"s":3,"t":null,"w":null,"i":4,"a":1,"ld":6,"name":"Skink Crew (x5)"}],"rules":"Close Order, Cold Blooded {renegade}, Howdah {renegade}, Immune to Psychology, Impact Hits (D3+1), Large Target, Poisoned Attacks (Javelins only), Stomp Attacks (D3+2), Stubborn, Terror","equipment":[["Hand weapons, Javelins, Great horns, Giant bow",0,null,true],["Hand weapons, Javelins, Great horns, Giant blowpipes",0,null,null]],"armor":[],"options":[],"command":[],"mounts":[]}},"ogre-kingdoms":{"ironblaster":{"id":"ironblaster","name":"Ironblaster","cat":"special","pts":185,"min":null,"tt":"HCh","profiles":[{"m":null,"ws":null,"bs":null,"s":5,"t":6,"w":5,"i":null,"a":null,"ld":null,"name":"Ironblaster"},{"m":null,"ws":3,"bs":3,"s":4,"t":null,"w":null,"i":2,"a":3,"ld":7,"name":"Leadbelcher (x1)"},{"m":null,"ws":2,"bs":3,"s":2,"t":null,"w":null,"i":3,"a":1,"ld":5,"name":"Gnoblar Scrapper (x1)"},{"m":6,"ws":3,"bs":null,"s":5,"t":null,"w":null,"i":2,"a":3,"ld":null,"name":"Rhinox (x1)"}],"rules":"Armour Bane (2 - Rhinox only), Close Order, Fear, First Charge, Impact Hits (D6+1), Large Target","equipment":[["Cannon of the Sky-titans {renegade}, Hand weapons",0,null,true]],"armor":[["4+",0,null,true]],"options":[],"command":[],"mounts":[]},"giant":{"id":"giant","name":"Giant","cat":"rare","pts":200,"min":null,"tt":"Be","profiles":[{"m":6,"ws":3,"bs":1,"s":6,"t":7,"w":6,"i":2,"a":5,"ld":10,"name":"Giant"}],"rules":"Close Order, Giant Attacks, Immune to Psychology, Large Target, Pick Up And..., Stomp Attacks (D6), Terror, Timmm-berrr!, Unbreakable","equipment":[["Giant's club",0,null,true]],"armor":[["Light armour (Calloused hide)",0,null,true]],"options":[],"command":[],"mounts":[]}},"warriors-of-chaos":{"hellcannon":{"id":"hellcannon","name":"Hellcannon","cat":"rare","pts":215,"min":null,"tt":"Be","profiles":[{"m":3,"ws":4,"bs":3,"s":5,"t":6,"w":5,"i":1,"a":5,"ld":4,"name":"Hellcannon"},{"m":3,"ws":4,"bs":null,"s":3,"t":null,"w":null,"i":2,"a":1,"ld":9,"name":"Chaos Dwarf Handlers (x3)"}],"rules":"Armour Bane (1), Caged Fury, Close Order, Ensorcelled Weapons, Immune to Psychology, Impact Hits (D6), Large Target, Monster Handlers, Regeneration (6+), Terror, Unbreakable, Warp-spawned","equipment":[["Doomfire, Hand weapons",0,null,true]],"armor":[["4+",0,null,true]],"options":[],"command":[],"mounts":[]},"warpfire-dragon":{"id":"warpfire-dragon","name":"Warpfire Dragon","cat":"rare","pts":375,"min":0,"tt":"Be","profiles":[{"m":6,"ws":6,"bs":0,"s":6,"t":6,"w":6,"i":3,"a":5,"ld":8,"name":"Warpfire Dragon"}],"rules":"Explosive Demise, Fire & Chaos, Fly (10), Large Target, Lore of Chaos, Magical Attacks, Magic Resistance (-2), Mark of Chaos Undivided, Regeneration (5+), Stomp Attacks (D6), Swiftstride, Terror, Warpfire Aura, Close Order","equipment":[["Wicked Claws, Warpfire Blast",0,null,true]],"armor":[["Full plate armour (Draconic scales)",0,null,true]],"options":[],"command":[],"mounts":[],"lores":["battle-magic","daemonology","dark-magic"]}},"daemons-of-chaos":{"bloodthirster":{"id":"bloodthirster","name":"Bloodthirster","cat":"characters","pts":355,"min":null,"tt":"Be","profiles":[{"m":8,"ws":10,"bs":5,"s":6,"t":6,"w":6,"i":7,"a":6,"ld":9,"name":"Bloodthirster"}],"rules":"Daemonic, Daemonic Charge, Daemon of Khorne, Fly (10), Furious Charge, Impact Hits (D3), Impetuous, Infernal Favour (2), Large Target, Magic Resistance (-2), Terror","equipment":[["Hand weapon",0,true,true]],"armor":[["Heavy armour",0,true,true]],"options":[],"command":[["General",0]],"mounts":[]}},"beastmen-brayherds":{"cygor":{"id":"cygor","name":"Cygor","cat":"rare","pts":205,"min":null,"tt":"Be","profiles":[{"m":7,"ws":2,"bs":1,"s":6,"t":6,"w":6,"i":3,"a":4,"ld":8,"name":"Cygor"}],"rules":"Close Order, Ghostsight, Immune to Psychology, Large Target, Soul-eater, Stomp Attacks (D3), Stubborn, Terror, Timmm-berrr!","equipment":[["Hand weapon (claws), Hurl attack",0,null,true]],"armor":[["Light armour (calloused hide)",0,null,true]],"options":[],"command":[],"mounts":[]}},"chaos-dwarfs":{"magma-cannon":{"id":"magma-cannon","name":"Magma Cannon","cat":"special","pts":125,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":3,"i":null,"a":null,"ld":null,"name":"Magma Cannon"},{"m":3,"ws":3,"bs":3,"s":3,"t":4,"w":3,"i":2,"a":3,"ld":9,"name":"Chaos Dwarf Crew"}],"rules":"Blackshard Armour, Skirmishers","equipment":[["Fire thrower, Hand weapons",0,true,true]],"armor":[["Heavy armour",0,true,true]],"options":[],"command":[],"mounts":[]},"hellcannon":{"id":"hellcannon","name":"Hellcannon","cat":"rare","pts":215,"min":null,"tt":"Be","profiles":[{"m":3,"ws":4,"bs":3,"s":5,"t":6,"w":5,"i":1,"a":5,"ld":4,"name":"Hellcannon"},{"m":3,"ws":4,"bs":null,"s":3,"t":null,"w":null,"i":2,"a":1,"ld":9,"name":"Chaos Dwarf Handlers (x3)"}],"rules":"Armour Bane (1), Caged Fury, Close Order, Ensorcelled Weapons, Immune to Psychology, Impact Hits (D6), Large Target, Monster Handlers, Regeneration (6+), Terror, Unbreakable, Warp-spawned","equipment":[["Doomfire, Hand weapons",0,null,true]],"armor":[["4+",0,null,true]],"options":[],"command":[],"mounts":[]}},"grand-cathay":{"cathayan-grand-cannon":{"id":"cathayan-grand-cannon","name":"Cathayan Grand Cannon","cat":"special","pts":130,"min":null,"tt":"WM","profiles":[{"m":null,"ws":null,"bs":null,"s":null,"t":6,"w":3,"i":null,"a":null,"ld":null,"name":"Grand Cannon"},{"m":4,"ws":3,"bs":3,"s":3,"t":3,"w":3,"i":3,"a":3,"ld":7,"name":"Cathayan Artillery Crew (x3)"}],"rules":"Skirmishers","equipment":[["Grand cannon, Hand weapons",0,null,true]],"armor":[["Light armour",0,null,true]],"options":[],"command":[],"mounts":[]},"cathayan-sentinel":{"id":"cathayan-sentinel","name":"Cathayan Sentinel","cat":"rare","pts":230,"min":null,"tt":"Be","profiles":[{"m":6,"ws":5,"bs":1,"s":6,"t":6,"w":6,"i":3,"a":3,"ld":10,"name":"Cathayan Sentinel"}],"rules":"Close Order, Immune to Psychology, Implacable, Large Target, Stomp Attacks (D3+1), Terror, Timmm-berrr!, Unbreakable","equipment":[["Hand weapons, Great blade",0,null,true]],"armor":[["Heavy armour (Terracotta armour)",0,null,true]],"options":[],"command":[],"mounts":[]}}})) Object.assign(UNIT_DATA[a], U);
// Inherit troop type and profiles for Empire Knightly Order sub-variants missing them in UNIT_DATA
{
  const emp = UNIT_DATA['empire-of-man'];
  if (emp) {
    const bases = [
      ['demigryph-knights', /^demigryph-knights-/],
      ['inner-circle-knights', /^inner-circle-knights-/],
      ['empire-knights', /^empire-knights-/],
    ];
    for (const [k, u] of Object.entries(emp)) {
      if (u.tt && u.profiles && u.profiles.length) continue;
      for (const [srcKey, re] of bases) {
        if (re.test(k) && emp[srcKey]) {
          u.tt = emp[srcKey].tt;
          u.profiles = JSON.parse(JSON.stringify(emp[srcKey].profiles));
          break;
        }
      }
    }
    // Complete remaining Empire units missing profiles/troop types
    if (emp['mortar']) {
      emp['mortar'].tt = 'WM';
      emp['mortar'].profiles = [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 3, i: null, a: null, ld: null, name: 'Mortar' },
        { m: 4, ws: 3, bs: 3, s: 3, t: 3, w: 3, i: 3, a: 3, ld: 7, name: 'Gun Crew' },
      ];
    }
    if (emp['steam-tank']) {
      emp['steam-tank'].tt = 'Be';
      emp['steam-tank'].profiles = [
        { m: 6, ws: 3, bs: 3, s: 6, t: 6, w: 10, i: 3, a: 3, ld: 10, name: 'Steam Tank' },
      ];
    }
  }
  const orcs = UNIT_DATA['orc-and-goblin-tribes'];
  if (orcs) {
    // Complete remaining Orc & Goblin units missing profiles/troop types
    if (orcs['goblin-wolf-chariot']) {
      orcs['goblin-wolf-chariot'].tt = 'LCh';
      orcs['goblin-wolf-chariot'].profiles = [
        { m: null, ws: null, bs: null, s: 4, t: 4, w: 3, i: null, a: null, ld: null, name: 'Goblin Wolf Chariot' },
        { m: null, ws: 2, bs: 3, s: 3, t: null, w: null, i: 2, a: 1, ld: 5, name: 'Goblin Crew (x2)' },
        { m: 9, ws: 3, bs: null, s: 3, t: null, w: null, i: 3, a: 1, ld: null, name: 'Giant Wolf (x2)' },
      ];
    }
    if (orcs['snotling-pump-wagon']) {
      orcs['snotling-pump-wagon'].tt = 'LCh';
      orcs['snotling-pump-wagon'].profiles = [
        { m: 7, ws: 2, bs: 2, s: 4, t: 4, w: 3, i: 3, a: 3, ld: 4, name: 'Snotling Pump Wagon' },
      ];
      if (!/Random Movement/i.test(orcs['snotling-pump-wagon'].rules)) orcs['snotling-pump-wagon'].rules += ', Random Movement';
    }
    if (orcs['fanatics']) {
      orcs['fanatics'].tt = 'RI';
      orcs['fanatics'].min = 1;
      orcs['fanatics'].profiles = [
        { m: 7, ws: 0, bs: 0, s: 5, t: 3, w: 1, i: 5, a: 3, ld: 4, name: 'Night Goblin Fanatic', dice: 'D6' },
      ];
      orcs['fanatics'].rules = 'Immune to Psychology, Random Attacks, Random Movement, Skirmishers, Unbreakable';
    }
  }
}
// ---------- the armies bring their big pieces ----------
{
  const L = READY_LISTS, drop = (k, ...ts) => { for (const t of ts) { const i = L[k].units.map((e) => e.tpl).lastIndexOf(t); if (i >= 0) L[k].units.splice(i, 1); } }, size = (k, t, n, files) => { const e = L[k].units.find((x) => x.tpl === t); if (e) { e.size = n; if (files) e.files = files; } }, big = (tpl, label, base, o = {}) => ({ tpl, size: 1, files: 1, base, label, ...o }), add = (k, ...es) => L[k].units.push(...es);
  drop('empire', 'flagellants', 'pistoliers'); add('empire', big('great-cannon', 'Great Cannon', [60, 90]), big('helblaster-volley-gun', 'Helblaster', [60, 80]));
  drop('orcs', 'goblin-mob', 'orc-boar-chariots', 'black-orc-mob-core'); add('orcs', { tpl: 'black-orc-mob-core', size: 15, files: 5, champ: true, std: true, mus: true, label: 'Black Orcs (Bigboss)', chars: [{ tpl: 'orc-bigboss', kit: 'Great weapon', armour: 'Heavy armour' }] }, big('giant', 'Giant', [60, 100]), big('goblin-rock-lobber', 'Rock Lobber', [60, 100]));
  drop('bretonnia', 'mounted-yeomen', 'knights-errant'); add('bretonnia', { tpl: 'knights-errant', size: 7, files: 4, champ: true, std: true, mus: true }, big('field-trebuchet', 'Field Trebuchet', [80, 100]));
  drop('dwarfs', 'quarrellers'); add('dwarfs', big('cannon', 'Cannon', [60, 80]), big('organ-gun', 'Organ Gun', [60, 80]));
  drop('highelves', 'swordmasters'); size('highelves', 'elven-archers', 14, 7); add('highelves', big('eagle-claw-bolt-thrower', 'Eagle-Claw Bolt Thrower', [60, 80]), big('frostheart-phoenix-', 'Frostheart Phoenix', [60, 100]));
  drop('darkelves', 'har-ganeth-executioners'); size('darkelves', 'dark-elf-warriors', 20, 5); add('darkelves', big('reaper-bolt-throwers', 'Reaper Bolt Thrower', [60, 80]), big('war-hydra', 'War Hydra', [60, 100]));
  drop('woodelves', 'wardancers', 'deepwood-scouts-core'); add('woodelves', big('treeman', 'Treeman', [60, 80]), big('giant-eagle', 'Great Eagle', [50, 60]));
  drop('skaven', 'clanrats', 'night-runners', 'gutter-runners'); add('skaven', big('warp-lightning-cannon', 'Warp Lightning Cannon', [60, 100]), big('hell-pit-abomination', 'Hell Pit Abomination', [80, 120]));
  drop('vampires', 'blood-knights'); size('vampires', 'crypt-horrors', 5, 3); add('vampires', big('terrorgheist', 'Terrorgheist', [80, 120]));
  drop('tombkings', 'skeleton-chariots', 'skeleton-horsemen'); add('tombkings', big('screaming-skull-catapult', 'Screaming Skull Catapult', [60, 100]), big('khemrian-warsphinx', 'Khemrian Warsphinx', [60, 100]));
  drop('lizardmen', 'chameleon-skinks', 'cold-one-riders', 'skink-skirmishers'); size('lizardmen', 'temple-guard', 19, 5); add('lizardmen', { tpl: 'cold-one-riders', size: 5, files: 5, champ: true }, big('stegadon', 'Stegadon', [60, 100]));
  drop('ogres', 'maneaters'); add('ogres', big('ironblaster', 'Ironblaster', [60, 120]), big('giant', 'Giant', [60, 100]));
  drop('woc', 'chaos-warriors', 'chaos-trolls', 'chaos-chariot-core', 'marauder-horsemen'); size('woc', 'chaos-marauders', 16, 8); add('woc', big('hellcannon', 'Hellcannon', [60, 100]), big('warpfire-dragon', 'Warpfire Dragon', [100, 150]));
  drop('daemons', 'beasts-of-nurgle', 'seeker-chariot-of-slaanesh', 'bloodletters-of-khorne'); L.daemons.units.unshift({ tpl: 'bloodthirster', size: 0, files: 1, base: [100, 100], label: 'Bloodthirster (General)', chars: [{ tpl: 'bloodthirster', label: 'Bloodthirster', kit: 'Hand weapon', armour: 'Heavy armour', general: true }] }); add('daemons', { tpl: 'bloodletters-of-khorne', size: 20, files: 5, champ: true, std: true, mus: true });
  drop('beastmen', 'tuskgor-chariots', 'ungor-herd'); size('beastmen', 'bestigor-herds', 12, 4); add('beastmen', big('cygor', 'Cygor', [60, 100]));
  drop('chaosdwarfs', 'hobgoblin-cutthroats', "k'daai-fireborn", 'black-orc-mob'); add('chaosdwarfs', big('magma-cannon', 'Magma Cannon', [60, 90]), big('hellcannon', 'Hellcannon', [60, 100]));
  drop('cathay', 'jade-lancers', 'jade-lancers', 'peasant-levy'); add('cathay', big('cathayan-grand-cannon', 'Grand Cannon', [60, 90]), big('cathayan-sentinel', 'Cathayan Sentinel', [60, 100]));
}
// every wizard draws his own spells; only the two of the trainer battle always know the same ones
for (const k of Object.keys(READY_LISTS)) for (const e of READY_LISTS[k].units) for (const c of e.chars || []) if (c.wizard) { if (/_t$/.test(k)) c.wizard.fixed = true; else c.wizard = { level: WIZ[c.tpl] && WIZ[c.tpl][2] && WIZ[c.tpl][2][4] ? 4 : 2 }; }
