# Finanzplaner

Private Web-App: Kontoauszug importieren, Ausgaben kategorisieren, Budget und Jahresplanung.

- Die Daten bleiben im Browser des Geräts. Der freiwillige Abgleich zwischen Geräten verschlüsselt alles vor dem Senden (AES-256-GCM); der Server kann nichts davon lesen.
- Händler im Raum Zürich erkennt die App über ein mitgeliefertes Verzeichnis, abgeleitet aus öffentlichen Daten von Overture Maps ([Herkunft und Lizenz](quelle/verzeichnis/LIZENZ.md)). Der Vergleich läuft nur auf dem Gerät.
- TWINT und Überweisungen an Personen kommen in «Privat & TWINT», Rückzahlungen werden dort abgezogen. Personen lassen sich einmal einer Kategorie zuordnen oder in Prozent auf mehrere aufteilen. Das läuft nur auf dem Gerät.
- Freiwillig: Händler, die die App nicht kennt, ordnet Claude über die Anthropic-Schnittstelle zu. Gesendet werden nur Händlername und Namen der Ausgabenkategorien, ohne Betrag und Datum. Zahlungen an Personen bleiben, soweit erkennbar, auf dem Gerät. Der API-Schlüssel wird in der App eingegeben und liegt nur auf dem Gerät.
- Freiwillig: Buchungen aus den Benachrichtigungsmails von Raiffeisen. Ein Google Apps Script ([mailskript.js](quelle/mailskript.js)) im eigenen Google-Konto entfernt Konto, Saldo, Karte und Telefonnummern, verschlüsselt den Rest und legt ihn in ein Postfach auf dem Abgleich-Server ([post.sql](quelle/post.sql)). Nur die App kann sie lesen, danach werden sie dort gelöscht. Der Kontoauszug bestätigt diese Buchungen, nichts zählt doppelt.
- In diesem Repository liegt nur Programmcode. Niemals Kontoauszüge oder Sicherungen hochladen.
- `quelle/` ist der Code. `python3 quelle/bauen.py` erzeugt `Finanzplaner.html` und `webapp/`. Die veröffentlichte App liegt im Zweig `gh-pages`.
