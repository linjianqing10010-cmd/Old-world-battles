// ===== Sound: recorded weapons, voices, horns, drums and music from the open-source game 0 A.D. (Wildfire Games, CC BY-SA 3.0), mixed live =====
const SNDMAP = {fx:{steel:[[0.304,0.291],[0.6951,0.95],[1.7451,0.38],[2.2255,0.354],[2.6794,0.307],[3.086,0.694]],swing:[[3.8799,0.711],[4.691,0.657],[5.4476,0.656],[6.2034,0.8],[7.1034,0.548],[7.7515,0.571],[8.4221,0.579]],shield:[[9.101,0.258],[9.4588,0.393],[9.9513,0.33],[10.3818,0.102],[10.5838,0.09],[10.7737,0.088]],flesh:[[10.9616,0.281],[11.3427,0.174],[11.617,0.2],[11.9166,0.469],[12.4851,0.665]],bow:[[13.2503,0.45],[13.8003,0.45],[14.3503,0.45]],fly:[[14.9003,0.213],[15.2137,0.266],[15.5795,0.28]],arrow:[[15.9592,0.144],[16.2035,0.144],[16.4477,0.121],[16.6691,0.233],[17.0024,0.31]],gun:[[17.4127,0.877],[18.3896,0.877],[19.3666,0.877]],cry:[[20.3435,0.431],[20.8744,0.362],[21.3366,0.499],[21.9356,0.865],[22.9006,0.691],[23.692,0.226],[24.0178,0.891],[25.0089,0.358],[25.4667,1.5],[27.0667,1.348],[28.5147,0.781]],roar:[[29.3955,1.441],[30.9368,1.8],[32.8368,2.5],[35.4368,0.72]],horse:[[36.2566,0.76],[37.1166,1.364],[38.5805,1.451]],horn:[[40.1312,3.467],[43.6979,1.101]],win:[[44.8994,2.29]],lose:[[47.2893,2.142]],boom:[[49.5316,3.0]],thunder:[[52.6316,4.2]]},bed:{din:[0.604,11.0],march:[12.264,6.0],run:[18.924,5.2],gallop:[24.784,5.0],wind:[30.444,20.0],drum1:[0.604,40.46],drum2:[0.604,40.55]}};
const SND = { ctx: null, master: null, amb: null, fx: null, mode: 'all', unl: 0, fxB: null, bedB: null, drumB: null, sh: {}, drum: 0 };
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const sndGet = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); });
function sndDecode(ab) { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = SND.ctx || new O(1, 4410, 44100); return new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); }
// every file starts with a short click at 0.1 s, so the pieces are found exactly, whatever the decoder adds in front
function sndMark(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate >> 1); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .3) return i / b.sampleRate - .1; return 0; }
let sndP = null;
function sndLoad() { // the files are fetched before the first tap, so the first sound is ready at once
  return sndP || (sndP = (async () => { const one = async (k, f) => { const b = await sndDecode(await sndGet(f)); SND.sh[k] = sndMark(b); SND[k] = b; }; await one('fxB', 'snd/fx.mp3'); await one('bedB', 'snd/bed.mp3'); })().catch((e) => { console.warn('sound', e); SND.err = String(e); sndP = null; }));
}
let drumP = null; function drumLoad() { if (SND.mode !== 'all' || drumP) return; const k = Math.random() < .5 ? 'drum1' : 'drum2'; drumP = sndGet(`snd/${k}.mp3`).then(sndDecode).then((b) => { SND.sh.drumB = sndMark(b); SND.drumB = b; SND.drumK = k; if (SND.scene === 'war') music('war'); }).catch((e) => { console.warn(e); drumP = null; }); }
function sndInit() { // must run inside a finished tap: phones only allow sound from there
  if (SND.mode === 'off') return;
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {} // heard even with the ring switch on silent
  if (!SND.ctx) {
    try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e2) { SND.err = 'no audio'; return; } }
    const c = SND.ctx, G_ = (to, v) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .002; lim.release.value = .18; lim.connect(c.destination);
    SND.master = G_(lim, 1); SND.fx = G_(SND.master, .9); SND.bed = G_(SND.fx, 1); SND.amb = G_(SND.master, 0); SND.vox = G_(SND.master, 1.25);
    const len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; SND.noiseBuf = b;
    c.onstatechange = () => { if (c.state === 'running') { SND.unl = 1; applySoundMode(); } else SND.unl = 0; };
  }
  const c = SND.ctx; if (c.state !== 'running') { try { const p = c.resume(); p && p.catch && p.catch(() => {}); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {} } else SND.unl = 1;
  if (IOS) { if (!SND.hush) { const h = SND.hush = new Audio('snd/hush.mp3'); h.loop = true; h.setAttribute('playsinline', ''); h.setAttribute('x-webkit-airplay', 'deny'); h.preload = 'auto'; } if (SND.hush.paused) SND.hush.play().catch(() => {}); }
  sndLoad(); musicPlay();
}
for (const n of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(n, () => { if (SND.mode === 'off') return; if (!SND.unl || !SND.ctx || SND.ctx.state !== 'running' || (IOS && SND.hush && SND.hush.paused) || (MUS.want && MUS.blocked)) sndInit(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { const c = SND.ctx; if (!c) return; if (document.hidden) { for (const a of [MUS.el, SND.hush]) if (a) a.pause(); c.suspend().catch(() => {}); } else if (SND.mode !== 'off') { SND.unl = 0; c.resume().catch(() => {}); if (SND.hush) SND.hush.play().catch(() => {}); musicPlay(); } });

// ----- music: calm pieces come from a player element, the war drums are mixed in while men are fighting -----
const MUS = { el: null, want: '', cur: '', blocked: false, vol: false, turn: Math.floor(Math.random() * 3) };
{ const t = document.createElement('audio'); t.volume = .5; MUS.vol = t.volume < .9; }
function musicPlay() {
  const on = SND.mode === 'all' && MUS.want && !(typeof TUT !== 'undefined' && TUT.on && !MUS.vol) && !(SND.scene === 'war' && !MUS.vol); if (!on) { if (MUS.el && !MUS.el.paused) MUS.el.pause(); return; }
  if (!MUS.el) { const a = MUS.el = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.onended = () => { if (MUS.want === 'calm') { MUS.turn++; MUS.cur = ''; setTimeout(musicPlay, 6000); } }; }
  const a = MUS.el, f = MUS.want === 'menu' ? 'menu' : 'calm' + (1 + MUS.turn % 3); if (MUS.cur !== f) { MUS.cur = f; a.src = `snd/${f}.mp3`; a.loop = f === 'menu'; if (MUS.vol) a.volume = 0; }
  if (a.paused) { const p = a.play(); if (p) p.then(() => { MUS.blocked = false; }).catch((e) => { if (e && e.name === 'NotAllowedError') MUS.blocked = true; }); } musicVol();
}
let musT = 0; function musicVol() { if (!MUS.vol || !MUS.el) return; clearInterval(musT); musT = setInterval(() => { const a = MUS.el, g = SND.mode !== 'all' ? 0 : (SND.scene === 'war' ? .12 : MUS.want === 'menu' ? .8 : .62) * (SND.talk ? .3 : 1), d = g - a.volume; if (Math.abs(d) < .02) { a.volume = clamp(g, 0, 1); clearInterval(musT); } else a.volume = clamp(a.volume + clamp(d, -.03, .03), 0, 1); }, 50); }
function music(scene) { // '', 'menu', 'calm' or 'war'
  SND.scene = scene; if (scene !== 'war') MUS.want = scene; else if (!MUS.want || MUS.want === 'menu') MUS.want = 'calm'; const c = SND.ctx;
  if (scene === 'war') { drumLoad(); if (c && c.state === 'running' && SND.drumB && !SND.drumS && SND.mode === 'all') { const [at, len] = SNDMAP.bed[SND.drumK], s = SND.drumS = c.createBufferSource(), sh = SND.sh.drumB; s.buffer = SND.drumB; s.loop = true; s.loopStart = at + sh; s.loopEnd = at + sh + len; const g = SND.drumG = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.62, c.currentTime, .25); s.connect(g); g.connect(SND.amb); s.start(0, at + sh); } }
  else if (SND.drumS && c) { const s = SND.drumS, g = SND.drumG; SND.drumS = null; g.gain.setTargetAtTime(0, c.currentTime, .8); setTimeout(() => { try { s.stop(); g.disconnect(); } catch (e) {} }, 4500); }
  if (c) musicPlay();
}
function applySoundMode() { const c = SND.ctx; if (!c) return; const t = c.currentTime, m = SND.mode; SND.amb.gain.setTargetAtTime(m === 'all' ? 1 : 0, t, .15); SND.fx.gain.setTargetAtTime(m === 'off' ? 0 : .9, t, .05); SND.vox.gain.setTargetAtTime(m === 'off' ? 0 : 1.25, t, .05); if (m === 'off') { for (const a of [MUS.el, SND.hush]) if (a) a.pause(); for (const k in BEDS) bed(k, 0); try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {} } else { if (m !== 'all' && SND.drumS) music(SND.scene === 'war' ? 'calm' : SND.scene); musicPlay(); } }

// ----- background: wind, marching, running, hooves and the din of a fight; the 3D view says how loud each should be -----
const BEDS = {};
function bed(k, v) {
  const c = SND.ctx; if (!c || !SND.bedB || c.state !== 'running') return; if (SND.mode === 'off') v = 0; let b = BEDS[k]; const t = c.currentTime;
  if (!b) { if (v < .01) return; const [at, len] = SNDMAP.bed[k], s = c.createBufferSource(), g = c.createGain(), sh = SND.sh.bedB; s.buffer = SND.bedB; s.loop = true; s.loopStart = at + sh; s.loopEnd = at + sh + len; g.gain.value = 0; s.connect(g); g.connect(SND.bed); s.start(0, at + sh + Math.random() * len * .9); b = BEDS[k] = { s, g, v: 0, z: 0 }; }
  if (Math.abs(b.v - v) > .012) { b.g.gain.setTargetAtTime(v, t, v > b.v ? .1 : .3); b.v = v; } if (v >= .01) b.z = t; else if (t - b.z > 4) { try { b.s.stop(); b.g.disconnect(); } catch (e) {} delete BEDS[k]; }
}

// ----- single sounds -----
let voices = 0; const lastPick = {}, lastAt = {};
function snd(group, { v = 1, pan = 0, r = 0, t = 0, only = null, gap = 0 } = {}) {
  const c = SND.ctx; if (!c || c.state !== 'running' || !SND.fxB || SND.mode === 'off' || voices > 26 || v < .02) return; const L = SNDMAP.fx[group]; if (!L) return; const now = c.currentTime + t; if (gap && now - (lastAt[group] || -9) < gap) return; lastAt[group] = now;
  let k = only ? only[Math.random() * only.length | 0] : Math.random() * L.length | 0; if (!only && L.length > 1 && k === lastPick[group]) k = (k + 1) % L.length; lastPick[group] = k; const [at, len] = L[k], s = c.createBufferSource(), g = c.createGain(); s.buffer = SND.fxB; s.playbackRate.value = r || .93 + Math.random() * .14; g.gain.value = v; s.connect(g); let o = g; if (c.createStereoPanner && Math.abs(pan) > .04) { o = c.createStereoPanner(); o.pan.value = clamp(pan, -.85, .85); g.connect(o); } o.connect(SND.fx); voices++; s.onended = () => { voices--; o.disconnect(); }; s.start(now, at + SND.sh.fxB, len);
}
const rr = (a, b) => a + Math.random() * (b - a);
const hearAt = (o) => (o.x != null && V3.on && V3.hear ? V3.hear(o.x, o.z) : { v: .8, pan: 0 });
// who is screaming? men, orcs, rats, beasts and bones do not sound alike
const VOX = new Map(); function voiceOf(u) {
  if (!u) return ['cry', .92, 1.06, 1]; let q = VOX.get(u.name + u.army); if (q) return q; const n = (u.name || '').toLowerCase(), a = u.army || (G.sides[u.side] && READY_LISTS[G.sides[u.side].list] || {}).army || '';
  if (/skeleton|tomb|ushabti|grave guard|black knight|warsphinx|scorpion|swarm/.test(n) || a === 'tomb-kings') q = ['shield', 1.05, 1.5, .8, [3, 4, 5]]; else if (/zombie|ghoul|wight|hexwraith|vargheist|wolf|wolves/.test(n)) q = ['roar', 1.05, 1.35, .5, [0]]; else if (/goblin|gnoblar|snotling/.test(n)) q = ['cry', 1.28, 1.5, .8]; else if (/troll|giant|ogre|minotaur|kroxigor|bull|gut|stegadon|dragon|hydra|abomination|cygor|bloodthirster|sentinel|hellcannon|terrorgheist|phoenix|eagle|shaggoth|spawn|treem|treek|rat ogre|dread saurian|gnasher|mournfang|yhetee|sabre/.test(n) || a === 'ogre-kingdoms') q = ['roar', .72, .95, .9, [0, 1]]; else if (/orc/.test(a)) q = ['cry', .7, .84, 1]; else if (/skaven/.test(a)) q = Math.random() < .5 ? ['cry', 1.3, 1.6, .75] : ['roar', 1.1, 1.4, .7, [3]]; else if (/lizard/.test(a)) q = ['roar', 1.3, 1.7, .6, [0, 1]]; else if (/beast/.test(a)) q = ['cry', .68, .82, 1]; else if (/daemon/.test(a)) q = ['roar', .9, 1.25, .7, [0, 1, 2]]; else if (/dwar/.test(a)) q = ['cry', .82, .93, 1]; else if (/elf|elves|elven|sylvan/.test(a)) q = ['cry', 1.02, 1.14, .85]; else if (/chaos|warrior/.test(a)) q = ['cry', .78, .9, 1]; else q = ['cry', .92, 1.06, 1];
  VOX.set(u.name + u.army, q); return q;
}
const cryOf = (u, v, pan, t, gap = .07) => { const [g, a, b, k, only] = voiceOf(u); snd(g, { v: v * k, pan, r: rr(a, b), t, only: only || null, gap }); };
function noise(dest, { type = 'lowpass', f = 800, q = 1, gain = 0.3, a = 0.005, dur = 0.3, t = 0, f2 = null }) {
  const c = SND.ctx, s = c.createBufferSource(); s.buffer = SND.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); const t0 = c.currentTime + t; if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
function tone(dest, { f = 220, type = 'sine', gain = 0.2, a = 0.01, dur = 0.5, t = 0, f2 = null }) {
  const c = SND.ctx, o = c.createOscillator(), g = c.createGain(); const t0 = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
}
function SFX(kind, o = {}) {
  const c = SND.ctx; if (!c || c.state !== 'running' || SND.mode === 'off') return; const F = SND.fx, h = hearAt(o), v = h.v * (o.v || 1), pan = h.pan, acted = typeof ANIM !== 'undefined' && ANIM.on(), n = o.n || 1;
  switch (kind) {
    case 'dice': { const k = Math.min(9, 4 + (n >> 2)); for (let i = 0; i < k; i++) snd('shield', { v: rr(.16, .34), r: rr(1.7, 2.5), t: i * .055 + rr(0, .035), only: [3, 4, 5], pan: rr(-.3, .3) }); break; }
    case 'tap': snd('shield', { v: .16, r: 2.3, only: [5] }); break;
    // blows, one by one, called by the men who strike them
    case 'swing': snd('swing', { v: v * .5, pan, gap: .09 }); break;
    case 'hit': snd(Math.random() < .55 ? 'steel' : 'flesh', { v: v * .8, pan, gap: .035 }); if (Math.random() < .5) snd('swing', { v: v * .55, pan, gap: .1 }); break;
    case 'block': snd(Math.random() < .5 ? 'shield' : 'steel', { v: v * .85, pan, gap: .035 }); break;
    case 'stab': snd('flesh', { v: v, pan, gap: .05 }); if (Math.random() < .4) cryOf(o.u, v * .5, pan, .05, .25); break;
    case 'die': snd('flesh', { v: v * .8, pan, gap: .05 }); cryOf(o.u, v * .95, pan, .03, .09); if (o.horse && Math.random() < .5) snd('horse', { v: v * .6, pan, r: rr(.9, 1.05), gap: .5, t: .1 }); break;
    case 'crash': for (let i = 0; i < 6; i++) { snd('shield', { v: v * rr(.5, 1), pan: pan + rr(-.4, .4), r: rr(.75, 1.05), t: i * .045 }); snd('steel', { v: v * rr(.4, .8), pan: pan + rr(-.4, .4), t: i * .06 }); } snd('boom', { v: v * .55, pan, r: 1.25 }); for (let i = 0; i < 3; i++) cryOf(i % 2 ? o.u : o.t, v * .5, pan, .05 + i * .12, 0); if (o.horse) snd('horse', { v: v * .8, pan }); break;
    case 'warcry': for (let i = 0; i < 5; i++) cryOf(o.u, v * rr(.3, .55), pan + rr(-.3, .3), i * .09 + rr(0, .06), 0); if (o.horse) snd('horse', { v: v * .8, pan }); break;
    case 'cannon': snd('boom', { v: v, pan, r: rr(.78, .92) }); snd('gun', { v: v * .9, pan, r: rr(.5, .6) }); snd('thunder', { v: v * .4, pan, r: 1.3, t: .1 }); break;
    case 'explode': snd('boom', { v: v, pan, r: rr(.6, .72) }); snd('boom', { v: v * .8, pan, r: rr(1, 1.2), t: .09 }); snd('thunder', { v: v * .7, pan, t: .05 }); for (let i = 0; i < 6; i++) snd('shield', { v: v * rr(.3, .6), pan: pan + rr(-.4, .4), r: rr(.6, 1.1), t: .15 + i * .09 }); break;
    case 'thud': snd('boom', { v: v * .8, pan, r: rr(1.15, 1.35), gap: .06 }); snd('shield', { v: v * .9, pan, r: rr(.42, .55), gap: .06 }); break;
    case 'sling': snd('bow', { v: v, pan, r: rr(.42, .5) }); snd('swing', { v: v, pan, r: rr(.5, .6), t: .04 }); snd('shield', { v: v * .8, pan, r: .6, t: .12 }); break;
    case 'bolt': snd('bow', { v: v * .95, pan, r: rr(.58, .7), gap: .04 }); snd('fly', { v: v * .8, pan, r: rr(.7, .85), t: .05, gap: .05 }); break;
    case 'warp': snd('thunder', { v: v, pan, r: 1.25 }); snd('boom', { v: v * .7, pan, r: 1.1 }); noise(F, { type: 'bandpass', f: 3200, f2: 700, q: 2, gain: .22 * v, a: .01, dur: .5 }); break;
    case 'flame': noise(F, { type: 'lowpass', f: 700, f2: 2600, q: .7, gain: .5 * v, a: .12, dur: 1.3 }); snd('boom', { v: v * .5, pan, r: .8 }); break;
    case 'scream': snd('roar', { v: v, pan, r: rr(1.5, 1.75), only: [1, 2] }); tone(F, { f: 1500, f2: 380, type: 'sawtooth', gain: .05 * v, a: .08, dur: 1.3 }); tone(F, { f: 1130, f2: 300, type: 'sawtooth', gain: .04 * v, a: .1, dur: 1.4, t: .06 }); break;
    case 'beast': cryOf(o.u, v, pan, 0, .5); break;
    case 'gun': snd('gun', { v: v * .85, pan, r: rr(.86, 1.12), gap: .03 }); break;
    case 'bow': snd('bow', { v: v * .7, pan, gap: .03 }); snd('fly', { v: v * .5, pan, r: rr(1, 1.3), t: .05, gap: .05 }); break;
    case 'arrow': snd('arrow', { v: v * .8, pan, gap: .03 }); break;
    case 'cheer': for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) snd('shield', { v: v * rr(.35, .7), pan: pan + rr(-.4, .4), r: rr(.85, 1.1), t: i * .42 + rr(0, .05) }); cryOf(o.u, v * .5, pan, .1, 0); cryOf(o.u, v * .5, pan, .5, 0); break;
    // the same events without animations
    case 'clash': if (acted) break; for (let i = 0; i < 4; i++) { snd('steel', { v: rr(.4, .8), t: i * .11 + rr(0, .05), pan: rr(-.5, .5) }); snd('shield', { v: rr(.3, .7), t: i * .13 + rr(0, .06), pan: rr(-.5, .5) }); } break;
    case 'hurt': if (acted) break; snd('flesh', { v: .8 }); cryOf(o.u, .7, 0, .05, .1); break;
    case 'volley': if (acted) break; for (let i = 0; i < Math.min(7, n); i++) snd(o.gun ? 'gun' : 'bow', { v: rr(.4, .75), t: rr(0, .4), pan: rr(-.5, .5) }); break;
    case 'flee': for (let i = 0; i < 4; i++) cryOf(o.u, v * rr(.35, .6), pan + rr(-.3, .3), i * .16, 0); break;
    case 'horn': snd('horn', { v: .8, only: [0], r: o.foe ? .8 : 1 }); break;
    case 'alarm': snd('horn', { v: .7, only: [1] }); break;
    case 'win': snd('win', { v: 1, r: 1 }); break;
    case 'lose': snd('lose', { v: 1, r: 1 }); break;
    case 'gather': noise(F, { type: 'bandpass', f: 500, f2: 3800, q: 3, gain: .16 * v, a: .7, dur: 1.3 }); [220, 277, 330].forEach((f, i) => tone(F, { f, f2: f * 2, type: 'sine', gain: .07 * v, a: .6, dur: 1.4, t: i * .05 })); break;
    case 'spell': [523, 659, 784, 1046].forEach((f, i) => tone(F, { f, f2: f * 1.5, type: 'sine', gain: .13, a: .06, dur: 1.1, t: i * .07 })); noise(F, { type: 'highpass', f: 4000, gain: .10, a: .25, dur: 1 }); break;
    case 'spellhit': if (o.good) { [392, 523, 659, 784].forEach((f, i) => tone(F, { f, type: 'triangle', gain: .10 * v, a: .02, dur: 1.2, t: i * .09 })); } else { snd('boom', { v: v * .95, pan, r: rr(.95, 1.15) }); if (Math.random() < .5) snd('thunder', { v: v * .6, pan }); } break;
    case 'fizzle': tone(F, { f: 420, f2: 80, type: 'sawtooth', gain: .09, dur: .6 }); noise(F, { f: 1200, f2: 200, gain: .16, dur: .5 }); break;
  }
}
function soundTest() { SND.mode = SND.mode === 'off' ? 'all' : SND.mode; sndInit(); const go = () => { applySoundMode(); snd('horn', { v: .9, only: [0], r: 1 }); for (let i = 0; i < 6; i++) { snd('steel', { v: .8, t: 1.6 + i * .16, pan: i % 2 ? .6 : -.6 }); snd('shield', { v: .7, t: 1.65 + i * .19 }); } }; const t0 = Date.now(); return new Promise((ok) => { const f = () => { if (SND.ctx && SND.ctx.state === 'running' && SND.fxB) { go(); ok(true); } else if (SND.err || Date.now() - t0 > 9000) ok(false); else setTimeout(f, 120); }; f(); }); }

// ----- the guide's voice: short clips, played one after another through the same mixer -----
const CLIPS = new Map(); const clipGet = (u) => { let p = CLIPS.get(u); if (!p) { p = sndGet(u).then(sndDecode).catch(() => null); CLIPS.set(u, p); if (CLIPS.size > 90) CLIPS.delete(CLIPS.keys().next().value); } return p; };
const TALK = { s: null, id: 0, res: null, stop() { this.id++; if (this.s) { try { this.s.onended = null; this.s.stop(); } catch (e) {} this.s = null; } if (this.res) { const r = this.res; this.res = null; r(); } SND.talk = 0; musicVol(); } };
async function talk(urls, onEach) { // resolves true when everything was said, false when something else interrupted
  TALK.stop(); const id = TALK.id, c = SND.ctx; if (!c || SND.mode === 'off') return true; SND.talk = 1; musicVol(); urls.slice(0, 4).forEach(clipGet);
  for (let i = 0; i < urls.length; i++) { if (urls[i + 3]) clipGet(urls[i + 3]); const b = await clipGet(urls[i]); if (TALK.id !== id) return false; if (!b || c.state !== 'running') continue; await new Promise((ok) => { TALK.res = ok; const s = TALK.s = c.createBufferSource(); s.buffer = b; s.connect(SND.vox); s.onended = () => { if (TALK.res === ok) TALK.res = null; ok(); }; s.start(); setTimeout(() => { if (TALK.res === ok) { TALK.res = null; ok(); } }, b.duration * 1000 + 400); }); if (TALK.id !== id) return false; }
  SND.talk = 0; TALK.s = null; TALK.res = null; musicVol(); return true;
}
const SMODES = [['all', '🔊'], ['fx', '🔉'], ['off', '🔇']];
setTimeout(() => { if (SND.mode !== 'off') sndLoad(); }, 1200);

// ===== Training battle narration (spoken with the "Heart" voice, pre-recorded) =====
var NARR = {
  intro: "Welcome to the training battle. You command a small army of about five hundred points against the computer, and the game lasts four rounds. At every step I'll tell you what to do and why. Use the buttons at the bottom of the screen to move on.",
  deploy: "First, deployment. Your army is already set up in the light strip at the bottom: fighters in the middle, cavalry on the flank, and shooters where they can see. Tap a unit to read about it. When you're ready, tap Deployment done, and roll a die to see who goes first.",
  magic: "This is the strategy phase, when wizards cast spells. Your wizard's unit is glowing green. Tap it, choose a spell, then cast. You roll two dice and add half the wizard's level. If the total reaches the spell's number, it works, unless the enemy manages to dispel it.",
  magic2: "Magic first. Tap your green wizard to cast a spell, or tap Done with magic to move on.",
  charge: "The movement phase starts with charges. Charging is how you get into combat, and the unit that charges strikes first and hits harder. Tap one of your green units. Enemies it can reach glow orange. Tap one to see the distance, then declare the charge. If nothing is green, nothing can reach yet, so just tap Charges done.",
  charge2: "Charges first. Any green unit can reach an enemy this turn. Declare a charge, or tap Charges done.",
  move: "Now move the rest of your army. Tap a green unit, then tap where you want it to go, or drag the yellow handle. The aim is to get your fighters close enough to charge next turn, while your shooters stay where they can see targets. Confirm each move, then tap End movement.",
  move2: "Move your green units into position, then tap End movement.",
  shoot: "Shooting phase. Units with guns or bows can fire at enemies that are in range and in front of them. Tap your green shooters, and their targets glow blue. Tap a target and shoot. You roll to hit, then to wound, and then the enemy rolls armour saves. Every model you remove now makes the coming fight easier.",
  shoot2: "Shooting. Tap a green shooter, pick a blue target, and fire. Then tap End shooting.",
  combat: "Combat phase. Units that are touching now fight. Models strike in initiative order. Afterwards each side adds up its score: wounds caused, plus extra ranks, banners, and attacking a flank. The side with the lower score takes a break test, and may run away. Tap Fight combats.",
  combat2: "Combat. Tap Fight combats, and roll your dice when asked.",
  nocombat: "No units are fighting this turn. Tap End turn to let the computer play.",
  enemy: "Now it's the computer's turn. Watch what it does. If it charges one of your units, you choose how to react. If it casts a spell, you may try to dispel it.",
  dice: "This is the dice tray. Tap Roll to throw your dice. Green dice succeeded and gray dice failed. Then tap Continue.",
  react: "You're being charged! Hold keeps your unit steady, ready to fight. Stand and shoot fires at the chargers first, but with a penalty. Flee runs away, which can save the unit, but it may be caught.",
  end: "That's the end of the training battle. Victory points come from the enemy units you destroyed or sent fleeing. Well done! When you feel ready, try a full two thousand point battle.",
};
var TUT = { on: false, heard: new Set(), audio: null, queue: [], busy: false };
function narrate(key, once = false) {
  if (!TUT.on || !NARR[key]) return; if (once && TUT.heard.has(key)) return;
  // first time a phase comes up use the full explanation, afterwards the short reminder if there is one
  if (!once && TUT.heard.has(key) && NARR[key + '2']) key = key + '2';
  TUT.heard.add(key.replace(/2$/, '')); TUT.last = key; TUT.lastText = NARR[key];
  if (typeof renderPanel === 'function') renderPanel();
  // only the newest instruction matters: interrupt an old one (except the welcome) and keep at most one waiting
  if (TUT.busy && TUT.playing !== 'intro') { TALK.stop(); TUT.busy = false; }
  TUT.queue = [key]; playNext();
}
async function playNext() {
  if (TUT.busy || !TUT.queue.length) return; const key = TUT.queue.shift(); if (SND.mode === 'off') { TUT.queue = []; return; }
  TUT.busy = true; TUT.playing = key; const done = await talk([`audio/tut-${key}.mp3`]); if (done || !TUT.queue.length) { if (TUT.playing === key) TUT.busy = false; if (done) playNext(); }
}
function replayNarration() { if (!TUT.last) return; TALK.stop(); TUT.busy = false; TUT.queue = [TUT.last]; playNext(); }

// ===== Training battle: every dice roll explained in the Heart voice, stitched from recorded pieces =====
var DV = {
  // full explanation (first time each kind of roll appears) and short reminder (afterwards)
  full: {
    hitS: "Shooting: roll to hit. Each die is one shot. The number needed depends on the shooters' ballistic skill, and it gets harder at long range, after moving, or against cover. A one always misses. Every hit then rolls to wound.",
    hitC: "Combat: roll to hit. Each die is one attack. Compare the attacker's weapon skill with the defender's: the more skilled fighter needs a lower number. Fighters with higher initiative strike first, so they can kill enemies before those enemies strike back.",
    wound: "Roll to wound. Each hit rolls again. Compare the attacker's strength with the defender's toughness: strong weapons against weak bodies need low numbers. A one always fails. Each success is a wound, unless armour stops it.",
    save: "Armour saves. The unit being hit rolls one die for each wound. Heavy armour and shields give a better save, and armour piercing weapons make it worse. Each die that reaches the number stops a wound. Every failed save removes a model.",
    ward: "A ward save is magical protection. Each die that reaches the number stops a wound that got past the armour.",
    regen: "Regeneration. These creatures heal. Each die that reaches the number recovers a wound, but the wound still counts in the combat score.",
    ld: "This is a leadership test. Roll two dice and add them together. If the total is equal to or lower than the unit's leadership, the test is passed. Here, a low roll is good.",
    brk: "This is a break test, for the side that lost the combat. Roll two dice. If the total is higher than the unit's leadership, it breaks and runs. If only adding the losing margin takes it over, it falls back in good order. Otherwise it gives ground and keeps fighting.",
    charge: "This is the charge roll. Roll two dice and keep the higher one, then add the unit's movement. If the total reaches the distance to the enemy, the charge hits home. If not, the unit stumbles forward and the charge fails.",
    flee: "The unit runs away. Roll two dice: the total is how many inches it moves directly away from the enemy.",
    pursue: "The winners chase the fleeing enemy. Roll two dice. If the total is equal to or more than the distance the enemy fled, the runners are caught and destroyed.",
    cast: "This is a casting roll. Roll two dice and add half the wizard's level, rounded up. If the total reaches the spell's casting value, the spell works, unless the enemy dispels it. A double one is a miscast.",
    dispel: "This is a dispel roll, to cancel an enemy spell. Roll two dice, plus half the level if a wizard is dispelling. The total must be higher than the casting total.",
    count: "This roll decides how many hits there are.",
    first: "Each side rolls a die. The side that finished deploying first adds one. The higher total takes the first turn.",
    miscast: "A miscast! Something goes wrong with the magic, and two dice decide what happens.",
    combat: "Here comes close combat. Not the whole unit fights: only the front rank, plus a second rank for infantry that didn't charge. Every attack is one die. Fighters strike in initiative order, highest first, so each group rolls separately: to hit, then to wound, then the enemy rolls armour saves. Models killed early can't strike back. When all the blows are done, the scores are compared, and the loser tests to see if it runs.",
  },
  short: { hitS: 'Roll to hit.', hitC: 'Roll to hit in combat.', wound: 'Roll to wound.', save: 'Armour saves.', ward: 'Ward saves.', regen: 'Regeneration.', ld: 'Leadership test. Low is good.', brk: 'Break test.', charge: 'Charge roll.', flee: 'Flee distance.', pursue: 'Pursuit roll.', cast: 'Casting roll.', dispel: 'Dispel roll.', count: 'Number of hits.', first: 'Roll for the first turn.', miscast: 'Miscast.', combat: 'Close combat. Groups strike in initiative order: hit, wound, then saves.' },
  words: {
    you_rolled: 'You rolled', cpu_rolled: 'The computer rolled', hits: 'hits', hit1: 'hit', out_of: 'out of', wounds: 'wounds', wound1: 'wound', saved: 'saved,', through: 'got through.',
    all_saved: 'Every wound was saved!', none_saved: 'No saves at all. Every wound gets through.', no_damage: 'No damage this time.', total: 'The total is', passed: 'The test is passed.', failed: 'The test is failed.', inches: 'inches.',
    charge_ok: "That's far enough. The charge hits home!", charge_fail: 'Not far enough. The charge fails.', cast_ok: "That's enough. The spell is cast.", cast_fail: 'Not enough. The spell fails.',
    dispel_ok: 'Higher! The spell is dispelled.', dispel_fail: 'Not high enough. The spell goes off.', caught: "They're caught and destroyed!", escape: 'They escape, for now.',
    holds: 'The unit gives ground, but keeps fighting.', fallback: 'The unit falls back in good order.', breaks: 'The unit breaks and runs!', panic_fail: 'The unit panics and flees!', panic_ok: 'The unit stays calm.',
    fear_fail: 'Fear grips them: minus one to hit.', fear_ok: 'They master their fear.', march_ok: 'It can march at double speed.', march_fail: "It can't march this turn.", stupid_fail: "The unit is confused and can't act this turn.", stupid_ok: 'The unit keeps its wits.',
    impet_fail: "They can't hold back. They must charge!", impet_ok: 'They keep their discipline.', rally_ok: 'The unit rallies and stops running.', rally_fail: 'The unit keeps running.', restrain_ok: "They hold back and don't pursue.", restrain_fail: "They can't resist, and chase the enemy.",
    next_wound: 'Next, the hits roll to wound.', next_save: 'Now the enemy rolls armour saves.', next_save_you: 'Now you roll armour saves.', highest: 'The higher dice is', plus_move: 'plus movement', range_is: 'so the charge range is', with_swift: 'With the swiftstride die, the charge range is', swift_next: 'A swiftstride die is added next.',
    ini: 'Initiative', your_fighters: 'Your fighters:', cpu_fighters: "The computer's fighters:", your_hero: 'Your leader:', cpu_hero: "The computer's leader:", your_support: 'Your supporting rank:', cpu_support: "The computer's supporting rank:", your_mounts: 'Your mounts attack too.', cpu_mounts: "The computer's mounts attack too.",
    in_contact: 'in base contact, with', attacks_each: 'attacks each,', attack_each: 'attack each,', incl_bonus: 'including bonus attacks,', plus: 'plus', more_front: 'more in the front rank, with one attack each,', second_rank: 'in the second rank, with one attack each,', models_one_each: 'models, one attack each,', equals: "that's", dice: 'dice.', die1: 'die.',
    your_score: 'Your score:', cpu_score: "The computer's score:", sc_wounds: 'wounds caused,', sc_ranks: 'ranks, plus', sc_std: 'standard, plus one.', sc_bsb: 'battle standard, plus one.', sc_flank: 'flank attack, plus one.', sc_rear: 'rear attack, plus two.', sc_co: 'close order, plus one.', sc_massed: 'bigger unit, plus one.', sc_total: 'Total', you_win_by: 'You win by', cpu_wins_by: 'The computer wins by', draw_fight: "It's a draw. The fight goes on next turn.", loser_tests: 'The loser now takes a break test.',
    you_first: 'You go first.', cpu_first: 'The computer goes first.', impossible: 'None of these can succeed.', fled_far: 'The unit runs', double_one: 'A double one!',
  },
};
for (let n = 0; n <= 60; n++) DV.words['n' + n] = String(n);
var DVSEEN = new Set();
function dvKind(info) {
  const t = (info.title || '') + ' ' + (info.step || '');
  if (/first turn/i.test(t)) return 'first';
  if (/miscast/i.test(t)) return 'miscast';
  if (info.good === 'hit') return /shoot/i.test(t) ? 'hitS' : 'hitC';
  if (info.good === 'wound') return 'wound';
  if (info.good === 'saved') return /ward/i.test(t) ? 'ward' : /regeneration/i.test(t) ? 'regen' : 'save';
  if (info.keepHigh) return 'charge';
  if (/break test/i.test(t)) return 'brk';
  if (/pursues/i.test(t)) return 'pursue';
  if (/flees|falls back|keeps fleeing/i.test(t)) return 'flee';
  if (/dispel/i.test(t)) return 'dispel';
  if (/casts /i.test(t)) return 'cast';
  if (/swiftstride/i.test(t) && /charge/i.test(t)) return 'swift';
  if (info.max != null) return 'ld';
  if (/hits/i.test(t)) return 'count';
  return null;
}
function dvIntro(kind) { if (!kind || !DV.full[kind]) return null; const first = !DVSEEN.has(kind); DVSEEN.add(kind); return first ? 'full-' + kind : 'short-' + kind; }
// build the spoken result (list of clip keys) and the matching sentence
function dvResult(kind, rolls, info) {
  const W = DV.words; const k = []; const mine = info.roller === UI.playerSide; const sum = rolls.reduce((a, b) => a + b, 0) + (info.plus || 0);
  const N = (n) => 'n' + clamp(Math.round(n), 0, 60);
  const okCount = rolls.filter((r, i) => dieOK(info, r, i)).length;
  const t = (info.title || '') + ' ' + (info.step || '');
  if (['hitS', 'hitC', 'wound', 'count'].includes(kind)) k.push(mine ? 'you_rolled' : 'cpu_rolled');
  if (kind === 'hitS' || kind === 'hitC') { if (info.need >= 7 && !/6, then/.test(info.hint || '')) k.push('impossible'); k.push(N(okCount), okCount === 1 ? 'hit1' : 'hits', 'out_of', N(rolls.length)); k.push(okCount ? 'next_wound' : 'no_damage'); }
  else if (kind === 'wound') { k.push(N(okCount), okCount === 1 ? 'wound1' : 'wounds', 'out_of', N(rolls.length)); k.push(okCount ? (mine ? 'next_save' : 'next_save_you') : 'no_damage'); }
  else if (kind === 'save' || kind === 'ward' || kind === 'regen') { const thr = rolls.length - okCount; if (!thr) k.push('all_saved'); else if (!okCount) k.push('none_saved'); else k.push(mine ? 'you_rolled' : 'cpu_rolled', N(okCount), 'saved', N(thr), 'through'); }
  else if (kind === 'count') { k.length = 0; k.push(mine ? 'you_rolled' : 'cpu_rolled', N(sum), sum === 1 ? 'hit1' : 'hits'); }
  else if (kind === 'charge') { const hi = info.keepLow ? Math.min(...rolls) : Math.max(...rolls); if (!info.keepLow) k.push('highest'); k.push(N(hi), 'plus_move', N(info.move || 0), 'range_is', N(hi + (info.move || 0)), 'inches'); if (info.swift) k.push('swift_next'); else if (info.need != null) k.push(hi + (info.move || 0) >= info.need ? 'charge_ok' : 'charge_fail'); }
  else if (kind === 'swift') { const tot = (info.base || 0) + sum; k.push('with_swift', N(tot), 'inches'); if (info.need != null) k.push(tot >= info.need ? 'charge_ok' : 'charge_fail'); }
  else if (kind === 'flee') { k.push('fled_far', N(info.sum ? sum : Math.max(...rolls)), 'inches'); }
  else if (kind === 'pursue') { k.push('total', N(sum), sum >= (info.min || 99) ? 'caught' : 'escape'); }
  else if (kind === 'cast') { if (rolls[0] === 1 && rolls[1] === 1) k.push('double_one'); else { k.push('total', N(sum), sum >= info.min ? 'cast_ok' : 'cast_fail'); } }
  else if (kind === 'dispel') { k.push('total', N(sum), sum >= info.min ? 'dispel_ok' : 'dispel_fail'); }
  else if (kind === 'first') { k.push(mine ? 'you_rolled' : 'cpu_rolled', N(sum)); if (info.myTotal != null) { const cpu = sum + (info.cpuBonus || 0); k.push(info.myTotal > cpu ? 'you_first' : info.myTotal < cpu ? 'cpu_first' : (info.tieMe ? 'you_first' : 'cpu_first')); } }
  else if (kind === 'miscast') { k.push('total', N(sum)); }
  else if (kind === 'brk') { const nat = sum; const ld = info.max; const diff = info.diff || 0; k.push('total', N(nat)); k.push(rolls[0] === 1 && rolls[1] === 1 ? 'holds' : nat > ld ? 'breaks' : nat + diff > ld ? 'fallback' : 'holds'); }
  else if (kind === 'ld') {
    const ok = sum - (info.plus || 0) <= info.max; k.push('total', N(sum), ok ? 'passed' : 'failed');
    const m = /panic/i.test(t) ? 'panic' : /fear/i.test(t) ? 'fear' : /march/i.test(t) ? 'march' : /stupid/i.test(t) ? 'stupid' : /impetuous/i.test(t) ? 'impet' : /rally/i.test(t) ? 'rally' : /restraint/i.test(t) ? 'restrain' : null;
    if (m) k.push(m + (ok ? '_ok' : '_fail'));
  }
  return k;
}
function dvText(keys) { const parts = keys.map((x) => (x.startsWith('full-') ? DV.full[x.slice(5)] : x.startsWith('short-') ? DV.short[x.slice(6)] : DV.words[x])).filter(Boolean); let out = ''; parts.forEach((p, i) => { if (i && /[A-Z]/.test(p[0]) && !/[.!?,]$/.test(out)) out += '.'; out += (i ? ' ' : '') + p; }); return out.replace(/\s+([,.!])/g, '$1'); }
function dvSpeak(keys) { if (!TUT.on || SND.mode === 'off' || !keys.length) return Promise.resolve(); TUT.busy = false; TUT.queue = []; return talk(keys.map((k) => `audio/dv-${k}.mp3`)); }

// combat score, line by line
function dvScore(score, parts) {
  const me = UI.playerSide; const k = []; const N = (n) => 'n' + clamp(n, 0, 60);
  for (const s of [me, 1 - me]) {
    k.push(s === me ? 'your_score' : 'cpu_score');
    for (const p of parts[s]) {
      let m;
      if ((m = p.match(/^wounds (\d+)/))) k.push(N(+m[1]), 'sc_wounds');
      else if ((m = p.match(/^ranks \+(\d)/))) k.push('sc_ranks', N(+m[1]));
      else if (/^standard/.test(p)) k.push('sc_std'); else if (/^battle standard/.test(p)) k.push('sc_bsb');
      else if (/^flank/.test(p)) k.push('sc_flank'); else if (/^rear/.test(p)) k.push('sc_rear');
      else if (/^close order/.test(p)) k.push('sc_co'); else if (/^massed/.test(p)) k.push('sc_massed');
    }
    k.push('sc_total', N(score[s]));
  }
  if (score[0] === score[1]) k.push('draw_fight'); else { k.push(score[me] > score[1 - me] ? 'you_win_by' : 'cpu_wins_by', N(Math.abs(score[0] - score[1])), 'loser_tests'); }
  return k;
}

