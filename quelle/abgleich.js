/* ---------- Abgleich zwischen Geräten ----------
   Alles wird auf dem Gerät verschlüsselt (AES-256-GCM). Der Server erhält nur eine Kennung, einen Zugriffsschlüssel und verschlüsselte Daten.
   Alle drei werden aus dem Passwort abgeleitet, das Passwort selbst verlässt das Gerät nie. */
const SERVER = /*SERVER*/;
const SYNC_KEY = 'finanzplaner-abgleich-v1', ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let syncInfo = { busy: null, err: '' }, syncTimer, joinWith = null;
const syncCfg = () => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)); } catch { return null; } };
const setCfg = c => c ? localStorage.setItem(SYNC_KEY, JSON.stringify(c)) : localStorage.removeItem(SYNC_KEY);

/* Passwort: 24 zufällige Zeichen (120 Bit) und ein Prüfzeichen gegen Tippfehler */
const checkChar = s => ALPHA[[...s].reduce((n, c) => (n * 33 + ALPHA.indexOf(c) + 1) % 1048573, 7) % 32];
function newPassword() { const s = [...crypto.getRandomValues(new Uint8Array(24))].map(b => ALPHA[b & 31]).join(''); return s + checkChar(s); }
const showPassword = s => s.match(/.{5}/g).join('-');
function readPassword(raw) {
  const s = raw.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return s.length === 25 && [...s].every(c => ALPHA.includes(c)) && checkChar(s.slice(0, 24)) === s[24] ? s : null;
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function keysOf(password) {
  const enc = new TextEncoder(), root = await crypto.subtle.importKey('raw', enc.encode(password), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const how = info => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('finanzplaner-abgleich-1'), info: enc.encode(info) });
  return { id: hex(await crypto.subtle.deriveBits(how('kennung'), root, 128)), token: hex(await crypto.subtle.deriveBits(how('zugriff'), root, 256)),
    key: await crypto.subtle.deriveKey(how('daten'), root, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function seal(k, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), plain = await pipe(new TextEncoder().encode(text), new CompressionStream('gzip'));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(k.id) }, k.key, plain)), all = new Uint8Array(12 + ct.length);
  all.set(iv); all.set(ct, 12);
  let s = ''; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768));
  return btoa(s);
}
async function unseal(k, data) {
  const all = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12), additionalData: new TextEncoder().encode(k.id) }, k.key, all.subarray(12));
  return new TextDecoder().decode(await pipe(plain, new DecompressionStream('gzip')));
}
async function rpc(name, args) {
  let r;
  try { r = await fetch(SERVER.url + '/rest/v1/rpc/finanzplaner_' + name, { method: 'POST', headers: { apikey: SERVER.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }); }
  catch { throw new Error('Keine Verbindung. Der Abgleich wird nachgeholt.'); }
  if (!r.ok) throw new Error('Der Server antwortet gerade nicht. Der Abgleich wird nachgeholt.');
  return r.json();
}

/* Daten in einzelne Einträge zerlegen, damit gleichzeitige Änderungen auf zwei Geräten zusammenfinden */
function flatten(s) {
  const m = new Map(), put = (k, v) => m.set(k, JSON.stringify(v));
  for (const { p, top, ...c } of s.cats) { put('c:' + c.id, c); if (top || p) put('o:' + c.id, top || p); }      // Zuordnung getrennt, damit sie ein Budget vom anderen Gerät nicht überschreibt
  for (const r of s.rules) put('r:' + ruleKey(r), r);
  for (const [k, w] of Object.entries(s.worth)) put('w:' + k, w);
  for (const x of s.imports) put('i:' + x.id, x);
  for (const t of s.tx) put('t:' + t.id, t);
  for (const { tx, ...t } of s.trips) { put('u:' + t.id, t); for (const [k, on] of Object.entries(tx)) put(`u:${t.id}:${k}`, on); }
  for (const [k, on] of Object.entries(s.home)) put('h:' + k, on);
  if (s.ref) put('z:ref', s.ref);
  if (s.begin) put('z:begin', s.begin);
  /* Was dem Vorjahr folgt, berechnet jedes Gerät selbst. So überschreibt eine Änderung am Vorjahr nie eine Anpassung vom anderen Gerät. */
  for (const [y, p] of Object.entries(s.plans)) {
    if (!p.base?.s) put(`p:${y}:start`, p.start); put(`p:${y}:goal`, p.goal); if (!p.base?.t) put(`p:${y}:tax`, p.tax); for (const i of p.items) if (!follows(i)) put(`p:${y}:item:${i.id}`, i);
    if (p.base) { put(`p:${y}:base`, 1); for (const id of p.gone) put(`p:${y}:gone:${id}`, 1); }
  }
  if (s.exam) {
    const { from, learn, exam, back, flow, items, log, ...rest } = s.exam;
    put('e:zeit', { from, learn, exam, back, ...(flow ? { flow } : {}) }); for (const [k, v] of Object.entries(rest)) put('e:' + k, v);
    for (const i of items) put('e:kosten:' + i.id, i); for (const [k, a] of Object.entries(log)) put('e:monat:' + k, a);
  }
  return m;
}
function unflatten(m) {
  const s = { v: DATA_V, tx: [], rules: [], imports: [], cats: [], plans: {}, worth: {}, trips: [], home: {} }, links = [], tops = [], list = { c: s.cats, r: s.rules, i: s.imports, t: s.tx };
  const e = { have: 0, rate: 0, pay: 0, own: true, items: [], log: {} };
  for (const [k, raw] of m) {
    const v = JSON.parse(raw);
    if (k[0] === 'e') { const [, what, id] = k.split(':'); if (what === 'zeit') Object.assign(e, v); else if (what === 'kosten') e.items.push(v); else if (what === 'monat') e.log[id] = v; else e[what] = v; continue; }
    if (k[0] === 'o') { tops.push([k.slice(2), v]); continue; }
    if (k[0] === 'z') { s[k.slice(2)] = v; continue; }
    if (k[0] === 'h') { s.home[k.slice(2)] = v; continue; }
    if (k[0] === 'u') { const [, id, ...tx] = k.split(':'); if (tx.length) links.push([id, tx.join(':'), v]); else s.trips.push({ ...v, tx: {} }); continue; }
    if (k[0] === 'w') { s.worth[k.slice(2)] = v; continue; }
    if (k[0] !== 'p') { list[k[0]].push(v); continue; }
    const [, y, what, ...id] = k.split(':'), p = s.plans[y] ||= { start: 0, goal: 0, tax: noTax(), items: [] };
    if (what === 'item') p.items.push(v); else if (what === 'gone') (p.gone ||= []).push(id.join(':')); else if (what === 'base') p.base = { s: !m.has(`p:${y}:start`), t: !m.has(`p:${y}:tax`) }; else p[what] = v;
  }
  for (const [id, tx, on] of links) { const t = s.trips.find(z => z.id === id); if (t) t.tx[tx] = on; }     // Zuordnungen einer gelöschten Reise fallen weg
  for (const [id, v] of tops) { const c = s.cats.find(z => z.id === id); if (c) Object.assign(c, v === true ? { top: true } : { p: v }); }
  if (e.from) s.exam = e;                                  // ohne Termine wurde der Sparplan auf einem Gerät gelöscht
  return s;
}
const marks = m => Object.fromEntries([...m].map(([k, v]) => [k, textHash(v)]));
const same = (m, base) => m.size === Object.keys(base).length && [...m].every(([k, v]) => base[k] === textHash(v));
/* Umstieg auf Fassung 9: Was dabei von selbst dazukam (Oberkategorien, der Name «Mobilität»), ist keine Änderung. Sonst würde ein später umsteigendes Gerät überschreiben, was das andere seither geändert hat. */
function baseFor9(base, mine) {
  const out = { ...base }, cats = [...mine].filter(([k]) => k.startsWith('c:')).map(([, v]) => JSON.parse(v)), old = mine.get('c:verkehr');
  if (old && textHash(JSON.stringify({ ...JSON.parse(old), n: 'Verkehr' })) === base['c:verkehr']) out['c:verkehr'] = textHash(old);
  for (const { id, top, p } of cleanTops(withTops(cats))) if (top || p) out['o:' + id] = textHash(JSON.stringify(top || p));
  return out;
}
/* Dasselbe für Fassung 10 und «Privat & TWINT» */
const baseFor10 = (base, mine) => mine.get('o:privat') === '"person"' ? { 'o:privat': textHash('"person"'), ...base } : base;
/* Dasselbe für Fassung 14: Beginn der Planung und der Sparstart, der dabei mitging. War «from» vorher ein früherer Monat, passt der alte Stand zur Marke. */
function baseFor14(base, mine) {
  const out = { 'z:begin': textHash(JSON.stringify(BEGIN)), ...base }, now = mine.get('e:zeit'), e = now && JSON.parse(now);
  if (e?.from === BEGIN) for (let i = 1; i <= 120; i++) if (textHash(JSON.stringify({ ...e, from: shiftMonth(BEGIN, -i) })) === base['e:zeit']) { out['e:zeit'] = textHash(now); break; }
  return out;
}
/* base = Stand beim letzten Abgleich. Eine Änderung gewinnt gegen eine Löschung. Ändern beide denselben Eintrag, gilt dieses Gerät, beim ersten Verbinden der Server. */
function merge(base, mine, theirs, first) {
  if (!first && same(mine, base)) return theirs;
  /* Beim Umstieg selbst ergänzte Kategorien sind keine Änderung: Budget oder Löschung vom anderen Gerät gilt. */
  if (!first) base = { ...marks(new Map(NEW_CATS.map(c => ['c:' + c.id, JSON.stringify(c)]))), ...base };
  /* Beim Verbinden kommen Startkategorien, die auf den anderen Geräten entfernt oder umgeordnet wurden, nicht zurück, ausser hier hängt etwas daran */
  const std = first ? flatten(emptyState()) : null, used = first && new Set([...mine].filter(([k]) => /^[tr]:|:item:/.test(k)).flatMap(([, v]) => { const x = JSON.parse(v); return [x.c, ...(x.s || []).map(z => z[0])]; }));
  const out = new Map();
  for (const [k, v] of mine) {
    if (first && !theirs.has(k) && std.get(k) === v && (k[0] === 'o' ? theirs.has('c:' + k.slice(2)) || !used.has(k.slice(2)) : k[0] === 'c' && !used.has(k.slice(2)))) continue;
    const w = theirs.get(k), b = base[k];
    if (v === w || w === undefined) { if (w !== undefined || b === undefined || textHash(v) !== b) out.set(k, v); }
    else if (first && k[0] === 't' && !JSON.parse(w).c && JSON.parse(v).c) out.set(k, v);          // hier von Hand zugeordnet, dort noch offen: nicht verlieren
    else out.set(k, first || (b !== undefined && textHash(v) === b) ? w : v);
  }
  for (const [k, w] of theirs) if (!mine.has(k) && (base[k] === undefined || textHash(w) !== base[k])) out.set(k, w);
  for (const v of [...out].filter(([k]) => k.includes(':item:')).map(x => JSON.parse(x[1]))) {     // Kategorie, die ein Planposten noch braucht, bleibt
    const k = 'c:' + v.c; if (!out.has(k)) out.set(k, mine.get(k) || theirs.get(k));
  }
  return out;
}
const readRemote = text => {
  const o = JSON.parse(text);
  if (o.v > DATA_V) throw new Error('Ein anderes Gerät nutzt eine neuere Fassung. Bitte die App hier neu laden.');
  return flatten(checkState(o));
};
function takeState(m) {
  S = checkState(unflatten(m)); settleMail(S); const raw = JSON.stringify(S); localStorage.setItem(KEY, raw); lastRaw = raw;
  if (ui.ask && !S.tx.some(t => t.id === ui.ask.id)) ui.ask = null;
}
/* Holen, zusammenführen, hochladen. Der Server nimmt nur an, was auf seinem neusten Stand aufbaut, sonst beginnt die Runde neu. */
async function syncRound() {
  let c = syncCfg(); if (!c) return;
  const k = await keysOf(c.pw);
  for (let i = 0; i < 6; i++) {
    if (refresh()) { c = syncCfg(); if (!c) return; render(); }
    const r = await rpc('get', { p_id: k.id, p_token: k.token, p_since: c.version });
    if (!r) { setCfg(null); throw new Error('Die Daten auf dem Server wurden gelöscht. Der Abgleich ist beendet, auf diesem Gerät ist alles noch da.'); }
    if (r.data) {
      const theirs = readRemote(await unseal(k, r.data));
      while (ui.busy && ui.busy.k !== 'sync-jetzt') await new Promise(f => setTimeout(f, 200));
      refresh(); if (!(c = syncCfg())) return;
      const mine = flatten(S); const old = c.v >= 10 ? c.base : c.v === 9 ? baseFor10(c.base, mine) : baseFor9(c.base, mine); takeState(merge(c.v >= 14 ? old : baseFor14(old, mine), mine, theirs)); c = { ...c, v: DATA_V, base: marks(theirs), version: r.version }; setCfg(c); render();
    }
    refresh(); const now = flatten(S);
    if (same(now, c.base)) { setCfg({ ...c, at: Date.now() }); return; }
    const p = await rpc('put', { p_id: k.id, p_token: k.token, p_base: c.version, p_data: await seal(k, JSON.stringify(unflatten(now))) });
    if (!syncCfg()) return;
    if (p.ok) { c = { ...c, v: DATA_V, base: marks(now), version: p.version, at: Date.now() }; setCfg(c); if (same(flatten(S), c.base)) return; }
  }
}
function syncNow() {
  if (syncInfo.busy) return syncInfo.busy;
  if (demo || broken || !syncCfg()) return Promise.resolve();
  return syncInfo.busy = (async () => {
    try { await (navigator.locks ? navigator.locks.request(SYNC_KEY, syncRound) : syncRound()); syncInfo.err = ''; }
    catch (e) { syncInfo.err = e.message; }
    if (!syncInfo.err) try { await postRound(); } catch (e) { postInfo.err = e.message; }
    syncInfo.busy = null; render();
  })();
}
function syncSoon(ms = 1200) { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, ms); }
afterSave = () => syncSoon();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncSoon(100); else if (syncCfg()) syncNow(); });
window.addEventListener('online', () => syncSoon(100));
setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000);

async function syncStart(step = tick) {
  const pw = newPassword(), k = await keysOf(pw), now = flatten(S), p = await rpc('put', { p_id: k.id, p_token: k.token, p_base: 0, p_data: await seal(k, JSON.stringify(unflatten(now))) });
  if (!p.ok) throw new Error('Der Abgleich konnte nicht eingerichtet werden. Bitte nochmals versuchen.');
  await step(1);
  setCfg({ pw, v: DATA_V, base: marks(now), version: p.version, at: Date.now() }); syncInfo.err = ''; ui.open = 'pw';
}
async function syncJoin(pw, step = tick) {
  const k = await keysOf(pw), r = await rpc('get', { p_id: k.id, p_token: k.token, p_since: 0 });
  if (!r) throw new Fail('pw-in', 'Zu diesem Passwort gibt es keine Daten', showPassword(pw));
  const theirs = readRemote(await unseal(k, r.data));
  await step(1);
  takeState(merge({}, flatten(S), theirs, true)); setCfg({ pw, v: DATA_V, base: marks(theirs), version: r.version, at: Date.now() });
  syncInfo.err = ''; joinWith = null; jump(); syncSoon(100);
}
function syncCard() {
  if (!SERVER || demo) return null;
  const c = syncCfg(), bad = ui.err?.k === 'pw-in';
  if (!window.isSecureContext || !crypto.subtle) return null;
  if (!c) return h('section', { 'data-k': 'sync' }, h('h2', {}, 'Mehrere Geräte'), h('p', {}, 'Halte Mac, iPad und iPhone automatisch auf dem gleichen Stand. Deine Daten werden auf dem Gerät verschlüsselt, der Server kann sie nicht lesen.'),
    syncInfo.err && h('p', { class: 'warn' }, syncInfo.err),
    joinWith ? h('div', { class: 'card pad', 'data-k': 'join' }, h('p', {}, 'Auf diesem Gerät sind schon Daten. Buchungen werden zusammengeführt. Bei Budgets und gleichen Einträgen gilt der Stand der anderen Geräte. Speichere vorher eine Sicherung, wenn du unsicher bist.'),
      h('div', { class: 'row' }, action('join-ok', 'Zusammenführen', step => syncJoin(joinWith, step).then(() => 'Verbunden'), true), plainBtn('join-no', 'Abbrechen', () => { joinWith = null; settle({}); })))
      : h('div', { class: 'list' }, h('div', { class: 'card pad', 'data-k': 'sync-neu' }, h('h3', {}, 'Erstes Gerät'), h('p', { class: 'side' }, 'Die App erstellt ein Passwort, das du auf den anderen Geräten eingibst.'), h('div', { class: 'row' }, action('sync-an', 'Abgleich einrichten', step => syncStart(step).then(() => 'Eingerichtet'), true, broken))),
        h('div', { class: 'card pad', 'data-k': 'sync-join' }, h('h3', {}, 'Weiteres Gerät'), h('label', { class: 'field' }, h('span', {}, 'Passwort vom ersten Gerät'), h('input', { 'data-k': 'pw-in', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', class: bad ? 'shake' + (ui.err.n % 2 + 1) : '', 'aria-invalid': bad ? 'true' : undefined }), status('pw-in')),
          h('div', { class: 'row' }, action('sync-join-go', 'Verbinden', async step => {
            const pw = readPassword($k('pw-in').value); if (!pw) throw new Fail('pw-in', 'Das Passwort ist unvollständig oder enthält einen Tippfehler');
            if (hasData(S)) { joinWith = pw; return null; }
            await syncJoin(pw, step); return 'Verbunden';
          }, false, broken)))));
  const when = c.at ? new Date(c.at).toLocaleString('de-CH', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  return h('section', { 'data-k': 'sync' }, h('h2', {}, 'Mehrere Geräte'), h('p', { 'data-k': 'sync-state' }, `Zuletzt abgeglichen: ${when}`), syncInfo.err && h('p', { class: 'warn', 'data-k': 'sync-err' }, syncInfo.err),
    h('div', { class: 'list' }, fold('pw', 0, line('Passwort für weitere Geräte', ''), () => [h('p', { class: 'any', 'data-k': 'pw-show', style: 'font-weight:600;letter-spacing:.04em;-webkit-user-select:all;user-select:all' }, showPassword(c.pw)),
      h('p', {}, 'Speichere es zum Beispiel in der App «Passwörter» und gib es niemandem weiter. Verlierst du alle Geräte und das Passwort, sind die Daten auf dem Server für immer verloren.'),
      h('div', { class: 'row' }, action('pw-copy', 'Kopieren', async () => { await navigator.clipboard.writeText(showPassword(c.pw)); return 'Kopiert'; }, true))]),
    fold('sync-weg', 1, line('Abgleich beenden', ''), () => [sure('sync-aus', 'Auf diesem Gerät beenden', 'Dieses Gerät gleicht sich nicht mehr ab. Die Daten bleiben hier und auf dem Server.', 'Beenden', () => { setCfg(null); settle({ open: '' }); }),
      sure('sync-del', 'Daten auf dem Server löschen', 'Die verschlüsselten Daten auf dem Server löschen? Der Abgleich endet auf allen Geräten, die Daten auf den Geräten bleiben.', 'Löschen', () => run('sync-del', async () => {
        const k = await keysOf(c.pw); await rpc('delete', { p_id: k.id, p_token: k.token }); setCfg(null); ui.open = '';
      }))])),
    h('div', { class: 'row' }, action('sync-jetzt', 'Jetzt abgleichen', async () => { await syncNow(); if (syncInfo.err) throw new Fail('sync-jetzt', syncInfo.err); return 'Abgeglichen'; })));
}
