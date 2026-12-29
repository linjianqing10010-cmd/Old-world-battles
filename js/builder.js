// ===== Custom Army Builder & Roster Completeness Auditor (Warhammer: The Old World 1.5) =====
const BUILDER = (() => {
  const SAVE_KEY = 'rf_custom_lists_v1';
  const ACTIVE_KEY = 'rf_custom_active_v1';
  const LIMIT_PRESETS = [500, 750, 1000, 1500, 2000, 2500, 3000];
  const CAT_ORDER = ['characters', 'core', 'special', 'rare'];
  const CAT_LABEL = { characters: 'Characters', core: 'Core', special: 'Special', rare: 'Rare' };
  const CAT_RULES = {
    characters: { max: 0.50, label: 'max 50%' },
    core:       { min: 0.25, label: 'min 25%' },
    special:    { max: 0.50, label: 'max 50%' },
    rare:       { max: 0.25, label: 'max 25%' },
  };
  const BASES = {
    'great-cannon': [60, 90], 'helblaster-volley-gun': [60, 80], 'giant': [60, 100],
    'goblin-rock-lobber': [60, 100], 'field-trebuchet': [80, 100], 'cannon': [60, 80],
    'organ-gun': [60, 80], 'eagle-claw-bolt-thrower': [60, 80], 'frostheart-phoenix-': [60, 100],
    'reaper-bolt-throwers': [60, 80], 'war-hydra': [60, 100], 'treeman': [60, 80],
    'giant-eagle': [50, 60], 'warp-lightning-cannon': [60, 100], 'hell-pit-abomination': [80, 120],
    'terrorgheist': [80, 120], 'screaming-skull-catapult': [60, 100], 'khemrian-warsphinx': [60, 100],
    'stegadon': [60, 100], 'ironblaster': [60, 120], 'hellcannon': [60, 100],
    'warpfire-dragon': [100, 150], 'bloodthirster': [100, 100], 'cygor': [60, 100],
    'magma-cannon': [60, 90], 'cathayan-grand-cannon': [60, 90], 'cathayan-sentinel': [60, 100],
    'mortar': [60, 80], 'steam-tank': [80, 120], 'snotling-pump-wagon': [50, 75],
    // Wave A base sizes (mm)
    'slann-mage-priest': [50, 50], 'terradon-riders': [40, 40], 'ripperdactyl-riders': [40, 40],
    'razordon-pack': [50, 75], 'salamander-pack': [50, 75],
    'ancient-stegadon': [60, 100], 'bastiladon': [60, 100], 'troglodon': [50, 100], 'carnosaur': [50, 100],
    'lord-of-change': [100, 100], 'great-unclean-one': [100, 100], 'keeper-of-secrets': [100, 100],
    'daemon-prince-daemons': [50, 50], 'bloodcrushers-of-khorne': [50, 75], 'plague-drones-of-nurgle': [50, 75],
    'screamers-of-tzeentch': [40, 40], 'fiends-of-slaanesh': [50, 75], 'skull-cannon-of-khorne': [50, 100],
    'soul-grinder': [100, 100], 'exalted-seeker-chariot-of-slaanesh': [100, 100], 'hellflayer-of-slaanesh': [60, 100],
    'corpse-cart': [50, 100], 'black-coach': [50, 100], 'mortis-engine': [50, 100],
    'varghulf': [50, 50], 'zombie-dragon': [100, 150], 'dire-wolves': [25, 50], 'hexwraiths': [30, 60],
    // Wave B & C base sizes (mm)
    'anvil-of-doom': [60, 60], 'gyrocopter': [50, 50], 'gyrobomber': [50, 75], 'grudge-thrower': [60, 80], 'flame-cannon': [60, 80],
    'dragon-mage': [60, 100], 'tiranoc-chariot': [50, 100], 'lothern-skycutter': [60, 100], 'flamespyre-phoenix': [60, 100],
    'great-eagle-he': [50, 60], 'sun-dragon': [60, 100], 'merwyrm': [60, 100], 'treeman-ancient': [60, 80],
    'forest-dragon': [60, 100], 'miao-ying': [100, 150], 'fire-rain-rocket': [60, 90], 'sky-lantern': [60, 100],
    'gorebeast-chariot': [50, 100], 'dragon-ogre-shaggoth': [50, 75], 'chimera': [60, 100], 'chaos-giant': [60, 100],
    'razorgor-chariot': [50, 100], 'ghorgon': [60, 100], 'jabberslythe': [60, 100], 'necrosphinx': [60, 100],
    'necrolith-colossus': [60, 100], 'casket-of-souls': [60, 100], 'deathshrieker-rocket-launcher': [60, 90],
    'iron-daemon': [60, 120], 'dreadquake-mortar': [60, 100], 'scourgerunner-chariot': [50, 100], 'kharibdyss': [60, 100],
    'doomwheel': [50, 100], 'plagueclaw-catapult': [60, 100], 'gnoblar-scraplauncher': [60, 120],
    'stonehorn': [100, 150], 'thundertusk': [100, 150], 'bonegrinder-giant': [80, 120], 'wyvern': [60, 100],
  };

  // Dedicated 3D figures verified from f/*.png packs (plus known same aliases).
  // Used to badge each roster entry honestly as "3D" vs "Stand-in" even before the pack loads.
  const DEDICATED_MODELS = new Set([
    // beastmen
    'beastmen-brayherds:bestigor-herds-core','beastmen-brayherds:bestigor-herds','beastmen-brayherds:beastlord','beastmen-brayherds:wargor','beastmen-brayherds:bray-shaman','beastmen-brayherds:centigor-herd-core','beastmen-brayherds:cygor','beastmen-brayherds:gor-herds','beastmen-brayherds:minotaur-herds','beastmen-brayherds:ungor-herd','beastmen-brayherds:tuskgor-chariots',
    // bretonnia
    'kingdom-of-bretonnia:damsel','kingdom-of-bretonnia:duke','kingdom-of-bretonnia:paladin','kingdom-of-bretonnia:field-trebuchet','kingdom-of-bretonnia:grail-knights','kingdom-of-bretonnia:knights-errant','kingdom-of-bretonnia:men-at-arms','kingdom-of-bretonnia:mounted-knights-of-the-realm','kingdom-of-bretonnia:mounted-yeomen','kingdom-of-bretonnia:peasant-bowmen','kingdom-of-bretonnia:questing-knights',
    // cathay
    'grand-cathay:astromancer','grand-cathay:gate-master','grand-cathay:gate-keeper','grand-cathay:cathayan-grand-cannon','grand-cathay:cathayan-sentinel','grand-cathay:crane-gunner-team','grand-cathay:iron-hail-gunners','grand-cathay:jade-lancers-core','grand-cathay:jade-lancers','grand-cathay:jade-warriors','grand-cathay:jade-warriors-special','grand-cathay:peasant-levy',
    // chaos dwarfs
    'chaos-dwarfs:black-orc-mob','chaos-dwarfs:daemonsmith-sorcerer','chaos-dwarfs:infernal-castellan','chaos-dwarfs:infernal-seneschal','chaos-dwarfs:hellcannon','chaos-dwarfs:hobgoblin-cutthroats','chaos-dwarfs:hobgoblin-wolf-raiders','chaos-dwarfs:infernal-guard','chaos-dwarfs:infernal-ironsworn-core','chaos-dwarfs:k\'daai-fireborn','chaos-dwarfs:magma-cannon',
    // daemons
    'daemons-of-chaos:beasts-of-nurgle','daemons-of-chaos:bloodletters-of-khorne','daemons-of-chaos:bloodthirster','daemons-of-chaos:daemonic-herald-of-khorne','daemons-of-chaos:daemonic-herald-of-nurgle','daemons-of-chaos:daemonic-herald-of-tzeentch','daemons-of-chaos:daemonettes-of-slaanesh','daemons-of-chaos:flesh-hounds-of-khorne-core','daemons-of-chaos:pink-horrors-of-tzeentch-core','daemons-of-chaos:plaguebearers-of-nurgle','daemons-of-chaos:seekers-of-slaanesh-core','daemons-of-chaos:seeker-chariot-of-slaanesh',
    // dark elves
    'dark-elves:black-guard-of-naggarond','dark-elves:dark-elf-dreadlord','dark-elves:dark-elf-master','dark-elves:sorceress','dark-elves:cold-one-knights','dark-elves:cold-one-chariots','dark-elves:dark-elf-warriors','dark-elves:dark-riders','dark-elves:har-ganeth-executioners','dark-elves:reaper-bolt-throwers','dark-elves:repeater-crossbowmen','dark-elves:war-hydra','dark-elves:witch-elves',
    // dwarfs
    'dwarfen-mountain-holds:king','dwarfen-mountain-holds:thane','dwarfen-mountain-holds:runesmith','dwarfen-mountain-holds:cannon','dwarfen-mountain-holds:dwarf-warriors','dwarfen-mountain-holds:hammerers','dwarfen-mountain-holds:ironbreakers','dwarfen-mountain-holds:long-beards','dwarfen-mountain-holds:organ-gun','dwarfen-mountain-holds:quarrellers','dwarfen-mountain-holds:rangers-core','dwarfen-mountain-holds:slayers','dwarfen-mountain-holds:thunderers',
    // empire
    'empire-of-man:captain-of-the-empire','empire-of-man:general-of-the-empire','empire-of-man:master-mage','empire-of-man:empire-greatswords','empire-of-man:empire-knights','empire-of-man:flagellants','empire-of-man:great-cannon','empire-of-man:helblaster-volley-gun','empire-of-man:outriders','empire-of-man:pistoliers','empire-of-man:state-missile-troops','empire-of-man:state-troops',
    // high elves
    'high-elf-realms:mage','high-elf-realms:prince','high-elf-realms:noble','high-elf-realms:eagle-claw-bolt-thrower','high-elf-realms:ellyrian-reavers','high-elf-realms:elven-archers','high-elf-realms:elven-spearmen','high-elf-realms:frostheart-phoenix-','high-elf-realms:phoenix-guard','high-elf-realms:silver-helms','high-elf-realms:swordmasters','high-elf-realms:white-lions','high-elf-realms:lion-chariot-of-chrace',
    // lizardmen
    'lizardmen:saurus-oldblood','lizardmen:saurus-scar-veteran','lizardmen:skink-priest','lizardmen:chameleon-skinks','lizardmen:cold-one-riders','lizardmen:kroxigors','lizardmen:saurus-warrior','lizardmen:skink-skirmishers','lizardmen:stegadon','lizardmen:temple-guard',
    // ogres
    'ogre-kingdoms:butcher','ogre-kingdoms:tyrant','ogre-kingdoms:bruiser','ogre-kingdoms:giant','ogre-kingdoms:gnoblar-fighters','ogre-kingdoms:gnoblar-trappers','ogre-kingdoms:ironblaster','ogre-kingdoms:ironguts','ogre-kingdoms:leadbelchers','ogre-kingdoms:maneaters','ogre-kingdoms:ogre-bulls',
    // orcs
    'orc-and-goblin-tribes:black-orc-mob','orc-and-goblin-tribes:black-orc-mob-core','orc-and-goblin-tribes:goblin-bigboss','orc-and-goblin-tribes:orc-bigboss','orc-and-goblin-tribes:orc-warboss','orc-and-goblin-tribes:orc-weirdboy','orc-and-goblin-tribes:common-troll-mob','orc-and-goblin-tribes:giant','orc-and-goblin-tribes:goblin-mob','orc-and-goblin-tribes:goblin-rock-lobber','orc-and-goblin-tribes:goblin-wolf-rider-mob','orc-and-goblin-tribes:night-goblin-mob','orc-and-goblin-tribes:orc-boar-boy-mob','orc-and-goblin-tribes:orc-mob','orc-and-goblin-tribes:orc-boar-chariots',
    // skaven
    'skaven:grey-seer','skaven:skaven-warlord','skaven:skaven-chieftain','skaven:clanrats','skaven:gutter-runners','skaven:hell-pit-abomination','skaven:night-runners','skaven:plague-monks','skaven:rat-ogres','skaven:stormvermin','skaven:warp-lightning-cannon','skaven:warplock-jezzails',
    // tomb kings
    'tomb-kings-of-khemri:mortuary-priest','tomb-kings-of-khemri:tomb-king','tomb-kings-of-khemri:royal-herald','tomb-kings-of-khemri:khemrian-warsphinx','tomb-kings-of-khemri:screaming-skull-catapult','tomb-kings-of-khemri:skeleton-archers','tomb-kings-of-khemri:skeleton-horsemen','tomb-kings-of-khemri:skeleton-warriors','tomb-kings-of-khemri:tomb-guard-core','tomb-kings-of-khemri:ushabti','tomb-kings-of-khemri:skeleton-chariots',
    // vampire counts
    'vampire-counts:black-knights-core','vampire-counts:blood-knights','vampire-counts:master-necromancer','vampire-counts:vampire-count','vampire-counts:wight-lord','vampire-counts:crypt-ghouls','vampire-counts:crypt-horrors','vampire-counts:grave-guard-core','vampire-counts:skeleton-warriors','vampire-counts:terrorgheist','vampire-counts:zombies',
    // warriors of chaos
    'warriors-of-chaos:chaos-lord','warriors-of-chaos:exalted-champion','warriors-of-chaos:exalted-sorcerer','warriors-of-chaos:chaos-knights','warriors-of-chaos:chaos-marauders','warriors-of-chaos:chaos-trolls','warriors-of-chaos:chaos-warriors','warriors-of-chaos:chosen-chaos-warriors','warriors-of-chaos:hellcannon','warriors-of-chaos:marauder-horsemen','warriors-of-chaos:warpfire-dragon','warriors-of-chaos:chaos-chariot-core',
    // wood elves
    'wood-elf-realms:glade-lord','wood-elf-realms:glade-captain','wood-elf-realms:spellsinger','wood-elf-realms:deepwood-scouts-core','wood-elf-realms:dryads','wood-elf-realms:eternal-guard','wood-elf-realms:giant-eagle','wood-elf-realms:glade-guard','wood-elf-realms:glade-riders','wood-elf-realms:treekin-core','wood-elf-realms:treeman','wood-elf-realms:wardancers','wood-elf-realms:wild-riders-core','wood-elf-realms:wildwood-rangers',
  ]);

  const S = {
    slot: 0,           // 0 = player army, 1 = enemy army
    listKey: 'empire', // READY_LISTS base key (e.g. 'empire')
    name: 'My Army',
    limit: 2000,
    freePlay: false,
    cat: 'core',
    search: '',
    showAll: false,
    entries: [],       // draft units (type: 'unit' | 'char')
    expandedId: null,
    nextId: 1,
    onApply: null,
    tab: 'build',      // 'build' | 'roster' | 'saved'
  };

  // --- 3D miniature portrait loader & cache ---
  const portCache = new Map();
  const loadingPacks = new Set();
  const failedPacks = new Set();
  const packState = { status: 'idle' }; // 'idle' | 'loading' | 'ready' | 'failed'

  function packKeyOf(army) {
    return (typeof V3 !== 'undefined' && V3.pack && V3.pack[army]) || army;
  }
  function packReady(army) {
    const pk = packKeyOf(army);
    return !!(typeof V3 !== 'undefined' && V3.ready && !V3.failed && typeof FIG !== 'undefined' && FIG.packs && FIG.packs[pk]);
  }
  function resolveFig(army, tplId, opts = {}) {
    const tpl = UNIT_DATA[army] && UNIT_DATA[army][tplId];
    if (!tpl) return null;
    const isChar = tpl.cat === 'characters';
    const who = isChar ? { kind: 'char', i: 0 } : { kind: 'rf', std: !!opts.std, mus: !!opts.mus };
    const mountName = opts.mount || '';
    if (typeof MODELS3D !== 'undefined' && typeof V3 !== 'undefined' && V3.ready && !V3.failed) {
      const mt = MODELS3D.mountTpl ? MODELS3D.mountTpl(mountName) : null;
      const ctpl = mt || (MODELS3D.has(tplId) ? tplId : null);
      if (ctpl) return { key: packKeyOf(army), name: ctpl, tpl: ctpl, mount: mountName, char: isChar, who, bsb: !!opts.bsb, custom: true };
    }
    if (!packReady(army) || typeof V3.figFor !== 'function') return null;
    const kitStr = [opts.kit || defaultChoice(tpl.equipment), opts.armour || defaultChoice(tpl.armor), ...(opts.extras || [])].join(', ');
    const mounted = !!(opts.mount && !/^on foot$/i.test(opts.mount));
    const mountDef = mounted && tpl.mounts ? tpl.mounts.find((m) => m[0] === opts.mount) : null;
    const tt = (mountDef && mountDef[4]) || tpl.tt || 'RI';
    const troop = TROOP[tt] || TROOP.RI;
    const mockU = {
      uid: `bld:${army}:${tplId}:${isChar ? 'c' : 'u'}:${mounted ? 1 : 0}:${kitStr}`,
      army,
      tpl: tplId,
      tt,
      troop,
      kitStr,
      chars: isChar ? [{ tpl: tplId, name: cleanName(tpl.name), mountProf: mounted ? (mountDef && mountDef[3] && mountDef[3][0]) || {} : null, bsb: !!opts.bsb }] : [],
    };
    const f = V3.figFor(mockU, who);
    return f && f.name ? { key: f.key, name: f.name, who, bsb: !!opts.bsb } : null;
  }
  function portraitUrl(army, tplId, opts = {}) {
    const sz = opts.size || 128;
    const f = resolveFig(army, tplId, opts);
    if (!f) return '';
    const ck = `${f.key}|${f.name}|${f.tpl || ''}|${f.mount || ''}|${f.char ? 1 : 0}|${f.who.kind}|${f.who.std ? 1 : 0}|${f.bsb ? 1 : 0}|${sz}`;
    if (portCache.has(ck)) return portCache.get(ck);
    try {
      const cv = V3.snapshot(f.key, f.name, { w: sz / 2, h: sz / 2, who: f.who, bsb: f.bsb, tpl: f.tpl, mount: f.mount, char: f.char });
      const url = cv ? cv.toDataURL('image/png') : '';
      if (url) portCache.set(ck, url);
      return url;
    } catch (e) {
      return '';
    }
  }
  function ensurePack(army) {
    if (typeof V3 === 'undefined' || V3.failed) { packState.status = 'failed'; return; }
    const pk = packKeyOf(army);
    const glbPending = typeof window.MIAO_YING_READY === 'function' && !window.MIAO_YING_READY();
    if (packReady(army) && !glbPending) { packState.status = 'ready'; return; }
    if (loadingPacks.has(pk) || failedPacks.has(pk)) return;
    loadingPacks.add(pk);
    packState.status = 'loading';
    const b = typeof boot === 'function' ? boot() : V3.boot();
    Promise.resolve(b)
      .then(() => {
        if (V3.failed) throw new Error('WebGL unavailable');
        return Promise.all([
          packReady(army) ? Promise.resolve() : V3.loadArmies([army]),
          window.MIAO_YING_PRELOAD ? window.MIAO_YING_PRELOAD() : Promise.resolve(),
        ]);
      })
      .then(() => {
        loadingPacks.delete(pk);
        packState.status = 'ready';
        hydratePortraits();
      })
      .catch((e) => {
        console.warn('builder portraits', e);
        loadingPacks.delete(pk);
        failedPacks.add(pk);
        packState.status = 'failed';
        const stEl = document.getElementById('bldArtStatus');
        if (stEl) stEl.textContent = '3D previews unavailable in this browser';
      });
  }
  function thumbHtml(army, tplId, opts = {}) {
    const sz = opts.size || 128;
    const cls = opts.cls || 'bld-thumb';
    const hasCustom3D = typeof MODELS3D !== 'undefined' && MODELS3D.has && MODELS3D.has(tplId);
    const paintedIcon = !hasCustom3D && (!opts.mount || /^on foot$/i.test(opts.mount)) && typeof UnitAssets !== 'undefined' && UnitAssets.iconOf ? UnitAssets.iconOf(tplId) : null;
    if (paintedIcon) return `<span class="${cls} ready"><img src="${esc(paintedIcon)}" alt="" style="object-fit:cover;border-radius:6px"></span>`;
    const data = `data-port-army="${esc(army)}" data-port-id="${esc(tplId)}" data-port-sz="${sz}" data-port-kit="${esc(opts.kit || '')}" data-port-arm="${esc(opts.armour || '')}" data-port-mt="${esc(opts.mount || '')}" data-port-bsb="${opts.bsb ? 1 : 0}" data-port-std="${opts.std ? 1 : 0}"`;
    const url = packReady(army) ? portraitUrl(army, tplId, opts) : '';
    if (url) return `<span class="${cls} ready" ${data}><img src="${url}" alt=""></span>`;
    return `<span class="${cls}" ${data}><img alt="" style="display:none"><i>${esc((cleanName((UNIT_DATA[army] && UNIT_DATA[army][tplId] || {}).name) || '?').slice(0, 2).toUpperCase())}</i></span>`;
  }
  function hydratePortraits() {
    const sh = document.getElementById('builder');
    if (!sh || !sh.classList.contains('show')) return;
    const curArmy = armyOf(S.listKey);
    const stEl = document.getElementById('bldArtStatus');
    if (stEl) stEl.textContent = packReady(curArmy) ? '3D miniatures ready' : packState.status === 'loading' ? 'Loading 3D models…' : '';
    sh.querySelectorAll('[data-port-id]').forEach((box) => {
      if (box.classList.contains('ready')) return;
      const army = box.dataset.portArmy;
      if (!packReady(army)) return;
      const url = portraitUrl(army, box.dataset.portId, {
        size: +box.dataset.portSz || 128,
        kit: box.dataset.portKit || '',
        armour: box.dataset.portArm || '',
        mount: box.dataset.portMt || '',
        bsb: box.dataset.portBsb === '1',
        std: box.dataset.portStd === '1',
      });
      if (!url) return;
      const img = box.querySelector('img');
      if (img) { img.src = url; img.style.display = 'block'; }
      const ph = box.querySelector('i');
      if (ph) ph.style.display = 'none';
      box.classList.add('ready');
    });
  }
  function statTableHtml(tpl, opts = {}) {
    if (!tpl || !tpl.profiles || !tpl.profiles.length) return '';
    const cols = ['m', 'ws', 'bs', 's', 't', 'w', 'i', 'a', 'ld'];
    const row = (p, label, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><td>${esc(label || p.name)}</td>${cols.map((c) => `<td>${p[c] == null ? '–' : p[c]}</td>`).join('')}</tr>`;
    const rows = tpl.profiles.map((p) => row(p));
    let rulesHtml = '';
    if (opts.mount && !/^on foot$/i.test(opts.mount) && tpl.mounts && typeof MOUNTS !== 'undefined') {
      const mt = tpl.mounts.find((m) => m[0] === opts.mount);
      const info = mt ? MOUNTS.resolve(mt) : null;
      if (info) {
        const kit = parseKit([opts.kit || defaultChoice(tpl.equipment), opts.armour || defaultChoice(tpl.armor), ...(opts.extras || [])].join(', '));
        const comb = MOUNTS.combine(tpl.profiles[0], kit, info);
        rows.push(row(info.prof, `${info.cleanName} (${info.tt})`));
        if (comb) {
          rows.push(row(comb, `Combined · ${comb.save > 6 ? 'No Sv' : comb.save + '+ Sv'} · US ${comb.us}`, 'mount-comb'));
          if (info.rules && info.rules.length) rulesHtml = `<div class="muted small" style="margin-top:4px"><b>Mount rules:</b> ${esc(info.rules.join(', '))}</div>`;
        }
      }
    }
    return `<table class="prof bld-prof"><tr><th></th>${cols.map((c) => `<th>${c.toUpperCase()}</th>`).join('')}</tr>${rows.join('')}</table>${rulesHtml}`;
  }

  // --- helpers ---
  const cleanName = (s) => String(s || '').replace(/\s*\{.*?\}/g, '').trim();
  const armyOf = (key) => (READY_LISTS[key] ? READY_LISTS[key].army : 'empire-of-man');
  const colourOf = (key) => (READY_LISTS[key] ? READY_LISTS[key].colour : '#b08b3e');
  const shortOf = (key) => (READY_LISTS[key] ? READY_LISTS[key].name.split(' — ')[0] : key);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function isPlayable(tpl) {
    return !!(tpl && tpl.tt && TROOP[tpl.tt] && tpl.profiles && tpl.profiles.length > 0);
  }
  function has3D(army, id) {
    return DEDICATED_MODELS.has(`${army}:${id}`) || (typeof MODELS3D !== 'undefined' && MODELS3D.has(id));
  }
  function isWizardTpl(id, tpl) {
    if (!tpl) return false;
    if (WIZ[id]) return true;
    if (tpl.lores && tpl.lores.length) return true;
    if ((tpl.options || []).some((o) => /wizard/i.test(o[0]))) return true;
    return false;
  }
  function isOptionalWizard(tpl) {
    return (tpl.options || []).some((o) => /level\s+\d+\s+wizard/i.test(o[0]));
  }
  function wizardLevels(id, tpl) {
    if (isOptionalWizard(tpl)) {
      const levels = [0];
      for (const o of tpl.options || []) {
        const m = o[0].match(/level\s+(\d+)\s+wizard/i);
        if (m) levels.push(+m[1]);
      }
      return [...new Set(levels)].sort((a, b) => a - b);
    }
    const w = WIZ[id];
    const costMap = w && w[2];
    if (costMap && costMap[3] !== undefined) return [3, 4];
    if (costMap && costMap[4] !== undefined) return [2, 4];
    if (/lord|weirdnob|oddnob|prophetess|necromancer|seer|lady/i.test(id)) return [3, 4];
    return [1, 2];
  }
  function loresFor(id, tpl) {
    if (WIZ[id] && WIZ[id][0] && WIZ[id][0].length) return WIZ[id][0];
    if (tpl && tpl.lores && tpl.lores.length) return tpl.lores.map((l) => l.replace(/-magic$/, '')).filter((l) => LORES[l]);
    return ['battle', 'elementalism', 'illusion'];
  }
  function canBSB(tpl) {
    return (tpl.command || []).some((c) => /battle standard/i.test(c[0]));
  }
  function canGeneral(tpl) {
    return (tpl.command || []).some((c) => /general/i.test(c[0])) || tpl.cat === 'characters';
  }
  function cmdOpt(tpl, re) {
    return (tpl.command || []).find((c) => re.test(c[0])) || null;
  }
  function defaultChoice(arr) {
    if (!arr || !arr.length) return '';
    return (arr.find((x) => x[3]) || arr[0])[0];
  }
  function defaultSize(tpl) {
    if (tpl.tt === 'WM' || tpl.tt === 'Be' || tpl.tt === 'MCr' || tpl.tt === 'HCh' || tpl.tt === 'LCh') return tpl.min || 1;
    if (tpl.min && tpl.min > 0) return tpl.min;
    if (tpl.tt === 'MI' || tpl.tt === 'MCa') return 3;
    if (tpl.tt === 'LCa' || tpl.tt === 'HCa') return 5;
    return 10;
  }
  function isSoloKind(tpl) {
    return tpl.tt === 'WM' || tpl.tt === 'Be' || tpl.tt === 'MCr';
  }
  function canHostChar(unitEntry, army) {
    const t = UNIT_DATA[army][unitEntry.tpl];
    if (!t || unitEntry.kind !== 'unit') return false;
    return !['WM', 'Be', 'MCr', 'LCh', 'HCh'].includes(t.tt);
  }
  function defaultFiles(tpl, size) {
    if (size <= 1 || isSoloKind(tpl)) return 1;
    if (tpl.tt === 'MI' || tpl.tt === 'MCa') return Math.min(size, 3);
    if (tpl.tt === 'LCa' || tpl.tt === 'HCa') return Math.min(size, 5);
    return Math.min(size, 5);
  }

  // --- entry builders ---
  function makeUnitEntry(army, tplId) {
    const tpl = UNIT_DATA[army][tplId];
    const size = defaultSize(tpl);
    return {
      id: S.nextId++,
      kind: 'unit',
      tpl: tplId,
      size,
      files: defaultFiles(tpl, size),
      kit: defaultChoice(tpl.equipment),
      armour: defaultChoice(tpl.armor),
      extras: [],
      champ: false,
      std: false,
      mus: false,
    };
  }
  function makeCharEntry(army, tplId) {
    const tpl = UNIT_DATA[army][tplId];
    const wiz = isWizardTpl(tplId, tpl);
    const levels = wiz ? wizardLevels(tplId, tpl) : [];
    const defaultLv = wiz ? (isOptionalWizard(tpl) ? 0 : levels[0]) : 0;
    const lores = wiz ? loresFor(tplId, tpl) : [];
    const hasGen = S.entries.some((e) => e.kind === 'char' && e.general);
    return {
      id: S.nextId++,
      kind: 'char',
      tpl: tplId,
      kit: defaultChoice(tpl.equipment),
      armour: defaultChoice(tpl.armor),
      extras: [],
      mount: tpl.mounts && tpl.mounts.length ? defaultChoice(tpl.mounts) : '',
      general: !hasGen,
      bsb: false,
      joinId: null, // null = solo
      wizLevel: defaultLv,
      wizLore: lores[0] || '',
    };
  }

  // --- point calculators (mirror rules.js exactly) ---
  function entryToCharObj(e) {
    const obj = {
      tpl: e.tpl,
      kit: e.kit || undefined,
      armour: e.armour || undefined,
      extras: e.extras && e.extras.length ? e.extras.slice() : undefined,
      mount: e.mount && !/^on foot$/i.test(e.mount) ? e.mount : undefined,
      general: !!e.general,
      bsb: !!e.bsb,
    };
    if (e.wizLevel > 0) {
      obj.wizard = { level: e.wizLevel };
      if (e.wizLore) obj.wizard.lore = e.wizLore;
    }
    return obj;
  }
  function entryPoints(army, e) {
    if (e.kind === 'char') return charPoints(army, entryToCharObj(e));
    const uObj = {
      tpl: e.tpl,
      size: e.size,
      files: e.files,
      kit: e.kit || undefined,
      armour: e.armour || undefined,
      extras: e.extras && e.extras.length ? e.extras.slice() : undefined,
      champ: !!e.champ,
      std: !!e.std,
      mus: !!e.mus,
    };
    return unitPoints(army, uObj);
  }

  function statsOf(army, entries, limit) {
    const cats = { characters: 0, core: 0, special: 0, rare: 0 };
    const warnings = [];
    let total = 0, gens = 0, bsbs = 0, genIsBsb = false, maxCharLd = 0, genLd = 0, genName = '';
    const dupCounts = new Map();
    for (const e of entries) {
      const tpl = UNIT_DATA[army][e.tpl];
      if (!tpl) continue;
      const p = entryPoints(army, e);
      total += p;
      const cat = e.kind === 'char' ? 'characters' : (tpl.cat || 'core');
      cats[cat] = (cats[cat] || 0) + p;
      if (e.kind === 'char') {
        const cLd = (tpl.profiles && tpl.profiles[0] && tpl.profiles[0].ld) || 0;
        if (cLd > maxCharLd) maxCharLd = cLd;
        if (e.general) { gens++; genLd = cLd; genName = cleanName(tpl.name); }
        if (e.bsb) bsbs++;
        if (e.general && e.bsb) genIsBsb = true;
        if (e.joinId != null && e.mount && !/^on foot$/i.test(e.mount) && typeof MOUNTS !== 'undefined') {
          const mOpt = (tpl.mounts || []).find((m) => m[0] === e.mount) || e.mount;
          const mi = MOUNTS.resolve(mOpt);
          if (mi && ['Be', 'MCr', 'LCh', 'HCh'].includes(mi.tt)) {
            warnings.push(`${cleanName(tpl.name)} on ${cleanName(e.mount)} (${mi.tt}) cannot join a unit — set Placement to Solo.`);
          }
        }
      } else {
        if (tpl.min && e.size < tpl.min) warnings.push(`${cleanName(tpl.name)} is below min size (${e.size}/${tpl.min}).`);
        dupCounts.set(e.tpl, (dupCounts.get(e.tpl) || 0) + 1);
      }
    }
    const maxDup = limit <= 1000 ? 2 : 3;
    const charDup = new Map();
    for (const e of entries) {
      if (e.kind === 'char') charDup.set(e.tpl, (charDup.get(e.tpl) || 0) + 1);
    }
    for (const [tid, n] of dupCounts.entries()) {
      const ut = UNIT_DATA[army][tid];
      if (!ut) continue;
      const cap = typeof ARCHETYPES !== 'undefined' ? ARCHETYPES.maxCopiesFor(tid, ut.cat || 'core', limit) : (ut.cat === 'core' ? 999 : maxDup);
      if (n > cap) {
        warnings.push((typeof ARCHETYPES !== 'undefined' && ARCHETYPES.isPer1000(tid))
          ? `${cleanName(ut.name)}: restricted 0–1 per 1,000 pts (max ${cap} at ${limit.toLocaleString()} pts, ${n} taken).`
          : `${cleanName(ut.name)}: max ${cap} identical ${ut.cat} choices at ${limit.toLocaleString()} pts (${n} taken).`);
      }
    }
    for (const [cid, n] of charDup.entries()) {
      const ct = UNIT_DATA[army][cid];
      if (!ct || typeof ARCHETYPES === 'undefined') continue;
      if (ARCHETYPES.isUniqueChar(cid, ct) && n > 1) {
        warnings.push(`${cleanName(ct.name)} is a unique named character (max 1, ${n} taken).`);
      } else if (ARCHETYPES.isPer1000(cid) && n > Math.max(1, Math.floor(limit / 1000))) {
        const cap = Math.max(1, Math.floor(limit / 1000));
        warnings.push(`${cleanName(ct.name)}: restricted 0–1 per 1,000 pts (max ${cap} at ${limit.toLocaleString()} pts, ${n} taken).`);
      }
    }
    if (!entries.length) warnings.push('Add at least one unit.');
    if (total > limit) warnings.push(`Over points limit by ${total - limit} pts.`);
    if (cats.characters > limit * 0.5) warnings.push(`Characters exceed 50% (${cats.characters}/${Math.floor(limit * 0.5)} pts).`);
    if (cats.core < limit * 0.25) warnings.push(`Core is below 25% (${cats.core}/${Math.ceil(limit * 0.25)} pts).`);
    if (cats.special > limit * 0.5) warnings.push(`Special exceeds 50% (${cats.special}/${Math.floor(limit * 0.5)} pts).`);
    if (cats.rare > limit * 0.25) warnings.push(`Rare exceeds 25% (${cats.rare}/${Math.ceil(limit * 0.25)} pts).`);
    if (entries.length && gens === 0) warnings.push('No General designated (pick a character as General).');
    if (gens > 1) warnings.push('More than one General selected.');
    if (bsbs > 1) warnings.push('Only one Battle Standard Bearer is allowed.');
    if (genIsBsb) warnings.push('General cannot also be the Battle Standard Bearer (TOW 1.5).');
    if (gens === 1 && genLd < maxCharLd) warnings.push(`${genName} (Ld ${genLd}) cannot be General — another character has higher Leadership (Ld ${maxCharLd}).`);
    return { total, cats, warnings, legal: warnings.length === 0 };
  }

  // --- convert draft entries into READY_LISTS format ---
  function compileList() {
    const army = armyOf(S.listKey);
    const units = [];
    const byId = new Map();
    for (const e of S.entries) {
      if (e.kind !== 'unit') continue;
      const tpl = UNIT_DATA[army][e.tpl];
      if (!tpl) continue;
      const out = {
        tpl: e.tpl,
        size: e.size,
        files: Math.max(1, Math.min(e.size, e.files || defaultFiles(tpl, e.size))),
      };
      if (e.kit) out.kit = e.kit;
      if (e.armour) out.armour = e.armour;
      if (e.extras && e.extras.length) out.extras = e.extras.slice();
      if (e.champ) out.champ = true;
      if (e.std) out.std = true;
      if (e.mus) out.mus = true;
      if (BASES[e.tpl]) out.base = BASES[e.tpl].slice();
      byId.set(e.id, out);
      units.push(out);
    }
    const chars = S.entries.filter((e) => e.kind === 'char');
    let hasGen = chars.some((c) => c.general);
    for (const c of chars) {
      const tpl = UNIT_DATA[army][c.tpl];
      if (!tpl) continue;
      const cObj = entryToCharObj(c);
      if (!hasGen) { cObj.general = true; hasGen = true; }
      const host = c.joinId != null ? byId.get(c.joinId) : null;
      if (host) {
        host.chars = host.chars || [];
        host.chars.push(cObj);
      } else {
        const solo = {
          tpl: c.tpl,
          size: 0,
          files: 1,
          label: cleanName(tpl.name) + (cObj.general ? ' (General)' : ''),
          chars: [cObj],
        };
        if (BASES[c.tpl]) solo.base = BASES[c.tpl].slice();
        else if (cObj.mount) {
          const mt = (tpl.mounts || []).find((m) => m[0] === cObj.mount);
          if (mt && mt[4] && BASE_MM[mt[4]]) solo.base = BASE_MM[mt[4]].slice();
        }
        units.unshift(solo);
      }
    }
    return {
      army,
      baseKey: S.listKey,
      name: `${shortOf(S.listKey)} — ${S.name.trim() || 'Custom'}`,
      colour: colourOf(S.listKey),
      custom: true,
      freePlay: !!S.freePlay,
      limit: S.limit,
      small: S.limit <= 1000,
      units,
    };
  }

  // --- import a READY_LISTS preset into draft entries ---
  function loadFromReadyList(key) {
    const L = READY_LISTS[key];
    if (!L) return;
    const army = L.army;
    const entries = [];
    for (const u of L.units || []) {
      const tpl = UNIT_DATA[army][u.tpl];
      if (!tpl || !isPlayable(tpl)) continue;
      if (u.size === 0 && u.chars && u.chars.length) {
        for (const c of u.chars) {
          const ct = UNIT_DATA[army][c.tpl];
          if (!ct || !isPlayable(ct)) continue;
          entries.push({
            id: S.nextId++,
            kind: 'char',
            tpl: c.tpl,
            kit: c.kit || defaultChoice(ct.equipment),
            armour: c.armour || defaultChoice(ct.armor),
            extras: (c.extras || []).slice(),
            mount: c.mount || (ct.mounts && ct.mounts.length ? defaultChoice(ct.mounts) : ''),
            general: !!c.general,
            bsb: !!c.bsb,
            joinId: null,
            wizLevel: c.wizard ? c.wizard.level : 0,
            wizLore: (c.wizard && c.wizard.lore) || (isWizardTpl(c.tpl, ct) ? loresFor(c.tpl, ct)[0] : ''),
          });
        }
        continue;
      }
      const ue = {
        id: S.nextId++,
        kind: 'unit',
        tpl: u.tpl,
        size: u.size,
        files: u.files || defaultFiles(tpl, u.size),
        kit: u.kit || defaultChoice(tpl.equipment),
        armour: u.armour || defaultChoice(tpl.armor),
        extras: (u.extras || []).slice(),
        champ: !!u.champ,
        std: !!u.std,
        mus: !!u.mus,
      };
      entries.push(ue);
      for (const c of u.chars || []) {
        const ct = UNIT_DATA[army][c.tpl];
        if (!ct || !isPlayable(ct)) continue;
        entries.push({
          id: S.nextId++,
          kind: 'char',
          tpl: c.tpl,
          kit: c.kit || defaultChoice(ct.equipment),
          armour: c.armour || defaultChoice(ct.armor),
          extras: (c.extras || []).slice(),
          mount: c.mount || (ct.mounts && ct.mounts.length ? defaultChoice(ct.mounts) : ''),
          general: !!c.general,
          bsb: !!c.bsb,
          joinId: ue.id,
          wizLevel: c.wizard ? c.wizard.level : 0,
          wizLore: (c.wizard && c.wizard.lore) || (isWizardTpl(c.tpl, ct) ? loresFor(c.tpl, ct)[0] : ''),
        });
      }
    }
    S.entries = entries;
    S.expandedId = null;
  }

  // --- persistence (saved custom lists + active battle custom lists) ---
  function readSaved() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '[]') || []; } catch (e) { return []; }
  }
  function writeSaved(arr) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(arr)); } catch (e) { toast('Could not save list in this browser.'); }
  }
  function persistActive() {
    const out = {};
    for (const k of ['custom_0', 'custom_1']) if (READY_LISTS[k]) out[k] = READY_LISTS[k];
    try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(out)); } catch (e) {}
  }
  function restoreActive() {
    try {
      const obj = JSON.parse(localStorage.getItem(ACTIVE_KEY) || '{}') || {};
      for (const k of ['custom_0', 'custom_1']) {
        if (obj[k] && obj[k].army && Array.isArray(obj[k].units) && obj[k].units.length) READY_LISTS[k] = obj[k];
      }
    } catch (e) {}
  }
  function registerCustom(slot, compiled) {
    const key = slot === 1 ? 'custom_1' : 'custom_0';
    READY_LISTS[key] = compiled;
    persistActive();
    return key;
  }
  function clearCustom(slot) {
    const key = slot === 1 ? 'custom_1' : 'custom_0';
    delete READY_LISTS[key];
    persistActive();
  }

  // --- Roster completeness audit for an army ---
  function auditArmy(army) {
    const data = UNIT_DATA[army] || {};
    const rows = { playable: [], incomplete: [] };
    for (const [id, tpl] of Object.entries(data)) {
      const ok = isPlayable(tpl);
      const item = {
        id,
        name: cleanName(tpl.name),
        cat: tpl.cat || 'core',
        tt: tpl.tt || '—',
        pts: tpl.pts,
        model: has3D(army, id) ? '3D' : 'Stand-in',
        wizard: isWizardTpl(id, tpl),
        mounts: (tpl.mounts || []).length,
        reason: !tpl.tt ? 'missing troop type' : !TROOP[tpl.tt] ? `unknown troop type (${tpl.tt})` : (!tpl.profiles || !tpl.profiles.length) ? 'missing profile stats' : '',
      };
      if (ok) rows.playable.push(item); else rows.incomplete.push(item);
    }
    rows.playable.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || a.name.localeCompare(b.name));
    rows.incomplete.sort((a, b) => a.name.localeCompare(b.name));
    return rows;
  }

  // --- UI rendering ---
  function ensureSheet() {
    let sh = document.getElementById('builder');
    if (sh) return sh;
    sh = document.createElement('div');
    sh.className = 'sheet';
    sh.id = 'builder';
    sh.innerHTML = `<header><h2>Army Builder</h2><button class="ib" id="bldClose" aria-label="Close">${svg(IC.x, 20)}</button></header><div class="in bld-wrap" id="bldBody"></div>`;
    document.getElementById('app').appendChild(sh);
    sh.querySelector('#bldClose').onclick = () => sh.classList.remove('show');
    return sh;
  }

  function renderCompBar(label, pts, limit, rule) {
    const pctVal = limit ? Math.round((pts / limit) * 100) : 0;
    const cap = rule.max != null ? Math.floor(limit * rule.max) : Math.ceil(limit * rule.min);
    const bad = rule.max != null ? pts > cap : pts < cap;
    const w = Math.min(100, limit ? (pts / limit) * 100 : 0);
    const mark = Math.min(100, (rule.max != null ? rule.max : rule.min) * 100);
    return `<div class="bld-bar ${bad ? 'bad' : 'ok'}">
      <div class="bld-bar-top"><b>${label}</b><span>${pts} pts (${pctVal}%) · ${rule.label}</span></div>
      <div class="bld-track"><i style="width:${w}%"></i><u style="left:${mark}%"></u></div>
    </div>`;
  }

  function renderUnitEditor(army, e) {
    const tpl = UNIT_DATA[army][e.tpl];
    if (!tpl) return '';
    const p = entryPoints(army, e);
    if (e.kind === 'char') {
      const mountOpts = (tpl.mounts || []).map((m) => `<option value="${esc(m[0])}" ${e.mount === m[0] ? 'selected' : ''}>${esc(cleanName(m[0]))}${m[4] ? ` [${m[4]}]` : ''} (${m[1] ? '+' + m[1] : '0'} pts)</option>`).join('');
      const hostUnits = S.entries.filter((x) => canHostChar(x, army)).map((u) => {
        const ut = UNIT_DATA[army][u.tpl];
        return `<option value="${u.id}" ${e.joinId === u.id ? 'selected' : ''}>Join: ${esc(cleanName(ut.name))} (${u.size})</option>`;
      }).join('');
      const wiz = isWizardTpl(e.tpl, tpl);
      const levels = wiz ? wizardLevels(e.tpl, tpl) : [];
      const lores = wiz ? loresFor(e.tpl, tpl) : [];
      const kitOpts = (tpl.equipment || []).map((x) => `<option value="${esc(x[0])}" ${e.kit === x[0] ? 'selected' : ''}>${esc(cleanName(x[0]))} (${x[1] ? '+' + x[1] : '0'} pts)</option>`).join('');
      const armOpts = (tpl.armor || []).map((x) => `<option value="${esc(x[0])}" ${e.armour === x[0] ? 'selected' : ''}>${esc(cleanName(x[0]))} (${x[1] ? '+' + x[1] : '0'} pts)</option>`).join('');
      const extraBoxes = (tpl.options || []).filter((x) => !/^wizard$/i.test(x[0]) && !/level\s+\d+\s+wizard/i.test(x[0])).map((x) => {
        const chk = (e.extras || []).includes(x[0]) ? 'checked' : '';
        return `<label class="bld-chk"><input type="checkbox" data-act="extra" data-id="${e.id}" data-val="${esc(x[0])}" ${chk}><span>${esc(cleanName(x[0]))} (+${x[1]} pts)</span></label>`;
      }).join('');
      return `<div class="bld-editor">
        <div class="bld-preview-card">
          ${thumbHtml(army, e.tpl, { size: 224, cls: 'bld-preview', kit: e.kit, armour: e.armour, mount: e.mount, bsb: e.bsb })}
          <div class="bld-preview-info">
            <div class="bld-preview-title"><b>${esc(cleanName(tpl.name))}</b> <span class="bld-badge ${has3D(army, e.tpl) ? 'm3d' : 'mpx'}">${has3D(army, e.tpl) ? '3D Model' : 'Proxy Model'}</span></div>
            <div class="muted small">${esc(tpl.cat)} · ${esc(tpl.tt || '—')} · ${p} pts${e.mount && !/^on foot$/i.test(e.mount) ? ` · Mounted: ${esc(cleanName(e.mount))}` : ''}</div>
            ${statTableHtml(tpl, { mount: e.mount, kit: e.kit, armour: e.armour, extras: e.extras })}
          </div>
        </div>
        <div class="bld-grid2">
          <label>Placement<select data-act="join" data-id="${e.id}"><option value="">Solo unit</option>${hostUnits}</select></label>
          ${tpl.mounts && tpl.mounts.length ? `<label>Mount<select data-act="mount" data-id="${e.id}">${mountOpts}</select></label>` : ''}
          ${kitOpts ? `<label>Weapons<select data-act="kit" data-id="${e.id}">${kitOpts}</select></label>` : ''}
          ${armOpts ? `<label>Armour<select data-act="armour" data-id="${e.id}">${armOpts}</select></label>` : ''}
          ${wiz ? `<label>Wizard Level<select data-act="wizLv" data-id="${e.id}">${levels.map((lv) => `<option value="${lv}" ${e.wizLevel === lv ? 'selected' : ''}>${lv === 0 ? 'Not a wizard' : `Level ${lv} (+${wizCost(e.tpl, lv)} pts)`}</option>`).join('')}</select></label>` : ''}
          ${wiz && e.wizLevel > 0 ? `<label>Lore<select data-act="wizLore" data-id="${e.id}">${lores.map((l) => `<option value="${esc(l)}" ${e.wizLore === l ? 'selected' : ''}>${esc(LORES[l] ? LORES[l].name : l)}</option>`).join('')}</select></label>` : ''}
        </div>
        <div class="bld-checks">
          ${canGeneral(tpl) ? `<label class="bld-chk"><input type="checkbox" data-act="general" data-id="${e.id}" ${e.general ? 'checked' : ''}><span>Army General</span></label>` : ''}
          ${canBSB(tpl) ? `<label class="bld-chk"><input type="checkbox" data-act="bsb" data-id="${e.id}" ${e.bsb ? 'checked' : ''}><span>Battle Standard Bearer (+${(cmdOpt(tpl, /battle standard/i) || [0, 25])[1]} pts)</span></label>` : ''}
          ${extraBoxes}
        </div>
      </div>`;
    }

    const minSz = tpl.min || 1;
    const solo = isSoloKind(tpl);
    const kitOpts = (tpl.equipment || []).map((x) => `<option value="${esc(x[0])}" ${e.kit === x[0] ? 'selected' : ''}>${esc(cleanName(x[0]))} (${x[1] ? '+' + x[1] + '/m' : '0'})</option>`).join('');
    const armOpts = (tpl.armor || []).map((x) => `<option value="${esc(x[0])}" ${e.armour === x[0] ? 'selected' : ''}>${esc(cleanName(x[0]))} (${x[1] ? '+' + x[1] + '/m' : '0'})</option>`).join('');
    const champO = cmdOpt(tpl, /champion/i), stdO = cmdOpt(tpl, /standard/i), musO = cmdOpt(tpl, /musician/i);
    const extraBoxes = (tpl.options || []).map((x) => {
      const chk = (e.extras || []).includes(x[0]) ? 'checked' : '';
      return `<label class="bld-chk"><input type="checkbox" data-act="extra" data-id="${e.id}" data-val="${esc(x[0])}" ${chk}><span>${esc(cleanName(x[0]))} (+${x[1]}${x[2] ? '/m' : ' flat'})</span></label>`;
    }).join('');
    return `<div class="bld-editor">
      <div class="bld-preview-card">
        ${thumbHtml(army, e.tpl, { size: 224, cls: 'bld-preview', kit: e.kit, armour: e.armour, std: e.std })}
        <div class="bld-preview-info">
          <div class="bld-preview-title"><b>${esc(cleanName(tpl.name))}</b> <span class="bld-badge ${has3D(army, e.tpl) ? 'm3d' : 'mpx'}">${has3D(army, e.tpl) ? '3D Model' : 'Proxy Model'}</span></div>
          <div class="muted small">${esc(tpl.cat)} · ${esc(tpl.tt || '—')} · ${solo ? `Base ${(BASES[e.tpl] || BASE_MM[tpl.tt] || [60, 60]).join('×')} mm · ` : `${e.size} model${e.size === 1 ? '' : 's'} · `}${p} pts</div>
          ${statTableHtml(tpl)}
        </div>
      </div>
      ${!solo ? `<div class="bld-size-row">
        <div><b>Models</b> <small class="muted">min ${minSz}</small></div>
        <div class="bld-step">
          <button type="button" data-act="size" data-id="${e.id}" data-d="-5">−5</button>
          <button type="button" data-act="size" data-id="${e.id}" data-d="-1">−1</button>
          <span>${e.size}</span>
          <button type="button" data-act="size" data-id="${e.id}" data-d="1">+1</button>
          <button type="button" data-act="size" data-id="${e.id}" data-d="5">+5</button>
        </div>
        <div><b>Files</b></div>
        <div class="bld-step">
          <button type="button" data-act="files" data-id="${e.id}" data-d="-1">−</button>
          <span>${e.files}</span>
          <button type="button" data-act="files" data-id="${e.id}" data-d="1">+</button>
        </div>
      </div>` : `<div class="muted small">Single model unit · Base ${(BASES[e.tpl] || BASE_MM[tpl.tt] || [60, 60]).join('×')} mm · ${p} pts</div>`}
      <div class="bld-grid2">
        ${kitOpts ? `<label>Weapons<select data-act="kit" data-id="${e.id}">${kitOpts}</select></label>` : ''}
        ${armOpts ? `<label>Armour<select data-act="armour" data-id="${e.id}">${armOpts}</select></label>` : ''}
      </div>
      <div class="bld-checks">
        ${champO ? `<label class="bld-chk"><input type="checkbox" data-act="champ" data-id="${e.id}" ${e.champ ? 'checked' : ''}><span>Champion (+${champO[1]} pts)</span></label>` : ''}
        ${stdO ? `<label class="bld-chk"><input type="checkbox" data-act="std" data-id="${e.id}" ${e.std ? 'checked' : ''}><span>Standard bearer (+${stdO[1]} pts)</span></label>` : ''}
        ${musO ? `<label class="bld-chk"><input type="checkbox" data-act="mus" data-id="${e.id}" ${e.mus ? 'checked' : ''}><span>Musician (+${musO[1]} pts)</span></label>` : ''}
        ${extraBoxes}
      </div>
    </div>`;
  }

  function render() {
    const body = document.getElementById('bldBody');
    if (!body) return;
    const army = armyOf(S.listKey);
    const st = statsOf(army, S.entries, S.limit);
    const audit = auditArmy(army);
    const keys = (typeof ORDER !== 'undefined' ? ORDER : Object.keys(READY_LISTS)).filter((k) => READY_LISTS[k] && !/_[ts]$/.test(k) && !/^custom_/.test(k));
    const armyOptions = keys.map((k) => `<option value="${k}" ${k === S.listKey ? 'selected' : ''}>${esc(shortOf(k))}</option>`).join('');

    const artStatus = packReady(army) ? '3D miniatures ready' : packState.status === 'failed' ? '3D previews unavailable' : 'Loading 3D miniatures…';
    let html = `<div class="bld-hero" style="background-image:url(art/a-${esc(S.listKey)}.webp)">
      <div class="bld-hero-in">
        <div>
          <div class="bld-hero-kicker">${S.slot === 1 ? 'Enemy Army' : 'Your Army'} · Warhammer: The Old World 1.5</div>
          <h3>${esc(shortOf(S.listKey))}</h3>
        </div>
        <span class="bld-art-status" id="bldArtStatus">${esc(artStatus)}</span>
      </div>
    </div>
    <div class="bld-top">
      <div class="bld-slot-row">
        <label>Faction<select id="bldFaction">${armyOptions}</select></label>
        <label>List name<input id="bldName" type="text" maxlength="40" value="${esc(S.name)}"></label>
        <label>Points<select id="bldLimit">${LIMIT_PRESETS.map((n) => `<option value="${n}" ${n === S.limit ? 'selected' : ''}>${n.toLocaleString()} pts</option>`).join('')}</select></label>
      </div>
      <div class="bld-meta-row">
        <div class="bld-total ${st.total > S.limit ? 'bad' : ''}"><b>${st.total.toLocaleString()}</b> / ${S.limit.toLocaleString()} pts</div>
        <label class="bld-chk"><input type="checkbox" id="bldFree" ${S.freePlay ? 'checked' : ''}><span>Free play (ignore % caps)</span></label>
        <div class="bld-quick">
          <button type="button" class="b2" id="bldPresetF">Load 2k preset</button>
          <button type="button" class="b2" id="bldPresetS">Load 750 preset</button>
          <button type="button" class="b2" id="bldClear">Clear</button>
        </div>
      </div>
      <div class="bld-bars">
        ${CAT_ORDER.map((c) => renderCompBar(CAT_LABEL[c], st.cats[c], S.limit, CAT_RULES[c])).join('')}
      </div>
      ${st.warnings.length ? `<div class="bld-warn">${st.warnings.map((w) => `<div>• ${esc(w)}</div>`).join('')}</div>` : `<div class="bld-ok">✓ Legal Warhammer: The Old World 1.5 list</div>`}
    </div>

    <div class="bld-tabs">
      <button type="button" class="${S.tab === 'build' ? 'on' : ''}" data-tab="build">Build (${S.entries.length})</button>
      <button type="button" class="${S.tab === 'saved' ? 'on' : ''}" data-tab="saved">Saved Lists</button>
      <button type="button" class="${S.tab === 'roster' ? 'on' : ''}" data-tab="roster">Roster Audit (${audit.playable.length}/${audit.playable.length + audit.incomplete.length})</button>
    </div>`;

    if (S.tab === 'build') {
      const q = S.search.trim().toLowerCase();
      const roleF = S.roleFilter || '';
      const roleTagsOf = (id) => (typeof ARCHETYPES !== 'undefined' ? ARCHETYPES.roleTags(army, id) : []);
      const catalog = audit.playable.filter((r) => r.cat === S.cat && (!q || r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)) && (!roleF || roleTagsOf(r.id).includes(roleF)));
      const missingInCat = S.showAll ? audit.incomplete.filter((r) => r.cat === S.cat && (!q || r.name.toLowerCase().includes(q))) : [];

      html += `<div class="bld-split">
        <section class="bld-pane">
          <h4>Add to Army</h4>
          <div class="bld-cat-tabs">${CAT_ORDER.map((c) => `<button type="button" class="${S.cat === c ? 'on' : ''}" data-cat="${c}">${CAT_LABEL[c]}</button>`).join('')}</div>
          <div class="bld-cat-tabs" style="margin-top:4px;opacity:.92">${[['', 'All'], ['Offense', 'Offense'], ['Defense', 'Defense'], ['Shooting', 'Shooting'], ['Magic', 'Magic'], ['Monster', 'Monster']].map(([v, l]) => `<button type="button" class="${roleF === v ? 'on' : ''}" data-role="${v}" style="font-size:11px;padding:3px 7px">${l}</button>`).join('')}</div>
          <input id="bldSearch" type="search" placeholder="Search units…" value="${esc(S.search)}">
          <div class="bld-catalog">
            ${catalog.map((r) => {
              const rtags = roleTagsOf(r.id).map((tg) => `<span class="bld-badge" style="background:rgba(218,184,116,.18);color:#f0cf88;border:1px solid rgba(218,184,116,.35)">${tg}</span>`).join(' ');
              return `<div class="bld-cat-item">
              ${thumbHtml(army, r.id, { size: 128 })}
              <div class="bld-cat-info">
                <b>${esc(r.name)}</b> <span class="bld-badge ${r.model === '3D' ? 'm3d' : 'mpx'}">${r.model}</span>${r.wizard ? ' <span class="bld-badge mwz">Wizard</span>' : ''} ${rtags}
                <div class="muted small">${r.tt} · ${r.pts} pts${r.mounts ? ` · ${r.mounts} mount opts` : ''}</div>
              </div>
              <button type="button" class="b2" data-add="${esc(r.id)}">+ Add</button>
            </div>`;
            }).join('') || `<p class="muted small">No playable units in this category.</p>`}
            ${missingInCat.map((r) => `<div class="bld-cat-item off">
              <div><b>${esc(r.name)}</b> <span class="bld-badge mno">Incomplete</span><div class="muted small">${esc(r.reason)}</div></div>
            </div>`).join('')}
          </div>
          ${audit.incomplete.length ? `<label class="bld-chk" style="margin-top:8px"><input type="checkbox" id="bldShowAll" ${S.showAll ? 'checked' : ''}><span>Show ${audit.incomplete.length} incomplete stub(s)</span></label>` : ''}
        </section>

        <section class="bld-pane">
          <h4>Your Roster (${S.entries.length})</h4>
          <div class="bld-roster">
            ${S.entries.length ? S.entries.map((e) => {
              const tpl = UNIT_DATA[army][e.tpl];
              if (!tpl) return '';
              const p = entryPoints(army, e);
              const open = S.expandedId === e.id;
              const host = e.kind === 'char' && e.joinId != null ? S.entries.find((x) => x.id === e.joinId) : null;
              const hostName = host ? cleanName(UNIT_DATA[army][host.tpl].name) : '';
              const sub = e.kind === 'char'
                ? `${e.general ? 'General · ' : ''}${e.bsb ? 'BSB · ' : ''}${e.wizLevel ? `Lvl ${e.wizLevel} · ` : ''}${e.mount && !/^on foot$/i.test(e.mount) ? cleanName(e.mount) + ' · ' : ''}${hostName ? `In ${hostName}` : 'Solo'}`
                : `${e.size} model${e.size === 1 ? '' : 's'} · ${e.champ ? 'C' : ''}${e.std ? 'S' : ''}${e.mus ? 'M' : ''}${e.champ || e.std || e.mus ? ' · ' : ''}${cleanName(e.kit || '')}`;
              return `<div class="bld-item ${open ? 'open' : ''} ${e.kind === 'char' ? 'is-char' : ''}">
                <div class="bld-item-head" data-toggle="${e.id}">
                  ${thumbHtml(army, e.tpl, { size: 128, cls: 'bld-thumb sm', kit: e.kit, armour: e.armour, mount: e.mount, bsb: e.bsb, std: e.std })}
                  <div>
                    <b>${esc(cleanName(tpl.name))}</b> <span class="bld-badge ${has3D(army, e.tpl) ? 'm3d' : 'mpx'}">${has3D(army, e.tpl) ? '3D' : 'Proxy'}</span>
                    <div class="muted small">${esc(sub)}</div>
                  </div>
                  <div class="bld-pts">${p} pts</div>
                  <div class="bld-item-btns">
                    <button type="button" data-act="dup" data-id="${e.id}" title="Duplicate">⧉</button>
                    <button type="button" data-act="del" data-id="${e.id}" title="Remove">✕</button>
                  </div>
                </div>
                ${open ? renderUnitEditor(army, e) : ''}
              </div>`;
            }).join('') : `<p class="muted">Click <b>+ Add</b> on the left, or load a preset above to start tweaking.</p>`}
          </div>
        </section>
      </div>`;
    } else if (S.tab === 'saved') {
      const saved = readSaved();
      html += `<div class="bld-saved">
        <div class="row">
          <button type="button" class="b2" id="bldSaveCur">Save current list</button>
          <button type="button" class="b2" id="bldExport">Export JSON</button>
          <button type="button" class="b2" id="bldImport">Import JSON</button>
        </div>
        <div class="bld-roster" style="margin-top:10px">
          ${saved.length ? saved.map((item, idx) => `<div class="bld-item">
            <div class="bld-item-head">
              <div><b>${esc(item.name)}</b><div class="muted small">${esc(shortOf(item.listKey))} · ${item.limit} pts · ${(item.entries || []).length} entries</div></div>
              <div class="row">
                <button type="button" class="b2" data-load-idx="${idx}">Load</button>
                <button type="button" class="b2" data-del-idx="${idx}">Delete</button>
              </div>
            </div>
          </div>`).join('') : `<p class="muted">No saved custom lists yet. Click <b>Save current list</b> to keep this roster in your browser.</p>`}
        </div>
      </div>`;
    } else {
      html += `<div class="bld-audit">
        <p class="muted small">Complete audit of <b>${esc(shortOf(S.listKey))}</b> in <code>UNIT_DATA</code> vs. packed 3D models in <code>f/${esc((V3.pack && V3.pack[army]) || S.listKey)}.png</code>. <b>3D</b> = dedicated figure in pack; <b>Proxy</b> = falls back to another army figure until modelled; <b>Incomplete</b> = missing stats/troop type in data and excluded from building.</p>
        <table class="prof">
          <tr><th>Unit</th><th>Category</th><th>Type</th><th>Pts</th><th>3D</th><th>Status</th></tr>
          ${audit.playable.map((r) => `<tr><td class="bld-audit-unit">${thumbHtml(army, r.id, { size: 96, cls: 'bld-thumb xs' })}<span>${esc(r.name)}</span></td><td>${r.cat}</td><td>${r.tt}</td><td>${r.pts}</td><td><span class="bld-badge ${r.model === '3D' ? 'm3d' : 'mpx'}">${r.model}</span></td><td class="ok">Ready</td></tr>`).join('')}
          ${audit.incomplete.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.cat}</td><td>${r.tt}</td><td>${r.pts}</td><td><span class="bld-badge mno">No</span></td><td class="bad">${esc(r.reason)}</td></tr>`).join('')}
        </table>
      </div>`;
    }

    html += `<div class="bld-foot">
      <div class="muted small">${S.slot === 1 ? 'Editing Enemy Army' : 'Editing Your Army'} · ${st.total} / ${S.limit} pts</div>
      <div class="row">
        <button type="button" class="b2" id="bldCancel">Cancel</button>
        <button type="button" class="b2 bld-use" id="bldUse" ${(!S.entries.length || (!S.freePlay && !st.legal)) ? 'disabled' : ''}>Use This Army (${st.total} pts)</button>
      </div>
    </div>`;

    body.innerHTML = html;
    bindEvents(body, army, st);
    ensurePack(army);
    if (packReady(army)) hydratePortraits();
  }

  function bindEvents(body, army) {
    const q = (sel) => body.querySelector(sel);
    q('#bldFaction').onchange = (ev) => {
      const nk = ev.target.value;
      if (nk === S.listKey) return;
      S.listKey = nk;
      S.name = 'Custom';
      loadFromReadyList(S.limit <= 1000 && READY_LISTS[nk + '_s'] ? nk + '_s' : nk);
      render();
    };
    q('#bldName').oninput = (ev) => { S.name = ev.target.value; };
    q('#bldLimit').onchange = (ev) => { S.limit = +ev.target.value; render(); };
    q('#bldFree').onchange = (ev) => { S.freePlay = ev.target.checked; render(); };
    q('#bldPresetF').onclick = () => { loadFromReadyList(S.listKey); S.limit = 2000; render(); toast('Loaded 2,000 pt preset'); };
    q('#bldPresetS').onclick = () => { const k = READY_LISTS[S.listKey + '_s'] ? S.listKey + '_s' : S.listKey; loadFromReadyList(k); S.limit = 750; render(); toast('Loaded 750 pt preset'); };
    q('#bldClear').onclick = () => { S.entries = []; S.expandedId = null; render(); };
    q('#bldCancel').onclick = () => document.getElementById('builder').classList.remove('show');
    q('#bldUse').onclick = () => {
      const compiled = compileList();
      const key = registerCustom(S.slot, compiled);
      document.getElementById('builder').classList.remove('show');
      if (typeof S.onApply === 'function') S.onApply(key, compiled);
      toast(`Custom ${shortOf(S.listKey)} army ready (${compiled.units.length} units)`);
    };

    body.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { S.tab = b.dataset.tab; render(); }; });
    body.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { S.cat = b.dataset.cat; render(); }; });
    body.querySelectorAll('[data-role]').forEach((b) => { b.onclick = () => { S.roleFilter = b.dataset.role; render(); }; });

    const srch = q('#bldSearch');
    if (srch) srch.oninput = (ev) => {
      S.search = ev.target.value;
      const pos = srch.selectionStart;
      render();
      const n = document.getElementById('bldSearch');
      if (n) { n.focus(); n.setSelectionRange(pos, pos); }
    };
    const showAll = q('#bldShowAll');
    if (showAll) showAll.onchange = (ev) => { S.showAll = ev.target.checked; render(); };

    body.querySelectorAll('[data-add]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.add;
        const tpl = UNIT_DATA[army][id];
        if (!tpl) return;
        const e = tpl.cat === 'characters' ? makeCharEntry(army, id) : makeUnitEntry(army, id);
        S.entries.push(e);
        S.expandedId = e.id;
        render();
      };
    });
    body.querySelectorAll('[data-toggle]').forEach((h) => {
      h.onclick = (ev) => {
        if (ev.target.closest('button')) return;
        const id = +h.dataset.toggle;
        S.expandedId = S.expandedId === id ? null : id;
        render();
      };
    });
    body.querySelectorAll('[data-act]').forEach((el) => {
      const id = +el.dataset.id;
      const act = el.dataset.act;
      const find = () => S.entries.find((x) => x.id === id);
      if (act === 'del') {
        el.onclick = () => {
          const target = find();
          if (!target) return;
          S.entries = S.entries.filter((x) => x.id !== id);
          for (const c of S.entries) if (c.kind === 'char' && c.joinId === id) c.joinId = null;
          if (S.expandedId === id) S.expandedId = null;
          render();
        };
      } else if (act === 'dup') {
        el.onclick = () => {
          const src = find();
          if (!src) return;
          const copy = JSON.parse(JSON.stringify(src));
          copy.id = S.nextId++;
          if (copy.kind === 'char') { copy.general = false; copy.bsb = false; }
          S.entries.push(copy);
          S.expandedId = copy.id;
          render();
        };
      } else if (act === 'size') {
        el.onclick = () => {
          const e = find(); if (!e) return;
          const tpl = UNIT_DATA[army][e.tpl];
          e.size = Math.max(1, Math.min(80, e.size + (+el.dataset.d)));
          if (e.files > e.size) e.files = e.size;
          if (e.size < (tpl.min || 1) && !S.freePlay) toast(`Min recommended size is ${tpl.min}`);
          render();
        };
      } else if (act === 'files') {
        el.onclick = () => {
          const e = find(); if (!e) return;
          e.files = Math.max(1, Math.min(e.size, e.files + (+el.dataset.d)));
          render();
        };
      } else if (act === 'kit') {
        el.onchange = () => { const e = find(); if (e) { e.kit = el.value; render(); } };
      } else if (act === 'armour') {
        el.onchange = () => { const e = find(); if (e) { e.armour = el.value; render(); } };
      } else if (act === 'mount') {
        el.onchange = () => { const e = find(); if (e) { e.mount = el.value; render(); } };
      } else if (act === 'join') {
        el.onchange = () => { const e = find(); if (e) { e.joinId = el.value ? +el.value : null; render(); } };
      } else if (act === 'wizLv') {
        el.onchange = () => { const e = find(); if (e) { e.wizLevel = +el.value; render(); } };
      } else if (act === 'wizLore') {
        el.onchange = () => { const e = find(); if (e) { e.wizLore = el.value; render(); } };
      } else if (act === 'champ') {
        el.onchange = () => { const e = find(); if (e) { e.champ = el.checked; render(); } };
      } else if (act === 'std') {
        el.onchange = () => { const e = find(); if (e) { e.std = el.checked; render(); } };
      } else if (act === 'mus') {
        el.onchange = () => { const e = find(); if (e) { e.mus = el.checked; render(); } };
      } else if (act === 'general') {
        el.onchange = () => {
          const e = find(); if (!e) return;
          if (el.checked) for (const x of S.entries) if (x.kind === 'char') x.general = false;
          e.general = el.checked;
          render();
        };
      } else if (act === 'bsb') {
        el.onchange = () => {
          const e = find(); if (!e) return;
          if (el.checked) for (const x of S.entries) if (x.kind === 'char') x.bsb = false;
          e.bsb = el.checked;
          render();
        };
      } else if (act === 'extra') {
        el.onchange = () => {
          const e = find(); if (!e) return;
          const v = el.dataset.val;
          e.extras = e.extras || [];
          if (el.checked && !e.extras.includes(v)) e.extras.push(v);
          else if (!el.checked) e.extras = e.extras.filter((x) => x !== v);
          render();
        };
      }
    });

    const saveCur = q('#bldSaveCur');
    if (saveCur) saveCur.onclick = () => {
      const list = readSaved();
      const rec = {
        name: S.name.trim() || `${shortOf(S.listKey)} Custom`,
        listKey: S.listKey,
        limit: S.limit,
        freePlay: S.freePlay,
        entries: JSON.parse(JSON.stringify(S.entries)),
        savedAt: Date.now(),
      };
      const idx = list.findIndex((x) => x.name === rec.name && x.listKey === rec.listKey);
      if (idx >= 0) list[idx] = rec; else list.unshift(rec);
      writeSaved(list);
      toast(`Saved "${rec.name}"`);
      render();
    };
    const exp = q('#bldExport');
    if (exp) exp.onclick = async () => {
      const txt = JSON.stringify({ name: S.name, listKey: S.listKey, limit: S.limit, freePlay: S.freePlay, entries: S.entries }, null, 2);
      try { await navigator.clipboard.writeText(txt); toast('Army JSON copied to clipboard'); } catch (e) {}
      await modal('Export Army JSON', `<textarea readonly style="width:100%;height:180px;background:#0c0a08;color:#eadfc6;border:1px solid #6b5631;padding:8px;font:12px monospace">${esc(txt)}</textarea>`, [['Close', true]]);
    };
    const imp = q('#bldImport');
    if (imp) imp.onclick = () => {
      const m = $('#dlg');
      m.innerHTML = `<div class="mbox fr"><h3>Import Army JSON</h3><p>Paste an exported army list JSON below:</p><textarea id="bldImpTxt" style="width:100%;height:150px;background:#0c0a08;color:#eadfc6;border:1px solid #6b5631;padding:8px;font:12px monospace"></textarea><div class="row" style="margin-top:10px"></div></div>`;
      const row = m.querySelector('.row');
      row.appendChild(btn('Import', () => {
        try {
          const d = JSON.parse(m.querySelector('#bldImpTxt').value);
          if (!d || !READY_LISTS[d.listKey] || !Array.isArray(d.entries)) throw new Error('Invalid format');
          S.listKey = d.listKey;
          S.name = String(d.name || 'Imported');
          S.limit = +d.limit || 2000;
          S.freePlay = !!d.freePlay;
          S.entries = d.entries.map((e) => ({ ...e, id: S.nextId++ }));
          S.tab = 'build';
          m.classList.remove('show');
          render();
          toast('Army imported!');
        } catch (err) { toast('Invalid JSON: ' + err.message); }
      }));
      row.appendChild(btn('Cancel', () => m.classList.remove('show')));
      m.classList.add('show');
    };
    body.querySelectorAll('[data-load-idx]').forEach((b) => {
      b.onclick = () => {
        const item = readSaved()[+b.dataset.loadIdx];
        if (!item) return;
        S.listKey = item.listKey;
        S.name = item.name;
        S.limit = item.limit || 2000;
        S.freePlay = !!item.freePlay;
        S.entries = JSON.parse(JSON.stringify(item.entries || [])).map((e) => ({ ...e, id: S.nextId++ }));
        S.tab = 'build';
        render();
        toast(`Loaded "${item.name}"`);
      };
    });
    body.querySelectorAll('[data-del-idx]').forEach((b) => {
      b.onclick = () => {
        const list = readSaved();
        list.splice(+b.dataset.delIdx, 1);
        writeSaved(list);
        render();
      };
    });
  }

  function open(opts = {}) {
    S.slot = opts.slot === 1 ? 1 : 0;
    const base = opts.baseKey && READY_LISTS[opts.baseKey] ? (READY_LISTS[opts.baseKey].baseKey || opts.baseKey.replace(/_[ts]$/, '')) : 'empire';
    S.listKey = READY_LISTS[base] ? base : 'empire';
    S.limit = opts.limit || (opts.size === 's' ? 750 : 2000);
    S.name = opts.name || 'Custom';
    S.onApply = opts.onApply || null;
    S.tab = opts.tab || 'build';
    S.search = '';
    S.expandedId = null;

    const loadKey = opts.fromKey && READY_LISTS[opts.fromKey] ? opts.fromKey : (S.limit <= 1000 && READY_LISTS[S.listKey + '_s'] ? S.listKey + '_s' : S.listKey);
    loadFromReadyList(loadKey);

    const sh = ensureSheet();
    sh.querySelector('h2').textContent = S.slot === 1 ? 'Customize Enemy Army' : 'Army Builder';
    sh.classList.add('show');
    render();
  }

  restoreActive();
  return { open, registerCustom, clearCustom, auditArmy, restoreActive, has3D, isPlayable };
})();
