'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GAMES = { quiz: ['Quiz Rush', '7 domande: i 2 più veloci di ogni giorno sono Driver, i VIP alla fine per velocità'], dig: ['Dig Site', 'Tocca il regalo per primo, 7 giri'], crates: ['Supply Crates', 'Ogni giocatore sceglie una cassa durante la settimana'], wheel: ['Ruota', 'Estrazione automatica, nessuno deve giocare'] };
let tok = sessionStorage.getItem('at-admin') || '', data = null;
async function api(p, o = {}) { const r = await fetch(p, { ...o, headers: { 'content-type': 'application/json', 'x-admin': tok, ...(o.headers || {}) } }); if (r.status === 401) { showLogin(); throw new Error('401'); } const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; }
function showLogin() { $('loginBox').hidden = false; $('panel').hidden = true; }
$('go').onclick = async () => { $('err').textContent = ''; try { const r = await fetch('api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: $('pw').value }) }); if (!r.ok) throw 0; tok = (await r.json()).token; sessionStorage.setItem('at-admin', tok); load(); } catch (e) { $('err').textContent = 'Password sbagliata.'; } };
$('pw').onkeydown = e => { if (e.key === 'Enter') $('go').click(); };

async function load() { data = await api('api/admin/players'); $('loginBox').hidden = true; $('panel').hidden = false; render(); loadResults().catch(() => {}); }
function render() {
  const c = data.config;
  $('nextTxt').textContent = 'Nessun gioco parte da solo: scegli un gioco, poi avvialo subito o programmalo.';
  $('games').innerHTML = Object.entries(GAMES).map(([k, [n, ds]]) => `<button class="g" data-g="${k}" aria-pressed="${c.game === k}" ><img src="logos/${k}.svg" alt="" width="40" height="40" style="float:left;margin-right:10px"><b>${esc(n)}</b><span>${esc(ds)}</span></button>`).join('') + `<button class="g" data-g="none" aria-pressed="${!c.game}"><b>Nessuno</b><span>Gli utenti vedono «Nessun gioco disponibile»</span></button>`;
  renderEdit(); renderRun(); renderTrains();
  $('testBtn').disabled = !!data.live || !c.game;
  const f = $('filter').value.trim().toLowerCase();
  const onl = new Set(data.online || []);
  const ps = data.players.filter(p => !f || p.name.toLowerCase().includes(f));
  $('cnt').textContent = data.players.filter(p => p.active).length + ' attivi · ' + data.players.filter(p => onl.has(p.id)).length + ' online';
  $('rows').innerHTML = ps.map(p => `<div class="prow${p.active ? '' : ' off'}${onl.has(p.id) ? ' onl' : ''}" data-id="${esc(p.id)}">
    <div class="pn"><label title="Cambia avatar" style="cursor:pointer;flex:none">${p.avatar ? `<img class="av" src="${esc(p.avatar)}" alt="">` : `<span class="av0">${esc(p.name[0] || '?')}</span>`}<input type="file" accept="image/jpeg,image/png,image/webp" data-act="av" hidden></label>
      <input value="${esc(p.name)}" data-act="name" aria-label="Nome">${p.admin ? '<span class="star" title="Amministratore">★</span>' : ''}${onl.has(p.id) ? '<span class="dot" title="Online"></span>' : ''}</div>
    <div class="pb"><button class="gh" data-act="pin">Nuovo PIN</button><button class="gh" data-act="admin">${p.admin ? 'Togli admin' : 'Rendi admin'}</button><button class="gh" data-act="del">Elimina</button></div></div>`).join('');
}
// times: Last War server time is UTC-2 (no DST); the switch shows/enters them in the admin's own timezone instead
const SRV = 'Etc/GMT+2', MYTZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
let tzLocal = localStorage.getItem('at-tz') === 'local';
const tzName = () => tzLocal ? 'il tuo fuso (' + MYTZ + ')' : 'server time (UTC−2)';
// trains per day: how many and at what time (server time)
const trList = () => (data.config.trains && data.config.trains.length ? data.config.trains : ['12:00', '17:00']);
const DEFT = ['12:00', '17:00'];
function trInputs(n, vals) { $('trTimes').innerHTML = Array.from({ length: n }, (_, i) => `<input type="time" data-tr="${i}" value="${esc(vals[i] || DEFT[i])}" aria-label="Orario treno ${i + 1}" style="width:110px">`).join(''); }
function renderTrains() {
  if ($('trTimes').contains(document.activeElement) || document.activeElement === $('trN')) return;
  const tr = trList(); $('trN').value = String(tr.length); trInputs(tr.length, tr);
  $('trInfo').textContent = 'Ora: ' + tr.length + ' tren' + (tr.length === 1 ? 'o' : 'i') + ' al giorno (' + tr.join(', ') + ') → ' + 14 * tr.length + ' posti a settimana.';
}
$('trN').onchange = () => { const cur = [...$('trTimes').querySelectorAll('input')].map(i => i.value); trInputs(+$('trN').value, cur); };
$('trSave').onclick = async () => {
  const tr = [...$('trTimes').querySelectorAll('input')].map(i => i.value);
  if (tr.some(x => !/^\d{2}:\d{2}$/.test(x))) return alertMsg('Inserisci tutti gli orari.');
  try { data.config = await api('api/admin/config', { method: 'POST', body: JSON.stringify({ trains: tr }) }); renderTrains(); alertMsg('Treni salvati.'); } catch (e) { alertMsg('Errore nel salvataggio.'); }
};
const fmt = ms => new Date(ms).toLocaleString('it-IT', { timeZone: tzLocal ? undefined : SRV, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + (tzLocal ? '' : ' ST');
// "YYYY-MM-DDTHH:MM" typed by the admin (in the chosen zone) -> same format in server time
function toServerWhen(v) {
  if (!tzLocal) return v;
  const ms = new Date(v).getTime(); if (isNaN(ms)) return v;
  const d = new Date(ms - 2 * 36e5), z = n => String(n).padStart(2, '0');
  return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate()) + 'T' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes());
}
function renderRun() {
  const k = data.config.game, run = !!data.live;
  const nm = k ? GAMES[k][0] : '—';
  if (!$('runBox').firstChild) $('runBox').innerHTML = `<div class="row" style="align-items:center"><button data-now>Avvia ora</button><input type="datetime-local" data-when style="flex:1;min-width:190px" aria-label="Data e ora"><button class="gh" data-plan>Programma</button></div><div class="row" style="align-items:center;margin-top:6px"><span class="mu" data-tzl></span><button class="gh" data-tz></button></div>`;
  $('runBox').querySelector('[data-tzl]').textContent = 'Data e ora in: ' + tzName(); $('runBox').querySelector('[data-tz]').textContent = tzLocal ? 'Usa server time' : 'Usa il mio fuso';
  $('runBox').querySelector('[data-now]').disabled = run || !k; $('runBox').querySelector('[data-plan]').disabled = !k;
  $('runBox').querySelector('[data-now]').textContent = 'Avvia ora: ' + nm;
  $('runBox').querySelector('[data-plan]').textContent = 'Programma: ' + nm;
  $('schedList').innerHTML = (data.schedule || []).length ? '<b>Programmati</b>' + data.schedule.map(x => `<div class="row" style="align-items:center;margin-top:6px"><span style="flex:1">${esc(fmt(x.at))} — <b>${esc(GAMES[x.game][0])}</b> <span class="mu">· ${esc(GAMES[x.game][1])}</span></span><button class="gh" data-del="${esc(x.id)}">Annulla</button></div>`).join('') : '';
}
$('runBox').onclick = async e => {
  const row = $('runBox'), b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-tz')) { tzLocal = !tzLocal; localStorage.setItem('at-tz', tzLocal ? 'local' : 'server'); return renderRun(); }
  const k = data.config.game; if (!k) return alertMsg('Scegli prima un gioco.');
  try {
    if (b.hasAttribute('data-now')) {
      let force = false;
      if (data.weekDone) { if (!confirm('La prossima settimana ha già un risultato salvato. Avviare lo stesso e sostituirlo?')) return; force = true; }
      await api('api/admin/start', { method: 'POST', body: JSON.stringify({ game: k, force }) });
      alertMsg('Gioco avviato.'); await refreshData();
    } else if (b.hasAttribute('data-plan')) {
      const w = row.querySelector('[data-when]').value; if (!w) return alertMsg('Scegli data e ora.');
      await api('api/admin/schedule', { method: 'POST', body: JSON.stringify({ game: k, when: toServerWhen(w) }) });
      row.querySelector('[data-when]').value = ''; alertMsg('Gioco programmato.'); await refreshData();
    }
  } catch (er) { alertMsg(er.message === 'running' ? 'C’è già un gioco in corso.' : er.message === 'past' ? 'La data/ora deve essere nel futuro.' : er.message === 'format' ? 'Data/ora non valida: scegli data e ora complete.' : er.message === 'many' ? 'Troppi giochi programmati (max 30).' : 'Errore: ' + er.message); }
};
$('schedList').onclick = async e => { const b = e.target.closest('[data-del]'); if (!b) return; await api('api/admin/schedule/' + b.dataset.del, { method: 'DELETE' }); await refreshData(); };
setInterval(() => { if (data && !$('panel').hidden && !document.hidden && !(document.activeElement && document.activeElement.tagName === 'INPUT')) refreshData().catch(() => {}); }, 15000);
async function refreshData() { data = await api('api/admin/players'); render(); }
const PARAMS = { quiz: [['secs', 'Secondi per rispondere', 5, 30, 10], ['pause', 'Secondi di pausa tra le domande', 3, 15, 5]], dig: [['cd', 'Secondi di scavo (attesa prima del regalo)', 1, 10, 3], ['win', 'Secondi per toccare il regalo', 2, 10, 3], ['pause', 'Secondi di pausa tra i giri', 3, 15, 5]], crates: [], wheel: [] };
function renderEdit() {
  const c = data.config; if ($('edit').contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  $('edit').innerHTML = ['quiz', 'dig'].map(k => { const p = ((c.gcfg && c.gcfg[k]) || {}).p || {};
    return `<div class="card" data-k="${k}" style="margin-top:10px"><b>${esc(GAMES[k][0])}</b>
    ${PARAMS[k].map(([f, lab, lo, hi, df]) => `<label class="f" style="margin-top:8px;display:flex;gap:8px;align-items:center">${lab} <input type="number" data-f="${f}" min="${lo}" max="${hi}" value="${p[f] ?? df}" style="width:80px"> <span class="mu">(${lo}–${hi})</span></label>`).join('')}
    <div class="foot" style="position:static"><button class="gh" data-save="${k}">Salva tempi</button><button class="gh" data-reset="${k}">Ripristina predefiniti</button></div></div>`; }).join('') + '<p class="mu">Supply Crates e Ruota non hanno impostazioni. Giri (7) e posti (28) sono fissi.</p>';
}
$('edit').onclick = async e => {
  const b = e.target.closest('button'); if (!b || !(b.dataset.save || b.dataset.reset)) return;
  const kk = b.dataset.save || b.dataset.reset, box = b.closest('[data-k]'), body = { p: {} };
  if (b.dataset.save) box.querySelectorAll('[data-f]').forEach(i => { body.p[i.dataset.f] = i.value; });
  try { data.config = await api('api/admin/config', { method: 'POST', body: JSON.stringify({ gcfg: { [kk]: body } }) }); render(); alertMsg(b.dataset.save ? 'Tempi salvati.' : 'Tempi ripristinati.'); } catch (er) { alertMsg('Errore nel salvataggio.'); }
};
$('games').onclick = async e => { const b = e.target.closest('[data-g]'); if (!b) return; data.config = await api('api/admin/config', { method: 'POST', body: JSON.stringify({ game: b.dataset.g }) }); render(); };
$('testBtn').onclick = async () => { try { await api('api/admin/test', { method: 'POST', body: JSON.stringify({ game: data.config.game, fakes: $('testFake').checked }) }); alertMsg('Gioco di prova avviato: apri l’app per vederlo.'); } catch (e) { await refreshData().catch(() => {}); alertMsg('C’è già un gioco in corso' + (data.live ? ' (' + (((data.config.gcfg || {})[data.live.game] || {}).name || {}).it || GAMES[data.live.game][0] : '') + (data.live && data.live.test ? ', prova' : '') + (data.live ? ')' : '') + '. Premi «Ferma gioco in corso» se è rimasto bloccato.'); } };
$('drawGo').onclick = async () => { try { await api('api/admin/draw', { method: 'POST', body: JSON.stringify({ n: $('drawN').value, onlineOnly: $('drawOn').checked }) }); alertMsg('Estrazione avviata: apri l’app per vederla.'); } catch (er) { alertMsg(er.message === 'running' ? 'C’è già un gioco in corso.' : er.message === 'empty' ? 'Nessun giocatore disponibile (controlla il filtro online).' : er.message === 'n' ? 'Scegli un numero da 1 a 100.' : 'Errore: ' + er.message); } };
$('stopBtn').onclick = async () => { await api('api/admin/stop', { method: 'POST' }); alertMsg('Gioco fermato.'); };
function alertMsg(s) { $('nextTxt').textContent = s; setTimeout(render, 4000); }
$('add').onclick = async () => { const name = $('newName').value.trim(); if (!name) return; const r = await api('api/admin/players', { method: 'POST', body: JSON.stringify({ name }) }); $('newName').value = ''; await load(); if (r && r.pin) showPin(r.name, r.pin); };
$('filter').oninput = render;
$('rows').addEventListener('change', async e => {
  const tr = e.target.closest('.prow'), id = tr && tr.dataset.id; if (!id) return;
  if (e.target.dataset.act === 'name') { await api('api/admin/players/' + id, { method: 'PATCH', body: JSON.stringify({ name: e.target.value }) }); load(); }
  if (e.target.dataset.act === 'av' && e.target.files[0]) { const f = e.target.files[0]; if (f.size > 600e3) return alertMsg('Immagine troppo grande (max 600 KB).');
    await fetch('api/admin/avatar/' + id, { method: 'POST', headers: { 'content-type': f.type, 'x-admin': tok }, body: f }); load(); }
});
function showPin(name, pin) {
  const pm = $('pinMsg'); pm.hidden = false;
  pm.innerHTML = 'Nuovo PIN di <b>' + esc(name) + '</b> (visibile solo ora):<div style="font-size:40px;font-weight:900;letter-spacing:8px;margin:6px 0">' + esc(pin) + '</div><button class="gh" id="pinCopy">Copia messaggio</button>';
  $('pinCopy').onclick = async () => { try { await navigator.clipboard.writeText(name + ' — PIN: ' + pin); $('pinCopy').textContent = 'Copiato!'; } catch (e) {} };
  pm.scrollIntoView({ block: 'center' });
}
$('rows').addEventListener('click', async e => {
  const b = e.target.closest('button'), tr = e.target.closest('.prow'); if (!b || !tr) return; const id = tr.dataset.id, p = data.players.find(x => x.id === id);
  if (b.dataset.act === 'pin') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Sicuro? (disconnette)'; return; }
    const r = await api('api/admin/players/' + id, { method: 'PATCH', body: JSON.stringify({ newPin: true }) });
    const pm = $('pinMsg'), name = (r && r.name) || (p && p.name) || '', pin = r && r.pin;
    if (pin) showPin(name, pin);
  }
  if (b.dataset.act === 'admin') { try { await api('api/admin/players/' + id, { method: 'PATCH', body: JSON.stringify({ admin: !p.admin }) }); } catch (er) { alertMsg(er.message === 'last' ? 'Deve restare almeno un amministratore.' : 'Errore: ' + er.message); } }
  if (b.dataset.act === 'del') { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Sicuro?'; return; } await api('api/admin/players/' + id, { method: 'DELETE' }); }
  load();
});
// a logged-in admin player (e.g. Metal) enters without the password
async function autoLogin() {
  const pt = localStorage.getItem('at-token'); if (!pt) return showLogin();
  try { const r = await fetch('api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-token': pt }, body: '{}' }); if (!r.ok) return showLogin(); tok = (await r.json()).token; sessionStorage.setItem('at-admin', tok); load().catch(showLogin); } catch (e) { showLogin(); }
}
// results: dropdown of the saved weeks
const GN = { quiz: 'Quiz Rush', dig: 'Dig Site', crates: 'Supply Crates', wheel: 'Ruota' }, DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
let weeks = [];
async function loadResults() {
  const r = await api('api/admin/weeks'); weeks = r.weeks; const keep = $('resSel').value;
  $('resSel').innerHTML = '<option value="">Scegli una settimana…</option>' + weeks.map(w => `<option value="${esc(w.key)}">${esc(w.key)} · ${esc(GN[w.game] || w.game)}</option>`).join('');
  $('resSel').value = weeks.some(w => w.key === keep) ? keep : ''; showResult();
}
function showResult() {
  const w = weeks.find(x => x.key === $('resSel').value); $('resDel').hidden = !w; const trains = w ? (w.trains || ['12:00', '17:00']) : [];
  if (!w) { $('resOut').innerHTML = weeks.length ? '' : '<p class="mu">Nessun risultato salvato.</p>'; return; }
  const nm = x => x ? esc(x.name) : '<span class="mu">—</span>';
  $('resOut').innerHTML = `<p class="mu">${esc(GN[w.game] || w.game)} · giocato il ${esc(fmt(w.at))}</p><div class="scroll"><table><thead><tr><th>Giorno</th><th>Treno (server time)</th><th>Driver</th><th>VIP</th></tr></thead><tbody>` +
    w.slots.map((s, i) => `<tr><td>${DAYS[Math.floor(i / trains.length)]}</td><td>${esc(trains[i % trains.length])}</td><td>${nm(s.d)}</td><td>${nm(s.v)}</td></tr>`).join('') + '</tbody></table></div>';
}
$('resSel').onchange = () => showResult();
$('resDel').onclick = async () => { const k = $('resSel').value; if (!k || !confirm('Eliminare il risultato ' + k + '?')) return; await api('api/admin/weeks/' + encodeURIComponent(k), { method: 'DELETE' }); await loadResults(); };
if (tok) load().catch(autoLogin); else autoLogin();
}
