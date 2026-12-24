# Finanzplaner

Private Web-App: Kontoauszug importieren, Ausgaben kategorisieren, Budget und Jahresplanung.

- Die Daten bleiben im Browser des Geräts. Der freiwillige Abgleich zwischen Geräten verschlüsselt alles vor dem Senden (AES-256-GCM); der Server kann nichts davon lesen.
- In diesem Repository liegt nur Programmcode. Niemals Kontoauszüge oder Sicherungen hochladen.
- `quelle/` ist der Code. `python3 quelle/bauen.py` erzeugt `Finanzplaner.html` und `webapp/`. Die veröffentlichte App liegt im Zweig `gh-pages`.
