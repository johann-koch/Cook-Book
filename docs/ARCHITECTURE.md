# Architektur

## Stand
- Phase 1 fertig: Datenmodell, Seed, Bibliothek, Rezeptliste mit Suche/Kategorien, Rezeptansicht mit Portionen-Regler, Kochmodus (Wake Lock, Schritt-Timer, Tastatur).
- Phase 2 fertig: KI-Import (Prompt kopieren, Antwort einfügen, Vorschau, in bestehendes/neues Kochbuch speichern), Rezept-Editor (neu, bearbeiten, löschen).
- Phase 3 fertig: Wochenpläne (anlegen, Einstellungen: Name/Tage/Mahlzeiten/Personen, duplizieren, leeren, löschen), mehrere Rezepte je Mahlzeit, Rezeptauswahl, "Zum Wochenplan" im Rezept, automatisches Füllen.
- Zwischenschritt fertig: i18n-Vorbereitung (DB v2), Küchentimer (mehrere parallel), Kochtrainer, 6 Kochbücher mit 27 Rezepten.
- Danach: Timer im Hintergrund (Bildschirm bleibt an, Systemmitteilung), Kochtage frei wählbar (DB v3).
- Phase 4 fertig: Einkaufsliste je Wochenplan (`/plan/:id/einkauf`, Navigation "Einkauf").
- Teilen und Sichern fertig: Rezept, Kochbuch, Wochenplan, Einkaufsliste als Datei teilen; Datei importieren (`/datei`); Sicherung erstellen/einspielen (`/daten`).
- Phase 5 fertig bis auf die Veröffentlichung: Kochbuch bearbeiten/löschen, Installationshinweis (`src/pwa/InstallHint.tsx`), Test unter Unterpfad `/Cook-Book/`.
- Phase 5 veröffentlicht (GitHub Pages).
- Phase 6 läuft: Tags fertig (Auswahl-Chips im Editor, Stichworte im Rezept verlinkt, Filter in der Rezeptliste, Vorgaben in der Prompt). Nährwerte fertig. Einstellungen fertig (`/einstellungen`). Startseite fertig (`/`, Bibliothek jetzt `/bibliothek`). Weitere Ideen in `docs/IDEEN.md`.
- Spotify-Konzept fertig (DB v4): Rezepte = Songs, Kochbücher = Alben, Wochenpläne = Playlists. Ein Rezept kann in mehreren Kochbüchern stehen. Bibliothek: "Neues Kochbuch" (wie "Neuer Wochenplan"), Favoriten als eigenes Kochbuch zuerst (`/favoriten`, wie "Lieblingssongs"). Im Kochbuch "Rezepte hinzufügen" = Auswahlliste aller Rezepte (Import nur noch als Link darin). Im Rezept "Zu Kochbuch hinzufügen" (Häkchen je Kochbuch, Favoriten, neues Kochbuch).
- Eigene Farben fertig: Akzentfarbe und Kochbuch-Cover wählen aus 8 Standardfarben (= Kochbuchfarben) oder einer gemeinsamen Liste eigener Farben (Systemfarbwähler oder Farbcode; `settings.customColors`). Gemeinsame Auswahl `src/ui/ColorPicker.tsx`, Farbrechnung `src/ui/colors.ts`: die Akzentfarbe wird je Thema so wenig wie nötig aufgehellt/abgedunkelt (Kontrast >= 4,5) und als CSS-Variable auf <html> gesetzt; Cover-Titel schwarz oder weiß je nach Farbe.
- Wochenplan-Cover fertig: `plan.color` (ohne Index, keine neue DB-Version; alte Pläne bekommen über `planColor` eine Farbe aus der Id), Cover mit Wochenleiste (`src/plans/PlanCover.tsx`), Farbe in den Plan-Einstellungen, in geteilten Dateien enthalten. Startseite: Wochenplan als Karte mit farbigem Kopf, heutigen Rezepten mit Kochen-Knopf und den nächsten Kochtagen mit Datum.
- Seed-Version 4: Kochbuch "Wie bei Oma" mit 15 österreichischen Rezepten (jetzt 7 Kochbücher, 42 Rezepte). Bücher tragen `since` in `src/db/seed/de.json`; ab installierter Version 3 kommen nur neuere Bücher dazu, gelöschte Startkochbücher bleiben gelöscht. Neue Startrezepte: Buch mit `since: <neue Version>` anhängen und `SEED_VERSION` erhöhen.
- Rezeptfotos fertig (DB v5): Foto im Rezept (groß, ohne Foto farbiger Platzhalter mit Anfangsbuchstabe und "Foto hinzufügen"), im Editor und als Kachel in Listen (statt Buchstabe, jetzt größer). Fotos werden im Browser verkleinert: groß max. 1280 px, Ziel <= 250 KB, WebP (sonst JPEG), dazu 320-px-Quadrat für Listen; ein 12-MP-Kamerafoto braucht ca. 64 KB. Datenseite zeigt Anzahl und Größe. Sicherung und geteiltes Rezept/Kochbuch/Wochenplan enthalten Fotos als Data-URL, Einkaufsliste nicht.
- Einheitliche Zutaten fertig (DB v6): Zutatenkatalog `src/ingredients/catalog.ts` (ein Name pro Produkt, Supermarkt-Gang, Einkaufseinheit, Umrechnungen wie EL zu ml, Stück zu g, g zu Dosen; Eigelb/Eiweiß zählen als Ei, pro Rezept nur einmal; Wasser nie auf der Liste; Gewürze ohne Grammangabe). Rezepte behalten Kocheinheiten, nur die Einkaufsliste rechnet um und rundet auf ganze Stück/Dosen, 5 g/10 g. Namen werden beim Import und per Migration vereinheitlicht ("Eier, zimmerwarm" > Ei + Hinweis, "Milch/Sahne" > Milch + "oder Schlagsahne", "Salz und Pfeffer" ohne Menge > zwei Zeilen); Anzeige mit Mehrzahl ("3 Stk Eier"). Die Prompt nennt Regeln und alle bekannten Namen (Katalog + unbekannte aus eigenen Rezepten, `knownIngredientNames`), der Editor schlägt dieselben Namen vor. Einkaufsliste nach Gängen gruppiert, eigene Einträge werden einsortiert. Neues Produkt: eine Zeile im Katalog.
- Zutatensuche fertig: in der Rezeptliste "Nach Zutaten suchen" (Dialog `src/recipes/IngredientFilter.tsx`, URL-Parameter `zutat`, mehrfach). Alle gewählten Zutaten müssen vorkommen; wählbar sind Produkte und Gruppen aus dem Katalog (`art=`, z. B. Nudeln, Schweinefleisch, Käse), Eigelb zählt als Ei. Angeboten wird nur, was zusammen mit der bisherigen Auswahl vorkommt, mit Anzahl der Rezepte.
- Stichworte verwalten fertig: im Editor "Stichworte bearbeiten": neue hinzufügen (ohne Rezept, `addTag`), löschen nur ohne Rezept (`deleteTag`; gelöschte Vorgaben in `meta.hiddenTags`). Die Prompt nimmt die Stichwortliste des Geräts. Katalogname "Staubzucker" (DB v7 wendet die Vereinheitlichung erneut an).
- Danach Phase 7 Englisch.
- Plan: siehe Abschnitt Phasen unten.

## Ordner
- `src/db/` – Dexie-Datenbank, Typen (`db.ts`), Startdaten (`seed.ts` Logik, `seed/de.json` Rezepte im KI-Importformat, `seed/data.ts` lädt sie über den Parser), Schreibaktionen (`actions.ts`)
- `src/i18n/` – Sprache (`i18n.ts`: localStorage `lang` → Systemsprache → Englisch; freigeschaltet nur `ENABLED_LANGUAGES`), Beschriftungen für Kategorien/Einheiten/Tage (`labels.ts`)
- `src/timers/` – Küchentimer: Logik (`timers.ts`, über `endsAt`-Zeitstempel, localStorage `kitchen-timers`), `TimerProvider` auf App-Ebene, Leiste + Steuer-Popup (`TimerBar.tsx`), Ton (`alarm.ts`)
- `src/shopping/` – Einkaufsliste: reine Logik (`list.ts`: skalieren, Namen normalisieren, g/kg und ml/l umrechnen, Vorrat erkennen, Text zum Teilen), Haken/eigene Posten (`actions.ts`), Ansicht und Einstieg aus der Navigation
- `src/share/` – Austauschdateien: Format, Export, Prüfen beim Lesen, Import ohne Doppelte (`package.ts`), lesbare HTML-Datei mit eingebetteten Daten (`html.ts`), Teilen-Menü oder Download (`send.ts`, `ShareButton.tsx`), Seiten Datei importieren und Daten & Sicherung
- `src/tags/` – Stichworte: Vorgaben je Sprache und Schreibweise (`presets.ts`, ohne DB, für Prompt und Parser), datenbankweite Liste (`tags.ts`: Vorgaben + gemerkte + in Rezepten benutzte), Auswahl im Editor (`TagPicker.tsx`)
- `src/nutrition/` – Nährwerte pro Portion: Plausibilitätsprüfung und Anzeige-Liste (`nutrition.ts`), Karte im Rezept, Felder im Editor
- `src/settings/` – Einstellungen (localStorage `settings`, ungültige Werte fallen auf Standard zurück, `useSettings`), Farbschema/Akzent/Schriftgröße als `data-theme`, `data-mode`, `data-accent` und font-size an `<html>` (Farben in `index.css`), Einstellungsseite
- `src/start/` – Startseite: aktueller Wochenplan (zuletzt geöffneter Plan, sonst der neueste; `src/plans/current.ts`) mit heute zuerst und "Kochen"-Knopf, angepinnte Kochbücher (Favoriten nur als eigenes Kochbuch in der Bibliothek)
- `src/trainer/` – Kochtrainer: Zeitmessung pro Schritt (`stats.ts`, reine Funktionen), Ansicht Vorbereitung/Training/Auswertung (`TrainerMode.tsx`)
- `src/import/` – KI-Prompt (`prompt.ts`), toleranter Parser (`parse.ts`), Import-Seite; Testantwort einer KI in `fixtures/`
- `src/app/AppShell.tsx` – Layout: Tab-Leiste unten (< md), Seitenleiste (≥ md, ab lg mit Text)
- `src/ui/ui.tsx` – kleine gemeinsame Bausteine (Page, BackButton, RecipeRow, Empty)
- `src/library/` – Bibliothek (Favoriten-Kachel, Kochbücher, Wochenpläne, zuletzt hinzugefügt), Kochbuch-Ansicht mit Kapiteln (`Chapters`), Favoriten-Seite, "Zu Kochbuch hinzufügen" (`AddToCookbook.tsx`). Rezepte zu Kochbuch/Favoriten hinzufügen nutzt `RecipePicker` mit `selected` (Mehrfachauswahl).
- `src/plans/` – Wochenpläne: Liste, Plan-Ansicht, Einstellungen, Rezeptauswahl, "Zum Wochenplan", Generator (`generate.ts`, reine Funktion), Schreibaktionen (`actions.ts`)
- `src/ui/Sheet.tsx` – Dialog: unten auf dem Handy, mittig ab sm
- `src/recipes/` – Rezeptliste/Suche, Rezeptansicht, Kochmodus, Editor (`RecipeEditor.tsx`, Formularzustand `draft.ts`), Formatierung, Einheiten (`units.ts`)
- `src/ingredients/` – Zutatenkatalog (`catalog.ts`, Textformat im Dateikopf erklärt), Erkennen/Vereinheitlichen/Umrechnen/Mehrzahl (`ingredients.ts`), bekannte Namen für Prompt und Editor (`known.ts`)
- `src/photos/` – Rezeptfotos: Verkleinern, Speichern, Object-URLs, Data-URLs für Dateien (`photos.ts`), Ansichten Kachel/Großbild/Editorfeld (`PhotoViews.tsx`)
- `src/storage/` – persistenter Speicher
- `src/pwa/` – Service-Worker-Registrierung, Update-Hinweis
- Tests neben dem Code (`*.test.ts(x)`), Setup `src/test/setup.ts`; Browsertest `tests/e2e/run.mjs`

## Datenmodell (Dexie `cookbook-db`, Version 7)
- `cookbooks`: Titel, Autor, Farbe
- `recipes`: `cookbookIds[]` (Multi-Index; leer = in keinem Kochbuch, wie ein Song ohne Album in der Sammlung), `favorite?`, Kategorie (feste Liste `CATEGORIES`), Portionen, Zeiten, Schwierigkeit 1–3, Tags, `ingredients[]` {name, amount?, unit?, note?, group?}, `steps[]` {text, minutes?, tip?, technique?, mistake?, speed?, check?}, `trainer?` {targetMinutes?, skills, miseEnPlace, workflow, progression}, `nutrition?` {kcal, protein, carbs, fat, fiber?, sugar?, salt?, note?} pro Portion (ohne Index, daher keine neue DB-Version), `language?`. Kategorie als Id (`main`), Einheit als Code (`tbsp`), Anzeige über `labels.ts`
- `plans`: Name, Kochtage (`days`: Wochentage 0 = Montag, z. B. [0, 1, 4]), Mahlzeiten, Personen (Standard-Portionen)
- `planEntries` (Tag, Mahlzeit fruehstueck/mittag/abend, Rezept, Portionen, Reihenfolge; mehrere pro Mahlzeit). Einträge ausgeblendeter Tage/Mahlzeiten bleiben gespeichert, werden aber nicht angezeigt und nicht eingeplant.
- `shopping`: Haken (Schlüssel = normalisierter Zutatenname, damit Haken Planänderungen überstehen) und eigene Posten pro Plan
- `sessions`: Kochtrainer-Durchläufe (Gesamtzeit, Zeit je Schritt, Notiz; Sterne-Bewertung nur noch in alten Einträgen)
- `photos` (Schlüssel `recipeId`): `type`, `full`, `thumb` als ArrayBuffer (nicht Blob: Safari/Tests). `recipe.photo` ist nur ein Zeitstempel, damit Listen ohne Bilddaten wissen, ob es ein Foto gibt, und neu laden, wenn es sich ändert. Rezept/Kochbuch löschen löscht die Fotos mit.
- `meta`: z. B. `seedVersion`
- Version 7 wiederholt das nach Umbenennungen im Katalog (Puderzucker > Staubzucker). Wird ein Produkt umbenannt: neue Version mit `normalizeAll`.
- Version 6 vereinheitlicht die Zutatennamen aller Rezepte (`normalizeIngredients`). Haken der Einkaufsliste hängen am Produktnamen.
- Version 5 legt `photos` an.
- Version 4 wandelt `cookbookId` in `cookbookIds` um. Kochbuch löschen "mit Rezepten" löscht nur Rezepte, die in keinem anderen Kochbuch stehen. Dateien tragen `cookbookRefs` (alte Dateien `cookbookRef`); ein bekanntes Rezept tritt beim Import den Kochbüchern der Datei bei.
- Version 3 wandelt die alte Tageszahl in eine Liste von Wochentagen um.
- Version 2 wandelt deutsche Kategorie-/Einheitentexte aus Version 1 in Ids/Codes um.

## Entscheidungen
- Router: `HashRouter` (GitHub Pages ohne Rewrite). Kochmodus liegt außerhalb der AppShell (Vollbild).
- KI-Import über JSON mit englischen Schlüsseln (title, ingredients, steps, trainer …), Inhalte in der App-Sprache. Eine Prompt je Sprache (`PROMPTS`), angezeigt wird die der App-Sprache. Parser akzeptiert auch deutsche Schlüssel, Codeblöcke, Text drumherum, Arrays, Kommazahlen, Brüche, Zutaten als Textzeilen. Fehlende Werte werden mit Warnung ergänzt.
- Prompt ändern: `src/import/prompt.ts`; Test prüft, dass das Beispiel in der Prompt vom Parser akzeptiert wird.
- Einheiten werden normalisiert (Esslöffel → EL), damit die Einkaufsliste zusammenfassen kann.
- Plan-Layout: < md Tages-Tabs, ab md Spalten nebeneinander (seitlich scrollbar, `data-scroll-x`), ab xl alle 7 Tage ohne Scrollen.
- Generator: Gänge pro Mahlzeit als Kategorien-Liste, keine Wiederholung bis eine Kategorie ausgeschöpft ist, Optionen in localStorage.
- Mengen: Stück/Löffel als Brüche, Gewichte/Volumen gerundet (`src/recipes/format.ts`).
- Startdaten: `SEED_VERSION` in `seed.ts`. Neue Rezepte in `seed/de.json` ergänzen und Version erhöhen; bestehende Datenbanken bekommen nur fehlende Kochbücher/Rezepte (Abgleich über Titel), vom Nutzer geleerte Datenbanken werden nicht neu befüllt.
- Timer laufen unabhängig vom Schritt weiter; fertige Timer klingeln alle 15 s, bis man sie beendet. Solange ein Timer läuft oder klingelt, bleibt der Bildschirm an (Wake Lock). Endet ein Timer, während die App verdeckt ist, kommt eine Systemmitteilung (Erlaubnis wird beim ersten Timerstart erfragt; `public/sw-notify.js` holt die App beim Antippen nach vorn). Gesperrte oder pausierte Web-Apps können grundsätzlich keinen Ton ausgeben.
- Kochtrainer misst die Zeit je Schritt über Zeitstempel (Pause zählt nicht). "Meiste Zeit" zieht die angegebene Wartezeit des Schritts ab und erscheint erst ab 30 s Mehrzeit.
- Kochbuch-Ansicht: Kapitel in Menüreihenfolge (`CATEGORIES`), darin alphabetisch. Bibliothek: angepinnte Kochbücher zuerst, sonst alphabetisch.
- Teilen: Dateien sind `.html` (lesbar ohne App, Daten im `<script id="kochbuch-data">`), weil Messenger und die Web-Share-API `.json` oft ablehnen. Ids werden zu `ref`s; Rezepte durchlaufen beim Import den KI-Parser (fremde Dateien sind nicht vertrauenswürdig). Gleiche Rezepte (Titel + Schritte) werden nicht doppelt angelegt, Kochbücher mit gleichem Titel zusammengeführt. Format ändern: `format` erhöhen und alte Dateien weiter lesen (Test mit `src/import/fixtures/share-recipe.html`).
- Stichworte: klein geschrieben, Leerzeichen zusammengefasst, max. 30 Zeichen. Jedes Speichern (Editor, KI-Import, Datei-Import) merkt neue Stichworte in `meta.tags`, damit sie nach dem Löschen des letzten Rezepts bleiben. Filter in der Rezeptliste per `?tag=` (mehrere = alle müssen passen).
- Nährwerte: immer pro Portion gespeichert und angezeigt; der Portionen-Regler ändert nur die Gesamtsumme. Prüfung: kcal ≈ 4·Eiweiß + 4·KH + 9·Fett (Abweichung > 20 % bzw. 50 kcal), unrealistische Werte. KI-Import verlangt den Haken "Nährwerte geprüft". Startrezepte: berechnet aus den Zutatenmengen mit Werten je 100 g (Seed-Version 3 ergänzt sie in bestehenden Datenbanken, eigene Werte bleiben).
- Farben nur über Variablen: `bg`, `surface`, `text`, `muted`, `accent`, dazu `danger`, `warn`, `ok` für Hinweise. Keine festen Textfarben wie `text-red-300`, sonst sind helle Themes unlesbar. Weckertöne werden per Web Audio erzeugt (offline, keine Dateien).
- Favoriten (`recipe.favorite`) und Anpinnen (`cookbook.pinned`) sind persönlich: nur eine Sicherung bringt sie zurück, geteilte Dateien übernehmen sie nicht. Der Editor behält beim Speichern Felder, die er nicht zeigt (Favorit, Sprache).
- Navigation: Handy unten 5 Reiter (Start, Bibliothek, Rezepte, Wochenplan, Einkauf); "Hinzufügen" und Einstellungen als Knöpfe im Kopf von Start und Bibliothek, ab md in der Seitenleiste.
- Sicherung "Alles ersetzen" setzt `seedVersion`, damit die Startkochbücher nicht zurückkommen.
- Englisch: am Ende UI-Texte auslagern, `'en'` in `ENABLED_LANGUAGES`, Startrezepte als `seed/en.json`.
- Installation: `beforeinstallprompt` wird in `src/pwa/install.ts` früh abgefangen (Knopf "Installieren"); iPhone/iPad bekommen die Schritte "Teilen → Zum Home-Bildschirm". Hinweis in der Bibliothek ausblendbar, auf "Daten & Sicherung" immer sichtbar, solange nicht installiert.
- Unit-Tests aus PowerShell starten: in Git Bash lädt Vitest wegen der Laufwerksschreibweise (/c/ statt C:) doppelt und alle Dateien scheitern.
- Unterpfad lokal testen: `MSYS_NO_PATHCONV=1 BASE_PATH=/Cook-Book/ npm run test:e2e` (Git Bash verbiegt sonst den Pfad).
- Icons: `public/icon.svg` ändern, dann `npm run generate-pwa-assets`.
- Veröffentlichung: Repo `johann-koch/Cook-Book` (öffentlich), Push auf `main` → Actions → https://johann-koch.github.io/Cook-Book/. Commits mit der noreply-Adresse des Kontos (lokal in `.git/config` gesetzt).

## Phasen
1. Grundgerüst, Bibliothek, Rezept, Kochmodus (fertig)
2. KI-Import + Editor (fertig)
3. Wochenplaner + Generator (fertig)
4. Einkaufsliste (fertig)
5. Backup/Export, Kochbuch umbenennen/löschen, Feinschliff, GitHub Pages (fertig)
6. Ideen aus `docs/IDEEN.md`
7. Englische Oberfläche und Startrezepte
