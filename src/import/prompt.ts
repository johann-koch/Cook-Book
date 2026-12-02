import { CATEGORIES } from '../db/db';
import { KNOWN_UNITS } from '../recipes/units';

/** Works with any chat AI: plain instructions, one fixed JSON shape, an example. */
export const IMPORT_PROMPT = `Du wandelst Rezepte in ein festes JSON-Format für eine Kochbuch-App um.

AUFGABE
Lies das Rezept (oder die Rezepte) am Ende dieser Nachricht und gib es als JSON zurück.

AUSGABE
- Antworte NUR mit dem JSON. Kein Text davor oder danach, keine Erklärung, kein Markdown, kein Codeblock.
- Ein Rezept: ein JSON-Objekt. Mehrere Rezepte: ein JSON-Array mit einem Objekt pro Rezept.
- Verwende in Texten keine doppelten Anführungszeichen, nur einfache ('so').

FELDER
- titel: Name des Rezepts.
- beschreibung: 1 kurzer Satz, was das Gericht ausmacht.
- kategorie: genau einer dieser Werte: ${CATEGORIES.join(', ')}.
- portionen: Zahl.
- vorbereitung_min: aktive Arbeitszeit in Minuten (Zahl).
- kochzeit_min: Koch-, Back-, Ruhe- und Wartezeit in Minuten (Zahl, 0 wenn keine).
- schwierigkeit: 1 = einfach, 2 = mittel, 3 = anspruchsvoll.
- tags: 2 bis 5 kurze Stichworte in Kleinbuchstaben, z. B. vegetarisch, schnell, italienisch.
- quelle: Buchtitel und Seite, falls im Text genannt, sonst weglassen.
- zutaten: Liste. Jede Zutat: menge (Zahl mit Punkt als Dezimaltrenner, z. B. 0.5; weglassen bei 'nach Geschmack'), einheit (eine von: ${KNOWN_UNITS.join(', ')}; weglassen wenn keine), name (nur die Zutat, z. B. 'Zwiebel'), hinweis (optional, z. B. 'fein gewürfelt'), gruppe (optional, nur wenn das Rezept Zutaten in Abschnitte teilt, z. B. 'Für die Soße').
- schritte: Liste in der richtigen Reihenfolge. Jeder Schritt: text, minuten (optional, nur wenn man in diesem Schritt eine Zeit abwarten muss, z. B. Kochen, Backen, Ruhen), tipp (optional).

REGELN
- Schreibe alles auf Deutsch, auch wenn das Original in einer anderen Sprache ist. Rechne Cups, Unzen und Fahrenheit in g, ml und °C um.
- Übernimm Mengen und Zutaten genau. Erfinde keine Zutaten und ändere das Rezept nicht.
- Teile die Zubereitung in kurze, klare Schritte: ein Arbeitsgang pro Schritt, im Imperativ ('Zwiebel schälen und fein würfeln.'). Nenne in jedem Schritt Hitze, Zeit und woran man erkennt, dass es fertig ist, soweit das Original das hergibt.
- tipp: Füge bei Schritten, an denen Anfänger oft Fehler machen, einen kurzen Tipp hinzu: Fachbegriffe erklären, typische Fehler vermeiden, Profi-Kniffe. Nicht bei jedem Schritt, nur wo es hilft.
- Fehlen Zeiten oder Portionen im Original, schätze sie sinnvoll.

BEISPIEL (nur zur Form)
{"titel":"Rührei","beschreibung":"Cremiges Rührei in 5 Minuten.","kategorie":"Frühstück","portionen":2,"vorbereitung_min":2,"kochzeit_min":3,"schwierigkeit":1,"tags":["vegetarisch","schnell"],"zutaten":[{"menge":4,"einheit":"Stk","name":"Eier"},{"menge":1,"einheit":"EL","name":"Butter"},{"name":"Salz"},{"name":"Schnittlauch","hinweis":"in Röllchen"}],"schritte":[{"text":"Eier in einer Schüssel mit einer Prise Salz verquirlen."},{"text":"Butter in einer Pfanne bei mittlerer Hitze schmelzen, Eier hineingeben und unter langsamem Rühren stocken lassen, bis sie fast fest, aber noch glänzend sind.","minuten":3,"tipp":"Pfanne früh vom Herd nehmen: Die Restwärme gart die Eier weiter."},{"text":"Mit Schnittlauch bestreuen und sofort servieren."}]}

REZEPTTEXT
`;
