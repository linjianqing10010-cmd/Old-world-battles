// ===== Wave C Roster Expansion: Remaining 7 Factions + Dark Elves + Empire/Orc Stragglers (TOW 1.5) =====
// Covers: Grand Cathay, Warriors of Chaos, Beastmen Brayherds, Tomb Kings, Chaos Dwarfs,
// Dark Elves, Skaven, Ogre Kingdoms, plus Empire & Orc stragglers.

Object.assign(WEAPONS, {
  firerain:     { name: 'Fire rain rocket', mode: 'stone', min: 12, range: 60, rs: 4, rs2: 6, ap: -1, ap2: -2, r: 2.5, mw: 'D3', flaming: true },
  deathshriek:  { name: 'Deathshrieker rocket', mode: 'stone', min: 12, range: 60, rs: 4, rs2: 8, ap: -2, ap2: -3, r: 1.5, mw: 'D3+1', flaming: true },
  dreadquake:   { name: 'Dreadquake mortar', mode: 'stone', min: 12, range: 60, rs: 5, rs2: 10, ap: -2, ap2: -4, r: 2.5, mw: 'D3+1', quake: true },
  plagueclaw:   { name: 'Plagueclaw catapult', mode: 'stone', min: 12, range: 48, rs: 3, rs2: 6, ap: -2, ap2: -3, r: 2.5, mw: '1' },
  scraplaunch:  { name: 'Scraplauncher', mode: 'stone', min: 12, range: 48, rs: 3, rs2: 6, ap: -1, ap2: -2, r: 2.5, mw: '1', free: true },
  globadier:    { name: 'Poisoned wind globe', range: 9, rs: 4, ap: -3, quick: true, venom: true },
  ratling:      { name: 'Ratling gun', mode: 'multi', range: 18, rs: 4, ap: -1, bane: 1 },
  casketlight:  { name: 'Light of Death', mode: 'zap', range: 36, rs: '2 to 10', ap: -3, magic: true, free: true },
  harpoon:      { name: 'Harpoon launcher', range: 24, rs: 6, ap: -2, mw: 'D3', quick: true },
});

BIGKIT.unshift(
  [/fire rain rocket/, 'firerain'],
  [/deathshrieker rocket/, 'deathshriek'],
  [/dreadquake mortar/, 'dreadquake'],
  [/plagueclaw catapult/, 'plagueclaw'],
  [/scraplauncher/, 'scraplaunch'],
  [/ratling gun/, 'ratling'],
  [/light of death/, 'casketlight']
);
OWNGUN.unshift(
  [/poisoned wind globe/, 'globadier'],
  [/harpoon launcher/, 'harpoon']
);

const WAVE_C_DATA = {
  // ==================== GRAND CATHAY (+8 entries + Longma & Sky Lantern mounts!) ====================
  'grand-cathay': {
    'miao-ying': {
      id: 'miao-ying', name: 'Miao Ying, The Storm Dragon', cat: 'characters', pts: 485, min: null, tt: 'Be',
      profiles: [{ m: 6, ws: 7, bs: 5, s: 7, t: 6, w: 7, i: 6, a: 6, ld: 10, name: 'Miao Ying' }],
      rules: 'Close Order, Fly (10), Large Target, Magical Attacks, Mastery of the Elemental Winds, Stomp Attacks (D6), Swiftstride, Terror, Ward (5+), Will of the Dragons',
      equipment: [['Wicked claws, Fiery breath', 0, true, true]],
      armor: [['Full plate armour (Draconic scales)', 0, true, true]],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [],
      lores: ['battle-magic', 'elementalism', 'high-magic', 'illusion'],
    },
    'shugengan-lord': {
      id: 'shugengan-lord', name: 'Shugengan Lord', cat: 'characters', pts: 215, min: null, tt: 'HI',
      profiles: [{ m: 4, ws: 6, bs: 4, s: 4, t: 4, w: 3, i: 5, a: 3, ld: 9, name: 'Shugengan Lord' }],
      rules: 'Harmony of Stone & Steel, Magical Attacks, Mastery of the Elemental Winds, Will of the Dragons',
      equipment: [['Celestial blade', 0, true, true], ['Cathayan lance (when mounted)', 6, true, null]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Cathayan Warhorse', 16, null, [{ m: 7, ws: 3, bs: null, s: 3, t: null, w: null, i: 3, a: 1, ld: null, name: 'Cathayan Warhorse' }], 'HCa'],
        ['Great Spirit Longma', 65, null, [{ m: 2, ws: 4, bs: null, s: 5, t: null, w: null, i: 4, a: 3, ld: null, name: 'Great Spirit Longma' }], 'MCa'],
      ],
      lores: ['battle-magic', 'elementalism', 'high-magic', 'illusion'],
    },
    'shugengan-general': {
      id: 'shugengan-general', name: 'Shugengan General', cat: 'characters', pts: 145, min: null, tt: 'MCa',
      profiles: [
        { m: null, ws: 5, bs: 4, s: 4, t: 4, w: 3, i: 4, a: 2, ld: 8, name: 'Shugengan General' },
        { m: 2, ws: 4, bs: null, s: 5, t: null, w: null, i: 4, a: 3, ld: null, name: 'Great Spirit Longma' },
      ],
      rules: 'Fly (10), Harmony of Stone & Steel, Magical Attacks, Mastery of the Elemental Winds, Swiftstride, Will of the Dragons',
      equipment: [['Celestial blade', 0, true, true]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Level 1 Wizard', 0, null], ['Level 2 Wizard', 30, null]],
      command: [['General', 0]],
      mounts: [],
      lores: ['battle-magic', 'elementalism', 'high-magic', 'illusion'],
    },
    'lord-magistrate': {
      id: 'lord-magistrate', name: 'Lord Magistrate', cat: 'characters', pts: 65, min: null, tt: 'RI',
      profiles: [{ m: 4, ws: 4, bs: 4, s: 3, t: 3, w: 2, i: 4, a: 2, ld: 9, name: 'Lord Magistrate' }],
      rules: 'Harmony of Stone & Steel, Will of the Dragons',
      equipment: [['Hand weapon', 0, true, true], ['Crane gun', 10, true, null]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['General', 0], ['Battle Standard Bearer', 25]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Cathayan Horse', 14, null, [{ m: 7, ws: 3, bs: null, s: 3, t: null, w: null, i: 3, a: 1, ld: null, name: 'Cathayan Horse' }], 'HCa'],
        ['Sky Lantern', 135, null, [{ m: 1, ws: 3, bs: 4, s: 4, t: 5, w: 5, i: 3, a: 3, ld: 8, name: 'Sky Lantern' }], 'HCh'],
      ],
    },
    'strategist': {
      id: 'strategist', name: 'Strategist', cat: 'characters', pts: 40, min: null, tt: 'RI',
      profiles: [{ m: 4, ws: 3, bs: 4, s: 3, t: 3, w: 2, i: 3, a: 1, ld: 8, name: 'Strategist' }],
      rules: 'Harmony of Stone & Steel, Will of the Dragons',
      equipment: [['Hand weapon', 0, true, true], ['Pistol', 5, true, null]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['General', 0]],
      mounts: [],
    },
    'longma-riders': {
      id: 'longma-riders', name: 'Longma Riders', cat: 'special', pts: 56, min: 3, tt: 'MCa',
      profiles: [
        { m: null, ws: 4, bs: 3, s: 4, t: 4, w: 3, i: 4, a: 2, ld: 8, name: 'Longma Rider' },
        { m: 2, ws: 4, bs: null, s: 4, t: null, w: null, i: 4, a: 2, ld: null, name: 'Great Longma' },
      ],
      rules: 'Cathayan Cataphracts, Close Order, Counter Charge, Fear, Fly (9), Swiftstride, Will of the Dragons',
      equipment: [['Hand weapons, Cathayan lances, Shields', 0, true, true]],
      armor: [['Heavy armour, Barding', 0, true, true]],
      options: [],
      command: [['Champion', 8], ['Standard bearer', 8], ['Musician', 8]],
      mounts: [],
    },
    'fire-rain-rocket': {
      id: 'fire-rain-rocket', name: 'Fire Rain Rocket Battery', cat: 'special', pts: 130, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 3, i: null, a: null, ld: null, name: 'Fire Rain Rocket' },
        { m: 4, ws: 3, bs: 3, s: 3, t: 3, w: 3, i: 3, a: 3, ld: 7, name: 'Artillery Crew (x3)' },
      ],
      rules: 'Flaming Attacks, Skirmishers',
      equipment: [['Fire rain rocket, Hand weapons', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'sky-lantern': {
      id: 'sky-lantern', name: 'Sky Lantern', cat: 'rare', pts: 135, min: 1, tt: 'HCh',
      profiles: [
        { m: 1, ws: 3, bs: 4, s: 4, t: 5, w: 5, i: 3, a: 3, ld: 8, name: 'Sky Lantern' },
        { m: null, ws: 3, bs: 4, s: 3, t: null, w: null, i: 3, a: 1, ld: 7, name: 'Lantern Gunners (x3)' },
      ],
      rules: 'Fly (8), Large Target, Open Order, Swiftstride, Will of the Dragons',
      equipment: [['Crane guns, Hand weapons', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [['Sky Lantern Bombs', 15, null]],
      command: [],
      mounts: [],
    },
  },

  // ==================== WARRIORS OF CHAOS (+11 entries; adds Chaos Warhounds!) ====================
  'warriors-of-chaos': {
    'sorcerer-lord': {
      id: 'sorcerer-lord', name: 'Sorcerer Lord', cat: 'characters', pts: 195, min: null, tt: 'HI',
      profiles: [{ m: 4, ws: 5, bs: 3, s: 4, t: 4, w: 3, i: 4, a: 3, ld: 8, name: 'Sorcerer Lord' }],
      rules: 'Chaos Armour (5+), Ensorcelled Weapons, Gaze of the Gods, Lore of Chaos, Mark of Chaos Undivided',
      equipment: [['Hand weapon', 0, true, true]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Chaos Steed', 16, null, [{ m: 7, ws: 3, bs: null, s: 4, t: null, w: null, i: 3, a: 1, ld: null, name: 'Chaos Steed' }], 'HCa'],
        ['Daemonic Mount', 35, null, [{ m: 7, ws: 4, bs: null, s: 5, t: null, w: null, i: 3, a: 2, ld: null, name: 'Daemonic Mount' }], 'MCa'],
        ['Chaos Chariot', 110, null, [{ m: null, ws: null, bs: null, s: 5, t: 5, w: 4, i: null, a: null, ld: null, name: 'Chaos Chariot' }], 'HCh'],
        ['Manticore', 120, null, [{ m: 6, ws: 5, bs: null, s: 5, t: 5, w: 4, i: 4, a: 4, ld: null, name: 'Manticore' }], 'MCr'],
        ['Chaos Dragon', 285, null, [{ m: 6, ws: 6, bs: null, s: 6, t: 6, w: 6, i: 3, a: 5, ld: null, name: 'Chaos Dragon' }], 'Be'],
      ],
      lores: ['battle-magic', 'daemonology', 'dark-magic'],
    },
    'daemon-prince': {
      id: 'daemon-prince', name: 'Daemon Prince', cat: 'characters', pts: 215, min: null, tt: 'MI',
      profiles: [{ m: 6, ws: 7, bs: 5, s: 6, t: 5, w: 4, i: 7, a: 5, ld: 9, name: 'Daemon Prince' }],
      rules: 'Chaos Armour (4+), Close Order, Daemonic, Fear, Fly (9), Gaze of the Gods, Magical Attacks, Mark of Chaos Undivided, Terror',
      equipment: [['Hand weapon', 0, true, true], ['Great weapon', 8, true, null]],
      armor: [['Light armour', 0, true, true], ['Heavy armour', 6, true, null]],
      options: [['Level 1 Wizard', 25, null], ['Level 2 Wizard', 50, null]],
      command: [['General', 0]],
      mounts: [],
      lores: ['battle-magic', 'daemonology', 'dark-magic'],
    },
    'aspiring-champion': {
      id: 'aspiring-champion', name: 'Aspiring Champion', cat: 'characters', pts: 75, min: null, tt: 'HI',
      profiles: [{ m: 4, ws: 6, bs: 3, s: 4, t: 4, w: 2, i: 5, a: 3, ld: 8, name: 'Aspiring Champion' }],
      rules: 'Chaos Armour (5+), Ensorcelled Weapons, Gaze of the Gods, Mark of Chaos Undivided',
      equipment: [['Hand weapon', 0, true, true], ['Great weapon', 4, true, null], ['Halberd', 3, true, null]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Shield', 2, true]],
      command: [['General', 0], ['Battle Standard Bearer', 25]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Chaos Steed', 14, null, [{ m: 7, ws: 3, bs: null, s: 4, t: null, w: null, i: 3, a: 1, ld: null, name: 'Chaos Steed' }], 'HCa'],
      ],
    },
    'chaos-warhounds': {
      id: 'chaos-warhounds', name: 'Chaos Warhounds', cat: 'core', pts: 6, min: 5, tt: 'LCa',
      profiles: [{ m: 7, ws: 3, bs: 0, s: 3, t: 3, w: 1, i: 3, a: 1, ld: 5, name: 'Chaos Warhound' }],
      rules: 'Move Through Cover, Open Order, Skirmishers, Swiftstride, Vanguard',
      equipment: [['Hand weapons (Claws and fangs)', 0, true, true]],
      armor: [],
      options: [['Poisoned Attacks', 1, true]],
      command: [],
      mounts: [],
    },
    'chosen-chaos-knights': {
      id: 'chosen-chaos-knights', name: 'Chosen Chaos Knights', cat: 'special', pts: 38, min: 4, tt: 'HCa',
      profiles: [
        { m: null, ws: 6, bs: 3, s: 4, t: 4, w: 2, i: 5, a: 2, ld: 9, name: 'Chosen Knight' },
        { m: null, ws: 6, bs: 3, s: 4, t: 4, w: 2, i: 5, a: 3, ld: 9, name: 'Chosen Champion' },
        { m: 7, ws: 3, bs: null, s: 4, t: null, w: null, i: 3, a: 1, ld: null, name: 'Chaos Steed' },
      ],
      rules: 'Chaos Armour (5+), Close Order, Counter Charge, Drilled, Ensorcelled Weapons, First Charge, Gaze of the Gods, Mark of Chaos Undivided, Swiftstride',
      equipment: [['Hand weapons, Lances, Shields', 0, true, true]],
      armor: [['Full plate armour, Barding', 0, true, true]],
      options: [],
      command: [['Chosen Champion', 8], ['Standard bearer', 8], ['Musician', 8]],
      mounts: [],
    },
    'gorebeast-chariot': {
      id: 'gorebeast-chariot', name: 'Gorebeast Chariot', cat: 'special', pts: 135, min: 1, tt: 'HCh',
      profiles: [
        { m: null, ws: null, bs: null, s: 5, t: 5, w: 4, i: null, a: null, ld: null, name: 'Gorebeast Chariot' },
        { m: null, ws: 5, bs: 3, s: 4, t: null, w: null, i: 4, a: 2, ld: 8, name: 'Chaos Crew (x2)' },
        { m: 6, ws: 4, bs: null, s: 5, t: null, w: null, i: 2, a: 3, ld: null, name: 'Gorebeast' },
      ],
      rules: 'Chaos Armour (5+), Close Order, Ensorcelled Weapons, First Charge, Impact Hits (D6+1), Mark of Chaos Undivided',
      equipment: [['Hand weapons, Halberds', 0, true, true]],
      armor: [['3+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'chaos-ogres': {
      id: 'chaos-ogres', name: 'Chaos Ogres', cat: 'special', pts: 37, min: 3, tt: 'MI',
      profiles: [
        { m: 6, ws: 3, bs: 2, s: 4, t: 4, w: 3, i: 2, a: 3, ld: 7, name: 'Chaos Ogre' },
        { m: 6, ws: 3, bs: 2, s: 4, t: 4, w: 3, i: 2, a: 4, ld: 7, name: 'Champion' },
      ],
      rules: 'Close Order, Fear, Impact Hits (1), Mark of Chaos Undivided',
      equipment: [['Hand weapons', 0, true, true], ['Great weapons', 4, true, null], ['Additional hand weapons', 3, true, null]],
      armor: [['Heavy armour', 0, true, true]],
      options: [],
      command: [['Champion', 7], ['Standard bearer', 7], ['Musician', 7]],
      mounts: [],
    },
    'dragon-ogres': {
      id: 'dragon-ogres', name: 'Dragon Ogres', cat: 'special', pts: 63, min: 1, tt: 'MCa',
      profiles: [
        { m: 7, ws: 4, bs: 2, s: 5, t: 4, w: 4, i: 2, a: 3, ld: 8, name: 'Dragon Ogre' },
        { m: 7, ws: 4, bs: 2, s: 5, t: 4, w: 4, i: 2, a: 4, ld: 8, name: 'Shartak' },
      ],
      rules: 'Armoured Hide (1), Close Order, Fear, Furious Charge, Mark of Chaos Undivided',
      equipment: [['Great weapons', 0, true, true], ['Additional hand weapons', 0, true, null]],
      armor: [['Light armour', 0, true, true], ['Heavy armour', 3, true, null]],
      options: [],
      command: [['Shartak (champion)', 8]],
      mounts: [],
    },
    'chaos-spawn': {
      id: 'chaos-spawn', name: 'Chaos Spawn', cat: 'special', pts: 50, min: 1, tt: 'MCr',
      profiles: [{ m: 7, ws: 3, bs: 0, s: 4, t: 5, w: 3, i: 2, a: 3, ld: 10, name: 'Chaos Spawn', dice: 'D6+1' }],
      rules: 'Close Order, Fear, Immune to Psychology, Random Attacks, Random Movement, Unbreakable',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'dragon-ogre-shaggoth': {
      id: 'dragon-ogre-shaggoth', name: 'Dragon Ogre Shaggoth', cat: 'rare', pts: 215, min: 1, tt: 'Be',
      profiles: [{ m: 7, ws: 6, bs: 2, s: 6, t: 5, w: 6, i: 4, a: 5, ld: 9, name: 'Dragon Ogre Shaggoth' }],
      rules: 'Armoured Hide (1), Close Order, Furious Charge, Immune to Psychology, Large Target, Stomp Attacks (D3+1), Terror',
      equipment: [['Great weapon', 0, true, true]],
      armor: [['Heavy armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'chimera': {
      id: 'chimera', name: 'Chimera', cat: 'rare', pts: 170, min: 1, tt: 'Be',
      profiles: [{ m: 6, ws: 4, bs: 0, s: 6, t: 5, w: 5, i: 4, a: 6, ld: 7, name: 'Chimera' }],
      rules: 'Close Order, Fly (10), Large Target, Stomp Attacks (D3+1), Swiftstride, Terror',
      equipment: [['Wicked claws, Fiery breath', 0, true, true]],
      armor: [['Heavy armour (Scaly skin)', 0, true, true]],
      options: [['Regeneration (5+)', 15, null]],
      command: [],
      mounts: [],
    },
    'chaos-giant': {
      id: 'chaos-giant', name: 'Chaos Giant', cat: 'rare', pts: 205, min: 1, tt: 'Be',
      profiles: [{ m: 6, ws: 3, bs: 1, s: 6, t: 7, w: 6, i: 2, a: 5, ld: 10, name: 'Chaos Giant' }],
      rules: 'Close Order, Giant Attacks, Immune to Psychology, Large Target, Pick Up And..., Stomp Attacks (D6), Terror, Timmm-berrr!, Unbreakable',
      equipment: [['Giant\'s club', 0, true, true]],
      armor: [['Light armour (Calloused hide)', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== BEASTMEN BRAYHERDS (+11 entries; adds Warhounds, Doombull, Ghorgon!) ====================
  'beastmen-brayherds': {
    'great-bray-shaman': {
      id: 'great-bray-shaman', name: 'Great Bray-Shaman', cat: 'characters', pts: 150, min: null, tt: 'RI',
      profiles: [{ m: 5, ws: 4, bs: 3, s: 4, t: 4, w: 3, i: 4, a: 2, ld: 8, name: 'Great Bray-Shaman' }],
      rules: 'Braystaff, Lore of Beasts, Primal Fury, Warband',
      equipment: [['Hand weapon', 0, true, true]],
      armor: [],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Tuskgor Chariot', 85, null, [{ m: null, ws: null, bs: null, s: 4, t: 4, w: 4, i: null, a: null, ld: null, name: 'Tuskgor Chariot' }], 'HCh'],
        ['Razorgor Chariot', 120, null, [{ m: null, ws: null, bs: null, s: 5, t: 5, w: 4, i: null, a: null, ld: null, name: 'Razorgor Chariot' }], 'HCh'],
      ],
      lores: ['daemonology', 'dark-magic', 'elementalism'],
    },
    'doombull': {
      id: 'doombull', name: 'Doombull', cat: 'characters', pts: 210, min: null, tt: 'MI',
      profiles: [{ m: 6, ws: 6, bs: 2, s: 6, t: 5, w: 5, i: 4, a: 5, ld: 8, name: 'Doombull' }],
      rules: 'Blood Rage, Blood Greed, Fear, Foe Render, Frenzy, Impact Hits (1), Primal Fury',
      equipment: [['Hand weapon', 0, true, true], ['Great weapon', 6, true, null], ['Additional hand weapon', 4, true, null]],
      armor: [['Light armour', 0, true, true], ['Heavy armour', 4, true, null]],
      options: [],
      command: [['General', 0]],
      mounts: [],
    },
    'gorebull': {
      id: 'gorebull', name: 'Gorebull', cat: 'characters', pts: 130, min: null, tt: 'MI',
      profiles: [{ m: 6, ws: 5, bs: 2, s: 5, t: 5, w: 4, i: 3, a: 4, ld: 8, name: 'Gorebull' }],
      rules: 'Blood Rage, Blood Greed, Fear, Foe Render, Frenzy, Impact Hits (1), Primal Fury',
      equipment: [['Hand weapon', 0, true, true], ['Great weapon', 5, true, null], ['Additional hand weapon', 4, true, null]],
      armor: [['Light armour', 0, true, true], ['Heavy armour', 3, true, null]],
      options: [],
      command: [['General', 0], ['Battle Standard Bearer', 25]],
      mounts: [],
    },
    'chaos-warhounds-bm': {
      id: 'chaos-warhounds-bm', name: 'Chaos Warhounds', cat: 'core', pts: 6, min: 5, tt: 'LCa',
      profiles: [{ m: 7, ws: 3, bs: 0, s: 3, t: 3, w: 1, i: 3, a: 1, ld: 5, name: 'Chaos Warhound' }],
      rules: 'Move Through Cover, Open Order, Skirmishers, Swiftstride, Vanguard',
      equipment: [['Hand weapons (Claws and fangs)', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'razorgor-herd': {
      id: 'razorgor-herd', name: 'Razorgor Herd', cat: 'core', pts: 52, min: 1, tt: 'MCa',
      profiles: [{ m: 7, ws: 3, bs: 0, s: 5, t: 5, w: 3, i: 2, a: 4, ld: 6, name: 'Razorgor' }],
      rules: 'Close Order, Fear, Impact Hits (1), Primal Fury, Razor Tusks, Swiftstride',
      equipment: [['Hand weapons (Claws and fangs)', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'razorgor-chariot': {
      id: 'razorgor-chariot', name: 'Razorgor Chariot', cat: 'special', pts: 120, min: 1, tt: 'HCh',
      profiles: [
        { m: null, ws: null, bs: null, s: 5, t: 5, w: 4, i: null, a: null, ld: null, name: 'Razorgor Chariot' },
        { m: null, ws: 4, bs: 3, s: 4, t: null, w: null, i: 3, a: 1, ld: 7, name: 'Bestigor Crew (x2)' },
        { m: 7, ws: 3, bs: null, s: 5, t: null, w: null, i: 2, a: 4, ld: null, name: 'Razorgor' },
      ],
      rules: 'Close Order, First Charge, Impact Hits (D6+1), Primal Fury, Razor Tusks',
      equipment: [['Great weapons', 0, true, true]],
      armor: [['4+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'harpies-bm': {
      id: 'harpies-bm', name: 'Harpies', cat: 'special', pts: 11, min: 5, tt: 'RI',
      profiles: [{ m: 5, ws: 3, bs: 0, s: 3, t: 3, w: 1, i: 5, a: 2, ld: 6, name: 'Harpy' }],
      rules: 'Fly (10), Skirmishers, Swiftstride',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'ghorgon': {
      id: 'ghorgon', name: 'Ghorgon', cat: 'rare', pts: 245, min: 1, tt: 'Be',
      profiles: [{ m: 7, ws: 4, bs: 0, s: 6, t: 6, w: 6, i: 3, a: 6, ld: 8, name: 'Ghorgon' }],
      rules: 'Close Order, Frenzy, Immune to Psychology, Large Target, Stomp Attacks (D6), Swiftstride, Terror, Timmm-berrr!',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [['Light armour (Calloused hide)', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'jabberslythe': {
      id: 'jabberslythe', name: 'Jabberslythe', cat: 'rare', pts: 185, min: 1, tt: 'Be',
      profiles: [{ m: 6, ws: 4, bs: 0, s: 5, t: 5, w: 5, i: 4, a: 5, ld: 7, name: 'Jabberslythe' }],
      rules: 'Close Order, Fly (8), Immune to Psychology, Large Target, Poisoned Attacks, Stomp Attacks (D3+1), Swiftstride, Terror',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [['Heavy armour (Scaly skin)', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'preyton': {
      id: 'preyton', name: 'Preyton', cat: 'rare', pts: 170, min: 1, tt: 'MCr',
      profiles: [{ m: 6, ws: 5, bs: 0, s: 5, t: 5, w: 4, i: 5, a: 4, ld: 7, name: 'Preyton' }],
      rules: 'Close Order, Fear, Fly (9), Poisoned Attacks, Stomp Attacks (D3), Swiftstride, Terror',
      equipment: [['Wicked claws, Great horns', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'cockatrice': {
      id: 'cockatrice', name: 'Cockatrice', cat: 'rare', pts: 155, min: 1, tt: 'MCr',
      profiles: [{ m: 4, ws: 4, bs: 0, s: 4, t: 5, w: 4, i: 4, a: 3, ld: 7, name: 'Cockatrice' }],
      rules: 'Close Order, Fear, Fly (9), Poisoned Attacks, Stomp Attacks (D3), Swiftstride, Terror',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== TOMB KINGS OF KHEMRI (+11 entries) ====================
  'tomb-kings-of-khemri': {
    'high-priest': {
      id: 'high-priest', name: 'High Priest', cat: 'characters', pts: 140, min: null, tt: 'RI',
      profiles: [{ m: 4, ws: 3, bs: 3, s: 3, t: 4, w: 3, i: 3, a: 2, ld: 9, name: 'High Priest' }],
      rules: 'Arise!, Dry as Dust, Flammable, Indomitable (1), Lore of Nehekhara, Nehekharan Undead, Regeneration (6+)',
      equipment: [['Hand weapon', 0, true, true]],
      armor: [],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Skeletal Steed', 14, null, [{ m: 7, ws: 2, bs: null, s: 3, t: null, w: null, i: 2, a: 1, ld: null, name: 'Skeletal Steed' }], 'LCa'],
        ['Necrolith Bone Dragon', 195, null, [{ m: 6, ws: 4, bs: null, s: 6, t: 6, w: 6, i: 2, a: 5, ld: null, name: 'Necrolith Bone Dragon' }], 'Be'],
      ],
      lores: ['necromancy', 'elementalism', 'illusion'],
    },
    'tomb-prince': {
      id: 'tomb-prince', name: 'Tomb Prince', cat: 'characters', pts: 90, min: null, tt: 'HI',
      profiles: [{ m: 4, ws: 5, bs: 3, s: 4, t: 5, w: 3, i: 3, a: 3, ld: 9, name: 'Tomb Prince' }],
      rules: 'Curse of the Necropolis, Dry as Dust, Flammable, Indomitable (2), Khopesh, My Will Be Done, Nehekharan Undead, Regeneration (5+)',
      equipment: [['Hand weapon', 0, true, true], ['Great weapon', 4, true, null], ['Halberd', 3, true, null]],
      armor: [['Light armour', 0, true, true], ['Heavy armour', 3, true, null]],
      options: [['Shield', 2, true]],
      command: [['General', 0], ['Battle Standard Bearer', 25]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Skeleton Chariot', 35, null, [{ m: null, ws: null, bs: null, s: 4, t: 4, w: 3, i: null, a: null, ld: null, name: 'Skeleton Chariot' }], 'LCh'],
      ],
    },
    'necrotect': {
      id: 'necrotect', name: 'Necrotect', cat: 'characters', pts: 55, min: null, tt: 'RI',
      profiles: [{ m: 4, ws: 3, bs: 3, s: 4, t: 4, w: 2, i: 3, a: 2, ld: 8, name: 'Necrotect' }],
      rules: 'Dry as Dust, Flammable, Indomitable (1), Nehekharan Undead, Regeneration (6+)',
      equipment: [['Hand weapon', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['General', 0]],
      mounts: [],
    },
    'skeleton-horse-archers': {
      id: 'skeleton-horse-archers', name: 'Skeleton Horse Archers', cat: 'core', pts: 12, min: 5, tt: 'LCa',
      profiles: [
        { m: null, ws: 2, bs: 2, s: 3, t: 3, w: 1, i: 2, a: 1, ld: 5, name: 'Skeleton Horse Archer' },
        { m: 8, ws: 2, bs: null, s: 3, t: null, w: null, i: 2, a: 1, ld: null, name: 'Skeletal Steed' },
      ],
      rules: 'Arrows of Asaph, Dry as Dust, Fast Cavalry, Fire & Flee, Nehekharan Undead, Open Order, Regeneration (6+), Skirmishers, Swiftstride',
      equipment: [['Hand weapons, Warbows', 0, true, true]],
      armor: [],
      options: [],
      command: [['Master of Scouts', 6], ['Standard bearer', 6], ['Musician', 6]],
      mounts: [],
    },
    'necropolis-knights': {
      id: 'necropolis-knights', name: 'Necropolis Knights', cat: 'special', pts: 54, min: 3, tt: 'MCa',
      profiles: [
        { m: null, ws: 3, bs: 3, s: 4, t: 4, w: 3, i: 3, a: 2, ld: 8, name: 'Necropolis Knight' },
        { m: 7, ws: 3, bs: null, s: 4, t: null, w: null, i: 3, a: 3, ld: null, name: 'Necroserpent' },
      ],
      rules: 'Cleaving Blow, Close Order, Dry as Dust, Fear, Indomitable (1), Khopesh, Nehekharan Undead, Poisoned Attacks, Regeneration (6+)',
      equipment: [['Hand weapons, Cavalry spears, Shields', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['Necropolis Captain', 8], ['Standard bearer', 8], ['Musician', 8]],
      mounts: [],
    },
    'sepulchral-stalkers': {
      id: 'sepulchral-stalkers', name: 'Sepulchral Stalkers', cat: 'special', pts: 52, min: 3, tt: 'MCa',
      profiles: [{ m: 7, ws: 3, bs: 3, s: 4, t: 4, w: 3, i: 3, a: 3, ld: 8, name: 'Sepulchral Stalker' }],
      rules: 'Dry as Dust, Fear, Indomitable (1), Nehekharan Undead, Open Order, Regeneration (6+), Scouts',
      equipment: [['Halberds', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'tomb-scorpion': {
      id: 'tomb-scorpion', name: 'Tomb Scorpion', cat: 'special', pts: 70, min: 1, tt: 'MCr',
      profiles: [{ m: 7, ws: 4, bs: 0, s: 5, t: 5, w: 4, i: 4, a: 4, ld: 8, name: 'Tomb Scorpion' }],
      rules: 'Dry as Dust, Fear, Indomitable (1), Killing Blow, Magic Resistance (-1), Nehekharan Undead, Poisoned Attacks, Regeneration (6+)',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'carrion': {
      id: 'carrion', name: 'Carrion', cat: 'special', pts: 24, min: 3, tt: 'MI',
      profiles: [{ m: 2, ws: 3, bs: 0, s: 4, t: 4, w: 2, i: 2, a: 2, ld: 4, name: 'Carrion' }],
      rules: 'Dry as Dust, Fly (10), Nehekharan Undead, Open Order, Regeneration (6+), Skirmishers, Swiftstride',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'necrosphinx': {
      id: 'necrosphinx', name: 'Necrosphinx', cat: 'rare', pts: 195, min: 1, tt: 'Be',
      profiles: [{ m: 6, ws: 4, bs: 0, s: 5, t: 6, w: 5, i: 2, a: 4, ld: 8, name: 'Necrosphinx' }],
      rules: 'Cleaving Blow, Close Order, Dry as Dust, Fly (9), Indomitable (2), Killing Blow, Large Target, Monster Slayer, Nehekharan Undead, Regeneration (6+), Stomp Attacks (D3), Swiftstride, Terror',
      equipment: [['Wicked claws, Great blade', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'necrolith-colossus': {
      id: 'necrolith-colossus', name: 'Necrolith Colossus', cat: 'rare', pts: 145, min: 1, tt: 'Be',
      profiles: [{ m: 6, ws: 3, bs: 2, s: 6, t: 6, w: 5, i: 1, a: 4, ld: 8, name: 'Necrolith Colossus' }],
      rules: 'Close Order, Dry as Dust, Indomitable (2), Large Target, Nehekharan Undead, Regeneration (6+), Stomp Attacks (D3+1), Terror',
      equipment: [['Great weapon', 0, true, true], ['Additional hand weapon', 0, true, null]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'casket-of-souls': {
      id: 'casket-of-souls', name: 'Casket of Souls', cat: 'rare', pts: 135, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 4, i: null, a: null, ld: null, name: 'Casket of Souls' },
        { m: 4, ws: 3, bs: 3, s: 4, t: 4, w: 4, i: 3, a: 3, ld: 8, name: 'Keeper & Guards' },
      ],
      rules: 'Dry as Dust, Indomitable (2), Magical Attacks, Nehekharan Undead, Regeneration (6+), Terror',
      equipment: [['Light of Death, Hand weapons', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'tomb-swarms': {
      id: 'tomb-swarms', name: 'Tomb Swarms', cat: 'core', pts: 38, min: 3, tt: 'Sw',
      profiles: [{ m: 4, ws: 2, bs: 0, s: 2, t: 2, w: 5, i: 1, a: 5, ld: 5, name: 'Tomb Swarm' }],
      rules: 'Dry as Dust, Nehekharan Undead, Poisoned Attacks, Regeneration (6+), Skirmishers',
      equipment: [['Hand weapons', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== CHAOS DWARFS (+9 entries; adds Hobgoblin Khan on Giant Wolf!) ====================
  'chaos-dwarfs': {
    'sorcerer-prophet': {
      id: 'sorcerer-prophet', name: 'Sorcerer-Prophet', cat: 'characters', pts: 195, min: null, tt: 'HI',
      profiles: [{ m: 3, ws: 4, bs: 4, s: 4, t: 5, w: 3, i: 2, a: 2, ld: 9, name: 'Sorcerer-Prophet' }],
      rules: 'Blackshard Armour, Ensorcelled Weapons, Infernal Engineer, Lore of Hashut, Resolute, Sorcerer\'s Curse, Stubborn',
      equipment: [['Hand weapon', 0, true, true]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Lammasu', 95, null, [{ m: 6, ws: 4, bs: null, s: 5, t: 5, w: 4, i: 2, a: 2, ld: null, name: 'Lammasu' }], 'MCr'],
        ['Great Taurus', 120, null, [{ m: 6, ws: 5, bs: null, s: 5, t: 5, w: 4, i: 3, a: 3, ld: null, name: 'Great Taurus' }], 'Be'],
        ['Bale Taurus', 160, null, [{ m: 6, ws: 5, bs: null, s: 6, t: 6, w: 5, i: 3, a: 4, ld: null, name: 'Bale Taurus' }], 'Be'],
      ],
      lores: ['daemonology', 'dark-magic', 'elementalism'],
    },
    'bull-centaur-taurruk': {
      id: 'bull-centaur-taurruk', name: 'Bull Centaur Taur\'ruk', cat: 'characters', pts: 145, min: null, tt: 'MCa',
      profiles: [{ m: 7, ws: 5, bs: 3, s: 5, t: 5, w: 4, i: 3, a: 4, ld: 9, name: 'Taur\'ruk' }],
      rules: 'Blackshard Armour, Close Order, Fear, Impact Hits (1), Resolute, Stubborn, Swiftstride',
      equipment: [['Hand weapon', 0, true, true], ['Great weapon', 6, true, null]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Shield', 3, true]],
      command: [['General', 0], ['Battle Standard Bearer', 25]],
      mounts: [],
    },
    'hobgoblin-khan': {
      id: 'hobgoblin-khan', name: 'Hobgoblin Khan', cat: 'characters', pts: 45, min: null, tt: 'RI',
      profiles: [{ m: 4, ws: 4, bs: 4, s: 4, t: 4, w: 2, i: 4, a: 3, ld: 7, name: 'Hobgoblin Khan' }],
      rules: 'Backstab, Levies, Warband',
      equipment: [['Hand weapon', 0, true, true], ['Shortbow', 3, true, null], ['Cavalry spear (when mounted)', 2, true, null]],
      armor: [['Light armour', 0, true, true]],
      options: [['Shield', 2, true]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Giant Wolf', 10, null, [{ m: 9, ws: 3, bs: null, s: 3, t: null, w: null, i: 3, a: 1, ld: null, name: 'Giant Wolf' }], 'LCa'],
      ],
    },
    'sneaky-gits': {
      id: 'sneaky-gits', name: 'Hobgoblin Sneaky Gits', cat: 'core', pts: 7, min: 10, tt: 'RI',
      profiles: [{ m: 4, ws: 3, bs: 3, s: 3, t: 3, w: 1, i: 4, a: 2, ld: 5, name: 'Sneaky Git' }],
      rules: 'Backstab, Levies, Open Order, Skirmishers, Vanguard',
      equipment: [['Additional hand weapons', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['Boss', 6]],
      mounts: [],
    },
    'bull-centaur-renders': {
      id: 'bull-centaur-renders', name: 'Bull Centaur Renders', cat: 'special', pts: 56, min: 3, tt: 'MCa',
      profiles: [
        { m: 7, ws: 4, bs: 2, s: 4, t: 5, w: 3, i: 2, a: 3, ld: 8, name: 'Bull Centaur Render' },
        { m: 7, ws: 4, bs: 2, s: 4, t: 5, w: 3, i: 2, a: 4, ld: 8, name: 'Ba\'hal' },
      ],
      rules: 'Blackshard Armour, Close Order, Fear, Impact Hits (1), Swiftstride',
      equipment: [['Hand weapons', 0, true, true], ['Great weapons', 4, true, null]],
      armor: [['Heavy armour', 0, true, true]],
      options: [['Shields', 3, true]],
      command: [['Ba\'hal (champion)', 8], ['Standard bearer', 8], ['Musician', 8]],
      mounts: [],
    },
    'deathshrieker-rocket-launcher': {
      id: 'deathshrieker-rocket-launcher', name: 'Deathshrieker Rocket Launcher', cat: 'special', pts: 120, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 3, i: null, a: null, ld: null, name: 'Deathshrieker' },
        { m: 3, ws: 3, bs: 3, s: 3, t: 4, w: 3, i: 2, a: 3, ld: 9, name: 'Chaos Dwarf Crew' },
      ],
      rules: 'Blackshard Armour, Flaming Attacks, Skirmishers',
      equipment: [['Deathshrieker rocket, Hand weapons', 0, true, true]],
      armor: [['Heavy armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'hobgoblin-bolt-thrower': {
      id: 'hobgoblin-bolt-thrower', name: 'Hobgoblin Bolt Thrower', cat: 'special', pts: 55, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 2, i: null, a: null, ld: null, name: 'Bolt Thrower' },
        { m: 4, ws: 3, bs: 3, s: 3, t: 3, w: 2, i: 3, a: 2, ld: 5, name: 'Hobgoblin Crew' },
      ],
      rules: 'Backstab, Levies, Skirmishers',
      equipment: [['Bolt thrower, Hand weapons', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'iron-daemon': {
      id: 'iron-daemon', name: 'Iron Daemon', cat: 'rare', pts: 275, min: 1, tt: 'HCh',
      profiles: [
        { m: 6, ws: 3, bs: 3, s: 6, t: 6, w: 6, i: 2, a: 4, ld: 9, name: 'Iron Daemon' },
        { m: null, ws: 3, bs: 3, s: 3, t: null, w: null, i: 2, a: 1, ld: 9, name: 'Chaos Dwarf Crew (x3)' },
      ],
      rules: 'Blackshard Armour, Close Order, Impact Hits (D6+1), Large Target, Stomp Attacks (D3+1), Stubborn, Terror, Unbreakable',
      equipment: [['Steam cannon, Hand weapons', 0, true, true]],
      armor: [['3+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'dreadquake-mortar': {
      id: 'dreadquake-mortar', name: 'Dreadquake Mortar', cat: 'rare', pts: 165, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 4, i: null, a: null, ld: null, name: 'Dreadquake Mortar' },
        { m: 3, ws: 3, bs: 3, s: 3, t: 4, w: 4, i: 2, a: 3, ld: 9, name: 'Chaos Dwarf Crew' },
      ],
      rules: 'Blackshard Armour, Skirmishers',
      equipment: [['Dreadquake mortar, Hand weapons', 0, true, true]],
      armor: [['Heavy armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== DARK ELVES (+10 entries) ====================
  'dark-elves': {
    'supreme-sorceress': {
      id: 'supreme-sorceress', name: 'Supreme Sorceress', cat: 'characters', pts: 165, min: null, tt: 'RI',
      profiles: [{ m: 5, ws: 4, bs: 4, s: 3, t: 3, w: 3, i: 5, a: 1, ld: 9, name: 'Supreme Sorceress' }],
      rules: 'Elven Reflexes, Eternal Hatred, Hekarti, Lore of Naggaroth, Magical Attacks',
      equipment: [['Hand weapon', 0, true, true]],
      armor: [],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Dark Steed', 14, null, [{ m: 9, ws: 3, bs: null, s: 3, t: null, w: null, i: 4, a: 1, ld: null, name: 'Dark Steed' }], 'LCa'],
        ['Dark Pegasus', 35, null, [{ m: 8, ws: 3, bs: null, s: 4, t: null, w: null, i: 4, a: 2, ld: null, name: 'Dark Pegasus' }], 'MCa'],
        ['Manticore', 120, null, [{ m: 6, ws: 5, bs: null, s: 5, t: 5, w: 4, i: 4, a: 4, ld: null, name: 'Manticore' }], 'MCr'],
        ['Black Dragon', 280, null, [{ m: 6, ws: 6, bs: null, s: 6, t: 6, w: 6, i: 3, a: 5, ld: null, name: 'Black Dragon' }], 'Be'],
      ],
      lores: ['dark-magic', 'battle-magic', 'daemonology', 'elementalism', 'illusion'],
    },
    'death-hag': {
      id: 'death-hag', name: 'Death Hag', cat: 'characters', pts: 75, min: null, tt: 'RI',
      profiles: [{ m: 5, ws: 6, bs: 4, s: 4, t: 3, w: 2, i: 7, a: 3, ld: 9, name: 'Death Hag' }],
      rules: 'Elven Reflexes, Eternal Hatred, Frenzy, Poisoned Attacks, Ward (5+)',
      equipment: [['Additional hand weapon', 0, true, true]],
      armor: [],
      options: [],
      command: [['General', 0], ['Battle Standard Bearer', 25]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Cauldron of Blood', 175, null, [{ m: 5, ws: 4, bs: null, s: 4, t: 5, w: 5, i: 5, a: 2, ld: null, name: 'Cauldron of Blood' }], 'HCh'],
      ],
    },
    'khainite-assassin': {
      id: 'khainite-assassin', name: 'Khainite Assassin', cat: 'characters', pts: 85, min: null, tt: 'RI',
      profiles: [{ m: 5, ws: 8, bs: 6, s: 4, t: 3, w: 2, i: 8, a: 4, ld: 8, name: 'Khainite Assassin' }],
      rules: 'Elven Reflexes, Eternal Hatred, Murderous, Poisoned Attacks, Scouts, Strike First',
      equipment: [['Additional hand weapon', 0, true, true], ['Additional hand weapon, Throwing weapons', 5, true, null]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'black-ark-corsairs': {
      id: 'black-ark-corsairs', name: 'Black Ark Corsairs', cat: 'core', pts: 9, min: 10, tt: 'RI',
      profiles: [
        { m: 5, ws: 4, bs: 4, s: 3, t: 3, w: 1, i: 5, a: 1, ld: 8, name: 'Corsair' },
        { m: 5, ws: 4, bs: 5, s: 3, t: 3, w: 1, i: 5, a: 2, ld: 8, name: 'Reaver' },
      ],
      rules: 'Close Order, Elven Reflexes, Eternal Hatred, Murderous',
      equipment: [['Additional hand weapons', 0, true, true], ['Hand weapons, Repeater crossbow', 2, true, null]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['Reaver (champion)', 6], ['Standard bearer', 6], ['Musician', 6]],
      mounts: [],
    },
    'dark-elf-shades': {
      id: 'dark-elf-shades', name: 'Dark Elf Shades', cat: 'special', pts: 15, min: 5, tt: 'RI',
      profiles: [
        { m: 5, ws: 5, bs: 5, s: 3, t: 3, w: 1, i: 5, a: 1, ld: 8, name: 'Shade' },
        { m: 5, ws: 5, bs: 6, s: 3, t: 3, w: 1, i: 5, a: 2, ld: 8, name: 'Bloodshade' },
      ],
      rules: 'Elven Reflexes, Eternal Hatred, Evasive, Move Through Cover, Scouts, Skirmishers',
      equipment: [['Hand weapons, Repeater crossbows', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['Bloodshade (champion)', 6]],
      mounts: [],
    },
    'scourgerunner-chariot': {
      id: 'scourgerunner-chariot', name: 'Scourgerunner Chariot', cat: 'special', pts: 85, min: 1, tt: 'LCh',
      profiles: [
        { m: null, ws: null, bs: null, s: 4, t: 4, w: 3, i: null, a: null, ld: null, name: 'Scourgerunner Chariot' },
        { m: null, ws: 4, bs: 4, s: 3, t: null, w: null, i: 5, a: 1, ld: 8, name: 'Dark Elf Crew (x2)' },
        { m: 9, ws: 3, bs: null, s: 3, t: null, w: null, i: 4, a: 1, ld: null, name: 'Dark Steed (x2)' },
      ],
      rules: 'Elven Reflexes, Eternal Hatred, First Charge, Impact Hits (D6+1), Open Order, Swiftstride',
      equipment: [['Hand weapons, Repeater crossbows', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'sisters-of-slaughter': {
      id: 'sisters-of-slaughter', name: 'Sisters of Slaughter', cat: 'rare', pts: 15, min: 5, tt: 'RI',
      profiles: [
        { m: 5, ws: 6, bs: 4, s: 3, t: 3, w: 1, i: 6, a: 2, ld: 8, name: 'Sister of Slaughter' },
        { m: 5, ws: 6, bs: 4, s: 3, t: 3, w: 1, i: 6, a: 3, ld: 8, name: 'Handmaiden of Slaughter' },
      ],
      rules: 'Elven Reflexes, Eternal Hatred, Open Order, Skirmishers, Ward (4+)',
      equipment: [['Hand weapons, Shields', 0, true, true]],
      armor: [],
      options: [],
      command: [['Handmaiden (champion)', 7], ['Standard bearer', 7], ['Musician', 7]],
      mounts: [],
    },
    'doomfire-warlocks': {
      id: 'doomfire-warlocks', name: 'Doomfire Warlocks', cat: 'rare', pts: 24, min: 5, tt: 'LCa',
      profiles: [
        { m: null, ws: 4, bs: 4, s: 4, t: 3, w: 1, i: 5, a: 2, ld: 8, name: 'Doomfire Warlock' },
        { m: 9, ws: 3, bs: null, s: 3, t: null, w: null, i: 4, a: 1, ld: null, name: 'Dark Steed' },
      ],
      rules: 'Elven Reflexes, Eternal Hatred, Fast Cavalry, Poisoned Attacks, Swiftstride, Ward (4+)',
      equipment: [['Hand weapons, Repeater crossbows', 0, true, true]],
      armor: [],
      options: [],
      command: [['Master of Warlocks', 7]],
      mounts: [],
    },
    'kharibdyss': {
      id: 'kharibdyss', name: 'Kharibdyss', cat: 'rare', pts: 195, min: 1, tt: 'Be',
      profiles: [
        { m: 6, ws: 4, bs: 0, s: 7, t: 5, w: 5, i: 4, a: 5, ld: 6, name: 'Kharibdyss' },
        { m: 6, ws: 4, bs: null, s: 3, t: null, w: null, i: 4, a: 1, ld: 8, name: 'Beastmaster Handlers (x2)' },
      ],
      rules: 'Aquatic, Close Order, Immune to Psychology, Large Target, Monster Handlers, Poisoned Attacks, Stomp Attacks (D3+1), Terror',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'bloodwrack-medusa': {
      id: 'bloodwrack-medusa', name: 'Bloodwrack Medusa', cat: 'rare', pts: 105, min: 1, tt: 'MCr',
      profiles: [{ m: 7, ws: 5, bs: 4, s: 4, t: 4, w: 3, i: 6, a: 4, ld: 8, name: 'Bloodwrack Medusa' }],
      rules: 'Elven Reflexes, Eternal Hatred, Fear, Frenzy, Magical Attacks, Skirmishers, Swiftstride',
      equipment: [['Piercing claws', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== SKAVEN (+9 entries; adds Plague Furnace & Weapon Teams!) ====================
  'skaven': {
    'plague-priest': {
      id: 'plague-priest', name: 'Plague Priest', cat: 'characters', pts: 60, min: null, tt: 'RI',
      profiles: [{ m: 5, ws: 5, bs: 3, s: 4, t: 4, w: 2, i: 5, a: 3, ld: 6, name: 'Plague Priest' }],
      rules: 'Frenzy, Lore of the Horned Rat, Poisoned Attacks, Scurry Away, Verminous Valour, Warband',
      equipment: [['Hand weapon', 0, true, true], ['Flail', 4, true, null]],
      armor: [],
      options: [['Level 1 Wizard', 30, null], ['Level 2 Wizard', 60, null]],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Plague Furnace', 150, null, [{ m: 2, ws: null, bs: null, s: 5, t: 5, w: 5, i: null, a: null, ld: null, name: 'Plague Furnace' }], 'HCh'],
      ],
      lores: ['daemonology', 'dark-magic', 'battle-magic'],
    },
    'master-assassin': {
      id: 'master-assassin', name: 'Master Assassin', cat: 'characters', pts: 115, min: null, tt: 'RI',
      profiles: [{ m: 6, ws: 7, bs: 5, s: 4, t: 4, w: 2, i: 8, a: 4, ld: 7, name: 'Master Assassin' }],
      rules: 'Evasive, Poisoned Attacks, Scouts, Scurry Away, Strike First, Warpstone Weapons',
      equipment: [['Additional hand weapon, Throwing weapons', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'giant-rats': {
      id: 'giant-rats', name: 'Giant Rats', cat: 'core', pts: 4, min: 10, tt: 'RI',
      profiles: [{ m: 6, ws: 3, bs: 0, s: 3, t: 3, w: 1, i: 4, a: 1, ld: 4, name: 'Giant Rat' }],
      rules: 'Move Through Cover, Open Order, Scurry Away, Skirmishers, Warband',
      equipment: [['Hand weapons', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'rat-swarms': {
      id: 'rat-swarms', name: 'Rat Swarms', cat: 'core', pts: 30, min: 3, tt: 'Sw',
      profiles: [{ m: 6, ws: 3, bs: 0, s: 2, t: 2, w: 5, i: 4, a: 5, ld: 4, name: 'Rat Swarm' }],
      rules: 'Loner, Move Through Cover, Scurry Away, Skirmishers, Warband',
      equipment: [['Hand weapons', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'poisoned-wind-globadiers': {
      id: 'poisoned-wind-globadiers', name: 'Poisoned Wind Globadiers', cat: 'special', pts: 10, min: 5, tt: 'RI',
      profiles: [{ m: 5, ws: 3, bs: 3, s: 3, t: 3, w: 1, i: 4, a: 1, ld: 5, name: 'Globadier' }],
      rules: 'Open Order, Poisoned Attacks, Scurry Away, Skirmishers',
      equipment: [['Hand weapons, Poisoned wind globe', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'plague-censer-bearers': {
      id: 'plague-censer-bearers', name: 'Plague Censer Bearers', cat: 'special', pts: 15, min: 5, tt: 'RI',
      profiles: [{ m: 5, ws: 3, bs: 3, s: 3, t: 3, w: 1, i: 4, a: 2, ld: 5, name: 'Censer Bearer' }],
      rules: 'Frenzy, Open Order, Poisoned Attacks, Scurry Away, Skirmishers',
      equipment: [['Flails', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'weapon-team-ratling': {
      id: 'weapon-team-ratling', name: 'Ratling Gun Team', cat: 'special', pts: 60, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 4, w: 2, i: null, a: null, ld: null, name: 'Ratling Gun' },
        { m: 5, ws: 3, bs: 3, s: 3, t: 3, w: 2, i: 4, a: 2, ld: 5, name: 'Skaven Crew (x2)' },
      ],
      rules: 'Scurry Away, Skirmishers',
      equipment: [['Ratling gun, Hand weapons', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'doomwheel': {
      id: 'doomwheel', name: 'Doomwheel', cat: 'rare', pts: 145, min: 1, tt: 'HCh',
      profiles: [{ m: 7, ws: 3, bs: 3, s: 6, t: 5, w: 5, i: 4, a: 3, ld: 7, name: 'Doomwheel' }],
      rules: 'Close Order, Impact Hits (D6+1), Large Target, Random Movement, Terror',
      equipment: [['Warp lightning cannon, Hand weapons', 0, true, true]],
      armor: [['4+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'plagueclaw-catapult': {
      id: 'plagueclaw-catapult', name: 'Plagueclaw Catapult', cat: 'rare', pts: 110, min: 1, tt: 'WM',
      profiles: [
        { m: null, ws: null, bs: null, s: null, t: 6, w: 3, i: null, a: null, ld: null, name: 'Plagueclaw Catapult' },
        { m: 5, ws: 3, bs: 3, s: 3, t: 3, w: 3, i: 4, a: 3, ld: 6, name: 'Plague Monk Crew' },
      ],
      rules: 'Scurry Away, Skirmishers',
      equipment: [['Plagueclaw catapult, Hand weapons', 0, true, true]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== OGRE KINGDOMS (+9 entries) ====================
  'ogre-kingdoms': {
    'slaughtermaster': {
      id: 'slaughtermaster', name: 'Slaughtermaster', cat: 'characters', pts: 230, min: null, tt: 'MI',
      profiles: [{ m: 6, ws: 4, bs: 2, s: 5, t: 5, w: 5, i: 3, a: 4, ld: 8, name: 'Slaughtermaster' }],
      rules: 'Armour Bane (1), Fear, Impact Hits (2), Lore of the Great Maw, Ogre Charge',
      equipment: [['Hand weapon', 0, true, true], ['Additional hand weapon', 4, true, null]],
      armor: [],
      options: [['Wizard', 0, null]],
      command: [['General', 0]],
      mounts: [],
      lores: ['battle-magic', 'elementalism', 'illusion'],
    },
    'firebelly': {
      id: 'firebelly', name: 'Firebelly', cat: 'characters', pts: 115, min: null, tt: 'MI',
      profiles: [{ m: 6, ws: 3, bs: 2, s: 4, t: 5, w: 4, i: 2, a: 3, ld: 7, name: 'Firebelly' }],
      rules: 'Armour Bane (1), Fear, Flaming Attacks, Impact Hits (2), Ogre Charge, Ward (5+)',
      equipment: [['Great weapon, Fiery breath', 0, true, true]],
      armor: [],
      options: [['Level 1 Wizard', 0, null], ['Level 2 Wizard', 30, null]],
      command: [['General', 0]],
      mounts: [],
      lores: ['battle-magic', 'elementalism'],
    },
    'hunter': {
      id: 'hunter', name: 'Hunter', cat: 'characters', pts: 115, min: null, tt: 'MI',
      profiles: [{ m: 6, ws: 5, bs: 4, s: 5, t: 5, w: 4, i: 4, a: 4, ld: 8, name: 'Hunter' }],
      rules: 'Fear, Impact Hits (2), Move Through Cover, Ogre Charge, Scouts, Vanguard',
      equipment: [['Hand weapon', 0, true, true], ['Hand weapon, Harpoon launcher', 10, true, null]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['General', 0]],
      mounts: [
        ['On foot', 0, true, [], null],
        ['Stonehorn', 195, null, [{ m: 7, ws: 3, bs: null, s: 6, t: 6, w: 6, i: 2, a: 4, ld: null, name: 'Stonehorn' }], 'Be'],
        ['Thundertusk', 165, null, [{ m: 6, ws: 3, bs: null, s: 6, t: 6, w: 6, i: 2, a: 4, ld: null, name: 'Thundertusk' }], 'Be'],
      ],
    },
    'mournfang-cavalry': {
      id: 'mournfang-cavalry', name: 'Mournfang Cavalry', cat: 'special', pts: 64, min: 2, tt: 'MCa',
      profiles: [
        { m: null, ws: 3, bs: 2, s: 4, t: 4, w: 3, i: 2, a: 3, ld: 7, name: 'Ogre Rider' },
        { m: 8, ws: 3, bs: null, s: 5, t: null, w: null, i: 2, a: 3, ld: null, name: 'Mournfang' },
      ],
      rules: 'Armour Bane (1), Close Order, Counter Charge, Fear, Impact Hits (D3), Swiftstride',
      equipment: [['Hand weapons, Shields', 0, true, true], ['Great weapons', 4, true, null]],
      armor: [['Heavy armour', 0, true, true]],
      options: [],
      command: [['Crusher (champion)', 8], ['Standard bearer', 8], ['Bellower (musician)', 8]],
      mounts: [],
    },
    'yhetees': {
      id: 'yhetees', name: 'Yhetees', cat: 'special', pts: 44, min: 3, tt: 'MI',
      profiles: [{ m: 7, ws: 3, bs: 0, s: 5, t: 4, w: 3, i: 4, a: 3, ld: 7, name: 'Yhetee' }],
      rules: 'Blizzard Aura, Fear, Magical Attacks, Move Through Cover, Open Order, Skirmishers, Swiftstride',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [],
      options: [],
      command: [['Greyback (champion)', 7]],
      mounts: [],
    },
    'gnoblar-scraplauncher': {
      id: 'gnoblar-scraplauncher', name: 'Gnoblar Scraplauncher', cat: 'special', pts: 140, min: 1, tt: 'HCh',
      profiles: [
        { m: null, ws: null, bs: null, s: 5, t: 5, w: 5, i: null, a: null, ld: null, name: 'Scraplauncher' },
        { m: null, ws: 2, bs: 3, s: 2, t: null, w: null, i: 3, a: 1, ld: 5, name: 'Gnoblar Crew (x2)' },
        { m: 6, ws: 3, bs: null, s: 5, t: null, w: null, i: 2, a: 3, ld: null, name: 'Rhinox' },
      ],
      rules: 'Close Order, Fear, First Charge, Impact Hits (D6+1), Large Target',
      equipment: [['Scraplauncher, Hand weapons', 0, true, true]],
      armor: [['4+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'gorger': {
      id: 'gorger', name: 'Gorger', cat: 'rare', pts: 75, min: 1, tt: 'MI',
      profiles: [{ m: 6, ws: 3, bs: 0, s: 5, t: 5, w: 4, i: 3, a: 4, ld: 6, name: 'Gorger' }],
      rules: 'Fear, Immune to Psychology, Killing Blow, Move Through Cover, Scouts, Unbreakable',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'stonehorn': {
      id: 'stonehorn', name: 'Stonehorn', cat: 'rare', pts: 215, min: 1, tt: 'Be',
      profiles: [
        { m: 7, ws: 3, bs: 2, s: 6, t: 6, w: 6, i: 2, a: 4, ld: 7, name: 'Stonehorn' },
        { m: null, ws: 3, bs: 2, s: 4, t: null, w: null, i: 2, a: 3, ld: 7, name: 'Ogre Riders (x2)' },
      ],
      rules: 'Close Order, First Charge, Immune to Psychology, Impact Hits (3D3), Large Target, Stomp Attacks (D3+1), Swiftstride, Terror',
      equipment: [['Great horns, Hand weapons', 0, true, true]],
      armor: [['4+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'thundertusk': {
      id: 'thundertusk', name: 'Thundertusk', cat: 'rare', pts: 185, min: 1, tt: 'Be',
      profiles: [
        { m: 6, ws: 3, bs: 2, s: 6, t: 6, w: 6, i: 2, a: 4, ld: 7, name: 'Thundertusk' },
        { m: null, ws: 3, bs: 2, s: 4, t: null, w: null, i: 2, a: 3, ld: 7, name: 'Ogre Riders (x2)' },
      ],
      rules: 'Blizzard Aura, Close Order, Immune to Psychology, Impact Hits (D6+1), Large Target, Stomp Attacks (D3+1), Terror',
      equipment: [['Great horns, Hand weapons', 0, true, true]],
      armor: [['4+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },

  // ==================== EMPIRE & ORC STRAGGLERS (+5 entries) ====================
  'empire-of-man': {
    'imperial-ogres': {
      id: 'imperial-ogres', name: 'Imperial Ogres', cat: 'rare', pts: 34, min: 3, tt: 'MI',
      profiles: [
        { m: 6, ws: 3, bs: 2, s: 4, t: 4, w: 3, i: 2, a: 3, ld: 7, name: 'Imperial Ogre' },
        { m: 6, ws: 3, bs: 2, s: 4, t: 4, w: 3, i: 2, a: 4, ld: 7, name: 'Captain' },
      ],
      rules: 'Armour Bane (1), Close Order, Fear, Impact Hits (1)',
      equipment: [['Hand weapons', 0, true, true], ['Great weapons', 4, true, null]],
      armor: [['Light armour', 0, true, true], ['Heavy armour', 3, true, null]],
      options: [],
      command: [['Captain (champion)', 7], ['Standard bearer', 7], ['Musician', 7]],
      mounts: [],
    },
  },
  'orc-and-goblin-tribes': {
    'nasty-skulkers': {
      id: 'nasty-skulkers', name: 'Nasty Skulkers', cat: 'core', pts: 10, min: 1, tt: 'RI',
      profiles: [{ m: 4, ws: 3, bs: 3, s: 3, t: 3, w: 1, i: 4, a: 2, ld: 5, name: 'Nasty Skulker' }],
      rules: 'Backstab, Fear of Elves, Killing Blow, Skirmishers',
      equipment: [['Additional hand weapons', 0, true, true]],
      armor: [],
      options: [],
      command: [],
      mounts: [],
    },
    'badlands-ogre-bulls': {
      id: 'badlands-ogre-bulls', name: 'Badlands Ogre Bulls', cat: 'special', pts: 31, min: 3, tt: 'MI',
      profiles: [{ m: 6, ws: 3, bs: 2, s: 4, t: 4, w: 3, i: 2, a: 3, ld: 7, name: 'Ogre Bull' }],
      rules: 'Armour Bane (1), Close Order, Fear, Impact Hits (1), Ogre Charge',
      equipment: [['Hand weapons', 0, true, true], ['Great weapons', 4, true, null]],
      armor: [['Light armour', 0, true, true]],
      options: [],
      command: [['Crusher (champion)', 6], ['Standard bearer', 6], ['Bellower (musician)', 6]],
      mounts: [],
    },
    'bonegrinder-giant': {
      id: 'bonegrinder-giant', name: 'Bonegrinder Giant', cat: 'rare', pts: 295, min: 1, tt: 'Be',
      profiles: [{ m: 7, ws: 4, bs: 1, s: 7, t: 7, w: 8, i: 2, a: 6, ld: 10, name: 'Bonegrinder Giant' }],
      rules: 'Close Order, Giant Attacks, Immune to Psychology, Large Target, Pick Up And..., Stomp Attacks (D6+2), Terror, Timmm-berrr!, Unbreakable',
      equipment: [['Giant\'s club', 0, true, true]],
      armor: [['Light armour (Calloused hide)', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
    'wyvern': {
      id: 'wyvern', name: 'Wyvern', cat: 'rare', pts: 145, min: 1, tt: 'MCr',
      profiles: [{ m: 6, ws: 4, bs: 0, s: 6, t: 5, w: 4, i: 3, a: 4, ld: 6, name: 'Wyvern' }],
      rules: 'Close Order, Fly (9), Large Target, Poisoned Attacks, Stomp Attacks (D3), Swiftstride, Terror',
      equipment: [['Wicked claws', 0, true, true]],
      armor: [['5+', 0, true, true]],
      options: [],
      command: [],
      mounts: [],
    },
  },
};

for (const [army, entries] of Object.entries(WAVE_C_DATA)) {
  if (UNIT_DATA[army]) Object.assign(UNIT_DATA[army], entries);
}

// Add Great Spirit Longma mount to existing Cathay Gate Master / Gate Keeper
for (const cid of ['gate-master', 'gate-keeper']) {
  const ch = UNIT_DATA['grand-cathay'] && UNIT_DATA['grand-cathay'][cid];
  if (ch && ch.mounts && !ch.mounts.some((m) => /longma/i.test(m[0]))) {
    ch.mounts.push(['Great Spirit Longma', 65, null, [{ m: 2, ws: 4, bs: null, s: 5, t: null, w: null, i: 4, a: 3, ld: null, name: 'Great Spirit Longma' }], 'MCa']);
  }
}

Object.assign(WIZ, {
  'miao-ying':          [['battle', 'elementalism', 'high', 'illusion'], null, { 4: 0 }],
  'shugengan-lord':     [['battle', 'elementalism', 'high', 'illusion'], null, { 3: 0, 4: 30 }],
  'shugengan-general':  [['battle', 'elementalism', 'high', 'illusion'], null, { 1: 0, 2: 30 }],
  'sorcerer-lord':      [['battle', 'daemonology', 'dark'], 'chaoslore', { 3: 0, 4: 30 }],
  'daemon-prince':      [['battle', 'daemonology', 'dark'], 'chaoslore', { 1: 25, 2: 50 }],
  'great-bray-shaman':  [['daemonology', 'dark', 'elementalism'], 'beasts', { 3: 0, 4: 30 }],
  'high-priest':        [['necromancy', 'elementalism', 'illusion'], 'nehekhara', { 3: 0, 4: 30 }],
  'sorcerer-prophet':   [['daemonology', 'dark', 'elementalism'], 'hashut', { 3: 0, 4: 30 }],
  'supreme-sorceress':  [['dark', 'battle', 'daemonology', 'elementalism', 'illusion'], 'naggaroth', { 3: 0, 4: 30 }],
  'plague-priest':      [['daemonology', 'dark', 'battle'], 'hornedrat', { 1: 30, 2: 60 }],
  'slaughtermaster':    [['battle', 'elementalism', 'illusion'], 'maw', { 3: 0, 4: 35 }],
  'firebelly':          [['battle', 'elementalism'], 'maw', { 1: 0, 2: 30 }],
});

// Include Showcase Batch 1 3D centerpiece models directly in the default preset armies
// so New Battle -> Place each unit myself immediately shows them without needing Army Builder first.
(function addShowcaseToPresets() {
  const hasTpl = (L, id) => L && (L.units || []).some((u) => u.tpl === id);
  const dropOne = (L, id, minSize) => {
    const idx = (L.units || []).findIndex((u) => u.tpl === id && (minSize == null || u.size === minSize));
    if (idx >= 0) L.units.splice(idx, 1);
  };
  const setSize = (L, id, sz) => {
    const u = (L.units || []).find((x) => x.tpl === id);
    if (u) u.size = sz;
  };

  // Grand Cathay (Full 2,000 pts): Sky Lantern
  if (READY_LISTS.cathay && !hasTpl(READY_LISTS.cathay, 'sky-lantern')) {
    dropOne(READY_LISTS.cathay, 'jade-warriors-special');
    READY_LISTS.cathay.units.push({ tpl: 'sky-lantern', size: 1, files: 1, base: [60, 100] });
  }
  // Grand Cathay (Small 750 pts): Sky Lantern
  if (READY_LISTS.cathay_s && !hasTpl(READY_LISTS.cathay_s, 'sky-lantern')) {
    dropOne(READY_LISTS.cathay_s, 'cathayan-grand-cannon');
    setSize(READY_LISTS.cathay_s, 'peasant-levy', 27);
    READY_LISTS.cathay_s.units.push({ tpl: 'sky-lantern', size: 1, files: 1, base: [60, 100] });
  }

  // Dwarfs (Full 2,000 pts): Gyrocopter + Anvil of Doom
  if (READY_LISTS.dwarfs) {
    if (!hasTpl(READY_LISTS.dwarfs, 'gyrocopter')) {
      dropOne(READY_LISTS.dwarfs, 'organ-gun');
      READY_LISTS.dwarfs.units.push({ tpl: 'gyrocopter', size: 1, files: 1, base: [50, 50] });
    }
    if (!hasTpl(READY_LISTS.dwarfs, 'anvil-of-doom')) {
      dropOne(READY_LISTS.dwarfs, 'slayers');
      setSize(READY_LISTS.dwarfs, 'ironbreakers', 11);
      READY_LISTS.dwarfs.units.unshift({ tpl: 'anvil-of-doom', size: 0, files: 1, base: [60, 60], chars: [{ tpl: 'anvil-of-doom' }] });
    }
  }
  // Dwarfs (Small 750 pts): Gyrocopter + legal Core
  if (READY_LISTS.dwarfs_s) {
    dropOne(READY_LISTS.dwarfs_s, 'slayers');
    dropOne(READY_LISTS.dwarfs_s, 'ironbreakers');
    if (!hasTpl(READY_LISTS.dwarfs_s, 'dwarf-warriors')) READY_LISTS.dwarfs_s.units.push({ tpl: 'dwarf-warriors', size: 10, files: 5 });
    if (!hasTpl(READY_LISTS.dwarfs_s, 'gyrocopter')) READY_LISTS.dwarfs_s.units.push({ tpl: 'gyrocopter', size: 1, files: 1, base: [50, 50] });
  }

  // Empire of Man (Full 2,000 pts): Steam Tank
  if (READY_LISTS.empire && !hasTpl(READY_LISTS.empire, 'steam-tank')) {
    dropOne(READY_LISTS.empire, 'helblaster-volley-gun');
    dropOne(READY_LISTS.empire, 'state-missile-troops', 15);
    READY_LISTS.empire.units.push({ tpl: 'steam-tank', size: 1, files: 1, base: [80, 120] });
  }

  // Skaven (Full 2,000 pts): Doomwheel
  if (READY_LISTS.skaven && !hasTpl(READY_LISTS.skaven, 'doomwheel')) {
    dropOne(READY_LISTS.skaven, 'rat-ogres');
    setSize(READY_LISTS.skaven, 'clanrats', 40);
    setSize(READY_LISTS.skaven, 'stormvermin', 18);
    READY_LISTS.skaven.units.push({ tpl: 'clanrats', size: 20, files: 5 });
    READY_LISTS.skaven.units.push({ tpl: 'doomwheel', size: 1, files: 1, base: [50, 100] });
  }
  // Skaven (Small 750 pts): Doomwheel
  if (READY_LISTS.skaven_s && !hasTpl(READY_LISTS.skaven_s, 'doomwheel')) {
    dropOne(READY_LISTS.skaven_s, 'warp-lightning-cannon');
    setSize(READY_LISTS.skaven_s, 'clanrats', 24);
    READY_LISTS.skaven_s.units.push({ tpl: 'doomwheel', size: 1, files: 1, base: [50, 100] });
  }
})();

// Wire Miao Ying (painted GLB) and all 17 Tier 2 monsters/lords into TOW 1.5-legal preset armies
// so every Tier 2 unit is immediately selectable & playable when starting a new game.
(function addTier2ToPresets() {
  const dropOne = (L, id, minSize) => {
    const idx = (L.units || []).findIndex((u) => u.tpl === id && (minSize == null || u.size === minSize));
    if (idx >= 0) L.units.splice(idx, 1);
  };
  const setSize = (L, id, sz, files) => {
    const u = (L.units || []).find((x) => x.tpl === id);
    if (u) { u.size = sz; if (files) u.files = files; }
  };
  const hasTpl = (L, id) => L && (L.units || []).some((u) => u.tpl === id);
  const setSmall = (k, val) => Object.defineProperty(READY_LISTS, k, { value: val, configurable: true, enumerable: false });

  // 1. Grand Cathay (Full 2,000 pts): Miao Ying, The Storm Dragon (General, Lvl 4, painted GLB) + Sky Lantern
  if (READY_LISTS.cathay && !hasTpl(READY_LISTS.cathay, 'miao-ying')) {
    READY_LISTS.cathay.units = [
      { tpl: 'miao-ying', size: 0, files: 1, base: [100, 150], label: 'Miao Ying (General)',
        chars: [{ tpl: 'miao-ying', label: 'Miao Ying', general: true, wizard: { level: 4 } }] },
      { tpl: 'jade-warriors', size: 25, files: 5, champ: true, std: true, mus: true, kit: 'Hand weapons, Halberds', label: 'Jade Warriors (BSB)',
        chars: [{ tpl: 'gate-keeper', bsb: true }] },
      { tpl: 'peasant-levy', size: 25, files: 5, champ: true, std: true, mus: true, kit: 'Hand weapons, Long spears' },
      { tpl: 'jade-lancers-core', size: 8, files: 4, champ: true, std: true, mus: true },
      { tpl: 'iron-hail-gunners', size: 15, files: 5, champ: true },
      { tpl: 'crane-gunner-team', size: 6, files: 3 },
      { tpl: 'cathayan-grand-cannon', size: 1, files: 1, base: [60, 90], label: 'Grand Cannon' },
      { tpl: 'cathayan-sentinel', size: 1, files: 1, base: [60, 100], label: 'Cathayan Sentinel' },
      { tpl: 'sky-lantern', size: 1, files: 1, base: [60, 100] },
    ];
    // Ensure cathay_s keeps Gate Keeper as General (485 pt Miao Ying exceeds 750 pt 50% cap)
    setSmall('cathay_s', {
      name: READY_LISTS.cathay.name, army: 'grand-cathay', colour: READY_LISTS.cathay.colour, small: true,
      units: [
        { tpl: 'jade-warriors', size: 23, files: 5, champ: true, std: true, mus: true, kit: 'Hand weapons, Halberds', label: 'Jade Warriors (Gate Keeper)',
          chars: [{ tpl: 'gate-keeper', general: true }] },
        { tpl: 'peasant-levy', size: 27, files: 6, champ: true, std: true, mus: true, label: 'Peasant Levy (Astromancer)',
          chars: [{ tpl: 'astromancer', wizard: { level: 1 } }] },
        { tpl: 'iron-hail-gunners', size: 14, files: 7, champ: true },
        { tpl: 'sky-lantern', size: 1, files: 1, base: [60, 100] },
      ],
    });
  }

  // 2. High Elf Realms (Full 2,000 pts): Flamespyre Phoenix (170) + Sun Dragon (215) = 385 Rare (<= 500)
  if (READY_LISTS.highelves && !hasTpl(READY_LISTS.highelves, 'sun-dragon')) {
    dropOne(READY_LISTS.highelves, 'frostheart-phoenix-');
    dropOne(READY_LISTS.highelves, 'eagle-claw-bolt-thrower');
    setSize(READY_LISTS.highelves, 'phoenix-guard', 8, 4);
    READY_LISTS.highelves.units.push(
      { tpl: 'flamespyre-phoenix', size: 1, files: 1, base: [60, 100], label: 'Flamespyre Phoenix' },
      { tpl: 'sun-dragon', size: 1, files: 1, base: [60, 100], label: 'Sun Dragon' }
    );
  }

  // 3. Wood Elf Realms (Full 2,000 pts): Forest Dragon (275) + Great Eagle (60) = 335 Rare (<= 500)
  if (READY_LISTS.woodelves && !hasTpl(READY_LISTS.woodelves, 'forest-dragon')) {
    dropOne(READY_LISTS.woodelves, 'treeman');
    READY_LISTS.woodelves.units.push({ tpl: 'forest-dragon', size: 1, files: 1, base: [60, 100], label: 'Forest Dragon' });
  }

  // 4. Vampire Counts (Full 2,000 pts): Zombie Dragon (215) = 215 Rare (<= 500)
  if (READY_LISTS.vampires && !hasTpl(READY_LISTS.vampires, 'zombie-dragon')) {
    dropOne(READY_LISTS.vampires, 'terrorgheist');
    READY_LISTS.vampires.units.push({ tpl: 'zombie-dragon', size: 1, files: 1, base: [100, 150], label: 'Zombie Dragon' });
  }

  // 5. Daemons of Chaos (Full 2,000 pts): Lord of Change (310) + Great Unclean One (330) + Keeper of Secrets (330) = 970 Chars (<= 1,000)
  if (READY_LISTS.daemons && !hasTpl(READY_LISTS.daemons, 'lord-of-change')) {
    READY_LISTS.daemons.units = [
      { tpl: 'lord-of-change', size: 0, files: 1, base: [100, 100], label: 'Lord of Change (General)',
        chars: [{ tpl: 'lord-of-change', label: 'Lord of Change', general: true, wizard: { level: 3 } }] },
      { tpl: 'great-unclean-one', size: 0, files: 1, base: [100, 100], label: 'Great Unclean One',
        chars: [{ tpl: 'great-unclean-one', label: 'Great Unclean One', wizard: { level: 1 } }] },
      { tpl: 'keeper-of-secrets', size: 0, files: 1, base: [100, 100], label: 'Keeper of Secrets',
        chars: [{ tpl: 'keeper-of-secrets', label: 'Keeper of Secrets', wizard: { level: 1 } }] },
      { tpl: 'pink-horrors-of-tzeentch-core', size: 20, files: 5, champ: true, std: true, mus: true },
      { tpl: 'flesh-hounds-of-khorne-core', size: 5, files: 5 },
      { tpl: 'seekers-of-slaanesh-core', size: 5, files: 5, champ: true, std: true },
      { tpl: 'plaguebearers-of-nurgle', size: 14, files: 5, champ: true, std: true, mus: true },
      { tpl: 'bloodletters-of-khorne', size: 16, files: 5, champ: true, std: true, mus: true },
    ];
    // Small 750 pt Daemons: Daemon Prince (235 Chars <= 375) + Core + Special
    setSmall('daemons_s', {
      name: READY_LISTS.daemons.name, army: 'daemons-of-chaos', colour: READY_LISTS.daemons.colour, small: true,
      units: [
        { tpl: 'daemon-prince-daemons', size: 0, files: 1, base: [50, 50], label: 'Daemon Prince (General)',
          chars: [{ tpl: 'daemon-prince-daemons', label: 'Daemon Prince', general: true }] },
        { tpl: 'pink-horrors-of-tzeentch-core', size: 15, files: 5, champ: true, std: true, mus: true },
        { tpl: 'flesh-hounds-of-khorne-core', size: 5, files: 5 },
        { tpl: 'plaguebearers-of-nurgle', size: 10, files: 5, champ: true, std: true, mus: true },
      ],
    });
  }

  // 6. Warriors of Chaos (Full 2,000 pts): Daemon Prince (215 Chars) + Warpfire Dragon (375 Rare <= 500)
  if (READY_LISTS.woc && !hasTpl(READY_LISTS.woc, 'daemon-prince')) {
    dropOne(READY_LISTS.woc, 'hellcannon');
    READY_LISTS.woc.units.splice(1, 0, {
      tpl: 'daemon-prince', size: 0, files: 1, base: [50, 50], label: 'Daemon Prince',
      chars: [{ tpl: 'daemon-prince', label: 'Daemon Prince' }],
    });
  }

  // 7. Lizardmen (Full 2,000 pts): Ancient Stegadon (235 Rare) + Bastiladon (160 Rare) + Oldblood on Carnosaur (+170 Chars)
  //    AND Small 750 pt: standalone Carnosaur (185 Rare <= 187.5)
  if (READY_LISTS.lizardmen && !hasTpl(READY_LISTS.lizardmen, 'ancient-stegadon')) {
    dropOne(READY_LISTS.lizardmen, 'stegadon');
    setSize(READY_LISTS.lizardmen, 'temple-guard', 14, 5);
    setSize(READY_LISTS.lizardmen, 'kroxigors', 3, 3);
    setSize(READY_LISTS.lizardmen, 'saurus-warrior', 12, 4);
    const obUnit = READY_LISTS.lizardmen.units.find((u) => (u.chars || []).some((c) => c.tpl === 'saurus-oldblood'));
    if (obUnit) {
      const ob = obUnit.chars.shift();
      ob.mount = 'Carnosaur';
      obUnit.label = 'Temple Guard';
      READY_LISTS.lizardmen.units.unshift({
        tpl: 'saurus-oldblood', size: 0, files: 1, base: [50, 100],
        label: 'Saurus Oldblood on Carnosaur (General)',
        chars: [ob],
      });
    }
    READY_LISTS.lizardmen.units.push(
      { tpl: 'ancient-stegadon', size: 1, files: 1, base: [60, 100], label: 'Ancient Stegadon' },
      { tpl: 'bastiladon', size: 1, files: 1, base: [60, 100], label: 'Bastiladon' }
    );
    setSmall('lizardmen_s', {
      name: READY_LISTS.lizardmen.name, army: 'lizardmen', colour: READY_LISTS.lizardmen.colour, small: true,
      units: [
        { tpl: 'saurus-warrior', size: 10, files: 5, champ: true, std: true, mus: true, label: 'Saurus Warriors (Scar-Veteran)',
          chars: [{ tpl: 'saurus-scar-veteran', kit: 'Halberd', general: true }] },
        { tpl: 'saurus-warrior', size: 10, files: 5, champ: true, std: true, mus: true, label: 'Saurus Warriors (Skink Priest)',
          chars: [{ tpl: 'skink-priest', wizard: { level: 1 } }] },
        { tpl: 'skink-skirmishers', size: 10, files: 5 },
        { tpl: 'carnosaur', size: 1, files: 1, base: [50, 100], label: 'Carnosaur' },
      ],
    });
  }

  // 8. Ogre Kingdoms (Full 2,000 pts): Stonehorn (215) + Thundertusk (185) = 400 Rare (<= 500)
  if (READY_LISTS.ogres && !hasTpl(READY_LISTS.ogres, 'stonehorn')) {
    dropOne(READY_LISTS.ogres, 'giant');
    dropOne(READY_LISTS.ogres, 'ironblaster');
    setSize(READY_LISTS.ogres, 'leadbelchers', 5, 3);
    READY_LISTS.ogres.units.push(
      { tpl: 'stonehorn', size: 1, files: 1, base: [100, 150], label: 'Stonehorn' },
      { tpl: 'thundertusk', size: 1, files: 1, base: [100, 150], label: 'Thundertusk' }
    );
  }

  // 9. Tomb Kings of Khemri (Full 2,000 pts): Necrosphinx (195) + Screaming Skull Catapult (105) = 300 Rare (<= 500)
  if (READY_LISTS.tombkings && !hasTpl(READY_LISTS.tombkings, 'necrosphinx')) {
    dropOne(READY_LISTS.tombkings, 'khemrian-warsphinx');
    READY_LISTS.tombkings.units.push({ tpl: 'necrosphinx', size: 1, files: 1, base: [60, 100], label: 'Necrosphinx' });
  }

  // 10. Orc & Goblin Tribes (Full 2,000 pts): Wyvern (145) + Giant (200) + Rock Lobber (75) = 420 Rare (<= 500)
  if (READY_LISTS.orcs && !hasTpl(READY_LISTS.orcs, 'wyvern')) {
    dropOne(READY_LISTS.orcs, 'orc-boar-chariots');
    setSize(READY_LISTS.orcs, 'night-goblin-mob', 25, 5);
    READY_LISTS.orcs.units.push({ tpl: 'wyvern', size: 1, files: 1, base: [60, 100], label: 'Wyvern' });
  }
})();

// Wire all 9 Tier 3 PBR Chariots & Weapon Teams into TOW 1.5-legal preset armies
(function addTier3ToPresets() {
  const dropOne = (L, id, minSize) => {
    const idx = (L.units || []).findIndex((u) => u.tpl === id && (minSize == null || u.size === minSize));
    if (idx >= 0) L.units.splice(idx, 1);
  };
  const setSize = (L, id, sz, files, minSize) => {
    const u = (L.units || []).find((x) => x.tpl === id && (minSize == null || x.size === minSize));
    if (u) { u.size = sz; if (files) u.files = files; }
  };
  const hasTpl = (L, id) => L && (L.units || []).some((u) => u.tpl === id);

  // 1. High Elves: Lothern Skycutter (90 Sp) + Tiranoc Chariot (75 Sp)
  if (READY_LISTS.highelves && !hasTpl(READY_LISTS.highelves, 'lothern-skycutter')) {
    dropOne(READY_LISTS.highelves, 'lion-chariot-of-chrace');
    setSize(READY_LISTS.highelves, 'elven-archers', 10, 5);
    READY_LISTS.highelves.units.push(
      { tpl: 'lothern-skycutter', size: 1, files: 1, base: [60, 100], label: 'Lothern Skycutter' },
      { tpl: 'tiranoc-chariot', size: 1, files: 1, base: [50, 100], label: 'Tiranoc Chariot' }
    );
  }
  // 2. Dark Elves: Scourgerunner Chariot (85 Sp)
  if (READY_LISTS.darkelves && !hasTpl(READY_LISTS.darkelves, 'scourgerunner-chariot')) {
    dropOne(READY_LISTS.darkelves, 'cold-one-chariots');
    READY_LISTS.darkelves.units.push({ tpl: 'scourgerunner-chariot', size: 1, files: 1, base: [50, 100], label: 'Scourgerunner Chariot' });
  }
  // 3. Warriors of Chaos: Gorebeast Chariot (135 Sp)
  if (READY_LISTS.woc && !hasTpl(READY_LISTS.woc, 'gorebeast-chariot')) {
    setSize(READY_LISTS.woc, 'chosen-chaos-warriors', 10, 5);
    setSize(READY_LISTS.woc, 'chaos-warriors', 16, 4);
    READY_LISTS.woc.units.push({ tpl: 'gorebeast-chariot', size: 1, files: 1, base: [50, 100], label: 'Gorebeast Chariot' });
  }
  // 4. Beastmen: Razorgor Chariot (120 Sp)
  if (READY_LISTS.beastmen && !hasTpl(READY_LISTS.beastmen, 'razorgor-chariot')) {
    dropOne(READY_LISTS.beastmen, 'bestigor-herds');
    READY_LISTS.beastmen.units.push({ tpl: 'razorgor-chariot', size: 1, files: 1, base: [50, 100], label: 'Razorgor Chariot' });
  }
  // 5. Daemons of Chaos: Hellflayer (145 R) + Exalted Seeker Chariot (175 R) = 320 Rare (<= 500)
  if (READY_LISTS.daemons && !hasTpl(READY_LISTS.daemons, 'hellflayer-of-slaanesh')) {
    dropOne(READY_LISTS.daemons, 'bloodletters-of-khorne');
    setSize(READY_LISTS.daemons, 'plaguebearers-of-nurgle', 9, 5);
    READY_LISTS.daemons.units.push(
      { tpl: 'hellflayer-of-slaanesh', size: 1, files: 1, base: [60, 100], label: 'Hellflayer of Slaanesh' },
      { tpl: 'exalted-seeker-chariot-of-slaanesh', size: 1, files: 1, base: [100, 100], label: 'Exalted Seeker Chariot' }
    );
  }
  // 6. Orcs & Goblins: Snotling Pump Wagon (35 Sp)
  if (READY_LISTS.orcs && !hasTpl(READY_LISTS.orcs, 'snotling-pump-wagon')) {
    setSize(READY_LISTS.orcs, 'orc-mob', 22, 5, 25);
    READY_LISTS.orcs.units.push({ tpl: 'snotling-pump-wagon', size: 1, files: 1, base: [50, 75], label: 'Snotling Pump Wagon' });
  }
  // 7. Skaven: Ratling Gun Team (60 Sp)
  if (READY_LISTS.skaven && !hasTpl(READY_LISTS.skaven, 'weapon-team-ratling')) {
    setSize(READY_LISTS.skaven, 'stormvermin', 15, 5);
    READY_LISTS.skaven.units.push({ tpl: 'weapon-team-ratling', size: 1, files: 1, base: [50, 50], label: 'Ratling Gun Team' });
  }
})();
