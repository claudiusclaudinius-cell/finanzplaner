/* ---------- Buchungen aus Bankmails ----------
   Ein kleines Skript im eigenen Google-Konto verschlüsselt neue Bankmails und legt sie in ein Postfach auf dem Abgleich-Server. Die App holt sie, entschlüsselt sie hier und leert das Postfach.
   Die Schlüssel des Skripts sind aus dem Abgleich-Passwort abgeleitet. Das Passwort lässt sich daraus nicht zurückrechnen, und die Schlüssel öffnen nur die Mails, nicht den Abgleich. */
const SCRIPT = /*SKRIPT*/;
let postInfo = { open: null, seen: '', bad: [], err: '' };
async function postKeys(pw) {
  const enc = new TextEncoder(), root = await crypto.subtle.importKey('raw', enc.encode(pw), 'HKDF', false, ['deriveBits']);
  const bits = async (info, n) => hex(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('finanzplaner-post-1'), info: enc.encode(info) }, root, n));
  return { box: await bits('kennung', 128), write: await bits('zugriff', 256), data: await bits('daten', 256), mac: await bits('pruefung', 256) };
}
async function openMail(k, { id, data }) {
  const enc = new TextEncoder(), raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), hmacKey = (h, use) => crypto.subtle.importKey('raw', Uint8Array.from(h.match(/../g), x => parseInt(x, 16)), { name: 'HMAC', hash: 'SHA-256' }, false, [use]);
  const [nonce, ct, tag] = data.split('.');
  if (!await crypto.subtle.verify('HMAC', await hmacKey(k.mac, 'verify'), raw(tag), enc.encode(`${id}.${nonce}.${ct}`))) throw new Error('Prüfsumme falsch');
  const out = raw(ct), key = await hmacKey(k.data, 'sign');
  for (let i = 0; i < out.length; i += 32) { const s = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(nonce + '|' + i / 32))); for (let j = 0; j < 32 && i + j < out.length; j++) out[i + j] ^= s[j]; }
  return JSON.parse(new TextDecoder().decode(out));
}
/* Das Skript ersetzt Telefonnummern durch Kürzel. Steht eine Nummer im Kontoauszug, rechnet die App ihr Kürzel nach und setzt die Nummer in Mails und Regeln ein. So bleibt es dieselbe Person, und ihre Zuordnung gilt weiter. */
const TEL = /tel-[0-9a-f]{12}/gi, telCodes = new Map();
async function telMap(pw, texts) {
  const out = new Map(), all = [...S.tx.map(t => t.t), ...S.rules.map(r => r.w)]; if (![...texts, ...all].some(t => /tel-[0-9a-f]{12}/i.test(t))) return out;
  const enc = new TextEncoder(), k = await postKeys(pw), key = await crypto.subtle.importKey('raw', Uint8Array.from(k.mac.match(/../g), x => parseInt(x, 16)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  for (const p of new Set(all.flatMap(t => t.match(/(?<!\d)(?:\+|00)[1-9]\d?(?: ?\d){8,11}(?!\d)/g) || []))) {
    const id = k.box + p; if (!telCodes.has(id)) telCodes.set(id, 'tel-' + hex(await crypto.subtle.sign('HMAC', key, enc.encode('tel|' + p.replace(/\D/g, '').replace(/^00/, '')))).slice(0, 12));
    out.set(telCodes.get(id), p);
  }
  return out;
}
function putTel(s, map) {
  let n = 0; const real = t => t.replace(TEL, c => { const p = map.get(c.toLowerCase()); if (p) n++; return p || c; });
  if (map.size) { for (const t of s.tx) if (fromMail(t)) t.t = real(t.t); for (const r of s.rules) r.w = real(r.w); }
  if (n) { const seen = new Set(); s.rules = s.rules.filter(r => !seen.has(ruleKey(r)) && seen.add(ruleKey(r))); }
  return n;
}
const postDone = async (ids, close = false) => { const k = await keysOf(syncCfg().pw); return rpc('post_done', { p_id: k.id, p_token: k.token, p_ids: ids, p_close: close }); };
/* Holen, speichern, abgleichen und erst dann auf dem Server löschen. Bricht es dazwischen ab, kommt dieselbe Mail nochmals und wird an ihrer Kennung erkannt. */
async function postRound() {
  const c = syncCfg(); if (!c) return;
  const k = await keysOf(c.pw), r = await rpc('post_get', { p_id: k.id, p_token: k.token }); if (!r) return;
  const pk = r.items.length ? await postKeys(c.pw) : null, good = [], bad = [];
  for (const x of r.items) {
    let mail; try { mail = await openMail(pk, x); } catch { bad.push({ id: x.id, t: '', s: 'Nicht lesbar', at: '' }); continue; }
    const t = readMail(mail.t); if (t) good.push({ ...t, m: x.id }); else bad.push({ id: x.id, t: String(mail.t || ''), s: String(mail.s || ''), at: String(mail.at || '') });
  }
  postInfo = { open: r.open, seen: r.seen || '', bad, err: '' };
  const map = await telMap(c.pw, good.map(t => t.t)); if (!good.length && !map.size) return;
  while (ui.busy && ui.busy.k !== 'sync-jetzt') await new Promise(f => setTimeout(f, 200));
  refresh(); if (!syncCfg() || demo || broken) return;
  const have = new Set(S.tx.map(t => t.m)), fresh = good.filter(t => !have.has(t.m));
  const none = !S.tx.length; S.tx.push(...fresh.map(mailTx));
  if (putTel(S, map) + fresh.length) {
    settleMail(S);
    if (!save()) { S = lastRaw ? checkState(JSON.parse(lastRaw)) : emptyState(); return; }
    if (none) jump(); render(); await syncRound();
  }
  const now = syncCfg(); if (!now || !same(flatten(S), now.base)) return;      // noch nicht auf dem Server: Mails liegen lassen
  const saved = new Set(S.tx.map(t => t.m)), ids = good.map(t => t.m).filter(m => saved.has(m));
  if (ids.length) await postDone(ids);
}
async function scriptText() {
  const k = await postKeys(syncCfg().pw);
  return Object.entries({ FACH: k.box, ZUGRIFF: k.write, DATEN: k.data, PRUEFUNG: k.mac, SERVER: SERVER.url, SERVERSCHLUESSEL: SERVER.key }).reduce((s, [n, v]) => s.replace(`%${n}%`, v), SCRIPT);
}
const postStale = () => postInfo.open && postInfo.seen && Date.now() - Date.parse(postInfo.seen) > 864e5;
/* Hinweis auf der Startseite, nur wenn etwas nicht läuft */
function showPost() {
  const k = postInfo.bad.length && !postStale() ? 'post-offen' : ''; go({ tab: 'einstellungen', open: k });
  const show = () => { const e = $k(k ? 'card-' + k : 'post'); if (!e) return; e.style.scrollMarginTop = 'calc(env(safe-area-inset-top) + 12px)'; e.scrollIntoView({ block: 'start' }); }; show(); setTimeout(show, 400);      // nochmals, wenn die Karte ganz offen ist
}
function postHint() {
  if (demo || ui.pre || !syncCfg() || !(postStale() || postInfo.bad.length)) return null;
  const n = postInfo.bad.length;
  return h('section', { class: 'list', 'data-k': 'post-hinweis', style: 'margin:0 0 24px' }, goCard('zu-post', 0, [h('span', { class: 'name' }, postStale() ? 'Keine Bankmails mehr' : 'Bankmails nicht erkannt'), h('br'), h('span', { class: 'side' }, postStale() ? 'Das Skript hat sich seit über einem Tag nicht gemeldet' : many(n, 'Mail', 'Mails') + ' ansehen oder weglassen')], showPost));
}
function postCard() {
  if (!SERVER || demo || broken || !window.isSecureContext) return null;
  const head = [h('h2', {}, 'Buchungen aus Bankmails'), h('p', {}, 'Neue Buchungen kommen von selbst aus den Benachrichtigungen von Raiffeisen. Ein Skript in deinem Google-Konto entfernt Telefonnummern, Konto, Karte und Saldo und verschlüsselt den Rest. Nur deine App kann ihn lesen. Der Kontoauszug dient danach zur Kontrolle, nichts zählt doppelt.')];
  if (!syncCfg()) return h('section', { 'data-k': 'post' }, head, h('p', { class: 'side' }, 'Richte zuerst oben den Abgleich ein.'));
  const when = d => new Date(d).toLocaleString('de-CH', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), { open, seen, bad, err } = postInfo;
  if (open === null) return h('section', { 'data-k': 'post' }, head, h('p', { class: 'side' }, err || 'Wird geprüft, sobald der Abgleich läuft.'));
  if (!open) return h('section', { 'data-k': 'post' }, head, h('div', { class: 'row' }, action('post-an', 'Einrichten', async () => {
    const c = syncCfg(), k = await keysOf(c.pw), p = await postKeys(c.pw), r = await rpc('post_open', { p_id: k.id, p_token: k.token, p_box: p.box, p_write: p.write });
    if (!r?.ok) throw new Error('Das Postfach konnte nicht eingerichtet werden. Bitte nochmals versuchen.');
    postInfo = { open: true, seen: '', bad: [], err: '' }; ui.open = 'post-skript'; return 'Eingerichtet';
  }, true)));
  const drop = async ids => { for (let i = 0; i < ids.length; i += 100) await postDone(ids.slice(i, i + 100)); postInfo.bad = postInfo.bad.filter(z => !ids.includes(z.id)); if (!postInfo.bad.length) ui.open = ''; return null; };
  const steps = ['Öffne am Computer ein privates Browserfenster und melde dich bei script.google.com mit dem Konto an, das die Bankmails erhält.', 'Wähle «Neues Projekt», lösche den vorhandenen Text und füge das kopierte Skript ein. Speichere es.', 'Wähle oben die Funktion «einrichten» und klicke auf «Ausführen».', 'Google fragt nach der Berechtigung und warnt, dass die App nicht überprüft ist. Das ist normal, weil es dein eigenes Skript ist. Klicke auf «Erweitert» und erlaube den Zugriff.', 'Nach etwa einer Minute steht hier, wann sich das Skript gemeldet hat.'];
  return h('section', { 'data-k': 'post' }, head,
    h('p', { 'data-k': 'post-stand', class: postStale() ? 'warn' : '' }, seen ? `Skript zuletzt gemeldet: ${when(seen)}` : 'Das Skript hat sich noch nicht gemeldet.'), err && h('p', { class: 'warn' }, err),
    h('div', { class: 'list' },
      fold('post-skript', 0, line('Skript einrichten', ''), () => [h('p', {}, 'Das Skript enthält Schlüssel für deine Bankmails. Füge es nur bei Google ein und nie in einen Chat.'),
        h('div', { class: 'row' }, action('post-copy', 'Skript kopieren', async () => { await navigator.clipboard.writeText(await scriptText()); return 'Kopiert'; }, true)), h('ol', { style: 'margin:14px 0 0;padding-left:20px;display:grid;gap:8px' }, steps.map(s => h('li', {}, s))),
        h('p', { class: 'side', style: 'margin-top:14px' }, 'Google erlaubt Skripten nur den ganzen Zugriff auf Gmail. Dieses Skript liest nur Mails von Raiffeisen und ändert nichts.')]),
      bad.length > 0 && fold('post-offen', 1, [line('Nicht erkannte Mails', String(bad.length)), h('span', { class: 'side' }, 'Ansehen oder weglassen')], () => [h('p', {}, 'Steht hier eine Buchung, kennt die App den Aufbau der Mail noch nicht. Sie bleibt verschlüsselt liegen, bis die App sie lesen kann. Alles andere kannst du weglassen.'),
        bad.length > 1 && h('div', { class: 'row' }, action('post-x-alle', 'Alle weglassen', () => drop(bad.map(x => x.id)))),
        ...bad.slice(0, 10).map(x => h('div', { style: 'margin-top:18px' }, h('h3', {}, x.s || 'Ohne Betreff'), x.at && h('p', { class: 'side' }, when(x.at)),
          h('div', { class: 'row', style: 'margin-top:10px' }, action('post-x-' + x.id, 'Weglassen', () => drop([x.id]))), h('p', { class: 'any side', style: 'white-space:pre-wrap;margin-top:12px' }, x.t.replace(/\n\s*\n+/g, '\n\n').trim()))), bad.length > 10 && h('p', { class: 'side' }, `und ${bad.length - 10} weitere`)]),
      fold('post-weg', 2, line('Übernahme beenden', ''), () => sure('post-aus', 'Beenden', 'Die App übernimmt dann keine Mails mehr. Noch nicht abgeholte werden auf dem Server gelöscht, deine Buchungen bleiben. Lösche danach auch das Skript bei Google.', 'Beenden', () => run('post-aus', async () => { await postDone([], true); postInfo = { open: false, seen: '', bad: [], err: '' }; ui.open = ''; })))));
}
