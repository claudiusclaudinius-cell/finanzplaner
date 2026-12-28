"""Setzt Finanzplaner.html und den Ordner webapp aus den Teilen in diesem Ordner zusammen: python3 bauen.py"""
import base64, hashlib, json, pathlib
q = pathlib.Path(__file__).resolve().parent
lies = lambda n: (q / n).read_text(encoding='utf-8')
def schrift(name, datei, dicke):
    b = base64.b64encode((q / datei).read_bytes()).decode()
    return f'@font-face {{ font-family: "{name}"; font-weight: {dicke}; font-display: block; src: url(data:font/woff2;base64,{b}) format("woff2"); }}'
s = lies('rahmen.html')
for marke, text in {
    '/*SCHRIFTEN*/': schrift('Source Serif 4', 'source-serif-4-latin-500-normal.woff2', 500) + '\n' + schrift('Hanken Grotesk', 'hanken-grotesk-latin-wght-normal.woff2', '100 900'),
    '/*STIL*/': lies('stil.css'), '/*LOGIK*/': lies('logik.js'), '/*HAENDLER*/': lies('haendler.js').replace('/*VERZEICHNIS*/', lies('verzeichnis/zuerich.txt').strip()), '/*PERSONEN*/': lies('personen.js'), '/*PRUEFUNG*/': lies('pruefung.js'), '/*RUECKBLICK*/': lies('rueckblick.js'), '/*REISEN*/': lies('reisen.js'), '/*VERGLEICH*/': lies('vergleich.js'), '/*ANSICHT*/': lies('ansicht.js'),
}.items():
    assert s.count(marke) == 1, marke
    s = s.replace(marke, text)
# server.json: {"url": ..., "key": ...} des Abgleichs. Beides ist öffentlich, der Schutz kommt aus der Verschlüsselung.
server = json.loads(lies('server.json')) if (q / 'server.json').exists() else None
def fertig(kopf, sicherheit, start, abgleich):
    t = s
    for marke, text in {'<!--WEBAPP-->\n': kopf, "connect-src 'none'": sicherheit, '/*INSTALLIERT*/': start, '/*ABGLEICH*/\n': abgleich}.items():
        assert t.count(marke) == 1, marke
        t = t.replace(marke, text)
    return t
# 1. Einzelne Datei für den Computer: gar kein Netzzugriff
(q.parent / 'Finanzplaner.html').write_text(fertig('', "connect-src 'none'", '', ''), encoding='utf-8')
# 2. Web-App für iPhone, iPad und Computer: darf nur ihre eigenen Dateien laden, den Abgleich-Server und auf Wunsch die Claude-Schnittstelle erreichen
w = q.parent / 'webapp'
w.mkdir(exist_ok=True)
seite = fertig('''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="symbol-180.png">
<link rel="icon" href="symbol-180.png">
<meta name="theme-color" content="#395b64">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Finanzplaner">
''', f"connect-src {server['url'] if server else ''} https://api.anthropic.com/v1/messages; manifest-src 'self'; worker-src 'self'; img-src 'self'", lies('start.js'), lies('abgleich.js').replace('/*SERVER*/', json.dumps(server)) + lies('post.js').replace('/*SKRIPT*/', json.dumps(lies('mailskript.js'), ensure_ascii=False)) + lies('zuordnen.js'))
(w / 'index.html').write_text(seite, encoding='utf-8')
bilder = [(q / f'symbol-{n}.png').read_bytes() for n in (180, 512)]
for n, b in zip((180, 512), bilder): (w / f'symbol-{n}.png').write_bytes(b)
manifest = json.dumps({'id': './', 'name': 'Finanzplaner', 'short_name': 'Finanzplaner', 'lang': 'de-CH', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#395b64', 'theme_color': '#395b64',
    'icons': [{'src': 'symbol-180.png', 'sizes': '180x180', 'type': 'image/png'}, {'src': 'symbol-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}, {'src': 'symbol-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, ensure_ascii=False)
(w / 'manifest.webmanifest').write_text(manifest, encoding='utf-8')
version = hashlib.sha256(seite.encode() + manifest.encode() + b''.join(bilder)).hexdigest()[:12]
(w / 'sw.js').write_text(lies('webapp.js').replace('/*VERSION*/', version), encoding='utf-8')
