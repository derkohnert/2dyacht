# Hafen-Taxi ⚓

Ein kleines, direkt im Browser spielbares Hafen-Manövrier-Spiel. Sammle an einem Steg deine Gäste ein und bring sie sicher zum Zielanleger. Wähle zu Beginn eine von drei Schwierigkeitsstufen mit jeweils 20 Leveln. Start, Ziel und optionale Zwischenstopps liegen an wechselnden Uferplätzen. Bojen und Felsen bilden zunehmend engere Fahrwege; die Kollision folgt den sichtbaren Bootskonturen. Bei Kontakt gleitet das Boot an Hindernissen entlang; harte Streifer können Schaden verursachen. Ab Level 10 ziehen sanfte, animiert sichtbare Strömungen durch einzelne Kartenbereiche. Spätere Routen führen von A über B nach C. Das Boot rollt ohne Gegenschub lange aus. Sanft anlaufende Propellerstrahlen, Seitenstrahlruder und Bug-/Heckstrahlruder verändern Kurs und Drift. Ab mittlerer Fahrt kommt das Boot ins Gleiten und erhält einen Beschleunigungsschub. Turbo lädt nach einer Pause wieder auf. Ab Level 4 kommt ein größeres, trägeres und schnelleres Boot, ab Level 5 eine Kanone und ab Level 8 Torpedos mit Gegnern dazu. Gegner beginnen frühestens sieben Sekunden nach Rundenstart zu schießen. Kanonenkugeln können Bojen und Felsen wegsprengen. Spätere Level führen einen größeren Torpedo ein. Zwei wechselnde Synthesemelodien und Soundeffekte lassen sich getrennt ein- und ausschalten.

## Lokal spielen

Voraussetzung: Node.js 20. Wenn du das Spiel nur statisch ansehen möchtest, kannst du `public/index.html` direkt im Browser öffnen. Für die Worker-Entwicklung:

```sh
npm install
npm run dev
```

Wrangler zeigt die lokale URL an (normalerweise `http://localhost:8787`).

## Bootsgrafiken erzeugen

Nach Änderungen an den Bootsmodellen erzeugt `npm run build:boats` die Draufsichten in `public/assets/hulls/` und die zugehörigen Konturen in `public/hull-data.js`. `npm run build:sea` aktualisiert das 3D-Modul für die See- und Inselansichten. Beide Ausgaben gehören zu den statischen Spieldateien.

Die Draufsichten stammen aus den Three.js-Modellen und den vorhandenen hochauflösenden Bootsbildern. Die Konturen dienen der Beleuchtung und den Wasserreflexen. Das Spiel berechnet Kollisionen weiterhin mit seinen eigenen Rumpfpolygonen.

Unter **Dein Spielstand → Flagge am Heck** kann jeder Kapitän ein Land oder „Ohne Flagge“ wählen. Die Auswahl wird im Spielstand gespeichert. `public/marine.js` liefert Flaggen und Modellbeschriftungen für beide Ansichten. Die [Quellen der Grafiken](public/assets/marine/SOURCES.md) sind bei den Dateien dokumentiert.

[Zoomstufen und Nachtbeleuchtung](Flaggen-2D.png) · [3D-Modelle](Flaggen-3D.png) · [Fender, Besatzung und Tierwelt](Bordleben.png)

## Steuerung

- **W / ↑:** vorwärts
- **S / ↓:** rückwärts
- **A / ←, D / →:** lenken
- **Q / E:** Seitenstrahlruder zum seitlichen Versetzen
- **Y / X:** Bug- und Heckstrahlruder der großen Boote
- **Leertaste halten:** begrenzten Turbo zünden (nach kurzer Abkühlpause lädt er wieder auf)
- **, oder .:** am Steg ein- oder aussteigen
- **Ö / Ä:** Waffenrichtung links/rechts ausrichten
- **Enter halten/lösen:** Kanonenkugel laden und mit der gehaltenen Zeit die Schusskraft bestimmen (ab Level 5)
- **1 / 2:** Kanone bzw. Torpedo wählen (Torpedos ab Level 8, Richtung vorher ausrichten). Nachladen und Waffenwechsel dauern jeweils drei Sekunden.
- **Esc** oder die Pause-Schaltfläche: pausieren
- **Ton-Schaltfläche:** 8-Bit-Soundeffekte an/aus
- **Musik-Schaltfläche:** zwei abwechselnde synthetische Hintergrundmelodien an/aus (standardmäßig aus)
- **Vollbild-Schaltfläche:** Spielfläche bildschirmfüllend öffnen und wieder schließen

Fahre langsam zum markierten Ufersteg. `,` oder `.` startet eine einsekündige Ein- oder Aussteigesequenz. Auf Handy und Tablet lenkt der virtuelle Joystick links das Boot und regelt mit oben/unten Vorwärts- und Rückwärtsfahrt. Rechts liegen Turbo, Querstrahlruder, Anlegen, Zielrichtung, Waffenwahl und Feuer. Die Kanone wird durch Halten geladen; Torpedos fliegen mit einem Druck in die eingestellte Richtung. Gegner markieren vor ihrem Schuss sichtbar das Ziel. Das Boot hält zwei Treffer aus.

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
