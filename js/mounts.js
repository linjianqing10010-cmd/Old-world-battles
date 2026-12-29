// ===== Warhammer: The Old World 1.5 Mount Rules & Split/Combined Profile Engine =====
// Fixes missing mount stats/troop types in UNIT_DATA (e.g. Griffon, Manticore, Cold One,
// Boar/Wolf Chariot, Skeletal Steed, Shieldbearers, Oathstone) and applies canonical
// TOW 1.5 stacking rules for Toughness, Wounds, Movement, Unit Strength, Armour, and
// inherited special rules (Fly, Terror, Fear, Stomp Attacks, Impact Hits, Swiftstride,
// Large Target, Armoured Hide, Barding, Breath Weapon).

const MOUNTS = (() => {
  // Ordered specific -> generic so "Star Dragon" matches before "Dragon", "Imperial Griffon" before "Griffon", etc.
  const DB = [
    // --- Dragons & Sky Monsters (Be) ---
    [/star dragon/i, { tt: 'Be', prof: { m: 6, ws: 7, s: 7, t: 6, w: 6, i: 2, a: 6 }, bonusW: 6, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Breath Weapon (S4 AP-1)'] }],
    [/moon dragon/i, { tt: 'Be', prof: { m: 6, ws: 6, s: 6, t: 6, w: 5, i: 3, a: 5 }, bonusW: 5, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Breath Weapon (S4 AP-1)'] }],
    [/sun dragon/i, { tt: 'Be', prof: { m: 6, ws: 5, s: 5, t: 5, w: 4, i: 4, a: 4 }, bonusW: 4, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Breath Weapon (S3)'] }],
    [/black dragon/i, { tt: 'Be', prof: { m: 6, ws: 6, s: 7, t: 6, w: 5, i: 4, a: 6 }, bonusW: 5, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Breath Weapon (S4 AP-1)'] }],
    [/chaos dragon/i, { tt: 'Be', prof: { m: 6, ws: 6, s: 7, t: 6, w: 6, i: 4, a: 6 }, bonusW: 6, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Breath Weapon (S4 AP-1)'] }],
    [/forest dragon/i, { tt: 'Be', prof: { m: 6, ws: 6, s: 7, t: 6, w: 5, i: 4, a: 6 }, bonusW: 5, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Breath Weapon (S3 AP-1)'] }],
    [/zombie dragon/i, { tt: 'Be', prof: { m: 6, ws: 4, s: 6, t: 6, w: 5, i: 2, a: 5 }, bonusW: 5, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Undead', 'Breath Weapon (S3)'] }],
    [/necrolith bone dragon|bone dragon/i, { tt: 'Be', prof: { m: 6, ws: 4, s: 6, t: 6, w: 5, i: 2, a: 5 }, bonusW: 5, armHide: 2, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Swiftstride', 'Undead'] }],
    [/imperial griffon/i, { tt: 'Be', prof: { m: 6, ws: 5, s: 6, t: 5, w: 4, i: 5, a: 4 }, bonusW: 4, armHide: 1, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Armoured Hide (1)', 'Swiftstride'] }],
    [/griffon/i, { tt: 'Be', prof: { m: 6, ws: 5, s: 5, t: 5, w: 4, i: 5, a: 4 }, bonusW: 4, armHide: 1, rules: ['Fly (10)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Armoured Hide (1)', 'Swiftstride'] }],
    [/manticore/i, { tt: 'Be', prof: { m: 6, ws: 5, s: 5, t: 5, w: 4, i: 5, a: 4 }, bonusW: 4, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Armoured Hide (1)', 'Swiftstride'] }],
    [/wyvern/i, { tt: 'MCr', prof: { m: 6, ws: 4, s: 6, t: 5, w: 4, i: 3, a: 4 }, bonusW: 4, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Armoured Hide (1)', 'Swiftstride', 'Poisoned Attacks'] }],
    [/bale taurus/i, { tt: 'Be', prof: { m: 6, ws: 5, s: 6, t: 6, w: 5, i: 3, a: 4 }, bonusW: 5, armHide: 2, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Swiftstride'] }],
    [/great taurus/i, { tt: 'Be', prof: { m: 6, ws: 5, s: 5, t: 5, w: 4, i: 3, a: 3 }, bonusW: 4, armHide: 2, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Swiftstride'] }],
    [/terrorgheist/i, { tt: 'Be', prof: { m: 6, ws: 3, s: 5, t: 6, w: 6, i: 3, a: 4 }, bonusW: 6, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D6)', 'Regeneration (6+)', 'Swiftstride', 'Undead'] }],

    // --- Ground Behemoths (Be) ---
    [/ancient stegadon/i, { tt: 'Be', prof: { m: 6, ws: 4, s: 6, t: 6, w: 5, i: 1, a: 3 }, bonusW: 5, armHide: 2, rules: ['Large Target', 'Terror', 'Impact Hits (D6+1)', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Stubborn'] }],
    [/stegadon/i, { tt: 'Be', prof: { m: 6, ws: 3, s: 5, t: 6, w: 5, i: 2, a: 4 }, bonusW: 5, armHide: 2, rules: ['Large Target', 'Terror', 'Impact Hits (D6+1)', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Stubborn'] }],
    [/carnosaur/i, { tt: 'Be', prof: { m: 7, ws: 3, s: 7, t: 5, w: 4, i: 2, a: 4 }, bonusW: 4, armHide: 2, rules: ['Large Target', 'Terror', 'Impact Hits (D3)', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Swiftstride', 'Frenzy'] }],
    [/khemrian warsphinx/i, { tt: 'Be', prof: { m: 6, ws: 4, s: 5, t: 6, w: 5, i: 1, a: 4 }, bonusW: 5, armHide: 2, rules: ['Large Target', 'Terror', 'Impact Hits (D3)', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Undead'] }],
    [/stonehorn/i, { tt: 'Be', prof: { m: 7, ws: 3, s: 6, t: 6, w: 6, i: 2, a: 4 }, bonusW: 6, armHide: 2, rules: ['Large Target', 'Terror', 'Impact Hits (D6+2)', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Swiftstride'] }],
    [/thundertusk/i, { tt: 'Be', prof: { m: 6, ws: 3, s: 6, t: 6, w: 6, i: 2, a: 4 }, bonusW: 6, armHide: 2, rules: ['Large Target', 'Terror', 'Impact Hits (D3)', 'Stomp Attacks (D3)', 'Armoured Hide (2)', 'Swiftstride'] }],
    [/arachnarok/i, { tt: 'Be', prof: { m: 7, ws: 4, s: 5, t: 6, w: 7, i: 4, a: 6 }, bonusW: 7, armHide: 2, rules: ['Large Target', 'Terror', 'Stomp Attacks (D6)', 'Armoured Hide (2)', 'Poisoned Attacks', 'Swiftstride'] }],

    // --- Monstrous Flying & Cavalry Mounts (MCr / MCa) ---
    [/royal pegasus/i, { tt: 'MCr', prof: { m: 8, ws: 4, s: 5, i: 5, a: 3 }, bonusW: 1, armHide: 1, rules: ['Fly (10)', 'Swiftstride', 'Fear', 'Stomp Attacks (1)', 'Armoured Hide (1)'] }],
    [/dark pegasus|great pegasus|pegasus/i, { tt: 'MCr', prof: { m: 8, ws: 3, s: 4, i: 4, a: 2 }, bonusW: 1, rules: ['Fly (10)', 'Swiftstride', 'Fear'] }],
    [/great spirit longma/i, { tt: 'MCa', prof: { m: 8, ws: 4, s: 5, i: 4, a: 3 }, bonusW: 1, armHide: 1, rules: ['Fly (9)', 'Swiftstride', 'Fear', 'Armoured Hide (1)'] }],
    [/demigryph/i, { tt: 'MCa', prof: { m: 7, ws: 4, s: 5, i: 4, a: 3 }, bonusW: 1, armHide: 2, rules: ['Fear', 'Swiftstride', 'Armoured Hide (2)', 'Stomp Attacks (1)'] }],
    [/mournfang/i, { tt: 'MCa', prof: { m: 8, ws: 3, s: 4, i: 2, a: 3 }, bonusW: 1, armHide: 1, rules: ['Fear', 'Impact Hits (D3)', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/juggernaut/i, { tt: 'MCa', prof: { m: 7, ws: 5, s: 5, i: 2, a: 2 }, bonusW: 1, armHide: 2, rules: ['Fear', 'Impact Hits (1)', 'Swiftstride', 'Armoured Hide (2)'] }],
    [/palanquin of nurgle/i, { tt: 'MCa', prof: { m: 4, ws: 3, s: 3, i: 2, a: 6 }, bonusW: 3, rules: ['Fear', 'Poisoned Attacks'] }],
    [/disc of tzeentch/i, { tt: 'MCa', prof: { m: 1, ws: 3, s: 4, i: 3, a: 1 }, bonusW: 1, rules: ['Fly (10)', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/great eagle/i, { tt: 'MCr', prof: { m: 2, ws: 5, s: 4, i: 4, a: 2 }, bonusW: 1, rules: ['Fly (10)', 'Swiftstride', 'Fear'] }],

    // --- Chariot & War Machine Mounts (HCh / LCh) ---
    [/sky lantern/i, { tt: 'HCh', prof: { m: 1, ws: 3, bs: 4, s: 4, t: 5, w: 5, i: 3, a: 3, ld: 8 }, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Impact Hits (D3)', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/cauldron of blood/i, { tt: 'HCh', prof: { m: 5, ws: 4, s: 4, t: 5, w: 5, i: 4, a: 2 }, armHide: 1, rules: ['Large Target', 'Impact Hits (D6)', 'Terror', 'Armoured Hide (1)', 'Ward (5+)'] }],
    [/coven throne/i, { tt: 'HCh', prof: { m: 6, ws: 4, s: 5, t: 5, w: 5, i: 4, a: 4 }, rules: ['Large Target', 'Impact Hits (D6)', 'Terror', 'Ethereal', 'Undead', 'Fly (8)'] }],
    [/blood throne/i, { tt: 'HCh', prof: { m: 7, ws: 5, s: 5, t: 5, w: 4, i: 4, a: 3 }, armHide: 1, rules: ['Large Target', 'Impact Hits (D6+1)', 'Terror', 'Armoured Hide (1)'] }],
    [/war wagon/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 5, w: 6, i: 3, a: 2 }, armHide: 2, rules: ['Impact Hits (D6)', 'Armoured Hide (2)', 'Stubborn'] }],
    [/cold one chariot/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 5, w: 4, i: 2, a: 2 }, armHide: 2, rules: ['Fear', 'Impact Hits (D6+1)', 'Swiftstride', 'Armoured Hide (2)'] }],
    [/black orc boar chariot/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 5, w: 4, i: 2, a: 2 }, armHide: 2, rules: ['Impact Hits (D6+1)', 'Swiftstride', 'Armoured Hide (2)'] }],
    [/boar chariot/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 5, w: 4, i: 2, a: 2 }, armHide: 1, rules: ['Impact Hits (D6+1)', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/wolf chariot/i, { tt: 'LCh', prof: { m: 9, ws: 3, s: 4, t: 4, w: 3, i: 3, a: 2 }, rules: ['Impact Hits (D6)', 'Swiftstride'] }],
    [/gorebeast chariot/i, { tt: 'HCh', prof: { m: 6, ws: 4, s: 5, t: 5, w: 4, i: 3, a: 3 }, armHide: 2, rules: ['Fear', 'Impact Hits (D6+1)', 'Armoured Hide (2)'] }],
    [/chosen chaos chariot|chaos chariot/i, { tt: 'HCh', prof: { m: 7, ws: 4, s: 5, t: 5, w: 4, i: 3, a: 2 }, armHide: 2, rules: ['Impact Hits (D6+1)', 'Swiftstride', 'Armoured Hide (2)'] }],
    [/skeleton chariot/i, { tt: 'LCh', prof: { m: 8, ws: 2, s: 4, t: 4, w: 3, i: 2, a: 2 }, rules: ['Impact Hits (D3+1)', 'Swiftstride', 'Undead', 'Fear'] }],
    [/burning chariot/i, { tt: 'HCh', prof: { m: 8, ws: 3, s: 4, t: 4, w: 4, i: 4, a: 2 }, rules: ['Fly (9)', 'Impact Hits (D3)', 'Swiftstride', 'Daemonic'] }],
    [/exalted seeker chariot|seeker chariot/i, { tt: 'HCh', prof: { m: 10, ws: 4, s: 5, t: 4, w: 5, i: 5, a: 3 }, rules: ['Impact Hits (D6+1)', 'Swiftstride', 'Daemonic'] }],
    [/lion chariot/i, { tt: 'HCh', prof: { m: 8, ws: 5, s: 5, t: 4, w: 4, i: 5, a: 2 }, rules: ['Fear', 'Impact Hits (D6+1)', 'Swiftstride'] }],
    [/tiranoc chariot/i, { tt: 'LCh', prof: { m: 9, ws: 3, s: 4, t: 4, w: 3, i: 4, a: 2 }, rules: ['Impact Hits (D6)', 'Swiftstride'] }],
    [/lothern skycutter/i, { tt: 'HCh', prof: { m: 9, ws: 4, s: 4, t: 4, w: 4, i: 4, a: 2 }, rules: ['Fly (9)', 'Impact Hits (D3)', 'Swiftstride'] }],
    [/tuskgor chariot/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 4, w: 4, i: 3, a: 2 }, rules: ['Impact Hits (D6+1)', 'Swiftstride'] }],
    [/scourgerunner chariot/i, { tt: 'LCh', prof: { m: 9, ws: 4, s: 4, t: 4, w: 3, i: 4, a: 2 }, rules: ['Impact Hits (D3+1)', 'Swiftstride'] }],

    // --- Infantry Character Platform Mounts ---
    [/shieldbearers/i, { tt: 'HI', prof: { m: 3, ws: 5, s: 4, i: 2, a: 2 }, bonusW: 3, armHide: 2, rules: ['Armoured Hide (2)'] }],
    [/oathstone/i, { tt: 'RI', prof: { m: 0, ws: 0, s: 0, i: 0, a: 0 }, bonusW: 0, rules: ['Magic Resistance (-1)'] }],

    // --- Standard Cavalry Mounts (LCa / HCa) ---
    [/dark steed/i, { tt: 'LCa', prof: { m: 9, ws: 3, s: 3, i: 4, a: 1 }, rules: ['Swiftstride'] }],
    [/unicorn/i, { tt: 'MCa', prof: { m: 10, ws: 5, s: 4, i: 5, a: 2 }, bonusW: 1, rules: ['Swiftstride', 'Fear', 'Magical Attacks', 'Magic Resistance (-1)'] }],
    [/great stag/i, { tt: 'MCa', prof: { m: 9, ws: 5, s: 5, i: 5, a: 2 }, bonusW: 1, rules: ['Swiftstride', 'Fear', 'Impact Hits (D3)', 'Armoured Hide (1)'] }],
    [/warhawk/i, { tt: 'MCa', prof: { m: 1, ws: 4, s: 4, i: 4, a: 2 }, bonusW: 1, rules: ['Fly (10)', 'Swiftstride', 'Fear'] }],
    [/terradon/i, { tt: 'MCa', prof: { m: 2, ws: 3, s: 4, i: 3, a: 1 }, bonusW: 1, rules: ['Fly (9)', 'Swiftstride', 'Fear'] }],
    [/ripperdactyl/i, { tt: 'MCa', prof: { m: 2, ws: 4, s: 4, i: 3, a: 3 }, bonusW: 1, rules: ['Fly (9)', 'Swiftstride', 'Fear', 'Frenzy', 'Armour Bane (1)'] }],
    [/daemonic mount/i, { tt: 'MCa', prof: { m: 8, ws: 4, s: 5, i: 3, a: 2 }, bonusW: 1, armHide: 1, rules: ['Fear', 'Swiftstride', 'Armoured Hide (1)', 'Magical Attacks'] }],
    [/gigantic spider/i, { tt: 'LCa', prof: { m: 7, ws: 3, s: 4, i: 4, a: 2 }, rules: ['Swiftstride', 'Poisoned Attacks', 'Move Through Cover'] }],
    [/giant cave squig/i, { tt: 'MCa', prof: { m: 6, ws: 4, s: 5, i: 3, a: 3 }, bonusW: 1, rules: ['Fear', 'Random Movement', 'Armour Bane (1)'] }],
    [/chompa/i, { tt: 'HCa', prof: { m: 7, ws: 4, s: 5, i: 3, a: 2 }, armHide: 1, rules: ['Fear', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/flamespyre phoenix/i, { tt: 'MCr', prof: { m: 2, ws: 5, s: 5, t: 5, w: 5, i: 4, a: 4 }, bonusW: 5, rules: ['Fly (9)', 'Large Target', 'Fear', 'Stomp Attacks (2)', 'Swiftstride', 'Flaming Attacks', 'Ward (5+)'] }],
    [/frostheart phoenix/i, { tt: 'MCr', prof: { m: 2, ws: 6, s: 6, t: 6, w: 5, i: 3, a: 4 }, bonusW: 5, armHide: 2, rules: ['Fly (9)', 'Large Target', 'Fear', 'Stomp Attacks (2)', 'Swiftstride', 'Armoured Hide (2)', 'Blizzard Aura'] }],
    [/hippogryph/i, { tt: 'MCr', prof: { m: 8, ws: 4, s: 5, t: 5, w: 4, i: 4, a: 4 }, bonusW: 4, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/lammasu/i, { tt: 'MCr', prof: { m: 6, ws: 3, s: 5, t: 5, w: 4, i: 2, a: 3 }, bonusW: 4, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Swiftstride', 'Magic Resistance (-2)', 'Armoured Hide (1)'] }],
    [/abyssal terror/i, { tt: 'MCr', prof: { m: 6, ws: 4, s: 5, t: 5, w: 4, i: 3, a: 3 }, bonusW: 4, armHide: 1, rules: ['Fly (9)', 'Large Target', 'Terror', 'Stomp Attacks (D3)', 'Swiftstride', 'Poisoned Attacks', 'Undead', 'Armoured Hide (1)'] }],
    [/razorgor chariot/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 5, w: 4, i: 2, a: 3 }, armHide: 1, rules: ['Fear', 'Impact Hits (D6+1)', 'Swiftstride', 'Armoured Hide (1)'] }],
    [/chariot of tzeentch/i, { tt: 'HCh', prof: { m: 8, ws: 3, s: 4, t: 4, w: 4, i: 4, a: 2 }, rules: ['Fly (9)', 'Impact Hits (D3)', 'Swiftstride', 'Daemonic', 'Magical Attacks'] }],
    [/mortis engine/i, { tt: 'HCh', prof: { m: 6, ws: 3, s: 5, t: 5, w: 5, i: 2, a: 4 }, rules: ['Fly (6)', 'Large Target', 'Impact Hits (D6)', 'Terror', 'Regeneration (5+)', 'Undead', 'Ethereal'] }],
    [/screaming bell/i, { tt: 'HCh', prof: { m: 5, ws: 3, s: 5, t: 5, w: 5, i: 3, a: 3 }, armHide: 2, rules: ['Large Target', 'Impact Hits (D6)', 'Terror', 'Stubborn', 'Armoured Hide (2)', 'Ward (5+)'] }],
    [/plague furnace/i, { tt: 'HCh', prof: { m: 5, ws: 3, s: 5, t: 5, w: 5, i: 3, a: 3 }, armHide: 2, rules: ['Large Target', 'Impact Hits (D6)', 'Terror', 'Frenzy', 'Stubborn', 'Armoured Hide (2)', 'Ward (5+)'] }],
    [/war altar of sigmar/i, { tt: 'HCh', prof: { m: 7, ws: 3, s: 5, t: 5, w: 5, i: 3, a: 2 }, armHide: 2, rules: ['Large Target', 'Impact Hits (D6)', 'Stubborn', 'Armoured Hide (2)', 'Ward (4+)'] }],
    [/on foot \(palanquin\)|palanquin/i, { tt: 'MCr', prof: { m: 4, ws: 3, s: 4, t: 4, w: 3, i: 2, a: 4 }, bonusW: 3, rules: ['Fear', 'Poisoned Attacks', 'Armoured Hide (1)'] }],
    [/cold one/i, { tt: 'HCa', prof: { m: 7, ws: 3, s: 4, i: 2, a: 1 }, armHide: 2, rules: ['Fear', 'Swiftstride', 'Armoured Hide (2)', 'Stupidity'] }],
    [/war boar/i, { tt: 'HCa', prof: { m: 7, ws: 3, s: 3, i: 3, a: 1 }, armHide: 1, rules: ['Swiftstride', 'Armoured Hide (1)'] }],
    [/barded nightmare/i, { tt: 'HCa', prof: { m: 7, ws: 3, s: 4, i: 3, a: 1 }, barding: true, rules: ['Swiftstride', 'Undead', 'Fear'] }],
    [/nightmare/i, { tt: 'HCa', prof: { m: 8, ws: 3, s: 4, i: 3, a: 1 }, rules: ['Swiftstride', 'Undead', 'Fear'] }],
    [/barded skeletal steed/i, { tt: 'HCa', prof: { m: 7, ws: 2, s: 3, i: 2, a: 1 }, barding: true, rules: ['Swiftstride', 'Undead', 'Fear'] }],
    [/skeletal steed/i, { tt: 'HCa', prof: { m: 8, ws: 2, s: 3, i: 2, a: 1 }, rules: ['Swiftstride', 'Undead', 'Fear'] }],
    [/barded elven steed/i, { tt: 'HCa', prof: { m: 8, ws: 3, s: 3, i: 4, a: 1 }, barding: true, rules: ['Swiftstride'] }],
    [/elven steed/i, { tt: 'LCa', prof: { m: 9, ws: 3, s: 3, i: 4, a: 1 }, rules: ['Swiftstride'] }],
    [/bretonnian warhorse/i, { tt: 'HCa', prof: { m: 8, ws: 3, s: 3, i: 3, a: 1 }, barding: true, rules: ['Swiftstride'] }],
    [/barded warhorse|cathayan warhorse/i, { tt: 'HCa', prof: { m: 7, ws: 3, s: 3, i: 3, a: 1 }, barding: true, rules: ['Swiftstride'] }],
    [/chaos steed/i, { tt: 'HCa', prof: { m: 7, ws: 3, s: 4, i: 3, a: 1 }, barding: true, rules: ['Swiftstride'] }],
    [/warhorse|cathayan horse/i, { tt: 'LCa', prof: { m: 8, ws: 3, s: 3, i: 3, a: 1 }, rules: ['Swiftstride'] }],
    [/steed of slaanesh/i, { tt: 'LCa', prof: { m: 10, ws: 3, s: 3, i: 5, a: 1 }, rules: ['Swiftstride', 'Daemonic'] }],
    [/giant wolf|wolf/i, { tt: 'LCa', prof: { m: 9, ws: 3, s: 3, i: 3, a: 1 }, rules: ['Swiftstride'] }],
  ];

  const clean = (s) => String(s || '').replace(/\s*\{.*?\}/g, '').trim();

  function lookup(name) {
    for (const [re, def] of DB) {
      if (re.test(name)) return def;
    }
    return null;
  }

  function resolve(mountEntry) {
    if (!mountEntry || /^on foot$/i.test(mountEntry[0])) return null;
    const rawName = mountEntry[0];
    const cName = clean(rawName);
    const db = lookup(rawName) || lookup(cName) || {};
    const rawProf = (mountEntry[3] && mountEntry[3][0]) || {};
    const tt = mountEntry[4] || db.tt || 'HCa';

    const mergedProf = { name: cName };
    for (const k of ['m', 'ws', 'bs', 's', 't', 'w', 'i', 'a', 'ld']) {
      const v = rawProf[k] != null ? rawProf[k] : (db.prof && db.prof[k] != null ? db.prof[k] : null);
      mergedProf[k] = v;
    }

    const rules = [];
    if (typeof mountEntry[2] === 'string' && mountEntry[2].trim()) {
      for (const part of mountEntry[2].split(',')) {
        const s = part.trim();
        if (s && !rules.includes(s)) rules.push(s);
      }
    }
    for (const r of db.rules || []) {
      if (!rules.some((x) => x.toLowerCase().split('(')[0].trim() === r.toLowerCase().split('(')[0].trim())) {
        rules.push(r);
      }
    }
    const barding = !!(db.barding || /barded|bretonnian warhorse/i.test(rawName));
    const isChariot = tt === 'HCh' || tt === 'LCh';
    const isMonster = tt === 'Be' || tt === 'MCr';
    const bonusW = isChariot
      ? (mergedProf.w || 0)
      : (db.bonusW != null ? db.bonusW : (isMonster ? (mergedProf.w || 0) : 0));

    return {
      name: rawName,
      cleanName: cName,
      tt,
      prof: mergedProf,
      bonusW,
      rules,
      barding,
      armHide: db.armHide || 0,
      isChariot,
      isMonster,
    };
  }

  // Compute the effective combined statline & traits for a mounted character (TOW 1.5 split profile)
  function combine(riderProf, riderKit, mountInfo) {
    if (!riderProf || !mountInfo) return null;
    const mp = mountInfo.prof || {};
    const m = mp.m != null && mp.m > 0 ? mp.m : riderProf.m;
    const flyR = mountInfo.rules.find((r) => /^Fly \(/i.test(r));
    const fly = flyR ? +(flyR.match(/(\d+)/) || [0, 0])[1] : 0;

    // Split profile Toughness: higher of rider or mount when mount supplies T
    const t = (mp.t != null && mp.t > 0) ? Math.max(riderProf.t || 0, mp.t) : (riderProf.t || 0);
    // Split profile Wounds: additive for chariots, +bonusW for behemoths / MCr / MCa / Shieldbearers
    const w = (riderProf.w || 1) + (mountInfo.bonusW || 0);

    // Strict TOW 1.5 armour save:
    // - Ridden Monsters (Be/MCr) and Chariots (LCh/HCh) choose the BETTER of rider armour vs mount armour (NO stacking).
    // - Cavalry / Monstrous Cavalry / Infantry add barding & Armoured Hide normally.
    // - Universal TOW 1.5 maximum armour save cap is 2+.
    let riderAv = riderKit ? (riderKit.armour != null ? riderKit.armour : 7) : 7;
    if (riderKit && riderKit.shield) riderAv -= 1;
    let av;
    if (mountInfo.isChariot || mountInfo.isMonster) {
      const mountAv = mountInfo.armHide ? (7 - mountInfo.armHide) : 7;
      av = Math.min(riderAv, mountAv);
    } else {
      av = riderAv;
      if (mountInfo.barding || (riderKit && riderKit.barding)) av -= 1;
      if (mountInfo.armHide) av -= mountInfo.armHide;
    }
    const save = Math.max(2, av);

    const us = (mountInfo.isMonster || mountInfo.isChariot) ? w : (mountInfo.tt === 'MCa' ? 3 : 2);
    return {
      m: fly ? `${m} (Fly ${fly})` : m,
      mNum: fly || m,
      ws: riderProf.ws,
      bs: riderProf.bs,
      s: riderProf.s,
      t,
      w,
      i: riderProf.i,
      a: riderProf.a,
      ld: riderProf.ld,
      save,
      us,
      tt: mountInfo.tt,
      rules: mountInfo.rules,
      mountS: mp.s,
      mountA: mp.a,
      mountI: mp.i,
      mountWS: mp.ws,
    };
  }

  return { resolve, combine, lookup, clean };
})();
