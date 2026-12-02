# Ideen

Geordnet nach Bereich, innerhalb nach Wichtigkeit. (N) = Wunsch des Nutzers, (C) = Vorschlag von Claude.

## Startseite
- (N) Startseite mit aktuellem Wochenplan (heute zuerst), Lieblingsrezepten und angepinnten Kochbüchern. Bibliothek bleibt als eigener Bereich.
- (N) Rezepte als Favorit markieren, Kochbücher anpinnen (beides auch als Filter in der Rezeptliste).
- (C) "Heute kochen": nächste geplante Mahlzeit mit einem Tipp direkt in Kochmodus/Kochtrainer.

## Tags
- (N) Hauptkategorie bleibt, dazu beliebig viele Tags: vorgegebene Liste (z. B. onepot, low calorie, high protein, auflauf, vegetarisch, vegan, schnell, meal prep, glutenfrei, laktosefrei) plus eigene Tags.
- (N) Eigene Tags gelten in der ganzen Datenbank. Kommt ein unbekannter Tag mit einem importierten oder geteilten Rezept, existiert er danach ebenfalls überall.
- (N) Tags im Editor (manuell und beim Bearbeiten) als Auswahl-Chips ändern, neue Tags direkt eintippen.
- (N) Prompt nennt die vorgegebenen Tags je Sprache, die KI darf eigene ergänzen.
- (C) Tag-Filter in Rezeptliste und im Generator ("nur high protein", "keine Aufläufe").
- (C) Tags umbenennen/zusammenführen auf der Einstellungsseite (z. B. "lowcarb" und "low carb").

## Nährwerte
- (N) Nährwerte für alle Rezepte, auch für die Startrezepte: kcal, Eiweiß, Kohlenhydrate, Fett (optional Ballaststoffe, Zucker, Salz).
- (N) Anzeige immer **pro Portion**, passend zur gewählten Portionszahl (Gesamtmenge wird skaliert, pro Portion bleibt gleich).
- (N) Prompt: KI berechnet pro Zutat aus der tatsächlichen Menge und teilt durch die Portionen; Rechenweg kurz mitliefern, damit er geprüft werden kann. Werte als "geschätzt" kennzeichnen.
- (N) Beim Import Nährwerte anzeigen und bestätigen lassen (Plausibilitätsprüfung: kcal ≈ 4·Eiweiß + 4·KH + 9·Fett; Warnung bei starker Abweichung oder unrealistischen Werten pro Portion).
- (C) Im Wochenplan Tagessumme pro Person; Generator-Option "max. kcal pro Tag" oder "high protein bevorzugen".

## Einstellungen (eigene Seite)
- (N) Themes: Dunkel, Hell, System, dazu z. B. Warm/Sepia und hoher Kontrast; Akzentfarbe wählbar.
- (N) Schriftgröße (mehrere Stufen, wirkt auch im Kochmodus).
- (N) Sprache (sobald Englisch fertig ist).
- (N) Weckerton für Timer: 5 Töne zur Auswahl, mit Probehören. Keine Sprachausgabe.
- (C) Weitere: Standard-Personenzahl für neue Pläne, Tipps im Rezept immer aufgeklappt, Timer-Wiederholung (alle 15/30/60 s), Mitteilungen an/aus, Bildschirm im Kochmodus anlassen an/aus, Hinweise zurücksetzen, Link zu Daten & Sicherung.

## Fotos und Cover
- (N) Eigene Fotos: nach dem Kochen ein Foto aus Galerie oder Kamera zum Rezept hochladen (lokal als Blob, vorher verkleinert, einfacher Zuschnitt).
- (N) Eigene Cover für Kochbücher und Wochenpläne (Foto statt Farbverlauf).
- (C) Fotos beim Teilen optional mitschicken (Datei wird größer; Schalter "mit Fotos").

## Wochenplan
- (C) Reste einplanen: "doppelt kochen" trägt die zweite Hälfte automatisch am nächsten Tag ein, die Einkaufsliste zählt nur einmal.
- (C) Mehrere Rezepte gleichzeitig kochen: gemeinsamer Ablauf für ein Abendessen (Suppe + Hauptgang), Timer und Schritte verzahnt; passt zum Kochtrainer.
- Wochenplan: Rezepte per Ziehen zwischen Tagen verschieben.
- Wochenplan mit echtem Datum (Kalenderwoche) statt Mo–So.
- Generator: Stichwort-Filter (siehe Tags), selten Gekochtes und Favoriten bevorzugen (C).

## Einkaufsliste
- Einkaufsliste nach Supermarkt-Abteilungen sortieren (Obst & Gemüse, Kühlregal, Vorrat ...).
- (C) Vorrat merken: Was immer da ist (Salz, Öl, Reis ...), wird automatisch abgehakt.
- (C) Einkaufsliste über mehrere Wochenpläne zusammenfassen.

## Rezepte
- (C) Persönliche Notiz pro Rezept ("nächstes Mal weniger Salz"), getrennt von den Trainer-Notizen.
- (C) Druckansicht / PDF eines Rezepts für die Küche.
- Einstellung "Tipps immer aufgeklappt" für Anfänger (siehe Einstellungen).
- (C) Rückgängig-Hinweis nach dem Löschen (statt nur Rückfrage).

## Import und Teilen
- Ganzes Kochbuch auf einmal importieren (KI gibt Array mit allen Rezepten aus).
- Foto statt Text: Kochbuchseite fotografieren, KI mit Bildeingabe nutzt dieselbe Prompt.
- Android: App als Teilen-Ziel registrieren (Web Share Target), damit "Teilen an Kochbuch" aus WhatsApp direkt importiert. iOS unterstützt das für Web-Apps nicht.

## Erledigt
- Timer im Hintergrund: Bildschirm bleibt an, Systemmitteilung, Hinweis zu Tastensperre.
