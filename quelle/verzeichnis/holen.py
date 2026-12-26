"""Holt die Geschäfte im Raum Zürich aus Overture Maps (öffentliche Daten) nach orte.json. Danach: node machen.js
Aufruf: python3 holen.py 2026-12-16.0 (Ausgabe von Overture). Braucht pyarrow, fsspec, aiohttp, requests."""
import json, re, sys
from concurrent.futures import ThreadPoolExecutor
import fsspec, pyarrow.parquet as pq, requests
BASIS = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
X0, X1, Y0, Y1 = 8.30, 8.95, 47.15, 47.62
def dateien(ausgabe):
    liste, mehr = [], {}
    while True:
        t = requests.get(BASIS, params={'list-type': '2', 'prefix': f'release/{ausgabe}/theme=places/type=place/', **mehr}, timeout=30).text
        liste += re.findall('<Key>([^<]+)', t)
        weiter = re.search('<NextContinuationToken>([^<]+)', t)
        if not weiter: return liste
        mehr = {'continuation-token': weiter[1]}
fs = fsspec.filesystem('https', client_kwargs={'trust_env': True})
def lesen(datei):
    p = pq.ParquetFile(fs.open(BASIS + datei, block_size=2**20, cache_type='readahead')); md = p.metadata
    spalten = {md.schema.column(i).path: i for i in range(md.num_columns)}
    def wert(g, n): return md.row_group(g).column(spalten['bbox.' + n]).statistics
    gruppen = [g for g in range(md.num_row_groups) if wert(g, 'xmin').min <= X1 and wert(g, 'xmax').max >= X0 and wert(g, 'ymin').min <= Y1 and wert(g, 'ymax').max >= Y0]
    out = []
    for r in p.read_row_groups(gruppen, columns=['names', 'taxonomy', 'confidence', 'operating_status', 'bbox', 'addresses']).to_pylist() if gruppen else []:
        b, art = r['bbox'], (r['taxonomy'] or {}).get('hierarchy')
        if X0 < b['xmin'] < X1 and Y0 < b['ymin'] < Y1 and r['names'] and art and r['operating_status'] != 'permanently_closed' and (r['confidence'] or 0) >= 0.35:
            out.append([r['names']['primary'], art, round(r['confidence'], 2), ((r['addresses'] or [{}])[0] or {}).get('locality') or ''])
    return out
with ThreadPoolExecutor(8) as e: orte = [o for l in e.map(lesen, dateien(sys.argv[1])) for o in l]
json.dump(orte, open('orte.json', 'w', encoding='utf-8'), ensure_ascii=False); print(len(orte), 'Orte')
