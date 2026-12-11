'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], it: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'] };
const MO = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'] };
const T = {
  en: { sub: 'Weekly train draw', online: '{n} online', who: 'Who are you?', enter: 'Enter', pinHelp: 'Use the 4-digit PIN you chose when you signed up.', toReg: 'New here? Sign up', toLogin: 'I already have an account', regTitle: 'Sign up', regName: 'Your in-game name', regPin: 'Choose a PIN', regGo: 'Sign up', regHelp: 'Pick a 4-digit PIN and remember it: you need it to log in on other devices.', rgName: 'Enter a name (2–24 characters).', rgPin: 'The PIN must be 4 digits.', rgTaken: 'That name is already taken.', rgRate: 'Too many sign-ups, try again later.', badPin: 'Wrong name or PIN.', logout: 'Log out', playingAs: 'Playing as {n}',
    rulesLbl: 'Rules:', vipTitle: 'VIP seats · ranked by correct answers and speed', howTitle: 'How the games work', howQuiz: 'Answer 7 questions, one per day of the week. Each day the {drv} fastest players with the right answer win the Driver seats. If fewer than {drv} get it right, a new question is asked for that day. At the end the {vip} VIP seats go to everyone who is not a Driver, ranked by correct answers and then by speed, fastest first.', howDig: 'Starting automatically: a dig begins on its own. Wait until the digging ends, then tap the gift as fast as you can. Tap too early and you are out for that round. 7 rounds, the {win} fastest of each win.', howCrates: 'Before the game, pick one numbered crate (one per player). When the game starts {seats} crates are drawn: they hide a ticket, {half} Driver and {half} VIP. Scratch yours to see if you won.', howWheel: 'Nothing to do: the wheel draws {seats} players at random from everyone registered. Just be signed up and watch.', howSeats: 'Seats: 7 days × {nt} train(s) a day ({times} server time) × Driver and VIP = {seats} places. Whoever already has a seat cannot win another one.',
    noGame: 'No game available', tbd: 'Start time to be announced by the leaders', thisSunday: 'Next game', days: 'days', hrs: 'hrs', min: 'min', sec: 'sec', when: 'Sunday {d} · trains at {times} server time', lobby: 'Lobby open: stay on this page, the game starts by itself!',
    quiz: 'Quiz Rush', quizD: '7 questions · the {drv} fastest each day are Drivers, VIPs are ranked by speed at the end', dig: 'Dig Site', digD: 'Tap the gift first · 7 rounds, top {win} win', crates: 'Supply Crates', cratesD: 'Pick a crate before the game · {seats} hide a ticket', wheel: 'Lucky Wheel', draw: 'Random draw', drawWin: 'Drawn', wheelD: 'Automatic draw of {seats} players',
    crateTitle: 'Supply Crates', crateRule: 'Pick one crate before the game starts. {seats} crates hide a ticket: {half} Driver, {half} VIP.', loginToPick: 'Log in to pick your crate.', youPicked: 'Your crate: #{n}. It opens when the game starts.', pickConfirm: 'Crate #{n} taken!', crateTaken: 'Someone just took that crate.',
    shifts: 'Train shifts', copy: 'Copy for chat', copied: 'Copied!', history: 'Previous weeks', noRes: 'Shifts appear here after the draw.', resSub: '{g} · {d}', driver: 'Driver', vip: 'VIP', none: '—', test: 'TEST · not saved',
    qInfo: 'Question {n} of 7 · {d} trains', cat: { gk: 'General knowledge', lw: 'Last War', hero: 'Heroes' }, answered: 'Answer sent · {s} s', noAns: 'Time up!', wrong: 'Wrong answer', seat: 'You win: {s}!', notTop: 'Not in the top 4 this time.', already: 'You already have a seat: watch the others.', spectate: 'Log in to play.', live: 'First correct answers', answers: '{n} answers',
    ffRule: 'When the dig ends the gift appears: tap it. Tapping while digging = out for this round.', ffReady: 'Round {n} · {d} · {o} found a Dig Site…', ffDig: 'Digging… {s}', desp: 'Despawns in {t}', ffGo: 'TAP!', ffEarly: 'Too early! Out for this round.', ffTimes: 'Reaction times', ffSent: 'Sent · {s} s', site: '[IVX] {o}’s Dig Site', congr: 'Congratulations!', taken: 'Already taken', oneRew: 'One reward per player', yourSeat: 'Your seat',
    scratchHint: 'Scratch with your finger', noLuck: 'Empty crate. Better luck next week!', noCrate: 'You did not pick a crate this week.', spinning: 'Drawing {r} for {d}…', done: 'Game over! Here are the trains.', starting: 'Starting…' },
  it: { sub: 'Estrazione settimanale del treno', online: '{n} online', who: 'Chi sei?', enter: 'Entra', pinHelp: 'Usa il PIN di 4 cifre che hai scelto all’iscrizione.', toReg: 'Sei nuovo? Iscriviti', toLogin: 'Ho già un account', regTitle: 'Iscriviti', regName: 'Il tuo nome in gioco', regPin: 'Scegli un PIN', regGo: 'Iscriviti', regHelp: 'Scegli un PIN di 4 cifre e ricordalo: ti serve per entrare da altri dispositivi.', rgName: 'Scrivi un nome (2–24 caratteri).', rgPin: 'Il PIN deve avere 4 cifre.', rgTaken: 'Questo nome è già preso.', rgRate: 'Troppe iscrizioni, riprova più tardi.', badPin: 'Nome o PIN sbagliato.', logout: 'Esci', playingAs: 'Giochi come {n}',
    rulesLbl: 'Regole:', vipTitle: 'Posti VIP · in base a risposte giuste e velocità', howTitle: 'Come funzionano i giochi', howQuiz: 'Rispondi a 7 domande, una per ogni giorno della settimana. Ogni giorno i {drv} giocatori più veloci con la risposta giusta vincono i posti Driver. Se meno di {drv} rispondono bene, per quel giorno viene fatta una nuova domanda. Alla fine i {vip} posti VIP vanno a chi non è Driver, in base alle risposte giuste e poi alla velocità, partendo dal più veloce.', howDig: 'Parte in automatico uno scavo. Aspetta che finisca, poi tocca il regalo il più in fretta possibile. Se tocchi troppo presto sei fuori da quel giro. 7 giri, vincono i {win} più veloci di ognuno.', howCrates: 'Prima del gioco scegli una cassa numerata (una a testa). All’inizio del gioco ne vengono estratte {seats}: nascondono un biglietto, {half} Driver e {half} VIP. Gratta la tua per vedere se hai vinto.', howWheel: 'Non devi fare niente: la ruota estrae a caso {seats} giocatori tra tutti gli iscritti. Basta essere registrati e guardare.', howSeats: 'I posti sono 7 giorni × {nt} treno/i al giorno ({times} server time) × Driver e VIP = {seats}. Chi ha già un posto non può vincerne un altro.',
    noGame: 'Nessun gioco disponibile', tbd: 'Orario di inizio da comunicare dai leader', thisSunday: 'Prossimo gioco', days: 'giorni', hrs: 'ore', min: 'min', sec: 'sec', when: 'Domenica {d} · treni alle {times} (server time)', lobby: 'Lobby aperta: resta su questa pagina, il gioco parte da solo!',
    quiz: 'Quiz Rush', quizD: '7 domande · i {drv} più veloci di ogni giorno sono Driver, i VIP si decidono alla fine per velocità', dig: 'Dig Site', digD: 'Tocca il regalo per primo · 7 giri, vincono i primi {win}', crates: 'Supply Crates', cratesD: 'Scegli una cassa prima del gioco · {seats} nascondono un biglietto', wheel: 'Ruota della fortuna', draw: 'Estrazione casuale', drawWin: 'Estratti', wheelD: 'Estrazione automatica di {seats} giocatori',
    crateTitle: 'Supply Crates', crateRule: 'Scegli una cassa prima dell’inizio del gioco. {seats} casse nascondono un biglietto: {half} Driver, {half} VIP.', loginToPick: 'Entra per scegliere la tua cassa.', youPicked: 'La tua cassa: n. {n}. Si apre all’inizio del gioco.', pickConfirm: 'Cassa n. {n} presa!', crateTaken: 'Qualcuno ha appena preso quella cassa.',
    shifts: 'Turni del treno', copy: 'Copia per la chat', copied: 'Copiato!', history: 'Settimane precedenti', noRes: 'I turni compaiono qui dopo l’estrazione.', resSub: '{g} · {d}', driver: 'Driver', vip: 'VIP', none: '—', test: 'PROVA · non salvata',
    qInfo: 'Domanda {n} di 7 · treni di {d}', cat: { gk: 'Cultura generale', lw: 'Last War', hero: 'Eroi' }, answered: 'Risposta inviata · {s} s', noAns: 'Tempo scaduto!', wrong: 'Risposta sbagliata', seat: 'Hai vinto: {s}!', notTop: 'Questa volta non sei tra i primi 4.', already: 'Hai già un posto: guarda gli altri.', spectate: 'Entra per giocare.', live: 'Prime risposte giuste', answers: '{n} risposte',
    ffRule: 'Quando lo scavo finisce appare il regalo: toccalo. Se tocchi durante lo scavo sei fuori per questo giro.', ffReady: 'Giro {n} · {d} · {o} ha trovato un Dig Site…', ffDig: 'Scavo in corso… {s}', desp: 'Scompare tra {t}', ffGo: 'TOCCA!', ffEarly: 'Troppo presto! Fuori per questo giro.', ffTimes: 'Tempi di reazione', ffSent: 'Inviato · {s} s', site: 'Dig Site di [IVX] {o}', congr: 'Congratulazioni!', taken: 'Già preso', oneRew: 'Un premio per giocatore', yourSeat: 'Il tuo posto',
    scratchHint: 'Gratta con il dito', noLuck: 'Cassa vuota. Andrà meglio la prossima settimana!', noCrate: 'Questa settimana non hai scelto una cassa.', spinning: 'Estrazione {r} per {d}…', done: 'Gioco finito! Ecco i treni.', starting: 'Si parte…' }
};
let L = 'en';
let TR = ['12:00', '17:00']; // trains per day (server time): set from the server settings, or from the game / week being shown
const P = () => { const n = TR.length; return { nt: n, times: TR.join(' · '), seats: 14 * n, half: 7 * n, drv: n, vip: 7 * n, win: 2 * n }; };
const t = (k, o) => { let s = T[L][k] ?? T.en[k] ?? k; o = { ...P(), ...(o || {}) }; for (const x in o) s = s.split('{' + x + '}').join(o[x]); return s; };
const day = i => DAYS[L][i];
const roleL = r => r === 'd' ? t('driver') : t('vip');
const slotL = (s, tr = TR) => day(Math.floor(s / tr.length)) + ' ' + tr[s % tr.length];
const seatL = (seat, d) => roleL(seat[0]) + ' ' + TR[seat[1]] + (d != null ? ' · ' + day(d) : '');
const dateL = (key, plus) => { const d = new Date(Date.parse(key + 'T12:00:00Z') + plus * 864e5); return d.getUTCDate() + ' ' + MO[L][d.getUTCMonth()]; };
const av = p => p && p.avatar ? `<img class="av" src="${esc(p.avatar)}" alt="">` : `<span class="av0">${esc((p && p.name || '?').trim()[0] || '?')}</span>`;
const nm = p => `<span class="notranslate">${esc(p.name)}</span>`;

const S = { st: null, off: 0, tok: localStorage.getItem('at-token') || '', me: null, ws: null, live: null, raf: 0, timers: [] };
const later = (f, ms) => { const id = setTimeout(f, ms); S.timers.push(id); return id; };
const clearT = () => { S.timers.forEach(clearTimeout); S.timers = []; cancelAnimationFrame(S.raf); };
const now = () => Date.now() + S.off;
async function api(p, o = {}) { const r = await fetch(p, { ...o, headers: { 'content-type': 'application/json', 'x-token': S.tok, ...(o.headers || {}) } }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || r.status), { code: j.error, status: r.status }); return j; }

/* ---------- language ---------- */
function pickLang() {
  const v = $('lang').value; try { localStorage.setItem('at-lang', v); } catch (e) {}
  L = v === 'auto' ? ((navigator.language || 'en').toLowerCase().startsWith('it') ? 'it' : 'en') : v;
  document.documentElement.lang = L;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  document.querySelectorAll('[data-ph]').forEach(e => e.placeholder = t(e.dataset.ph));
  if (S.st) renderHome();
}
try { $('lang').value = localStorage.getItem('at-lang') || 'auto'; } catch (e) {}
$('lang').onchange = pickLang;
// Google Translate widget: any other language, translated automatically in the page
window.gtInit = () => { try { new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: true, layout: google.translate.TranslateElement.InlineLayout.SIMPLE }, 'gt'); } catch (e) {} };
const gs = document.createElement('script'); gs.src = 'https://translate.google.com/translate_a/element.js?cb=gtInit'; gs.async = true; document.head.append(gs);

/* ---------- login ---------- */
function renderLogin() {
  const logged = !!S.me, reg = S.reg || (S.st && !S.st.players.length);
  $('loginBox').hidden = logged || reg; $('regBox').hidden = logged || !reg; $('meBar').hidden = !logged;
  if (logged) $('meName').innerHTML = esc(t('playingAs', { n: '' })) + av(S.me) + nm(S.me);
  else if (S.st && !$('lgName').options.length) $('lgName').innerHTML = S.st.players.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
}
$('lgGo').onclick = async () => {
  $('lgErr').textContent = '';
  try { const r = await api('api/login', { method: 'POST', body: JSON.stringify({ id: $('lgName').value, pin: $('lgPin').value.trim() }) });
    S.tok = r.token; S.me = r.me; localStorage.setItem('at-token', S.tok); $('lgPin').value = ''; hello(); await loadState(); }
  catch (e) { $('lgErr').textContent = t('badPin'); }
};
$('toReg').onclick = () => { S.reg = true; renderLogin(); };
$('rgGo').onclick = async () => {
  $('rgErr').textContent = '';
  try { const r = await api('api/register', { method: 'POST', body: JSON.stringify({ name: $('rgName').value, pin: $('rgPin').value }) });
    S.tok = r.token; S.me = r.me; S.reg = false; localStorage.setItem('at-token', S.tok); $('rgName').value = $('rgPin').value = ''; $('lgName').innerHTML = ''; hello(); await loadState(); }
  catch (e) { $('rgErr').textContent = t(e.code === 'name' ? 'rgName' : e.code === 'pin' ? 'rgPin' : e.code === 'taken' ? 'rgTaken' : 'rgRate'); }
};
$('toLogin').onclick = () => { S.reg = false; renderLogin(); };
$('rgPin').onkeydown = e => { if (e.key === 'Enter') $('rgGo').click(); };
$('lgPin').onkeydown = e => { if (e.key === 'Enter') $('lgGo').click(); };
$('logout').onclick = async () => { try { await api('api/logout', { method: 'POST' }); } catch (e) {} S.tok = ''; S.me = null; localStorage.removeItem('at-token'); hello(); loadState(); };

/* ---------- home ---------- */
async function loadState() {
  const t0 = Date.now(); const st = await api('api/state'); S.off = st.now - (t0 + Date.now()) / 2; S.st = st; S.me = st.me; if (!S.live && st.trains) TR = st.trains;
  renderLogin(); renderHome();
}
function renderHome() {
  const st = S.st; if (!st) return;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t)); // texts that mention trains / seat counts
  const sg = st.start, none = !sg, tbd = sg && !sg.at;
  document.querySelector('.cdn').hidden = none || tbd; $('gWhen').hidden = none;
  if (none) { $('gName').textContent = t('noGame'); $('gDesc').textContent = ''; }
  else { $('gName').textContent = t(sg.game); $('gDesc').textContent = t(sg.game + 'D'); }
  const SRV = 'Etc/GMT+2'; let tzL = localStorage.getItem('at-tz') === 'local';
  $('gWhen').textContent = tbd ? t('tbd') : sg && sg.at ? new Date(sg.at).toLocaleString(L === 'it' ? 'it-IT' : 'en-GB', { timeZone: tzL ? undefined : SRV, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + (tzL ? ' (' + Intl.DateTimeFormat().resolvedOptions().timeZone + ')' : ' · server time (UTC−2)') : t('when', { d: dateL(st.next.key, 0) });
  $('tzBtn').hidden = !(sg && sg.at); $('tzBtn').textContent = tzL ? (L === 'it' ? 'Mostra server time' : 'Show server time') : (L === 'it' ? 'Mostra nel mio fuso' : 'Show in my timezone');
  const gi = document.querySelector('.gi'); if (!gi.dataset.def) gi.dataset.def = gi.innerHTML; gi.innerHTML = !none && ['quiz', 'dig', 'crates', 'wheel'].includes(sg.game) ? `<img src="logos/${sg.game}.svg" alt="" width="44" height="44">` : gi.dataset.def;
  const HOW = { quiz: 'howQuiz', dig: 'howDig', crates: 'howCrates', wheel: 'howWheel' };
  $('gRules').hidden = none || !HOW[sg.game]; if (!none && HOW[sg.game]) $('gRules').textContent = t('rulesLbl') + ' ' + t(HOW[sg.game]);
  // crates
  $('crateBox').hidden = !(sg && sg.game === 'crates');
  if (sg && sg.game === 'crates') {
    const taken = new Set(st.takenCrates);
    $('crates').innerHTML = Array.from({ length: st.crateCount }, (_, i) => { const n = i + 1, mine = st.myCrate === n; return `<button class="${mine ? 'mine' : taken.has(n) ? 'tk' : ''}" data-c="${n}" ${!S.me || st.myCrate != null || taken.has(n) ? 'disabled' : ''} aria-label="Crate ${n}">${n}</button>`; }).join('');
    $('cMsg').textContent = !S.me ? t('loginToPick') : st.myCrate != null ? t('youPicked', { n: st.myCrate }) : '';
  }
  // results
  const w = st.weeks[0];
  $('resSub').textContent = w ? t('resSub', { g: t(w.game), d: dateL(w.key, 0) }) : t('noRes');
  cars($('cars'), w ? w.slots : null, w ? w.key : null, w ? w.trains : TR);
  $('copy').hidden = !w || !st.isAdmin;
  $('histBox').hidden = st.weeks.length < 2;
  $('hist').innerHTML = st.weeks.slice(1).map(x => `<p><b>${esc(dateL(x.key, 0))} · ${esc(t(x.game))}</b><br>` + x.slots.map((s, i) => `${esc(slotL(i, x.trains))}: ${s.d ? nm(s.d) : '—'} / ${s.v ? nm(s.v) : '—'}`).join('<br>') + '</p>').join('');
}
$('crates').onclick = async e => {
  const b = e.target.closest('[data-c]'); if (!b || b.disabled) return; const n = +b.dataset.c;
  try { await api('api/crate', { method: 'POST', body: JSON.stringify({ n }) }); $('cMsg').textContent = t('pickConfirm', { n }); await loadState(); }
  catch (err) { $('cMsg').textContent = err.code === 'taken' ? t('crateTaken') : String(err.message); loadState(); }
};
function cars(el, slots, key, tr = TR) {
  if (!slots) { el.innerHTML = ''; return; }
  const n = tr.length;
  const who = (p, r) => `<div class="who">${p ? av(p) : ''}<div><small>${r}</small><b class="${p && S.me && p.id === S.me.id ? 'me' : ''}">${p ? nm(p) : t('none')}</b></div></div>`;
  el.innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="car"><div class="day">${day(i)}${key && key !== 'test' ? `<br><span style="font-size:11px">${esc(dateL(key, i + 1))}</span>` : ''}</div><div class="tr">${tr.map((tm, k) => `<div class="trr"><span class="tm">${tm}</span>${who(slots[i * n + k].d, t('driver'))}${who(slots[i * n + k].v, t('vip'))}</div>`).join('')}</div></div>`).join('');
}
$('tzBtn').onclick = () => { localStorage.setItem('at-tz', localStorage.getItem('at-tz') === 'local' ? 'server' : 'local'); renderHome(); };
$('copy').onclick = async () => {
  const w = S.st.weeks[0]; if (!w) return;
  const txt = ['ALLIANCE TRAIN · ' + t(w.game) + ' · ' + dateL(w.key, 0)].concat(w.slots.map((s, i) => `${slotL(i, w.trains)} server time — ${t('driver')}: ${s.d ? s.d.name : '—'} | ${t('vip')}: ${s.v ? s.v.name : '—'}`)).join('\n');
  try { await navigator.clipboard.writeText(txt); $('copy').textContent = t('copied'); } catch (e) {}
  setTimeout(() => $('copy').textContent = t('copy'), 1500);
};
setInterval(() => {
  if (!S.st) return; let s = Math.max(0, Math.floor(((S.st.start && S.st.start.at ? S.st.start.at : now()) - now()) / 1000));
  $('cdD').textContent = Math.floor(s / 86400); $('cdH').textContent = String(Math.floor(s / 3600) % 24).padStart(2, '0');
  $('cdM').textContent = String(Math.floor(s / 60) % 60).padStart(2, '0'); $('cdS').textContent = String(s % 60).padStart(2, '0');
  if (s > 0 && s < 300 && !S.live) $('gWhen').textContent = t('lobby');
}, 1000);

/* ---------- realtime ---------- */
function connect() {
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + location.pathname.replace(/[^/]*$/, '') + 'ws'); S.ws = ws;
  ws.onopen = hello;
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } onMsg(m); };
  ws.onclose = () => setTimeout(connect, 2000);
}
function hello() { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify({ type: 'hello', token: S.tok })); }
function wsSend(o) { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify(o)); }
function onMsg(m) {
  if (m.type === 'online') $('online').textContent = t('online', { n: m.n });
  else if (m.type === 'hello') { if (m.live && !S.live) startLive(m.live); }
  else if (m.type === 'start') startLive(m.live);
  else if (m.type === 'q') quizRound(m);
  else if (m.type === 'qres') quizRes(m);
  else if (m.type === 'vipres') vipRes(m);
  else if (m.type === 'dig') digRound(m);
  else if (m.type === 'digres') digRes(m);
  else if (m.type === 'crateres') crateRes(m);
  else if (m.type === 'cratepick') cratePick(m);
  else if (m.type === 'cratetest') { if (S.cp) { S.cp.taken = new Set(m.taken); cratePaint(); } }
  else if (m.type === 'wheel') wheelRun(m);
  else if (m.type === 'drawwheel') drawRun(m);
  else if (m.type === 'done') doneLive(m);
  else if (m.type === 'crates') { if (S.st) { S.st.takenCrates = m.taken; renderHome(); } }
  else if (m.type === 'stopped') { clearT(); S.live = null; S.liveDone = false; $('v-live').hidden = true; $('v-home').hidden = false; scrollTo(0, 0); loadState().catch(() => {}); }
  else if (m.type === 'refresh') { if (!S.live || S.liveDone) loadState().catch(() => {}); }
}

/* ---------- live game ---------- */
const meIn = live => S.me && !(live.slots || []).some(s => (s.d && s.d.id === S.me.id) || (s.v && s.v.id === S.me.id));
function startLive(live) {
  clearT(); if (live.trains) TR = live.trains; S.live = live; S.liveDone = false;
  $('v-home').hidden = true; $('v-live').hidden = false; scrollTo(0, 0);
  $('lvTitle').innerHTML = `<img src="logos/${esc(live.game)}.svg" alt="" width="36" height="36" style="vertical-align:middle;margin-right:8px">` + esc(t(live.game)) + (live.test ? ` <span class="tag">${esc(t('test'))}</span>` : '');
  ['quiz', 'dig', 'crates', 'wheel'].forEach(g => $('g-' + g).hidden = g !== (live.game === 'draw' ? 'wheel' : live.game));
  $('steps').hidden = !(live.game === 'quiz' || live.game === 'dig');
  $('lvMsg').textContent = S.me ? t('starting') : t('spectate'); $('lvTop').innerHTML = ''; $('lvCars').innerHTML = '';
}
function steps(cur) { $('steps').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="${i < cur ? 'done' : i === cur ? 'now' : ''}">${day(i)}</div>`).join(''); }
function topList(top, title) { $('lvTop').innerHTML = `<div class="mu">${esc(title)}</div>` + top.map((x, i) => `<p class="${S.me && x.id === S.me.id ? 'me' : ''}"><span><b style="color:var(--y)">${i + 1}</b> ${av(x)}${nm(x)} ${x.seat ? `<small class="mu">${esc(seatL(x.seat))}</small>` : ''}</span><span>${(x.ms / 1000).toFixed(3)} s</span></p>`).join(''); }

// quiz
function quizRound(m) {
  if (!S.live) return; clearT(); S.live.round = m.r; steps(m.r);
  const can = meIn(S.live), li = L === 'it' ? 'it' : 'en';
  $('qInfo').textContent = t('qInfo', { n: m.r + 1, d: day(m.r) }); if (m.retry) $('qInfo').textContent += (L === 'it' ? ' · nuova domanda: mancano ' : ' · new question: ') + m.need + (L === 'it' ? ' posti' : ' seat(s) left'); $('qCat').textContent = (t('cat') || {})[m.cat] || m.cat; $('qText').textContent = m.text[li] || m.text.en;
  const qi = $('qImg'); qi.onerror = () => { qi.hidden = true; }; if (m.img) { qi.src = m.img; qi.hidden = false; } else { qi.hidden = true; qi.removeAttribute('src'); }
  $('lvMsg').textContent = !S.me ? t('spectate') : can ? '' : t('already'); $('lvTop').innerHTML = '';
  $('qAns').innerHTML = m.opts.map((o, i) => `<button data-i="${i}" ${can ? '' : 'disabled'}><i>${'ABCD'[i]}</i>${esc(o[li === 'it' ? 1 : 0])}</button>`).join('');
  const t0 = performance.now(); let sent = false;
  $('qAns').onclick = e => { const b = e.target.closest('button'); if (!b || sent || !can) return; sent = true; const ms = Math.round(performance.now() - t0);
    wsSend({ type: 'ans', r: m.r, a: +b.dataset.i, ms }); b.classList.add('pick'); [...$('qAns').children].forEach(x => x.disabled = true); $('lvMsg').textContent = t('answered', { s: (ms / 1000).toFixed(2) }); S.myAns = +b.dataset.i; };
  S.myAns = null;
  const tick = () => { const left = Math.max(0, m.dur - (performance.now() - t0)); $('qTime').textContent = '0:' + String(Math.ceil(left / 1000)).padStart(2, '0'); $('qBar').style.width = (left / m.dur * 100) + '%';
    if (left <= 0) { [...$('qAns').children].forEach(x => x.disabled = true); if (can && !sent) $('lvMsg').textContent = t('noAns'); return; } S.raf = requestAnimationFrame(tick); };
  tick();
}
function quizRes(m) {
  if (!S.live) return; cancelAnimationFrame(S.raf); S.live = { ...S.live, slots: m.live.slots };
  [...$('qAns').children].forEach((b, i) => { b.disabled = true; if (i === m.correct) b.classList.add('ok'); else if (S.myAns === i) b.classList.add('ko'); });
  topList(m.top, t('live') + ' · ' + t('answers', { n: m.answers }));
  const mi = S.me ? m.top.findIndex(x => x.id === S.me.id) : -1;
  if (mi >= 0 && m.top[mi].seat) $('lvMsg').textContent = t('seat', { s: seatL(m.top[mi].seat, m.r) });
  else if (S.myAns != null && S.myAns !== m.correct) $('lvMsg').textContent = t('wrong');
  else if (S.myAns === m.correct) $('lvMsg').textContent = t('notTop');
}

function vipRes(m) {
  if (!S.live) return; clearT(); S.live = { ...S.live, slots: m.live.slots }; $('steps').hidden = true;
  $('qInfo').textContent = ''; $('qTime').textContent = ''; $('qAns').innerHTML = ''; $('qText').textContent = t('vipTitle'); $('qCat').textContent = ''; $('qImg').hidden = true; $('qBar').style.width = '0';
  $('lvTop').innerHTML = `<div class="mu">${esc(t('vipTitle'))}</div>` + m.top.map((x, i) => `<p class="${S.me && x.id === S.me.id ? 'me' : ''}"><span><b style="color:var(--y)">${i + 1}</b> ${av(x)}${nm(x)} <small class="mu">${esc(seatL(x.seat, x.day))}</small></span><span>${x.n ? x.n + '✓ · ' + (x.ms / 1000).toFixed(2) + ' s' : '—'}</span></p>`).join('');
  const mi = S.me ? m.top.find(x => x.id === S.me.id) : null;
  $('lvMsg').textContent = !S.me ? t('spectate') : mi ? t('seat', { s: seatL(mi.seat, mi.day) }) : meIn(S.live) ? t('notTop') : '';
}

// dig site
const TAGPOS=[[6,24],[58,20],[4,58],[60,56],[30,12]];
function addTag(p,k){const e=document.createElement('span');e.className='tag2';const [x,y]=TAGPOS[k%TAGPOS.length];e.style.left=x+'%';e.style.top=y+'%';
  let a;if(p.avatar||p.av){a=document.createElement('img');a.src=p.avatar||p.av;a.alt=''}else{a=document.createElement('i');a.textContent=(p.name||'?')[0]}
  const n=document.createElement('span');n.className='notranslate';n.textContent='[IVX] '+p.name;e.append(a,n);$('fTags').append(e)}
const despT=s=>{s=Math.max(0,s);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
function despLoop(t0){const el=performance.now()-t0;$('fDesp').textContent=t('desp',{t:despT(86399-Math.floor(el/1000))});if(el<6000)later(()=>despLoop(t0),250)}
function digRound(m) {
  if (!S.live) return; clearT(); S.live.round = m.r; steps(m.r);
  const btn = $('fBtn'), ring = $('fRing'), C = 263.9, can = meIn(S.live);
  btn.className = 'st-wait'; $('fTxt').style.color = ''; $('fNum').textContent = ''; ring.style.strokeDashoffset = C; $('fCnt').textContent = '…/' + P().win;
  $('fLbl').textContent = t('site', { o: m.owner ? m.owner.name : '?' }); $('lvTop').innerHTML = ''; $('fTags').replaceChildren(); $('fDesp').textContent = '';
  $('lvMsg').textContent = !S.me ? t('spectate') : can ? t('ffReady', { n: m.r + 1, d: day(m.r), o: m.owner ? m.owner.name : '?' }) : t('already');
  const tW = performance.now(); let state = 'wait', tGo = 0, sent = false;
  btn.onpointerdown = e => { e.preventDefault(); if (!can || sent) return;
    if (state === 'wait' || (state === 'go' && performance.now() - tGo < 100)) { sent = true; wsSend({ type: 'tap', r: m.r, early: true }); btn.className = 'st-idle'; $('fTxt').textContent = '✕'; $('fTxt').style.color = 'var(--red)'; $('lvMsg').textContent = t('ffEarly'); S.myMs = null; return; }
    if (state === 'go') { sent = true; const ms = Math.round(performance.now() - tGo); S.myMs = ms; wsSend({ type: 'tap', r: m.r, ms }); $('fTxt').textContent = t('ffSent', { s: (ms / 1000).toFixed(3) }); $('fTxt').style.color = 'var(--y)'; } };
  S.myMs = null;
  const tk = () => { if (state !== 'wait') return; const el = performance.now() - tW, r = Math.max(0, m.cd - el);
    if (!sent) { $('fNum').textContent = String(Math.ceil(r / 1000)).padStart(2, '0'); $('fTxt').textContent = t('ffDig', { s: (r / 1000).toFixed(1) }); } ring.style.strokeDashoffset = C * (1 - Math.min(1, el / m.cd));
    if (r > 0) S.raf = requestAnimationFrame(tk); };
  tk();
  const pool = (S.st ? S.st.players : []).filter(p => !S.me || p.id !== S.me.id).sort(() => Math.random() - .5).slice(0, 5);
  pool.forEach((p, k) => later(() => addTag(p, k), 250 + k * 520));
  later(() => { state = 'go'; tGo = performance.now(); despLoop(tGo); $('fNum').textContent = ''; ring.style.strokeDashoffset = 0; if (!sent) { btn.className = 'st-go'; $('fTxt').textContent = t('ffGo'); $('fTxt').style.color = 'var(--gr)'; } else if (btn.className !== 'st-idle') btn.className = 'st-go'; }, m.cd);
  later(() => { state = 'done'; }, m.cd + m.win);
}
function digRes(m) {
  if (!S.live) return; clearT(); S.live = { ...S.live, slots: m.live.slots };
  const btn = $('fBtn'); $('fCnt').textContent = Math.min(P().win, m.top.length) + '/' + P().win;
  topList(m.top, t('ffTimes'));
  const mi = S.me ? m.top.findIndex(x => x.id === S.me.id) : -1;
  if (mi >= 0 && m.top[mi].seat) { btn.className = 'st-done'; $('fRib').firstChild.textContent = t('congr'); $('fRibS').textContent = ''; $('fRew').textContent = seatL(m.top[mi].seat); $('fRewS').textContent = t('yourSeat') + ' · ' + day(m.r); $('lvMsg').textContent = t('seat', { s: seatL(m.top[mi].seat, m.r) }); }
  else if (S.myMs != null) { btn.className = 'st-full'; $('fRib').firstChild.textContent = t('taken'); $('fRibS').textContent = t('oneRew'); $('lvMsg').textContent = t('notTop'); }
  else { if (btn.className !== 'st-idle') btn.className = 'st-miss'; }
}

// crates
// test run: a short window in which players pick a crate
function cratePick(m) {
  if (!S.live) return; clearT(); S.cp = { total: m.total, taken: new Set(m.taken), until: m.until, mine: (S.me && m.by && m.by[S.me.id]) || null, open: true };
  $('scrBox').hidden = true; cratePaint();
  const tick = () => { const left = Math.max(0, Math.ceil((m.until - Date.now()) / 1000)); if (S.cp && S.cp.open) { S.cp.open = left > 0; if (!S.cp.open) cratePaint(); if (S.cp.open) $('lvMsg').textContent = !S.me ? t('loginToPick') : S.cp.mine ? t('youPicked', { n: S.cp.mine }) + ' · ' + (L === 'it' ? 'si apre tra ' : 'opens in ') + left + ' s' : (L === 'it' ? 'Scegli una cassa: ' : 'Pick a crate: ') + left + ' s'; } };
  tick(); S.cpT = setInterval(tick, 500);
}
function cratePaint() {
  const c = S.cp; if (!c) return;
  $('crates2').innerHTML = Array.from({ length: c.total }, (_, i) => { const n = i + 1; return `<button class="${c.mine === n ? 'mine' : c.taken.has(n) ? 'tk' : ''}" data-c="${n}" ${!S.me || c.mine || c.taken.has(n) || !c.open ? 'disabled' : ''} aria-label="Crate ${n}">${n}</button>`; }).join('');
}
$('crates2').onclick = async e => {
  const b = e.target.closest('button[data-c]'); if (!b || !S.cp || !S.cp.open) return; const n = +b.dataset.c;
  try { await api('api/crate', { method: 'POST', body: JSON.stringify({ n }) }); S.cp.mine = n; S.cp.taken.add(n); $('lvMsg').textContent = t('youPicked', { n }); }
  catch (err) { $('lvMsg').textContent = err.code === 'taken' ? t('crateTaken') : String(err.message); }
  cratePaint();
};
function crateRes(m) {
  if (S.cp) { S.cp.open = false; S.cp = null; } clearInterval(S.cpT);
  if (!S.live) return; S.live = { ...S.live, slots: m.live.slots };
  const n = Object.keys(m.picks).length, mine = S.me ? Object.entries(m.picks).find(([, p]) => p && p.id === S.me.id) : null;
  const total = Math.max(S.st ? S.st.crateCount : 0, ...Object.keys(m.picks).map(Number));
  const grid = rev => { $('crates2').innerHTML = Array.from({ length: total }, (_, i) => { const c = i + 1, pr = rev && m.crateOf[c]; let cl = mine && +mine[0] === c ? 'mine' : m.picks[c] ? 'tk' : ''; if (pr) cl += pr.r === 'd' ? ' wd' : ' wv'; return `<button class="${cl}" disabled aria-label="Crate ${c}">${c}</button>`; }).join(''); };
  grid(false);
  if (!mine) { $('lvMsg').textContent = S.me ? t('noCrate') : t('spectate'); grid(true); cars($('lvCars'), m.live.slots, null); return; }
  const pr = m.crateOf[mine[0]]; $('scrBox').hidden = false;
  $('scrPrize').textContent = pr ? roleL(pr.r) + ' · ' + slotL(pr.slot) : '✕';
  scratch(+mine[0], () => { grid(true); $('lvMsg').textContent = pr ? t('seat', { s: roleL(pr.r) + ' ' + slotL(pr.slot) }) : t('noLuck'); cars($('lvCars'), m.live.slots, null); });
}
function scratch(no, done) {
  const c = $('scr'), x = c.getContext('2d'); x.globalCompositeOperation = 'source-over';
  const g = x.createLinearGradient(0, 0, 220, 140); g.addColorStop(0, '#9aa6ae'); g.addColorStop(1, '#c3ccd2'); x.fillStyle = g; x.fillRect(0, 0, 220, 140);
  x.fillStyle = '#1b2226'; x.font = '22px "Black Ops One"'; x.textAlign = 'center'; x.fillText('#' + no, 110, 78); x.globalCompositeOperation = 'destination-out';
  let down = false, fin = false; const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 220 / r.width, (e.clientY - r.top) * 140 / r.height]; };
  const sc = e => { if (!down || fin) return; const [a, b] = pos(e); x.beginPath(); x.arc(a, b, 16, 0, 7); x.fill();
    const d = x.getImageData(0, 0, 220, 140).data; let cl = 0; for (let i = 3; i < d.length; i += 16) if (d[i] === 0) cl++; if (cl / (d.length / 16) > .55) { fin = true; x.clearRect(0, 0, 220, 140); done(); } };
  c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); sc(e); }; c.onpointermove = sc; c.onpointerup = () => down = false;
}

// wheel
const NS = 'http://www.w3.org/2000/svg', COLS = ['#56663f', '#3d4a54', '#8a6a26', '#a4432c']; let rot = 0;
function drawWheel(pool, taken) { const g = $('rot'); g.innerHTML = ''; const n = pool.length, R = 188;
  pool.forEach((p, i) => { const a0 = i * 360 / n * Math.PI / 180, a1 = (i + 1) * 360 / n * Math.PI / 180, pt = a => [200 + R * Math.sin(a), 200 - R * Math.cos(a)], [x0, y0] = pt(a0), [x1, y1] = pt(a1);
    const e = document.createElementNS(NS, 'path'); e.setAttribute('d', `M200 200L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}Z`); e.setAttribute('fill', taken.has(p.id) ? '#15191c' : COLS[i % 4]); e.setAttribute('stroke', '#111518'); g.append(e); }); }
function wheelRun(m) {
  if (!S.live) return; S.live = { ...S.live, slots: m.live.slots };
  const taken = new Set(), pool = m.pool; drawWheel(pool, taken); let k = 0; const g = $('rot');
  const next = () => { if (k >= m.picks.length) { cars($('lvCars'), m.live.slots, null); return; }
    const pk = m.picks[k], idx = pool.findIndex(p => p.id === pk.id), p = pool[idx], n = pool.length;
    $('lvMsg').textContent = t('spinning', { r: roleL(pk.r), d: slotL(pk.slot) });
    let target = -(idx + .5) * 360 / n; target += Math.ceil((rot - target) / 360) * 360 + 1080; rot = target; const dur = k ? 700 : 2400;
    g.style.transition = `transform ${dur}ms cubic-bezier(.15,.75,.2,1)`; g.style.transform = `rotate(${rot}deg)`;
    later(() => { taken.add(p.id); drawWheel(pool, taken); $('lvMsg').textContent = roleL(pk.r) + ' ' + slotL(pk.slot) + ': ' + p.name; k++; later(next, 250); }, dur + 100); };
  next();
}

function drawRun(m) {
  if (!S.live) return;
  const taken = new Set(), pool = m.pool, won = []; drawWheel(pool, taken); let k = 0; const g = $('rot');
  const list = () => { $('lvTop').innerHTML = `<div class="mu">${esc(t('drawWin'))} (${won.length}/${m.picks.length})</div>` + won.map((x, i) => `<p class="${S.me && x.id === S.me.id ? 'me' : ''}"><span><b style="color:var(--y)">${i + 1}</b> ${av(x)}${nm(x)}</span></p>`).join(''); };
  const next = () => { if (k >= m.picks.length) { $('lvMsg').textContent = t('done'); return; }
    const idx = pool.findIndex(p => p.id === m.picks[k]), p = pool[idx], n = pool.length;
    $('lvMsg').textContent = '…';
    let target = -(idx + .5) * 360 / n; target += Math.ceil((rot - target) / 360) * 360 + 1080; rot = target; const dur = k ? 800 : 2400;
    g.style.transition = `transform ${dur}ms cubic-bezier(.15,.75,.2,1)`; g.style.transform = `rotate(${rot}deg)`;
    later(() => { taken.add(p.id); drawWheel(pool, taken); won.push(p); $('lvMsg').textContent = p.name; list(); k++; later(next, 300); }, dur + 100); };
  if (!pool.length) { $('lvMsg').textContent = '—'; return; }
  next();
}

function doneLive(m) {
  if (m.live.trains && S.live) TR = m.live.trains; S.liveDone = true; if (!S.live) startLive(m.live);
  if (m.live.game === 'quiz' || m.live.game === 'dig') { later(() => { $('lvMsg').textContent = t('done'); $('lvTop').innerHTML = ''; cars($('lvCars'), m.live.slots, null); }, 4000); }
  later(() => { S.live = null; $('v-live').hidden = true; $('v-home').hidden = false; loadState().catch(() => {}); }, m.live.game === 'wheel' || m.live.game === 'draw' ? 60000 : 45000);
}

pickLang();
loadState().then(connect).catch(() => { connect(); });
}
