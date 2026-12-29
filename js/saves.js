// ===== Multiple Active Battles Manager (vs. Computer + Online Games) =====
// Supports multiple simultaneous vs-PC saved battles (auto-migrating legacy rf_save4)
// and displays them alongside active Online Multiplayer rooms in the Continue Hub.

const SAVES = (() => {
  const KEY = 'owb_pc_saves_v1';
  const LEGACY_KEY = 'rf_save4';
  const MIGRATED_KEY = 'owb_pc_migrated_v1';
  const MAX_SAVES = 12;
  let activeSlotId = null;

  function readAll() {
    let list = [];
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(raw)) list = raw.filter((x) => x && x.id && x.s);
    } catch (e) {}
    // Auto-migrate single legacy rf_save4 save ONCE only (never resurrect after user deletes!)
    const migrated = localStorage.getItem(MIGRATED_KEY) === '1';
    if (!migrated && !list.length) {
      try {
        const leg = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
        if (leg && leg.s && leg.s.length > 20) {
          const parsed = JSON.parse(leg.s);
          if (parsed && parsed.lists && parsed.g && parsed.g.units && parsed.g.units.length) {
            const item = makeRecord('pc_legacy', leg.s, parsed, leg.t || Date.now());
            list = [item];
            writeAll(list);
          }
        }
      } catch (e) {}
      try { localStorage.setItem(MIGRATED_KEY, '1'); } catch (e) {}
    }
    return list.sort((a, b) => (b.t || 0) - (a.t || 0));
  }

  function writeAll(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_SAVES)));
      return true;
    } catch (e) {
      // Trim oldest if quota tight
      try {
        localStorage.setItem(KEY, JSON.stringify(list.slice(0, Math.max(1, Math.floor(list.length / 2)))));
        return true;
      } catch (_) { return false; }
    }
  }

  function nameOf(key, customLists) {
    const src = (customLists && customLists[key]) || (typeof READY_LISTS !== 'undefined' && READY_LISTS[key]);
    return src && src.name ? src.name.split(' — ')[0] : key;
  }

  function makeRecord(id, bodyStr, parsed, ts) {
    const g = parsed.g || {};
    const lists = parsed.lists || ['', ''];
    const cLists = parsed.customLists || {};
    const me = nameOf(lists[0], cLists);
    const foe = nameOf(lists[1], cLists);
    const pts = (cLists[lists[0]] && cLists[lists[0]].limit) || (typeof READY_LISTS !== 'undefined' && READY_LISTS[lists[0]] && READY_LISTS[lists[0]].limit) || 2000;
    return {
      id,
      t: ts || Date.now(),
      me,
      foe,
      round: g.round || 1,
      phase: g.phase || 'deploy',
      pts,
      s: bodyStr,
    };
  }

  function newSlot() {
    activeSlotId = 'pc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    return activeSlotId;
  }

  function setActive(id) {
    activeSlotId = id || null;
  }

  function getActive() {
    return activeSlotId;
  }

  function saveBody(bodyStr) {
    if (!bodyStr) return;
    if (typeof MP !== 'undefined' && MP.isOnlineGame && MP.isOnlineGame()) return; // Online games sync via MP
    try {
      const parsed = JSON.parse(bodyStr);
      if (!parsed || !parsed.g || !parsed.g.units || !parsed.g.units.length) return;
      if (!activeSlotId) newSlot();
      const list = readAll().filter((x) => x.id !== activeSlotId);
      list.unshift(makeRecord(activeSlotId, bodyStr, parsed, Date.now()));
      writeAll(list);
    } catch (e) {}
  }

  function remove(id) {
    try { localStorage.setItem(MIGRATED_KEY, '1'); } catch (e) {}
    const list = readAll().filter((x) => x.id !== id);
    writeAll(list);
    // Always clear legacy rf_save4 when deleting the last save (or the migrated legacy save) so it never comes back!
    if (id === 'pc_legacy' || list.length === 0) {
      try { localStorage.removeItem(LEGACY_KEY); } catch (e) {}
      if (typeof SV !== 'undefined') { SV.last = null; SV.key = ''; }
    }
    if (activeSlotId === id) activeSlotId = null;
  }

  function get(id) {
    const rec = readAll().find((x) => x.id === id);
    if (!rec) return null;
    try {
      const s = JSON.parse(rec.s);
      if (s && s.customLists) {
        for (const [k, v] of Object.entries(s.customLists)) {
          if (v && v.army && Array.isArray(v.units)) READY_LISTS[k] = v;
        }
      }
      return Object.assign(s, { t: rec.t, slotId: rec.id });
    } catch (e) { return null; }
  }

  function count() {
    return readAll().length;
  }

  return { readAll, newSlot, setActive, getActive, saveBody, remove, get, count };
})();
