/* Neue Fassungen der App holen und erst übernehmen, wenn sie gerade nicht sichtbar ist */
if (navigator.serviceWorker) {
  const running = !!navigator.serviceWorker.controller; let fresh = false;
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { fresh = running; });
  document.addEventListener('visibilitychange', () => { if (fresh && document.visibilityState === 'hidden' && !ui.busy && !ui.pre && !syncInfo.busy) location.reload(); });
}
syncSoon(100);