# Changelog

## 0.9.4

- Mehrere Spielzeit-Challenges gesammelt als Tagesübersicht oder letzte drei Runden teilen; Minuten und Wortergebnisse bleiben lokal erhalten.
- Optionales Tageslimit in den Eltern-Einstellungen und im Elternpaket. Üben bleibt nach Erreichen des Limits möglich.
- Lehrbuch-Alternativen wie „Which clubs/jokes/…?“ werden bei richtiger Wortwahl auch ohne Trennzeichen anerkannt.

## [0.9.3] – 2026-12-20

- Eigene Einstiege für Kids und Eltern; QR-Code zum Elternbereich, Foto-Prompt und privates Elternpaket mit Vorschau.
- Bebilderte Kurzanleitung im Ordner docs.
- Spielzeit-Challenge mischt neue Vokabeln und Wiederholungen, pausiert Wörter nach fünf richtigen Runden für zwei Tage und vergibt Minuten in Fünferblöcken.
- Ergebnis und teilbare Karte zeigen alle abgefragten Wörter jeweils als richtig oder falsch.
- Separater Vokabeltest nach Seiten, Unit oder eigener Auswahl, mit Lückensätzen aus vorhandenen Beispielen und Auswertung am Ende.
- Keine Änderung am lokalen Datenschema und keine rückwirkende Änderung verdienter Spielzeit.

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [0.9.2] – 2026-12-18
### Hinzugefügt
- Im Elternbereich eine aktuelle Hausaufgabe nach Unit oder Buchseiten festlegen, ändern oder entfernen. „Spielzeit verdienen“ nutzt dann nur diese Vokabeln, unsichere zuerst. Ohne aktive Aufgabe bleibt die normale Auswahl erhalten.
- Die Aufgabe liegt in den bestehenden Einstellungen; kein Zurücksetzen oder Umbau der Lerndaten.

## [0.9.1] – 2026-11-27

### Behoben
- **Foto-Prompt mischte eigene Vokabeln dazu:** War „Vokabelliste (Foto/Datei)“ zusammen mit anderen Inhalten gewählt, bat der Prompt ChatGPT auch um Fehler und Wörter aus früheren Unterhaltungen im Projekt. Dadurch kamen z. B. die Vokabeln der Eltern mit. Jetzt gibt es oben zwei getrennte Modi: **„📸 Nur aus meinen Fotos“** (eigener, strikter Prompt: nur die angehängten Fotos, ausdrücklich nichts aus früheren Chats, Gedächtnis oder Projektdateien, keine Mengenvorgabe, ohne Foto keine Einträge) und **„✨ Neue Inhalte erstellen“**. Hinweis im Foto-Modus: am sichersten in einem neuen Chat außerhalb des Englisch-Projekts.
- „Hausaufgabe üben“ öffnet den Prompt direkt im Foto-Modus. Gespeicherte Einstellungen mit der alten Option öffnen ebenfalls im Foto-Modus.
- Der Prompt „Neue Inhalte erstellen“ enthält keine Felder `unit`/`page`/`book` mehr.

### Hinzugefügt
- Vokabelfilter **„Importiert, ohne Unit“**, um versehentlich mitimportierte Wörter auf einmal zu finden und zu löschen (vorher wird automatisch eine Kopie angelegt).

## [0.9.0] – 2026-11-27

### Hinzugefügt – Automatische Kopien und Ein-Tipp-Backup
- **Automatische Kopien in der App:** nach jeder Lerneinheit (auch Challenge und Hausaufgabe) und **vor** jeder riskanten Aktion (Import, Löschen von Einträgen, Entfernen von Standardvokabeln, Einrichtungscode, Wiederherstellen eines Backups). Die letzten 10 bleiben erhalten.
- **Backup → „Automatische Kopien“:** Liste mit Datum, Anlass und Anzahl; **„Zurückholen“** mit Bestätigung. Der aktuelle Stand wird vorher selbst als Kopie gesichert, das Zurückholen lässt sich also rückgängig machen. Bei aktiver Eltern-PIN gesperrt.
- **Ein-Tipp-Backup nach jeder Einheit:** In allen Zusammenfassungen (Erwachsene, Schüler, Spielzeit-Challenge) steht „💾 Fortschritt sichern → Sichern“ (iPhone: „In Dateien sichern“, z. B. iCloud Drive) mit Anzeige des letzten Backups.
- Hinweis: Die automatischen Kopien liegen in der App. Wird die App vom Home-Bildschirm gelöscht, sind auch sie weg. Davor schützt nur das Backup in Dateien. Ein vollautomatisches Speichern in Dateien ohne Tipp erlaubt iOS Web-Apps nicht.

### Technisch
- IndexedDB-Schema **v3**: neuer Store `snapshots` (`++id, createdAt`). Bestehende Daten bleiben unverändert.

## [0.8.0] – 2026-11-27

### Hinzugefügt – Units und Seiten aus dem Schulbuch
- Neue optionale Felder je Vokabel: **`unit`**, **`page`**, **`book`** (Import JSON/CSV, Export, Editor, Backup).
- **ChatGPT-Prompt** mit „Vokabelliste (Foto/Datei)“: ChatGPT liest Unit-Überschriften und Seitenzahlen von den Fotos. Seiten ohne Überschrift gehören zur letzten Unit davor (z. B. S. 196 „Unit 1“, S. 197–198 → Unit 1, S. 199 „Unit 2“).
- **Import hilft mit:** Fehlt bei einer Seite die Unit, wird sie von der nächstniedrigeren Seite derselben Datei (und desselben Buchs) übernommen. Schreibweisen wie „3“, „unit 3“ werden zu „Unit 3“, Seiten wie „S. 196“ zu 196.
- **„📚 Hausaufgabe üben“** (Schüler-Startseite und „Lernen“): Unit wählen oder Seiten von–bis, dann **alle** Wörter des Bereichs schreiben, mit Karteikarten üben oder als **Spielzeit-Challenge** spielen.
- Vokabelliste zeigt Unit und Seite und filtert nach Unit.

## [0.7.1] – 2026-11-27

### Behoben
- „Per WhatsApp senden“ fehlte, wenn Schülerprofil, Klasse und PIN **direkt in den Einstellungen** eingerichtet wurden; der Assistent war nur im Erwachsenenprofil sichtbar. Jetzt gibt es dort **„Diese Einrichtung per WhatsApp senden“** (verschickt Klasse, Regeln und die vorhandene PIN), und der Assistent ist in beiden Profilen erreichbar.
- Nach dem Festlegen der PIN bleibt der Elternbereich 5 Minuten offen, statt sich sofort zu sperren.
- „Per WhatsApp senden“ steht jetzt groß **über** dem Nachrichtentext und ist ohne Scrollen sichtbar.
- Schnell nacheinander geänderte Einstellungen (z. B. Klasse, dann Minuten) konnten sich gegenseitig überschreiben. Das Speichern läuft jetzt atomar in einer Transaktion.

## [0.7.0] – 2026-11-27

### Hinzugefügt – Eltern-PIN und Einrichtung per Nachricht
- **Eltern-PIN** (4–8 Ziffern, nur als PBKDF2-Hash gespeichert). Sie sperrt Profilwechsel, Klassenstufe, Spielzeit-Regeln, das Entfernen von Paketen und das Wiederherstellen von Backups. Entsperren gilt 5 Minuten, „Jetzt sperren“ sperrt sofort; nach 5 Fehlversuchen gilt 1 Minute Wartezeit.
- **„Schüler-App für mein Kind einrichten“** (Erwachsenenprofil): Klasse, Wörter pro Challenge, Minuten pro Wort und PIN wählen, dann eine Nachricht mit **Einrichtungscode** teilen (WhatsApp, Teilen, Kopieren). Die PIN steht nicht im Klartext darin.
- **„Einrichtungscode einfügen“** beim ersten Start und in den Einstellungen. Die ganze Nachricht kann eingefügt werden; Profil, Klasse, Regeln und PIN werden übernommen, eine leere App lädt das Vokabelpaket der Klasse. Neue Regeln mit derselben PIN werden ohne PIN-Abfrage übernommen, eine andere PIN verlangt die bisherige.
- Links `#/setup?c=…` werden ebenfalls erkannt (in Safari). Hinweis: Auf dem iPhone öffnen Links nie die installierte App, deshalb wird der Code eingefügt.

## [0.6.1] – 2026-11-27

### Behoben
- **Import aus der ChatGPT-App scheiterte mit „Unexpected token“**, wenn die ganze Nachricht kopiert wurde. Neben `\[ … \]` waren die Anführungszeichen typografisch (“ ”, gemischt mit ") und bei Listen fehlten die eckigen Klammern (`"tags": "a", "b", …`). Ein neuer toleranter Leser (`src/domain/looseJson.ts`) liest solche Texte jetzt. Fehlende Listenklammern werden ergänzt, Anführungszeichen innerhalb von Texten (z. B. „…“) bleiben erhalten.
- Ein abgeschnittener Text wird so weit wie möglich gelesen; unvollständige Einträge erscheinen in der Vorschau als „fehlerhaft“. Echte Fehler zeigen eine Position statt „Unexpected token“.

## [0.6.0] – 2026-11-27

### Hinzugefügt – Spielzeit-Challenge (Schülerprofil)
- Startseite: **„🎮 Spielzeit verdienen“**. Die App wählt 20 Wörter, die noch nicht gut sitzen: erst schwierige und oft falsche, dann unsichere gelernte (niedrigste Erinnerungswahrscheinlichkeit), dann neue. Sicher beherrschte Wörter kommen nie dran.
- Nur aktive Antworten: **Deutsch sehen → Englisch schreiben** (oder sprechen, falls Spracherkennung verfügbar). Kein Durchklicken, kein Hinweis-Knopf, kein „War doch richtig“; keine Wiederholungsschleife, also genau N Wörter.
- **1 Minute pro richtigem Wort** (Tippfehler zählen nicht). Minutenzähler während der Runde.
- Ergebnis mit Robo, Konfetti und Liste der noch zu übenden Wörter. **„Fortschritt teilen“** öffnet das Teilen-Menü (z. B. WhatsApp) mit Ergebnisbild und Text. Zusätzlich gibt es einen direkten **WhatsApp-Knopf**.
- Startseite zeigt „Heute schon X Minuten verdient“.
- Eltern-Einstellungen (Einstellungen → Profil): Wörter pro Challenge (10–30) und Minuten pro Wort (0,5 / 1 / 2).

## [0.5.0] – 2026-11-27

### Hinzugefügt
- **Klassenstufen im Schülerprofil:** 5–6 (A1–A2), 7–8 (A2–B1), 9–10 (B1–B2). Wählbar beim ersten Start und jederzeit in den Einstellungen unter „Profil“. Die Stufe steuert den ChatGPT-Prompt (Niveau, Grammatikthemen, Alter für Erklärungen) und das geladene Vokabelpaket.
- Eigene Standardvokabeln für **Klasse 7–8** und **Klasse 9–10** (je 45 Einträge: Schule & Beruf, Familie & Freunde, Alltag & Gesellschaft).
- **Standardvokabeln entfernen:** Einstellungen → „Standardvokabeln entfernen …“ löscht mitgelieferte Pakete (Schüler oder Erwachsene) mit Bestätigung und Anzahl. Eigene Importe und selbst angelegte Einträge bleiben immer erhalten; die Antworthistorie bleibt für die Statistik.

### Geändert
- „Kinder“ heißt jetzt „Schüler“ (Profil für Klasse 5–10).

## [0.4.1] – 2026-11-27

### Behoben
- Vorlesen auf dem iPhone ohne Ton (ohne Fehlermeldung) bei eingeschaltetem **Stummmodus**: Während des Vorlesens spielt die App gleichzeitig eine lokal erzeugte stille Audiodatei ab. iOS behandelt die Ausgabe dann als Medienwiedergabe, die auch im Stummmodus hörbar ist. Sie stoppt mit dem Ende der Ansage (auf dem Gerät zu prüfen).

### Hinzugefügt
- Der Lautsprecher-Knopf leuchtet und pulsiert, solange vorgelesen wird. So ist sichtbar, ob gerade gesprochen wird.
- Diagnose „Vorlesen testen“ protokolliert zusätzlich die stille Wiedergabe (`unmute`).

### Geändert
- Profilwahl (Erwachsene / Kinder) steht jetzt ganz oben in den Einstellungen, mit Versionsanzeige.

## [0.4.0] – 2026-11-27

### Hinzugefügt – Kindermodus (Klasse 5–6)
- Beim ersten Start einer leeren App: **„Wer lernt mit dieser App?“** (Kinder / Erwachsene / „Ich habe ein Backup“). Später in den Einstellungen umschaltbar, Lernfortschritt bleibt erhalten.
- **Maskottchen „Robo“** (SVG-Roboter) mit Stimmungen. Er wächst mit dem Level in fünf Stufen: Mini-Robo → Robo → Super-Robo → Mega-Robo → Robo-Champion.
- **Gamification:** XP pro Antwort (auch für Versuche), Rundenbonus, Level, 1–3 Sterne pro Runde, Konfetti, 12 Abzeichen, 3 Tagesmissionen, XP-Zähler in der Runde, „Level erreicht!“. Alles wird aus den vorhandenen Lerndaten berechnet: kein neuer Speicher, steckt automatisch im Backup.
- **Buntes Kinder-Design** (abgerundete Schrift, kräftige Farben, hell und dunkel). Kinder-Startseite mit Missionen, Themen-Kacheln und „Los geht's!“; Tab „Erfolge“ mit Level und Abzeichen.
- **Kinder-Themen und ~120 Standardvokabeln** (A1–A2): Schule & Unterricht, Familie & Tiere, Alltag. Geplante Lernmethoden sind für Kinder ausgeblendet. Kindgerechte Standardwerte: 10 min, 8 neue Wörter pro Tag.
- **ChatGPT-Prompt für Schüler** (Klasse 5–6, kindgerecht, einfache deutsche Erklärungen) und für beide Profile die Option **„Vokabelliste (Foto/Datei)“**: Foto der Wörterliste aus dem Englischbuch anhängen, ChatGPT erzeugt die Importdatei.

### Behoben
- **Import aus ChatGPT schlug fehl**, wenn die ganze Nachricht statt des Codeblocks kopiert wurde (Markdown-Escapes wie `\[ … \]`, `\_`). Der Import repariert das jetzt automatisch, ebenso umgebenden Text, typografische Anführungszeichen und abschließende Kommas, und zeigt einen Hinweis.
- Der Prompt verlangt jetzt **einen json-Codeblock**; die Anleitung in der App erklärt den Kopier-Knopf des Codeblocks.

## [0.3.0] – 2026-11-27

### Hinzugefügt
- **Standardvokabeln fest hinterlegt:** 163 allgemeine Einträge (Wörter, Wendungen, Sätze, typische Fehler) über alle fünf Themenmodi.
- Beim **ersten Start** einer leeren App werden sie automatisch geladen, genau einmal. Gelöschte Standardvokabeln kommen nicht ungefragt zurück. Über Einstellungen → „Standardvokabeln laden“ lassen sich fehlende jederzeit ergänzen, ohne eigene Inhalte oder Fortschritt zu verändern.

### Hinweis
- Safari und die installierte Home-Bildschirm-App haben auf dem iPhone **getrennte Speicher**. Inhalte und Fortschritt aus Safari erscheinen nicht in der App und umgekehrt (Übertragung per Backup).

## [0.2.2] – 2026-11-26

### Behoben
- Vorlesen auf dem iPhone blieb stumm. Ohne ausdrücklich gewählte Stimme nutzt die App jetzt die iOS-Systemstimme der Sprache: Einige von iOS gelistete Stimmen sind nicht geladen oder aus Web-Apps nicht nutzbar und bleiben stumm.
- Audio-Sitzung wird vor dem Vorlesen auf „Wiedergabe“ gesetzt (Audio Session API, iOS 17+): Ausgabe über den Lautsprecher, auch nach einer Mikrofonnutzung. Vor der Spracherkennung wird sie zurückgesetzt.
- Kein `cancel()` direkt vor `speak()` mehr, wenn nichts läuft; WebKit verwirft die Ansage sonst. Laufende Ansagen bleiben referenziert, damit iOS sie nicht vorzeitig verwirft.

### Hinzugefügt
- Fehlermeldung statt Stille, wenn das Vorlesen scheitert.
- „Sprache testen“ (vorher „Spracherkennung testen“) mit **Vorlesen testen** und Protokoll (Stimme, Audio-Sitzung, Ereignisse).

## [0.2.1] – 2026-11-26

### Behoben
- Speaking Mode in der installierten iPhone-App: keine Reaktion bzw. „Nichts erkannt“. Die Erkennung nutzt jetzt Zwischenergebnisse, wenn WebKit kein Endergebnis liefert, beendet das Zuhören nach einer Sprechpause selbst und wertet jedes Audio-Ereignis als Start. Die Startprüfung ist auf 15 s verlängert, damit iOS die Mikrofon-Freigabe abfragen kann.

### Hinzugefügt
- Antworten mit der **Diktierfunktion der iPhone-Tastatur** als zuverlässige Alternative zum Mikrofon-Knopf, mit derselben Auswertung.
- Live-Anzeige des Gehörten während des Sprechens.
- Einstellungen → **Spracherkennung testen**: Diagnose mit Ereignisprotokoll zum Kopieren.

## [0.2.0] – 2026-11-26

Phase 2: Speaking Mode (#2).

### Hinzugefügt
- **Speaking Mode:** Deutsche Vorgabe → englische Übersetzung sprechen → erkannte Wörter werden mit der Lösung und den kontextgerechten Alternativen verglichen. Bis zu 3 Versuche, die Lösung bleibt bis dahin verborgen, Lösung anhören, Hinweis.
- Auswertung gesprochener Antworten: Kurzformen (I'm/I am, don't/do not …), Zahlen 0–12, fehlendes „to“, bestes von mehreren Erkennungsergebnissen.
- Einwilligung vor der ersten Spracherkennung (Hinweis auf Verarbeitung durch Apple/Google), in den Einstellungen widerrufbar.
- Saubere Fehlerbehandlung (kein Mikrofonzugriff, offline, nichts gehört, Engine startet nicht) mit „Stattdessen schreiben“-Fallback.
- Statistik „Sprechen & Aussprache“: Anzahl, Anteil richtig erkannt, Treffer im 1. Versuch.

### Geändert
- Speaking ist in „Lernen“ nur auswählbar, wenn Spracherkennung vorhanden und das Gerät online ist; automatische Einheiten enthalten (noch) keine Sprechübungen.

### Hinweis
- Es wird ausschließlich Worterkennung angezeigt – keine Aussprachebewertung und keine Prozentwerte für Laute.

## [0.1.0] – 2026-11-26

Erste funktionsfähige Version (Phase 1 + Teile von Phase 2).

### Hinzugefügt
- Offline-first PWA (React, TypeScript, Vite, Workbox) mit App-Icon, Vollbild und Update-Hinweis.
- Dashboard mit Tagesziel, Lernserie, Fälligkeiten, Empfehlung, 7-Tage-Diagramm und „Jetzt lernen“ (5–45 Minuten).
- Themenmodi Everyday, Business, Engineering, Meeting, Handball, Personal Weakness; eigene Kategorien.
- Lernmethoden: Karteikarten, Writing Mode, Lückentext (3 Stufen), Satzbau, Listening.
- FSRS-Wiederholungssystem (ts-fsrs) je Fähigkeit mit Sitzungsschutz.
- JSON-/CSV-Import (Datei & Zwischenablage) mit Validierung, Vorschau, Duplikat-/Update-Erkennung.
- ChatGPT-Prompt-Assistent.
- Vokabelverwaltung mit Suche, Filtern, Sammlungen, Favoriten, Archiv, Mehrfachauswahl.
- Statistik (7/30/90 Tage, Kalender, Methoden, Kategorien, Fehlerquote).
- Vollständiges Backup/Restore, CSV-/JSON-Export, Backup-Erinnerung.
- Sprachausgabe mit britischem/amerikanischem Englisch, Stimmenwahl, Tempo, Wiederholungen.
- Deutsche und englische Oberfläche, Hell/Dunkel/System.
- 65 Unit-/Integrationstests, 21 E2E-Tests (iPhone-16-Emulation), CI-Workflow, Deploy-Workflow (GitHub Pages).
