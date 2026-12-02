# Architektur

## Stand
- Phase 1 fertig: Datenmodell, Seed (Kochbuch "Starter", 3 Rezepte), Bibliothek, Rezeptliste mit Suche/Kategorien, Rezeptansicht mit Portionen-Regler, Kochmodus (Wake Lock, Schritt-Timer, Tastatur).
- Nächste Phasen: 2 KI-Import + Bearbeiten, 3 Wochenplaner + Auto-Generator, 4 Einkaufsliste, 5 Backup/Export + Veröffentlichung.
- Plan: siehe Abschnitt Phasen unten.

## Ordner
- `src/db/` – Dexie-Datenbank, Typen (`db.ts`), Startdaten (`seed.ts`)
- `src/app/AppShell.tsx` – Layout: Tab-Leiste unten (< md), Seitenleiste (≥ md, ab lg mit Text)
- `src/ui/ui.tsx` – kleine gemeinsame Bausteine (Page, BackButton, RecipeRow, Empty)
- `src/library/` – Bibliothek, Kochbuch-Ansicht
- `src/recipes/` – Rezeptliste/Suche, Rezeptansicht, Kochmodus, Formatierung (Mengen, Zeiten)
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
- KI-Import über JSON: Prompt in der App, KI antwortet nur mit JSON, toleranter Parser.
- Mengen: Stück/Löffel als Brüche, Gewichte/Volumen gerundet (`src/recipes/format.ts`).
- Icons: `public/icon.svg` ändern, dann `npm run generate-pwa-assets`.

## Phasen
1. Grundgerüst, Bibliothek, Rezept, Kochmodus (fertig)
2. KI-Import (Prompt kopieren, Antwort einfügen, Vorschau, speichern) + manuelles Bearbeiten
3. Wochenplaner (7 Tage x 3 Mahlzeiten, mehrere Rezepte je Mahlzeit) + Auto-Generator
4. Einkaufsliste (skaliert, zusammengefasst, abhakbar)
5. Backup/Export, Feinschliff, GitHub Pages
