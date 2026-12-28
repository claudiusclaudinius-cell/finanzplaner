/* Finanzplaner: Bankmails an die App weitergeben
   Dieses Skript läuft in deinem Google-Konto. Es sucht Mails von Raiffeisen, entfernt Konto, Saldo, Karte und Telefonnummern,
   verschlüsselt den Rest und legt ihn für deine App ab.
   Es ändert, löscht und versendet keine Mails. Lesen kann die abgelegten Mails nur deine App.
   Gib diesen Text niemandem weiter, er enthält deine Schlüssel. */
const ABSENDER = 'noreply@ebanking.raiffeisen.ch';
const FACH = '%FACH%', ZUGRIFF = '%ZUGRIFF%', DATEN = '%DATEN%', PRUEFUNG = '%PRUEFUNG%';
const SERVER = '%SERVER%', SERVERSCHLUESSEL = '%SERVERSCHLUESSEL%';

/* Einmal von Hand ausführen. Danach läuft «holen» von selbst alle 30 Minuten. */
function einrichten() {
  for (const t of ScriptApp.getProjectTriggers()) ScriptApp.deleteTrigger(t);
  PropertiesService.getScriptProperties().deleteAllProperties();
  ScriptApp.newTrigger('holen').timeBased().everyMinutes(30).create();
  holen();
}

function holen() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const store = PropertiesService.getScriptProperties(), now = Date.now(), last = Number(store.getProperty('zuletzt')) || 0;
    const days = Math.min(60, Math.ceil((now - last) / 864e5) + 3), done = JSON.parse(store.getProperty('gesendet') || '[]'), neu = [];
    for (const thread of GmailApp.search(`from:${ABSENDER} newer_than:${days}d`, 0, 200)) for (const mail of thread.getMessages()) {
      if (!mail.getFrom().toLowerCase().includes(ABSENDER) || now - mail.getDate().getTime() > days * 864e5 || done.includes(mail.getId())) continue;
      neu.push(mail);
    }
    neu.sort((a, b) => a.getDate() - b.getDate());
    let i = 0;
    do {                                                   // auch ohne neue Mails einmal melden, damit die App sieht, dass das Skript läuft
      const part = neu.slice(i, i + 50);
      if (!senden(part.map(packen))) return;
      done.push(...part.map(m => m.getId())); store.setProperty('gesendet', JSON.stringify(done.slice(-400)));
      i += 50;
    } while (i < neu.length);
    store.setProperty('zuletzt', String(now));
    console.log(neu.length + ' neue Mails abgelegt');
  } finally { lock.releaseLock(); }
}

function senden(items) {
  let r;
  try { r = UrlFetchApp.fetch(SERVER + '/rest/v1/rpc/finanzplaner_post_put', { method: 'post', contentType: 'application/json', headers: { apikey: SERVERSCHLUESSEL }, payload: JSON.stringify({ p_box: FACH, p_write: ZUGRIFF, p_items: items }), muteHttpExceptions: true }); }
  catch (e) { console.log('Keine Verbindung, nächster Versuch in 30 Minuten'); return false; }
  if (r.getResponseCode() !== 200) { console.log('Der Server antwortet nicht, nächster Versuch in 30 Minuten'); return false; }
  const o = JSON.parse(r.getContentText());
  if (o.full) { console.log('Das Postfach ist voll. Bitte die App öffnen.'); return false; }
  if (!o.ok) throw new Error('Die App hat dieses Postfach geschlossen. Lösche dieses Skript oder richte es in der App neu ein.');
  return true;
}

/* Nur der Teil mit der Buchung, ohne Anrede und Fusszeile */
function packen(mail) {
  const body = mail.getPlainBody(), a = body.indexOf('Auf Ihrem'), b = body.indexOf('Freundliche Gr', Math.max(a, 0));
  const id = hex(hmac(bytes('mail|' + mail.getId()), PRUEFUNG)).slice(0, 32);
  return { id, data: verschluesseln(id, JSON.stringify({ t: bereinigen(body.slice(Math.max(a, 0), b < 0 ? undefined : b)).slice(0, 4000), s: bereinigen(mail.getSubject()).slice(0, 200), at: mail.getDate().toISOString() })) };
}

/* Entfernt vor dem Verschlüsseln, was die App nicht braucht: Kontoname, Kontonummer, Saldo, Karte und alle langen Nummern.
   Telefonnummern werden zu einem Kürzel, zum Beispiel «Tel-3f9a…». Es ist für dieselbe Nummer immer gleich, damit die App eine Person bei TWINT wiedererkennt. */
function bereinigen(text) {
  return text.replace(/\r/g, '').replace(/\u00a0/g, ' ')
    .replace(/Auf Ihrem[\s\S]*?(?=\s(?:wurde|ist)\s+am\s)/, 'Auf Ihrem Konto')
    .replace(/^[ *]*Konto[ *]*:[\s\S]*?(?=^[ *]*Betrag[ *]*:)/m, '')
    .replace(/^.*(?:konto|iban|saldo)[^:\n]*:.*$/gim, '')
    .replace(/,?\s*(?:"[^"\n]*"|«[^»\n]*»|„[^“”\n]*[“”])(?:\s*-?\s*Nr\.?\s*[\dxX* ]*)?/g, '')
    .replace(/\b[A-Z]{2}\d{2} ?(?:[A-Z0-9]{4} ?){2,7}[A-Z0-9]{0,4}\b/g, '')
    .replace(/(?<![\w.])(?:(?:\+|00)[1-9]\d?(?: ?\(0\))?(?:[ \/.-]?\d){8,11}|0[1-9]\d(?:[ \/.-]?\d){7})(?!\d)/g, kuerzel)
    .replace(/Tel-[0-9a-f]{12}|\+?(?:\d(?:[\/-]?\d){7,}|\d(?:[ \/-]?\d){9,})(?!\.?\d)/g, x => x.startsWith('Tel-') ? x : '');
}
function kuerzel(nummer) {
  const n = nummer.replace('(0)', '').replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '41');
  return 'Tel-' + hex(hmac(bytes('tel|' + n), PRUEFUNG)).slice(0, 12);
}

/* Google bietet hier kein AES. Deshalb: Schlüsselstrom aus HMAC-SHA256 mit einmaliger Zufallskennung und Zähler, danach eine Prüfsumme über alles. */
function verschluesseln(id, text) {
  const nonce = Utilities.getUuid(), plain = bytes(text), out = [];
  for (let i = 0; i < plain.length; i += 32) {
    const stream = hmac(bytes(nonce + '|' + i / 32), DATEN);
    for (let j = 0; j < 32 && i + j < plain.length; j++) { const x = (plain[i + j] ^ stream[j]) & 255; out.push(x > 127 ? x - 256 : x); }
  }
  const data = nonce + '.' + Utilities.base64Encode(out);
  return data + '.' + Utilities.base64Encode(hmac(bytes(id + '.' + data), PRUEFUNG));
}
function hmac(value, key) { return Utilities.computeHmacSha256Signature(value, key.match(/../g).map(h => { const x = parseInt(h, 16); return x > 127 ? x - 256 : x; })); }
function bytes(s) { return Utilities.newBlob(s).getBytes(); }
function hex(b) { return b.map(x => (x & 255).toString(16).padStart(2, '0')).join(''); }
