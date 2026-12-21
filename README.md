# Hafen-Taxi ⚓

Ein kleines, direkt im Browser spielbares Hafen-Manövrier-Spiel. Sammle an einem Steg deine Gäste ein und bring sie sicher zum Zielanleger. Wähle zu Beginn eine von drei Schwierigkeitsstufen mit jeweils 20 Leveln. Bojen und Felsen bilden zunehmend engere Fahrwege; die Kollision berücksichtigt die gedrehte gesamte Bootsform. Spätere Routen führen mit Zwischenstopp von A über B nach C. Kurven hinterlassen animierte, verwirbelte Antriebswellen. Levelwechsel werden von einer diagonalen Wasserwelle begleitet. Ab Level 4 kommt ein größeres, trägeres und schnelleres Boot, ab Level 5 eine Kanone und ab Level 8 ein eigenes Torpedoboot mit Gegnern dazu. Gegner feuern später nach einer sichtbaren Zielwarnung. Das Boot sinkt nach zwei Treffern. Soundeffekte und eine generierte Hintergrundmelodie lassen sich getrennt ein- und ausschalten.

## Lokal spielen

Voraussetzung: Node.js 20. Wenn du das Spiel nur statisch ansehen möchtest, kannst du `public/index.html` direkt im Browser öffnen. Für die Worker-Entwicklung:

```sh
npm install
npm run dev
```

Wrangler zeigt die lokale URL an (normalerweise `http://localhost:8787`).

## Steuerung

- **W / ↑:** vorwärts
- **S / ↓:** rückwärts
- **A / ←, D / →:** lenken
- **Leertaste halten:** begrenzten Turbo zünden (Tank wird pro Level aufgefüllt)
- **E:** am Steg ein- oder aussteigen
- **J / L:** Waffenrichtung links/rechts ausrichten
- **Enter halten/lösen:** Kanonenkugel laden und mit der gehaltenen Zeit die Schusskraft bestimmen (ab Level 5)
- **1 / 2:** Kanone bzw. Torpedo wählen (Torpedos ab Level 8, Richtung vorher ausrichten)
- **Esc** oder die Pause-Schaltfläche: pausieren
- **Ton-Schaltfläche:** 8-Bit-Soundeffekte an/aus
- **Musik-Schaltfläche:** synthetische Hintergrundmusik an/aus (standardmäßig aus)
- **Vollbild-Schaltfläche:** Spielfläche bildschirmfüllend öffnen und wieder schließen

Fahre langsam zum markierten Steg. `E` startet eine einsekündige Ein- oder Aussteigesequenz. Auf Handy und Tablet lenkt der virtuelle Joystick links das Boot und regelt mit oben/unten Vorwärts- und Rückwärtsfahrt. Rechts liegen Turbo, Anlegen, Zielrichtung, Waffenwahl und Feuer. Die Kanone wird durch Halten geladen; Torpedos fliegen mit einem Druck in die eingestellte Richtung. Gegner markieren vor ihrem Schuss sichtbar das Ziel. Das Boot hält zwei Treffer aus.

## Cloudflare Workers veröffentlichen

Das Projekt nutzt Cloudflare Workers Static Assets. Wrangler lädt den Inhalt von `public/` zusammen mit dem Worker in `src/worker.js` hoch. Die Worker-Konfiguration liegt in `wrangler.jsonc`.

```sh
npm install
npm run check
npm run deploy
```

Beim ersten Deploy öffnet Wrangler gegebenenfalls den Cloudflare-Login im Browser. Danach wird die Worker-URL in der Wrangler-Ausgabe angezeigt.

Alternativ ist unter **Actions → Deploy Cloudflare Worker → Run workflow** ein manueller GitHub-Deploy eingerichtet. Lege dafür in den Repository-Einstellungen das Secret `CLOUDFLARE_API_TOKEN` (mit Worker-Deploy-Rechten) und die Variable `CLOUDFLARE_ACCOUNT_ID` an. Zugangsdaten gehören nicht ins Repository.

## Projektdateien

- `public/index.html` — Spieloberfläche
- `public/style.css` — Layout und Gestaltung
- `public/game.js` — Spiellogik, 60 Level, Canvas-Zeichnung und Web-Audio-Soundeffekte/Musik
- `public/assets/` — handgemalte Wasser-, Gras- und Holztexturen sowie drei Bootssprites
- `src/worker.js` — Worker-Asset-Binding
- `wrangler.jsonc` — Wrangler-Konfiguration
