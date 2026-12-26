/* Neue Fassungen der App holen. Übernommen werden sie gleich nach dem Öffnen, solange noch nichts angetippt wurde, sonst sobald die App nicht sichtbar ist. */
if (navigator.serviceWorker) {
  const running = !!navigator.serviceWorker.controller; let fresh = false, touched = false;
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = true; }, { capture: true, once: true });
  const idle = () => !ui.busy && !ui.pre && !syncInfo.busy && !claudeBusy;
  const swap = () => {
    if (!fresh || (touched && document.visibilityState !== 'hidden')) return;
    if (idle()) location.reload(); else setTimeout(swap, 500);
  };
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { fresh = running; swap(); });
  document.addEventListener('visibilitychange', swap);
}
syncSoon(100);