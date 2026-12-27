require('./lib')({reducedMotion:'reduce'},async T=>{const {p,A,k,w,body,S,file,nav}=T;
// Import
await file('import','odd.csv');let t=await body();A(/nicht automatisch erkannt/.test(t));for(const [c,v] of [['date','0'],['text','1'],['amount','2']]){await k('col-'+c).selectOption(v);await w(30)}A(/1 Buchung speichern/.test(await body()));await k('pre-aus').click();
await file('import','old.csv');t=await body();A(/02.11.2026 bis 25.11.2026/.test(t)&&/CHF\s5'400.00/.test(t)&&/CHF\s94.90/.test(t)&&/4 neue Buchungen/.test(t),t);await w();A(/Gespeichert: 4/.test(await body()));
await file('import','old.csv');A(/Nichts Neues/.test(await body()));A(await k('take').isDisabled());await k('pre-aus').click();
await file('import','new.csv');t=await body();A(/Müller/.test(t)&&/Nicht lesbare/.test(t)&&/1'550.80/.test(t));await k('take').click();await w();A.equal(await p.locator('#app img').count(),0);
await file('import','abad.xml');A(/ergeben nicht den/.test(await body()));await k('pre-aus').click();
await file('import','a2009.xml');A(/Der Schlusssaldo stimmt/.test(await body()));await w();A.equal(await S(()=>S.tx.length),9);
await file('import','s0.png');A(/kein Kontoauszug/.test(await body()));
// falsches Format: Fehler neben dem Knopf
require('fs').writeFileSync('x.zip','a');await file('import','x.zip');A(/ZIP-Datei zuerst/.test(await k('st-import').innerText()));
// Budget: Fehler, Fokus, Komma
await S(()=>go({tab:'monat',scope:'monat',month:'2026-12'}));await k('h-m-fix').click();await w();await k('h-m-wohnen').click();await w();await k('b-wohnen').fill('abc');await p.keyboard.press('Tab');await w();
A.equal(await k('b-wohnen').getAttribute('aria-invalid'),'true');A.equal(await S(()=>document.activeElement.dataset.k),'b-wohnen');A.equal(await k('b-wohnen').inputValue(),'abc');
await k('b-wohnen').fill('1400,50');await p.keyboard.press('Tab');await w();A.equal(await S(()=>S.cats.find(c=>c.id=='wohnen').b),140050);A.equal(await k('b-wohnen').inputValue(),"1'400.50");A.equal(await k('st-b-wohnen').innerText(),'Gespeichert');A.equal(await k('b-wohnen').getAttribute('aria-invalid'),null);
A(/CHF\s100 über Budget/.test(await body()));A.equal(await k('card-m-wohnen').locator('.track.over').count(),1);await w(3100);A.equal(await k('st-b-wohnen').innerText(),'');
// Buchungen: Suche, Regel, Filter bleibt sichtbar
await S(()=>go({tab:'buchungen',cat:'offen',span:'monat',month:'2026-11'}));await w();const id=await S(()=>S.tx.find(t=>/Kiosk/.test(t.t)).id);await k('h-t-'+id).click();await w();await k(`tc-${id}-g:person`).click();await k(`tc-${id}-freizeit`).click();await w();A.equal(await k('askw').inputValue(),'Kiosk Muster');A(/Eine weitere passt/.test(await body()));
await k('askw').fill('k');await k('regel').click();await w();A(/mindestens zwei Zeichen/.test(await body()));await k('askw').fill('kiosk');await k('regel').click();await w();A(/Regel gespeichert/.test(await body()));A.equal(await S(()=>S.tx.filter(t=>catOf(S,t).id=='freizeit').length),2);
await k('fc-').click();await k('q').click();await p.keyboard.type('miGros');A.equal(await k('q').inputValue(),'miGros');await w();A.equal(await p.locator('main .group > .card').count(),2);await k('q').fill('');
await k('sort').click();await w();await k('sort-gross').click();await w();A(/Lohn/.test(await p.locator('main .group > .card').first().innerText()));
await k('sort').click();await p.keyboard.press('Escape');await w();A.equal(await S(()=>ui.pop+document.activeElement.dataset.k),'sort');
await k('span-alle').click();await w();A(/9 Buchungen/.test(await body()));A.equal(await k('period').count(),0);
// Menü
await S(()=>go({tab:'monat',scope:'alle'}));await nav('monat');A(/Monat für Monat/.test(await body()));A.equal(await S(()=>document.querySelector('.drawer').inert),true);
await nav('einstellungen');const [d]=await Promise.all([p.waitForEvent('download'),k('sich').click()]);await d.saveAs('bak3.json');await w();A(/In den Downloads/.test(await body()));
const all=()=>S(()=>JSON.stringify([S.tx.map(t=>[t.d,t.t,t.a,t.c,t.i]),S.cats,S.rules,Object.values(S.plans).map(q=>q.items.length)]));const was=await all();
await k('cat-add').click();await w();A(/Bitte einen Namen/.test(await body()));await k('cat-neu').fill('Haustier');await k('cat-add').click();await w();A(await S(()=>S.cats.some(c=>c.n=='Haustier'&&c.k=='aus')));A.equal(await k('cat-neu').inputValue(),'');
await k('weg').click();await w();await k('weg-ja').click();await w();A.equal(await S(()=>localStorage.length),0);await nav('einstellungen');await file('laden','bak3.json');A(/Geladen: 9/.test(await body()));A.equal(await all(),was);
await file('laden','bak1.json');A(/ersetzt alles/.test(await body()));await k('laden-nein').click();A.equal(await all(),was);await file('laden','odd.csv');A(/keine gültige Sicherung/.test(await body()));
const im=await S(()=>S.imports[0].id);await k('h-im-'+im).click();await w();await k('undo-'+im).click();await w();await k(`undo-${im}-ja`).click();await w();A.equal(await S(()=>S.tx.length),5);
// kaputter Speicher
await S(()=>localStorage.setItem(KEY,'{x'));await p.reload();A(/nicht gelesen/.test(await body()));A.equal(await S(()=>localStorage.getItem(KEY)),'{x');
}).then(()=>console.log('n1 OK'),e=>{console.error(e);process.exit(1)});
