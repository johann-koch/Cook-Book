# Architektur

## Stand
- Phase 1 fertig: Datenmodell, Seed (Kochbuch "Starter", 3 Rezepte), Bibliothek, Rezeptliste mit Suche/Kategorien, Rezeptansicht mit Portionen-Regler, Kochmodus (Wake Lock, Schritt-Timer, Tastatur).
- Phase 2 fertig: KI-Import (Prompt kopieren, Antwort einfügen, Vorschau, in bestehendes/neues Kochbuch speichern), Rezept-Editor (neu, bearbeiten, löschen).
- Nächste Phasen: 3 Wochenplaner + Auto-Generator, 4 Einkaufsliste, 5 Backup/Export + Veröffentlichung.
- Plan: siehe Abschnitt Phasen unten.

## Ordner
- `src/db/` – Dexie-Datenbank, Typen (`db.ts`), Startdaten (`seed.ts`), Schreibaktionen (`actions.ts`)
- `src/import/` – KI-Prompt (`prompt.ts`), toleranter Parser (`parse.ts`), Import-Seite; Testantwort einer KI in `fixtures/`
- `src/app/AppShell.tsx` – Layout: Tab-Leiste unten (< md), Seitenleiste (≥ md, ab lg mit Text)
- `src/ui/ui.tsx` – kleine gemeinsame Bausteine (Page, BackButton, RecipeRow, Empty)
- `src/library/` – Bibliothek, Kochbuch-Ansicht
- `src/recipes/` – Rezeptliste/Suche, Rezeptansicht, Kochmodus, Editor (`RecipeEditor.tsx`, Formularzustand `draft.ts`), Formatierung, Einheiten (`units.ts`)
- `src/storage/` – persistenter Speicher
- `src/pwa/` – Service-Worker-Registrierung, Update-Hinweis
- Tests neben dem Code (`*.test.ts(x)`), Setup `src/test/setup.ts`; Browsertest `tests/e2e/run.mjs`

## Datenmodell (Dexie `cookbook-db`, Version 1)
- `cookbooks`: Titel, Autor, Farbe
- `recipes`: Kategorie (feste Liste `CATEGORIES`), Portionen, Zeiten, Schwierigkeit 1–3, Tags, `ingredients[]` {name, amount?, unit?, note?, group?}, `steps[]` {text, minutes?, tip?}
- `plans`, `planEntries` (Tag, Mahlzeit fruehstueck/mittag/abend, Rezept, Portionen, Reihenfolge; mehrere pro Mahlzeit)
- `shopping`: Haken und manuelle Posten pro Plan

## Entscheidungen
- Router: `HashRouter` (GitHub Pages ohne Rewrite). Kochmodus liegt außerhalb der AppShell (Vollbild).
- KI-Import über JSON mit deutschen Schlüsseln (titel, zutaten, schritte …). Parser akzeptiert auch englische Schlüssel, Codeblöcke, Text drumherum, Arrays, Kommazahlen, Brüche, Zutaten als Textzeilen. Fehlende Werte werden mit Warnung ergänzt.
- Prompt ändern: `src/import/prompt.ts`; Test prüft, dass das Beispiel in der Prompt vom Parser akzeptiert wird.
- Einheiten werden normalisiert (Esslöffel → EL), damit die Einkaufsliste zusammenfassen kann.
- Mengen: Stück/Löffel als Brüche, Gewichte/Volumen gerundet (`src/recipes/format.ts`).
- Icons: `public/icon.svg` ändern, dann `npm run generate-pwa-assets`.

## Phasen
1. Grundgerüst, Bibliothek, Rezept, Kochmodus (fertig)
2. KI-Import + Editor (fertig)
3. Wochenplaner (7 Tage x 3 Mahlzeiten, mehrere Rezepte je Mahlzeit) + Auto-Generator
4. Einkaufsliste (skaliert, zusammengefasst, abhakbar)
5. Backup/Export, Feinschliff, GitHub Pages
