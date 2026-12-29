// ===== Dynamic TOW 1.5 Army Archetype Scorer & List Generator (v6.5) =====
// Scores every legal unit across all 17 factions for Offense, Defense, Shooting, Magic & Monster roles,
// and generates TOW-legal army lists for sizes 500 / 750 / 1000 / 1500 / 2000 / 2500 / 3000.

const ARCHETYPES = (() => {
  const SIZES = [500, 750, 1000, 1500, 2000, 2500, 3000];
  const ROUNDS = { 500: 4, 750: 5, 1000: 5, 1500: 5, 2000: 6, 2500: 6, 3000: 6 };

  // Target mixes matching user spec
  const MIX = {
    offensive: { name: 'Attack',   shock: 0.40, anvil: 0.40, shoot: 0.20, desc: 'Balanced aggressive: ~40% shock cav/monsters/elites, ~40% core melee blocks, ~20% support.' },
    defensive: { name: 'Defend',   shock: 0.25, anvil: 0.55, shoot: 0.20, desc: 'Hard anvil: ~55% tough/shielded/stubborn blocks, ~25% counter-punch, ~20% ranged/magic.' },
    shooting:  { name: 'Gun line', shock: 0.08, anvil: 0.32, shoot: 0.60, desc: 'Classic gunline: ~55–65% shooters & war machines, ~35–45% screens & defensive guards.' },
  };

  // Smart default enemy archetype per faction
  const FACTION_STYLE = {
    'empire-of-man': 'shooting', 'dwarfen-mountain-holds': 'shooting', 'chaos-dwarfs': 'shooting',
    'wood-elf-realms': 'shooting', 'skaven': 'shooting', 'high-elf-realms': 'defensive',
    'tomb-kings-of-khemri': 'defensive', 'vampire-counts': 'defensive', 'grand-cathay': 'defensive',
    'dark-elves': 'offensive', 'orc-and-goblin-tribes': 'offensive', 'kingdom-of-bretonnia': 'offensive',
    'warriors-of-chaos': 'offensive', 'daemons-of-chaos': 'offensive', 'beastmen-brayherds': 'offensive',
    'lizardmen': 'offensive', 'ogre-kingdoms': 'offensive',
  };

  const clean = (s) => String(s || '').replace(/\s*\{.*?\}/g, '').trim();
  const hasRe = (s, re) => re.test(String(s || ''));
  const basePts = (tpl) => (tpl && tpl.pts != null ? +tpl.pts : 10);

  function defKit(tpl) {
    const eq = (tpl.equipment && tpl.equipment.find((x) => x[3])) || (tpl.equipment && tpl.equipment[0]) || [''];
    const ar = (tpl.armor && tpl.armor.find((x) => x[3])) || (tpl.armor && tpl.armor[0]) || [''];
    return { eq: eq[0] || '', ar: ar[0] || '', str: `${eq[0] || ''}, ${ar[0] || ''}` };
  }

  function scoreUnit(army, id, tpl) {
    if (!tpl || !tpl.tt || !tpl.profiles || !tpl.profiles.length) return null;
    const p = tpl.profiles[0] || {};
    const rules = tpl.rules || '';
    const dk = defKit(tpl);
    const pk = typeof parseKit === 'function' ? parseKit(dk.str) : { cc: [], ranged: [], armour: 7, shield: false };
    const isChar = tpl.cat === 'characters';
    const isWM = tpl.tt === 'WM';
    const isCav = ['LCa', 'HCa', 'MCa', 'LCh', 'HCh'].includes(tpl.tt);
    const isMon = ['Be', 'MCr'].includes(tpl.tt);
    const isWiz = !!((typeof WIZ !== 'undefined' && WIZ[id]) || /wizard/i.test(rules) || (tpl.lores && tpl.lores.length));
    const hasFly = hasRe(rules, /Fly\s*\(/i);
    const hasRanged = pk.ranged && pk.ranged.length > 0 && pk.ranged.some((k) => {
      const w = typeof WEAPONS !== 'undefined' && WEAPONS[k];
      return w && !w.breath;
    });
    const hasBreath = hasRe(rules, /breath/i) || (pk.ranged || []).some((k) => typeof WEAPONS !== 'undefined' && WEAPONS[k] && WEAPONS[k].breath);

    // Numeric stat helpers
    const M = p.m || (tpl.profiles[1] && tpl.profiles[1].m) || 4;
    const WS = p.ws || 3;
    const BS = p.bs || (tpl.profiles[1] && tpl.profiles[1].bs) || 0;
    const S = p.s || 3;
    const T = p.t || 3;
    const W = p.w || 1;
    const A = p.a || 1;
    const Ld = p.ld || 7;
    const av = Math.max(2, (pk.armour != null ? pk.armour : 7) - (pk.shield ? 1 : 0));

    // --- OFFENSE SCORE ---
    let off = (WS * 1.4) + (S * 2.1) + (A * 2.4) + (M * 1.1);
    if (isCav) off += 6;
    if (isMon) off += 9;
    if (hasFly) off += 5;
    if (hasRe(rules, /Impact Hits/i)) off += 7;
    if (hasRe(rules, /Swiftstride/i)) off += 4;
    if (hasRe(rules, /Frenzy|Furious Charge|First Charge|Counter Charge/i)) off += 5;
    if (hasRe(rules, /Fear|Terror/i)) off += 4;
    if (hasRe(rules, /Armour Bane|Killing Blow|Cleaving Blow|Monster Slayer/i)) off += 4;
    if (hasRe(dk.eq, /lance|great weapon|halberd|flail|additional hand|morning star/i)) off += 4;
    if (hasBreath) off += 3;
    if (isWM) off = 2;

    // --- DEFENSE SCORE ---
    let def = (T * 2.6) + (W * 1.6) + ((7 - av) * 2.8) + (Ld * 0.9);
    if (tpl.tt === 'HI') def += 6;
    if (tpl.tt === 'RI') def += 2.5;
    if (hasRe(rules, /Stubborn|Unbreakable/i)) def += 8;
    if (hasRe(rules, /Ward\s*\(|Regeneration/i)) def += 6;
    if (hasRe(rules, /Shieldwall|Defensive Stance|Gromril/i)) def += 5;
    if (hasRe(rules, /Close Order/i)) def += 3;
    if (hasRe(rules, /Immune to Psychology|Indomitable/i)) def += 4;
    if (pk.shield) def += 3;
    if (hasRe(dk.eq, /spear|halberd|pike/i)) def += 2.5;
    if (isWM) def = 4;

    // --- SHOOTING SCORE ---
    let sht = 0;
    if (hasRanged) {
      sht = 12 + BS * 2.2;
      for (const rk of pk.ranged) {
        const w = typeof WEAPONS !== 'undefined' && WEAPONS[rk];
        if (!w || w.breath) continue;
        sht += Math.min(20, (w.range || 12) * 0.32);
        if (w.mode) sht += 16; // war machine weapon!
        if (w.shots) sht += (w.shots - 1) * 4;
        if (w.dice) sht += 6;
        if (w.volley) sht += 3;
        if (w.quick) sht += 3;
        if (w.mw) sht += 5;
        if (w.ap && w.ap <= -2) sht += 5;
      }
      if (isWM) sht += 10;
    } else if (hasBreath) {
      sht = 7;
    }

    // Role tags for UI display & Army Builder filter pills
    const tags = [];
    if (off >= 26 && !isWM && !isWiz) tags.push('Offense');
    if (def >= 27 && !isWM && !isWiz) tags.push('Defense');
    if (hasRanged || isWM) tags.push('Shooting');
    if (isWiz) tags.push('Magic');
    if (isMon) tags.push('Monster');
    if (!tags.length) tags.push(off >= def ? 'Offense' : 'Defense');

    // Tier classification for progressive size unlocking
    const unitBaseCost = isChar ? basePts(tpl) : basePts(tpl) * (tpl.min || 1);
    let tier = 1;
    if (isMon && (unitBaseCost >= 220 || tpl.tt === 'Be')) tier = 4;
    else if (isMon || (isWM && unitBaseCost >= 100) || (isChar && basePts(tpl) >= 160)) tier = 3;
    else if (isCav || isWM || isWiz || tpl.cat === 'special') tier = 2;
    if (tpl.cat === 'rare' && tier < 3) tier = 3;

    return {
      id, tpl, off, def, sht, isChar, isWM, isCav, isMon, isWiz,
      hasRanged, hasBreath, tags, tier, dk,
      minPts: unitBaseCost,
    };
  }

  function roleTags(army, tplId) {
    const tpl = UNIT_DATA[army] && UNIT_DATA[army][tplId];
    if (!tpl) return [];
    const sc = scoreUnit(army, tplId, tpl);
    return sc ? sc.tags : [];
  }

  // Filter eligible units by progressive size tier unlock
  function maxTierFor(limit) {
    if (limit <= 500) return 1;
    if (limit <= 750) return 2;
    if (limit <= 1000) return 2;
    if (limit <= 1500) return 3;
    return 4;
  }

  function estimateUnitPts(army, s, size, cmd) {
    return unitPoints(army, { tpl: s.id, size, kit: s.dk.eq || undefined, armour: s.dk.ar || undefined, ...cmd });
  }

  function generate(baseKey, limit = 2000, style = 'offensive') {
    const L = READY_LISTS[baseKey];
    if (!L) return null;
    const army = L.army;
    const mix = MIX[style] || MIX.offensive;
    const maxTier = maxTierFor(limit);
    const pool = [];
    for (const [id, tpl] of Object.entries(UNIT_DATA[army] || {})) {
      const sc = scoreUnit(army, id, tpl);
      if (!sc) continue;
      if (sc.tpl.cat === 'core' || sc.tier <= maxTier) pool.push(sc);
    }

    const cats = { characters: 0, core: 0, special: 0, rare: 0 };
    const maxChar = Math.floor(limit * 0.50);
    const minCore = Math.ceil(limit * 0.25);
    const maxSpec = Math.floor(limit * 0.50);
    const maxRare = Math.floor(limit * 0.25);
    const maxDup = limit <= 1000 ? 2 : 3;
    const dup = new Map();
    const out = [];
    let total = 0;

    const canAddCat = (cat, pts) => {
      if (total + pts > limit) return false;
      if (cat === 'characters' && cats.characters + pts > maxChar) return false;
      if (cat === 'special' && cats.special + pts > maxSpec) return false;
      if (cat === 'rare' && cats.rare + pts > maxRare) return false;
      return true;
    };
    const addUnit = (s, size, opts = {}) => {
      const cat = s.tpl.cat || 'core';
      const cap = maxCopiesFor(s.id, cat, limit);
      if ((dup.get(s.id) || 0) >= cap) return false;
      const files = opts.files || (s.isWM || s.isMon || s.tpl.tt === 'HCh' || s.tpl.tt === 'LCh' ? 1 : Math.min(size, s.isCav ? 5 : (size >= 15 ? 5 : Math.max(4, Math.ceil(size / 2)))));
      const entry = {
        tpl: s.id,
        size,
        files,
        kit: s.dk.eq || undefined,
        armour: s.dk.ar || undefined,
        ...(opts.champ && hasCmd(s.tpl, /champion/i) ? { champ: true } : {}),
        ...(opts.std && hasCmd(s.tpl, /standard/i) ? { std: true } : {}),
        ...(opts.mus && hasCmd(s.tpl, /musician/i) ? { mus: true } : {}),
      };
      if (typeof BASES !== 'undefined' && BASES[s.id]) entry.base = BASES[s.id].slice();
      const pts = unitPoints(army, entry);
      if (!canAddCat(cat, pts)) return false;
      total += pts;
      cats[cat] = (cats[cat] || 0) + pts;
      dup.set(s.id, (dup.get(s.id) || 0) + 1);
      out.push(entry);
      return true;
    };
    const hasCmd = (tpl, re) => (tpl.command || []).some((x) => re.test(x[0]));

    // 1. Pick General (highest Ld fitting within character cap, preferring archetype)
    const chars = pool.filter((s) => s.isChar && (s.tpl.command || []).some((x) => /general/i.test(x[0])));
    chars.sort((a, b) => {
      const la = (a.tpl.profiles[0].ld || 0), lb = (b.tpl.profiles[0].ld || 0);
      const sa = style === 'shooting' ? a.sht : style === 'defensive' ? a.def : a.off;
      const sb = style === 'shooting' ? b.sht : style === 'defensive' ? b.def : b.off;
      return (limit >= 1500 ? (lb - la) * 3 : 0) + (sb - sa) - ((b.minPts - a.minPts) * 0.04);
    });
    const genPick = chars.find((c) => basePts(c.tpl) <= Math.min(maxChar, limit * (limit <= 500 ? 0.36 : 0.25))) || chars.find((c) => basePts(c.tpl) <= maxChar);
    const chosenChars = [];
    if (genPick) {
      const cObj = { tpl: genPick.id, kit: genPick.dk.eq || undefined, armour: genPick.dk.ar || undefined, general: true };
      if (genPick.isWiz) {
        const lv = limit >= 2000 && typeof WIZ !== 'undefined' && WIZ[genPick.id] && WIZ[genPick.id][2] && WIZ[genPick.id][2][4] ? 4 : (limit >= 1000 ? 2 : 1);
        cObj.wizard = { level: lv };
      }
      const p = charPoints(army, cObj);
      if (canAddCat('characters', p)) {
        total += p; cats.characters += p;
        chosenChars.push({ cObj, sc: genPick });
      }
    }

    // 2. Add a Wizard (at 750+) if General isn't already one
    if (limit >= 750 && !chosenChars.some((x) => x.cObj.wizard)) {
      const wizList = pool.filter((s) => s.isChar && s.isWiz && s.id !== (genPick && genPick.id))
        .sort((a, b) => a.minPts - b.minPts);
      for (const wp of wizList) {
        if (chosenChars.some((x) => x.sc.id === wp.id) && (isUniqueChar(wp.id, wp.tpl) || isPer1000(wp.id))) continue;
        const genLd = (genPick && genPick.tpl.profiles[0].ld) || 99;
        if ((wp.tpl.profiles[0].ld || 0) > genLd) continue; // keep TOW highest-Ld General rule!
        const lv = limit >= 2000 && typeof WIZ !== 'undefined' && WIZ[wp.id] && WIZ[wp.id][2] && WIZ[wp.id][2][4] ? 4 : (limit >= 1000 ? 2 : 1);
        const cObj = { tpl: wp.id, kit: wp.dk.eq || undefined, armour: wp.dk.ar || undefined, wizard: { level: lv } };
        const p = charPoints(army, cObj);
        if (p <= Math.floor(maxChar * 0.55) && canAddCat('characters', p)) {
          total += p; cats.characters += p;
          chosenChars.push({ cObj, sc: wp });
          break;
        }
      }
    }

    // 3. Guarantee Core minimum (>= 25%!) using archetype-best Core units
    const coreRank = (s) => style === 'shooting' ? (s.hasRanged ? s.sht * 2.2 : s.def * 0.7) : style === 'defensive' ? s.def : s.off;
    const corePool = pool.filter((s) => !s.isChar && (s.tpl.cat || 'core') === 'core')
      .sort((a, b) => coreRank(b) - coreRank(a));

    let guard = 0;
    while (cats.core < minCore && corePool.length && guard++ < 12) {
      const s = corePool[(guard - 1) % Math.min(3, corePool.length)];
      const minSz = s.tpl.min || (s.isCav ? 5 : 10);
      const sz = s.isWM || s.isMon || s.tpl.tt === 'LCh' || s.tpl.tt === 'HCh' ? 1
        : s.isCav ? Math.max(minSz, limit >= 1500 ? 6 : 5)
        : Math.max(minSz, style === 'defensive' ? (limit >= 1500 ? 20 : 12) : (limit >= 1500 ? 15 : 10));
      if (!addUnit(s, sz, { champ: limit >= 750 && sz >= 5, std: limit >= 750 && sz >= 5, mus: limit >= 1000 && sz >= 5 })) {
        // try minimum size fallback
        if (!addUnit(s, minSz, {})) break;
      }
    }

    // 4. Fill remaining budget according to Attack / Defend / Gunline role ratios
    const nonCore = pool.filter((s) => !s.isChar);
    const shootPool = nonCore.filter((s) => s.hasRanged || s.isWM).sort((a, b) => b.sht - a.sht);
    const shockPool = nonCore.filter((s) => !s.isWM && (s.isCav || s.isMon || s.off >= 24)).sort((a, b) => b.off - a.off);
    const anvilPool = nonCore.filter((s) => !s.isWM).sort((a, b) => b.def - a.def);

    const limitedShooting = style === 'shooting' && shootPool.length < 2;

    const tryPick = (list, preferLarge) => {
      for (const s of list) {
        const minSz = s.tpl.min || (s.isCav ? 5 : 10);
        const isSingle = s.isWM || s.isMon || s.tpl.tt === 'LCh' || s.tpl.tt === 'HCh';
        const sz = isSingle ? 1 : s.isCav ? Math.max(minSz, 5) : Math.max(minSz, preferLarge && limit >= 1500 ? 18 : 10);
        if (addUnit(s, sz, { champ: !isSingle && limit >= 750, std: !isSingle && limit >= 1000 && s.tpl.tt !== 'RI' })) return true;
        if (!isSingle && addUnit(s, minSz, {})) return true;
      }
      return false;
    };

    const budgetLeft = () => limit - total;
    const plan = style === 'shooting'
      ? [shootPool, shootPool, anvilPool, shootPool, shockPool, shootPool, anvilPool, shootPool]
      : style === 'defensive'
        ? [anvilPool, anvilPool, shootPool, shockPool, anvilPool, shootPool, shockPool, anvilPool]
        : [shockPool, anvilPool, shockPool, shootPool, shockPool, anvilPool, shockPool, shootPool];

    for (let round = 0; round < plan.length && budgetLeft() >= 55; round++) {
      const targetList = plan[round];
      const ok = tryPick(targetList, targetList === anvilPool);
      if (!ok && targetList !== anvilPool) tryPick(anvilPool, false);
    }
    // Top up remaining points with Core filler if possible
    for (let k = 0; k < 4 && budgetLeft() >= 45; k++) {
      if (!tryPick(corePool, style === 'defensive')) break;
    }

    // 5. Attach Characters (solo for Be/MCr/Ch, inside best infantry/cav block otherwise)
    for (const { cObj, sc } of chosenChars) {
      const isSoloChar = ['Be', 'MCr', 'LCh', 'HCh'].includes(sc.tpl.tt) || sc.isWM;
      const host = !isSoloChar && out.find((u) => {
        const ut = UNIT_DATA[army][u.tpl];
        return ut && u.size >= 5 && !['WM', 'Be', 'MCr', 'LCh', 'HCh'].includes(ut.tt) && ((ut.tt === 'HCa' || ut.tt === 'LCa') === (sc.tpl.tt === 'HCa' || sc.tpl.tt === 'LCa'));
      });
      if (host) {
        host.chars = host.chars || [];
        host.chars.push(cObj);
      } else {
        const solo = {
          tpl: sc.id, size: 0, files: 1,
          label: clean(sc.tpl.name) + (cObj.general ? ' (General)' : ''),
          chars: [cObj],
        };
        if (typeof BASES !== 'undefined' && BASES[sc.id]) solo.base = BASES[sc.id].slice();
        out.unshift(solo);
      }
    }

    // Build compiled READY_LISTS-compatible object
    const listObj = {
      army,
      baseKey,
      name: `${L.name.split(' — ')[0]} — ${mix.name} (${limit.toLocaleString()})`,
      colour: L.colour,
      limit,
      small: limit <= 1000,
      archetype: style,
      limitedShooting,
      total,
      cats,
      units: out,
    };
    return listObj;
  }

  // Iconic TOW 1.5 restricted units: max 0-1 per 1,000 pts of agreed game size (min 1)
  const PER_1000 = new Set([
    'steam-tank', 'warpfire-dragon', 'hell-pit-abomination', 'cathayan-sentinel',
    'casket-of-souls', 'dreadquake-mortar', 'iron-daemon', 'necrosphinx', 'necrolith-colossus',
    'stonehorn', 'thundertusk', 'ancient-stegadon', 'sun-dragon', 'forest-dragon',
    'zombie-dragon', 'terrorgheist', 'war-hydra', 'treeman', 'cygor', 'ghorgon',
    'jabberslythe', 'hellcannon', 'doomwheel', 'anvil-of-doom', 'sky-lantern',
    'bloodthirster', 'lord-of-change', 'great-unclean-one', 'keeper-of-secrets',
    'flamespyre-phoenix', 'frostheart-phoenix-', 'mortis-engine', 'black-coach',
  ]);
  const UNIQUE_CHARS = new Set([
    'miao-ying', 'general-hans-von-lowenhacke', 'lady-élisse-duachaard',
    'ogdruz-swampdigga', 'lord-kroak', 'settra-the-imperishable',
  ]);
  function isUniqueChar(id, tpl) {
    if (UNIQUE_CHARS.has(id)) return true;
    const nm = String((tpl && tpl.name) || '');
    return /\b(named|unique)\b/i.test(nm);
  }
  function isPer1000(id) { return PER_1000.has(id); }
  function maxCopiesFor(id, cat, limit) {
    if (isPer1000(id)) return Math.max(1, Math.floor(limit / 1000));
    if (cat === 'core') return 999;
    return limit <= 1000 ? 2 : 3;
  }

  // Shared single-source-of-truth TOW 1.5 legality validator (used by Builder & New Battle)
  function validateList(listObj, limitOverride) {
    if (!listObj || !listObj.army || !Array.isArray(listObj.units)) {
      return { legal: false, warnings: ['Army list is empty or missing.'], total: 0, cats: { characters: 0, core: 0, special: 0, rare: 0 } };
    }
    const army = listObj.army;
    const limit = limitOverride || listObj.limit || (listObj.small ? 750 : 2000);
    const cats = { characters: 0, core: 0, special: 0, rare: 0 };
    const warnings = [];
    const dup = new Map();
    const charDup = new Map();
    let total = 0, gens = 0, bsbs = 0, genIsBsb = false, maxCharLd = 0, genLd = 0, genName = '';
    for (const u of listObj.units) {
      const ut = UNIT_DATA[army] && UNIT_DATA[army][u.tpl];
      if (!ut) continue;
      if (u.size > 0) {
        const up = unitPoints(army, { ...u, chars: [] });
        total += up;
        const cat = ut.cat || 'core';
        cats[cat] = (cats[cat] || 0) + up;
        if (ut.min && u.size < ut.min) warnings.push(`${clean(ut.name)} is below min size (${u.size}/${ut.min}).`);
        dup.set(u.tpl, (dup.get(u.tpl) || 0) + 1);
      }
      for (const c of u.chars || []) {
        const ct = UNIT_DATA[army] && UNIT_DATA[army][c.tpl];
        if (!ct) continue;
        const cp = charPoints(army, c);
        total += cp;
        cats.characters += cp;
        charDup.set(c.tpl, (charDup.get(c.tpl) || 0) + 1);
        const ld = (ct.profiles && ct.profiles[0] && ct.profiles[0].ld) || 0;
        if (ld > maxCharLd) maxCharLd = ld;
        if (c.general) { gens++; genLd = ld; genName = clean(ct.name); }
        if (c.bsb) bsbs++;
        if (c.general && c.bsb) genIsBsb = true;
        if (u.size > 0 && c.mount && !/^on foot$/i.test(c.mount) && typeof MOUNTS !== 'undefined') {
          const mOpt = (ct.mounts || []).find((m) => m[0] === c.mount) || c.mount;
          const mi = MOUNTS.resolve(mOpt);
          if (mi && ['Be', 'MCr', 'LCh', 'HCh'].includes(mi.tt)) {
            warnings.push(`${clean(ct.name)} on ${clean(c.mount)} (${mi.tt}) cannot join a unit — must deploy Solo.`);
          }
        }
      }
    }
    for (const [tid, n] of dup.entries()) {
      const ut = UNIT_DATA[army][tid];
      if (!ut) continue;
      const cap = maxCopiesFor(tid, ut.cat || 'core', limit);
      if (n > cap) {
        warnings.push(isPer1000(tid)
          ? `${clean(ut.name)}: restricted 0–1 per 1,000 pts (max ${cap} at ${limit.toLocaleString()} pts, ${n} taken).`
          : `${clean(ut.name)}: max ${cap} identical ${ut.cat} choices at ${limit.toLocaleString()} pts (${n} taken).`);
      }
    }
    for (const [cid, n] of charDup.entries()) {
      const ct = UNIT_DATA[army][cid];
      if (!ct) continue;
      if (isUniqueChar(cid, ct) && n > 1) {
        warnings.push(`${clean(ct.name)} is a unique named character (max 1, ${n} taken).`);
      } else if (isPer1000(cid) && n > Math.max(1, Math.floor(limit / 1000))) {
        const cap = Math.max(1, Math.floor(limit / 1000));
        warnings.push(`${clean(ct.name)}: restricted 0–1 per 1,000 pts (max ${cap} at ${limit.toLocaleString()} pts, ${n} taken).`);
      }
    }
    if (!listObj.units.length) warnings.push('Add at least one unit.');
    if (total > limit) warnings.push(`Over points limit by ${total - limit} pts (${total}/${limit}).`);
    if (cats.characters > Math.floor(limit * 0.5)) warnings.push(`Characters exceed 50% (${cats.characters}/${Math.floor(limit * 0.5)} pts).`);
    if (cats.core < Math.ceil(limit * 0.25)) warnings.push(`Core is below 25% (${cats.core}/${Math.ceil(limit * 0.25)} pts).`);
    if (cats.special > Math.floor(limit * 0.5)) warnings.push(`Special exceeds 50% (${cats.special}/${Math.floor(limit * 0.5)} pts).`);
    if (cats.rare > Math.floor(limit * 0.25)) warnings.push(`Rare exceeds 25% (${cats.rare}/${Math.floor(limit * 0.25)} pts).`);
    if (listObj.units.length && gens === 0) warnings.push('No General designated (must pick 1 character as General).');
    if (gens > 1) warnings.push(`More than one General selected (${gens}).`);
    if (bsbs > 1) warnings.push(`Only one Battle Standard Bearer is allowed (${bsbs}).`);
    if (genIsBsb) warnings.push('General cannot also be the Battle Standard Bearer (TOW 1.5).');
    if (gens === 1 && genLd < maxCharLd) warnings.push(`${genName} (Ld ${genLd}) cannot be General — another character has higher Leadership (Ld ${maxCharLd}).`);
    return { legal: warnings.length === 0, warnings, total, cats, limit };
  }

  return { SIZES, ROUNDS, MIX, FACTION_STYLE, scoreUnit, roleTags, generate, validateList, isPer1000, isUniqueChar, maxCopiesFor };
})();
