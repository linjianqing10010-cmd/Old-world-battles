// ===== Online Multiplayer Engine (Firebase Firestore + Built-in Local 2-Tab Mode) =====
// Supports:
//  - Guest display name + secret browser token (zero sign-up friction)
//  - Public Lobby browser + Private Invite Room Codes (OWB-XXXX)
//  - Quick Active mode (3-5 min turns, alternating deploy, 20s live charge/dispel prompt, AI takeover/forfeit)
//  - Long Async mode (12h turns, simultaneous secret deploy, auto-resolved opponent saves/reactions, Claim Victory)
//  - "What Happened Last Turn" summary + Replay Highlights + In-Room Chat
//  - Unified "Active Games" hub showing BOTH Online games AND multiple vs-PC saved battles

const MP = (() => {
  const ROOMS_KEY = 'owb_mp_rooms_v1';
  const UID_KEY = 'owb_mp_uid';
  const NAME_KEY = 'owb_mp_name';
  const MY_ROOMS_KEY = 'owb_mp_myrooms';
  const CFG = () => window.OWB_MP_CONFIG || { firebase: null, quickTurnMinutes: 4, quickReactionSeconds: 20, longTurnHours: 12 };

  // --- Guest identity (persisted in localStorage) ---
  function getUid() {
    let u = localStorage.getItem(UID_KEY);
    if (!u) {
      u = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(UID_KEY, u); } catch (e) {}
    }
    return u;
  }
  function getName() { return localStorage.getItem(NAME_KEY) || ''; }
  function setName(n) { try { localStorage.setItem(NAME_KEY, String(n || '').trim().slice(0, 22)); } catch (e) {} }
  function getMyRooms() { try { return JSON.parse(localStorage.getItem(MY_ROOMS_KEY) || '[]') || []; } catch (e) { return []; } }
  function trackRoom(code) {
    const s = new Set(getMyRooms());
    s.add(code);
    try { localStorage.setItem(MY_ROOMS_KEY, JSON.stringify([...s].slice(-20))); } catch (e) {}
  }
  function untrackRoom(code) {
    const arr = getMyRooms().filter((c) => c !== code);
    try { localStorage.setItem(MY_ROOMS_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = 'OWB-';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  // --- Transport Layer: Firebase Firestore (when configured) OR Local 2-Tab BroadcastChannel ---
  let fbDb = null, fbPromise = null;
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('owb_mp_v1') : null;
  const listeners = new Map(); // code -> Set<fn>

  function isFirebaseConfigured() {
    const c = CFG().firebase;
    return !!(c && c.apiKey && c.projectId);
  }
  function loadScript(src) {
    return new Promise((res, rej) => {
      const el = document.createElement('script');
      el.src = src; el.onload = res; el.onerror = rej;
      document.head.appendChild(el);
    });
  }
  async function ensureDb() {
    if (!isFirebaseConfigured()) return null;
    if (fbDb) return fbDb;
    if (!fbPromise) {
      fbPromise = (async () => {
        if (!window.firebase) {
          await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
          await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');
        }
        if (!firebase.apps.length) firebase.initializeApp(CFG().firebase);
        fbDb = firebase.firestore();
        return fbDb;
      })().catch((e) => { fbPromise = null; console.warn('Firebase init failed, using Local 2-Tab mode:', e); return null; });
    }
    return fbPromise;
  }

  function localReadAll() {
    try { return JSON.parse(localStorage.getItem(ROOMS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function localWriteAll(obj) {
    try { localStorage.setItem(ROOMS_KEY, JSON.stringify(obj)); } catch (e) {}
  }
  function notifyLocal(code, room) {
    if (bc) try { bc.postMessage({ type: 'room', code }); } catch (e) {}
    const set = listeners.get(code);
    if (set) set.forEach((fn) => fn(room));
  }
  if (bc) {
    bc.onmessage = (ev) => {
      if (ev.data && ev.data.type === 'room' && ev.data.code) {
        const room = localReadAll()[ev.data.code] || null;
        const set = listeners.get(ev.data.code);
        if (set) set.forEach((fn) => fn(room));
        if (uiOpen) renderLobby();
      }
    };
  }
  window.addEventListener('storage', (ev) => {
    if (ev.key === ROOMS_KEY) {
      const all = localReadAll();
      for (const [code, set] of listeners.entries()) set.forEach((fn) => fn(all[code] || null));
      if (uiOpen) renderLobby();
    }
  });

  const Store = {
    async get(code) {
      const db = await ensureDb();
      if (db) {
        const snap = await db.collection('owb_rooms').doc(code).get();
        return snap.exists ? snap.data() : null;
      }
      return localReadAll()[code] || null;
    },
    async set(code, room) {
      room.updatedAt = Date.now();
      const db = await ensureDb();
      if (db) {
        await db.collection('owb_rooms').doc(code).set(room);
        return room;
      }
      const all = localReadAll();
      all[code] = room;
      localWriteAll(all);
      notifyLocal(code, room);
      return room;
    },
    async remove(code) {
      const db = await ensureDb();
      if (db) {
        try { await db.collection('owb_rooms').doc(code).delete(); } catch (e) {}
      }
      const all = localReadAll();
      if (all[code]) {
        delete all[code];
        localWriteAll(all);
      }
      notifyLocal(code, null);
    },
    async patch(code, partial) {
      const cur = (await this.get(code)) || {};
      const next = Object.assign({}, cur, partial, { updatedAt: Date.now() });
      return this.set(code, next);
    },
    async listPublic() {
      const cutoff = Date.now() - 30 * 60 * 1000; // auto-prune idle waiting rooms older than 30 min
      const db = await ensureDb();
      if (db) {
        const snap = await db.collection('owb_rooms').where('isPublic', '==', true).where('status', '==', 'waiting').limit(25).get();
        return snap.docs.map((d) => d.data()).filter((r) => (r.updatedAt || 0) >= cutoff).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
      const all = localReadAll();
      let pruned = false;
      for (const [k, r] of Object.entries(all)) {
        if (r && r.status === 'waiting' && !r.guest && (r.updatedAt || 0) < cutoff) { delete all[k]; pruned = true; }
      }
      if (pruned) localWriteAll(all);
      return Object.values(all).filter((r) => r && r.isPublic && r.status === 'waiting').sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    },
    async listMine() {
      const uid = getUid();
      const codes = getMyRooms();
      const out = [];
      for (const c of codes) {
        const r = await this.get(c);
        if (r && ((r.host && r.host.uid === uid) || (r.guest && r.guest.uid === uid))) out.push(r);
      }
      return out.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    },
    watch(code, fn) {
      let unsubFb = null;
      ensureDb().then((db) => {
        if (db) {
          unsubFb = db.collection('owb_rooms').doc(code).onSnapshot((snap) => {
            fn(snap.exists ? snap.data() : null);
          });
        }
      });
      if (!listeners.has(code)) listeners.set(code, new Set());
      listeners.get(code).add(fn);
      return () => {
        if (unsubFb) try { unsubFb(); } catch (e) {}
        const s = listeners.get(code);
        if (s) s.delete(fn);
      };
    },
  };

  // --- Active Online Session State ---
  const S = {
    roomCode: null,
    mySide: 0,       // 0 = Host, 1 = Guest
    room: null,
    unsub: null,
    timerId: 0,
    lastSeqSeen: -1,
    lastLogAtTurnStart: 0,
    reactWaiter: null,
    handlingReactId: null,
  };

  function isOnlineGame() { return !!(S.roomCode && S.room && S.room.status === 'playing'); }
  function mySide() { return S.mySide; }
  function turnDurationMs(mode, mins) {
    if (mode === 'quick') return (mins || CFG().quickTurnMinutes || 4) * 60 * 1000;
    return (CFG().longTurnHours || 12) * 3600 * 1000;
  }
  function fmtCountdown(ms) {
    if (ms <= 0) return '0:00';
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // --- Room Creation / Joining ---
  async function createRoom(opts) {
    const name = getName() || 'Commander';
    setName(name);
    const code = genCode();
    const uid = getUid();
    const mode = opts.mode === 'long' ? 'long' : 'quick';
    const quickMins = Math.max(3, Math.min(5, +(opts.quickMins || 4)));
    const pts = +(opts.pts || 2000);
    const strict = opts.strict !== false;
    const room = {
      code,
      status: 'waiting', // waiting | deploy | playing | finished
      isPublic: !!opts.isPublic,
      mode,              // quick | long
      quickMins,
      pts,
      strict,
      deployStyle: mode === 'long' ? 'secret' : 'alternating',
      host: { uid, name, armyKey: opts.armyKey || 'empire', style: opts.style || 'offensive', customList: opts.customList || null, ready: false, secretDeploy: null, timeouts: 0 },
      guest: null,
      activeSide: 0,
      turnSeq: 0,
      deadline: null,
      stateJson: null,
      lastTurnSummary: null,
      pendingReaction: null,
      chat: [{ by: 'System', text: `Room ${code} created (${mode === 'quick' ? `Quick ${quickMins}m` : 'Long 12h'}, ${pts} pts, ${strict ? 'Strict TOW 1.5' : 'Free Play'}).`, t: Date.now() }],
      winnerSide: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await Store.set(code, room);
    trackRoom(code);
    openRoom(code);
    return room;
  }

  async function joinRoom(codeRaw) {
    const code = String(codeRaw || '').trim().toUpperCase();
    if (!code) { toast('Enter an invite code first (e.g. OWB-4829)'); return null; }
    const room = await Store.get(code);
    if (!room) { toast(`Room ${code} not found`); return null; }
    const uid = getUid();
    const name = getName() || 'Commander';
    setName(name);
    if (room.host && room.host.uid === uid) {
      trackRoom(code);
      openRoom(code);
      return room;
    }
    if (room.guest && room.guest.uid === uid) {
      trackRoom(code);
      openRoom(code);
      return room;
    }
    if (room.guest) { toast('This room already has 2 players'); return null; }
    room.guest = { uid, name, armyKey: 'orcs', style: 'offensive', customList: null, ready: false, secretDeploy: null, timeouts: 0 };
    room.chat = (room.chat || []).concat({ by: 'System', text: `${name} joined the room!`, t: Date.now() }).slice(-40);
    await Store.set(code, room);
    trackRoom(code);
    openRoom(code);
    return room;
  }

  function compilePlayerList(pSlot, pts) {
    if (pSlot.customList && pSlot.customList.army && Array.isArray(pSlot.customList.units)) {
      return pSlot.customList;
    }
    if (typeof ARCHETYPES !== 'undefined') {
      return ARCHETYPES.generate(pSlot.armyKey || 'empire', pts, pSlot.style || 'offensive');
    }
    return READY_LISTS[pSlot.armyKey || 'empire'];
  }

  // --- Launch Battle from Waiting Room ---
  async function startOnlineBattle(room) {
    const L0 = compilePlayerList(room.host, room.pts);
    const L1 = compilePlayerList(room.guest, room.pts);
    READY_LISTS.mp_0 = L0;
    READY_LISTS.mp_1 = L1;

    // Host builds the initial game state so both players share the EXACT same map seed & unit UIDs!
    if (S.mySide === 0 && room.status === 'waiting') {
      const modeDeploy = room.mode === 'long' ? 'auto' : 'manual';
      newGame('mp_0', 'mp_1', 0, modeDeploy, room.host.style || 'offensive');
      ensureMap();
      G.sides[0].name = `${room.host.name} (${L0.name.split(' — ')[0]})`;
      G.sides[1].name = `${room.guest.name} (${L1.name.split(' — ')[0]})`;
      G.sides[0].human = true;
      G.sides[1].human = true;
      G.maxRounds = (typeof ARCHETYPES !== 'undefined' && ARCHETYPES.ROUNDS[room.pts]) || 6;
      G.phase = 'deploy';
      G.sub = room.mode === 'long' ? 'secret' : 'manual';
      G.active = 0;
      const packed = packGame('step');
      const nextStatus = room.mode === 'long' ? 'deploy' : 'playing';
      await Store.patch(room.code, {
        status: nextStatus,
        activeSide: 0,
        turnSeq: 1,
        deadline: Date.now() + turnDurationMs(room.mode, room.quickMins),
        stateJson: packed,
        hostList: L0,
        guestList: L1,
        chat: (room.chat || []).concat({ by: 'System', text: room.mode === 'long' ? 'Simultaneous secret deployment started! Arrange your army and tap Lock Deployment.' : 'Alternating deployment started! Host places first.', t: Date.now() }).slice(-40),
      });
    }
  }

  // --- Enter / Sync Local Canvas to Room State ---
  async function enterRoomBattle(room) {
    if (!room || !room.stateJson) return;
    if (room.hostList) READY_LISTS.mp_0 = room.hostList;
    if (room.guestList) READY_LISTS.mp_1 = room.guestList;
    S.room = room;
    S.mySide = room.host && room.host.uid === getUid() ? 0 : 1;
    S.lastSeqSeen = room.turnSeq || 0;
    closeSheets();
    const sv = JSON.parse(room.stateJson);
    if (sv.customLists) for (const [k, v] of Object.entries(sv.customLists)) READY_LISTS[k] = v;
    sndInit(); TUT.on = false;
    await loading(['mp_0', 'mp_1'], 'Joining online battlefield…');
    Object.assign(G, { level: 1, vort: [] }, sv.g, {
      reserve: sv.g.reserve || [[], []], wiped: [], support: sv.g.support || [], curse: sv.g.curse || [],
      tried: sv.g.tried || [], striker: null, hitM: false, over: false, logLines: sv.g.logLines || [],
    });
    for (const u of [...G.units, ...G.reserve.flat()]) {
      u.troop = TROOP[u.tt]; reprofile(u);
      if (u.kitStr) Object.assign(u.kit, parseKit(u.kitStr));
      fxCalc(u);
    }
    G.sides[0].human = true;
    G.sides[1].human = true;
    UI.playerSide = S.mySide;
    Object.assign(UI, { placing: null, sel: null, mp: null, decls: [], spell: null, busy: false, duel: null, history: [], ghost: null, plan: [], marchTested: {}, endSfx: 0 });
    enter();
    show3D();
    updateTimerPill();
    S.lastLogAtTurnStart = (G.logLines || []).length;

    // Show "What Happened Last Turn" summary if it just became our turn!
    if (room.status === 'playing' && room.activeSide === S.mySide && room.lastTurnSummary && room.lastTurnSummary.bySide !== S.mySide) {
      showCatchUpModal(room.lastTurnSummary);
    }

    if (room.status === 'deploy' && room.mode === 'long') {
      // Simultaneous secret deployment: hide enemy units until both lock in!
      G.phase = 'deploy'; G.deployMode = 'auto'; G.sub = 'secret';
      toast('Arrange your units in your 12″ zone, then tap Lock Secret Deployment');
    } else if (room.status === 'playing' && G.phase !== 'deploy') {
      if (G.active === S.mySide) {
        if (G.sub === 'start' || !G.sub) await beginTurn();
      } else {
        toast(`Waiting for ${otherPlayerName(room)}'s turn…`);
      }
    }
    renderPanel();
    draw();
  }

  function otherPlayerName(room) {
    if (!room) return 'Opponent';
    return S.mySide === 0 ? ((room.guest && room.guest.name) || 'Opponent') : ((room.host && room.host.name) || 'Host');
  }

  // --- Secret Deployment Lock-In (12h Long Game) ---
  async function lockSecretDeploy() {
    if (!S.room || S.room.mode !== 'long') return;
    const myUnits = G.units.filter((u) => u.side === S.mySide).map((u) => ({ uid: u.uid, p: u.p, a: u.a, files: u.files }));
    const field = S.mySide === 0 ? 'host' : 'guest';
    const cur = await Store.get(S.roomCode);
    if (!cur) return;
    cur[field].secretDeploy = myUnits;
    const bothReady = !!(cur.host && cur.host.secretDeploy && cur.guest && cur.guest.secretDeploy);
    if (bothReady) {
      // Merge both secret deployments onto the shared board and start Round 1!
      const sv = JSON.parse(cur.stateJson);
      const applyPos = (arr) => {
        for (const m of arr) {
          const u = sv.g.units.find((x) => x.uid === m.uid);
          if (u) { u.p = m.p; u.a = m.a; u.files = m.files; }
        }
      };
      applyPos(cur.host.secretDeploy);
      applyPos(cur.guest.secretDeploy);
      sv.g.phase = 'strategy'; sv.g.sub = 'start'; sv.g.round = 1; sv.g.active = 0; sv.g.first = 0;
      cur.stateJson = JSON.stringify(sv);
      cur.status = 'playing';
      cur.activeSide = 0;
      cur.turnSeq = (cur.turnSeq || 1) + 1;
      cur.deadline = Date.now() + turnDurationMs(cur.mode, cur.quickMins);
      cur.chat = (cur.chat || []).concat({ by: 'System', text: 'Both armies deployed in secret — battle begins! Round 1.', t: Date.now() }).slice(-40);
      await Store.set(cur.code, cur);
      toast('Both armies locked! Revealing battlefield…');
    } else {
      cur.chat = (cur.chat || []).concat({ by: 'System', text: `${cur[field].name} locked secret deployment.`, t: Date.now() }).slice(-40);
      await Store.set(cur.code, cur);
      toast('Deployment locked! Waiting for your opponent to lock theirs.');
    }
  }

  // --- Push Turn State at End of Active Turn (or Alternating Deploy Step) ---
  async function commitTurnToRoom(nextActiveSide) {
    if (!S.roomCode || !S.room) return;
    const cur = await Store.get(S.roomCode);
    if (!cur) return;
    const newLogs = (G.logLines || []).slice(S.lastLogAtTurnStart).slice(-28);
    const summary = {
      bySide: S.mySide,
      byName: S.mySide === 0 ? cur.host.name : cur.guest.name,
      round: G.round,
      lines: newLogs,
      t: Date.now(),
    };
    const packed = packGame('turn');
    await Store.patch(S.roomCode, {
      status: G.over ? 'finished' : 'playing',
      activeSide: nextActiveSide,
      turnSeq: (cur.turnSeq || 0) + 1,
      deadline: Date.now() + turnDurationMs(cur.mode, cur.quickMins),
      stateJson: packed,
      lastTurnSummary: summary,
      pendingReaction: null,
    });
    S.lastSeqSeen = (cur.turnSeq || 0) + 1;
    toast(`Turn sent to ${otherPlayerName(cur)}!`);
  }

  // --- Quick Mode (3-5 min) Live 20s Charge Reaction / Dispel Prompt ---
  async function requestLiveReaction(kind, payload) {
    // In Long (12h) mode or non-Quick games, auto-resolve immediately with smart AI/standing orders
    if (!isOnlineGame() || !S.room || S.room.mode !== 'quick') return null;
    const reqId = 'rx_' + Date.now().toString(36);
    const sec = CFG().quickReactionSeconds || 20;
    const expiresAt = Date.now() + sec * 1000;
    const desc = kind === 'reaction'
      ? `${nm(payload.charger)} charges your ${nm(payload.target)} (${fmt(payload.dist)} away)!`
      : `Enemy casts ${payload.spell && payload.spell.name} (total ${payload.result}). Dispel?`;
    const opts = kind === 'reaction'
      ? (payload.options || ['hold']).map((k) => [k.toUpperCase(), k])
      : [['Wizard Dispel', 'wizard'], ['Fated Dispel', 'fated'], ['Let it happen', 'none']].filter((x) => x[1] === 'none' || (x[1] === 'wizard' && payload.dispellers && payload.dispellers.length) || (x[1] === 'fated' && payload.fated));

    await Store.patch(S.roomCode, {
      pendingReaction: { id: reqId, forSide: 1 - S.mySide, kind, desc, opts, expiresAt, answer: null },
    });
    toast(`Waiting up to ${sec}s for opponent reaction…`);

    return new Promise((resolve) => {
      const checkInterval = setInterval(async () => {
        const r = await Store.get(S.roomCode);
        const rx = r && r.pendingReaction;
        if (rx && rx.id === reqId && rx.answer != null) {
          clearInterval(checkInterval);
          await Store.patch(S.roomCode, { pendingReaction: null });
          resolve(rx.answer);
        } else if (Date.now() >= expiresAt) {
          clearInterval(checkInterval);
          await Store.patch(S.roomCode, { pendingReaction: null });
          toast('Opponent timed out on reaction — auto-resolving.');
          resolve(null); // caller falls back to autoDecide
        }
      }, 450);
    });
  }

  async function maybeShowIncomingReaction(room) {
    const rx = room && room.pendingReaction;
    if (!rx || rx.forSide !== S.mySide || rx.answer != null || rx.id === S.handlingReactId) return;
    const left = Math.max(1, Math.ceil((rx.expiresAt - Date.now()) / 1000));
    if (left <= 0) return;
    S.handlingReactId = rx.id;
    const pick = await modal(`Live Reaction (${left}s)`, rx.desc, rx.opts);
    await Store.patch(room.code, { pendingReaction: { ...rx, answer: pick } });
  }

  // --- "What Happened Last Turn" Catch-Up + Replay Highlights Modal ---
  function showCatchUpModal(summary) {
    if (!summary || !summary.lines || !summary.lines.length) return;
    const preview = summary.lines.slice(0, 10).map((l) => `<li>${String(l.t || l).replace(/</g, '&lt;')}</li>`).join('');
    modal(
      `What Happened Last Turn (${summary.byName})`,
      `<div style="max-height:240px;overflow:auto;text-align:left;font-size:12px;line-height:1.45"><ul style="margin:0 0 8px 16px;padding:0">${preview}</ul></div>`,
      [['Start My Turn', 'go'], ['Open Full Battle Log', 'log']]
    ).then((v) => { if (v === 'log') sheet('log'); });
  }

  // --- Turn Timer HUD Pill & Timeout / Claim Victory Handling ---
  function updateTimerPill() {
    let pill = document.getElementById('mpTimerPill');
    if (!S.room || (S.room.status !== 'playing' && S.room.status !== 'deploy')) {
      if (pill) pill.remove();
      return;
    }
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'mpTimerPill';
      pill.className = 'mp-pill';
      document.body.appendChild(pill);
    }
    const left = (S.room.deadline || 0) - Date.now();
    const myTurn = S.room.status === 'deploy' ? true : S.room.activeSide === S.mySide;
    const modeTag = S.room.mode === 'quick' ? `Quick ${S.room.quickMins}m` : 'Long 12h';
    const expired = left <= 0;
    pill.innerHTML = `<span><b>${S.room.code}</b> · ${modeTag} · ${myTurn ? '<b style="color:#9ef0ad">Your Turn</b>' : `${otherPlayerName(S.room)}'s Turn`} · ⏱ ${fmtCountdown(left)}</span>`
      + (S.room.status === 'deploy' && S.room.mode === 'long' ? ` <button class="b2" id="mpLockDep" style="padding:2px 8px;font-size:11px">Lock Secret Deploy</button>` : '')
      + (!myTurn && expired && S.room.mode === 'long' ? ` <button class="b2" id="mpClaimWin" style="padding:2px 8px;font-size:11px;color:#ffd08a">Claim Victory (12h expired)</button>` : '')
      + ` <button class="b2" id="mpOpenChat" style="padding:2px 7px;font-size:11px">Room</button>`;
    const lockB = pill.querySelector('#mpLockDep');
    if (lockB) lockB.onclick = lockSecretDeploy;
    const claimB = pill.querySelector('#mpClaimWin');
    if (claimB) claimB.onclick = claimVictory;
    const chatB = pill.querySelector('#mpOpenChat');
    if (chatB) chatB.onclick = () => openLobby(S.roomCode);
  }

  async function claimVictory() {
    if (!S.room) return;
    await Store.patch(S.roomCode, { status: 'finished', winnerSide: S.mySide, chat: (S.room.chat || []).concat({ by: 'System', text: `${getName() || 'Player'} claimed victory due to opponent 12h timeout!`, t: Date.now() }) });
    G.over = true; G.phase = 'over';
    toast('Victory claimed!');
    renderPanel();
  }

  async function cancelOrLeaveRoom(code) {
    const room = await Store.get(code);
    const uid = getUid();
    untrackRoom(code);
    if (S.roomCode === code) {
      if (S.unsub) { S.unsub(); S.unsub = null; }
      S.roomCode = null;
      S.room = null;
      updateTimerPill();
    }
    if (viewRoomCode === code) viewRoomCode = null;
    if (!room) {
      if (uiOpen) renderLobby();
      if (G.phase === 'start') home();
      return;
    }
    const isHost = room.host && room.host.uid === uid;
    if (room.status === 'waiting' && !isHost && room.guest && room.guest.uid === uid) {
      // Guest left a waiting room -> free the guest seat cleanly
      room.guest = null;
      room.chat = (room.chat || []).concat({ by: 'System', text: `${getName() || 'Guest'} left the room.`, t: Date.now() }).slice(-40);
      await Store.set(code, room);
      toast(`Left room ${code}`);
    } else {
      // Host cancelled waiting room OR player cancelled/closed game -> delete room completely so it won't stack up!
      await Store.remove(code);
      toast(`Room ${code} cancelled and removed`);
    }
    if (uiOpen) renderLobby();
    if (G.phase === 'start') home();
  }

  // --- Watch Room Live ---
  function openRoom(code) {
    if (S.unsub) { S.unsub(); S.unsub = null; }
    S.roomCode = code;
    S.unsub = Store.watch(code, (room) => {
      if (!room) {
        // Room was cancelled/deleted by the other player!
        untrackRoom(code);
        if (S.roomCode === code) {
          if (S.unsub) { S.unsub(); S.unsub = null; }
          S.roomCode = null; S.room = null;
          updateTimerPill();
        }
        if (viewRoomCode === code) viewRoomCode = null;
        toast(`Room ${code} was cancelled`);
        if (uiOpen) renderLobby();
        return;
      }
      const prevSeq = S.lastSeqSeen;
      S.room = room;
      S.mySide = room.host && room.host.uid === getUid() ? 0 : 1;
      if (uiOpen) renderRoomDetail(room);
      updateTimerPill();
      maybeShowIncomingReaction(room);
      // If battle just started or a new turn arrived while we're watching
      if ((room.status === 'playing' || room.status === 'deploy') && (room.turnSeq || 0) > prevSeq) {
        if (G.phase === 'start' || room.activeSide === S.mySide || room.status === 'deploy') {
          enterRoomBattle(room);
        }
      }
    });
    if (!S.timerId) S.timerId = setInterval(updateTimerPill, 1000);
    openLobby(code);
  }

  // --- UI: Online Multiplayer Lobby & Multi-Save "Active Games" Hub ---
  let uiOpen = false, uiTab = 'lobby', viewRoomCode = null;
  function closeSheets() { uiOpen = false; const s = document.getElementById('mpSheet'); if (s) s.classList.remove('show'); }

  function openLobby(roomCodeToShow) {
    uiOpen = true;
    viewRoomCode = roomCodeToShow || null;
    if (!viewRoomCode) uiTab = 'lobby';
    const s = document.getElementById('mpSheet');
    if (s) s.classList.add('show');
    renderLobby();
  }

  function openContinueHub() {
    uiOpen = true;
    viewRoomCode = null;
    uiTab = 'active';
    const s = document.getElementById('mpSheet');
    if (s) s.classList.add('show');
    renderLobby();
  }

  async function renderLobby() {
    const body = document.getElementById('mpBody');
    if (!body) return;
    if (viewRoomCode) {
      const r = await Store.get(viewRoomCode);
      if (r) return renderRoomDetail(r);
      viewRoomCode = null;
    }
    const modeLabel = isFirebaseConfigured()
      ? '<span style="color:#7ef09a">● Live Online (Firebase Firestore)</span>'
      : '<span style="color:#f5c76b">● Local 2-Tab Mode</span> <small class="muted">(open a 2nd tab to test · see MULTIPLAYER_SETUP.md for GitHub + Firebase)</small>';

    const pubRooms = await Store.listPublic();
    const myOnline = await Store.listMine();
    const myPc = typeof SAVES !== 'undefined' ? SAVES.readAll() : [];

    body.innerHTML = `
      <div class="mp-top">
        <div class="mp-status">${modeLabel}</div>
        <div class="mp-name-row">
          <label>Your Name <input id="mpNameIn" type="text" maxlength="22" placeholder="Enter commander name…" value="${escHtml(getName())}"></label>
        </div>
        <div class="mp-tabs">
          <button type="button" class="${uiTab === 'active' ? 'on' : ''}" data-mptab="active">Active Games (${myOnline.length + myPc.length})</button>
          <button type="button" class="${uiTab === 'lobby' ? 'on' : ''}" data-mptab="lobby">Online Lobby (${pubRooms.length})</button>
          <button type="button" class="${uiTab === 'create' ? 'on' : ''}" data-mptab="create">+ Create Room</button>
        </div>
      </div>
      <div id="mpTabBody"></div>`;

    const nameIn = body.querySelector('#mpNameIn');
    nameIn.onchange = () => { setName(nameIn.value); toast(`Name saved: ${getName() || 'Commander'}`); };
    body.querySelectorAll('[data-mptab]').forEach((b) => { b.onclick = () => { uiTab = b.dataset.mptab; renderLobby(); }; });

    const tb = body.querySelector('#mpTabBody');
    if (uiTab === 'active') {
      const onlineHtml = myOnline.length ? myOnline.map((r) => {
        const mine = r.host && r.host.uid === getUid() ? 0 : 1;
        const turnMine = r.status === 'playing' && r.activeSide === mine;
        const opp = mine === 0 ? ((r.guest && r.guest.name) || 'Waiting for opponent…') : r.host.name;
        const tLeft = r.deadline ? fmtCountdown(r.deadline - Date.now()) : '—';
        return `<div class="mp-card ${turnMine ? 'my-turn' : ''}">
          <div><b>${r.code}</b> · vs ${escHtml(opp)} <span class="mp-badge">${r.mode === 'quick' ? `Quick ${r.quickMins}m` : 'Long 12h'}</span> <span class="mp-badge">${r.pts} pts</span>
          <div class="muted small">${r.status === 'waiting' ? 'In Waiting Room' : r.status === 'deploy' ? 'Secret Deployment' : turnMine ? '★ YOUR TURN' : 'Opponent Turn'} · ⏱ ${tLeft}</div></div>
          <div class="mp-card-acts"><button type="button" class="b2" data-openroom="${r.code}">Open</button><button type="button" class="b2" data-droproom="${r.code}">✕</button></div>
        </div>`;
      }).join('') : '<p class="muted small">No active online games yet. Create a room or join the lobby!</p>';

      const pcHtml = myPc.length ? myPc.map((sv) => `<div class="mp-card">
        <div><b>${escHtml(sv.me)}</b> vs <b>${escHtml(sv.foe)}</b> <span class="mp-badge">${sv.pts} pts</span>
        <div class="muted small">${sv.phase === 'deploy' ? 'Deployment' : `Round ${sv.round}`} · ${agoText(sv.t)}</div></div>
        <div class="mp-card-acts"><button type="button" class="b2 cta" data-resumepc="${sv.id}">Continue</button><button type="button" class="b2" data-delpc="${sv.id}">✕</button></div>
      </div>`).join('') : '<p class="muted small">No saved vs. Computer battles yet.</p>';

      tb.innerHTML = `<h4>Online Multiplayer Games</h4>${onlineHtml}<h4 style="margin-top:14px">vs. Computer Battles (Multiple Saves)</h4>${pcHtml}`;
      tb.querySelectorAll('[data-openroom]').forEach((b) => { b.onclick = () => openRoom(b.dataset.openroom); });
      tb.querySelectorAll('[data-droproom]').forEach((b) => { b.onclick = () => cancelOrLeaveRoom(b.dataset.droproom); });
      tb.querySelectorAll('[data-resumepc]').forEach((b) => {
        b.onclick = () => {
          const rec = SAVES.get(b.dataset.resumepc);
          if (!rec) return;
          SAVES.setActive(rec.slotId);
          closeSheets();
          resume(rec);
        };
      });
      tb.querySelectorAll('[data-delpc]').forEach((b) => { b.onclick = () => { SAVES.remove(b.dataset.delpc); renderLobby(); home(); }; });
    } else if (uiTab === 'lobby') {
      tb.innerHTML = `
        <div class="mp-join-bar">
          <input id="mpCodeIn" type="text" maxlength="10" placeholder="Enter Invite Code (e.g. OWB-4829)">
          <button type="button" class="b2 cta" id="mpJoinBtn">Join by Code</button>
        </div>
        <h4>Open Public Rooms</h4>
        ${pubRooms.length ? pubRooms.map((r) => `<div class="mp-card">
          <div><b>${escHtml(r.host.name)}</b>'s Room (<b>${r.code}</b>) <span class="mp-badge">${r.mode === 'quick' ? `Quick ${r.quickMins}m` : 'Long 12h'}</span> <span class="mp-badge">${r.pts} pts</span> <span class="mp-badge">${r.strict ? 'TOW 1.5' : 'Free Play'}</span></div>
          <button type="button" class="b2 cta" data-join="${r.code}">Join</button>
        </div>`).join('') : '<p class="muted small">No open public rooms right now. Click <b>+ Create Room</b> to start one!</p>'}`;
      tb.querySelector('#mpJoinBtn').onclick = () => joinRoom(tb.querySelector('#mpCodeIn').value);
      tb.querySelectorAll('[data-join]').forEach((b) => { b.onclick = () => joinRoom(b.dataset.join); });
    } else if (uiTab === 'create') {
      const keys = (typeof ORDER !== 'undefined' ? ORDER : Object.keys(READY_LISTS)).filter((k) => READY_LISTS[k] && !/_[ts]$/.test(k));
      tb.innerHTML = `
        <div class="mp-form">
          <label>Room Visibility<select id="crVis"><option value="1">Public (appears in Online Lobby)</option><option value="0">Private (Invite Code only)</option></select></label>
          <label>Game Pace<select id="crMode"><option value="quick">Quick Active (3–5 min turns · Alternating deploy · 20s live reactions)</option><option value="long">Long Async (12h turns · Secret simultaneous deploy · Auto saves/reactions)</option></select></label>
          <label>Quick Turn Timer<select id="crMins"><option value="3">3 minutes</option><option value="4" selected>4 minutes</option><option value="5">5 minutes</option></select></label>
          <label>Battle Size<select id="crPts">${[500, 750, 1000, 1500, 2000, 2500, 3000].map((n) => `<option value="${n}" ${n === 2000 ? 'selected' : ''}>${n.toLocaleString()} pts</option>`).join('')}</select></label>
          <label>Rules Mode<select id="crStrict"><option value="1">Strict TOW 1.5 Composition Rules</option><option value="0">Free Play (Ignore Rules)</option></select></label>
          <label>Your Starting Army<select id="crArmy">${keys.map((k) => `<option value="${k}">${escHtml(shortA(k))}</option>`).join('')}</select></label>
          <button type="button" class="b2 cta" id="crGo" style="margin-top:8px">Create Online Room</button>
        </div>`;
      tb.querySelector('#crGo').onclick = () => createRoom({
        isPublic: tb.querySelector('#crVis').value === '1',
        mode: tb.querySelector('#crMode').value,
        quickMins: +tb.querySelector('#crMins').value,
        pts: +tb.querySelector('#crPts').value,
        strict: tb.querySelector('#crStrict').value === '1',
        armyKey: tb.querySelector('#crArmy').value,
      });
    }
  }

  function renderRoomDetail(room) {
    const body = document.getElementById('mpBody');
    if (!body) return;
    const uid = getUid();
    const isHost = room.host && room.host.uid === uid;
    const mySlot = isHost ? room.host : room.guest;
    const keys = (typeof ORDER !== 'undefined' ? ORDER : Object.keys(READY_LISTS)).filter((k) => READY_LISTS[k] && !/_[ts]$/.test(k));
    const bothJoined = !!(room.host && room.guest);
    const bothReady = bothJoined && room.host.ready && room.guest.ready;

    body.innerHTML = `
      <div class="mp-room-hdr">
        <button type="button" class="b2" id="mpBackLobby">← Back</button>
        <div><b>Room ${room.code}</b> <span class="mp-badge">${room.mode === 'quick' ? `Quick ${room.quickMins}m` : 'Long 12h'}</span> <span class="mp-badge">${room.pts} pts</span> <span class="mp-badge">${room.strict ? 'Strict TOW 1.5' : 'Free Play'}</span></div>
        <div class="mp-card-acts">
          <button type="button" class="b2" id="mpCopyCode">Copy Code</button>
          <button type="button" class="b2" id="mpCancelRoom" style="color:#ff9e92">${isHost || room.status !== 'waiting' ? 'Cancel Room' : 'Leave Room'}</button>
        </div>
      </div>
      <div class="mp-slots">
        <div class="mp-card"><b>Host: ${escHtml(room.host.name)}</b> · ${escHtml(shortA(room.host.armyKey))} (${room.host.style}) ${room.host.ready ? '<span style="color:#7ef09a">✓ Ready</span>' : '<span class="muted">Picking…</span>'}</div>
        <div class="mp-card">${room.guest ? `<b>Guest: ${escHtml(room.guest.name)}</b> · ${escHtml(shortA(room.guest.armyKey))} (${room.guest.style}) ${room.guest.ready ? '<span style="color:#7ef09a">✓ Ready</span>' : '<span class="muted">Picking…</span>'}` : '<span class="muted">Waiting for opponent to join using code <b>' + room.code + '</b>…</span>'}</div>
      </div>
      ${mySlot && room.status === 'waiting' ? `<div class="mp-form" style="margin-top:8px">
        <label>Your Faction<select id="rmArmy">${keys.map((k) => `<option value="${k}" ${k === mySlot.armyKey ? 'selected' : ''}>${escHtml(shortA(k))}</option>`).join('')}</select></label>
        <label>Playstyle<select id="rmStyle"><option value="offensive" ${mySlot.style === 'offensive' ? 'selected' : ''}>Attack</option><option value="defensive" ${mySlot.style === 'defensive' ? 'selected' : ''}>Defend</option><option value="shooting" ${mySlot.style === 'shooting' ? 'selected' : ''}>Gun line</option></select></label>
        <div class="row" style="gap:8px;margin-top:6px">
          <button type="button" class="b2 ${mySlot.ready ? 'on' : 'cta'}" id="rmReady">${mySlot.ready ? '✓ Ready (Click to Edit)' : 'Ready Up'}</button>
          ${isHost && bothReady ? `<button type="button" class="b2 cta" id="rmStart">Start Online Battle!</button>` : ''}
        </div>
      </div>` : (room.status === 'playing' || room.status === 'deploy' ? `<button type="button" class="b2 cta" id="rmEnter" style="width:100%;margin:8px 0">Enter Battlefield</button>` : '')}
      <div class="mp-chat">
        <div class="mp-chat-log">${(room.chat || []).map((c) => `<div><b>${escHtml(c.by)}:</b> ${escHtml(c.text)}</div>`).join('')}</div>
        <div class="mp-join-bar" style="margin-top:6px">
          <input id="mpChatIn" type="text" maxlength="140" placeholder="Send a message…">
          <button type="button" class="b2" id="mpChatSend">Send</button>
        </div>
      </div>`;

    body.querySelector('#mpBackLobby').onclick = () => { viewRoomCode = null; renderLobby(); };
    body.querySelector('#mpCopyCode').onclick = () => { try { navigator.clipboard.writeText(room.code); toast(`Copied ${room.code}!`); } catch (e) { toast(`Invite code: ${room.code}`); } };
    body.querySelector('#mpCancelRoom').onclick = () => cancelOrLeaveRoom(room.code);
    const rmArmy = body.querySelector('#rmArmy');
    const rmStyle = body.querySelector('#rmStyle');
    const rmReady = body.querySelector('#rmReady');
    if (rmArmy) rmArmy.onchange = async () => { const f = isHost ? 'host' : 'guest'; const c = await Store.get(room.code); c[f].armyKey = rmArmy.value; c[f].ready = false; await Store.set(room.code, c); };
    if (rmStyle) rmStyle.onchange = async () => { const f = isHost ? 'host' : 'guest'; const c = await Store.get(room.code); c[f].style = rmStyle.value; c[f].ready = false; await Store.set(room.code, c); };
    if (rmReady) rmReady.onclick = async () => { const f = isHost ? 'host' : 'guest'; const c = await Store.get(room.code); c[f].ready = !c[f].ready; await Store.set(room.code, c); };
    const rmStart = body.querySelector('#rmStart');
    if (rmStart) rmStart.onclick = () => startOnlineBattle(room);
    const rmEnter = body.querySelector('#rmEnter');
    if (rmEnter) rmEnter.onclick = () => enterRoomBattle(room);
    const sendChat = async () => {
      const inp = body.querySelector('#mpChatIn');
      const txt = inp.value.trim(); if (!txt) return;
      inp.value = '';
      const c = await Store.get(room.code);
      c.chat = (c.chat || []).concat({ by: getName() || (isHost ? 'Host' : 'Guest'), text: txt, t: Date.now() }).slice(-40);
      await Store.set(room.code, c);
    };
    body.querySelector('#mpChatSend').onclick = sendChat;
    body.querySelector('#mpChatIn').onkeydown = (e) => { if (e.key === 'Enter') sendChat(); };
  }

  function escHtml(s) { return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
  function agoText(ts) {
    const m = Math.max(1, Math.round((Date.now() - (ts || Date.now())) / 60000));
    return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
  }

  // Auto-remove empty solo waiting rooms if the host closes or leaves the tab
  window.addEventListener('beforeunload', () => {
    if (S.roomCode && S.room && S.room.status === 'waiting' && !S.room.guest && S.room.host && S.room.host.uid === getUid()) {
      untrackRoom(S.roomCode);
      const all = localReadAll();
      if (all[S.roomCode]) { delete all[S.roomCode]; localWriteAll(all); }
      if (fbDb) try { fbDb.collection('owb_rooms').doc(S.roomCode).delete(); } catch (e) {}
    }
  });

  return {
    getUid, getName, setName, isFirebaseConfigured, isOnlineGame, mySide,
    createRoom, joinRoom, cancelOrLeaveRoom, openLobby, openContinueHub, closeSheets,
    commitTurnToRoom, requestLiveReaction, lockSecretDeploy, updateTimerPill,
    Store,
  };
})();
