# CLAUDE.md

## Projekt

Kochbuch: Rezepte (einheitlich Schritt für Schritt) in Kochbüchern, Wochenpläne, Einkaufsliste, Rezept-Import über eine KI-Prompt. "Spotify fürs Kochen": Kochbücher = Alben, Wochenpläne = Playlists. Lokale, offlinefähige PWA für Smartphone, Foldable, Tablet und PC. Daten bleiben auf dem Gerät.

Architektur und Konventionen: `docs/ARCHITECTURE.md`. Allgemeine Regeln stehen in `~/.claude/CLAUDE.md`.

## Projektspezifisch

- Datenmodell: `src/db/db.ts` (Dexie). Schemaänderung = neue Version + `.upgrade()`.
- Befehle: `npm run dev | typecheck | test | build:pages | test:e2e` (Browsertest: Smartphone, Foldable zu/auf, iPad hoch/quer, Desktop, offline; Screenshots in `tests/e2e/shots/`, danach ansehen).
- Jede Ansicht muss ab 280 px Breite ohne horizontales Scrollen funktionieren.
- Deployment: Push auf `main` → GitHub Actions → GitHub Pages.

## Commits
Nach jedem geprüften Schritt lokal committen (siehe globale Regeln). Push nur nach Freigabe.
