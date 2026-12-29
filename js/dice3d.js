// ===== 3D Six-Faced Faction-Themed Dice & Dynamic Tabletop Tray (v6.6) =====
// Real CSS 3D preserve-3d cubes with classic pips (1-5) and unique faction crest on 6.
// Supports 17 unique faction palettes, dynamic tray sizing, tumble/bounce animation,
// Combined-mode role glow rims (Gold/Blue/Emerald/Steel), and hover/tap explanation tooltips.

const DICE3D = (() => {
  // Unique color palette + 6-face crest + felt tray tint for all 17 Warhammer: The Old World armies
  const THEMES = {
    'empire-of-man':           { name: 'Empire',        body: '#8b2420', edge: '#5a1310', pip: '#f4d37a', crest: '✠', felt: '#1f3b2b', rim: '#7b5830' },
    'orc-and-goblin-tribes':   { name: 'Orcs & Goblins',body: '#356028', edge: '#1d3a15', pip: '#e6d88a', crest: '☠', felt: '#2b2a1e', rim: '#5c462b' },
    'kingdom-of-bretonnia':    { name: 'Bretonnia',     body: '#1f4580', edge: '#11294f', pip: '#f5d26a', crest: '⚜', felt: '#20334d', rim: '#8e6b36' },
    'dwarfen-mountain-holds':  { name: 'Dwarfs',        body: '#5a432b', edge: '#332415', pip: '#f0b84e', crest: '⚒', felt: '#262930', rim: '#8a6b3d' },
    'high-elf-realms':         { name: 'High Elves',    body: '#efe9da', edge: '#b8ad94', pip: '#1d4f94', crest: '✦', felt: '#19354d', rim: '#b4924c' },
    'dark-elves':              { name: 'Dark Elves',    body: '#3a1d4d', edge: '#1d0d29', pip: '#d7dde8', crest: '☾', felt: '#1b1624', rim: '#6c5a75' },
    'wood-elf-realms':         { name: 'Wood Elves',    body: '#2a5a3a', edge: '#163621', pip: '#e8d08e', crest: '❧', felt: '#1f3021', rim: '#6f512f' },
    'skaven':                  { name: 'Skaven',        body: '#2b2f24', edge: '#161912', pip: '#7ef04a', crest: '▲', felt: '#24291e', rim: '#5e4c2e' },
    'vampire-counts':          { name: 'Vampire Counts',body: '#4a141c', edge: '#26080c', pip: '#e2d8cf', crest: '🦇', felt: '#1d1418', rim: '#634338' },
    'tomb-kings-of-khemri':    { name: 'Tomb Kings',    body: '#c49b46', edge: '#806122', pip: '#1d5669', crest: '☥', felt: '#2d2417', rim: '#9e7a34' },
    'lizardmen':               { name: 'Lizardmen',     body: '#1c706b', edge: '#0d423f', pip: '#f2c84b', crest: '☀', felt: '#1b332f', rim: '#8f6b32' },
    'ogre-kingdoms':           { name: 'Ogre Kingdoms', body: '#6b3e28', edge: '#3d2214', pip: '#e6c88a', crest: '⬟', felt: '#2e241d', rim: '#6e4e34' },
    'warriors-of-chaos':       { name: 'Warriors',      body: '#1e1c20', edge: '#0b0a0c', pip: '#e85d38', crest: '✸', felt: '#261818', rim: '#785a2e' },
    'daemons-of-chaos':        { name: 'Daemons',       body: '#6e193d', edge: '#3d0b20', pip: '#f078d4', crest: '◈', felt: '#241320', rim: '#7a4f66' },
    'beastmen-brayherds':      { name: 'Beastmen',      body: '#4e3523', edge: '#2c1c11', pip: '#d9c496', crest: 'Ψ', felt: '#262018', rim: '#5e4328' },
    'chaos-dwarfs':            { name: 'Chaos Dwarfs',  body: '#331c18', edge: '#1a0c0a', pip: '#ff8a38', crest: '◆', felt: '#291a16', rim: '#8a522b' },
    'grand-cathay':            { name: 'Grand Cathay',  body: '#1f6359', edge: '#103b35', pip: '#f2d06b', crest: '龍', felt: '#18332f', rim: '#ad8438' },
  };
  const DEFAULT_THEME = { name: 'Standard', body: '#2c2620', edge: '#171310', pip: '#f2d89b', crest: '6', felt: '#1f3328', rim: '#785a32' };

  function themeForSide(side) {
    try {
      const s = typeof G !== 'undefined' && G.sides && G.sides[side];
      const list = s && s.list && typeof READY_LISTS !== 'undefined' && READY_LISTS[s.list];
      const army = list && list.army;
      return (army && THEMES[army]) || DEFAULT_THEME;
    } catch (e) {
      return DEFAULT_THEME;
    }
  }

  // Pip positions in a 3x3 CSS grid (1-indexed: r/c)
  const PIPS = {
    1: [[2, 2]],
    2: [[1, 1], [3, 3]],
    3: [[1, 1], [2, 2], [3, 3]],
    4: [[1, 1], [1, 3], [3, 1], [3, 3]],
    5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
  };

  // Exact rotation so face N faces directly toward the viewer (+Z)
  const FACE_ROT = {
    1: 'rotateX(0deg) rotateY(0deg)',
    6: 'rotateX(0deg) rotateY(180deg)',
    2: 'rotateX(0deg) rotateY(-90deg)',
    5: 'rotateX(0deg) rotateY(90deg)',
    3: 'rotateX(-90deg) rotateY(0deg)',
    4: 'rotateX(90deg) rotateY(0deg)',
  };

  const ROLE_NAME = {
    gen: '♛ General (Gold rim)',
    champ: 'Champion (Blue rim)',
    char: 'Character (Amber rim)',
    mount: 'Mount (Emerald rim)',
    unit: 'Unit (Steel rim)',
  };

  function pipFace(n, crest) {
    if (n === 6) return `<div class="face3d f6"><span class="crest3d">${crest}</span></div>`;
    const dots = (PIPS[n] || []).map(([r, c]) => `<i style="grid-row:${r};grid-column:${c}"></i>`).join('');
    return `<div class="face3d f${n}"><div class="pips">${dots}</div></div>`;
  }

  function makeDieHTML(val, theme, roleTag, specialFace) {
    const roleCls = roleTag ? ` role-${roleTag}` : '';
    const extraStyle = `--db:${theme.body};--de:${theme.edge};--dp:${theme.pip};`;
    if (specialFace) {
      return `<div class="die3d-wrap${roleCls}" style="${extraStyle}"><div class="die-special">${specialFace}</div></div>`;
    }
    const faces = [1, 2, 3, 4, 5, 6].map((n) => pipFace(n, theme.crest)).join('');
    return `<div class="die3d-wrap${roleCls}" style="${extraStyle}"><div class="cube3d">${faces}</div></div>`;
  }

  function trayClass(count) {
    if (count <= 6) return 't-sm';
    if (count <= 18) return 't-md';
    return 't-lg';
  }

  function dieSize(count) {
    if (count <= 4) return 46;
    if (count <= 8) return 40;
    if (count <= 14) return 35;
    if (count <= 24) return 30;
    return 25;
  }

  function tooltipText(val, info, idx) {
    const role = info.tags && info.tags[idx] ? ROLE_NAME[info.tags[idx]] || info.tags[idx] : '';
    const need = info.needs ? info.needs[idx] : info.need;
    let outcome = '';
    if (need != null && info.good) {
      const ok = info.good === 'hit' ? (val !== 1 && (val === 6 || val >= need)) : (val !== 1 && val >= need);
      outcome = need > 6 ? ' (impossible)' : ok ? ` (${info.good === 'saved' ? 'Saved!' : info.good === 'wound' ? 'Wounds!' : 'Hits!'} need ${need}+)` : ` (Miss — needed ${need}+)`;
    }
    return `Rolled ${val}${outcome}${role ? ' · ' + role : ''}`;
  }

  function applyTheme(trayEl, theme, count) {
    trayEl.classList.remove('t-sm', 't-md', 't-lg');
    trayEl.classList.add('tray3d', trayClass(count));
    trayEl.style.setProperty('--felt', theme.felt);
    trayEl.style.setProperty('--rim', theme.rim);
    trayEl.style.setProperty('--ds', dieSize(count) + 'px');
  }

  const ROLE_COLOR = { gen: '#f2c95c', champ: '#5eb0f5', char: '#e6a84a', mount: '#4fd18b', unit: '#bfc6ce' };
  const ROLE_SHORT = { gen: '♛ General (Gold)', champ: 'Champion (Blue)', char: 'Character (Amber)', mount: 'Mount (Emerald)', unit: 'Unit (Steel)' };

  function renderColorChips(info, rolls, settled) {
    if (!info.tags || !info.tags.length) return '';
    const groups = new Map();
    const order = [];
    for (let i = 0; i < info.tags.length; i++) {
      const rt = info.tags[i] || 'unit';
      if (!groups.has(rt)) { groups.set(rt, { total: 0, ok: 0 }); order.push(rt); }
      const g = groups.get(rt);
      g.total++;
      if (settled && rolls && rolls[i] != null) {
        const need = info.needs ? info.needs[i] : info.need;
        const v = rolls[i];
        if (need != null && need <= 6) {
          const ok = info.good === 'hit' ? (v !== 1 && (v === 6 || v >= need)) : (v !== 1 && v >= need);
          if (ok) g.ok++;
        }
      }
    }
    const word = info.good === 'saved' ? 'saved' : info.good === 'wound' ? 'wounds' : 'hits';
    return order.map((rt) => {
      const g = groups.get(rt);
      const col = ROLE_COLOR[rt] || '#cbd2d9';
      const countTxt = settled ? `<b>${g.ok}/${g.total}</b> ${word}` : `${g.total} die${g.total === 1 ? '' : 's'}`;
      return `<span class="lg-chip lg-${rt}"><i class="lg-dot" style="background:${col};box-shadow:0 0 6px ${col}"></i>${ROLE_SHORT[rt] || rt}: ${countTxt}</span>`;
    }).join('');
  }

  return { THEMES, themeForSide, FACE_ROT, makeDieHTML, trayClass, dieSize, tooltipText, applyTheme, renderColorChips, ROLE_NAME };
})();
