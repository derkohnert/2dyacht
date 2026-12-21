# Hafen-Taxi ⚓

Ein kleines, direkt im Browser spielbares Hafen-Manövrier-Spiel. Sammle an einem Steg deine Gäste ein und bring sie langsam und sicher zum Zielanleger. Das Spiel hat fünf handgebaute Level und selbst erzeugte, schlichte 8-Bit-Soundeffekte.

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
- **Leertaste:** bremsen
- **E:** am Steg ein- oder aussteigen
- **Esc** oder die Pause-Schaltfläche: pausieren
- **Ton-Schaltfläche:** 8-Bit-Soundeffekte an/aus
- **Vollbild-Schaltfläche:** Spielfläche bildschirmfüllend öffnen und wieder schließen

Fahre zum markierten Steg und bremse vor dem Anlegen. Beim Abholsteg drücke `E`, um alle wartenden Gäste aufzunehmen. Fahre anschließend zum Zielsteg und drücke erneut `E`. Auf Handy und Tablet lenkt der virtuelle Joystick links das Boot und regelt mit oben/unten Vorwärts- und Rückwärtsfahrt. Rechts liegen die Brems- und Anlege-Tasten.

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
- `public/game.js` — Spiellogik, Level, Canvas-Zeichnung und Web-Audio-Soundeffekte
- `src/worker.js` — Worker-Asset-Binding
- `wrangler.jsonc` — Wrangler-Konfiguration
