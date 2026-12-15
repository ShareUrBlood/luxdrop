'use strict';
/* LuxDrop — демо-версия: баланс и подарки виртуальные, хранятся на устройстве */
const tg = window.Telegram && window.Telegram.WebApp;
/* initData: берём у Telegram, а если пусто (бывает в части клиентов) — из адреса/сессии, куда его кладёт Telegram */
const INIT = (() => { try {
  if (tg && tg.initData) return tg.initData;
  const h = new URLSearchParams((location.hash || '').slice(1)).get('tgWebAppData'); if (h) return h;
  const sp = JSON.parse(sessionStorage.getItem('__telegram__initParams') || 'null'); return (sp && sp.tgWebAppData) || '';
} catch (e) { return ''; } })();
const INIT_USER = (() => { try { return JSON.parse(new URLSearchParams(INIT).get('user') || 'null'); } catch (e) { return null; } })();
try {
  tg && tg.ready(); tg && tg.expand();
  tg && tg.disableVerticalSwipes && tg.disableVerticalSwipes();
  tg && tg.setHeaderColor && tg.setHeaderColor('#040605');
  tg && tg.setBackgroundColor && tg.setBackgroundColor('#040605');
} catch (e) {}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => Math.random() * (b - a) + a;
const fmt = n => Math.floor(n).toLocaleString('ru-RU');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* ---------- звук (WebAudio, без файлов) ---------- */
let SND = true; try { SND = localStorage.getItem('gr4_snd') !== '0'; } catch (e) {}
let AC = null, MASTER = null;
const audio = () => {
  if (!SND) return null;
  try {
    if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MASTER = AC.createGain(); MASTER.gain.value = .55; const cp = AC.createDynamicsCompressor(); MASTER.connect(cp); cp.connect(AC.destination); }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) { return null; }
};
const note = (f, t, d, type = 'sine', v = .2, f2) => {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(MASTER); o.start(t); o.stop(t + d + .05);
};
const sfx = {
  chime(freqs, sweep) { const c = audio(); if (!c) return; const t = c.currentTime;
    if (sweep) note(260, t, .55, 'sawtooth', .05, sweep);
    freqs.forEach((f, i) => { note(f, t + i * .09, .85, 'triangle', .2); note(f * 2, t + i * .09, .5, 'sine', .06); }); },
  m2() { this.chime([523, 659]); },
  m3() { this.chime([659, 784, 988], 900); },
  m5() { this.chime([784, 988, 1175, 1568], 1400); },
  big() { this.chime([880, 1109, 1319, 1760, 2093], 2000); },
  cash() { const c = audio(); if (!c) return; const t = c.currentTime; note(988, t, .12, 'square', .08); note(1480, t + .08, .5, 'triangle', .18); note(2960, t + .08, .3, 'sine', .05); },
  gem(n = 0) { const c = audio(); if (!c) return; const t = c.currentTime, b = 880 * Math.pow(2, Math.min(n, 12) / 12 * 1.2);
    note(b, t, .35, 'triangle', .2); note(b * 1.5, t + .06, .45, 'sine', .14); note(b * 3, t + .1, .3, 'sine', .05); },
  boom() { const c = audio(); if (!c) return; const t = c.currentTime;
    const n = c.createBufferSource(), bf = c.createBuffer(1, c.sampleRate * .7, c.sampleRate), d = bf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    n.buffer = bf; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(70, t + .6);
    const g = c.createGain(); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); n.connect(f); f.connect(g); g.connect(MASTER); n.start(t);
    note(120, t, .6, 'sine', .45, 35); },
  reel(p = 1) { const c = audio(); if (!c) return; const t = c.currentTime; note(2300 * p, t, .03, 'square', .07); note(520 * p, t, .07, 'triangle', .12, 300 * p); },
  count(sec) { const c = audio(); if (!c) return; const t = c.currentTime;   // отсчёт: ударный бит на каждую секунду, к концу выше
    note(120, t, .22, 'sine', .5, 45); note(1000 + (5 - sec) * 160, t, .07, 'square', .06); note(sec === 1 ? 1568 : 784, t + .02, .2, 'triangle', .08); },
  go() { const c = audio(); if (!c) return; const t = c.currentTime; note(90, t, .35, 'sine', .55, 40); note(523, t, .5, 'triangle', .14); note(784, t + .05, .5, 'triangle', .14); note(1047, t + .1, .6, 'triangle', .14);
    const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * .5, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    n.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + .45); const g = c.createGain(); g.gain.value = .12; n.connect(f); f.connect(g); g.connect(MASTER); n.start(t); },
  hum: null,
  humOn() { const c = audio(); if (!c || this.hum) return; const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .6);
    const o1 = c.createOscillator(), o2 = c.createOscillator(), lf = c.createOscillator(), lg = c.createGain(); o1.type = 'sine'; o2.type = 'triangle'; o1.frequency.value = 196; o2.frequency.value = 294; lf.frequency.value = 4.5; lg.gain.value = .015;
    lf.connect(lg); lg.connect(g.gain); o1.connect(f); o2.connect(f); f.connect(g); g.connect(MASTER); o1.start(); o2.start(); lf.start(); this.hum = { o1, o2, lf, g, f }; },
  humSet(m) { const h = this.hum; if (!h || !AC) return; const t = AC.currentTime, k = Math.pow(Math.max(1, m), .38); h.o1.frequency.setTargetAtTime(196 * k, t, .15); h.o2.frequency.setTargetAtTime(294 * k, t, .15); h.f.frequency.setTargetAtTime(Math.min(3000, 900 + m * 90), t, .2); },
  humOff() { const h = this.hum; if (!h) return; this.hum = null; try { const t = AC.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(.0001, t, .08); [h.o1, h.o2, h.lf].forEach(o => o.stop(t + .4)); } catch (e) {} },
  step() { const c = audio(); if (!c) return; const t = c.currentTime; note(95 + Math.random() * 25, t, .12, 'sine', .4, 48); note(260 + Math.random() * 60, t, .04, 'triangle', .05); },
  creak() { const c = audio(); if (!c) return; const t = c.currentTime; note(150, t, 1, 'sawtooth', .05, 95); note(155, t + .02, 1, 'square', .025, 100); note(310, t + .3, .5, 'sawtooth', .02, 200); },
  scare() { const c = audio(); if (!c) return; const t = c.currentTime; this.boom(); note(1180, t, .7, 'sawtooth', .2, 260); note(1250, t, .7, 'sawtooth', .16, 300); note(70, t, 1, 'square', .2, 35); },
  joy() { const c = audio(); if (!c) return; const t = c.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { note(f, t + i * .07, .45, 'triangle', .16); note(f * 2, t + i * .07 + .02, .3, 'sine', .05); }); },
  tick(p = 1) { const c = audio(); if (!c) return; note(1500 * p, c.currentTime, .04, 'square', .05); },
  peg(p = 1) { const c = audio(); if (!c) return; note((700 + Math.random() * 500) * p, c.currentTime, .09, 'sine', .09); },
  drop() { const c = audio(); if (!c) return; const t = c.currentTime; note(900, t, .18, 'sine', .15, 300); },
  tap() { const c = audio(); if (!c) return; note(1100, c.currentTime, .035, 'sine', .035, 820); },
  nav() { const c = audio(); if (!c) return; const t = c.currentTime; note(660, t, .06, 'triangle', .04, 880); note(990, t + .05, .08, 'sine', .03); },
  pop() { const c = audio(); if (!c) return; const t = c.currentTime; note(420, t, .09, 'sine', .05, 760); note(900, t + .06, .08, 'sine', .025); },
  tog() { const c = audio(); if (!c) return; const t = c.currentTime; note(520, t, .05, 'square', .02, 720); },
  purr() {
    const c = audio(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    const lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(42, t + .9);
    f.type = 'lowpass'; f.frequency.value = 260;
    lfo.type = 'sine'; lfo.frequency.value = 27; lg.gain.value = .14;
    lfo.connect(lg); lg.connect(g.gain);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
    o.connect(f); f.connect(g); g.connect(MASTER);
    o.start(t); lfo.start(t); o.stop(t + .95); lfo.stop(t + .95);
  },
  tile(id) { const c = audio(); if (!c) return; const t = c.currentTime;
    if (id === 'cases') { this.chime([659, 880]); }
    else if (id === 'crash') { this.whoosh(); note(300, t, .3, 'sawtooth', .03, 900); }
    else if (id === 'mines') { this.gem(0); }
    else if (id === 'upgrade') { this.upg(); }
    else if (id === 'roulette') { [0, .07, .15].forEach((d, i) => note(1400 - i * 160, t + d, .04, 'square', .035)); }
    else if (id === 'plinko') { this.peg(1); setTimeout(() => this.peg(1.2), 70); }
    else if (id === 'tower') { this.step(); }
    else if (id === 'ladder') { this.hop(); } },
  upg() { const c = audio(); if (!c) return; const t = c.currentTime; note(520, t, .12, 'triangle', .05, 700); note(780, t + .07, .16, 'sine', .05, 1040); note(1560, t + .12, .1, 'sine', .018); },
  hop() { const c = audio(); if (!c) return; const t = c.currentTime; note(380, t, .14, 'square', .05, 760); note(760, t + .2, .08, 'triangle', .07, 520); },
  whoosh() { const c = audio(); if (!c) return; note(1200, c.currentTime, .3, 'sine', .06, 160); },
  thud() { const c = audio(); if (!c) return; const t = c.currentTime; note(150, t, .18, 'triangle', .24, 55); note(95, t + .02, .14, 'sine', .2, 40); note(2200, t, .03, 'square', .04); },
  squash() { const c = audio(); if (!c) return; const t = c.currentTime; note(280, t, .4, 'sawtooth', .1, 50); note(90, t + .05, .35, 'sine', .2, 35); },
  land(big) { const c = audio(); if (!c) return; const t = c.currentTime; note(big ? 660 : 300, t, .25, 'triangle', .2, big ? 990 : 200); if (big) note(1320, t + .08, .35, 'sine', .12); },
  win() { const c = audio(); if (!c) return; const t = c.currentTime; [523, 659, 784, 1047].forEach((f, i) => { note(f, t + i * .08, .5, 'triangle', .18); note(f * 2, t + i * .08, .3, 'sine', .05); }); },
  lose() { const c = audio(); if (!c) return; const t = c.currentTime; note(330, t, .3, 'sawtooth', .1, 200); note(220, t + .2, .5, 'sawtooth', .1, 110); },
  crash() { const c = audio(); if (!c) return; const t = c.currentTime; note(440, t, .6, 'sine', .14, 150); note(330, t + .05, .7, 'triangle', .08, 110); if (1) return;
    const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * .6, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    n.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(90, t + .55);
    const g = c.createGain(); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .6); n.connect(f); f.connect(g); g.connect(MASTER); n.start(t);
    note(150, t, .5, 'sine', .3, 38); },
};
document.addEventListener('pointerdown', () => { if (SND) audio(); }, { once: true });
let VIB = true; try { VIB = localStorage.getItem('gr4_vib') !== '0'; } catch (e) {}
const DIA = '<svg class="dia" viewBox="0 0 24 24"><defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset=".5" stop-color="#4fd8ff"/><stop offset="1" stop-color="#2a7cff"/></linearGradient></defs><path d="M6 3h12l4 6-10 12L2 9z" fill="url(#dg)" stroke="#bff3ff" stroke-width="1" stroke-linejoin="round"/><path d="M2 9h20M9 3l-2 6 5 12 5-12-2-6" fill="none" stroke="#ffffffaa" stroke-width=".8" stroke-linejoin="round"/></svg>';
const haptic = (t = 'light') => { if (!VIB) return; try { tg.HapticFeedback.impactOccurred(t); } catch (e) {} };
const notify = t => { if (!VIB) return; try { tg.HapticFeedback.notificationOccurred(t); } catch (e) {} };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

/* ---------- items ---------- */
const RAR = {
  common: '#8b8f9c', rare: '#3b82f6', epic: '#a855f7', legend: '#ffc83d', myth: '#ff4d5e', divine: '#ff6bf0',
};
function rar(p) { return p < 100 ? 'common' : p < 400 ? 'rare' : p < 1500 ? 'epic' : p < 5000 ? 'legend' : p < 30000 ? 'myth' : 'divine'; }
const OLD = { Lollipop: 10, Bear: 15, Cookie: 20, Rose: 25, Balloon: 35, Cake: 50, Cupcake: 65, Bouquet: 80, Clover: 100, Pumpkin: 130, Rocket: 170, Trophy: 220, Joystick: 300, Ring: 400, Orb: 550, Watch: 750, Diamond: 1000, Moai: 1400, Dragon: 2000, Unicorn: 2750, Castle: 3500, UFO: 5000, Crown: 7500, Galaxy: 10000, Volcano: 12000, Crystal: 15000, Trident: 20000, Island: 30000, Satellite: 40000, Meteor: 50000, Saturn: 75000, Comet: 100000, Earth: 150000, Sun: 250000, Nova: 500000, 'Big Bang': 1000000 };
/* настоящие NFT-подарки (картинки с вырезанным фоном) */
const ZW = '\u200b';   // невидимый хвост: отдельная «модель» NFT с тем же названием
const ITEMS = [
  ['Champagne', 50, 'g_champagne.webp', '#3fbf7f'], ['Cup', 100, 'g_cup.webp', '#f2c14e'],
  ['Candy Cane', 450, 'g_candy.webp', '#ff5d8f'], ['Swag Bag', 490, 'g_swag.webp', '#8be04e'],
  ['Snake Box', 450, 'g_snake.webp', '#2fd6a0'], ['Big Year', 490, 'g_year.webp', '#ff6a6a'], ['Chill Flame', 500, 'g_flame.webp', '#f2c14e'],
  ['Spy Agaric', 570, 'g_agaric.webp', '#9be04e'], ['Love Potion', 1400, 'g_potion.webp', '#7af0a0'], ['Sharp Tongue', 3800, 'g_tongue.webp', '#c6ff3a'],
  ['Jester Hat', 490, 'g_jester.webp', '#ffa23f'], ['Swiss Watch', 4600, 'g_watch.webp', '#7ab0ff'],
  ['Llama Float', 600, 'g_llama.webp', '#ff8fc0'],   // только в апгрейде (в кейсах не падает)
  ['Bear', 15, 'g_bear2.webp', '#c98a4a'], ['Heart', 15, 'g_heart.webp', '#ff5fa8'], ['Easter Egg', 480, 'g_egg.webp', '#6f8fe0'], ['Lol Pop', 485, 'g_lolpop.webp', '#ff6fb5'], ['Holiday Drink', 496, 'g_drink.webp', '#ff5d5d'],
  ['Ice Cream', 500, 'g_icecream.webp', '#c0763c'], ['Light Sword', 530, 'g_sword.webp', '#8a7bff'], ['Toy Bear', 2700, 'g_bear.webp', '#ff7ac8'],
  ['Perfume Bottle', 7010, 'g_perfume.webp', '#ff8fd0'], ['Astral Shard', 10389, 'g_shard.webp', '#5fe0a0'], ['Precious Peach', 21217, 'g_peach.webp', '#b64fe0'], ['Scared Cat', 26522, 'g_cat.webp', '#5cc61a'], ['Plush Pepe', 601308, 'g_pepe.webp', '#7be04a'],
  ['Snow Globe', 555, 'g_snowglobe.webp', '#7fd6c0'], ['Diamond Ring', 2700, 'g_ring.webp', '#ff4fa0'], ['Ginger Cookie', 490, 'g_cookie.webp', '#4aa8ff'], ['Vice Cream', 450, 'g_vice.webp', '#f2c14e'], ['Sky Stilettos', 1500, 'g_shoes.webp', '#ff7ac8'],
  ['Spy Agaric'+ZW, 570, 'g_agaric_b.webp', '#4aa8ff'], ['Lol Pop'+ZW, 490, 'g_lolpop_p.webp', '#d84fe0'], ['Flying Broom', 1500, 'g_broom.webp', '#5b8def'], ['Witch Hat', 745, 'g_hat.webp', '#a06bf0'], ['Clover Pin', 633, 'g_clover.webp', '#7a6bf0'], ['Faith Amulet', 769, 'g_amulet.webp', '#8a7bff'],
].map(([n, p, img, c]) => ({ n, p, img, c, r: rar(p), nc: false }));
const BY = {}; ITEMS.forEach(i => { BY[i.n] = i; });
const ITEM = n => BY[n] || null;
/* монеты Luxcoin, выпадающие из кейса (сразу идут на баланс) */
const COINS = [[1, '#9aa3b8'], [2, '#5b8def'], [3, '#5b8def'], [5, '#a06bf0'], [10, '#f2c14e'], [20, '#5b8def'], [30, '#a06bf0'], [50, '#c06bf0'], [75, '#a06bf0'], [100, '#7aa8ff'], [210, '#a06bf0'], [250, '#c06bf0'], [350, '#f2c14e']].map(([p, c]) => ({ n: p + ' Luxcoin', p, c, coin: true }));
const COIN = p => COINS.find(x => x.p === p);
const rcI = '<i class="rc"></i>';
/* иконка предмета: картинка для подарка, монета с числом для Luxcoin */
const ico = (it, big) => it.coin ? `<span class="cn">${rcI}<b>${it.p}</b></span>` : `<img class="gi" src="${it.img}?v=14" alt="" draggable="false" decoding="async">`;

/* страховка: необработанная ошибка не должна «вешать» интерфейс */
window.addEventListener('error', () => {}); window.addEventListener('unhandledrejection', e => { e.preventDefault(); });
/* ---------- иконка Luxcoin (вместо ⭐) ---------- */
function iconify(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.indexOf('⭐') >= 0 ? 1 : 3 }), list = [];
  while (w.nextNode()) list.push(w.currentNode);
  list.forEach(n => {
    const f = document.createDocumentFragment();
    n.nodeValue.split('⭐').forEach((p, i) => { if (i) { const s = document.createElement('i'); s.className = 'rc'; f.append(s); } if (p) f.append(document.createTextNode(p)); });
    n.replaceWith(f);
  });
}
{ let sched = 0;
  new MutationObserver(() => { if (!sched) { sched = 1; requestAnimationFrame(() => { sched = 0; iconify(document.body); }); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); }

/* ---------- защита аккаунта: локальные данные принадлежат одному Telegram-аккаунту ---------- */
const OWNER_ID = (() => { try { const u = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || INIT_USER; return u && u.id ? String(u.id) : ''; } catch (e) { return ''; } })();
let DEV_ID = ''; try { DEV_ID = localStorage.getItem('gr5_dev') || ''; if (!DEV_ID) { DEV_ID = (Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10)).slice(0, 28); localStorage.setItem('gr5_dev', DEV_ID); } } catch (e) { DEV_ID = DEV_ID || Math.random().toString(36).slice(2, 14); }
let PULL = false;   // true — баланс/инвентарь надо сначала получить с сервера (другой аккаунт на этом устройстве)
try {
  if (OWNER_ID) {
    if (localStorage.getItem('gr5_owner') !== OWNER_ID) {
      ['gr2_bal', 'gr2_inv', 'gr3_tasks', 'gr2_daily', 'gr4_promo_done', 'gr4_pins', 'gr4_lb'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gr5_owner', OWNER_ID); localStorage.setItem('gr5_pull', '1');
    }
    PULL = localStorage.getItem('gr5_pull') === '1';
  }
} catch (e) {}
/* ---------- state ---------- */
let balanceHook = null;
const state = {
  balance: Number(store.get('gr2_bal', 0)) || 0,
  inv: store.get('gr2_inv', []),
};
if (!Array.isArray(state.inv)) state.inv = [];
{ let refund = 0; state.inv.forEach(g => { if (g && !BY[g.n] && OLD[g.n]) refund += OLD[g.n]; });
  state.inv = state.inv.filter(g => g && g.id && BY[g.n]);
  if (refund) { state.balance += refund; store.set('gr2_bal', state.balance); store.set('gr2_inv', state.inv); } }
function save() {
  store.set('gr2_bal', state.balance); store.set('gr2_inv', state.inv);
  $('#bal').textContent = fmt(state.balance);
  if (balanceHook) balanceHook();
}
function bump() { const b = $('.balance'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
function addGift(n) { const g = { id: uid(), n }; state.inv.push(g); save(); return g; }
let PINS = store.get('gr4_pins', []); if (!Array.isArray(PINS)) PINS = [];
const savePins = () => store.set('gr4_pins', PINS);
const cleanPins = () => { const n = PINS.filter(id => state.inv.some(g => g.id === id)).slice(0, 6); if (n.length !== PINS.length) { PINS = n; savePins(); } return PINS; };
function invGift(id) { return state.inv.find(g => g.id === id) || null; }
function sellGift(id) {
  const i = state.inv.findIndex(g => g.id === id); if (i < 0) return 0;
  const it = ITEM(state.inv[i].n); state.inv.splice(i, 1);
  state.balance += it.p; save(); bump(); return it.p;
}
const MAXBET = 10000;
function crashPrize(w) {                                              // NFT, ближайший к сумме выигрыша (не дороже её)
  if (!(w >= 450)) return null;
  let best = 0; ITEMS.forEach(i => { if (!i.coin && i.p >= 450 && i.p <= w && i.p > best) best = i.p; });
  return ITEMS.find(i => !i.coin && i.p === best) || null;   // при равной цене — первый по списку (то же, что показано на кнопке)
}   // максимальная ставка во всех режимах
function spend(n) {
  if (!(n > 0)) { toast('Введите ставку'); return false; }
  if (state.balance < n) { toast('Недостаточно ⭐'); notify('error'); return false; }
  state.balance -= n; save(); return true;
}
let toastT = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; iconify(e); e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 1900); }
/* лёгкий режим для слабых телефонов и пауза анимаций в фоне */
try {
  const weak = (navigator.hardwareConcurrency || 8) <= 6 || (navigator.deviceMemory || 8) <= 4;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) document.documentElement.classList.add('ios');
  if (weak && !ios) document.documentElement.classList.add('lite');
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));
} catch (e) {}


/* ---------- cases & odds ---------- */
/*ODDS_START*/
const CASES = [{
  n: 'DAILY', img: 'case.webp', price: 0, daily: true, cd: 24 * 3600 * 1000,   // бесплатный, раз в сутки
  drops: [[ITEM('Champagne'), 2.3529], [ITEM('Cup'), 0.5882], [ITEM('Swag Bag'), 0.0005], [ITEM('Candy Cane'), 0.005],
    [ITEM('Bear'), 33], [COIN(10), 5.6696], [COIN(5), 11.2277], [COIN(3), 13.4732], [COIN(2), 5.6138], [COIN(1), 28.0691]],   // сумма = 100%
  // что мелькает на ленте при прокрутке (не влияет на реальные шансы)
  bait: [[ITEM('Bear'), 14], [ITEM('Swag Bag'), 14], [ITEM('Candy Cane'), 14], [ITEM('Cup'), 16], [ITEM('Champagne'), 16], [COIN(10), 8], [COIN(5), 9], [COIN(3), 9], [COIN(2), 8], [COIN(1), 8]],
}, {
  n: 'CHEAP', img: 'case_cheap.webp', price: 99,
  drops: [[ITEM('Bear'), 10], [ITEM('Champagne'), 19.125], [COIN(75), 12.375], [ITEM('Cup'), 32], [ITEM('Easter Egg'), 9.5], [ITEM('Lol Pop'), 9], [ITEM('Jester Hat'), 0], [ITEM('Holiday Drink'), 0],
    [ITEM('Ice Cream'), 0], [ITEM('Light Sword'), 8], [ITEM('Toy Bear'), 0]],   // сумма = 100%; 0% — только мелькают на ленте
  bait: [[ITEM('Toy Bear'), 12], [ITEM('Light Sword'), 12], [ITEM('Ice Cream'), 12], [ITEM('Holiday Drink'), 12], [ITEM('Jester Hat'), 12], [ITEM('Lol Pop'), 12], [ITEM('Easter Egg'), 12],
    [ITEM('Cup'), 10], [ITEM('Champagne'), 10], [COIN(75), 8]],
}, {
  n: 'TOXIC', img: 'case_toxic.webp', price: 249,
  drops: [[COIN(100), 22.3158], [COIN(210), 15.1839], [COIN(250), 0.8], [COIN(350), 0.7], [ITEM('Snow Globe'), 10], [ITEM('Snake Box'), 30], [ITEM('Big Year'), 15],
    [ITEM('Swag Bag'), 6], [ITEM('Spy Agaric'), 0.0003], [ITEM('Love Potion'), 0], [ITEM('Sharp Tongue'), 0]],   // сумма = 100%; 0% — только мелькают на ленте
  // на ленте дорогие NFT и просто NFT мелькают чаще (на реальные шансы не влияет)
  bait: [[ITEM('Sharp Tongue'), 12], [ITEM('Love Potion'), 12], [ITEM('Spy Agaric'), 12], [ITEM('Swag Bag'), 12], [ITEM('Big Year'), 12], [ITEM('Snake Box'), 12],
    [COIN(350), 6], [COIN(250), 6], [COIN(210), 7], [COIN(100), 9]],
}, {
  n: 'MAGIC', img: 'case_magic.webp', price: 499,
  drops: [[ITEM('Cup'), 20], [COIN(350), 25], [ITEM('Flying Broom'), 5], [ITEM('Spy Agaric'+ZW), 10], [ITEM('Lol Pop'+ZW), 15], [ITEM('Witch Hat'), 7.5], [ITEM('Clover Pin'), 10], [ITEM('Faith Amulet'), 7.5]],   // сумма = 100%
  bait: [[ITEM('Flying Broom'), 12], [ITEM('Faith Amulet'), 12], [ITEM('Witch Hat'), 12], [ITEM('Clover Pin'), 12], [ITEM('Spy Agaric'+ZW), 12], [ITEM('Lol Pop'+ZW), 12], [ITEM('Cup'), 14], [COIN(350), 14]],
}, {
  n: 'PROMO', img: 'case_promo.webp', price: 0, promo: true,   // открывается по промокоду
  drops: [[COIN(20), 74.999], [COIN(30), 20], [COIN(50), 3], [COIN(100), 2], [ITEM('Jester Hat'), 0.001], [ITEM('Swiss Watch'), 0]],   // сумма = 100%; Swiss Watch 0% — только мелькает на ленте
  bait: [[ITEM('Swiss Watch'), 14], [ITEM('Jester Hat'), 14], [COIN(100), 10], [COIN(50), 12], [COIN(30), 14], [COIN(20), 16]],
}];
{ const ORD = ['DAILY', 'PROMO', 'CHEAP', 'TOXIC', 'MAGIC']; CASES.sort((x, y) => ORD.indexOf(x.n) - ORD.indexOf(y.n)); }   // порядок: ежедневный и промо закреплены сверху
CASES.forEach(c => { c.pool = c.drops.map(([it, w]) => ({ it, w })); c.sum = c.pool.reduce((t, o) => t + o.w, 0); });
function rollCase(c) {
  let x = Math.random() * c.sum;
  for (const o of c.pool) { if (o.w <= 0) continue; x -= o.w; if (x <= 0) return o.it; }
  return c.pool.filter(o => o.w > 0).pop().it;
}
/*ODDS_END*/

/* ---------- router ---------- */
let cleanup = null, backFn = null;
try { tg && tg.BackButton && tg.BackButton.onClick(() => { backFn && backFn(); }); } catch (e) {}
function setBack(fn) { backFn = fn; try { fn ? tg.BackButton.show() : tg.BackButton.hide(); } catch (e) {} }
function closeModals() { document.querySelectorAll('.ovl').forEach(o => o.remove()); }

function go(name, arg) {
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  closeModals(); setBack(null);
  document.body.classList.toggle('home', name === 'games');
  document.body.classList.toggle('bgb', name === 'roulette' || name === 'tower' || name === 'ladder');
  view.innerHTML = '';
  const d = document.createElement('div'); d.className = 'screen'; d.dataset.mode = name; view.append(d);
  (SCREENS[name] || soon)(d, arg);
  view.scrollTop = 0; haptic();
}
function bar(el, title, back) {
  el.insertAdjacentHTML('beforeend', `<div class="bar"><button class="back" data-b>‹ Назад</button><div class="ttl">${esc(title)}</div><div class="sp"></div></div>`);
  const fn = () => go(back || 'games');
  $('[data-b]', el).onclick = fn; setBack(fn);
}
function modal(html) {
  closeModals();
  const o = document.createElement('div'); o.className = 'ovl';
  o.innerHTML = `<div class="mcard">${html}</div>`; document.body.append(o);
  requestAnimationFrame(() => o.classList.add('show')); sfx.pop();
  const close = () => { o.classList.remove('show'); setTimeout(() => o.remove(), 260); };
  o.addEventListener('click', e => { if (e.target === o) close(); });
  return { el: o.firstElementChild, close };
}

/* ---------- общие звуки интерфейса ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button,.tile,.case,.chip,.sw,.stk-it'); if (!t || t.disabled) return;
  if (t.closest('#nav')) return sfx.nav();
  if (t.classList.contains('tile') || t.id === 'go' || t.id === 'drop') return;
  if (t.classList.contains('sw')) return sfx.tog();
  sfx.tap();
}, true);

/* ---------- окно выигрыша (bottom-sheet) ---------- */
// o: {title, item (NFT или null), amount (Luxcoin, если без NFT), plus (доп. Luxcoin к NFT), chip, items:[имена] (несколько призов), sell: fn}
function winSheet(o) {
  document.querySelectorAll('.wsh').forEach(x => x.remove());
  const it = o.item ? (typeof o.item === 'string' ? ITEM(o.item) : o.item) : null;
  const multi = o.items && o.items.length > 1;
  const art = multi ? `<div class="ws-multi">${o.items.slice(0, 6).map(n => { const x = ITEM(n); return x && !x.coin ? `<img src="${x.img}?v=14" alt="">` : ''; }).join('')}</div>`
    : it && !it.coin ? `<img class="ws-nft" src="${it.img}?v=14" alt="">` : `<i class="rc ws-rc"></i>`;
  const main = it && !multi ? esc(it.n) : '';
  const amt = o.amount != null ? `<div class="ws-amt">${o.amount > 0 ? '+' : ''}${fmt(o.amount)} <i class="rc"></i></div>` : (it && !it.coin ? `<div class="ws-amt">${fmt(it.p)} <i class="rc"></i></div>` : '');
  const w = document.createElement('div'); w.className = 'wsh';
  w.innerHTML = `<div class="ws-card"><button class="ws-x" aria-label="Закрыть">✕</button><div class="ws-t">${esc(o.title || 'Победа!')}</div>
    <div class="ws-art"><i class="ws-glow"></i>${art}</div>${main ? `<div class="ws-n">${main}</div>` : ''}${amt}
    ${o.plus > 0 ? `<div class="ws-plus">+ ${fmt(o.plus)} <i class="rc"></i> на баланс</div>` : ''}
    ${o.chip ? `<div class="ws-chip">${o.chip}</div>` : ''}
    <div class="ws-b"><button class="ws-share">Поделиться</button><button class="ws-ok">${o.sell ? 'Забрать' : 'Готово'}</button></div></div>`;
  document.body.append(w);
  const conf = w.querySelector('.ws-card');
  for (let i = 0; i < 26; i++) { const c = document.createElement('i'); c.className = 'ws-cf'; c.style.cssText = `left:${Math.random() * 100}%;background:${['#ffc83d', '#35d07f', '#fff', '#7aa8ff', '#b47cff'][i % 5]};--dx:${rnd(-40, 40)}px;--r:${rnd(-360, 360)}deg;animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random() * 1.2}s`; conf.append(c); }
  requestAnimationFrame(() => w.classList.add('show'));
  const close = () => { w.classList.remove('show'); setTimeout(() => w.remove(), 280); };
  w.addEventListener('click', e => { if (e.target === w) close(); });
  w.querySelector('.ws-x').onclick = close; w.querySelector('.ws-ok').onclick = close;
  w.querySelector('.ws-share').onclick = () => {
    const link = `https://t.me/${BOT_NAME}` + (TGU && TGU.id ? `?start=ref_${TGU.id}` : '');
    const what = multi ? 'призы' : (it && !it.coin ? it.n : `${fmt(o.amount || 0)} Luxcoin`);
    openTG('https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(`🎉 Я выиграл ${what} в LuxDrop!`));
  };
  return { close };
}
function soon(el) { el.innerHTML = '<div class="soon"><b>🛠</b>В разработке.</div>'; }

/* ---------- home ---------- */
function home(el) {
  const MN = '<svg class="mn" viewBox="0 0 24 24"><defs><radialGradient id="mng" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#6b7390"/><stop offset=".55" stop-color="#2a2f45"/><stop offset="1" stop-color="#0d101c"/></radialGradient></defs><g stroke="#5a6283" stroke-width="2.4" stroke-linecap="round"><path d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2M5.3 5.3l2.2 2.2M16.5 16.5l2.2 2.2M18.7 5.3l-2.2 2.2M7.5 16.5l-2.2 2.2"/></g><circle cx="12" cy="12" r="6.2" fill="url(#mng)" stroke="#8791b5" stroke-width=".6"/><circle cx="12" cy="12" r="1.7" fill="#ff4d6d"/><circle cx="12" cy="12" r="1.7" fill="#ff4d6d" opacity=".5" filter="blur(1)"/></svg>';
  const cells = [MN, '', 'D', '', 'D', MN, 'D', '', MN].map(c => `<i>${c === 'D' ? DIA : c}</i>`).join('');
  const art = {
    cases: '<div class="art a-cs"><img class="chest" src="case.webp?v=97" alt=""><img class="gf g1" src="case_toxic.webp?v=97" alt=""><i class="dot d1"></i><i class="dot d2"></i><i class="dot d3"></i></div>',
    crash: '<div class="art a-crash"><svg viewBox="0 0 100 60" preserveAspectRatio="none"><defs><linearGradient id="cgf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3aff96" stop-opacity=".5"/><stop offset="1" stop-color="#3aff96" stop-opacity="0"/></linearGradient><linearGradient id="cgl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3aff96"/><stop offset="1" stop-color="#bfffdd"/></linearGradient></defs><path class="cf" d="M0 58 C 30 56, 52 44, 100 4 L100 60 L0 60 Z" fill="url(#cgf)"/><path class="cl" d="M0 58 C 30 56, 52 44, 100 4" fill="none" stroke="url(#cgl)" stroke-width="2.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><em id="hx">x1.00</em><span class="rkt" id="hrkt"></span></div>',
    mines: `<div class="art a-mines">${cells}</div>`,
    upgrade: '<div class="art a-up"><span class="u u1"><img src="g_cup.webp?v=97" alt=""></span><b>→</b><span class="u u2"><img src="g_candy.webp?v=14" alt=""></span><b>→</b><span class="u u3"><img src="g_shoes.webp?v=14" alt=""></span></div>',
    roulette: '<div class="art a-roul"><i class="wheel"></i><i class="ptr"></i></div>',
    ladder: '<div class="art a-ld"><div><i></i><i class="hl"></i><i></i><i></i><i></i></div><div><i></i><i class="stn"></i><i class="ok"></i><i></i><i></i></div><div><i class="ok"></i><i></i><i></i><i class="stn"></i><i></i></div><div><i></i><i class="me"></i><i></i><i></i><i class="stn"></i></div></div>',
    tower: '<div class="art a-tw"><div><i></i><i class="hl"></i><i></i></div><div><i class="ok"></i><i></i><i></i></div><div><i></i><i class="ok"></i><i></i></div><div><i class="ok"></i><i></i><i></i></div></div>',
    plinko: '<div class="art a-plk2"><svg class="plsvg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><circle cx="43" cy="24" r="2" fill="#fff" opacity=".92"/><circle cx="57" cy="24" r="2" fill="#fff" opacity=".92"/><circle cx="36" cy="35" r="2" fill="#fff" opacity=".92"/><circle cx="50" cy="35" r="2" fill="#fff" opacity=".92"/><circle cx="64" cy="35" r="2" fill="#fff" opacity=".92"/><circle cx="29" cy="46" r="2" fill="#fff" opacity=".92"/><circle cx="43" cy="46" r="2" fill="#fff" opacity=".92"/><circle cx="57" cy="46" r="2" fill="#fff" opacity=".92"/><circle cx="71" cy="46" r="2" fill="#fff" opacity=".92"/><circle cx="22" cy="57" r="2" fill="#fff" opacity=".92"/><circle cx="36" cy="57" r="2" fill="#fff" opacity=".92"/><circle cx="50" cy="57" r="2" fill="#fff" opacity=".92"/><circle cx="64" cy="57" r="2" fill="#fff" opacity=".92"/><circle cx="78" cy="57" r="2" fill="#fff" opacity=".92"/><circle cx="15" cy="68" r="2" fill="#fff" opacity=".92"/><circle cx="29" cy="68" r="2" fill="#fff" opacity=".92"/><circle cx="43" cy="68" r="2" fill="#fff" opacity=".92"/><circle cx="57" cy="68" r="2" fill="#fff" opacity=".92"/><circle cx="71" cy="68" r="2" fill="#fff" opacity=".92"/><circle cx="85" cy="68" r="2" fill="#fff" opacity=".92"/><rect x="8.8" y="86" width="10.4" height="9" rx="3" fill="#ff5a6e" opacity=".85"/><rect x="20.8" y="86" width="10.4" height="9" rx="3" fill="#ff8a4a" opacity=".85"/><rect x="32.8" y="86" width="10.4" height="9" rx="3" fill="#ffc83d" opacity=".85"/><rect x="44.8" y="86" width="10.4" height="9" rx="3" fill="#3ee48f" opacity=".85"/><rect x="56.8" y="86" width="10.4" height="9" rx="3" fill="#ffc83d" opacity=".85"/><rect x="68.8" y="86" width="10.4" height="9" rx="3" fill="#ff8a4a" opacity=".85"/><rect x="80.8" y="86" width="10.4" height="9" rx="3" fill="#ff5a6e" opacity=".85"/><circle class="plb" cx="50" cy="8" r="3.4" fill="#fff6b0" stroke="#ffb800" stroke-width="1"/></svg></div>',
  };
  const SUB = { cases: 'NFT-подарки', crash: 'лови иксы', mines: 'до x24', upgrade: 'умножай подарки', roulette: 'до x12', plinko: 'до x11', tower: 'до x23', ladder: 'обходи камни' };
  const T = (id, cls, name, extra = '') => `<button class="tile ${cls}" data-id="${id}">${art[id]}<h3>${name}</h3><span class="sb">${SUB[id] || ''}</span>${extra}</button>`;
  const strip = ITEMS.map(i => `<img src="${i.img}?v=97" alt="" draggable="false">`).join('');
  el.innerHTML = `<div class="mq home"><div class="mq-t">${strip}${strip}</div></div><h2 class="hd">Игры</h2><div class="hub">
    ${T('cases', 'wide t-cases', 'CASES')}
    <div class="row2">${T('crash', 'sq t-crash', 'CRASH', LIVE_BADGE)}${T('mines', 'sq t-mines', 'MINES', '<span class="new">NEW</span>')}</div>
    ${T('upgrade', 'wide t-up', 'UPGRADER')}
    <div class="row2">${T('roulette', 'sq t-roul', 'ROULETTE', LIVE_BADGE)}${T('plinko', 'sq t-plk', 'PLINKO')}</div>
    ${T('tower', 'wide t-tw', 'TOWER')}
    <div class="row2">${T('ladder', 'sq t-ld', 'LADDER', '<span class="new">NEW</span>')}<div class="tile sq t-soon"><span>?</span><em>СКОРО</em></div></div>
  </div>`;
  const tiles = [...el.querySelectorAll('.hub .tile:not(.t-soon)')];
  tiles.forEach(t => t.insertAdjacentHTML('beforeend', '<i class="sp s1"></i><i class="sp s2"></i><i class="sp s3"></i>'));
  if ('IntersectionObserver' in window) { const tio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '40px' }); tiles.forEach(t => tio.observe(t)); const pc = cleanup; cleanup = () => { tio.disconnect(); pc && pc(); }; }
  const rk = $('#hrkt'), hx = $('#hx'); loadRocket();
  if (rk) {   // ракета на баннере: один rAF (позиция по кривой + кадры спрайта + множитель), только пока баннер на экране
    const box = rk.parentElement; let raf = 0, vis = true, t0 = performance.now(), lastF = -1, lastX = '';
    const loop = now => {
      raf = requestAnimationFrame(loop); if (!vis || document.hidden) return;
      const W = box.offsetWidth || 174, H = box.offsetHeight || 160, T = 3000, k = ((now - t0) % T) / T;
      const u = Math.min(1, k / .92), x = W * (.08 + .76 * u), y = H * (.97 - .56 * u * u), ang = Math.atan2(-H * .56 * 2 * u, W * .76) * 180 / Math.PI * .6 + 20;
      const al = k < .06 ? k / .06 : k > .92 ? Math.max(0, 1 - (k - .92) / .08) : 1;
      rk.style.transform = `translate3d(${(x - 42).toFixed(1)}px,${(y - 42).toFixed(1)}px,0) rotate(${ang.toFixed(1)}deg) scale(.78)`; rk.style.opacity = al.toFixed(2);
      const f = Math.floor(now / 33) % 90; if (f !== lastF) { lastF = f; rk.style.backgroundPosition = `${-(f % 10) * 84}px ${-Math.floor(f / 10) * 84}px`; }
      if (hx) { const tx = 'x' + Math.exp(Math.min(u, 1) * .9).toFixed(2); if (tx !== lastX) { lastX = tx; hx.textContent = tx; } }
    };
    raf = requestAnimationFrame(loop);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(e => { vis = e[0].isIntersecting; }) : null; if (io) io.observe(box);
    const pc2 = cleanup; cleanup = () => { cancelAnimationFrame(raf); io && io.disconnect(); pc2 && pc2(); };
  }
  el.querySelectorAll('.tile[data-id]').forEach((b, i) => {
    b.style.animationDelay = i * 70 + 'ms';
    b.onclick = () => { try { sfx.tile(b.dataset.id); } catch (e) {} go(b.dataset.id); };
  });
}

/* ---------- cases ---------- */
function casesList(el) {
  bar(el, 'CASES');
  const g = document.createElement('div'); g.className = 'grid2 cs-list'; el.append(g);
  CASES.forEach((c, i) => {
    const d = document.createElement('button'); d.className = 'case'; d.style.animationDelay = Math.min(i, 8) * 40 + 'ms';
    d.innerHTML = `${c.daily ? '<span class="tag">Бесплатно</span>' : c.promo ? '<span class="tag">Промокод</span>' : ''}<span class="em"><img class="gi" src="${c.img}?v=97" alt="" draggable="false"></span><div class="nm"><span>${esc(c.n)}</span><span class="pr">${c.price ? '⭐ ' + fmt(c.price) : c.promo ? 'Промо' : '24 ч'}</span></div>`;
    d.onclick = () => go('case', c); g.append(d);
  });
}
/* кнопка «Пополнить»: бесплатные способы получить Luxcoin */
{ const tb = document.getElementById('topup'); if (tb) tb.onclick = () => openTopup(); }
function openTopup() {
  const m = modal(`<div class="g-n" style="margin-top:4px">Пополнение</div><div style="font-size:12px;color:var(--mut);margin:4px 0 14px">Как получить Luxcoin бесплатно</div>
    <div class="tu-list"><button data-a="promo"><b>🎟</b><span>Промокод<small>Введите код и получите бонус</small></span></button>
    <button data-a="tasks"><b>✅</b><span>Задания<small>Подписки и награды</small></span></button>
    <button data-a="ref"><b>👥</b><span>Рефералы<small>Приглашайте друзей</small></span></button>
    <button data-a="daily"><b>🎁</b><span>Бесплатный кейс<small>DAILY раз в сутки</small></span></button></div>`);
  m.el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; m.close(); if (a === 'promo') askPromo(() => {}); else if (a === 'daily') go('cases'); else go(a); });
}
/* окно ввода промокода: проверка и учёт активаций — на сервере (1 раз на человека, всего 1000) */
function askPromo(onOk) {
  const m = modal(`<div class="g-n" style="margin-top:4px">Промокод</div><div style="text-align:center;font-size:12px;color:var(--mut);margin:6px 0 14px">Введите промокод, чтобы открыть кейс</div>
    <input class="xf-in" id="pcode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PROMOCODE" style="text-transform:uppercase;text-align:center;letter-spacing:1px">
    <div class="pc-err" id="pcerr"></div><div class="g-act" style="grid-template-columns:1fr"><button class="btn green" id="pcgo">Активировать</button></div>`);
  const inp = $('#pcode', m.el), err = $('#pcerr', m.el), go_ = $('#pcgo', m.el);
  const msgs = { badcode: 'Неверный промокод', used: 'Вы уже использовали этот промокод', empty: 'Промокод закончился — все 1000 активаций использованы' };
  const run = async () => {
    const code = inp.value.trim();
    if (!code) { err.textContent = 'Введите промокод'; return; }
    if (!INIT) { err.textContent = 'Откройте игру через бота, чтобы ввести промокод'; return; }
    go_.disabled = true; err.textContent = '';
    try {
      const r = await api('/api/promo', { code });
      if (r && r.ok) { m.close(); notify('success'); onOk(); }
      else { err.textContent = (r && msgs[r.err]) || apiErr(r); notify('error'); go_.disabled = false; }
    } catch (e) { err.textContent = apiErr(null, e); go_.disabled = false; }
  };
  go_.onclick = run; inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  setTimeout(() => { try { inp.focus(); } catch (e) {} }, 250);
}
const TURBO_BTN = '<button class="turbo" id="turbo" aria-label="Быстрый режим"><svg viewBox="0 0 24 24"><path d="M13.5 1.5 4 13.5h6.2l-1.4 9 9.7-12.3h-6.3z" fill="currentColor"/></svg></button>';
const isTurbo = () => !!store.get('gr2_turbo', false);
function bindTurbo(el) {
  const b = $('#turbo', el); if (!b) return;
  const set = () => b.classList.toggle('on', isTurbo());
  set(); b.onclick = () => { store.set('gr2_turbo', !isTurbo()); set(); haptic('medium'); };
}
function caseScreen(el, c) {
  bar(el, c.n, 'cases');
  const mk = it => `<div class="it" style="--c:${it.c}">${ico(it)}</div>`;
  let cnt = c.daily || c.promo ? 1 : Math.min(3, Math.max(1, Number(store.get('gr2_cnt', 1)) || 1));
  el.insertAdjacentHTML('beforeend', `<img class="case-hero" src="${c.img}?v=97" alt=""><div class="reels" id="reels"></div>
    <div class="win" id="win">${c.daily ? 'Бесплатный ежедневный кейс' : c.promo ? 'Открывается по промокоду' : 'Цена: ⭐ ' + fmt(c.price)}</div><div id="act"></div>
    ${c.daily || c.promo ? '' : `<div class="chips" id="cnt">${[1, 2, 3].map(n => `<button class="chip" data-n="${n}">x${n}</button>`).join('')}</div>`}
    <div class="openrow"><button class="btn" id="go"></button>${TURBO_BTN}</div>
    <h4 class="sec">Содержимое кейса</h4>
    <div class="drops">${c.pool.map(o => o.it).sort((x, y) => y.p - x.p).map(i => `<div class="dr"><div class="ic">${ico(i)}</div><span>${i.coin ? i.p + ' Luxcoin' : esc(i.n)}<small>⭐ ${fmt(i.p)}</small></span></div>`).join('')}</div>`);
  const reels = $('#reels'), win = $('#win'), act = $('#act'), btn = $('#go'); bindTurbo(el);
  const bw = c.bait || c.pool.map(o => [o.it, o.w]);
  const bsum = bw.reduce((t, o) => t + o[1], 0);
  const filler = () => { let x = Math.random() * bsum; for (const o of bw) { x -= o[1]; if (x <= 0) return o[0]; } return bw[0][0]; };   // «байт»: на ленте дорогие подарки мелькают чаще, чем выпадают
  let busy = false, tm = 0, promoOK = false;
  const left = () => c.daily ? Math.max(0, Number(store.get('gr2_daily', 0)) + c.cd - Date.now()) : 0;
  const hms = ms => { const t = Math.ceil(ms / 1000), p = x => String(x).padStart(2, '0'); return `${p(Math.floor(t / 3600))}:${p(Math.floor(t % 3600 / 60))}:${p(t % 60)}`; };
  function tick() {
    if (busy) return;
    const l = left();
    btn.disabled = l > 0 || (c.promo && store.get('gr4_promo_done', false));
    btn.textContent = c.promo ? (store.get('gr4_promo_done', false) ? 'Промокод уже использован' : 'Ввести промокод') : c.daily ? (l > 0 ? `Доступен через ${hms(l)}` : 'Открыть бесплатно') : `Открыть${cnt > 1 ? ' ×' + cnt : ''} за ⭐ ${fmt(c.price * cnt)}`;
    if (l > 0 && !tm) tm = setInterval(tick, 1000); else if (l <= 0 && tm) { clearInterval(tm); tm = 0; }
    iconify(btn);
  }
  cleanup = () => { clearInterval(tm); tm = 0; };
  const paint = () => {
    reels.className = 'reels' + (cnt > 1 ? ' multi' : '');
    reels.innerHTML = Array.from({ length: cnt }, () => `<div class="reel-wrap"><div class="reel">${Array.from({ length: 14 }, () => mk(filler())).join('')}</div></div>`).join('');
    tick();
    el.querySelectorAll('#cnt .chip').forEach(b => b.classList.toggle('on', Number(b.dataset.n) === cnt));
    iconify(btn);
  };
  el.querySelectorAll('#cnt .chip').forEach(b => b.onclick = () => { if (busy) return; cnt = Number(b.dataset.n); store.set('gr2_cnt', cnt); act.innerHTML = ''; win.textContent = `Цена: ⭐ ${fmt(c.price)}`; paint(); haptic(); });
  paint();
  btn.onclick = async () => {
    if (busy) return;
    if (c.promo && !promoOK) return askPromo(() => { promoOK = true; btn.onclick(); });
    const n = cnt;
    if (c.promo) promoOK = false;   // бесплатно: активация уже учтена на сервере
    else if (c.daily) { if (left() > 0) return tick(); store.set('gr2_daily', Date.now()); }
    else if (!spend(c.price * n)) return;
    busy = true; btn.disabled = true; act.innerHTML = ''; win.textContent = '';
    const prizes = Array.from({ length: n }, () => rollCase(c));
    const gifts = prizes.filter(p => !p.coin).map(p => addGift(p.n));   // подарки — в инвентарь, монеты — сразу на баланс
    const coinSum = prizes.reduce((t, p) => t + (p.coin ? p.p : 0), 0);
    if (coinSum) { state.balance += coinSum; save(); }
    if (c.promo) { store.set('gr4_promo_done', true); api('/api/promo', { done: 1 }).catch(() => {}); }   // приз уже выдан — фиксируем использование
    const fast = isTurbo(), N = 52, stop = 44, strips = [...reels.querySelectorAll('.reel')];
    strips.forEach((reel, k) => {
      reel.style.transition = 'none'; reel.style.transform = 'translate3d(0,0,0)';
      reel.innerHTML = Array.from({ length: N }, (_, i) => i === stop ? prizes[k] : filler()).map(mk).join('');
    });
    void reels.offsetWidth;
    strips.forEach((reel, k) => {
      const w = reel.parentElement.offsetWidth, tgt = reel.children[stop];   // реальная позиция призового предмета
      const off = tgt.offsetLeft + tgt.offsetWidth / 2 - w / 2 + rnd(-tgt.offsetWidth * .3, tgt.offsetWidth * .3);
      reel.style.transition = fast ? `transform ${.85 + k * .12}s cubic-bezier(.2,.7,.15,1)` : `transform ${4.6 + k * .45}s cubic-bezier(.1,.75,.12,1)`;
      reel.style.transform = `translate3d(${-off}px,0,0)`;
    });
    let iv = 0; { const T0 = Date.now(), TT = fast ? 1100 + n * 120 : 4800 + n * 450; let nx = 0;
      iv = setInterval(() => { const e = Date.now() - T0; if (e < nx) return; const p = Math.min(1, e / TT); nx = e + 55 + 260 * Math.pow(p, 2.2); if (!fast) haptic('light'); }, 25); }
    await sleep(fast ? 1100 + n * 120 : 4800 + n * 450); clearInterval(iv);
    if (!el.isConnected) return;
    notify('success'); sfx.win();
    const sum = prizes.reduce((s, p) => s + p.p, 0), gsum = prizes.reduce((s, p) => s + (p.coin ? 0 : p.p), 0);
    if (coinSum) bump();
    win.innerHTML = n === 1 ? `<div class="pop" style="color:${prizes[0].c}">${prizes[0].coin ? '+' + prizes[0].p + ' ⭐' : esc(prizes[0].n) + ' · ⭐ ' + fmt(prizes[0].p)}</div>`
      : `<div class="pop">${prizes.map(p => `<span style="color:${p.c}">${p.coin ? '+' + p.p : esc(p.n)}</span>`).join(' · ')} · ⭐ ${fmt(sum)}</div>`;
    act.innerHTML = gifts.length ? `<button class="btn green sm" id="sell">${gifts.length > 1 ? 'Продать всё' : 'Продать'} за ⭐ ${fmt(gsum)}</button>` : '';
    if (gifts.length) $('#sell').onclick = () => {
      let v = 0; gifts.forEach(g => { if (invGift(g.id)) v += sellGift(g.id); });
      if (!v) return; toast(`+${fmt(v)} ⭐ на баланс`); act.innerHTML = ''; haptic('medium');
    };
    winSheet({ title: n > 1 ? 'Ваши призы' : 'Вам выпало', item: n === 1 && !prizes[0].coin ? prizes[0].n : null, items: n > 1 ? prizes.map(p => p.n) : null, amount: (n === 1 && prizes[0].coin) || n > 1 ? sum : null, chip: n > 1 ? `Открыто ${n} · ${rcI} ${fmt(sum)}` : `Кейс ${esc(c.n)}`, sell: gifts.length ? 1 : 0 });
    busy = false; tick();
  };
}

/* ---------- upgrade ---------- */
const up = { items: [], want: null, bal: 0 };
const UP_MAX = 80, UP_BAL_MAX = 250000;   // максимум Luxcoin в ставке — только в апгрейде
const stakeOf = () => {
  up.items = up.items.filter(id => invGift(id));
  const gs = up.items.map(id => invGift(id)), its = gs.map(g => ITEM(g.n));
  return { gs, its, S: its.reduce((t, i) => t + i.p, 0) + (up.bal || 0) };
};
const chanceOf = (S, w) => Math.min(UP_MAX, Math.max(0.01, (S / w.p) * 90));
function upgradeScreen(el) {
  bar(el, 'UPGRADER');
  up.bal = Math.min(Math.max(0, Math.floor(up.bal || 0)), Math.floor(state.balance), UP_BAL_MAX);
  let { gs: mgs, its: mis, S } = stakeOf();
  let wi = up.want ? ITEM(up.want) : null;
  if (wi && wi.p <= S) { wi = null; up.want = null; }
  const CH = '<svg viewBox="0 0 24 24" class="ugc"><path class="c1" d="M5 11.5l7-7 7 7" /><path class="c2" d="M5 19l7-7 7 7"/></svg>';
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * 6 * Math.PI / 180, r1 = i % 5 ? 46.2 : 45, r2 = 47.8; return `<line x1="${50 + r1 * Math.cos(a)}" y1="${50 + r1 * Math.sin(a)}" x2="${50 + r2 * Math.cos(a)}" y2="${50 + r2 * Math.sin(a)}"/>`; }).join('');
  el.insertAdjacentHTML('beforeend', `<div class="ug">
    <div class="ug-tools">${TURBO_BTN}<span>Быстрый апгрейд</span></div>
    <div class="ring ug-ring"><svg viewBox="0 0 100 100"><defs><linearGradient id="ug" gradientUnits="userSpaceOnUse" x1="10" y1="90" x2="90" y2="10"><stop offset="0" stop-color="#3ee4c7"/><stop offset=".55" stop-color="#4aff9e"/><stop offset="1" stop-color="#5cf6a4"/></linearGradient></defs>
      <g stroke="#7fffbb" stroke-opacity=".28" stroke-width=".4">${ticks}</g>
      <circle cx="50" cy="50" r="43.4" fill="none" stroke="#5befa0" stroke-opacity=".35" stroke-width=".35" style="stroke:#5befa0"/>
      <circle cx="50" cy="50" r="38" fill="none" style="stroke:#192c22" stroke-width="9"/>
      <circle id="rarc" cx="50" cy="50" r="38" fill="none" stroke="url(#ug)" stroke-width="9" stroke-linecap="butt" stroke-dasharray="0 238.76" style="transform-origin:50px 50px;transform:rotate(180deg);transition:stroke-dasharray .45s var(--ease),transform .45s var(--ease)"/>
      <circle cx="50" cy="50" r="29" style="fill:#0d1220;stroke:#ffffff14" stroke-width=".5"/></svg>
      <div class="ug-chev">${CH}</div>
      <div class="hand" id="hand"><i class="head"></i></div><div class="num"><b id="rnum"></b><small id="rx"></small></div></div>
    <div class="ug-cards">
      <div class="ug-col"><button class="ug-card" id="mine"></button>
        <div class="ug-money"><label>＋ Luxcoin к ставке</label><input id="ubal" type="number" inputmode="numeric" min="20" placeholder="0" value="${up.bal || ''}"><div class="ug-q"><button data-q="0.5">½</button><button data-q="2">×2</button><button id="umax">MAX</button></div></div></div>
      <div class="ug-col"><button class="ug-card" id="want"></button>
        <div class="ug-stat"><div><span>Шанс</span><b id="ugch">—</b></div><div><span>Множитель</span><b id="ugx">—</b></div></div></div>
    </div>
    <p class="sub" style="margin:14px 0 12px">Чем больше ставка, тем выше шанс (максимум ${UP_MAX}%)</p>
    <button class="btn ug-go" id="go"></button></div>`);
  bindTurbo(el);
  const ubal = $('#ubal'), rnum = $('#rnum'), rx = $('#rx'), goB = $('#go'), wantB = $('#want'), ringEl = $('.ring', el);
  const CHV = '<svg viewBox="0 0 24 24" class="ugc"><path class="c1" d="M5 11.5l7-7 7 7"/><path class="c2" d="M5 19l7-7 7 7"/></svg>';
  const mineHtml = its => its.length ? `<span class="mi">${its.slice(0, 3).map(i => ico(i)).join('')}</span><b>${its.length > 1 ? its.length + ' шт' : esc(its[0].n)}</b><small>⭐ ${fmt(its.reduce((t, i) => t + i.p, 0))}</small>` : `${CHV}<b>Твой предмет</b><small>выбрать из инвентаря</small>`;
  const wantHtml = i => i ? `<span class="mi">${ico(i)}</span><b>${esc(i.n)}</b><small>⭐ ${fmt(i.p)}</small>` : `${CHV}<b>Что получить</b><small>выбрать цель</small>`;
  let chance = 0, shownC = 0, tw = 0;
  const fmtC = c => c ? (c < 1 ? c.toFixed(2) : c.toFixed(1)) + '%' : '';
  const setPct = c => {                                     // проценты плавно «пересчитываются» к новому значению
    cancelAnimationFrame(tw); const from = shownC, t0 = performance.now();
    if (!c || !from || Math.abs(c - from) < .05) { shownC = c; rnum.textContent = fmtC(c); return; }
    const step = now => { const k = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - k, 3); shownC = from + (c - from) * e; rnum.textContent = fmtC(k < 1 ? shownC : c); if (k < 1 && rnum.isConnected) tw = requestAnimationFrame(step); else shownC = c; };
    tw = requestAnimationFrame(step);
  };
  let lastM = '', lastW = '';
  const paint = () => {
    ({ gs: mgs, its: mis, S } = stakeOf());
    if (wi && wi.p <= S) { wi = null; up.want = null; }
    { const h = mineHtml(mis); if (h !== lastM) { lastM = h; $('#mine').innerHTML = h; $('#mine').classList.remove('pop'); void $('#mine').offsetWidth; $('#mine').classList.add('pop'); } $('#mine').classList.toggle('has', !!mis.length); }
    { const h = wantHtml(wi); if (h !== lastW) { lastW = h; wantB.innerHTML = h; wantB.classList.remove('pop'); void wantB.offsetWidth; wantB.classList.add('pop'); } wantB.classList.toggle('has', !!wi); }
    chance = S ? (wi ? chanceOf(S, wi) : 0) : 0;
    $('#rarc').style.strokeDasharray = `${chance / 100 * 238.76} 238.76`; $('#rarc').style.transform = `rotate(${180 - chance / 100 * 180}deg)`;
    const pc = chance ? (chance < 1 ? chance.toFixed(2) : chance.toFixed(1)) + '%' : '', xs = chance ? `x${wi.p / S >= 1000 ? fmt(Math.round(wi.p / S)) : (wi.p / S).toFixed(2)}` : '';
    setPct(chance); rx.textContent = xs || (S ? `ставка ⭐ ${fmt(S)}` : ''); ringEl.classList.toggle('has', !!chance);
    $('#ugch').textContent = pc || '—'; $('#ugx').textContent = xs || '—';
    goB.innerHTML = !S ? 'Добавьте предмет или Luxcoin' : !wi ? 'Выберите, что получить' : `${CHV}<span>Улучшить</span>`; goB.classList.toggle('rdy', !!(S && wi));
  };
  const setBal = v => { up.bal = Math.min(Math.max(0, Math.floor(Number(v) || 0)), Math.floor(state.balance), UP_BAL_MAX); paint(); };
  ubal.addEventListener('input', () => { setBal(ubal.value); if (Number(ubal.value) > up.bal) ubal.value = up.bal || ''; });
  el.querySelectorAll('.ug-q [data-q]').forEach(b => b.onclick = () => { setBal(Math.max(20, (up.bal || 20) * b.dataset.q)); ubal.value = up.bal || ''; });
  $('#umax').onclick = () => { setBal(state.balance); ubal.value = up.bal || ''; haptic(); };
  $('#mine').onclick = () => go('pick', 'mine');
  wantB.onclick = () => S ? go('pick', 'want') : toast('Сначала добавьте подарок или Luxcoin');
  paint();
  let busy = false;
  goB.onclick = async () => {
    if (busy) return;
    if (!S) return toast('Добавьте подарок или Luxcoin');
    if (up.bal > 0 && up.bal < 20) return toast('Минимум 20 ⭐ Luxcoin');
    if (!wi) return go('pick', 'want');
    if (mgs.some(g => !invGift(g.id))) return toast('Подарок уже недоступен');
    if (up.bal > state.balance) return toast('Недостаточно ⭐');
    if (up.bal > 0 && !spend(up.bal)) return;
    busy = true; goB.disabled = true; ubal.disabled = true; sfx.upg();
    const ok = Math.random() * 100 < chance;
    if (mgs.length) { const ids = new Set(mgs.map(g => g.id)); state.inv = state.inv.filter(x => !ids.has(x.id)); }
    if (ok) addGift(wi.n); save(); // результат сохраняем сразу
    const hand = $('#hand'), ring = $('.ring'); hand.classList.add('on');
    const arc = chance / 100 * 360, lo = 180 - arc / 2, hi = 180 + arc / 2;      // зона успеха — снизу, от центра низа в обе стороны
    const mg6 = Math.min(6, arc / 3);                       // отступ от краёв, чтобы кончик стрелки не «касался» границы
    let th;
    if (ok) th = rnd(lo + mg6, hi - mg6);
    else {
      const len = 360 - arc - 12;                           // свободная часть круга (через верх)
      th = Math.random() < .45 ? (Math.random() < .5 ? hi + 6 + rnd(0, Math.min(40, len / 2)) : lo - 6 - rnd(0, Math.min(40, len / 2))) : hi + 6 + rnd(0, len);   // часто «чуть-чуть не хватило»
      th = ((th % 360) + 360) % 360;
    }
    hand.style.transition = 'none'; hand.style.transform = 'rotate(0deg)'; void hand.offsetWidth;
    const fast = isTurbo();
    hand.style.willChange = 'transform'; hand.style.transition = fast ? 'transform 1.6s cubic-bezier(.2,.7,.2,1)' : 'transform 6.6s cubic-bezier(.22,.6,.12,1)'; hand.style.transform = `rotate(${360 * (fast ? 3 : 5) + th}deg)`;
    ring.classList.add('spin'); try { tg.HapticFeedback.impactOccurred('medium'); } catch (e) {}
    await sleep(fast ? 1750 : 6750);
    hand.style.willChange = ''; ring.classList.remove('spin'); ring.classList.add(ok ? 'win' : 'lose'); if (ok) burst(ring);
    notify(ok ? 'success' : 'error'); ok ? sfx.win() : sfx.lose();
    if (ok) winSheet({ title: 'Апгрейд удался', item: wi.n, chip: `Ставка ${rcI} ${fmt(S)} · x${(wi.p / S).toFixed(2)}` }); else toast('💥 Неудача, ставка сгорела');
    up.items = [];                                    // подарки-ставка использованы; желаемый предмет и сумма остаются
    up.bal = Math.min(up.bal || 0, Math.floor(state.balance), UP_BAL_MAX); ubal.value = up.bal || '';
    await sleep(1300);
    if (!el.isConnected) return;
    ring.classList.remove('win', 'lose'); hand.classList.remove('on'); hand.style.transition = 'none'; hand.style.transform = 'rotate(0deg)';
    ubal.disabled = false; goB.disabled = false; busy = false; paint();
  };
}
function burst(host) {
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('span'); s.className = 'spark';
    const ang = Math.random() * 6.283, d = 80 + Math.random() * 70;
    s.style.setProperty('--x', Math.cos(ang) * d + 'px'); s.style.setProperty('--y', Math.sin(ang) * d + 'px');
    s.style.background = ['#ffc83d', '#35d07f', '#fff', '#7aa8ff'][i % 4]; host.append(s); setTimeout(() => s.remove(), 1000);
  }
}
function pickScreen(el, kind) {
  bar(el, kind === 'mine' ? 'Ваши подарки' : 'Желаемый подарок', 'upgrade');
  const { S } = stakeOf();
  const g = document.createElement('div'); g.className = 'grid2'; el.append(g);
  let list;
  if (kind === 'mine') list = state.inv.map(x => ({ id: x.id, it: ITEM(x.n) })).sort((a, b) => a.it.p - b.it.p);
  else list = ITEMS.filter(i => i.p > S).sort((a, b) => a.p - b.p).map(i => ({ id: i.n, it: i }));
  if (!list.length) { g.innerHTML = kind === 'mine' ? '<div class="empty"><b>📭</b>Пока пусто. Откройте кейс.</div>' : '<div class="empty"><b>📭</b>Нет подарков дороже вашей ставки.</div>'; return; }
  let done, info;
  if (kind === 'mine') {
    const row = document.createElement('div'); row.className = 'pk-bar';
    row.innerHTML = '<button class="btn sm" id="pkok"></button><button class="pk-clr" id="pkclr">Сбросить</button>'; el.insertBefore(row, g);
    done = $('#pkok', row); info = () => { const n = up.items.length, sum = up.items.reduce((t, id) => t + ITEM(invGift(id).n).p, 0); done.textContent = n ? `Готово · ${n} шт · ⭐ ${fmt(sum)}` : 'Готово'; };
    done.onclick = () => go('upgrade');
    $('#pkclr', row).onclick = () => { up.items = []; g.querySelectorAll('.case.sel').forEach(x => x.classList.remove('sel')); info(); haptic(); };
    info();
  }
  list.forEach((o, i) => {
    const b = document.createElement('button'); b.className = 'case' + (kind === 'mine' && up.items.includes(o.id) ? ' sel' : ''); b.style.animationDelay = Math.min(i, 8) * 35 + 'ms';
    const ch = kind === 'want' ? chanceOf(S, o.it) : 0;
    b.innerHTML = `<span class="em" style="height:64px;animation:none">${ico(o.it)}</span><div class="nm"><span>${o.it.n}</span><span class="pr">⭐ ${fmt(o.it.p)}</span></div>${kind === 'want' ? `<div class="pk-ch">x${(o.it.p / S).toFixed(2)} · ${ch < 1 ? ch.toFixed(2) : ch.toFixed(1)}%</div>` : '<i class="pk-ok">✓</i>'}`;
    b.onclick = () => {
      if (kind === 'mine') { const k = up.items.indexOf(o.id); if (k < 0 && up.items.length >= 3) { notify('error'); return toast('В апгрейд можно положить максимум 3 подарка'); } if (k >= 0) up.items.splice(k, 1); else up.items.push(o.id); up.want = null; b.classList.toggle('sel', k < 0); info(); haptic(); }
      else { up.want = o.id; go('upgrade'); }
    };
    g.append(b);
  });
}

/* ---------- ракета (спрайт из видео) ---------- */
const RK = { img: null, ok: false, FR: 360, COLS: 10, N: 90, FPS: 30 };
function loadRocket() {
  if (RK.img) return; RK.img = new Image(); RK.img.onload = () => { RK.ok = true; }; RK.img.onerror = () => {}; RK.img.src = 'rocket.webp?v=97';
}
function drawRocket(ctx, x, y, size, t, alpha, rot) {
  if (!RK.ok) { ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${size * .55}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🚀', x, y); ctx.restore(); return; }
  const ff = t / 1000 * RK.FPS, f = Math.floor(ff) % RK.N, g = (f + 1) % RK.N, fr = ff - Math.floor(ff);   // плавное перетекание кадров (без дёрганья)
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = alpha; ctx.drawImage(RK.img, (f % RK.COLS) * RK.FR, Math.floor(f / RK.COLS) * RK.FR, RK.FR, RK.FR, -size / 2, -size / 2, size, size);
  ctx.globalAlpha = alpha * fr; ctx.drawImage(RK.img, (g % RK.COLS) * RK.FR, Math.floor(g / RK.COLS) * RK.FR, RK.FR, RK.FR, -size / 2, -size / 2, size, size); ctx.restore();
}

/* ---------- crash (онлайн, общий сервер) ---------- */
/* рост иксa ускоряется: x = exp(K1·t + K2·t²), максимум x100 */
const CRASH_K1 = 0.12, CRASH_K2 = 0.004, CRASH_MAX = 100;
const crashMult = ms => { const t = Math.max(0, ms) / 1000; return Math.min(CRASH_MAX, Math.floor(Math.exp(CRASH_K1 * t + CRASH_K2 * t * t) * 100) / 100); };
const crashTime = x => { const L = Math.log(x); return (-CRASH_K1 + Math.sqrt(CRASH_K1 * CRASH_K1 + 4 * CRASH_K2 * L)) / (2 * CRASH_K2) * 1000; };
/* Онлайн-режим (общие раунды на сервере) временно выключен. Чтобы вернуть: ONLINE = true */
const ONLINE = false;
const OFFLINE_TXT = ONLINE ? 'Офлайн-режим · сервер не найден' : 'Офлайн-режим';
const LIVE_BADGE = ONLINE ? '<span class="live">ONLINE</span>' : '';
const apiBase = () => { try { return new URLSearchParams(location.search).get('api') || ''; } catch (e) { return ''; } };

/* огромные иксы редкие; история живёт, пока открыт бот (новый запуск — новая история) */
const genCrash = () => { let x = 0.95 / (1 - Math.random() * 0.9993); if (x > 8) x = 8 + (x - 8) * 0.3; return Math.min(CRASH_MAX, Math.max(1, +x.toFixed(2))); };
const CRASH_HIST = Array.from({ length: 9 }, genCrash);

/* офлайн-сервер: тот же протокол, но раунды крутятся прямо в телефоне */
function localServer(onMsg) {
  let phase = 'wait', round = 0, until = 0, t0 = 0, crashAt = 2, crashMs = 0, bet = null, closed = false;
  const timers = [], hist = CRASH_HIST;
  const T = (fn, ms) => timers.push(setTimeout(fn, ms));
  const emit = m => { if (!closed) onMsg(m); };
  const me = { uid: 'me', name: TGU ? (TGU.username ? '@' + TGU.username : TGU.first_name || 'Игрок') : 'Игрок', photo: (TGU && TGU.photo_url) || '' };
  const newRound = first => {
    round++; phase = 'wait'; bet = null;
    crashAt = genCrash(); crashMs = crashTime(crashAt); until = Date.now() + 6000;
    if (!first) emit({ t: 'round', round, until, now: Date.now() });
    T(() => {
      phase = 'fly'; t0 = Date.now(); emit({ t: 'fly', t0 });
      T(() => { phase = 'crash'; hist.push(crashAt); emit({ t: 'crash', at: crashAt }); T(() => newRound(false), 3500); }, crashMs);
    }, 6000);
  };
  newRound(true);
  T(() => emit({ t: 'welcome', now: Date.now(), you: 'me', online: 1, phase, round, until, t0, crash_at: null, history: hist.slice(-9), bets: [] }), 0);
  return {
    local: true,
    send(m) {
      if (m.t === 'bet') {
        if (phase !== 'wait' || bet || !(m.amount >= 20)) return emit({ t: 'err', code: 'bet', msg: 'Ставка не принята' });
        bet = { amount: m.amount, mult: null }; emit({ t: 'bet', uid: me.uid, name: me.name, photo: me.photo, amount: m.amount });
      } else if (m.t === 'cancel') {
        if (phase === 'wait' && bet) { const a = bet.amount; bet = null; emit({ t: 'refund', amount: a }); emit({ t: 'unbet', uid: me.uid }); }
      } else if (m.t === 'cash') {
        if (phase !== 'fly' || !bet || bet.mult != null) return;
        const el = Date.now() - t0; if (el >= crashMs) return emit({ t: 'err', code: 'late', msg: 'Слишком поздно' });
        let mu = crashMult(el); if (m.auto >= 1.01) mu = Math.min(mu, +m.auto); bet.mult = mu;
        emit({ t: 'cash_ok', mult: mu, payout: Math.floor(bet.amount * mu) }); emit({ t: 'cash', uid: me.uid, mult: mu });
      }
    },
    close() { closed = true; timers.forEach(clearTimeout); },
  };
}

/* подключение к общему серверу; null — если сервера нет или он недоступен */
function connectServer(onMsg, onClose, game, room) {
  return new Promise(res => {
    const api = ONLINE ? apiBase() : ''; if (!api) return res(null);
    let ws, done = false, opened = false, helloAt = 0;
    const fin = v => { if (!done) { done = true; res(v); } };
    const timer = setTimeout(() => { try { ws && ws.close(); } catch (e) {} fin(null); }, 5000);
    try { ws = new WebSocket(api.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws?game=' + game + '&room=' + room); } catch (e) { clearTimeout(timer); return fin(null); }
    ws.onopen = () => { helloAt = Date.now(); ws.send(JSON.stringify({ t: 'hello', init: INIT })); };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'welcome' && !opened) {
        opened = true; clearTimeout(timer); m.rtt = Date.now() - helloAt;
        fin({ send: o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }, close: () => { ws.onclose = null; try { ws.close(); } catch (x) {} } });
      }
      onMsg(m);
    };
    ws.onerror = () => {};
    ws.onclose = () => { clearTimeout(timer); if (!opened) fin(null); else onClose && onClose(); };
  });
}

function crashScreen(el) {
  bar(el, 'CRASH');
  el.insertAdjacentHTML('beforeend', `<div id="rooms"></div><div class="net" id="net"><i></i><span id="netTxt">Подключение…</span></div>
    <div class="hist" id="hist"></div>
    <div class="crash-box"><canvas id="cv"></canvas><div class="mult" id="mult">Старт…</div></div>
    <div class="stk"><button class="stk-b stk-g" id="stkG"><span>Ставка</span><svg viewBox="0 0 24 24" class="stk-ic"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 110-5c2.5 0 4 2.5 4 5zm0 0h4a2.5 2.5 0 100-5c-2.5 0-4 2.5-4 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><em id="stkGv"></em></button><button class="stk-b stk-r" id="stkR"><span>Ставка</span><i class="rc"></i><em id="stkRv"></em></button></div><input id="bet" type="hidden" value="50">
    <div class="auto"><span>Авто-вывод</span><label class="ax"><input id="auto" type="number" inputmode="decimal" step="0.01" min="1.01" max="100"><b>x</b></label><button class="sw" id="autoSw" aria-label="Авто-вывод"><i></i></button></div>
    <button class="btn" id="go" disabled>Подключение…</button>
    <div class="bhd"><h4 class="sec" style="margin:0">Ставки</h4><span id="bcount"></span></div>
    <div class="bets" id="bets"></div>`);
  const room = getRoom(); if (ONLINE) roomChips($('#rooms'), room, () => go('crash'));
  const cv = $('#cv'), ctx = cv.getContext('2d'), multEl = $('#mult'), goBtn = $('#go'), histEl = $('#hist'), betIn = $('#bet'), betsEl = $('#bets');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.max(10, cv.offsetWidth) * dpr; cv.height = Math.max(10, cv.offsetHeight) * dpr;
  const W = cv.width, H = cv.height;
  /* ставка: подарки (левая кнопка) + Luxcoin (правая) */
  let GS = [], stk = null;
  const gsum = () => GS.reduce((t, id) => { const g = invGift(id); return t + (g ? ITEM(g.n).p : 0); }, 0);
  const stkPaint = () => {
    GS = GS.filter(id => invGift(id));
    const gv = $('#stkGv'), rv = $('#stkRv');
    gv.innerHTML = GS.length ? `${GS.length} шт · ${fmt(gsum())} ${rcI}` : ''; $('#stkG').classList.toggle('has', !!GS.length);
    rv.innerHTML = Number(betIn.value) > 0 ? `${fmt(Number(betIn.value))} ${rcI}` : ''; $('#stkR').classList.toggle('has', Number(betIn.value) > 0);
  };
  const stkLock = () => el.querySelectorAll('.stk-b').forEach(b => b.disabled = betIn.disabled);
  const returnStake = () => { if (!stk) return; state.balance += stk.rc; stk.names.forEach(n => addGift(n)); stk = null; save(); bump(); stkPaint(); };
  $('#stkR').onclick = () => {
    if (betIn.disabled) return;
    const m = modal(`<div class="g-n" style="margin-top:4px">Ставка Luxcoin</div><div style="font-size:12px;color:var(--mut);margin:4px 0 12px">Максимум ${fmt(MAXBET)} · у вас ${fmt(Math.floor(state.balance))}</div>
      <input class="stk-in" id="stkIn" type="number" inputmode="numeric" min="0" value="${Number(betIn.value) || ''}" placeholder="0">
      <div class="stk-q"><button data-m="0.5">½</button><button data-m="2">×2</button><button data-v="20">20</button><button data-v="100">100</button><button data-v="500">500</button><button data-v="max">MAX</button></div>
      <button class="btn" id="stkOk" style="margin-top:14px">Готово</button>`);
    const inp = m.el.querySelector('#stkIn');
    m.el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { inp.value = Math.min(MAXBET, Math.max(20, Math.floor((Number(inp.value) || 20) * b.dataset.m))); haptic(); });
    m.el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { inp.value = b.dataset.v === 'max' ? Math.min(MAXBET, Math.max(0, Math.floor(state.balance))) : b.dataset.v; haptic(); });
    m.el.querySelector('#stkOk').onclick = () => { betIn.value = Math.max(0, Math.min(MAXBET, Math.floor(Number(inp.value) || 0))); stkPaint(); m.close(); };
  };
  $('#stkG').onclick = () => {
    if (betIn.disabled) return;
    const sel = new Set(GS), list = state.inv.map(g => ({ g, it: ITEM(g.n) })).sort((a, b) => a.it.p - b.it.p);
    const m = modal(`<div class="g-n" style="margin-top:4px">Ставка подарками</div><div style="font-size:12px;color:var(--mut);margin:4px 0 10px">Выберите до 5 подарков</div>
      ${list.length ? `<div class="stk-grid">${list.map(o => `<button class="stk-it${sel.has(o.g.id) ? ' sel' : ''}" data-id="${o.g.id}"><span class="stk-art">${ico(o.it)}</span><b>${esc(o.it.n)}</b><small>${fmt(o.it.p)} ${rcI}</small></button>`).join('')}</div>` : '<div class="empty" style="padding:20px 0"><b>📭</b>Подарков пока нет. Откройте кейс.</div>'}
      <button class="btn" id="stkOk" style="margin-top:14px"></button><button class="pk-clr" id="stkClr" style="margin-top:8px">Сбросить</button>`);
    const ok = m.el.querySelector('#stkOk'), info = () => { const n = sel.size, sum = [...sel].reduce((t, id) => t + ITEM(invGift(id).n).p, 0); ok.innerHTML = n ? `Готово · ${n} шт · ${fmt(sum)} ${rcI}` : 'Готово'; };
    info();
    m.el.querySelectorAll('.stk-it').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      if (sel.has(id)) { sel.delete(id); b.classList.remove('sel'); } else { if (sel.size >= 5) { notify('error'); return toast('Максимум 5 подарков'); } sel.add(id); b.classList.add('sel'); }
      haptic(); info();
    });
    m.el.querySelector('#stkClr').onclick = () => { sel.clear(); m.el.querySelectorAll('.stk-it.sel').forEach(x => x.classList.remove('sel')); info(); };
    ok.onclick = () => { GS = [...sel]; stkPaint(); m.close(); };
  };
  stkPaint();

  const autoIn = $('#auto'), autoSw = $('#autoSw');
  let AU = store.get('gr2_auto', { on: false, v: 2 }); if (!AU || typeof AU !== 'object') AU = { on: false, v: 2 };
  autoIn.value = (Number(AU.v) >= 1.01 ? Number(AU.v) : 2).toFixed(2); autoSw.classList.toggle('on', !!AU.on);
  const autoVal = () => Math.min(100, Math.max(1.01, Number(autoIn.value) || 2));
  const autoSave = () => { AU = { on: AU.on, v: autoVal() }; store.set('gr2_auto', AU); };
  autoIn.onchange = () => { autoIn.value = autoVal().toFixed(2); autoSave(); };
  autoSw.onclick = () => { AU.on = !AU.on; autoSw.classList.toggle('on', AU.on); autoSave(); haptic(); toast(AU.on ? `Авто-вывод на x${autoVal().toFixed(2)}` : 'Авто-вывод выключен'); };
  loadRocket();
  const G = { phase: 'wait', until: 0, t0: 0, crashAt: 1, offset: 0, me: null, crashTs: 0 };
  const bets = new Map();
  let rkx = 0, rky = 0, myBet = 0, myCashed = false, myPayout = 0, pending = 0, cashSent = false, net = null, alive = true, raf = 0, tail = [], lastBtn = '';
  const srv = () => Date.now() + G.offset;
  const fl = v => (Math.floor(v * 100) / 100).toFixed(2);

  const addHist = v => { histEl.insertAdjacentHTML('afterbegin', `<span class="${v >= 10 ? 'y' : v >= 2 ? 'h' : 'l'}">${fl(v)}x</span>`); while (histEl.children.length > 9) histEl.lastChild.remove(); };
  const setNet = (online, n) => {
    $('#net').className = 'net ' + (online ? 'on' : 'off');
    $('#netTxt').textContent = online ? `Сервер ${room} · онлайн: ${n || 1}` : OFFLINE_TXT;
  };

  function renderBets() {
    const arr = [...bets.entries()].sort((a, b) => b[1].amount - a[1].amount).slice(0, 40);
    const sum = [...bets.values()].reduce((s, b) => s + b.amount, 0);
    $('#bcount').textContent = bets.size ? `${bets.size} · ⭐ ${fmt(sum)}` : '';
    betsEl.innerHTML = arr.length ? arr.map(([uid, b]) => {
      const st = b.mult != null ? 'win' : b.lost ? 'lose' : '';
      const right = b.mult != null ? `x${fl(b.mult)}<br>+⭐ ${fmt(b.amount * b.mult - b.amount)}` : b.lost ? `−⭐ ${fmt(b.amount)}` : '';
      const ini = esc((b.name.replace('@', '')[0] || '?').toUpperCase());
      return `<div class="brow ${st}"><span class="bav"><b>${ini}</b>${b.photo ? `<img src="${esc(b.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
        <span class="bn">${esc(b.name)}${uid === G.me ? ' (вы)' : ''}<small>⭐ ${fmt(b.amount)}</small></span><span class="br">${right}</span></div>`;
    }).join('') : '<div class="empty" style="padding:16px 0">Ставок пока нет</div>';
  }

  function onMsg(m) {
    if (!alive) return;
    switch (m.t) {
      case 'welcome': {
        G.me = m.you; G.offset = m.now + (m.rtt || 0) / 2 - Date.now();
        G.phase = m.phase; G.until = m.until; G.t0 = m.t0; G.crashAt = m.crash_at || 1;
        bets.clear(); (m.bets || []).forEach(b => bets.set(b.uid, { name: b.name, photo: b.photo, amount: b.amount, mult: b.mult, lost: m.phase === 'crash' && b.mult == null }));
        histEl.innerHTML = ''; (m.history || []).forEach(addHist);
        const mine = bets.get(G.me); myBet = mine ? mine.amount : 0; myCashed = !!(mine && mine.mult != null); myPayout = myCashed ? Math.floor(mine.amount * mine.mult) : 0; pending = 0; cashSent = false;
        if (G.phase === 'crash') { multEl.textContent = fl(G.crashAt) + 'x'; multEl.classList.add('lose'); }
        setNet(!net || !net.local, m.online); renderBets(); break;
      }
      case 'round':
        G.phase = 'wait'; G.crashTs = 0; G.until = m.until; bets.clear(); myBet = 0; myCashed = false; myPayout = 0; cashSent = false; tail = [];
        multEl.classList.remove('lose'); renderBets(); break;
      case 'fly': G.phase = 'fly'; G.t0 = m.t0; stk = null; break;
      case 'crash':
        G.phase = 'crash'; G.crashTs = Date.now(); G.crashAt = m.at; bets.forEach(b => { if (b.mult == null) b.lost = true; });
        addHist(m.at); multEl.textContent = fl(m.at) + 'x'; multEl.classList.add('lose');
        if (myBet && !myCashed) notify('error'); renderBets(); break;
      case 'bet':
        bets.set(m.uid, { name: m.name, photo: m.photo, amount: m.amount, mult: null, lost: false });
        if (m.uid === G.me) { myBet = m.amount; pending = 0; }
        renderBets(); break;
      case 'unbet': bets.delete(m.uid); if (m.uid === G.me) myBet = 0; renderBets(); break;
      case 'refund': if (stk) returnStake(); else { state.balance += m.amount; save(); } break;
      case 'cash': { const b = bets.get(m.uid); if (b) b.mult = m.mult; renderBets(); break; }
      case 'cash_ok': {
        const pz = crashPrize(m.payout);                                 // от 450 ⭐ выигрыш выдаётся NFT-подарком (ближайшим по цене), остаток — монетами
        if (pz) { addGift(pz.n); state.balance += m.payout - pz.p; } else state.balance += m.payout;
        save(); bump(); myCashed = true; myPayout = m.payout;
        notify('success'); winSheet({ title: 'Вы забрали выигрыш', item: pz ? pz.n : null, amount: pz ? null : m.payout, plus: pz ? m.payout - pz.p : 0, chip: `Ставка ${rcI} ${fmt(myBet)} · x${(m.payout / (myBet || 1)).toFixed(2)}` }); if (pz) sfx.win(); break; }
      case 'online': setNet(!net || !net.local, m.n); break;
      case 'err':
        if (m.code === 'bet' && pending) { if (stk) returnStake(); else { state.balance += pending; save(); } pending = 0; }
        toast(m.msg || 'Ошибка'); break;
    }
  }

  function renderBtn() {
    let txt, cls = 'btn', dis = false, pz = null;
    if (!net) { txt = 'Подключение…'; dis = true; }
    else if (G.phase === 'wait') {
      if (myBet) { txt = `Ставка принята ⭐ ${fmt(myBet)}`; cls = 'btn green'; dis = true; }
      else if (pending) { txt = 'Отправка…'; dis = true; }
      else txt = 'Сделать ставку';
    } else if (G.phase === 'fly') {
      if (myBet && !myCashed) {
        const w = Math.floor(myBet * crashMult(srv() - G.t0)); pz = crashPrize(w);
        txt = pz ? `Забрать ${pz.n}${w - pz.p > 0 ? ' + ' + fmt(w - pz.p) + ' ⭐' : ''}` : `Забрать ⭐ ${fmt(w)}`; cls = 'btn green' + (pz ? ' nftbtn' : ''); dis = cashSent;
      }
      else if (myBet) { txt = `Забрано ⭐ ${fmt(myPayout)}`; cls = 'btn green'; dis = true; }
      else { txt = 'Раунд идёт'; dis = true; }
    } else {
      if (myBet && !myCashed) { txt = 'Проигрыш'; cls = 'btn red'; }
      else txt = myBet ? `Забрано ⭐ ${fmt(myPayout)}` : 'Ждём раунд';
      dis = true;
    }
    betIn.disabled = G.phase !== 'wait' || !!myBet || pending > 0; stkLock();
    const key = txt + '|' + cls + '|' + dis; if (key === lastBtn) return; lastBtn = key;
    const oi = pz && goBtn.querySelector('.nft-i');
    if (oi && oi.getAttribute('src') === `${pz.img}?v=97`) goBtn.querySelector('.nft-t').textContent = txt;
    else if (pz) goBtn.innerHTML = `<span class="nft-t">${esc(txt)}</span><img class="nft-i" src="${pz.img}?v=97" alt="" draggable="false">`; else goBtn.textContent = txt;
    goBtn.className = cls; goBtn.disabled = dis;
  }

  goBtn.onclick = () => {
    if (!net) return;
    if (G.phase === 'wait') {
      if (!myBet && !pending) {
        GS = GS.filter(id => invGift(id)); const rc = Math.max(0, Math.floor(Number(betIn.value) || 0)), gs = gsum(), v = rc + gs;
        if (!(v >= 20)) { notify('error'); return toast('Минимальная ставка 20 ⭐'); } if (rc > MAXBET) { notify('error'); return toast('Максимальная ставка 10 000 ⭐'); }
        if (rc > 0 && !spend(rc)) return;
        const names = GS.map(id => { const g = invGift(id); state.inv = state.inv.filter(x => x.id !== id); return g.n; }); if (names.length) { cleanPins(); save(); }
        stk = { rc, names }; GS = []; stkPaint();
        pending = v; net.send({ t: 'bet', amount: v }); haptic('medium');
      } else if (myBet) toast('Ставку отменить нельзя');
    } else if (G.phase === 'fly' && myBet && !myCashed && !cashSent) { cashSent = true; net.send({ t: 'cash' }); haptic('medium'); }
    audio();
  };

  cleanup = () => {
    alive = false; cancelAnimationFrame(raf); sfx.humOff();
    if (net) {
      if ((myBet && G.phase === 'wait' && !myCashed) || pending) { if (stk) returnStake(); else { state.balance += (myBet || pending); save(); } net.send({ t: 'cancel' }); }
      setTimeout(() => net && net.close(), 150);
    }
  };

  /* подключение: сначала общий сервер, если нет — офлайн */
  const startLocal = () => { net = localServer(onMsg); $('#rooms').style.display = 'none'; setNet(false); };
  (async () => {
    const n = await connectServer(onMsg, () => {
      if (!alive) return;
      toast('Связь с сервером потеряна — офлайн-режим');
      bets.clear(); myBet = 0; pending = 0; myCashed = false; startLocal();
    }, 'crash', room);
    if (!alive) { n && n.close(); return; }
    if (n) net = n; else startLocal();
  })();

  /* отрисовка */
  const light = document.documentElement.classList.contains('ios') || document.documentElement.classList.contains('lite');
  const stars = Array.from({ length: light ? 14 : 22 }, (_, i) => { const l = i % 3; return { x: Math.random() * W, y: Math.random() * H * .66, l, s: (.5 + l * .55) * dpr, v: (.08 + l * .12) * dpr, a: .25 + l * .2 }; });
  let spd = .4, gridP = 0, animT = 0, lastT = Date.now(), shoot = null, nextShoot = Date.now() + 2500;
  const HY = H * .64;   // линия горизонта
  const RS = Math.min(W * .38, 132 * dpr);               // размер ракеты
  const X0 = W * .17, Y0 = H * .8, X1 = W * .5, Y1 = H * .6; // старт слева-снизу → центр (дальше она не уходит)
  let burst = null;
  /* фон: горы на горизонте (рисуем один раз, потом прокручиваем) */
  const mtn = (hgt, k, col, seed) => { const ow = Math.ceil(W * 2), c = document.createElement('canvas'); c.width = ow; c.height = Math.ceil(hgt + 2); const x = c.getContext('2d');
    x.fillStyle = col; x.beginPath(); x.moveTo(0, c.height);
    for (let i = 0; i <= ow; i += 4 * dpr) { const u = i / ow * Math.PI * 2; const y = hgt * (.55 + .22 * Math.sin(u * k + seed) + .14 * Math.sin(u * (k * 2 + 1) + seed * 2.3) + .08 * Math.sin(u * (k * 5 + 2) + seed * .7)); x.lineTo(i, c.height - y); }
    x.lineTo(ow, c.height); x.closePath(); x.fill(); return c; };
  const mFar = mtn(H * .13, 3, '#1b1245', 1.2), mNear = mtn(H * .085, 4, '#0f0a2e', 3.1);
  const parts = [], rings = [], hit = new Set(), lines = Array.from({ length: light ? 8 : 14 }, () => ({ x: Math.random() * W, y: Math.random() * H, l: rnd(.6, 1.4) }));
  let prevPhase = '', prevCashed = false, mOff = 0, cdLast = 0;
  const MILES = [2, 3, 5, 10, 25, 50];
  const crashing0 = () => G.phase === 'crash';
  const frame = () => {
    if (!alive) return;
    const now = Date.now();
    const dt = Math.min(64, now - lastT) / 1000; lastT = now;
    const curM = G.phase === 'fly' ? crashMult(srv() - G.t0) : 1;
    /* чем выше икс — тем быстрее летит мир и крутится ракета */
    const tgt = G.phase === 'fly' ? 1.2 + Math.log2(curM) * 1.1 : crashing0() ? .15 : .45;
    spd += (tgt - spd) * Math.min(1, dt * 3);
    animT += dt * 1000 * (G.phase === 'fly' ? 1 + Math.min(2.2, Math.log2(curM) * .35) : 1);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (G.phase === 'fly' && curM >= 5) { const q = Math.min(2.2, Math.log10(curM)) * dpr; ctx.translate((Math.random() - .5) * q, (Math.random() - .5) * q); }   // лёгкая тряска на больших иксах
    /* туманности (медленно дрейфуют) */
    { const t = now / 5000;
      [[.25 + .08 * Math.sin(t), .22, W * .55, '#7b3fe4', .20], [.8 + .06 * Math.cos(t * 1.3), .38, W * .5, '#2a6bff', .16], [.5, .12 + .04 * Math.sin(t * .8), W * .42, '#d23fa8', .10]].forEach(([nx, ny, r, c, a]) => {
        const g = ctx.createRadialGradient(W * nx, H * ny, 0, W * nx, H * ny, r); g.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); g.addColorStop(1, c + '00'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }); }
    /* звёзды в 3 слоя (параллакс), мерцают */
    ctx.fillStyle = '#fff';
    stars.forEach(s => { s.y += s.v * spd * 1.6; if (s.y > HY) { s.y = 0; s.x = Math.random() * W; } ctx.globalAlpha = s.a * (.7 + .3 * Math.sin(now / 300 + s.x)); ctx.fillRect(s.x, s.y, s.s, s.s * (1 + Math.min(2.5, spd * .3) * s.l)); });
    /* падающие звёзды */
    if (now > nextShoot && !shoot) { shoot = { x: W * rnd(.3, 1), y: H * rnd(.05, .3), t: 0 }; nextShoot = now + rnd(2200, 5200); }
    if (shoot) { shoot.t += dt; const k = shoot.t / .7, x = shoot.x - k * W * .35, y = shoot.y + k * H * .16;
      const sg = ctx.createLinearGradient(x, y, x + W * .1, y - H * .035); sg.addColorStop(0, '#fff'); sg.addColorStop(1, '#ffffff00');
      ctx.globalAlpha = Math.max(0, 1 - k); ctx.strokeStyle = sg; ctx.lineWidth = 1.6 * dpr; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + W * .1, y - H * .035); ctx.stroke(); if (k >= 1) shoot = null; }
    /* свечение горизонта + горы (параллакс) */
    { const sg = ctx.createLinearGradient(0, HY - H * .2, 0, HY); sg.addColorStop(0, '#c04fd400'); sg.addColorStop(1, '#c04fd43a'); ctx.globalAlpha = 1; ctx.fillStyle = sg; ctx.fillRect(0, HY - H * .2, W, H * .2);
      mOff = (mOff + dt * spd * 7 * dpr) % (W * 2);
      const far = (mOff * .5) % (W * 2), near = mOff % (W * 2);
      [[mFar, far], [mNear, near]].forEach(([m, o]) => { for (let k = 0; k < 2; k++) ctx.drawImage(m, -o + k * m.width, HY - m.height + 1); }); }
    /* бегущая сетка-пол */
    gridP = (gridP + dt * spd * .55) % 1;
    ctx.lineWidth = 1 * dpr; ctx.strokeStyle = '#9a6bff';
    const nv = light ? 7 : 11;
    for (let i = -nv; i <= nv; i++) { ctx.globalAlpha = .22; ctx.beginPath(); ctx.moveTo(W / 2 + i * W * .028, HY); ctx.lineTo(W / 2 + i * W * .2, H); ctx.stroke(); }
    for (let j = 0; j < 9; j++) { const z = (j + gridP) / 9, y = HY + (H - HY) * z * z; ctx.globalAlpha = .08 + z * .3; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const hg = ctx.createLinearGradient(0, HY - 14 * dpr, 0, HY + 10 * dpr); hg.addColorStop(0, '#5bffa800'); hg.addColorStop(.6, '#5bffa855'); hg.addColorStop(1, '#5bffa800');
    ctx.globalAlpha = 1; ctx.fillStyle = hg; ctx.fillRect(0, HY - 14 * dpr, W, 24 * dpr);
    ctx.globalAlpha = 1;
    /* линии скорости на больших иксах */
    if (G.phase === 'fly' && curM >= 2.5) { const a = Math.min(.5, .12 + Math.log10(curM) * .22);
      ctx.lineWidth = 1.4 * dpr; ctx.strokeStyle = '#cfe0ff';
      lines.forEach(l => { l.y += dt * H * (.9 + spd * .25) * l.l; if (l.y > H) { l.y = -H * .2; l.x = Math.random() * W; } const len = H * .09 * Math.min(2.2, spd * .35) * l.l; ctx.globalAlpha = a * l.l * .6; ctx.beginPath(); ctx.moveTo(l.x, l.y - len); ctx.lineTo(l.x, l.y); ctx.stroke(); });
      ctx.globalAlpha = 1; }
    /* звук и вспышки на отметках; взрыв; победа */
    if (G.phase !== 'fly') hit.clear();
    if (G.phase === 'fly') MILES.forEach(m => { if (curM >= m && !hit.has(m)) { hit.add(m); if (curM < m * 1.15) {
      rings.push({ t: 0, c: m >= 10 ? '#ffd23f' : m >= 5 ? '#ff7ac8' : '#7fb2ff' });
      (m >= 10 ? sfx.big : m >= 5 ? sfx.m5 : m >= 3 ? sfx.m3 : sfx.m2).call(sfx); haptic('medium');
      multEl.classList.remove('mpulse'); void multEl.offsetWidth; multEl.classList.add('mpulse'); } } });
    if (G.phase === 'fly') { if (prevPhase !== 'fly') { sfx.go(); sfx.humOn(); } sfx.humSet(curM); } else if (sfx.hum) sfx.humOff();
    if (G.phase === 'wait') { const sc = Math.ceil((G.until - srv()) / 1000); if (sc !== cdLast) { cdLast = sc; if (sc >= 1 && sc <= 5) sfx.count(sc); } } else cdLast = 0;
    if (G.phase === 'crash' && prevPhase !== 'crash') sfx.crash();
    if (myCashed && !prevCashed) sfx.cash();
    prevPhase = G.phase; prevCashed = myCashed;
    /* авто-вывод */
    if (G.phase === 'fly' && AU.on && myBet && !myCashed && !cashSent && curM >= autoVal()) { cashSent = true; net.send({ t: 'cash', auto: autoVal() }); haptic('medium'); }
    if (G.phase === 'wait') { multEl.textContent = Math.max(0, (G.until - srv()) / 1000).toFixed(1) + 'с'; rkx = X0; rky = Y0 + Math.sin(now / 420) * 4 * dpr; }
    if (G.phase === 'fly') {
      const m = crashMult(srv() - G.t0); multEl.textContent = fl(m) + 'x';
      const p = Math.min(1, (m - 1) / 2.4), e = 1 - Math.pow(1 - p, 2.2);
      rkx = X0 + (X1 - X0) * e; rky = Y0 + (Y1 - Y0) * e + (p >= 1 ? Math.sin(now / 260) * 5 * dpr : Math.sin(now / 90) * 1.5 * dpr);
      if (p >= 1) tail.forEach(t => { t[0] -= 3.2 * dpr; t[1] += 2.2 * dpr; });   // у центра ракета «стоит», а мир уезжает назад
      tail.push([rkx, rky + RS * .12]); if (tail.length > 46) tail.shift();
    }
    const crashing = G.phase === 'crash';
    /* огненный выхлоп ракеты (частицы) */
    if (G.phase === 'fly') {
      const n = (light ? 1 : 2) + (curM >= 5 ? 1 : 0);
      for (let i = 0; i < n && parts.length < (light ? 36 : 80); i++) parts.push({ x: rkx - RS * .27 + rnd(-4, 4) * dpr, y: rky + RS * .27 + rnd(-4, 4) * dpr, vx: -rnd(.4, 1.6) * dpr - spd * .25 * dpr, vy: rnd(.6, 1.8) * dpr + spd * .3 * dpr, a: 1, r: rnd(2, 5) * dpr, h: rnd(15, 50) });
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.a -= dt * 1.8; p.r *= .985; if (p.a <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = p.a * .8; ctx.fillStyle = `hsl(${p.h + (1 - p.a) * 10},100%,${55 + p.a * 20}%)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (tail.length > 1 && (G.phase === 'fly' || crashing)) {
      const g = ctx.createLinearGradient(tail[0][0], tail[0][1], rkx, rky); g.addColorStop(0, '#5b7cff00'); g.addColorStop(1, crashing ? '#ff6b7a' : '#7b96ff');
      ctx.strokeStyle = g; ctx.lineWidth = 4 * dpr; ctx.lineCap = 'round';
      ctx.beginPath(); tail.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke();
    }
    if (crashing && G.crashTs) {
      const ct = now - G.crashTs, k = Math.min(1, ct / 900);
      if (!burst) burst = Array.from({ length: 14 }, () => ({ a: Math.random() * 6.283, v: rnd(2, 6) * dpr }));
      if (k < 1) {
        drawRocket(ctx, rkx + ct * .05 * dpr, rky + ct * ct * .0004 * dpr, RS, animT, 1 - k, ct * .004);
        ctx.fillStyle = `rgba(255,120,60,${(1 - k) * .55})`; ctx.beginPath(); ctx.arc(rkx, rky, RS * (.25 + k * .5), 0, 7); ctx.fill();
        burst.forEach(b => { ctx.fillStyle = `rgba(255,200,80,${1 - k})`; ctx.beginPath(); ctx.arc(rkx + Math.cos(b.a) * b.v * ct * .06, rky + Math.sin(b.a) * b.v * ct * .06, 3 * dpr, 0, 7); ctx.fill(); });
      }
    } else {
      burst = null;
      if (G.phase === 'fly') { const k = Math.min(1, (now - (G.t0 - G.offset)) / 350); drawRocket(ctx, rkx, rky, RS * (.55 + .45 * (1 - Math.pow(1 - k, 3))), animT, k, 0); }  // ракета появляется, когда начинается полёт
    }
    /* кольца-вспышки на 2x/3x/5x… */
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const k = r.t / .9; if (k >= 1) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - k) * .75; ctx.strokeStyle = r.c; ctx.lineWidth = (5 - 3 * k) * dpr; ctx.beginPath(); ctx.arc(rkx, rky, RS * (.3 + k * 1.5), 0, 7); ctx.stroke();
      ctx.globalAlpha = (1 - k) * .18; ctx.fillStyle = r.c; ctx.fillRect(0, 0, W, H); }
    ctx.globalAlpha = 1;
    ctx.restore();
    renderBtn();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

/* ---------- серверы (комнаты) ---------- */
const ROOMS = ['1', '2', '3'];
const getRoom = () => { const r = String(store.get('gr2_room', '1')); return ROOMS.includes(r) ? r : '1'; };
function roomChips(host, cur, onPick) {
  host.className = 'rooms';
  host.innerHTML = ROOMS.map(r => `<button class="chip ${r === cur ? 'on' : ''}" data-r="${r}">Сервер ${r}</button>`).join('');
  host.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (b.dataset.r !== cur) { store.set('gr2_room', b.dataset.r); haptic(); onPick(b.dataset.r); } });
}

/* ---------- roulette (онлайн) ---------- */
const R_N = 37, R_SEG = 360 / 37, R_MIN = 20, R_WAIT = 12000, R_SPIN = 7000, R_SHOW = 4500, R_P_GREEN = 0.015;
const R_MULT = { red: 2, black: 2, green: 12, odd: 2, even: 2 };
const R_NAME = { red: 'Красное', black: 'Чёрное', green: 'Зелёное', odd: 'Нечётное', even: 'Чётное' };
const rWin = (k, n) => k === 'green' ? n === 0 : k === 'red' ? n > 0 && n % 2 === 1 : k === 'black' ? n > 0 && n % 2 === 0 : k === 'odd' ? n > 0 && n % 2 === 1 : k === 'even' ? n > 0 && n % 2 === 0 : false;
const rGroup = k => (k === 'odd' || k === 'even') ? 'p' : 'c';
let rHist = store.get('gr2_rhist', []); if (!Array.isArray(rHist)) rHist = []; rHist = rHist.filter(n => Number.isInteger(n) && n >= 0 && n <= 36).slice(-12);
const rHistPush = n => { rHist.push(n); rHist = rHist.slice(-12); store.set('gr2_rhist', rHist); };
const R_COL = { red: '#e0203f', black: '#12162b', green: '#12a150' };
const rColor = n => n === 0 ? 'green' : n % 2 ? 'red' : 'black';
/* угол колеса (по часовой от стрелки), при котором число n окажется под стрелкой; 0 лежит напротив стрелки */
const rEnd = (n, off) => ((off * R_SEG - 180 - n * R_SEG) % 360 + 360) % 360;

function localRoulette(onMsg, name, photo) {
  let round = 0, phase = 'wait', until = 0, closed = false;
  const bets = {}, timers = [], T = (fn, ms) => timers.push(setTimeout(fn, ms));
  const emit = m => { if (!closed) onMsg(m); };
  const roll = () => { const r = Math.random(); if (r < R_P_GREEN) return [0, 'green']; if (r < R_P_GREEN + (1 - R_P_GREEN) / 2) return [1 + 2 * Math.floor(Math.random() * 18), 'red']; return [2 + 2 * Math.floor(Math.random() * 18), 'black']; };
  const loop = first => {
    round++; phase = 'wait'; Object.keys(bets).forEach(k => delete bets[k]); until = Date.now() + R_WAIT;
    if (!first) emit({ t: 'round', round, until, now: Date.now() });
    T(() => {
      const [n, c] = roll(), off = +(Math.random() * 0.76 - 0.38).toFixed(3), t0 = Date.now(); phase = 'spin';
      emit({ t: 'spin', n, c, t0, dur: R_SPIN, off, now: t0 });
      T(() => {
        phase = 'result'; rHistPush(n);
        const wins = []; Object.keys(bets).forEach(k => { if (rWin(k, n)) wins.push({ uid: 'me', color: k, payout: bets[k] * R_MULT[k] }); });
        emit({ t: 'result', n, c, wins });
        wins.forEach(w => emit({ t: 'win', color: w.color, payout: w.payout, mult: R_MULT[w.color] }));
        T(() => loop(false), R_SHOW);
      }, R_SPIN);
    }, R_WAIT);
  };
  loop(true);
  T(() => emit({ t: 'welcome', now: Date.now(), you: 'me', online: 1, room: 'local', phase, round, until, t0: 0, dur: R_SPIN, result: null, off: 0, history: rHist.map(n => ({ n })), bets: [], owed: 0 }), 0);
  return {
    local: true,
    send(m) {
      if (phase !== 'wait' || !R_MULT[m.color]) return m.t === 'bet' && emit({ t: 'err', code: 'bet', msg: 'Ставки закрыты', color: m.color });
      if (m.t === 'bet') {
        if (bets[m.color] || !(m.amount >= R_MIN)) return emit({ t: 'err', code: 'bet', msg: 'Ставка не принята', color: m.color });
        bets[m.color] = m.amount; emit({ t: 'bet', uid: 'me', name, photo, amount: m.amount, color: m.color });
      } else if (m.t === 'cancel' && bets[m.color]) {
        const a = bets[m.color]; delete bets[m.color]; emit({ t: 'refund', amount: a, color: m.color }); emit({ t: 'unbet', uid: 'me', color: m.color });
      }
    },
    close() { closed = true; timers.forEach(clearTimeout); },
  };
}

function rouletteScreen(el) {
  bar(el, 'ROULETTE');
  const room = getRoom();
  el.insertAdjacentHTML('beforeend', `<div id="rooms"></div><div class="net" id="net"><i></i><span id="netTxt">Подключение…</span></div>
    <div class="rhist" id="rhist"></div>
    <div class="rwheel" id="rwheel"><div class="rptr"></div><canvas id="rcv"></canvas><div class="rcenter" id="rcen">…</div></div>
    <div class="betrow"><input id="ramt" type="number" inputmode="numeric" value="20" min="20"><button data-q="0.5">½</button><button data-q="2">×2</button></div>
    <div class="qamt"><button data-v="20">20</button><button data-v="100">100</button><button data-v="500">500</button><button data-v="max">MAX</button></div>
    <div class="rbtns" id="rbtns">
      <button class="rb red" data-c="red"><b>КРАСНОЕ</b><span>x2</span><small></small></button>
      <button class="rb green" data-c="green"><b>ЗЕРО</b><span>x12</span><small></small></button>
      <button class="rb black" data-c="black"><b>ЧЁРНОЕ</b><span>x2</span><small></small></button></div>
    <div class="rbtns rp" id="rbtns2">
      <button class="rb odd" data-c="odd"><b>НЕЧЁТ</b><span>x2</span><small></small></button>
      <button class="rb even" data-c="even"><b>ЧЁТ</b><span>x2</span><small></small></button></div>
    <div class="odds">Красное/чёрное/чёт/нечет x2 · зелёное x12 · цвет и чёт/нечет вместе ставить нельзя · мин. ставка 20 ⭐</div>
    <div class="bhd"><h4 class="sec" style="margin:0">Ставки</h4><span id="bcount"></span></div><div class="bets" id="bets"></div>`);
  if (ONLINE) roomChips($('#rooms'), room, () => go('roulette'));
  const wrap = $('#rwheel'), cv = $('#rcv'), ctx = cv.getContext('2d'), cen = $('#rcen'), amt = $('#ramt'), betsEl = $('#bets'), rbtns = [...el.querySelectorAll('.rb')];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const G = { phase: 'wait', until: 0, t0: 0, dur: R_SPIN, res: null, offset: 0, me: null, spin: null };
  const bets = new Map(), myBets = {}, pending = {}, paidW = {};
  let net = null, alive = true, raf = 0, rot = 0, S = 0, wheelImg = null, dirty = true, lastK = -1, lastHap = 0, lastCen = '';
  const srv = () => Date.now() + G.offset;

  /* колесо рисуется один раз в буфер, дальше только поворачивается */
  function buildWheel() {
    S = Math.round(wrap.offsetWidth * dpr); if (!S) return;
    cv.width = cv.height = S;
    const img = document.createElement('canvas'); img.width = img.height = S; const x = img.getContext('2d'), R = S / 2;
    const rOut = R * .985, rIn = R * .5, rNum = R * .775;
    for (let i = 0; i < R_N; i++) {
      const a = (180 + i * R_SEG) * Math.PI / 180 - Math.PI / 2, h = R_SEG * Math.PI / 360;
      x.beginPath(); x.arc(R, R, rOut, a - h, a + h); x.arc(R, R, rIn, a + h, a - h, true); x.closePath();
      x.fillStyle = R_COL[rColor(i)]; x.fill(); x.lineWidth = Math.max(1, S / 300); x.strokeStyle = '#ffffff55'; x.stroke();
      x.save(); x.translate(R, R); x.rotate((180 + i * R_SEG) * Math.PI / 180); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `800 ${Math.round(S * (i === 0 ? .06 : .05))}px Rubik, Arial, sans-serif`; x.translate(0, -rNum); x.rotate(0); x.fillText(String(i), 0, 0); x.restore();
    }
    const g = x.createRadialGradient(R, R, rIn * .2, R, R, rIn); g.addColorStop(0, '#216440'); g.addColorStop(1, '#0d2e1c');
    x.beginPath(); x.arc(R, R, rIn, 0, 7); x.fillStyle = g; x.fill(); x.lineWidth = S / 70; x.strokeStyle = '#5bffa8'; x.stroke();
    x.beginPath(); x.arc(R, R, rOut, 0, 7); x.lineWidth = S / 80; x.strokeStyle = '#a9ffd1'; x.stroke();
    wheelImg = img; dirty = true;
  }
  const drawWheel = () => {
    if (!wheelImg) return;
    ctx.clearRect(0, 0, S, S); ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(rot * Math.PI / 180); ctx.drawImage(wheelImg, -S / 2, -S / 2); ctx.restore();
  };
  function startSpin(n, off, t0, dur) {
    const r0 = ((rot % 360) + 360) % 360, d = (rEnd(n, off) - r0 + 360) % 360;
    G.spin = { r0, r1: r0 + 360 * 6 + d }; G.t0 = t0; G.dur = dur; rot = r0; G.res = { n, c: rColor(n) };
  }

  const setNet = (online, n) => {
    $('#net').className = 'net ' + (online ? 'on' : 'off');
    $('#netTxt').textContent = online ? `Сервер ${room} · онлайн: ${n || 1}` : OFFLINE_TXT;
  };
  const addHist = r => { const h = $('#rhist'); h.insertAdjacentHTML('afterbegin', `<span class="${rColor(r.n)}">${r.n}</span>`); while (h.children.length > 12) h.lastChild.remove(); };

  function renderBets() {
    const arr = [...bets.values()].sort((a, b) => b.amount - a.amount).slice(0, 40);
    const pool = { red: 0, black: 0, green: 0, odd: 0, even: 0 }; bets.forEach(b => { pool[b.color] += b.amount; });
    $('#bcount').textContent = bets.size ? `${bets.size} · ⭐ ${fmt(pool.red + pool.black + pool.green + pool.odd + pool.even)}` : '';
    betsEl.innerHTML = arr.length ? arr.map(b => {
      const st = b.win != null ? 'win' : b.lost ? 'lose' : '';
      const right = b.win != null ? `+⭐ ${fmt(b.win - b.amount)}` : b.lost ? `−⭐ ${fmt(b.amount)}` : '';
      const ini = esc((b.name.replace('@', '')[0] || '?').toUpperCase());
      return `<div class="brow ${st}"><span class="bav"><b>${ini}</b>${b.photo ? `<img src="${esc(b.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
        <span class="bn">${esc(b.name)}${b.uid === G.me ? ' (вы)' : ''}<small>⭐ ${fmt(b.amount)} · <u class="dot ${b.color}"></u>${R_NAME[b.color]}</small></span><span class="br">${right}</span></div>`;
    }).join('') : '<div class="empty" style="padding:16px 0">Ставок пока нет</div>';
    rbtns.forEach(b => {
      const c = b.dataset.c, mine = myBets[c], p = pending[c];
      b.querySelector('small').textContent = mine ? `Ваша: ⭐ ${fmt(mine)}${G.phase === 'wait' ? ' · отмена' : ''}` : p ? 'Отправка…' : pool[c] ? `Банк: ⭐ ${fmt(pool[c])}` : '';
      b.classList.toggle('mine', !!mine); b.disabled = !net || (G.phase !== 'wait' && !mine) || !!p;
    });
  }

  function onMsg(m) {
    if (!alive) return;
    switch (m.t) {
      case 'welcome':
        G.me = m.you; G.offset = m.now + (m.rtt || 0) / 2 - Date.now(); G.phase = m.phase; G.until = m.until;
        $('#rhist').innerHTML = ''; (m.history || []).forEach(addHist);
        bets.clear(); Object.keys(myBets).forEach(k => delete myBets[k]);
        (m.bets || []).forEach(b => { bets.set(b.uid + '|' + b.color, { uid: b.uid, name: b.name, photo: b.photo, amount: b.amount, color: b.color, win: b.win, lost: m.phase === 'result' && b.win == null }); if (b.uid === G.me) myBets[b.color] = b.amount; });
        if (m.owed) { state.balance += m.owed; save(); bump(); toast(`Выигрыш получен: +${fmt(m.owed)} ⭐`); }
        if (m.result && m.phase === 'spin') startSpin(m.result.n, m.off, m.t0, m.dur || R_SPIN);
        else if (m.result) { rot = rEnd(m.result.n, m.off); G.res = m.result; G.spin = null; }
        dirty = true; setNet(!net || !net.local, m.online); renderBets(); break;
      case 'round':
        G.phase = 'wait'; G.until = m.until; G.res = null; G.spin = null; Object.keys(paidW).forEach(k => delete paidW[k]); bets.clear(); Object.keys(myBets).forEach(k => delete myBets[k]); dirty = true; renderBets(); break;
      case 'spin': G.phase = 'spin'; startSpin(m.n, m.off, m.t0, m.dur || R_SPIN); renderBets(); break;
      case 'result':
        G.phase = 'result'; if (G.spin) rot = G.spin.r1; G.res = { n: m.n, c: m.c }; dirty = true; addHist(G.res);
        bets.forEach(b => { if (rWin(b.color, m.n)) b.win = b.amount * R_MULT[b.color]; else b.lost = true; });
        if (m.c === 'green') notify('success'); sfx.land(m.c === 'green'); renderBets(); break;
      case 'win': paidW[m.color] = true; state.balance += m.payout; save(); bump(); notify('success'); sfx.win(); winSheet({ title: 'Победа!', amount: m.payout, chip: `Ставка ${rcI} ${fmt(myBets[m.color] || 0)} · x${m.mult}` }); break;
      case 'bet':
        bets.set(m.uid + '|' + m.color, { uid: m.uid, name: m.name, photo: m.photo, amount: m.amount, color: m.color, win: null, lost: false });
        if (m.uid === G.me) { myBets[m.color] = m.amount; pending[m.color] = 0; }
        renderBets(); break;
      case 'unbet': bets.delete(m.uid + '|' + m.color); if (m.uid === G.me) delete myBets[m.color]; renderBets(); break;
      case 'refund': state.balance += m.amount; save(); break;
      case 'online': setNet(!net || !net.local, m.n); break;
      case 'err': if (m.color && pending[m.color]) { state.balance += pending[m.color]; save(); pending[m.color] = 0; } toast(m.msg || 'Ошибка'); renderBets(); break;
    }
  }

  rbtns.forEach(b => b.onclick = () => {
    const c = b.dataset.c; if (!net) return;
    if (myBets[c]) { toast('Ставку отменить нельзя'); return; }
    if (G.phase !== 'wait') return toast('Ставки закрыты');
    if (pending[c]) return;
    if ((c === 'odd' || c === 'even') && (myBets[c === 'odd' ? 'even' : 'odd'] || pending[c === 'odd' ? 'even' : 'odd'])) { notify('error'); return toast('Нельзя ставить на чёт и нечёт одновременно'); }
    if (Object.keys({ ...myBets, ...pending }).some(k => (myBets[k] || pending[k]) && rGroup(k) !== rGroup(c))) { notify('error'); return toast('Нельзя ставить и цвет, и чёт/нечет'); }
    const v = Math.floor(Number(amt.value));
    if (!(v >= R_MIN)) { notify('error'); return toast(`Минимальная ставка ${R_MIN} ⭐`); } if (v > MAXBET) { notify('error'); return toast('Максимальная ставка 10 000 ⭐'); }
    if (!spend(v)) return;
    pending[c] = v; net.send({ t: 'bet', amount: v, color: c }); haptic('medium'); sfx.drop(); renderBets();
  });
  el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { amt.value = Math.max(R_MIN, Math.floor((Number(amt.value) || R_MIN) * b.dataset.q)); });
  el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { amt.value = b.dataset.v === 'max' ? Math.min(MAXBET, Math.max(0, Math.floor(state.balance))) : b.dataset.v; haptic(); });

  cleanup = () => {
    alive = false; cancelAnimationFrame(raf);
    if (!net) return;
    if (G.phase === 'wait') Object.keys({ ...myBets, ...pending }).forEach(c => { const a = (myBets[c] || 0) + (pending[c] || 0); if (a) { state.balance += a; net.send({ t: 'cancel', color: c }); } });
    else if (net.local && G.res) Object.keys(myBets).forEach(c => { if (!paidW[c] && rWin(c, G.res.n)) state.balance += myBets[c] * R_MULT[c]; });   // уже выплаченное (win) повторно не начисляем
    save(); setTimeout(() => net && net.close(), 150);
  };

  const startLocal = () => { net = localRoulette(onMsg, TGU ? (TGU.username ? '@' + TGU.username : TGU.first_name || 'Игрок') : 'Игрок', (TGU && TGU.photo_url) || ''); $('#rooms').style.display = 'none'; setNet(false); };
  (async () => {
    const n = await connectServer(onMsg, () => { if (!alive) return; toast('Связь с сервером потеряна — офлайн-режим'); bets.clear(); Object.keys(myBets).forEach(k => delete myBets[k]); Object.keys(pending).forEach(k => delete pending[k]); startLocal(); }, 'roulette', room);
    if (!alive) { n && n.close(); return; }
    if (n) net = n; else startLocal();
    renderBets();
  })();

  const frame = now => {
    if (!alive) return;
    const w = Math.round(wrap.offsetWidth * dpr); if (w && w !== S) buildWheel();
    if (G.phase === 'spin' && G.spin) {
      const p = Math.min(1, Math.max(0, (srv() - G.t0) / G.dur));
      rot = G.spin.r0 + (G.spin.r1 - G.spin.r0) * (1 - Math.pow(1 - p, 4)); dirty = true;
      const k = Math.floor(rot / R_SEG); if (k !== lastK) { lastK = k; sfx.tick(.8 + (1 - p) * .0); if (now - lastHap > 80) { lastHap = now; haptic('light'); } }
    }
    if (dirty) { drawWheel(); dirty = false; }
    let txt, cls = 'rcenter';
    if (G.phase === 'wait') txt = net ? Math.max(0, Math.ceil((G.until - srv()) / 1000)) + '' : '…';
    else if (G.phase === 'spin') txt = '🎰';
    else { txt = G.res ? String(G.res.n) : '…'; if (G.res) cls += ' ' + G.res.c; }
    const key = txt + cls; if (key !== lastCen) { lastCen = key; cen.textContent = txt; cen.className = cls; }
    raf = requestAnimationFrame(frame);
  };
  buildWheel(); raf = requestAnimationFrame(frame);
  try { document.fonts && document.fonts.load('800 20px Rubik').then(() => { if (alive) buildWheel(); }); } catch (e) {}
}

/* ---------- plinko ---------- */
const PL_ROWS = 10, PL_MULT = [11, 5.5, 2.5, 1, 0.4, 0.2, 0.4, 1, 2.5, 5.5, 11];
/* вероятность ячеек (в %): хорошие иксы выпадают заметно чаще, чем при обычном падении (≈111% возврата) */
const PL_W = [0.6, 2, 6.2, 12, 22, 14.4, 22, 12, 6.2, 2, 0.6];
const plCol = m => m >= 5 ? '#ff4d5e' : m >= 2 ? '#ff9a3d' : m >= 1 ? '#3ee48f' : '#ffd23f';
function plinkoScreen(el) {
  bar(el, 'PLINKO');
  el.insertAdjacentHTML('beforeend', `<div class="pl-box"><canvas id="pcv"></canvas></div>
    <div class="betrow"><input id="bet" type="number" inputmode="numeric" value="50" min="20"><button data-m="0.5">½</button><button data-m="2">×2</button><button data-max>MAX</button></div>
    <button class="btn" id="drop">Бросить шар</button>
    <div class="odds">Шар отскакивает от шипов и падает в одну из ячеек · мин. ставка 20 ⭐ · можно бросать несколько шаров подряд</div>`);
  const cv = $('#pcv'), ctx = cv.getContext('2d'), betIn = $('#bet');
  const dpr = Math.min(window.devicePixelRatio || 1, (document.documentElement.classList.contains('lite') || document.documentElement.classList.contains('ios')) ? 1.5 : 2);
  const W = Math.max(10, Math.round(cv.offsetWidth * dpr)), H = Math.max(10, Math.round(cv.offsetHeight * dpr));
  cv.width = W; cv.height = H;
  let alive = true, raf = 0, lastHap = 0, dirty = true;
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { betIn.value = Math.max(20, Math.floor((Number(betIn.value) || 20) * b.dataset.m)); });
  el.querySelectorAll('[data-max]').forEach(b => b.onclick = () => { betIn.value = Math.min(MAXBET, Math.max(0, Math.floor(state.balance))); haptic(); });

  /* геометрия */
  const COLS = PL_ROWS + 2, dx = W / (COLS + 1), PR = dx * .13, BR = dx * .2;
  const y0 = H * .2, y1 = H * .76, dy = (y1 - y0) / (PL_ROWS - 1), slotTop = H * .87, slotH = H * .1;
  const pegX = (i, j) => W / 2 + (j - (i + 2) / 2) * dx, pegY = i => y0 + i * dy;
  const pegs = []; for (let i = 0; i < PL_ROWS; i++) { pegs[i] = []; for (let j = 0; j < i + 3; j++) pegs[i][j] = { x: pegX(i, j), y: pegY(i), hit: 0 }; }
  const slotX = k => W / 2 + (k - 5) * dx;

  /* статичный слой: шипы + труба */
  const layer = document.createElement('canvas'); layer.width = W; layer.height = H; const lx = layer.getContext('2d');
  const peg = document.createElement('canvas'); const ps = Math.ceil(PR * 7); peg.width = peg.height = ps; { const g = peg.getContext('2d'), c = ps / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, '#5cffa81c'); gr.addColorStop(1, '#5cffa800'); g.fillStyle = gr; g.fillRect(0, 0, ps, ps);
    const pg = g.createRadialGradient(c - PR * .3, c - PR * .35, PR * .1, c, c, PR); pg.addColorStop(0, '#d8ffea'); pg.addColorStop(.45, '#46ff9c'); pg.addColorStop(1, '#1fff88');
    g.fillStyle = pg; g.beginPath(); g.arc(c, c, PR, 0, 7); g.fill(); }
  pegs.forEach(r => r.forEach(p => lx.drawImage(peg, p.x - ps / 2, p.y - ps / 2)));
  { const tw = W * .17, tx = W / 2 - tw / 2, th = H * .09, g = lx.createLinearGradient(tx, 0, tx + tw, 0);
    g.addColorStop(0, '#1dd874'); g.addColorStop(.35, '#5affa7'); g.addColorStop(1, '#1bb563');
    lx.fillStyle = g; lx.fillRect(tx, -4, tw, th + 4);
    const cw = tw * 1.45, cx = W / 2 - cw / 2; lx.fillStyle = '#2ae07f'; lx.beginPath();
    if (lx.roundRect) lx.roundRect(cx, th - 2, cw, H * .028, H * .014); else lx.rect(cx, th - 2, cw, H * .028); lx.fill();
    lx.fillStyle = '#0d2a80'; lx.fillRect(cx + cw * .08, th + H * .008, cw * .84, H * .008); }

  /* шарики и эффекты */
  const balls = [], rings = [], sparks = [], floats = [], flash = Array(PL_MULT.length).fill(0);
  const T_IN = 260, T_OUT = 380;
  function launch(bet) {
    let q = Math.random() * PL_W.reduce((x, y) => x + y, 0), k = 0; while (k < PL_W.length - 1 && q >= PL_W[k]) { q -= PL_W[k]; k++; }
    const d = Array.from({ length: PL_ROWS }, (_, i) => i < k ? 1 : -1);                 // k шагов вправо, остальные влево
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const mult = PL_MULT[k], win = Math.floor(bet * mult);
    const durs = d.map(() => 450 * (.93 + Math.random() * .14)); const t = [T_IN]; durs.forEach(x => t.push(t[t.length - 1] + x));
    balls.push({ t0: performance.now(), d, k, mult, win, bet, durs, t, seg: -1, done: false, paid: false, trail: [] });
  }
  const payBall = b => { if (b.paid) return; b.paid = true; state.balance += b.win; save(); };
  const ballPos = (b, el_) => {
    const hop = dy * .42, cy = i => pegY(i) - PR - BR * .9;
    let xi = 0; const X = i => { let x = 0; for (let n = 0; n < i; n++) x += b.d[n] * .5; return W / 2 + x * dx; };
    if (el_ < T_IN) { const u = el_ / T_IN; return [W / 2, H * .115 + (cy(0) - H * .115) * u * u, 0]; }
    const i = b.t.findIndex((v, n) => n > 0 && el_ < v) - 1;                    // сегмент между шипами
    if (i < 0 || i >= PL_ROWS) {
      const u = Math.min(1, (el_ - b.t[PL_ROWS]) / T_OUT);                     // падение в ячейку
      return [X(PL_ROWS), (slotTop - BR) + (slotH * .45 + BR) * u * u, 1];
    }
    const u = (el_ - b.t[i]) / b.durs[i], xa = X(i), xb = X(i + 1);
    const ya = cy(i), yb = i + 1 < PL_ROWS ? cy(i + 1) : slotTop - BR;
    return [xa + (xb - xa) * (u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)), ya + (yb - ya) * u * u - hop * 4 * u * (1 - u), 0];
  };
  const bsp = document.createElement('canvas'); const bs = Math.ceil(BR * 5); bsp.width = bsp.height = bs; { const g = bsp.getContext('2d'), c = bs / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, '#ffffff66'); gr.addColorStop(.45, '#9fffcc18'); gr.addColorStop(1, '#9fffcc00'); g.fillStyle = gr; g.fillRect(0, 0, bs, bs);
    const bg = g.createRadialGradient(c - BR * .3, c - BR * .3, BR * .1, c, c, BR); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#cfe6ff'); g.fillStyle = bg; g.beginPath(); g.arc(c, c, BR, 0, 7); g.fill(); }

  const slotColors = PL_MULT.map(plCol);
  const fmtM = m => String(m);
  function drawSlots(now) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.round(dx * .32)}px Rubik, Arial, sans-serif`;
    for (let k = 0; k < PL_MULT.length; k++) {
      const x = slotX(k) - dx / 2 + dx * .05, w = dx * .9, f = Math.max(0, 1 - (now - flash[k]) / 700), lift = f * H * .012;
      ctx.globalAlpha = .28 + f * .6; ctx.fillStyle = slotColors[k]; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, slotTop - lift, w, slotH, dx * .16); else ctx.rect(x, slotTop - lift, w, slotH); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = f > 0 ? '#fff' : slotColors[k]; ctx.fillText(fmtM(PL_MULT[k]), x + w / 2, slotTop - lift + slotH / 2 + 1);
    }
  }
  function finish(b, now) {
    b.done = true; flash[b.k] = now; payBall(b); bump(); haptic('medium'); if (b.win >= b.bet * 2) sfx.win(); else if (b.win >= b.bet) sfx.land(true); else sfx.land(false);
    floats.push({ x: slotX(b.k), y: slotTop - H * .02, t: now, txt: b.win >= b.bet ? `+${fmt(b.win - b.bet)}` : `−${fmt(b.bet - b.win)}`, c: b.win >= b.bet ? '#3ee48f' : '#ff8a96' });
    if (b.win >= b.bet * 2) { notify('success'); winSheet({ title: 'Победа!', amount: b.win, chip: `Ставка ${rcI} ${fmt(b.bet)} · x${(b.win / b.bet).toFixed(2)}` }); }
    for (let n = 0; n < 8; n++) sparks.push({ x: slotX(b.k), y: slotTop, vx: rnd(-1, 1) * dx * .04, vy: -rnd(.4, 1.2) * dx * .08, t: now, c: slotColors[b.k] });
  }
  function frame(now) {
    if (!alive) return;
    const act = balls.length || rings.length || sparks.length || floats.length || flash.some(f => now - f < 700);
    if (act || dirty) {
      dirty = false;
      ctx.clearRect(0, 0, W, H); ctx.drawImage(layer, 0, 0);
      // отклик шипов
      for (let i = 0; i < PL_ROWS; i++) for (const p of pegs[i]) { const f = 1 - (now - p.hit) / 420; if (f > 0) {
        ctx.globalAlpha = f; const sc = 1 + f * .45; ctx.globalAlpha = f * .6; ctx.drawImage(peg, p.x - ps * sc / 2, p.y - ps * sc / 2, ps * sc, ps * sc);
        ctx.globalAlpha = f * .85; ctx.fillStyle = '#e6f6ff'; ctx.beginPath(); ctx.arc(p.x, p.y, PR * (1 + f * .2), 0, 7); ctx.fill(); ctx.globalAlpha = 1; } }
      for (let n = rings.length - 1; n >= 0; n--) { const r = rings[n], f = (now - r.t) / 520; if (f >= 1) { rings.splice(n, 1); continue; }
        ctx.strokeStyle = `rgba(140,215,255,${1 - f})`; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(r.x, r.y, PR * (1.2 + f * 3.2), 0, 7); ctx.stroke(); }
      drawSlots(now);
      for (let n = balls.length - 1; n >= 0; n--) {
        const b = balls[n], el_ = now - b.t0;
        // момент касания шипа: сегмент i начинается ударом о шип ряда i
        let cur = -1; for (let i = 0; i < PL_ROWS; i++) if (el_ >= b.t[i] - 0) cur = i;
        if (cur > b.seg) { for (let i = b.seg + 1; i <= cur; i++) { let xo = 0; for (let q = 0; q < i; q++) xo += b.d[q] * .5; const j = Math.round(xo + (i + 2) / 2), p = pegs[i][j];
            if (p) { sfx.peg(); p.hit = now; rings.push({ x: p.x, y: p.y, t: now }); for (let q = 0; q < 3; q++) sparks.push({ x: p.x, y: p.y - PR, vx: rnd(-1, 1) * dx * .03, vy: -rnd(.3, 1) * dx * .05, t: now, c: '#bfe8ff' }); }
            if (now - lastHap > 70) { lastHap = now; haptic('light'); } } b.seg = cur; }
        const [x, y, fin] = ballPos(b, el_);
        b.trail.push([x, y]); if (b.trail.length > 7) b.trail.shift();
        b.trail.forEach(([tx, ty], q) => { ctx.globalAlpha = (q / b.trail.length) * .22; ctx.drawImage(bsp, tx - bs / 2, ty - bs / 2, bs, bs); });
        ctx.globalAlpha = 1;
        ctx.drawImage(bsp, x - bs / 2, y - bs / 2, bs, bs);
        if (!b.done && el_ >= b.t[PL_ROWS] + T_OUT) { finish(b, now); }
        if (b.done) balls.splice(n, 1);
      }
      for (let n = sparks.length - 1; n >= 0; n--) { const s = sparks[n], f = (now - s.t) / 600; if (f >= 1) { sparks.splice(n, 1); continue; }
        s.x += s.vx; s.y += s.vy; s.vy += dx * .004; ctx.globalAlpha = 1 - f; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 2 * dpr, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.round(dx * .34)}px Rubik, Arial, sans-serif`;
      for (let n = floats.length - 1; n >= 0; n--) { const f0 = floats[n], f = (now - f0.t) / 1100; if (f >= 1) { floats.splice(n, 1); continue; }
        ctx.globalAlpha = 1 - f; ctx.fillStyle = f0.c; ctx.fillText(f0.txt, f0.x, f0.y - f * H * .09); ctx.globalAlpha = 1; }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  try { document.fonts && document.fonts.load('800 20px Rubik').then(() => { dirty = true; }); } catch (e) {}

  $('#drop').onclick = () => {
    if (balls.length >= 8) return toast('Слишком много шаров в игре');
    const v = Math.floor(Number(betIn.value));
    if (!(v >= 20)) { notify('error'); return toast('Минимальная ставка 20 ⭐'); } if (v > MAXBET) { notify('error'); return toast('Максимальная ставка 10 000 ⭐'); }
    if (!spend(v)) return;
    launch(v); haptic('medium'); sfx.drop();
  };
  cleanup = () => { alive = false; cancelAnimationFrame(raf); balls.forEach(b => payBall(b)); };
}

/* ---------- mines ---------- */
const MINE_OPTS = { 3: [1, 2, 3], 5: [3, 5, 8, 12], 7: [5, 10, 15, 20] };
const MINE_EDGE = 0.88; // комиссия игры: множители ниже «честных»
function minesScreen(el) {
  bar(el, 'MINES');
  let size = 5, mcount = 5, grid = [], opened = 0, bet = 50, live = false, alive = true;
  el.insertAdjacentHTML('beforeend', `<div class="mlive"><span class="dot"></span>LIVE <span id="mx" style="margin-left:auto;color:var(--gold)">1.00x</span></div>
    <div class="mgrid" id="mg"></div>
    <div class="chips" id="sizes"></div><div class="chips" id="mc"></div>
    <div class="betrow"><input id="bet" type="number" inputmode="numeric" value="50" min="20"><button data-max>MAX</button></div>
    <button class="btn" id="go">Сделать ставку</button>`);
  const mg = $('#mg'), mx = $('#mx'), goB = $('#go'), betIn = $('#bet');
  el.querySelectorAll('[data-max]').forEach(b => b.onclick = () => { if (!betIn.disabled) { betIn.value = Math.min(MAXBET, Math.max(0, Math.floor(state.balance))); haptic(); } });
  const mult = () => { let m = 1; const T = size * size; for (let i = 0; i < opened; i++) m *= (T - i) / (T - mcount - i); return m * MINE_EDGE; };
  const draw = () => {
    mg.style.gridTemplateColumns = `repeat(${size},1fr)`; mg.innerHTML = '';
    for (let i = 0; i < size * size; i++) { const c = document.createElement('button'); c.className = 'cell'; c.textContent = '?'; c.onclick = () => click(i, c); mg.append(c); }
  };
  const chips = (id, arr, cur, cb) => {
    const e = $(id); e.innerHTML = '';
    arr.forEach(v => { const b = document.createElement('button'); b.className = 'chip' + (v[0] === cur ? ' on' : ''); b.textContent = v[1]; b.onclick = () => { if (live) return toast('Игра идёт'); cb(v[0]); haptic(); }; e.append(b); });
  };
  const ui = () => {
    chips('#sizes', [[3, '3x3'], [5, '5x5'], [7, '7x7']], size, v => { size = v; mcount = MINE_OPTS[v][1]; draw(); ui(); });
    chips('#mc', MINE_OPTS[size].map(v => [v, '💣 ' + v]), mcount, v => { mcount = v; ui(); });
  };
  const end = (won, hit) => {
    live = false; betIn.disabled = false; goB.className = 'btn'; goB.textContent = 'Сделать ставку';
    if (!won) { mg.classList.remove('shake'); void mg.offsetWidth; mg.classList.add('shake'); notify('error'); sfx.boom(); toast('💥 Мина!'); }
    const cells = [...mg.children]; let k = 0;
    grid.forEach((b, i) => {
      const c = cells[i]; if (!c || c.classList.contains('safe') || i === hit) return;
      const d = b && !won ? 160 + Math.min(k++, 12) * 70 : 0; // цепная реакция
      setTimeout(() => { if (!alive) return; c.classList.add(b ? 'bomb' : 'dim'); if (b) c.textContent = '💣'; else c.innerHTML = DIA; if (b && !won) c.classList.add('boom'); }, d);
    });
  };
  const cash = () => { const w = Math.floor(bet * mult()); state.balance += w; save(); bump(); if (w > bet) winSheet({ title: 'Вы забрали выигрыш', amount: w, chip: `Ставка ${rcI} ${fmt(bet)} · x${(w / bet).toFixed(2)}` }); else toast(`${fmt(w - bet)} ⭐`); notify('success'); sfx.cash(); end(true); };
  const click = (i, c) => {
    if (!live || c.classList.contains('safe')) return;
    if (grid[i]) {
      c.classList.add('boom'); c.textContent = '💥'; setTimeout(() => { if (alive) { c.classList.add('bomb'); c.textContent = '💣'; } }, 450);
      return end(false, i);
    }
    c.classList.add('safe'); c.innerHTML = DIA; sfx.gem(opened); opened++; mx.textContent = mult().toFixed(2) + 'x'; haptic();
    goB.textContent = `Забрать ⭐ ${fmt(bet * mult())}`;
    if (opened === size * size - mcount) cash();
  };
  goB.onclick = () => {
    if (live) { opened ? cash() : toast('Откройте хотя бы одну ячейку'); return; }
    bet = Math.floor(Number(betIn.value)); if (!(bet >= 20)) { notify('error'); return toast('Минимальная ставка 20 ⭐'); } if (bet > MAXBET) { notify('error'); return toast('Максимальная ставка 10 000 ⭐'); } if (!spend(bet)) return;
    grid = Array(size * size).fill(0); let k = 0;
    while (k < mcount) { const r = Math.floor(Math.random() * grid.length); if (!grid[r]) { grid[r] = 1; k++; } }
    opened = 0; live = true; betIn.disabled = true; mx.textContent = '1.00x'; draw(); goB.className = 'btn green'; goB.textContent = 'Забрать';
  };
  cleanup = () => { live = false; alive = false; };
  draw(); ui();
}

/* ---------- tower ---------- */
const TW_ROWS = 8, TW_EDGE = 0.92, TW_MULT = Array.from({ length: TW_ROWS }, (_, i) => Math.floor(TW_EDGE * Math.pow(1.5, i + 1) * 100) / 100);
const STAR = '<svg class="dia st" viewBox="0 0 24 24"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".55" stop-color="#ffc83d"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient></defs><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="url(#sg)" stroke="#fff0b0" stroke-width=".9" stroke-linejoin="round"/></svg>';
function towerScreen(el) {
  bar(el, 'TOWER');
  let bet = 50, live = false, alive = true, row = 0, mines = [], picks = [];
  el.insertAdjacentHTML('beforeend', `<div class="mlive"><span class="dot"></span>LIVE <span id="twx" style="margin-left:auto;color:var(--gold)">1.00x</span></div>
    <div class="tw-box" id="twb"></div>
    <div class="betrow"><input id="bet" type="number" inputmode="numeric" value="50" min="20"><button data-m="0.5">½</button><button data-m="2">×2</button><button data-max>MAX</button></div>
    <button class="btn" id="go">Сделать ставку</button>
    <div class="odds">8 этажей · на каждом 3 плитки: 1 мина и 2 безопасные · забрать выигрыш можно после любого этажа</div>`);
  const box = $('#twb'), twx = $('#twx'), goB = $('#go'), betIn = $('#bet');
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (!betIn.disabled) { betIn.value = Math.max(20, Math.floor(betIn.value * Number(b.dataset.m))); haptic(); } });
  el.querySelectorAll('[data-max]').forEach(b => b.onclick = () => { if (!betIn.disabled) { betIn.value = Math.min(MAXBET, Math.max(0, Math.floor(state.balance))); haptic(); } });
  const curMult = () => row ? TW_MULT[row - 1] : 1;
  const draw = () => {
    box.innerHTML = '';
    for (let r = TW_ROWS - 1; r >= 0; r--) {
      const d = document.createElement('div'); d.className = 'tw-r'; d.dataset.r = r;
      d.innerHTML = `<span class="tw-m">x${TW_MULT[r].toFixed(2)}</span><div class="tw-c">${[0, 1, 2].map(c => `<button class="tw-t" data-c="${c}"><i></i></button>`).join('')}</div>`;
      box.append(d);
    }
    mark();
  };
  const mark = () => [...box.children].forEach(d => { const r = +d.dataset.r; d.classList.toggle('act', live && r === row); d.classList.toggle('past', r < row); d.classList.toggle('lock', !live || r > row); });
  const end = (won, hitRow, hitCol) => {
    live = false; betIn.disabled = false; goB.className = 'btn'; goB.textContent = 'Сделать ставку'; mark();
    box.classList.remove('shake'); if (!won) { void box.offsetWidth; box.classList.add('shake'); }
    let k = 0;
    mines.forEach((mc, r) => {
      const d = box.querySelector(`.tw-r[data-r="${r}"]`); if (!d) return;
      [...d.querySelectorAll('.tw-t')].forEach((t, c) => {
        if (t.classList.contains('safe') || t.classList.contains('boom')) return;
        const delay = 120 + (k++) * 45;
        setTimeout(() => { if (!alive) return; t.classList.add(c === mc ? 'bomb' : 'dim'); t.innerHTML = c === mc ? '<span>💣</span>' : ''; }, delay);
      });
    });
  };
  const cash = () => {
    const w = Math.floor(bet * curMult()); state.balance += w; save(); bump(); if (w > bet) winSheet({ title: 'Вы забрали выигрыш', amount: w, chip: `Ставка ${rcI} ${fmt(bet)} · x${(w / bet).toFixed(2)}` }); else toast(`${fmt(w - bet)} ⭐`); notify('success'); (row >= TW_ROWS ? sfx.win : sfx.cash)(); end(true);
  };
  box.onclick = e => {
    const t = e.target.closest('.tw-t'); if (!t || !live) return;
    const d = t.closest('.tw-r'); if (+d.dataset.r !== row) return;
    const c = +t.dataset.c;
    if (c === mines[row]) { t.classList.add('boom'); t.innerHTML = '<span>💥</span>'; notify('error'); sfx.boom(); toast('💥 Мина!'); return end(false, row, c); }
    t.classList.add('safe'); t.innerHTML = STAR; sfx.gem(row); haptic(); row++; twx.textContent = curMult().toFixed(2) + 'x';
    goB.textContent = `Забрать ⭐ ${fmt(bet * curMult())}`; mark();
    if (row >= TW_ROWS) setTimeout(() => { if (alive && live) cash(); }, 450);
  };
  goB.onclick = () => {
    if (live) { row ? cash() : toast('Поднимитесь хотя бы на один этаж'); return; }
    bet = Math.floor(Number(betIn.value)); if (!(bet >= 20)) { notify('error'); return toast('Минимальная ставка 20 ⭐'); } if (bet > MAXBET) { notify('error'); return toast('Максимальная ставка 10 000 ⭐'); } if (!spend(bet)) return;
    mines = Array.from({ length: TW_ROWS }, () => Math.floor(Math.random() * 3)); row = 0; live = true; betIn.disabled = true; twx.textContent = '1.00x';
    draw(); goB.className = 'btn green'; goB.textContent = 'Забрать'; sfx.drop();
  };
  cleanup = () => { live = false; alive = false; };
  draw();
}

/* ---------- ladder (лесенка) ---------- */
const LD_COLS = 9, LD_ROWS = 12, LD_EDGE = 0.96, LD_CAP = 2500;
const LD_MAN = '<svg viewBox="0 0 24 32" aria-hidden="true"><g class="lg l1"><rect x="7.6" y="21" width="4" height="9" rx="1.8" fill="#346e4f"/><rect x="6.8" y="28" width="5.4" height="3" rx="1.4" fill="#2a2218"/></g><g class="lg l2"><rect x="12.4" y="21" width="4" height="9" rx="1.8" fill="#346e4f"/><rect x="11.8" y="28" width="5.4" height="3" rx="1.4" fill="#2a2218"/></g><rect x="5.6" y="11.5" width="12.8" height="11.5" rx="3.4" fill="#ff9d2e"/><rect x="5.6" y="17" width="12.8" height="2.2" fill="#ffd23f" opacity=".9"/><rect x="2.4" y="12.5" width="3.6" height="8" rx="1.8" fill="#ff9d2e"/><rect x="18" y="12.5" width="3.6" height="8" rx="1.8" fill="#ff9d2e"/><circle cx="12" cy="8" r="4.8" fill="#ffd2a3"/><circle cx="10.2" cy="8.4" r=".8" fill="#2a1a10"/><circle cx="13.8" cy="8.4" r=".8" fill="#2a1a10"/><path d="M6.6 6.6a5.4 5.4 0 0 1 10.8 0z" fill="#ffd23f"/><rect x="5.6" y="6" width="12.8" height="1.8" rx=".9" fill="#f2b01a"/></svg>';
const LD_ROCK = '<svg class="ldrock" viewBox="0 0 24 24"><path d="M3.5 17.5 6 9l5-4.5 6.5 2 3.5 7-3 6.5H7z" fill="#8a93a8" stroke="#3d4458" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 9l5 1.5 6.5-3.5M11 10.5 9.5 19" stroke="#c4cbdb" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".7"/></svg>';
function ladderMults(n) {
  const p = (LD_COLS - n) / LD_COLS, out = [];
  for (let i = 1; i <= LD_ROWS; i++) { const m = Math.min(LD_CAP, Math.floor(LD_EDGE * 100 / Math.pow(p, i)) / 100); out.push(m); if (m >= LD_CAP) break; }
  return out;   // последний элемент — верхний этаж (достигнув его, выигрыш забирается автоматически)
}
function ladderScreen(el) {
  bar(el, 'LADDER');
  let bet = 50, n = 3, live = false, busy = false, alive = true, row = 0, mult = ladderMults(n), pos = null;
  el.insertAdjacentHTML('beforeend', `<div class="mlive"><span class="dot"></span>LIVE <span id="ldx" style="margin-left:auto;color:var(--gold)">1.00x</span></div>
    <div class="ld-box" id="ldb"></div>
    <div class="ld-n"><span>Камней:</span>${[2, 3, 4, 5, 6, 7].map(k => `<button data-n="${k}"${k === n ? ' class="on"' : ''}>${k}</button>`).join('')}</div>
    <div class="betrow"><input id="bet" type="number" inputmode="numeric" value="50" min="20"><button data-m="0.5">½</button><button data-m="2">×2</button><button data-max>MAX</button></div>
    <button class="btn" id="go">Сделать ставку</button>
    <div class="odds">Выбери ячейку на этаже — наш рабочий пойдёт туда, и упадут камни. Попал камень в твою ячейку — ставка сгорает. Забрать выигрыш можно после любого этажа</div>`);
  const box = $('#ldb'), ldx = $('#ldx'), goB = $('#go'), betIn = $('#bet');
  const T = []; const later = (f, ms) => { const t = setTimeout(() => { if (alive) f(); }, ms); T.push(t); };
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (!betIn.disabled) { betIn.value = Math.max(20, Math.floor(betIn.value * Number(b.dataset.m))); haptic(); } });
  el.querySelectorAll('[data-max]').forEach(b => b.onclick = () => { if (!betIn.disabled) { betIn.value = Math.min(MAXBET, Math.max(0, Math.floor(state.balance))); haptic(); } });
  const curMult = () => row ? mult[row - 1] : 1;
  const fm = m => m >= 1000 ? (m / 1000).toFixed(m >= 10000 ? 0 : 1).replace('.0', '') + 'k' : m.toFixed(2);
  const draw = () => {
    box.innerHTML = '';
    for (let r = mult.length - 1; r >= 0; r--) {
      const d = document.createElement('div'); d.className = 'ld-r'; d.dataset.r = r;
      d.innerHTML = `<span class="ld-m">x${fm(mult[r])}</span><div class="ld-c">${Array.from({ length: LD_COLS }, (_, c) => `<button class="ld-t" data-c="${c}" style="--i:${c}"></button>`).join('')}</div>`;
      box.append(d);
    }
    box.insertAdjacentHTML('beforeend', '<div class="ld-start"><span>СТАРТ</span></div><div class="ld-me" id="ldme">' + LD_MAN + '</div>');
    pos = null; place(null);
    mark();
  };
  const mark = () => [...box.querySelectorAll('.ld-r')].forEach(d => { const r = +d.dataset.r; d.classList.toggle('act', live && r === row); d.classList.toggle('past', r < row); d.classList.toggle('lock', !live || r > row); });
  const me = () => $('#ldme', box);
  const place = (cell, walk) => {                                  // ставим человечка на ячейку (или на старт)
    const m = me(); if (!m) return; const b = box.getBoundingClientRect(); let x, y;
    if (cell) { const r = cell.getBoundingClientRect(); x = r.left - b.left + r.width / 2; y = r.top - b.top + r.height / 2 + 4; }
    else { const st = box.querySelector('.ld-start').getBoundingClientRect(); x = st.left - b.left + st.width / 2; y = st.top - b.top + st.height / 2 + 6; }
    m.style.transform = `translate(${x - 13}px,${y - 30}px)`;
    if (walk) { m.classList.add('walk'); later(() => m.classList.remove('walk'), 480); }
  };
  const popAt = (cell, txt, cls) => {                              // всплывающая надпись над ячейкой
    const b = box.getBoundingClientRect(), r = cell.getBoundingClientRect(), e = document.createElement('span');
    e.className = 'ld-pop ' + (cls || ''); e.textContent = txt; e.style.left = (r.left - b.left + r.width / 2) + 'px'; e.style.top = (r.top - b.top) + 'px';
    box.append(e); later(() => e.remove(), 1100);
  };
  const sparks = () => {                                           // салют при выигрыше
    const b = box.getBoundingClientRect(), x = b.width / 2, y = b.height * .45;
    for (let i = 0; i < 18; i++) {
      const e = document.createElement('i'), a = Math.random() * 6.283, d = 60 + Math.random() * 110;
      e.className = 'ld-sp'; e.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;background:${['#ffd23f', '#3ee48f', '#7af0d0', '#fff', '#ff9d2e'][i % 5]}`;
      box.append(e); later(() => e.remove(), 1000);
    }
    box.classList.add('win'); later(() => box.classList.remove('win'), 900);
  };
  const end = won => {
    live = false; busy = false; betIn.disabled = false; goB.className = 'btn'; goB.textContent = 'Сделать ставку'; mark();
    el.querySelectorAll('[data-n]').forEach(b => b.disabled = false);
    if (!won) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
  };
  const cash = () => {
    const w = Math.floor(bet * curMult()); state.balance += w; save(); bump(); if (w > bet) winSheet({ title: 'Вы забрали выигрыш', amount: w, chip: `Ставка ${rcI} ${fmt(bet)} · x${(w / bet).toFixed(2)}` }); else toast(`${fmt(w - bet)} ⭐`); notify('success'); (row >= mult.length ? sfx.win : sfx.cash)(); sparks(); end(true);
  };
  box.onclick = e => {
    const t = e.target.closest('.ld-t'); if (!t || !live || busy) return;
    const d = t.closest('.ld-r'); if (+d.dataset.r !== row) return;
    const c = +t.dataset.c, cells = [...d.querySelectorAll('.ld-t')];
    busy = true; haptic(); sfx.hop(); t.classList.add('mine'); place(t, true); later(() => me().classList.add('land'), 470); later(() => me().classList.remove('land'), 760);
    const cols = Array.from({ length: LD_COLS }, (_, i) => i); for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
    const rocks = cols.slice(0, n), hit = rocks.includes(c);          // n разных камней падают в случайные ячейки этого этажа
    const T0 = 560;
    rocks.forEach((rc, k) => later(() => {
      const cell = cells[rc]; cell.insertAdjacentHTML('beforeend', LD_ROCK); cell.classList.add('rocked'); sfx.whoosh();
      later(() => { cell.classList.add('imp'); sfx.thud(); sfx.peg(.9 + k * .1); box.classList.remove('thud'); void box.offsetWidth; box.classList.add('thud'); }, 300);
      if (rc === c && hit) later(() => { cell.classList.add('crush'); me().classList.add('dead'); box.classList.add('hurt'); later(() => box.classList.remove('hurt'), 700); notify('error'); sfx.squash(); sfx.boom(); }, 300);
    }, T0 + k * 120));
    later(() => {
      if (hit) { toast('🪨 Камень!'); return end(false); }
      t.classList.add('safe'); sfx.gem(row); popAt(t, 'x' + fm(mult[row]), 'up'); row++; busy = false; ldx.textContent = curMult().toFixed(2) + 'x'; ldx.classList.remove('pop'); void ldx.offsetWidth; ldx.classList.add('pop');
      goB.textContent = `Забрать ⭐ ${fmt(bet * curMult())}`; mark();
      if (row >= mult.length) later(() => { if (live) cash(); }, 500);
    }, T0 + n * 120 + 700);
  };
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
    if (live) return; n = +b.dataset.n; mult = ladderMults(n); row = 0;
    el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); haptic(); draw();
  });
  goB.onclick = () => {
    if (busy) return;
    if (live) { row ? cash() : toast('Поднимитесь хотя бы на один этаж'); return; }
    bet = Math.floor(Number(betIn.value)); if (!(bet >= 20)) { notify('error'); return toast('Минимальная ставка 20 ⭐'); } if (bet > MAXBET) { notify('error'); return toast('Максимальная ставка 10 000 ⭐'); } if (!spend(bet)) return;
    row = 0; live = true; betIn.disabled = true; ldx.textContent = '1.00x'; el.querySelectorAll('[data-n]').forEach(b => b.disabled = true);
    draw(); goB.className = 'btn green'; goB.textContent = 'Забрать'; sfx.drop();
  };
  cleanup = () => { live = false; alive = false; T.forEach(clearTimeout); };
  draw(); later(() => place(null), 60);
}

/* ---------- лидерборд (онлайн, по балансу) ---------- */
function tourScreen(el) {
  el.insertAdjacentHTML('beforeend', `<div class="tour"><h2>Лидерборд</h2><p class="sub" style="margin-top:6px">Топ-10 игроков по балансу</p><div id="lbBody"><div class="empty lb-ld">Загрузка…</div></div></div>`);
  const body = $('#lbBody'); let dead = false; cleanup = () => { dead = true; };
  const myId = TGU ? String(TGU.id) : '';
  const avHtml = (p, nm) => `<span class="lb-i">${esc((String(nm || '?').replace('@', '')[0] || '?').toUpperCase())}</span>${p ? `<img src="${esc(p)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}`;
  const balHtml = v => `<i class="rc"></i>${fmt(v)}`;
  const render = (top, me) => {
    const pod = i => {
      const u = top[i], cls = ['p1', 'p2', 'p3'][i], st = ['s1', 's2', 's3'][i];
      return `<div class="pl ${cls}">${i === 0 ? '<div class="crown"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#ffd23f" stroke="#b57a0c" stroke-width="1.2" stroke-linejoin="round"/></svg></div>' : ''}
        <div class="av lbav">${u ? avHtml(u.photo, u.name) : '<span class="lb-i">?</span>'}</div>
        <div class="nk">${u ? esc(u.name) : 'NOBODY'}</div>${u ? `<div class="pbal">${balHtml(u.bal)}</div>` : ''}<div class="step ${st}">${i + 1}</div></div>`;
    };
    const rows = [];
    for (let i = 3; i < 10; i++) {
      const u = top[i];
      rows.push(u ? `<div class="rk${u.id === myId ? ' me' : ''}" style="animation-delay:${.3 + (i - 3) * .05}s"><span class="n">#${i + 1}</span><span class="a lbav">${avHtml(u.photo, u.name)}</span><span class="t">${esc(u.name)}</span><span class="b">${balHtml(u.bal)}</span></div>`
        : `<div class="rk" style="animation-delay:${.3 + (i - 3) * .05}s"><span class="n">#${i + 1}</span><span class="a q">?</span><span class="t">NOBODY</span></div>`);
    }
    const inTop = top.some(u => u.id === myId);
    const mine = !inTop && me && TGU ? `<div class="rk me"><span class="n">${me.rank ? '#' + me.rank : '—'}</span><span class="a lbav">${avHtml(TGU.photo_url, me.name)}</span><span class="t">${esc(me.name)} (вы)</span><span class="b">${balHtml(Math.floor(state.balance))}</span></div>` : '';
    body.innerHTML = `<div class="podium">${pod(1)}${pod(0)}${pod(2)}</div><div class="ranks">${rows.join('')}${mine ? '<div class="rk-sep"></div>' + mine : ''}</div>`;
  };
  const cache = store.get('gr4_lb', null), cached = !!(cache && Array.isArray(cache.top) && cache.top.length);
  if (cached) render(cache.top, cache.me);   // сразу показываем последний известный топ — без пустого пьедестала
  if (!TGU || !INIT) { body.innerHTML = '<div class="empty" style="margin-top:14px">Откройте игру через бота, чтобы увидеть онлайн-топ</div>'; return; }
  (async () => {
    try {
      if (Math.floor(state.balance) !== lastPushed) await syncAccount();
      const d = await api('/api/top', {});
      if (dead) return;
      if (d && d.ok) {
        const same = cached && JSON.stringify(cache.top) === JSON.stringify(d.top) && JSON.stringify(cache.me) === JSON.stringify(d.me);
        store.set('gr4_lb', { top: d.top || [], me: d.me });
        if (!same) { if (cached) body.classList.add('noanim'); render(d.top || [], d.me); }
      } else body.insertAdjacentHTML('beforeend', `<div class="empty" style="margin-top:14px">${esc(apiErr(d))}</div>`);
    } catch (e) { if (!dead) body.insertAdjacentHTML('beforeend', `<div class="empty" style="margin-top:14px">${esc(apiErr(null, e))}</div>`); }
  })();
}

/* ---------- tasks ---------- */
const TASK_GOAL = 1000, TASK_REW = 100;
const TASK_LINK = 'https://t.me/xdsold';
const SUBS = [
  ];   // сюда позже добавим подписки на каналы LuxDrop, когда они появятся
const subTask = s => `<div class="task wide" id="${s.id}"><div class="ti"><h3>${s.title}</h3><span class="rew">+⭐ ${fmt(s.rew)}</span></div><div class="ta two"><button class="pbtn ghost" id="${s.id}a">Выполнить</button><button class="pbtn" id="${s.id}b"></button></div></div>`;
let tasks = store.get('gr3_tasks', {}); if (!tasks || typeof tasks !== 'object') tasks = {};
const saveTasks = () => store.set('gr3_tasks', tasks);
function grant(n) { state.balance += n; save(); bump(); notify('success'); toast(`+${fmt(n)} ⭐ на баланс`); }
function openTG(url) { try { if (tg && tg.openTelegramLink) return tg.openTelegramLink(url); } catch (e) {} window.open(url, '_blank'); }

function tasksScreen(el) {
  el.insertAdjacentHTML('beforeend', `<div class="tour"><h2>✅ Задания</h2><p class="sub" style="margin-top:6px">Выполняй и получай Luxcoin</p></div>
    <div class="task wide nick" id="t8"><div class="ti"><h3>Поставь @LuxDrop в ник</h3><span class="rew">+⭐ 100 000 / сутки</span></div><div class="ta two"><button class="pbtn ghost" id="t8a">Выполнить</button><button class="pbtn" id="t8b">Проверить</button></div></div>
    <div class="task" id="t1"><div class="ti"><h3>Зайти в LuxDrop</h3><span class="rew">+⭐ 1</span></div><div class="ta"><button class="pbtn" id="t1b"></button></div></div>
    <div class="task wide" id="t2"><div class="ti"><h3>Написать комплимент владельцу</h3><span class="rew">+⭐ 5</span></div><div class="ta two"><button class="pbtn ghost" id="t2a">Выполнить</button><button class="pbtn" id="t2b"></button></div></div>
    <div class="task" id="t3"><div class="ti"><h3>Апнуть 1 000 ⭐</h3><span class="rew">+⭐ 100</span>
      <div class="prog"><i id="t3p"></i></div><div class="pt" id="t3t"></div></div><div class="ta"><button class="pbtn" id="t3b">Забрать</button></div></div>`);
  const b1 = $('#t1b'), b2a = $('#t2a'), b2b = $('#t2b'), b3 = $('#t3b');
  const paint = () => {
    // 1
    b1.textContent = tasks.t1 ? 'Выполнено ✓' : 'Проверить'; b1.disabled = !!tasks.t1; b1.classList.toggle('done', !!tasks.t1);
    // 2
    b2a.disabled = tasks.t2 === 'claimed';
    b2b.textContent = tasks.t2 === 'claimed' ? 'Получено ✓' : tasks.t2 === 'done' ? 'Забрать' : 'Проверить';
    b2b.disabled = tasks.t2 === 'claimed'; b2b.classList.toggle('done', tasks.t2 === 'claimed');
    // 4, 5
    SUBS.forEach(s => { const d = tasks[s.id] === 'claimed', bb = $('#' + s.id + 'b'); bb.textContent = d ? 'Получено ✓' : 'Проверить'; bb.disabled = d; bb.classList.toggle('done', d); $('#' + s.id + 'a').disabled = d; });
    // 3
    const bal = Math.floor(state.balance), pct = Math.min(100, bal / TASK_GOAL * 100);
    $('#t3p').style.width = pct + '%'; $('#t3t').textContent = `Баланс: ⭐ ${fmt(bal)} / ${fmt(TASK_GOAL)}`;
    b3.textContent = tasks.t3 ? 'Получено ✓' : 'Забрать'; b3.disabled = !!tasks.t3 || bal < TASK_GOAL; b3.classList.toggle('done', !!tasks.t3);
  };
  b1.onclick = () => { if (tasks.t1) return; tasks.t1 = 'claimed'; saveTasks(); grant(1); paint(); };
  b2a.onclick = () => { openTG(TASK_LINK); if (!tasks.t2) { tasks.t2 = 'done'; saveTasks(); toast('Задание выполнено — нажмите «Забрать»'); paint(); } };
  b2b.onclick = () => {
    if (!tasks.t2) return toast('Сначала нажмите «Выполнить»');
    if (tasks.t2 === 'claimed') return; tasks.t2 = 'claimed'; saveTasks(); grant(5); paint();
  };
  b3.onclick = () => { if (tasks.t3 || state.balance < TASK_GOAL) return; tasks.t3 = 'claimed'; saveTasks(); grant(TASK_REW); paint(); };
  SUBS.forEach(s => {
    $('#' + s.id + 'a').onclick = () => { openTG(s.link); if (!tasks[s.id]) { tasks[s.id] = 'done'; saveTasks(); toast('Задание выполнено — нажмите «Проверить»'); } };
    $('#' + s.id + 'b').onclick = () => {
      if (tasks[s.id] === 'claimed') return;
      if (!tasks[s.id]) return toast('Сначала нажмите «Выполнить»');
      tasks[s.id] = 'claimed'; saveTasks(); grant(s.rew); paint();
    };
  });
  const b8a = $('#t8a'), b8b = $('#t8b');
  let nickBusy = false;
  const paintNick = () => {
    const now = Date.now();
    if (nickBusy) { b8b.textContent = 'Проверяем…'; b8b.disabled = true; }
    else if (nick.pending) { b8b.textContent = 'На проверке у админа'; b8b.disabled = true; }
    else if (nick.next > now) { const ms = nick.next - now, h = Math.floor(ms / 3600000), mm = Math.floor(ms % 3600000 / 60000); b8b.textContent = `Через ${h} ч ${mm} мин`; b8b.disabled = true; }
    else { b8b.textContent = 'Проверить'; b8b.disabled = false; }
  };
  b8a.onclick = () => {
    const mo = modal(`<div class="g-n" style="margin-top:4px">Поставь @LuxDrop в ник</div>
      <div style="font-size:13px;color:var(--mut);line-height:1.6;margin:8px 0 14px;text-align:left">
      1. Откройте настройки Telegram → «Изменить профиль».<br>2. В поле «Имя» или «Фамилия» допишите <b>@LuxDrop</b>, например: «Вася @LuxDrop».<br>3. Сохраните изменения.<br>4. Вернитесь сюда и нажмите «Проверить» — заявку рассмотрит администратор.<br><br>Награда начисляется каждые 24 часа, пока ник установлен.</div>
      <button class="btn" id="nkOk">Понятно</button>`);
    mo.el.querySelector('#nkOk').onclick = mo.close;
  };
  b8b.onclick = async () => {
    if (nickBusy || b8b.disabled) return;
    nickBusy = true; paintNick();
    try {
      const d = await api('/api/nickcheck', {});
      if (d && d.ok && d.pending) { nick.pending = true; notify('success'); toast('Заявка отправлена администратору, ждите подтверждения'); }
      else if (d && d.err === 'notfound') toast('Не нашли @LuxDrop в вашем имени — проверьте настройки и попробуйте снова');
      else if (d && d.err === 'wait') { nick.next = d.next || (Date.now() + 1000); toast('Уже получено сегодня, попробуйте позже'); }
      else toast(apiErr(d));
    } catch (e) { toast(apiErr(null, true)); }
    nickBusy = false; paintNick();
  };
  paintNick();
  const nickTimer = setInterval(() => { if (!nickBusy) paintNick(); }, 30000);
  balanceHook = paint; taskPaint = () => { paint(); paintNick(); }; cleanup = () => { balanceHook = null; taskPaint = null; clearInterval(nickTimer); };
  paint(); syncAccount();
}

/* ---------- аккаунт: связь с Worker (переводы от админа) ---------- */
const API = 'https://luxdrop-bot.thekerv666.workers.dev';   // ⚠️ замени на адрес СВОЕГО нового Worker'а для LuxDrop
const ADMIN_ID = 5093384439;
const TGU = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || INIT_USER || null;
async function api(path, body) {
  if (PULL && path === '/api/sync' && !(body && body.pull)) return { ok: false, err: 'pull' };   // пока не получили данные аккаунта — свои не отправляем
  // text/plain — «простой» запрос без предварительного CORS-запроса (работает надёжнее в Telegram)
  const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' },
    keepalive: true, body: JSON.stringify(Object.assign({ initData: INIT, dev: DEV_ID }, body || {})) });
  let d; try { d = await r.json(); } catch (e) { throw new Error('http ' + r.status); }
  return d;
}
const apiErr = (d, e) => e ? 'Сервер недоступен. Вставь новый worker.js в Cloudflare и нажми Deploy' :
  d && d.err === 'nokv' ? 'К воркеру не привязан KV (имя DB)' : d && d.err === 'auth' ? (d.why === 'stale' ? 'Сессия устарела — закройте игру и откройте заново через бота' : d.why === 'empty' || d.why === 'nohash' ? 'Telegram не передал данные входа — закройте игру и откройте заново через бота (кнопка «Играть»)' : 'Не удалось подтвердить вход — закройте игру и откройте заново через бота') : d && d.err === 'forbidden' ? 'Нет прав' : d && d.err === 'quota' ? 'Лимит записей Cloudflare KV на сегодня исчерпан — сбросится в 03:00 по Минску' : d && d.err === 'srv' ? 'Ошибка воркера: ' + (d.msg || '') : 'Ошибка, попробуйте ещё раз';
let syncing = false, lastPushed = -1, taskPaint = null, lastTasksSent = '';
let nick = { next: 0, pending: false };
const invSummary = () => { const o = {}; state.inv.forEach(g => { o[g.n] = (o[g.n] || 0) + 1; }); return o; };
const pinNames = () => cleanPins().map(id => { const g = invGift(id); return g ? g.n : null; }).filter(Boolean);
/* ---------- блокировка ---------- */
let banEl = null;
function showBan(on) {
  try { if (on) localStorage.setItem('gr5_ban', String(TGU && TGU.id || '1')); else localStorage.removeItem('gr5_ban'); } catch (e) {}   // флаг привязан к id аккаунта, а не к устройству
  if (!on) { if (banEl) { banEl.remove(); banEl = null; } return; }
  if (banEl) return;
  banEl = document.createElement('div'); banEl.id = 'banned';
  banEl.innerHTML = '<div><b>🚫</b><h2>Вы заблокированы</h2><p>Администратор ограничил вам доступ к LuxDrop.</p></div>';
  document.body.appendChild(banEl);
}
try { const bf = localStorage.getItem('gr5_ban'); if (bf && TGU && bf === String(TGU.id)) setTimeout(() => showBan(true), 0); else if (bf) localStorage.removeItem('gr5_ban'); } catch (e) {}
async function syncAccount() {
  if (syncing || !TGU || !INIT) return;
  syncing = true;
  try {
    let bal = Math.floor(state.balance);
    const tj = JSON.stringify(tasks), body = PULL ? { pull: 1, tasks: {} } : { bal, inv: invSummary(), pins: pinNames() };
    if (!PULL && tj !== lastTasksSent) body.tasks = tasks;   // задания шлём только когда они изменились (экономим чтение на сервере)
    const d = await api('/api/sync', body);
    if (d && d.err === 'banned') { showBan(true); return; }
    if (d && d.ok && banEl) showBan(false);
    if (d && d.ok && body.tasks) lastTasksSent = tj;
    if (d && d.ok) {
      let ch = false;
      const pulled = PULL && d.pull;
      if (d.tasks && typeof d.tasks === 'object') {   // задания выполняются раз и навсегда: берём лучшее из устройства и сервера
        const rk = { claimed: 2, done: 1 }; let tch = false;
        Object.keys(d.tasks).forEach(k => { if ((rk[d.tasks[k]] || 0) > (rk[tasks[k]] || 0)) { tasks[k] = d.tasks[k]; tch = true; } });
        if (tch) { saveTasks(); if (taskPaint) taskPaint(); }
      }
      if (pulled) {                                   // данные этого аккаунта с сервера (баланс, инвентарь, закрепы)
        state.balance = Math.max(0, Math.floor(Number(d.pull.bal) || 0)); state.inv = [];
        Object.keys(d.pull.inv || {}).forEach(n => { if (BY[n]) for (let i = 0, c = Math.min(500, Number(d.pull.inv[n]) || 0); i < c; i++) state.inv.push({ id: uid(), n }); });
        PINS = []; (d.pull.pins || []).forEach(n => { const g = state.inv.find(x => x.n === n && !PINS.includes(x.id)); if (g) PINS.push(g.id); }); savePins();
        PULL = false; try { localStorage.removeItem('gr5_pull'); } catch (x) {}
        save(); lastPushed = Math.floor(state.balance); lastTasksSent = ''; if (d.welcome > 0) toast(`🎁 Приветственный бонус: ${fmt(d.welcome)} ⭐`);
        { const sc = document.querySelector('.screen'), sm = sc && sc.dataset.mode; if (sm === 'profile' || sm === 'cases' || sm === 'ref') go(sm); }
        return;
      }
      if (d.rmg && !pulled) {                          // админ удалил подарки — убираем у себя (сначала незакреплённые)
        const pinned = new Set(cleanPins()); let cnt = 0;
        Object.keys(d.rmg).forEach(n => { let k = Number(d.rmg[n]) || 0; const mine = state.inv.filter(g => g.n === n).sort((a, b) => pinned.has(a.id) - pinned.has(b.id));
          mine.slice(0, k).forEach(g => { state.inv = state.inv.filter(x => x.id !== g.id); cnt++; }); });
        if (cnt) { cleanPins(); ch = true; toast('Администратор удалил подарки из инвентаря'); }
      }
      if (d.gifts && d.gifts.length) { d.gifts.forEach(n => { if (BY[n]) { addGift(n); toast(`🎁 Награда за друга: ${n}`); } }); ch = true; }
      if (d.welcome > 0) { state.balance += d.welcome; ch = true; toast(`🎁 Приветственный бонус: ${fmt(d.welcome)} ⭐`); }
      if (d.credit > 0) { state.balance += d.credit; ch = true; toast(`🎁 Вам пришло ${fmt(d.credit)} ⭐`); }
      if (d.debit > 0) { const t = Math.min(d.debit, Math.floor(state.balance)); state.balance -= t; ch = true; if (t) toast(`С баланса списано ${fmt(t)} ⭐`); }
      if (d.nick) { nick = d.nick; if (taskPaint) taskPaint(); }
      if (ch) { save(); bump(); notify('success'); bal = Math.floor(state.balance); api('/api/sync', { bal }).catch(() => {}); }
      lastPushed = bal;
    }
  } catch (e) {} finally { syncing = false; }
}
function autoIncome() {}   // автоначислений больше нет
window.addEventListener('focus', () => syncAccount());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { autoIncome(); syncAccount(); } else if (Math.floor(state.balance) !== lastPushed) syncAccount(); });
setInterval(() => { if (!document.hidden) syncAccount(); }, 20000);   // раз в 20 с: баланс уходит на сервер, переводы/списания приходят

/* ---------- profile ---------- */
function adminBox(el) {
  el.insertAdjacentHTML('beforeend', `<div class="adm"><h4>Игроки: перевод и списание Luxcoin</h4><div class="row">
    <input id="xfq" placeholder="ID или @username" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="ok" id="xfok">ОК</button></div>
    <button class="ulist-btn" id="ulBtn">Все игроки</button></div>`);
  $('#ulBtn').onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const d = await api('/api/users', {});
      if (!d || !d.ok) return toast(apiErr(d));
      const fmtT = t => t ? new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
      modal(`<h3 style="margin:0 0 4px;text-align:center">Игроки: ${d.total}</h3><div class="ul-sub">по последней активности</div><div class="ul-list">${d.users.map((u, i) => `<div class="ul-r"><b class="ul-n">${i + 1}</b><div class="ul-av">${esc((String(u.name).replace('@', '')[0] || '?').toUpperCase())}</div><div class="ul-i"><div class="ul-nm">${esc(u.name)}</div><div class="ul-s">ID ${esc(u.id)} · ${fmtT(u.at)}</div></div><div class="ul-b"><i class="rc"></i>${fmt(u.bal || 0)}</div></div>`).join('')}</div>`);
    } catch (x) { toast('Нет связи'); } finally { b.disabled = false; }
  };
  const ok = $('#xfok');
  const run = async () => {
    const q = $('#xfq').value.trim(); if (!q) return toast('Введите ID или юзернейм');
    ok.disabled = true;
    try {
      const d = await api('/api/lookup', { q });
      if (!d || !d.ok) return toast(d && d.err === 'nf' ? 'Игрок не найден — пусть откроет игру хотя бы раз' : apiErr(d));
      const amounts = [10, 100, 500, 1000, 5000, 10000];
      const at = d.at ? new Date(d.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
      const m = modal(`<div class="lk"><div class="lk-av" id="lkav"><span>${esc((String(d.name).replace('@', '')[0] || '?').toUpperCase())}</span></div>
        <div class="lk-nm">${esc(d.name)}</div><div class="lk-id">ID ${esc(d.id)}</div>
        <div class="lk-bal"><i class="rc"></i> ${fmt(d.bal || 0)}</div>
        <div class="lk-sub">Баланс на ${at}${d.pending ? ` · в очереди: ${d.pending > 0 ? '+' : ''}${fmt(d.pending)}` : ''}</div></div>
        <div class="xf-amt">${amounts.map(x => `<button data-a="${x}">${fmt(x)}</button>`).join('')}</div>
        <input class="xf-in" id="xfa" type="number" inputmode="numeric" min="1" placeholder="Сумма">
        <div class="g-act"><button class="btn red" id="xftake">Списать</button><button class="btn green" id="xfgo">Начислить</button></div>`);
      if (d.photo) { const im = new Image(); im.alt = ''; im.onload = () => { const a = $('#lkav', m.el); if (a) { a.innerHTML = ''; a.append(im); } }; im.src = d.photo; }
      m.el.querySelectorAll('.xf-amt button').forEach(b => b.onclick = () => {
        m.el.querySelectorAll('.xf-amt button').forEach(x => x.classList.toggle('on', x === b)); $('#xfa', m.el).value = b.dataset.a;
      });
      const act = (path, label, btn) => async () => {
        const amt = Math.floor(Number($('#xfa', m.el).value));
        if (!(amt >= 1)) return toast('Введите сумму');
        btn.disabled = true;
        try {
          const r = await api(path, { to: d.id, amount: amt });
          if (r && r.ok) { m.close(); toast(`✅ ${label} ${fmt(amt)} ⭐: ${d.name}`); notify('success'); $('#xfq').value = ''; }
          else { toast(apiErr(r)); btn.disabled = false; }
        } catch (e) { toast(apiErr(null, e)); btn.disabled = false; }
      };
      const g = $('#xfgo', m.el), t = $('#xftake', m.el);
      g.onclick = act('/api/give', 'Начислено', g); t.onclick = act('/api/take', 'Списано', t);
    } catch (e) { toast(apiErr(null, e)); } finally { ok.disabled = false; }
  };
  ok.onclick = run; $('#xfq').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
}
/* ---------- настройки: цвет приложения и вибрация ---------- */
const THEMES = [
  { n: 'LuxDrop', a: '#34d27b', b: '#16a05a' },
];
function applyTheme(i) {
  const r = document.documentElement, t = THEMES[i] || THEMES[0];
  ['--ta', '--tb', '--t1', '--t2', '--tbg', '--tgl'].forEach(k => r.style.removeProperty(k));
  if (!i || !THEMES[i]) { r.removeAttribute('data-theme'); } else {
    r.setAttribute('data-theme', i); r.style.setProperty('--ta', t.a); r.style.setProperty('--tb', t.b); r.style.setProperty('--t1', t.t1); r.style.setProperty('--t2', t.t2); r.style.setProperty('--tbg', t.bg); r.style.setProperty('--tgl', t.gl);
  }
  try { tg && tg.setHeaderColor && tg.setHeaderColor(i ? t.bg : '#040605'); tg && tg.setBackgroundColor && tg.setBackgroundColor(i ? t.bg : '#040605'); } catch (e) {}
}
let themeIdx = Number(store.get('gr4_theme', 0)) || 0; if (!THEMES[themeIdx]) themeIdx = 0; applyTheme(themeIdx);
/* ---------- снег (лёгкий, на весь экран; частота кадров = частоте экрана, до 120 fps) ---------- */
let SNOW = false, SNOWC = '#ffffff', SNOWN = 56; try { SNOW = localStorage.getItem('gr4_snow') === '1'; SNOWC = localStorage.getItem('gr4_snowc') || SNOWC; SNOWN = Math.min(160, Math.max(10, Number(localStorage.getItem('gr4_snown')) || SNOWN)); } catch (e) {}
const SNOWCOLORS = ['#ffffff', '#9fd2ff', '#ffb3d9', '#c9a4ff', '#ffe08a', '#a6f0c6'];
let snowFix = null;
let snowEl = null, snowRaf = 0;
function snowApply() {
  if (!SNOW) { cancelAnimationFrame(snowRaf); snowRaf = 0; snowFix = null; if (snowEl) { snowEl.remove(); snowEl = null; } return; }
  if (snowEl) return;
  const cv = snowEl = document.createElement('canvas'); cv.id = 'snow'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let W = 0, H = 0, flakes = [];
  const size = () => { W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); };
  size(); window.addEventListener('resize', size);
  const mk = () => ({ x: Math.random() * W, y: Math.random() * H, r: (.8 + Math.random() * 1.9) * dpr, v: (28 + Math.random() * 42) * dpr, ph: Math.random() * 6.283, sw: (10 + Math.random() * 18) * dpr, a: .35 + Math.random() * .5 });
  const nOf = () => Math.round(SNOWN * (document.documentElement.classList.contains('ios') ? .7 : 1));
  snowFix = () => { const n = nOf(); while (flakes.length < n) flakes.push(mk()); flakes.length = Math.min(flakes.length, n); }; snowFix();
  let last = performance.now();
  const tick = now => {
    if (!snowEl) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = SNOWC;
    for (const f of flakes) {
      f.y += f.v * dt; f.ph += dt * .9; const x = f.x + Math.sin(f.ph) * f.sw;
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 7); ctx.fill();
    }
    snowRaf = requestAnimationFrame(tick);
  };
  snowRaf = requestAnimationFrame(tick);
}
snowApply();
/* ---------- туман ---------- */
let SMOKE = true, LOWFX = false; try { SMOKE = localStorage.getItem('lx_smoke') !== '0'; LOWFX = localStorage.getItem('lx_low') === '1'; } catch (e) {}
function fxApply() { const r = document.documentElement.classList; r.toggle('nosmoke', !SMOKE); r.toggle('lowfx', LOWFX); }
fxApply();
let FOG = false, FOGN = 50; try { FOG = localStorage.getItem('gr4_fog') === '1'; FOGN = Math.min(100, Math.max(10, Number(localStorage.getItem('gr4_fogn')) || FOGN)); } catch (e) {}
let fogEl = null, fogRaf = 0;
function fogApply() {
  if (!FOG) { cancelAnimationFrame(fogRaf); fogRaf = 0; if (fogEl) { fogEl.remove(); fogEl = null; } return; }
  if (fogEl) return;
  const cv = fogEl = document.createElement('canvas'); cv.id = 'fog'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), dpr = 1;   // туман мягкий — разрешение можно не повышать
  let W = 0, H = 0; const size = () => { W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); };
  size(); window.addEventListener('resize', size);
  const spr = document.createElement('canvas'); spr.width = spr.height = 256; const sx = spr.getContext('2d'), g = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(214,224,242,1)'); g.addColorStop(.5, 'rgba(214,224,242,.45)'); g.addColorStop(1, 'rgba(214,224,242,0)'); sx.fillStyle = g; sx.fillRect(0, 0, 256, 256);
  const blobs = Array.from({ length: 14 }, (_, i) => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 150 + Math.random() * 170, v: (6 + Math.random() * 14) * (i % 2 ? 1 : -1), ph: Math.random() * 6.283, a: .6 + Math.random() * .4 }));
  let last = performance.now();
  const tick = now => {
    if (!fogEl) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; ctx.clearRect(0, 0, W, H);
    const k = FOGN / 100, n = Math.max(3, Math.round(blobs.length * (.3 + .7 * k)));
    for (let i = 0; i < n; i++) {
      const b = blobs[i]; b.x += b.v * dt; b.ph += dt * .25; if (b.x > innerWidth + b.r) b.x = -b.r; if (b.x < -b.r) b.x = innerWidth + b.r;
      ctx.globalAlpha = Math.min(.9, (.1 + .6 * k) * b.a * (.8 + .2 * Math.sin(b.ph)));
      const r = b.r * (1 + .08 * Math.sin(b.ph * 1.3)); ctx.drawImage(spr, b.x - r, b.y + Math.sin(b.ph) * 14 - r, r * 2, r * 2);
    }
    fogRaf = requestAnimationFrame(tick);
  };
  fogRaf = requestAnimationFrame(tick);
}
fogApply();
function openSettings() {
  const m = modal(`<div class="st"><h3>Настройки</h3>
    <div class="sw-row" id="thRow" hidden>${THEMES.map((t, i) => `<button class="th${i === themeIdx ? ' on' : ''}" data-i="${i}" aria-label="${t.n}" style="background:linear-gradient(135deg,${t.a},${t.b})"></button>`).join('')}</div>
    <div class="st-row"><span>Вибрация</span><button class="sw${VIB ? ' on' : ''}" id="vibSw" aria-label="Вибрация"><i></i></button></div>
    <div class="st-row" style="margin-top:10px"><span>Звук</span><button class="sw${SND ? ' on' : ''}" id="sndSw" aria-label="Звук"><i></i></button></div>
    <div class="st-row" style="margin-top:10px"><span>Снег</span><button class="sw${SNOW ? ' on' : ''}" id="snowSw" aria-label="Снег"><i></i></button></div>
    <h4 style="margin-top:14px">Цвет снега</h4><div class="sw-row" id="snowCol">${SNOWCOLORS.map(c => `<button class="th${c === SNOWC ? ' on' : ''}" data-c="${c}" aria-label="Цвет снега" style="background:${c}"></button>`).join('')}</div>
    <div class="st-row" style="margin-top:14px"><span>Интенсивность</span><b id="snowNv" style="font:800 12px var(--disp);opacity:.7">${SNOWN}</b></div>
    <input type="range" class="rng" id="snowN" min="10" max="160" step="2" value="${SNOWN}" aria-label="Интенсивность снега">
    <div class="st-row" style="margin-top:18px"><span>Зелёный дым</span><button class="sw${SMOKE ? ' on' : ''}" id="smokeSw" aria-label="Зелёный дым"><i></i></button></div>
    <div class="st-row" style="margin-top:14px"><span>Экономия эффектов</span><button class="sw${LOWFX ? ' on' : ''}" id="lowSw" aria-label="Экономия"><i></i></button></div>
    <div class="st-row" style="margin-top:18px"><span>Туман</span><button class="sw${FOG ? ' on' : ''}" id="fogSw" aria-label="Туман"><i></i></button></div>
    <div class="st-row" style="margin-top:14px"><span>Интенсивность тумана</span><b id="fogNv" style="font:800 12px var(--disp);opacity:.7">${FOGN}</b></div>
    <input type="range" class="rng" id="fogN" min="10" max="100" step="2" value="${FOGN}" aria-label="Интенсивность тумана"></div>`);
  $('#fogN', m.el).oninput = e => { FOGN = Number(e.target.value); $('#fogNv', m.el).textContent = FOGN; try { localStorage.setItem('gr4_fogn', FOGN); } catch (x) {} };
  $('#smokeSw', m.el).onclick = e => { SMOKE = !SMOKE; try { localStorage.setItem('lx_smoke', SMOKE ? '1' : '0'); } catch (x) {} e.currentTarget.classList.toggle('on', SMOKE); fxApply(); haptic(); };
  $('#lowSw', m.el).onclick = e => { LOWFX = !LOWFX; try { localStorage.setItem('lx_low', LOWFX ? '1' : '0'); } catch (x) {} e.currentTarget.classList.toggle('on', LOWFX); fxApply(); haptic(); };
  $('#fogSw', m.el).onclick = e => { FOG = !FOG; try { localStorage.setItem('gr4_fog', FOG ? '1' : '0'); } catch (x) {} e.currentTarget.classList.toggle('on', FOG); fogApply(); haptic(); };
  $('#snowCol', m.el).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; SNOWC = b.dataset.c; try { localStorage.setItem('gr4_snowc', SNOWC); } catch (x) {} m.el.querySelectorAll('#snowCol .th').forEach(x => x.classList.toggle('on', x === b)); haptic(); };
  $('#snowN', m.el).oninput = e => { SNOWN = Number(e.target.value); $('#snowNv', m.el).textContent = SNOWN; try { localStorage.setItem('gr4_snown', SNOWN); } catch (x) {} if (snowFix) snowFix(); };
  $('#snowSw', m.el).onclick = e => { SNOW = !SNOW; try { localStorage.setItem('gr4_snow', SNOW ? '1' : '0'); } catch (x) {} e.currentTarget.classList.toggle('on', SNOW); snowApply(); haptic(); };
  $('#sndSw', m.el).onclick = e => { SND = !SND; try { localStorage.setItem('gr4_snd', SND ? '1' : '0'); } catch (x) {} e.currentTarget.classList.toggle('on', SND); if (SND) { audio(); sfx.m2(); } };
  m.el.querySelectorAll('.th').forEach(b => b.onclick = () => {
    themeIdx = Number(b.dataset.i); store.set('gr4_theme', themeIdx); applyTheme(themeIdx);
    m.el.querySelectorAll('.th').forEach(x => x.classList.toggle('on', x === b)); haptic();
  });
  $('#vibSw', m.el).onclick = e => {
    VIB = !VIB; try { localStorage.setItem('gr4_vib', VIB ? '1' : '0'); } catch (x) {}
    e.currentTarget.classList.toggle('on', VIB); if (VIB) haptic('medium');
  };
}
/* ---------- поиск и просмотр профиля любого игрока ---------- */
const POS6 = [[-100, -64], [-122, 0], [-100, 64], [100, -64], [122, 0], [100, 64]];
function openSearch() {
  const m = modal(`<div class="g-n" style="margin-top:4px">Поиск игрока</div><div style="text-align:center;font-size:12px;color:var(--mut);margin:6px 0 14px">Введите @username или ID — откроется его профиль</div>
    <input class="xf-in" id="sq" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@username или ID" style="text-align:center">
    <div class="pc-err" id="sqerr"></div><div class="g-act" style="grid-template-columns:1fr"><button class="btn green" id="sgo">Найти</button></div>`);
  const inp = $('#sq', m.el), err = $('#sqerr', m.el), b = $('#sgo', m.el);
  const run = async () => {
    const q = inp.value.trim(); if (!q) { err.textContent = 'Введите @username или ID'; return; }
    if (!INIT) { err.textContent = 'Откройте игру через бота'; return; }
    b.disabled = true; err.textContent = '';
    try {
      const d = await api('/api/profile', { q });
      if (d && d.ok) { m.close(); go('user', d); }
      else { err.textContent = d && d.err === 'nf' ? 'Игрок не найден (он должен хотя бы раз открыть игру)' : apiErr(d); b.disabled = false; }
    } catch (e) { err.textContent = apiErr(null, e); b.disabled = false; }
  };
  b.onclick = run; inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  setTimeout(() => { try { inp.focus(); } catch (e) {} }, 250);
}
function userScreen(el, d) {
  bar(el, 'Профиль игрока', 'profile');
  const name = d.name || ('ID ' + d.id), ini = (String(name).replace('@', '')[0] || '?').toUpperCase();
  const rows = Object.keys(d.inv || {}).map(n => ({ it: ITEM(n), n: d.inv[n] })).filter(o => o.it).sort((a, b) => b.it.p - a.it.p);
  const cnt = rows.reduce((t, o) => t + o.n, 0), total = rows.reduce((t, o) => t + o.n * o.it.p, 0);
  const pins = (d.pins || []).map(n => ITEM(n)).filter(Boolean).slice(0, 6);
  const pinsHtml = pins.map((it, i) => `<span class="pin" style="--c:${it.c};left:calc(50% + ${POS6[i][0]}px);top:calc(50% + ${POS6[i][1]}px)">${ico(it)}</span>`).join('');
  const t = d.at ? new Date(d.at) : null, p2 = x => String(x).padStart(2, '0');
  el.insertAdjacentHTML('beforeend', `<div class="pf"><div class="pf-stage"><div class="pf-av" id="pfav"></div>${pinsHtml}</div><div class="pf-nm">${esc(name)}</div><div class="pf-id">ID ${esc(d.id)}</div>
    <div class="lk-bal" style="margin-top:12px"><i class="rc"></i> ${fmt(d.bal || 0)}</div>${t ? `<div class="pf-id" style="margin-top:8px">Обновлено ${p2(t.getDate())}.${p2(t.getMonth() + 1)}, ${p2(t.getHours())}:${p2(t.getMinutes())}</div>` : ''}</div>
    <div class="invhd"><h3>Инвентарь</h3><span>${cnt} шт · ⭐ ${fmt(total)}</span></div><div class="inv" id="inv"></div>`);
  const av = $('#pfav'), fb = () => { av.innerHTML = `<span>${esc(ini)}</span>`; };
  if (d.photo) { const im = new Image(); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.onerror = fb; im.src = d.photo; av.append(im); } else fb();
  const inv = $('#inv'), adm = TGU && TGU.id === ADMIN_ID && String(d.id) !== String(ADMIN_ID);
  if (adm) {
    el.querySelector('.invhd').insertAdjacentHTML('beforebegin', `<button class="btn ban-btn${d.ban ? ' un' : ''}" id="banBtn">${d.ban ? '✅ Разбанить игрока' : '🚫 Забанить игрока'}</button>`);
    $('#banBtn').onclick = () => {
      const on = !d.ban, m = modal(`<div class="g-n" style="margin-top:4px">${on ? 'Забанить игрока?' : 'Разбанить игрока?'}</div><div class="g-p">${esc(name)} · ID ${esc(d.id)}</div>
        <div class="wd-msg" style="opacity:1;animation:none">${on ? 'Он не сможет пользоваться ботом: при входе увидит экран блокировки, пропадёт из лидерборда.' : 'Доступ к боту будет восстановлен.'}</div>
        <div class="g-act"><button class="btn" id="bno">Отмена</button><button class="btn ${on ? 'red' : 'green'}" id="byes">${on ? 'Забанить' : 'Разбанить'}</button></div>`);
      $('#bno', m.el).onclick = () => m.close();
      $('#byes', m.el).onclick = async () => {
        try { const r = await api('/api/ban', { to: String(d.id), on }); if (r && r.ok) { d.ban = on; m.close(); toast(on ? '🚫 Игрок забанен' : '✅ Игрок разбанен'); notify('success'); go('user', d); } else toast(apiErr(r)); }
        catch (e) { toast('Нет связи'); }
      };
    };
  }
  if (!rows.length) { inv.innerHTML = '<div class="empty"><b>🎁</b>Инвентарь пуст или ещё не синхронизирован</div>'; return; }
  rows.forEach((o, i) => {
    const b = document.createElement('div'); b.className = 'tile'; b.style.setProperty('--c', o.it.c); b.style.animationDelay = Math.min(i, 12) * 30 + 'ms';
    b.innerHTML = `<b>${ico(o.it)}</b><small>⭐ ${fmt(o.it.p)}</small>${o.n > 1 ? `<i class="cnt">×${o.n}</i>` : ''}${adm ? '<button class="rmx" aria-label="Удалить">✕</button>' : ''}`; inv.append(b);
    if (adm) $('.rmx', b).onclick = e => {
      e.stopPropagation();
      const m = modal(`<div style="text-align:center"><div class="mk-big" style="margin:0 auto">${ico(o.it)}</div><h3 style="margin:8px 0 2px">${esc(o.it.n)}</h3><div style="opacity:.7;margin-bottom:14px">Удалить у ${esc(name)}${o.n > 1 ? ` (есть ×${o.n})` : ''}?</div>
        <div class="g-act" style="grid-template-columns:1fr"><button class="btn red" id="rm1">Удалить 1 шт</button>${o.n > 1 ? `<button class="btn red" id="rmA">Удалить все ×${o.n}</button>` : ''}<button class="btn" id="rmN">Отмена</button></div></div>`);
      const del = async cnt => {
        try { const r = await api('/api/rmgift', { to: String(d.id), name: o.it.n, count: cnt });
          if (r && r.ok) { d.inv = r.inv || {}; m.close(); toast(`🗑 Удалено: ${o.it.n} ×${r.removed}`); notify('success'); go('user', d); } else toast(r && r.err === 'none' ? 'У игрока уже нет такого подарка' : apiErr(r)); }
        catch (x) { toast('Нет связи'); }
      };
      $('#rm1', m.el).onclick = () => del(1); const a = $('#rmA', m.el); if (a) a.onclick = () => del(o.n); $('#rmN', m.el).onclick = () => m.close();
    };
  });
}
function profileScreen(el) {
  const name = TGU ? (TGU.username ? '@' + TGU.username : [TGU.first_name, TGU.last_name].filter(Boolean).join(' ')) : 'Игрок';
  const ini = (name.replace('@', '')[0] || '?').toUpperCase();
  const list = state.inv.map(g => ({ g, it: ITEM(g.n) })).sort((a, b) => b.it.p - a.it.p);
  const total = list.reduce((s, o) => s + o.it.p, 0);
  const POS = [[-100, -64], [-122, 0], [-100, 64], [100, -64], [122, 0], [100, 64]];   // 3 слева и 3 справа от аватарки
  const pinsHtml = cleanPins().map((id, i) => { const g = invGift(id), it = g && ITEM(g.n); return it ? `<button class="pin" data-pin="${id}" style="--c:${it.c};left:calc(50% + ${POS[i][0]}px);top:calc(50% + ${POS[i][1]}px)">${ico(it)}</button>` : ''; }).join('');
  el.insertAdjacentHTML('beforeend', `<div class="pf"><button class="gear srch" id="srch" aria-label="Поиск игрока"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg></button><button class="gear" id="gear" aria-label="Настройки"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button><div class="pf-stage"><div class="pf-av" id="pfav"></div>${pinsHtml}</div><div class="pf-nm">${esc(name)}</div>${TGU ? `<div class="pf-id">ID ${esc(TGU.id)}</div>` : ''}</div>
    <div id="admslot"></div><div class="invhd"><h3>Инвентарь</h3><span>${list.length} шт · ⭐ ${fmt(total)}</span></div>${list.length ? '<button class="btn green sm" id="sellall">Продать все</button>' : ''}<div class="inv" id="inv"></div>`);
  el.querySelectorAll('[data-pin]').forEach(b => b.onclick = () => { const g = invGift(b.dataset.pin); if (g) openGift(g); });
  const sa = $('#sellall');
  if (sa) sa.onclick = () => {
    const pins = new Set(cleanPins()), sell = state.inv.filter(g => !pins.has(g.id)); if (!sell.length) return toast('Нечего продавать — все подарки закреплены');
    const sum = sell.reduce((t, g) => t + ITEM(g.n).p, 0);
    const m = modal(`<div class="g-n" style="margin-top:4px">Продать все подарки?</div><div class="g-p">${sell.length} шт · ⭐ ${fmt(sum)}</div>${pins.size ? '<div class="wd-msg" style="opacity:1;animation:none">Закреплённые останутся</div>' : ''}
      <div class="g-act"><button class="btn" id="sno">Отмена</button><button class="btn green" id="syes">Продать</button></div>`);
    $('#sno', m.el).onclick = () => m.close();
    $('#syes', m.el).onclick = () => { let v = 0; sell.forEach(g => { if (invGift(g.id)) v += sellGift(g.id); }); cleanPins(); m.close(); toast(`+${fmt(v)} ⭐ на баланс`); notify('success'); go('profile'); };
  };
  if (TGU && TGU.id === ADMIN_ID) adminBox($('#admslot'));
  $('#gear').onclick = () => { haptic(); openSettings(); };
  $('#srch').onclick = () => { haptic(); openSearch(); };
  const av = $('#pfav');
  const fallback = () => { av.innerHTML = `<span>${esc(ini)}</span>`; };
  if (TGU && TGU.photo_url) {
    const img = new Image(); img.alt = ''; img.referrerPolicy = 'no-referrer'; img.onerror = fallback; img.src = TGU.photo_url; av.append(img);
  } else fallback();
  const inv = $('#inv');
  if (!list.length) { inv.innerHTML = '<div class="empty"><b>🎁</b>Инвентарь пуст.<br>Откройте кейс, чтобы получить подарок.</div>'; return; }
  list.forEach((o, i) => {
    const b = document.createElement('button'); b.className = 'tile'; b.style.setProperty('--c', o.it.c); b.style.animationDelay = Math.min(i, 12) * 30 + 'ms';
    b.innerHTML = `<b>${ico(o.it)}</b><small>⭐ ${fmt(o.it.p)}</small>`; b.onclick = () => openGift(o.g); inv.append(b);
  });
}
function wdDate() {   // ровно через месяц от сегодняшней даты
  const n = new Date(), y = n.getFullYear(), m = n.getMonth() + 1, last = new Date(y, m + 1, 0).getDate(), d = new Date(y, m, Math.min(n.getDate(), last));
  const p = x => String(x).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}
function openGift(g) {
  const it = ITEM(g.n); if (!it) return;
  const m = modal(`<div class="g-em" style="--c:${it.c}"><span>${ico(it)}</span></div><div class="g-n">${it.n}</div><div class="g-p">⭐ ${fmt(it.p)}</div>
    <div class="g-act"><button class="btn red" id="wd">Вывести</button><button class="btn green" id="sl">Продать</button></div>
    <button class="btn sm pinb" id="pinb"></button>
    <div class="wd-msg" id="wdm">ВЫВОД НЕДОСТУПЕН ДО ${wdDate()}</div>`);
  const msg = $('#wdm', m.el), pb = $('#pinb', m.el), pinTxt = () => { pb.textContent = PINS.includes(g.id) ? 'Открепить от профиля' : 'Закрепить в профиле'; };
  pinTxt();
  pb.onclick = () => {
    if (PINS.includes(g.id)) PINS = PINS.filter(x => x !== g.id);
    else { if (cleanPins().length >= 6) { notify('error'); return toast('Можно закрепить максимум 6 подарков'); } PINS.push(g.id); }
    savePins(); haptic(); m.close(); if ($('#inv')) go('profile');
  };
  $('#wd', m.el).onclick = () => { msg.textContent = 'ВЫВОД НЕДОСТУПЕН ДО ' + wdDate(); msg.classList.remove('go'); void msg.offsetWidth; msg.classList.add('go'); notify('error'); };
  $('#sl', m.el).onclick = () => {
    if (!invGift(g.id)) return m.close();
    const v = sellGift(g.id); cleanPins(); m.close(); toast(`+${fmt(v)} ⭐ на баланс`); notify('success');
    if ($('#inv')) go('profile');
  };
}

/* ---------- реферальная система ---------- */
const BOT_NAME = 'LuxDrop_GAME';
const REF_STEPS = [{ c: 1000, t: '1 друг' }, { g: 'Toy Bear', t: '2 друга' }, { c: 4000, t: '3 друга' }, { g: 'Swiss Watch', t: '4 друга' }, { c: 10000, t: '5 друзей' }];
function copyText(t) {
  const ok = () => { toast('Скопировано'); notify('success'); haptic(); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(ok, () => fb()); } catch (e) {}
  return fb();
  function fb() { try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0;left:-999px'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, 9999); document.execCommand('copy'); a.remove(); ok(); } catch (e) { toast('Не удалось скопировать'); } }
}
function shareText(text, link) {
  const u = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text);
  try { if (tg && tg.openTelegramLink) return tg.openTelegramLink(u); } catch (e) {}
  window.open(u, '_blank');
}
function refScreen(el) {
  const uidv = TGU && TGU.id ? String(TGU.id) : '', link = uidv ? `https://t.me/${BOT_NAME}?start=ref_${uidv}` : '';
  const cache = store.get('gr5_ref', null) || { n: 0, earned: 0, list: [] };
  const MSG = [
    `💎 Залетай в LuxDrop — крути кейсы, лови иксы в Crash и забирай NFT-подарки! На старте дарят 500 Luxcoin 🎁`,
    `Нашёл бота, где можно выиграть NFT-подарки 🎁 Заходи по моей ссылке — получишь 500 Luxcoin на старт!`,
    `💎 LuxDrop: Crash, Mines, Tower, Plinko и кейсы с NFT. Заходи — бонус 500 Luxcoin уже ждёт!`,
  ];
  el.innerHTML = `<div class="rf-top"><h2>Приглашай друзей в бота<br>и получай призы</h2></div>
    <div class="rf-link"><input id="rfIn" readonly value="${esc(link || 'Откройте игру через бота')}" aria-label="Реферальная ссылка"><button id="rfCopy">Копировать</button></div>
    <div class="rf-acts"><button id="rfShare">✈️ Поделиться в Telegram</button></div>
    <div class="rf-chain" id="rfChain"></div>
    <div class="rf-bar"><div class="rf-fill" id="rfFill"></div></div><div class="rf-bt" id="rfBt"></div>
    <div class="rf-warn">⚠️ ПРИГЛАШАТЬ ТВИНКИ ЗАПРЕЩЕНО,<br>КАРАЕТСЯ БАНОМ</div>
    <div class="rf-stats"><div><b id="rfN">0</b><span>Приглашено</span></div><div><b id="rfE">0</b><span>Получено ⭐</span></div><div><b id="rfC">1</b><span>Круг</span></div></div>
    <h4 class="rf-h4">Как это работает</h4>
    <div class="rf-steps"><div><i>1</i><b>Отправь ссылку</b><span>другу в Telegram</span></div><div><i>2</i><b>Друг заходит</b><span>впервые, по твоей ссылке</span></div><div><i>3</i><b>Получай приз</b><span>сразу на баланс</span></div></div>
    <h4 class="rf-h4">Готовые сообщения</h4>
    ${MSG.map((m, i) => `<div class="rf-msg"><p>${esc(m)}</p><div><button data-c="${i}">Копировать</button><button data-s="${i}">Отправить</button></div></div>`).join('')}
    <h4 class="rf-h4">Правила</h4>
    <ul class="rf-rules"><li>Друг засчитывается, если он впервые зашёл в бота по твоей ссылке</li><li>На 6-м друге цепочка наград начинается заново</li><li>Аккаунты с одного устройства или сети проверяются — такие приглашения не засчитываются</li><li>Награды приходят автоматически: Luxcoin на баланс, NFT — в профиль</li></ul>
    <h4 class="rf-h4">Мои приглашённые</h4><div id="rfList" class="rf-list"></div>`;
  const paint = d => {
    const n = d.n || 0, p = n % 5, done = n > 0 && p === 0 ? 5 : p;
    $('#rfN', el).textContent = n; $('#rfE', el).textContent = fmt(d.earned || 0); $('#rfC', el).textContent = Math.floor(Math.max(0, n - 1) / 5) + 1;
    $('#rfChain', el).innerHTML = REF_STEPS.map((st, i) => {
      const it = st.g ? ITEM(st.g) : null, cls = i < done ? 'done' : (i === done && !(n > 0 && p === 0 && done === 5) ? 'next' : '');
      const body = it ? `<img src="${it.img}?v=97" alt="" draggable="false">` : `<b>${fmt(st.c)}</b><i class="rc"></i>`;
      return `${i ? `<u class="${i <= done ? 'on' : ''}"></u>` : ''}<div class="rf-n ${cls}${it ? ' nft' : ''}"><div class="rf-ic">${body}${cls === 'done' ? '<em>✓</em>' : ''}</div><span>${esc(it ? it.n : 'Luxcoin')}</span><small>${st.t}</small></div>`;
    }).join('');
    $('#rfFill', el).style.width = (done / 5 * 100) + '%';
    const nx = REF_STEPS[done % 5], left = 5 - done;
    $('#rfBt', el).textContent = done >= 5 ? 'Круг пройден! Следующий друг начнёт новую цепочку' : `Следующий друг принесёт: ${nx.g ? 'NFT ' + nx.g : fmt(nx.c) + ' ⭐'} · до конца круга ${left}`;
    const L = d.list || [];
    $('#rfList', el).innerHTML = L.length ? L.map(x => `<div class="rf-row"><span>${esc(x.name || '—')}</span><em class="${x.ok ? 'ok' : 'no'}">${x.ok ? 'засчитан' : 'не засчитан'}</em></div>`).join('') : '<div class="empty" style="padding:18px 10px">Пока никого нет — отправь ссылку другу 👆</div>';
  };
  paint(cache);
  api('/api/ref', {}).then(d => { if (d && d.ok) { store.set('gr5_ref', d); if (el.isConnected) paint(d); } }).catch(() => {});
  $('#rfCopy', el).onclick = () => link ? copyText(link) : toast('Откройте игру через бота');
  $('#rfIn', el).onclick = e => { if (link) { e.target.select(); copyText(link); } };
  $('#rfShare', el).onclick = () => link ? shareText(MSG[0], link) : toast('Откройте игру через бота');
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => link ? copyText(MSG[+b.dataset.c] + '\n' + link) : toast('Откройте игру через бота'));
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => link ? shareText(MSG[+b.dataset.s], link) : toast('Откройте игру через бота'));
}
const SCREENS = { games: home, cases: casesList, case: caseScreen, upgrade: upgradeScreen, pick: pickScreen, ref: refScreen, crash: crashScreen, plinko: plinkoScreen, roulette: rouletteScreen, mines: minesScreen, tower: towerScreen, ladder: ladderScreen, tour: tourScreen, tasks: tasksScreen, profile: profileScreen, user: userScreen, soon };
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#nav button').forEach(x => x.classList.remove('on')); b.classList.add('on');
  const t = b.dataset.tab; go(['games', 'tour', 'tasks', 'profile', 'ref'].includes(t) ? t : 'soon');
});
save(); go('games'); autoIncome(); syncAccount();


/* ================= питомец LuxFox: гардероб ================= */
const PET_W = 160, PET_H = 214, PET_T0 = performance.now();
const PET_ROWS = [
  { t: 'Верх', items: [
    { id: 'top_black', slot: 'top', n: 'Чёрное худи', p: 250, c: '#1b1b20', k: 'hood' },
    { id: 'top_red', slot: 'top', n: 'Красное худи', p: 400, c: '#e8485f', k: 'hood' },
    { id: 'top_teal', slot: 'top', n: 'Бирюзовое худи', p: 480, c: '#2fd6c2', k: 'hood' },
    { id: 'top_purple', slot: 'top', n: 'Фиолетовое худи', p: 620, c: '#9e4ecc', k: 'hood' },
    { id: 'top_gold', slot: 'top', n: 'Золотое худи', p: 900, c: '#f2c14e', k: 'hood' } ] },
  { t: 'Низ', items: [
    { id: 'bot_jeans', slot: 'bot', n: 'Синие джинсы', p: 150, c: '#3b6fd0', k: 'jeans' },
    { id: 'bot_white', slot: 'bot', n: 'Белые карго', p: 180, c: '#e9ecef', k: 'jeans' },
    { id: 'bot_grey', slot: 'bot', n: 'Серые трико', p: 200, c: '#b0b4ba', k: 'jeans' },
    { id: 'bot_olive', slot: 'bot', n: 'Оливковые лосины', p: 260, c: '#96a260', k: 'legs' },
    { id: 'bot_leg', slot: 'bot', n: 'Розовые лосины', p: 220, c: '#d95fa8', k: 'legs' } ] },
  { t: 'Обувь', items: [
    { id: 'sho_white', slot: 'sho', n: 'Белые кроссы', p: 50, c: '#e9ecef', k: 'shoe' },
    { id: 'sho_black', slot: 'sho', n: 'Чёрные кроссы', p: 90, c: '#4c5056', k: 'shoe' },
    { id: 'sho_red', slot: 'sho', n: 'Красные кроссы', p: 120, c: '#e8485f', k: 'shoe' },
    { id: 'sho_teal', slot: 'sho', n: 'Бирюзовые кроссы', p: 160, c: '#60dac8', k: 'shoe' },
    { id: 'sho_gold', slot: 'sho', n: 'Золотые кроссы', p: 350, c: '#f2c14e', k: 'shoe' } ] },
  { t: 'Аксессуары', items: [
    { id: 'acc_cap', slot: 'cap', n: 'Чёрная кепка', p: 80, c: '#15191d', k: 'cap', acc: true },
    { id: 'acc_cap_navy', slot: 'cap', n: 'Синяя кепка', p: 140, c: '#1f2e5c', k: 'cap', acc: true },
    { id: 'acc_glass', slot: 'glass', n: 'Чёрные очки', p: 60, c: '#101418', k: 'glass', acc: true },
    { id: 'acc_glass_gold', slot: 'glass', n: 'Золотые очки', p: 160, c: '#8a5a1a', k: 'glass', acc: true },
    { id: 'acc_chain', slot: 'chain', n: 'Золотая цепь', p: 500, c: '#f2c14e', k: 'chain', acc: true },
    { id: 'acc_chain_silver', slot: 'chain', n: 'Серебряная цепь', p: 350, c: '#c7ccd2', k: 'chain', acc: true } ] },
];
const PET_ALL = PET_ROWS.flatMap(r => r.items), PET_BY = Object.fromEntries(PET_ALL.map(i => [i.id, i]));
let PET = store.get('lx_pet', null); if (!PET || typeof PET !== 'object') PET = {}; PET.own = Array.isArray(PET.own) ? PET.own.filter(id => PET_BY[id]) : []; PET.worn = PET.worn && typeof PET.worn === 'object' ? PET.worn : {};
Object.keys(PET.worn).forEach(s => { if (!PET_BY[PET.worn[s]] || !PET.own.includes(PET.worn[s])) delete PET.worn[s]; });
const petSave = () => store.set('lx_pet', PET);
function petIcon(i) {
  const c = i.c, ln = '#ffffff40';
  const S = {
    hood: `<path d="M15 9L9 14L3 22L8 27L12 24V41H36V24L40 27L45 22L39 14L33 9Q24 19 15 9Z" fill="${c}" stroke="${ln}" stroke-width="1.3"/><path d="M19 12Q24 18 29 12" fill="none" stroke="#00000055" stroke-width="1.4"/><rect x="18" y="31" width="12" height="6" rx="2" fill="#00000030"/>`,
    jeans: `<path d="M13 6H35L38 42H27L24 21L21 42H10Z" fill="${c}" stroke="${ln}" stroke-width="1.3"/><path d="M13 12H35" stroke="#00000040" stroke-width="1.2"/><rect x="14" y="26" width="6" height="7" rx="1" fill="#00000028"/>`,
    legs: `<path d="M15 6H33L33 42H26L24 21L22 42H15Z" fill="${c}" stroke="${ln}" stroke-width="1.3"/><path d="M15 11H33" stroke="#00000040" stroke-width="1.2"/>`,
    shoe: `<path d="M4 31Q4 27 10 26L16 19L24 25L33 28Q44 29 44 35V37H4Z" fill="${c}" stroke="${ln}" stroke-width="1.3"/><path d="M4 35H44" stroke="#00000055" stroke-width="3"/><path d="M17 22L19 26M21 24L23 28" stroke="#00000055" stroke-width="1.3"/>`,
    cap: `<path d="M9 29Q9 11 24 11Q39 11 39 29Z" fill="#1d2329" stroke="#34d27b" stroke-width="1.5"/><path d="M5 29H44Q47 33 38 35H10Q2 33 5 29Z" fill="#0f1316" stroke="#34d27b" stroke-width="1.5"/><circle cx="24" cy="11.5" r="2" fill="#34d27b"/>`,
    glass: `<rect x="5" y="19" width="17" height="12" rx="4.5" fill="#0b0f12" stroke="#34d27b" stroke-width="1.7"/><rect x="26" y="19" width="17" height="12" rx="4.5" fill="#0b0f12" stroke="#34d27b" stroke-width="1.7"/><path d="M22 24H26" stroke="#34d27b" stroke-width="1.8"/><path d="M8 22l5-1M29 22l5-1" stroke="#9bffc8" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`,
    chain: `<path d="M8 14Q24 40 40 14" fill="none" stroke="#f2c14e" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 4.2"/><circle cx="24" cy="33" r="6" fill="#f2c14e" stroke="#fff3b0" stroke-width="1.2"/><path d="M21.5 33h5M24 30.5v5" stroke="#8a5a00" stroke-width="1.4"/>`,
  };
  return `<svg viewBox="0 0 48 48" width="40" height="40">${S[i.k]}</svg>`;
}
function petLayer(file) {
  const d = document.createElement('div'); d.className = 'pl';
  const t = (performance.now() - PET_T0) / 1000;
  d.style.animationDelay = `-${(t % 1).toFixed(3)}s,-${(t % 8).toFixed(3)}s`;
  if (file) { const im = new Image(); im.onload = () => { d.style.backgroundImage = `url(${file})`; d.classList.add('ld'); }; im.src = file; }
  return d;
}
/* собирает питомца со всей надетой одеждой в контейнер .pet-st */
function petDress(st) {
  st.innerHTML = '';
  st.append(petLayer('pet.webp?v=2'));
}
const PURR_WORDS = ['Мрр~', 'Мурр~', 'Мяу~', 'Мррр~'];
function petInit() {
  if ($('#pet')) return;
  const b = document.createElement('button'); b.id = 'pet'; b.setAttribute('aria-label', 'Питомец');
  b.innerHTML = '<i class="pet-aura"></i><div class="pet-st"></div><i class="pet-gr"></i><span class="pet-bub"></span>';
  document.body.append(b); petDress($('.pet-st', b));
  const bub = $('.pet-bub', b); let bt;
  b.onclick = () => {
    try { sfx.purr(); } catch (e) {}
    haptic();
    b.classList.remove('purr'); void b.offsetWidth; b.classList.add('purr');
    bub.textContent = PURR_WORDS[Math.floor(Math.random() * PURR_WORDS.length)];
    b.classList.add('hint'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('hint'), 1500);
  };
}
function petShop() {
  const row = r => `<div class="pw-row"><div class="pw-t">${r.t}</div><div class="pw-g">${r.items.map(i => `<button class="pw-it" data-id="${i.id}"><span class="pw-ic">${petIcon(i)}</span><b>${i.n}</b><em></em></button>`).join('')}</div></div>`;
  const m = modal(`<div class="pw"><div class="pw-h"><h3>Гардероб LuxFox</h3><div class="pw-bal"><i class="rc"></i><b id="pwBal">${fmt(state.balance)}</b></div></div><div class="pw-stage"><div class="pet-st" id="pwSt"></div><i class="pet-gr"></i></div>${PET_ROWS.map(row).join('')}</div>`);
  const st = $('#pwSt', m.el); petDress(st);
  const paint = () => {
    $('#pwBal', m.el).textContent = fmt(state.balance);
    $$('.pw-it', m.el).forEach(b => {
      const i = PET_BY[b.dataset.id], own = PET.own.includes(i.id), on = PET.worn[i.slot] === i.id;
      b.classList.toggle('on', on); b.classList.toggle('own', own);
      $('em', b).innerHTML = on ? 'Снять' : own ? 'Надеть' : `<i class="rc"></i>${fmt(i.p)}`;
    });
  };
  const redress = () => { petDress(st); const pt = $('#pet .pet-st'); pt && petDress(pt); };
  $$('.pw-it', m.el).forEach(b => b.onclick = () => {
    const i = PET_BY[b.dataset.id];
    if (!PET.own.includes(i.id)) {
      if (state.balance < i.p) { toast('Не хватает Luxcoin'); try { sfx.lose && sfx.lose(); } catch (e) {} return; }
      state.balance -= i.p; PET.own.push(i.id); save(); bump(); try { sfx.cash && sfx.cash(); } catch (e) {}
      PET.worn[i.slot] = i.id; toast(`Куплено: ${i.n}`);
    } else if (PET.worn[i.slot] === i.id) { delete PET.worn[i.slot]; try { sfx.tap(); } catch (e) {} }
    else { PET.worn[i.slot] = i.id; try { sfx.gem && sfx.gem(); } catch (e) {} }
    petSave(); redress(); paint(); haptic();
  });
  paint();
}
petInit();
