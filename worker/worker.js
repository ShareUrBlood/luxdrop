// LuxDrop bot — Cloudflare Worker (бесплатно, работает 24/7, ПК не нужен).
// Переменные (Settings → Variables and Secrets):
//   BOT_TOKEN   — токен от BotFather        (тип Secret)
//   WEBAPP_URL  — https://ТВОЙ_НИК.github.io/luxdrop   (без / на конце)
//   SECRET      — любая длинная строка из букв и цифр    (тип Secret)
// Привязка KV (Bindings → KV namespace): имя переменной  DB   (для переводов звёзд)
// Необязательно: ADMIN_ID — id админа (по умолчанию 5093384439)
const GREETING = '💎 Привет! LuxDrop — крути кейсы, лови иксы и забирай NFT-подарки!';
const BUTTON = 'LuxDrop';
const VERSION = '1'; // увеличь, если нужно сбросить кэш приложения в Telegram

const CHANNELS = [];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const PROMO = { code: 'LUXDROP2026', max: 1000 };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function tgApi(token, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data));
}
// Проверка подписи Telegram initData → объект пользователя или null
async function verify(initData, token) {      // → { u, why }: why = причина отказа (для диагностики)
  try {
    if (!initData) return { u: null, why: 'empty' };
    const p = new URLSearchParams(String(initData)); const hash = p.get('hash'); if (!hash) return { u: null, why: 'nohash' };
    p.delete('hash');
    const secret = await hmac('WebAppData', token);
    const chk = async skipSig => { const s = [...p.entries()].filter(([k]) => !(skipSig && k === 'signature')).map(([k, v]) => `${k}=${v}`).sort().join('\n'); return hex(await hmac(secret, s)) === hash; };
    if (!(await chk(false)) && !(await chk(true))) return { u: null, why: 'hash' };           // подпись Telegram не сошлась
    if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 30 * 86400) return { u: null, why: 'stale' };   // сессия старше 30 дней
    const u = JSON.parse(p.get('user') || 'null'); return u && u.id ? { u, why: '', sp: String(p.get('start_param') || '').slice(0, 64) } : { u: null, why: 'nouser' };
  } catch (e) { return { u: null, why: 'err' }; }
}
// таблица лидеров хранится одним ключом (топ-50), обновляется при каждом sync
async function lbUpdate(env, e) {
  try {
    const raw = (await env.DB.get('lb')) || '[]', lb = JSON.parse(raw), i = lb.findIndex(x => x.id === e.id);
    if (i >= 0) lb[i] = e; else if (e.bal > 0 && (lb.length < 50 || e.bal > lb[lb.length - 1].bal)) lb.push(e); else return;
    lb.sort((a, b) => b.bal - a.bal); lb.length = Math.min(lb.length, 50);
    const out = JSON.stringify(lb); if (out !== raw) await env.DB.put('lb', out);
  } catch (err) {}
}
// одноразовое обнуление баланса игроков (по нику, строчными). Срабатывает один раз, потом ставит флаг.
const WIPE = [];
async function wipeOnce(env) {
  try {
    if (await env.DB.get('wipe1')) return;
    let all = true;
    for (const un of WIPE) {
      const tid = await env.DB.get('un:' + un), rec = tid && JSON.parse((await env.DB.get('u:' + tid)) || 'null');
      if (!rec) { all = false; continue; }
      rec.bal = 0; await env.DB.put('u:' + tid, JSON.stringify(rec));
      await lbUpdate(env, { id: String(tid), name: rec.name, bal: 0, photo: rec.photo || '' });
      await env.DB.put('d:' + tid, '1000000000000000'); await env.DB.delete('c:' + tid);   // и на устройстве игрока баланс станет 0
    }
    if (all) await env.DB.put('wipe1', '1');
  } catch (e) {}
}
// ---------- реферальная система ----------
// цепочка из 5 наград, на 6-м друге начинается заново. c — Luxcoin, g — NFT (v — его цена для статистики)
const RSTEPS = [{ c: 1000 }, { g: 'Toy Bear', v: 2700 }, { c: 4000 }, { g: 'Swiss Watch', v: 4600 }, { c: 10000 }];
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
async function refCount(env, rid, id, name, twink, dev, ipk, tgSend) {
  const rrec = JSON.parse((await env.DB.get('u:' + rid)) || 'null'); if (!rrec) return;      // пригласивший должен существовать
  if (!twink && ((dev && rrec.dv === dev) || (ipk && rrec.ik === ipk))) twink = true;         // то же устройство/сеть, что у пригласившего
  const r = JSON.parse((await env.DB.get('r:' + rid)) || 'null') || { n: 0, earned: 0, list: [] };
  r.list.unshift({ name, ok: !twink, at: Date.now() }); r.list.length = Math.min(r.list.length, 20);
  let msg = '';
  if (!twink) {
    const st = RSTEPS[r.n % RSTEPS.length]; r.n++;
    if (st.c) { await env.DB.put('c:' + rid, String((Number(await env.DB.get('c:' + rid)) || 0) + st.c)); r.earned += st.c; msg = `+${st.c} Luxcoin`; }
    else { rrec.pg = [...(rrec.pg || []), st.g].slice(-10); await env.DB.put('u:' + rid, JSON.stringify(rrec)); r.earned += st.v; msg = `NFT ${st.g}`; }
  }
  await env.DB.put('r:' + rid, JSON.stringify(r));
  if (!twink && tgSend) { try { await tgSend(rid, `🎉 Ваш друг ${name} зашёл в LuxDrop по вашей ссылке!\nНаграда: ${msg}`); } catch (e) {} }
}
async function api(path, request, env) {
  try { return await api0(path, request, env); }
  catch (e) { const m = String((e && e.message) || e); return J({ ok: false, err: /limit|429/i.test(m) ? 'quota' : 'srv', msg: m.slice(0, 160) }, 500); }   // ответ всегда JSON с CORS, чтобы приложение показало настоящую причину
}
async function api0(path, request, env) {
  if (!env.DB) return J({ ok: false, err: 'nokv' });
  let b; try { b = await request.json(); } catch (e) { return J({ ok: false, err: 'bad' }, 400); }
  const vr = await verify(b.initData, env.BOT_TOKEN), u = vr.u, sp = vr.sp || '';
  if (!u) return J({ ok: false, err: 'auth', why: vr.why }, 401);
  const admin = String(env.ADMIN_ID || '5093384439');
  const id = String(u.id);
  const name = u.username ? '@' + u.username : [u.first_name, u.last_name].filter(Boolean).join(' ') || id;
  if (path === '/api/sync' || path === '/api/top') await wipeOnce(env);
  if (path === '/api/sync') {
    const bal = !b.pull && Number.isFinite(Number(b.bal)) ? Math.max(0, Math.floor(Number(b.bal))) : null;   // pull: клиент просит данные аккаунта, свои не присылает
    const old = JSON.parse((await env.DB.get('u:' + id)) || 'null') || {};
    if (old.ban) return J({ ok: false, err: 'banned' }, 403);   // заблокирован админом
    let nb = bal === null ? (old.bal || 0) : bal;
    // KV на бесплатном плане: ~1000 записей в сутки. Поэтому пишем редко: при первом входе/смене ника сразу,
    // а изменения баланса/инвентаря — не чаще раза в 15 минут на игрока (и только если что-то поменялось).
    const photo = u.photo_url || old.photo || '', un = (u.username || '').toLowerCase();
    let inv = old.inv || {}, pins = old.pins || [];
    if (!b.pull && b.inv && typeof b.inv === 'object') { inv = {}; for (const k of Object.keys(b.inv).slice(0, 30)) { const n = Math.floor(Number(b.inv[k])); if (n > 0 && n < 100000) inv[String(k).slice(0, 30)] = n; } }
    if (!b.pull && Array.isArray(b.pins)) pins = b.pins.slice(0, 6).map(x => String(x).slice(0, 30));
    // админ удалил подарки игроку — вычитаем сразу и отдаём клиенту, чтобы он убрал их у себя
    const rmg = old.rmg && typeof old.rmg === 'object' ? old.rmg : {};
    for (const k of Object.keys(rmg)) { const left = (inv[k] || 0) - rmg[k]; if (left > 0) inv[k] = left; else delete inv[k]; }
    // перевод/списание от админа: применяем сразу и зеркалим баланс на сервере немедленно (без ожидания)
    const credit = Number(await env.DB.get('c:' + id)) || 0, debit = Number(await env.DB.get('d:' + id)) || 0;
    if (credit > 0 || debit > 0) { nb = Math.max(0, nb + credit - debit); await env.DB.delete('c:' + id); await env.DB.delete('d:' + id); }
    const now = Date.now(), first = !old.id, welcome = !old.id ? 500 : 0, ident = old.name !== name || old.un !== un || old.photo !== photo;
    // защита от твинков: запоминаем устройство и сеть. Новый игрок с уже известным устройством/IP — твинк, реферал не засчитывается
    const ip = request.headers.get('CF-Connecting-IP') || '', ipk = ip ? 'ip:' + (await sha(ip + '|gr')).slice(0, 20) : '';
    const dev = /^[a-z0-9]{8,64}$/i.test(String(b.dev || '')) ? String(b.dev) : '', dk = dev ? 'dv:' + dev : '';
    let twink = false, idChg = false;
    if (first) { for (const k of [dk, ipk]) if (k) { const o = await env.DB.get(k); if (o && o !== id) twink = true; } }
    if (dk && old.dv !== dev || ipk && old.ik !== ipk) {
      idChg = true;
      for (const k of [dk, ipk]) if (k && !(await env.DB.get(k))) await env.DB.put(k, id);
    }
    const gifts = Array.isArray(old.pg) ? old.pg.slice(0, 10) : [];
    nb += welcome;   // подарок новичку: 500 Luxcoin при первом входе
    const dirty = old.bal !== nb || JSON.stringify(old.inv || {}) !== JSON.stringify(inv) || JSON.stringify(old.pins || []) !== JSON.stringify(pins);
    const gap = env.PAID ? 3000 : 900000;   // платный план Workers (переменная PAID=1) — пишем почти мгновенно
    if (first || ident || idChg || gifts.length || Object.keys(rmg).length || credit > 0 || debit > 0 || (dirty && now - (old.at || 0) >= gap)) {
      await env.DB.put('u:' + id, JSON.stringify({ id, name, un, bal: nb, photo, inv, pins, at: now, dv: dev || old.dv || '', ik: ipk || old.ik || '', ...(old.ban ? { ban: 1 } : {}) }));
      await lbUpdate(env, { id, name, bal: nb, photo });
    }
    // задания: объединяем с сервером (что выполнено — выполнено навсегда)
    let tasksOut = null;
    if (b.tasks && typeof b.tasks === 'object') {
      const rank = { claimed: 2, done: 1 }, tk = JSON.parse((await env.DB.get('tk:' + id)) || '{}') || {}, merged = { ...tk };
      for (const k of Object.keys(b.tasks).slice(0, 30)) { const v = String(b.tasks[k]); if ((rank[v] || 0) > (rank[merged[k]] || 0)) merged[k] = v; }
      if (JSON.stringify(merged) !== JSON.stringify(tk)) await env.DB.put('tk:' + id, JSON.stringify(merged));
      tasksOut = merged;
    }
    if (un && old.un !== un) await env.DB.put('un:' + un, id);
    if (first) {                                       // реферал: ссылка t.me/бот?start=ref_ID (через /start) или startapp
      let rid = (/^ref_(\d{3,15})$/.exec(sp) || [])[1] || (await env.DB.get('rp:' + id)) || '';
      if (rid && rid !== id) await refCount(env, rid, id, name, twink, dev, ipk, (to, text) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: to, text }) }));
    }
    const nckNext = (Number(await env.DB.get('nck:' + id)) || 0) + 86400000;
    const nckPending = !!(await env.DB.get('nckp:' + id));
    return J({ ok: true, credit, debit, welcome, gifts, rmg, tasks: tasksOut, nick: { next: nckNext > now ? nckNext : 0, pending: nckPending }, pull: b.pull ? { bal: nb, inv, pins } : undefined });
  }
  if (path === '/api/nickcheck') {                  // «Поставь @LuxDrop в ник»: проверка имени + заявка админу
    const tg = (m, body) => tgApi(env.BOT_TOKEN, m, body);
    const NICK_GAP = 86400000;
    const last = Number(await env.DB.get('nck:' + id)) || 0;
    if (Date.now() - last < NICK_GAP) return J({ ok: false, err: 'wait', next: last + NICK_GAP });
    if (await env.DB.get('nckp:' + id)) return J({ ok: true, pending: true });
    let found = false;
    try {
      const ch = await tg('getChat', { chat_id: id });
      const hay = [ch && ch.result && ch.result.first_name, ch && ch.result && ch.result.last_name, ch && ch.result && ch.result.username].filter(Boolean).join(' ').toLowerCase();
      found = hay.includes('luxdrop');
    } catch (e) {}
    if (!found) return J({ ok: false, err: 'notfound' });
    await env.DB.put('nckp:' + id, '1', { expirationTtl: 3600 });   // не спамим админа повторными нажатиями целый час
    try {
      await tg('sendMessage', {
        chat_id: admin,
        text: `Пользователь ${name} (id ${id}) поставил в ник @LuxDrop, и ожидает проверки задания.`,
        reply_markup: { inline_keyboard: [[{ text: '✅ Одобрить и выдать 100к', callback_data: 'nkok:' + id }], [{ text: '✖ Отклонить', callback_data: 'nkno:' + id }]] },
      });
    } catch (e) {}
    return J({ ok: true, pending: true });
  }
  if (path === '/api/ref') {                        // статистика рефералов игрока
    const r = JSON.parse((await env.DB.get('r:' + id)) || 'null') || { n: 0, earned: 0, list: [] };
    return J({ ok: true, n: r.n, earned: r.earned, list: r.list.slice(0, 10) });
  }
  if (path === '/api/promo') {                      // промокод: 1 раз на человека, всего PROMO.max активаций
    const key = 'pr:' + id, st = await env.DB.get(key);
    if (b.done) { if (st === 'p') await env.DB.put(key, 'd'); return J({ ok: true }); }
    if (String(b.code || '').trim().toUpperCase() !== PROMO.code) return J({ ok: false, err: 'badcode' });
    if (st === 'd') return J({ ok: false, err: 'used' });
    if (st === 'p') return J({ ok: true });         // активирован, но кейс ещё не открыт (например, закрыли приложение)
    const n = Number(await env.DB.get('prc')) || 0;
    if (n >= PROMO.max) return J({ ok: false, err: 'empty' });
    await env.DB.put('prc', String(n + 1)); await env.DB.put(key, 'p');
    return J({ ok: true, left: PROMO.max - n - 1 });
  }
  if (path === '/api/profile') {                    // профиль любого игрока (по @username или ID)
    let q = String(b.q || '').trim().replace(/^@/, '').toLowerCase().slice(0, 40), tid = /^\d{3,15}$/.test(q) ? q : (q && await env.DB.get('un:' + q));
    const rec = tid && await env.DB.get('u:' + tid); if (!rec) return J({ ok: false, err: 'nf' });
    const r = JSON.parse(rec);
    return J({ ok: true, id: r.id, name: r.name, bal: r.bal || 0, inv: r.inv || {}, pins: r.pins || [], photo: r.photo || '', at: r.at || 0, ban: !!r.ban });
  }
  if (path === '/api/top') {                        // лидерборд: топ-10 по балансу + место игрока
    const lb = JSON.parse((await env.DB.get('lb')) || '[]'), i = lb.findIndex(x => x.id === id);
    return J({ ok: true, top: lb.slice(0, 10), me: { id, name, rank: i >= 0 ? i + 1 : null, bal: i >= 0 ? lb[i].bal : null } });
  }
  if (path === '/api/check') {                      // проверка подписки на канал (бот должен быть админом канала)
    const ch = String(b.ch || '');
    if (!CHANNELS.includes(ch)) return J({ ok: false, err: 'bad' }, 400);
    let r; try { r = await (await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMember`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: '@' + ch, user_id: u.id }) })).json(); } catch (e) { return J({ ok: false, err: 'net' }); }
    if (!r || !r.ok) return J({ ok: false, err: 'noadmin' });
    const st = r.result.status, sub = ['member', 'administrator', 'creator'].includes(st) || (st === 'restricted' && r.result.is_member === true);
    if (!sub) return J({ ok: true, sub: false });
    const key = `t:${id}:${ch}`, done = !!(await env.DB.get(key));
    if (!done) await env.DB.put(key, '1');
    return J({ ok: true, sub: true, done });
  }
  if (id !== admin) return J({ ok: false, err: 'forbidden' }, 403);
  if (path === '/api/rmgift') {                     // удалить подарки у игрока (только админ)
    const to = String(b.to || ''), nm = String(b.name || '').slice(0, 30), cnt = Math.floor(Number(b.count));
    if (!/^\d{3,15}$/.test(to) || !nm || !(cnt >= 1 && cnt <= 100000)) return J({ ok: false, err: 'bad' }, 400);
    const rec = JSON.parse((await env.DB.get('u:' + to)) || 'null'); if (!rec) return J({ ok: false, err: 'nf' });
    const have = (rec.inv || {})[nm] || 0, take = Math.min(have, cnt); if (!take) return J({ ok: false, err: 'none' });
    rec.inv = { ...(rec.inv || {}) }; if (have - take > 0) rec.inv[nm] = have - take; else delete rec.inv[nm];
    rec.rmg = { ...(rec.rmg || {}), [nm]: ((rec.rmg || {})[nm] || 0) + take };     // клиент игрока уберёт их при следующей синхронизации
    await env.DB.put('u:' + to, JSON.stringify(rec));
    return J({ ok: true, inv: rec.inv, removed: take });
  }
  if (path === '/api/ban') {                        // бан / разбан (только админ)
    const to = String(b.to || ''), on = !!b.on;
    if (!/^\d{3,15}$/.test(to) || to === admin) return J({ ok: false, err: 'bad' }, 400);
    const rec = JSON.parse((await env.DB.get('u:' + to)) || 'null') || {};
    if (on) rec.ban = 1; else delete rec.ban;
    await env.DB.put('u:' + to, JSON.stringify(rec));
    if (on) { try { const lb = JSON.parse((await env.DB.get('lb')) || '[]'), n = lb.filter(x => x.id !== to); if (n.length !== lb.length) await env.DB.put('lb', JSON.stringify(n)); } catch (e) {} }
    return J({ ok: true, ban: on });
  }
  if (path === '/api/users') {                      // список всех игроков (только админ)
    const keys = []; let cursor;
    for (let g = 0; g < 5; g++) { const l = await env.DB.list({ prefix: 'u:', cursor }); keys.push(...l.keys.map(k => k.name)); if (l.list_complete) break; cursor = l.cursor; }
    const out = [];
    for (let i = 0; i < keys.length && i < 1000; i += 40) {
      const part = await Promise.all(keys.slice(i, i + 40).map(k => env.DB.get(k)));
      part.forEach(v => { try { const u = JSON.parse(v); if (u && u.id) out.push({ id: u.id, name: u.name, bal: u.bal || 0, at: u.at || 0 }); } catch (e) {} });
    }
    out.sort((x, y) => y.at - x.at);
    return J({ ok: true, total: out.length, users: out.slice(0, 300) });
  }
  if (path === '/api/lookup') {
    let q = String(b.q || '').trim().replace(/^@/, '').toLowerCase(), tid = /^\d{3,15}$/.test(q) ? q : await env.DB.get('un:' + q);
    const rec = tid && await env.DB.get('u:' + tid);
    if (!rec) return J({ ok: false, err: 'nf' });
    const r = JSON.parse(rec);
    r.pending = (Number(await env.DB.get('c:' + tid)) || 0) - (Number(await env.DB.get('d:' + tid)) || 0);
    r.photo = await avatar(tid, env);
    return J({ ok: true, ...r });
  }
  if (path === '/api/give') {
    const amount = Math.floor(Number(b.amount)), to = String(b.to || '');
    if (!(amount >= 1 && amount <= 1e15)) return J({ ok: false, err: 'amount' }, 400);
    if (!/^\d{3,15}$/.test(to) || !(await env.DB.get('u:' + to))) return J({ ok: false, err: 'nf' });
    const cur = Number(await env.DB.get('c:' + to)) || 0;
    await env.DB.put('c:' + to, String(cur + amount));
    return J({ ok: true });
  }
  if (path === '/api/take') {                       // списать баланс (применится, когда игрок откроет игру)
    const amount = Math.floor(Number(b.amount)), to = String(b.to || '');
    if (!(amount >= 1 && amount <= 1e15)) return J({ ok: false, err: 'amount' }, 400);
    if (!/^\d{3,15}$/.test(to) || !(await env.DB.get('u:' + to))) return J({ ok: false, err: 'nf' });
    const cur = Number(await env.DB.get('d:' + to)) || 0;
    await env.DB.put('d:' + to, String(cur + amount));
    return J({ ok: true });
  }
  return J({ ok: false, err: 'route' }, 404);
}
// Аватарка пользователя как data-URL (нужно, чтобы игрок хотя бы раз писал боту)
async function avatar(uid, env) {
  try {
    const tgc = (m, body) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
    const p = await tgc('getUserProfilePhotos', { user_id: Number(uid), limit: 1 });
    const sizes = p && p.ok && p.result.photos && p.result.photos[0]; if (!sizes) return '';
    const pick = sizes.find(s => s.width >= 160) || sizes[sizes.length - 1];
    const f = await tgc('getFile', { file_id: pick.file_id }); if (!f.ok) return '';
    const buf = new Uint8Array(await (await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${f.result.file_path}`)).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    return 'data:image/jpeg;base64,' + btoa(bin);
  } catch (e) { return ''; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ping') return J({ ok: true, v: VERSION, kv: !!env.DB, token: !!env.BOT_TOKEN });
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if (request.method === 'POST') return api(url.pathname, request, env);
    }
    const base = String(env.WEBAPP_URL || '').trim().replace(/\/+$/, '');
    const appUrl = `${base}/?v=${VERSION}`;
    const tg = (method, body) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.json());

    // Диагностика: открой https://<твой-воркер>.workers.dev/webhookinfo — проверить, что в allowed_updates есть callback_query
    if (request.method === 'GET' && url.pathname === '/webhookinfo') {
      if (!env.BOT_TOKEN) return Response.json({ ok: false, error: 'Нет BOT_TOKEN' }, { status: 400 });
      return Response.json(await tg('getWebhookInfo', {}));
    }

    // 1) Разовая настройка: открой в браузере https://<твой-воркер>.workers.dev/setup
    if (request.method === 'GET' && url.pathname === '/setup') {
      if (!env.BOT_TOKEN || !base.startsWith('https://') || !env.SECRET) {
        return Response.json({ ok: false, error: 'Заполни BOT_TOKEN, WEBAPP_URL (https://...) и SECRET в Variables' }, { status: 400 });
      }
      const webhook = await tg('setWebhook', {
        url: `${url.origin}/`, secret_token: env.SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true,
      });
      const menu = await tg('setChatMenuButton', {
        menu_button: { type: 'web_app', text: BUTTON, web_app: { url: appUrl } },
      });
      return Response.json({ webhook, menu });
    }

    // 2) Сообщения от Telegram
    if (request.method === 'POST') {
      if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.SECRET) {
        return new Response('forbidden', { status: 403 });
      }
      try {
        const update = await request.json();
        const admin = String(env.ADMIN_ID || '5093384439');
        const cq = update.callback_query;
        if (cq && env.DB) {                          // кнопки в сообщении админу — одобрить/отклонить «ник @LuxDrop»
          const from = String((cq.from && cq.from.id) || ''), data = String(cq.data || '');
          const mOk = /^nkok:(\d{3,15})$/.exec(data), mNo = /^nkno:(\d{3,15})$/.exec(data);
          if ((mOk || mNo) && from === admin) {
            const uid = (mOk || mNo)[1];
            await env.DB.delete('nckp:' + uid);
            if (mOk) {
              const cur = Number(await env.DB.get('c:' + uid)) || 0;
              await env.DB.put('c:' + uid, String(cur + 100000));
              await env.DB.put('nck:' + uid, String(Date.now()));
              try { await tg('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [[{ text: '✅ Выдано 100 000', callback_data: 'nkdone' }]] } }); } catch (e) {}
              try { await tg('answerCallbackQuery', { callback_query_id: cq.id, text: 'Начислено 100 000 Luxcoin' }); } catch (e) {}
              try { await tg('sendMessage', { chat_id: uid, text: '🎉 Задание «Поставь @LuxDrop в ник» одобрено! На баланс зачислено 100 000 Luxcoin.' }); } catch (e) {}
              try { await tg('sendMessage', { chat_id: admin, text: 'Успешно✅' }); } catch (e) {}
            } else {
              try { await tg('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [[{ text: '✖ Отклонено', callback_data: 'nkdone' }]] } }); } catch (e) {}
              try { await tg('answerCallbackQuery', { callback_query_id: cq.id, text: 'Отклонено' }); } catch (e) {}
            }
          } else {
            try { await tg('answerCallbackQuery', { callback_query_id: cq.id }); } catch (e) {}
          }
          return new Response('ok');
        }
        const msg = update.message;
        if (msg && msg.chat && msg.chat.type === 'private' && msg.from && env.DB && typeof msg.text === 'string') {   // /start ref_123 — запоминаем, кто пригласил (только для новых игроков)
          const m = /^\/start(?:@\w+)?\s+ref_(\d{3,15})/.exec(msg.text), isStart = /^\/start(@\w+)?(\s|$)/.test(msg.text);
          const rec = isStart ? JSON.parse((await env.DB.get('u:' + msg.from.id)) || 'null') : null;
          if (rec && rec.ban) { await tg('sendMessage', { chat_id: msg.chat.id, text: '🚫 Вы заблокированы администратором и не можете пользоваться ботом.' }); return new Response('ok'); }
          if (m && String(msg.from.id) !== m[1] && !rec) await env.DB.put('rp:' + msg.from.id, m[1], { expirationTtl: 7 * 86400 });
        }
        if (msg && msg.chat && msg.chat.type === 'private' && typeof msg.text === 'string' && /^\/start(@\w+)?(\s|$)/.test(msg.text)) {
          await tg('sendMessage', {
            chat_id: msg.chat.id,
            text: GREETING,
            reply_markup: { inline_keyboard: [[{ text: BUTTON, web_app: { url: appUrl } }]] },
          });
        }
      } catch (e) { /* всегда отвечаем 200, чтобы Telegram не слал повторы */ }
      return new Response('ok');
    }

    return new Response('LuxDrop bot OK');
  },
};
