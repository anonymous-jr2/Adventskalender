# 24 kleine Momente für Silan

Adventskalender als Website. Draußen gibt es ein Haus mit 5 Fenstern (1.–5.). An Nikolaus geht die Haustür auf, und drinnen
warten Stiefel (6), 14 Kugeln am Baum (7–20), Schlittschuhe (21), zwei Socken am Kamin (22, 23) und das große Geschenk (24).

## Ordner

| Ordner / Datei      | Was                                                    | Wird hochgeladen?    |
| ------------------- | ------------------------------------------------------ | -------------------- |
| `index.html`, `style.css`, `app.js` | Die Seite selbst                       | ja                   |
| `entwuerfe/NN/`     | Deine Inhalte für Tag NN (`inhalt.json` + Fotos/Videos) | **nein** (.gitignore) |
| `entwuerfe/_demo/`  | Beispiel mit allen Bausteinen                          | nein                 |
| `tage/NN/`          | Freigeschaltete Türchen                               | ja                   |

Sie kann also nie spicken: Zukünftige Inhalte liegen nur auf deinem Rechner.

## Lokal ansehen

```bash
cd ~/adventskalender && python3 -m http.server 8000
```

Dann im Browser:

- `http://localhost:8000/?vorschau&tag=24` zeigt alles freigeschaltet, mit Inhalten aus `entwuerfe/`.
  Tage ohne eigenen Entwurf zeigen die Demo.
- `&drinnen` startet direkt im Haus, `&reset` vergisst, welche Türchen schon geöffnet wurden.

## Ein Türchen freischalten

```bash
./freischalten.sh        # heutiges
./freischalten.sh 7      # Tag 7
```

Das Skript prüft die JSON, kopiert `entwuerfe/07` nach `tage/07`, macht einen Commit und pusht.

## Inhalt schreiben (`entwuerfe/NN/inhalt.json`)

```json
{
  "titel": "Überschrift",
  "bloecke": [ { "typ": "text", "text": "…" } ]
}
```

Bausteine (Beispiele für alle in `entwuerfe/_demo/inhalt.json`):

| typ          | Felder                                                                |
| ------------ | --------------------------------------------------------------------- |
| `text`       | `text`; mit `"stil": "geheim"` erscheint er Buchstabe für Buchstabe   |
| `brief`      | `aufschrift`, `anrede`, `text`, `gruss`                               |
| `bild`       | `src` (Datei im selben Ordner), `text` (Unterschrift)                 |
| `video`      | `src` (.mp4), optional `poster`, `text`                               |
| `audio`      | `src` (.mp3/.m4a), `text`                                             |
| `link`       | `url`, `text`                                                         |
| `gutschein`  | `oben`, `titel`, `text`, `klein`, `danach`                            |
| `hinweis`    | `nummer`, `von`, `text`                                               |
| `raetsel`    | `frage`, `loesung` (Liste), `tipp`, `richtig`, `belohnung` (Bausteine) |
| `quiz`       | `fragen: [{frage, antworten, richtig (0 = erste), kommentar}]`, `ende` |
| `gluecksrad` | `felder`, `gewinne: [{feld, text}]`, je Gewinn ein Dreh               |

Tipps:
- Zeilenumbruch: `\n`, neuer Absatz: `\n\n`. Anführungszeichen im Text: `\"`.
- Fotos vorher verkleinern (ca. 1200 px breit), Videos kurz halten (unter ~25 MB).
- Rätsel-Lösungen in der JSON sind nach dem Freischalten im Quelltext sichtbar. Wer sucht, findet sie also.

## Online stellen (einmalig)

1. Auf GitHub ein neues Repository anlegen (z. B. `dezember`), **ohne** README.
2. Im Ordner:
   ```bash
   git init -b main && git add . && git commit -m "Adventskalender" && git remote add origin https://github.com/DEINNAME/dezember.git && git push -u origin main
   ```
3. Auf GitHub: Settings → Pages → Branch `main`, Ordner `/ (root)` → Save.
4. Nach 1–2 Minuten ist die Seite unter `https://DEINNAME.github.io/dezember/` erreichbar.
