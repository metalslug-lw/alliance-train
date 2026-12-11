'use strict';
// IvX Train Assignment — server: roster, PIN login, games launched or scheduled by the leader, admin panel API.
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const QB = require('./questions');

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SERVER_OFF = -2 * 36e5; // Last War server time: UTC-2, no daylight saving
const GAME_HOUR = 20, LOBBY_MIN = 5;
// trains per day (1-4) and their times (server time) are chosen by the leader: db.config.trains
const DEF_TRAINS = ['12:00', '17:00'], MAX_TRAINS = 2;
const trainList = () => { const t = db && db.config && db.config.trains; return Array.isArray(t) && t.length >= 1 && t.length <= MAX_TRAINS && t.every(x => /^\d{2}:\d{2}$/.test(x)) ? t : DEF_TRAINS; };
// seat order within a day: every train has a Driver and a VIP; with N trains: N Drivers first, then N VIPs (in the quiz the VIPs are decided at the end)
const ordFor = n => [...Array.from({ length: n }, (_, i) => ['d', i]), ...Array.from({ length: n }, (_, i) => ['v', i])];
const GAMES = ['quiz', 'dig', 'crates', 'wheel'];
// timings editable from the leader panel (db.config.gcfg.<game>.p).
// Round count is 7 (days); seats are 14 per train-per-day pair: 7 days x trains x (Driver + VIP).
const PDEF = { quiz: { secs: 10, pause: 5 }, dig: { cd: 3, win: 3, pause: 5 } };
const PLIM = { secs: [5, 30], cd: [1, 10], win: [2, 10], pause: [3, 15] };
const gcfg = g => (db.config.gcfg && db.config.gcfg[g]) || {};
const gparam = (g, k) => { const v = (gcfg(g).p || {})[k]; return Number.isFinite(v) ? v : PDEF[g][k]; };

if (!ADMIN_PASSWORD) console.warn('WARNING: ADMIN_PASSWORD is not set: the leader panel is locked.');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'avatars'), { recursive: true });

/* ---------- storage (two JSON files, atomic writes) ---------- */
const PLAYERS_FILE = path.join(DATA_DIR, 'players.json'); // players, sessions, admins
const GAMES_FILE = path.join(DATA_DIR, 'games.json'); // config, weeks, crates, schedule
const PKEYS = ['players', 'sessions', 'admins'], GKEYS = ['config', 'weeks', 'crates', 'schedule', 'plan'];
let db;
function load() {
  db = { players: [], config: { game: null }, weeks: {}, crates: {}, sessions: {}, admins: {} };
  const found = [PLAYERS_FILE, GAMES_FILE].filter(f => fs.existsSync(f));
  for (const f of found) Object.assign(db, JSON.parse(fs.readFileSync(f, 'utf8')));
  if (found.length) return;
  // first run: create the admin player(s) from seed.json
  const seed = path.join(__dirname, 'seed.json');
  if (fs.existsSync(seed)) {
    for (const p of JSON.parse(fs.readFileSync(seed, 'utf8'))) {
      const pl = { id: newId(), name: p.name, avatar: p.avatar || null, pin: /^\d{4}$/.test(p.pin || '') ? p.pin : newPin(), active: true, admin: !!p.admin };
      db.players.push(pl); if (pl.admin) console.log('Admin player "' + pl.name + '" created · PIN ' + pl.pin);
    }
  }
  save();
}
let saveTimer = null;
function writeNow() {
  for (const [file, keys] of [[PLAYERS_FILE, PKEYS], [GAMES_FILE, GKEYS]]) {
    const part = {}; for (const k of keys) if (db[k] !== undefined) part[k] = db[k];
    const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(part, null, 1)); fs.renameSync(tmp, file);
  }
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeNow, 200);
}
function newId() { return crypto.randomBytes(6).toString('hex'); }
function newPin() { return String(crypto.randomInt(0, 10000)).padStart(4, '0'); }
function token() { return crypto.randomBytes(24).toString('hex'); }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(0, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rel = a => a ? a.replace(/^\//, '') : a; // relative URLs so the app also works under a sub-path (e.g. /ivx-train/)
const pub = p => p && { id: p.id, name: p.name, avatar: rel(p.avatar) };
const byId = id => db.players.find(p => p.id === id) || (live && live.fakes && live.fakes.find(p => p.id === id));
// "Prova adesso": real active players + fake ones up to 100, to simulate a full house
const FAKE_N = 100, FAKE_NAMES = ['Aquila', 'Bisonte', 'Cobra', 'Drago', 'Eclipse', 'Falco', 'Gufo', 'Hydra', 'Ibis', 'Jaguar', 'Kraken', 'Lince', 'Mantide', 'Nibbio', 'Orso', 'Pantera', 'Quasar', 'Razor', 'Squalo', 'Titano', 'Ugo', 'Vortex', 'Wolf', 'Xeno', 'Yeti', 'Zefiro'];
function makeFakes() { const n = Math.max(0, FAKE_N - db.players.filter(p => p.active).length); return Array.from({ length: n }, (_, i) => ({ id: 'fake' + (i + 1), name: FAKE_NAMES[i % 26] + (i >= 26 ? ' ' + (Math.floor(i / 26) + 1) : '') + ' (demo)', avatar: null, active: true, fake: true })); }
const activePlayers = () => db.players.filter(p => p.active).concat(live && live.fakes || []);

/* ---------- time (server time, UTC-2) ---------- */
function parts(ms) { const d = new Date(ms + SERVER_OFF); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() }; }
function serverUtc(y, m, d, h, mi = 0) { return Date.UTC(y, m - 1, d, h, mi) - SERVER_OFF; }
// the next Sunday 20:00 that has not passed yet (or is happening now: within 2 h)
function nextGame(now = Date.now()) {
  const p = parts(now), base = Date.UTC(p.y, p.m - 1, p.d), wd = new Date(base).getUTCDay();
  let ahead = (7 - wd) % 7;
  let sun = new Date(base + ahead * 864e5);
  let at = serverUtc(sun.getUTCFullYear(), sun.getUTCMonth() + 1, sun.getUTCDate(), GAME_HOUR);
  if (now > at + 2 * 36e5 || (now >= at && db && db.weeks[sun.toISOString().slice(0, 10)] && !(live && live.key === sun.toISOString().slice(0, 10)))) { sun = new Date(sun.getTime() + 7 * 864e5); at = serverUtc(sun.getUTCFullYear(), sun.getUTCMonth() + 1, sun.getUTCDate(), GAME_HOUR); }
  return { key: sun.toISOString().slice(0, 10), at };
}

/* ---------- web ---------- */
const app = express();
app.set('trust proxy', 1); // behind Caddy: real client IP for the sign-up limit
app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h', setHeaders: (res, f) => { if (/\.(html|js|css)$/.test(f)) res.setHeader('Cache-Control', 'no-cache'); } })); // pages/scripts always revalidated, images cached
app.use('/avatars', express.static(path.join(DATA_DIR, 'avatars'), { maxAge: '1d' }));

const playerOf = req => { const t = req.get('x-token') || ''; const id = db.sessions[t]; return id && byId(id); };
const isAdmin = req => { const t = req.get('x-admin') || ''; return !!db.admins[t]; };
const needAdmin = (req, res, next) => isAdmin(req) ? next() : res.status(401).json({ error: 'admin' });

// what the home page announces: the earliest scheduled game; else the chosen game (no time yet); else nothing
function startInfo() {
  const sc = (db.schedule || []).filter(x => x.at > Date.now() - 60e3).sort((a, b) => a.at - b.at)[0];
  if (sc) return { game: sc.game, at: sc.at };
  return db.config.game ? { game: db.config.game, at: null } : null; // chosen but not scheduled yet
}
app.get('/api/state', (req, res) => {
  const me = playerOf(req), ng = nextGame(), keys = Object.keys(db.weeks).sort().reverse();
  res.json({
    now: Date.now(), next: ng, game: db.config.game, start: startInfo(), trains: trainList(),
    players: db.players.filter(p => p.active).sort((a, b) => a.name.localeCompare(b.name)).map(pub),
    me: pub(me), isAdmin: !!(me && me.admin), myCrate: me ? (db.crates[ng.key] || {})[me.id] ?? null : null,
    crateCount: db.players.filter(p => p.active).length,
    takenCrates: Object.values(db.crates[ng.key] || {}),
    weeks: keys.slice(0, 8).map(k => weekOut(k)),
    live: live ? liveSummary() : null
  });
});
function weekOut(k) { const w = db.weeks[k]; return { key: k, game: w.game, trains: w.trains || DEF_TRAINS, slots: w.slots.map(s => ({ d: pub(byId(s.d)) || (s.dn ? { name: s.dn } : null), v: pub(byId(s.v)) || (s.vn ? { name: s.vn } : null) })), crates: w.crateOf || null }; }

app.post('/api/login', (req, res) => {
  const p = byId(String(req.body.id || ''));
  if (!p || !p.active || String(req.body.pin || '') !== p.pin) return res.status(403).json({ error: 'pin' });
  const t = token(); db.sessions[t] = p.id; save(); res.json({ token: t, me: pub(p) });
});
// self-registration: the player picks a name and a 4-digit PIN (a few per IP per hour)
const regHits = new Map();
app.post('/api/register', (req, res) => {
  const ip = req.ip, now = Date.now(), hits = (regHits.get(ip) || []).filter(t => now - t < 36e5);
  if (hits.length >= 5) return res.status(429).json({ error: 'rate' });
  const name = String(req.body.name || '').trim().replace(/\s+/g, ' ').slice(0, 24), pin = String(req.body.pin || '').trim();
  if (name.length < 2) return res.status(400).json({ error: 'name' });
  if (!/^\d{4}$/.test(pin)) return res.status(400).json({ error: 'pin' });
  if (db.players.some(p => p.name.toLowerCase() === name.toLowerCase())) return res.status(409).json({ error: 'taken' });
  hits.push(now); regHits.set(ip, hits);
  const p = { id: newId(), name, avatar: null, pin, active: true, admin: false }; db.players.push(p);
  const t = token(); db.sessions[t] = p.id; save(); res.json({ token: t, me: pub(p) });
});
app.post('/api/logout', (req, res) => { delete db.sessions[req.get('x-token') || '']; save(); res.json({ ok: true }); });

app.post('/api/crate', (req, res) => {
  const me = playerOf(req); if (!me) return res.status(401).json({ error: 'login' });
  if (live && live.game === 'crates' && live.pickUntil) { // picking window inside the live game (test or started by hand)
    if (Date.now() >= live.pickUntil) return res.status(400).json({ error: 'closed' });
    const n = +req.body.n; if (!(Number.isInteger(n) && n >= 1 && n <= live.total)) return res.status(400).json({ error: 'n' });
    if (live.pickMap[me.id] != null) return res.status(400).json({ error: 'already' });
    if (Object.values(live.pickMap).includes(n)) return res.status(409).json({ error: 'taken' });
    live.pickMap[me.id] = n; if (!live.test) save(); broadcast({ type: 'cratetest', taken: Object.values(live.pickMap) }); return res.json({ ok: true, n });
  }
  const ng = nextGame(); const si = startInfo(); if (!si || si.game !== 'crates') return res.status(400).json({ error: 'not-crates' });
  if (Date.now() >= ng.at) return res.status(400).json({ error: 'closed' });
  const n = +req.body.n, max = db.players.filter(p => p.active).length;
  if (!(n >= 1 && n <= max)) return res.status(400).json({ error: 'n' });
  const picks = db.crates[ng.key] = db.crates[ng.key] || {};
  if (picks[me.id] != null) return res.status(400).json({ error: 'already' });
  if (Object.values(picks).includes(n)) return res.status(409).json({ error: 'taken' });
  picks[me.id] = n; save(); broadcast({ type: 'crates', taken: Object.values(picks) }); res.json({ ok: true, n });
});

/* ---- admin ---- */
app.post('/api/admin/login', (req, res) => {
  const me = playerOf(req);
  if (me && me.admin && me.active) { const t = token(); db.admins[t] = { at: Date.now(), pid: me.id }; save(); return res.json({ token: t }); }
  if (!ADMIN_PASSWORD || String(req.body.password || '') !== ADMIN_PASSWORD) return res.status(403).json({ error: 'password' });
  const t = token(); db.admins[t] = Date.now(); save(); res.json({ token: t });
});
app.get('/api/admin/players', needAdmin, (req, res) => res.json({ online: [...new Set([...clients].filter(c => c.readyState === 1 && c.pid).map(c => c.pid))], players: db.players.map(({ pin, ...p }) => ({ ...p, avatar: rel(p.avatar) })), config: db.config, next: nextGame(), schedule: (db.schedule || []).slice().sort((a, b) => a.at - b.at), live: live ? { game: live.game, test: live.test } : null, weekDone: !!db.weeks[nextGame().key] }));
app.post('/api/admin/players', needAdmin, (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 24); if (!name) return res.status(400).json({ error: 'name' });
  const p = { id: newId(), name, avatar: null, pin: newPin(), active: true }; db.players.push(p); save(); res.json(p);
});
app.patch('/api/admin/players/:id', needAdmin, (req, res) => {
  const p = byId(req.params.id); if (!p) return res.status(404).end();
  if (typeof req.body.name === 'string' && req.body.name.trim()) p.name = req.body.name.trim().slice(0, 24);
  if (req.body.newPin) { p.pin = newPin(); for (const [t, id] of Object.entries(db.sessions)) if (id === p.id) delete db.sessions[t]; }
  if (typeof req.body.admin === 'boolean') {
    if (!req.body.admin && p.admin && db.players.filter(x => x.admin && x.active && x !== p).length === 0) return res.status(400).json({ error: 'last' }); // keep at least one admin
    p.admin = req.body.admin;
  }
  if (typeof req.body.active === 'boolean') p.active = req.body.active;
  if (!p.admin || !p.active) for (const [t, v] of Object.entries(db.admins)) if (v && v.pid === p.id) delete db.admins[t]; // revoke panel sessions
  save(); res.json(p);
});
app.delete('/api/admin/players/:id', needAdmin, (req, res) => {
  const tp = byId(req.params.id); if (tp && tp.admin) return res.status(400).json({ error: 'admin' });
  db.players = db.players.filter(p => p.id !== req.params.id);
  for (const [t, id] of Object.entries(db.sessions)) if (id === req.params.id) delete db.sessions[t];
  save(); res.json({ ok: true });
});
app.post('/api/admin/avatar/:id', needAdmin, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '600kb' }), (req, res) => {
  const p = byId(req.params.id); if (!p || !req.body || !req.body.length) return res.status(400).end();
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[req.get('content-type')];
  const f = p.id + '-' + Date.now() + '.' + ext; fs.writeFileSync(path.join(DATA_DIR, 'avatars', f), req.body);
  p.avatar = '/avatars/' + f; save(); res.json({ ...p, avatar: rel(p.avatar) });
});
app.post('/api/admin/config', needAdmin, (req, res) => {
  if (req.body.game === null || req.body.game === 'none') db.config.game = null; // no game activated
  else if (GAMES.includes(req.body.game)) db.config.game = req.body.game;
  if (Array.isArray(req.body.trains)) {
    const tr = req.body.trains.map(x => String(x).trim());
    if (tr.length < 1 || tr.length > MAX_TRAINS || !tr.every(x => /^([01]\d|2[0-3]):[0-5]\d$/.test(x))) return res.status(400).json({ error: 'trains' });
    db.config.trains = tr;
  }
  if (req.body.gcfg && typeof req.body.gcfg === 'object') {
    const out = db.config.gcfg = db.config.gcfg || {};
    for (const g of GAMES) {
      const i = req.body.gcfg[g]; if (!i || typeof i !== 'object') continue;
      const o = out[g] = out[g] || {};
      if (i.p && typeof i.p === 'object') { o.p = {}; for (const k of Object.keys(PDEF[g] || {})) { const v = Math.round(+i.p[k]); if (v >= PLIM[k][0] && v <= PLIM[k][1]) o.p[k] = v; } }
    }
  }
  save(); broadcast({ type: 'refresh' }); res.json(db.config);
});
app.post('/api/admin/test', needAdmin, (req, res) => {
  if (live) return res.status(409).json({ error: 'running' });
  const g = GAMES.includes(req.body.game) ? req.body.game : db.config.game;
  if (!g) return res.status(400).json({ error: 'none' });
  runGame(g, 'test', true, req.body.fakes !== false); res.json({ ok: true });
});
// real run now (saves the result for the upcoming week) — game picked by the admin
app.post('/api/admin/start', needAdmin, (req, res) => {
  if (live) return res.status(409).json({ error: 'running' });
  const g = req.body.game;
  if (!GAMES.includes(g)) return res.status(400).json({ error: 'game' });
  const ng = nextGame();
  if (db.weeks[ng.key] && !req.body.force) return res.status(409).json({ error: 'done' });
  console.log(new Date().toISOString(), 'manual start', g, 'for', ng.key);
  runGame(g, ng.key, false, true, true); res.json({ ok: true });
});
// schedule a game at a given server-time (UTC-2) date/time ("YYYY-MM-DDTHH:MM")
app.post('/api/admin/schedule', needAdmin, (req, res) => {
  const g = req.body.game, m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(String(req.body.when || ''));
  if (!GAMES.includes(g)) return res.status(400).json({ error: 'game' });
  if (!m) return res.status(400).json({ error: 'format' });
  const at = serverUtc(+m[1], +m[2], +m[3], +m[4], +m[5]);
  if (!(at > Date.now() + 30e3)) return res.status(400).json({ error: 'past' });
  db.schedule = db.schedule || [];
  if (db.schedule.length >= 30) return res.status(400).json({ error: 'many' });
  db.schedule.push({ id: newId(), game: g, at }); save(); broadcast({ type: 'refresh' }); res.json({ schedule: db.schedule });
});
app.delete('/api/admin/schedule/:id', needAdmin, (req, res) => { db.schedule = (db.schedule || []).filter(x => x.id !== req.params.id); save(); broadcast({ type: 'refresh' }); res.json({ schedule: db.schedule }); });
app.post('/api/admin/stop', needAdmin, (req, res) => { if (live) { live.abort = true; live = null; broadcast({ type: 'stopped' }); broadcast({ type: 'refresh' }); } res.json({ ok: true }); });
app.get('/api/admin/weeks', needAdmin, (req, res) => res.json({ weeks: Object.keys(db.weeks).sort().reverse().map(k => ({ ...weekOut(k), at: db.weeks[k].at })) }));
app.delete('/api/admin/weeks/:key', needAdmin, (req, res) => { delete db.weeks[req.params.key]; save(); broadcast({ type: 'refresh' }); res.json({ ok: true }); });

/* ---- rotation plan: every player drives once and is VIP once over the whole cycle ---- */
const PLAN_MIN = 100;
function buildPlan(n) {
  const real = db.players.filter(p => p.active), pad = Math.max(0, PLAN_MIN - real.length);
  const people = real.map(p => ({ id: p.id, name: p.name })).concat(Array.from({ length: pad }, (_, i) => ({ id: null, name: 'm' + (i + 1) })));
  const P = people.length, S = 7 * n, W = Math.ceil(P / S), D = shuffle(people);
  const shift = P > S ? S : 1; // VIP of week w = Driver of week w+1: nobody is Driver and VIP in the same week
  const V = []; for (let i = 0; i < P; i++) V.push(D[(i + shift) % P]);
  for (let w = 0; w < W; w++) { const blk = shuffle(V.slice(w * S, (w + 1) * S)); blk.forEach((x, k) => { V[w * S + k] = x; }); }
  const weeks = Array.from({ length: W }, (_, w) => Array.from({ length: S }, (_, k) => ({ d: D[w * S + k] || null, v: V[w * S + k] || null })));
  const t = trainList(), trains = t.length === n ? t : DEF_TRAINS.slice(0, n);
  return { n, trains, at: Date.now(), real: real.length, pad, weeks };
}
app.get('/api/admin/plan', needAdmin, (req, res) => res.json({ plan: db.plan || null, active: db.players.filter(p => p.active).length }));
app.post('/api/admin/plan', needAdmin, (req, res) => {
  const n = Math.round(+req.body.n); if (!(n >= 1 && n <= MAX_TRAINS)) return res.status(400).json({ error: 'n' });
  db.plan = buildPlan(n); save(); res.json({ plan: db.plan });
});
app.delete('/api/admin/plan', needAdmin, (req, res) => { delete db.plan; save(); res.json({ ok: true }); });

/* ---------- realtime ---------- */
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
const clients = new Set();
wss.on('connection', ws => {
  ws.pid = null; clients.add(ws);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'hello') { ws.pid = db.sessions[String(m.token || '')] || null; send(ws, { type: 'hello', me: pub(byId(ws.pid)), live: live ? liveSummary() : null }); if (live && live.current) send(ws, live.current); broadcastOnline(); return; }
    if (m.type === 'ping') return send(ws, { type: 'pong', t: m.t, server: Date.now() });
    if (live && ws.pid) live.onMsg && live.onMsg(ws.pid, m);
  });
  ws.on('close', () => { clients.delete(ws); broadcastOnline(); });
});
function send(ws, o) { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }
function broadcast(o) { const s = JSON.stringify(o); for (const c of clients) if (c.readyState === 1) c.send(s); }
let onlineT = null;
function broadcastOnline() { clearTimeout(onlineT); onlineT = setTimeout(() => broadcast({ type: 'online', n: clients.size }), 500); }
setInterval(() => { for (const c of clients) if (c.readyState === 1) c.ping(); }, 25000);

/* ---------- game engine ---------- */
let live = null;
const wait = ms => new Promise(r => setTimeout(r, ms));
function liveSummary() { return { game: live.game, key: live.key, test: live.test, trains: live.trains, round: live.round, slots: live.slots.map(s => ({ d: pub(byId(s.d)), v: pub(byId(s.v)) })) }; }
function emptySlots(n) { return Array.from({ length: 7 * n }, () => ({ d: null, v: null })); }
function setCurrent(o) { live.current = o; broadcast(o); }
function assignDay(day, ids) { const n = live.trains.length; ordFor(n).forEach(([r, tr], k) => { live.slots[day * n + tr][r] = ids[k] || null; }); }
function seatName(k) { return ordFor(live.trains.length)[k]; }
const winners = () => new Set(live.slots.flatMap(s => [s.d, s.v]).filter(Boolean));

async function runGame(game, key, test, fakes = true, pick = false) {
  if (!test && db.config.game === game) { db.config.game = null; save(); } // the chosen game is consumed once launched
  const trains = trainList().slice(), L0 = live = { game, key, test, pick, trains, round: -1, slots: emptySlots(trains.length), current: null, onMsg: null, fakes: test && fakes ? makeFakes() : [] };
  broadcast({ type: 'start', live: liveSummary() });
  try {
    await wait(3000);
    if (live !== L0) return;
    if (game === 'quiz') await quiz();
    else if (game === 'dig') await dig();
    else if (game === 'crates') await crates();
    else await wheel();
  } catch (e) { console.error(e); }
  if (live !== L0) return;
  if (!live.abort) {
    if (!test) { db.weeks[key] = { game, at: Date.now(), trains: live.trains, slots: live.slots.map(s => ({ d: s.d, v: s.v, dn: byId(s.d)?.name, vn: byId(s.v)?.name })), crateOf: live.crateOf || null }; save(); }
    broadcast({ type: 'done', live: liveSummary(), crateOf: live.crateOf || null });
  }
  if (live === L0) endLive();
}
function endLive() { if (!live) return; live = null; broadcast({ type: 'refresh' }); }

// Reaction time is measured on the player's phone (fair for slow networks).
// The server rejects impossible values and answers arriving too long after the time they claim.
const MAX_LAG = 1500;

async function quiz() {
  const L0 = live;
  const qs = shuffle(QB.map((q, i) => ({ q, i }))); // always random, from every question in questions.js
  let qn = 0;
  const MAXTRY = 8, DRV = live.trains.length, NV = 7 * DRV; // Drivers per day = trains; VIP seats = 7 days x trains
  const stats = new Map(); // pid -> { n: correct answers, t: total ms }: used at the end to rank the VIP seats
  // every day needs 2 Drivers: if fewer than 2 answer correctly, those are saved and a new question is asked for the same day
  for (let r = 0; r < 7 && live === L0 && !L0.abort; r++) {
    const dayIds = [];
    for (let attempt = 0; dayIds.length < DRV && live === L0 && !L0.abort; attempt++) {
      if (attempt >= MAXTRY || qn >= qs.length) { // safety net: nobody could be found, complete the day with random players
        const taken = winners(), free = shuffle(activePlayers().filter(p => !taken.has(p.id)));
        while (dayIds.length < DRV && free.length) dayIds.push(free.pop().id);
        assignDay(r, dayIds); break;
      }
      const [cat, text, opts, correct, img] = qs[qn++].q, D = gparam('quiz', 'secs') * 1000, sent = Date.now(), ans = new Map(), won = winners(), need = DRV - dayIds.length;
      live.round = r;
      live.onMsg = (pid, m) => {
        if (m.type !== 'ans' || m.r !== r || ans.has(pid)) return;
        const el = Date.now() - sent, ms = +m.ms, a = +m.a;
        if (!(ms >= 250 && ms <= D) || el - ms > MAX_LAG || el > D + MAX_LAG) return;
        ans.set(pid, { a, ms });
      };
      setCurrent({ type: 'q', r, cat, text, opts, img: img || null, dur: D, retry: attempt, need });
      await wait(D + MAX_LAG);
      if (live !== L0) return;
      live.onMsg = null;
      for (const fk of live.fakes || []) if (!won.has(fk.id) && Math.random() < .9) ans.set(fk.id, { a: Math.random() < .6 ? correct : (correct + 1) % opts.length, ms: Math.round(700 + Math.random() * (D * .85 - 700)) });
      const ok = [...ans].filter(([pid, x]) => x.a === correct && !won.has(pid)).sort((a, b) => a[1].ms - b[1].ms);
      for (const [pid, x] of ok) { const st = stats.get(pid) || { n: 0, t: 0 }; st.n++; st.t += x.ms; stats.set(pid, st); }
      const base = dayIds.length;
      ok.slice(0, need).forEach(x => dayIds.push(x[0]));
      assignDay(r, dayIds);
      setCurrent({ type: 'qres', r, correct, top: ok.slice(0, 8).map(([pid, x], i) => ({ ...pub(byId(pid)), ms: x.ms, seat: i < need ? seatName(base + i) : null })), answers: ans.size, left: DRV - dayIds.length, live: liveSummary() });
      await wait(gparam('quiz', 'pause') * 1000);
    }
  }
  if (live !== L0 || L0.abort) return;
  // VIP seats (7 x trains): everybody who is not a Driver, ranked by correct answers and then by average speed, fastest first
  const taken = winners();
  const ranked = [...stats].filter(([pid]) => !taken.has(pid) && byId(pid)).sort((a, b) => b[1].n - a[1].n || a[1].t / a[1].n - b[1].t / b[1].n);
  const vip = ranked.slice(0, NV).map(([pid, x]) => ({ pid, n: x.n, ms: Math.round(x.t / x.n) }));
  const used = new Set([...taken, ...vip.map(v => v.pid)]);
  for (const p of shuffle(activePlayers().filter(p => !used.has(p.id)))) { if (vip.length >= NV) break; vip.push({ pid: p.id, n: 0, ms: 0 }); } // not enough correct answers: fill at random
  vip.forEach((v, k) => { live.slots[Math.floor(k / DRV) * DRV + (k % DRV)].v = v.pid; });
  setCurrent({ type: 'vipres', top: vip.map((v, k) => ({ ...pub(byId(v.pid)), n: v.n, ms: v.ms, day: Math.floor(k / DRV), seat: ['v', k % DRV] })), live: liveSummary() });
  await wait(gparam('quiz', 'pause') * 1000 + 6000);
}

async function dig() {
  const L0 = live;
  const others = activePlayers();
  for (let r = 0; r < 7 && live === L0 && !L0.abort; r++) {
    const CD = gparam('dig', 'cd') * 1000, WIN = gparam('dig', 'win') * 1000, sent = Date.now(), taps = new Map(), won = winners();
    live.round = r;
    live.onMsg = (pid, m) => {
      if (m.type !== 'tap' || m.r !== r || taps.has(pid)) return;
      const el = Date.now() - sent;
      if (m.early) return taps.set(pid, { early: true });
      const ms = +m.ms;
      if (!(ms >= 100 && ms <= WIN) || el - CD - ms > MAX_LAG || el < CD - MAX_LAG) return taps.set(pid, { early: true });
      taps.set(pid, { ms });
    };
    const on = new Set([...clients].filter(c => c.readyState === 1 && c.pid).map(c => c.pid)), pool = others.filter(p => on.has(p.id)); // the dig belongs to a random online player
    const owner = (pool.length ? pool : others)[crypto.randomInt(0, (pool.length || others.length))];
    setCurrent({ type: 'dig', r, owner: pub(owner), cd: CD, win: WIN });
    await wait(CD + WIN + MAX_LAG);
    if (live !== L0) return;
    live.onMsg = null;
    for (const fk of live.fakes || []) if (!won.has(fk.id)) taps.set(fk.id, Math.random() < .1 ? { early: true } : { ms: Math.round(150 + Math.random() * (WIN - 250)) });
    const ok = [...taps].filter(([pid, x]) => !x.early && !won.has(pid)).sort((a, b) => a[1].ms - b[1].ms);
    assignDay(r, ok.map(x => x[0]));
    setCurrent({ type: 'digres', r, top: ok.slice(0, Math.max(8, 2 * live.trains.length + 4)).map(([pid, x], i) => ({ ...pub(byId(pid)), ms: x.ms, seat: i < 2 * live.trains.length ? seatName(i) : null })), live: liveSummary() });
    await wait(gparam('dig', 'pause') * 1000);
  }
}

function ticketSlot(k) { const h = 7 * live.trains.length; return { r: k < h ? 'd' : 'v', slot: k % h }; }
async function crates() {
  const L0 = live;
  let picks;
  if (live.test || live.pick) { // test run or started by hand (not scheduled): players pick their crate now, in a short window
    const PICK_MS = 25000;
    live.total = live.fakes.length ? FAKE_N : Math.max(1, db.players.filter(p => p.active).length);
    live.pickMap = live.test ? {} : (db.crates[live.key] = db.crates[live.key] || {}); live.pickUntil = Date.now() + PICK_MS;
    setCurrent({ type: 'cratepick', until: live.pickUntil, total: live.total, taken: Object.values(live.pickMap), by: { ...live.pickMap }, live: liveSummary() });
    await wait(PICK_MS);
    if (live !== L0) return;
    live.pickUntil = 0;
    picks = Object.entries(live.pickMap).filter(([pid]) => byId(pid));
  } else picks = Object.entries(db.crates[live.key] || {}).filter(([pid]) => byId(pid)); // [pid, crateNo]
  if (live.test) { const used = new Set(picks.map(x => x[1])), free = shuffle(Array.from({ length: FAKE_N }, (_, i) => i + 1).filter(i => !used.has(i))); for (const fk of live.fakes) { const n = free.pop(); if (n != null) picks.push([fk.id, n]); } }
  const lucky = shuffle(picks).slice(0, 14 * live.trains.length), crateOf = {};
  lucky.forEach(([pid, n], k) => { const t = ticketSlot(k); live.slots[t.slot][t.r] = pid; crateOf[n] = t; });
  live.crateOf = crateOf; live.round = 0;
  setCurrent({ type: 'crateres', crateOf, picks: Object.fromEntries(picks.map(([pid, n]) => [n, pub(byId(pid))])), live: liveSummary() });
  await wait(1000);
}

// free random draw: N random players, not tied to the train seats and never saved in db.weeks
async function drawRun(n, onlineOnly) {
  const on = new Set([...clients].filter(c => c.readyState === 1 && c.pid).map(c => c.pid));
  const pool = db.players.filter(p => p.active && (!onlineOnly || on.has(p.id)));
  const picks = shuffle(pool).slice(0, n);
  const L0 = live = { game: 'draw', key: 'draw', test: false, trains: trainList().slice(), round: -1, slots: emptySlots(trainList().length), current: null, onMsg: null };
  broadcast({ type: 'start', live: liveSummary() });
  try {
    await wait(3000);
    if (live !== L0) return;
    setCurrent({ type: 'drawwheel', pool: pool.map(pub), picks: picks.map(p => p.id), live: liveSummary() });
    await wait(2800 + picks.length * 1100 + 1500);
  } catch (e) { console.error(e); }
  if (live !== L0) return;
  broadcast({ type: 'done', live: liveSummary(), crateOf: null });
  endLive();
}
app.post('/api/admin/draw', needAdmin, (req, res) => {
  if (live) return res.status(409).json({ error: 'running' });
  const n = Math.round(+req.body.n), only = !!req.body.onlineOnly;
  if (!(n >= 1 && n <= 100)) return res.status(400).json({ error: 'n' });
  const on = new Set([...clients].filter(c => c.readyState === 1 && c.pid).map(c => c.pid));
  if (!db.players.some(p => p.active && (!only || on.has(p.id)))) return res.status(400).json({ error: 'empty' });
  drawRun(n, only); res.json({ ok: true });
});

async function wheel() {
  const pool = activePlayers(), pick = shuffle(pool).slice(0, 14 * live.trains.length);
  pick.forEach((p, k) => { const t = ticketSlot(k); live.slots[t.slot][t.r] = p.id; });
  live.round = 0;
  setCurrent({ type: 'wheel', pool: pool.map(pub), picks: pick.map((p, k) => ({ id: p.id, ...ticketSlot(k) })), live: liveSummary() });
  await wait(1000);
}

/* ---------- scheduler ---------- */
setInterval(() => {
  if (live) return;
  const due = (db.schedule || []).filter(x => x.at <= Date.now()).sort((a, b) => a.at - b.at)[0];
  if (due) {
    db.schedule = db.schedule.filter(x => x !== due); save();
    const late = Date.now() - due.at > 30 * 60e3; // players-needed games are skipped if the server was down for long
    if (late && (due.game === 'quiz' || due.game === 'dig')) { console.log('skipped late scheduled', due.game); return; }
    const k = nextGame().key; console.log(new Date().toISOString(), 'scheduled start', due.game, 'for', k);
    runGame(due.game, k, false); return;
  }
}, 2000);

load();
server.listen(PORT, () => console.log('IvX Train Assignment listening on :' + PORT + ' · next game ' + JSON.stringify(nextGame())));
