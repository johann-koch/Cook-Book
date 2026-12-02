import { lang as appLang, type Lang } from '../i18n/i18n';
import { CATEGORIES, LABELS, UNITS } from '../i18n/labels';
import { TAG_PRESETS } from '../tags/presets';
import { PRODUCTS } from '../ingredients/ingredients';

/*
 * One prompt per language. All prompts ask for the same JSON shape with English keys,
 * so the parser is language-independent; only the text values are in the app language.
 * Add a language: add an entry to PROMPTS (and its labels in i18n/labels.ts).
 */

const categoryList = (l: Lang) => CATEGORIES.map((c) => `${c} (${LABELS[l].categories[c]})`).join(', ');
const unitList = (l: Lang) => UNITS.map((u) => LABELS[l].units[u]).join(', ');

const EXAMPLE_DE = {
  title: 'Rührei',
  description: 'Cremiges Rührei in 5 Minuten.',
  category: 'breakfast',
  servings: 2,
  prep_minutes: 2,
  cook_minutes: 3,
  difficulty: 1,
  tags: ['vegetarisch', 'schnell'],
  nutrition: { kcal: 226, protein: 14.3, carbs: 0.8, fat: 18.4, note: 'Eier 220 g: 341 kcal; Butter 15 g: 111 kcal; Summe 452 kcal geteilt durch 2 Portionen' },
  ingredients: [
    { amount: 4, unit: 'Stk', name: 'Ei' },
    { amount: 1, unit: 'EL', name: 'Butter' },
    { name: 'Salz' },
    { name: 'Schnittlauch', note: 'in Röllchen' },
  ],
  steps: [
    { text: 'Eier in einer Schüssel mit einer Prise Salz verquirlen.', speed: 'Mit einer Gabel statt Schneebesen: weniger Abwasch, gleiches Ergebnis.' },
    {
      text: 'Butter in einer Pfanne bei mittlerer Hitze schmelzen, Eier hineingeben und unter langsamem Rühren stocken lassen, bis sie fast fest, aber noch glänzend sind.',
      minutes: 3,
      tip: 'Pfanne früh vom Herd nehmen: Die Restwärme gart die Eier weiter.',
      technique: 'Mit einem Spatel langsam vom Rand zur Mitte schieben, so entstehen große, weiche Flocken.',
      mistake: 'Zu hohe Hitze macht das Ei trocken und gummiartig.',
      check: 'Die Oberfläche glänzt noch feucht, es läuft aber kein flüssiges Ei mehr nach.',
    },
    { text: 'Mit Schnittlauch bestreuen und sofort servieren.' },
  ],
  trainer: {
    target_minutes: 5,
    skills: ['Garen bei niedriger Hitze'],
    mise_en_place: ['Schnittlauch schneiden, bevor die Pfanne heiß wird', 'Teller bereitstellen'],
    workflow: ['Pfanne schon beim Verquirlen auf den Herd stellen'],
    progression: ['Nächstes Mal: ohne Rezept und mit Butter am Ende für extra Cremigkeit'],
  },
};

const EXAMPLE_EN = {
  ...EXAMPLE_DE,
  title: 'Scrambled eggs',
  description: 'Creamy scrambled eggs in 5 minutes.',
  tags: ['vegetarian', 'quick'],
  nutrition: { kcal: 226, protein: 14.3, carbs: 0.8, fat: 18.4, note: 'eggs 220 g: 341 kcal; butter 15 g: 111 kcal; total 452 kcal divided by 2 servings' },
  ingredients: [
    { amount: 4, unit: 'pc', name: 'eggs' },
    { amount: 1, unit: 'tbsp', name: 'butter' },
    { name: 'salt' },
    { name: 'chives', note: 'finely sliced' },
  ],
  steps: [
    { text: 'Beat the eggs in a bowl with a pinch of salt.', speed: 'Use a fork instead of a whisk: less washing up, same result.' },
    {
      text: 'Melt the butter in a pan over medium heat, add the eggs and stir slowly until almost set but still glossy.',
      minutes: 3,
      tip: 'Take the pan off the heat early: the residual heat keeps cooking the eggs.',
      technique: 'Push slowly from the edge to the centre with a spatula to get large, soft curds.',
      mistake: 'Too much heat makes the eggs dry and rubbery.',
      check: 'The surface still looks moist, but no liquid egg runs out any more.',
    },
    { text: 'Sprinkle with chives and serve immediately.' },
  ],
  trainer: {
    target_minutes: 5,
    skills: ['Low-heat cooking'],
    mise_en_place: ['Slice the chives before the pan gets hot', 'Have the plates ready'],
    workflow: ['Put the pan on the heat while you beat the eggs'],
    progression: ['Next time: without the recipe, and finish with a knob of cold butter for extra creaminess'],
  },
};

/** Catalog names, for when there is no database (tests, first start). */
const CATALOG_NAMES = PRODUCTS.filter((p) => !p.skip).map((p) => p.name);

const de = (names: readonly string[], tags: readonly string[]) => `Du wandelst Rezepte in ein festes JSON-Format für eine Kochbuch-App um. Die App hat einen Kochmodus für Anfänger und einen Kochtrainer, der Fortgeschrittene besser und schneller macht.

AUFGABE
Lies das Rezept (oder die Rezepte) am Ende dieser Nachricht und gib es als JSON zurück.

AUSGABE
- Antworte NUR mit dem JSON. Kein Text davor oder danach, keine Erklärung, kein Markdown, kein Codeblock.
- Ein Rezept: ein JSON-Objekt. Mehrere Rezepte: ein JSON-Array mit einem Objekt pro Rezept.
- Die Feldnamen bleiben genau wie unten (englisch). Alle Texte schreibst du auf Deutsch.
- Verwende in Texten keine doppelten Anführungszeichen, nur einfache ('so').

FELDER
- title: Name des Rezepts.
- description: 1 kurzer Satz, was das Gericht ausmacht.
- category: genau einer dieser Werte (nur das englische Wort): ${categoryList('de')}.
- servings: Anzahl Portionen (Zahl).
- prep_minutes: aktive Arbeitszeit in Minuten (Zahl).
- cook_minutes: Koch-, Back-, Ruhe- und Wartezeit in Minuten (Zahl, 0 wenn keine).
- difficulty: 1 = einfach, 2 = mittel, 3 = anspruchsvoll.
- tags: 2 bis 6 kurze Stichworte in Kleinbuchstaben. Nimm zuerst alle passenden aus dieser Liste (genau so geschrieben): ${tags.join(', ')}. Ergänze bei Bedarf eigene, z. B. Küche (italienisch) oder Hauptzutat (pilze).
- source: Buchtitel und Seite, falls im Text genannt, sonst weglassen.
- ingredients: Liste. Jede Zutat: amount (Zahl mit Punkt als Dezimaltrenner, z. B. 0.5; weglassen bei 'nach Geschmack'), unit (eine von: ${unitList('de')}; weglassen wenn keine), name (genau eine Zutat, siehe ZUTATEN), note (optional, z. B. 'fein gewürfelt'), group (optional, nur wenn das Rezept Zutaten in Abschnitte teilt, z. B. 'Für die Soße').
- steps: Liste in der richtigen Reihenfolge. Jeder Schritt:
  - text: die Anweisung.
  - minutes: optional, nur wenn man in diesem Schritt eine Zeit abwarten muss (Kochen, Backen, Ruhen). Die App macht daraus einen Timer.
  - tip: optional, für Anfänger: Fachbegriff erklären oder typischen Anfängerfehler vermeiden.
  - technique: optional, für den Kochtrainer: wie die Technik genau funktioniert (Handhaltung, Hitze, Bewegung).
  - mistake: optional, für den Kochtrainer: der häufigste Fehler in diesem Schritt und wie man ihn vermeidet.
  - speed: optional, für den Kochtrainer: wie man diesen Schritt schneller erledigt.
  - check: optional, für den Kochtrainer: woran man mit Augen, Nase, Ohren oder Fingern erkennt, dass es passt.
- nutrition: Nährwerte für EINE Portion: kcal, protein, carbs, fat (Gramm, Kohlenhydrate ohne Ballaststoffe), optional fiber, sugar, salt (Gramm), dazu note: kurzer Rechenweg (wichtigste Zutaten mit Menge und kcal, Summe, geteilt durch Portionen).
- trainer: Objekt für den Kochtrainer:
  - target_minutes: realistische Gesamtzeit für einen geübten Koch (Zahl).
  - skills: 1 bis 3 Techniken, die man mit diesem Rezept trainiert.
  - mise_en_place: Liste, was man vorbereitet, bevor der Herd an ist.
  - workflow: Liste mit Hinweisen zu Reihenfolge und paralleler Arbeit, die Zeit sparen.
  - progression: Liste, wie man sich beim nächsten Mal steigern kann.

ZUTATEN (wichtig, daraus entsteht die Einkaufsliste)
- name ist genau EINE Zutat in ihrer Grundform, wie auf einem Einkaufszettel. Alles andere kommt in note: Zubereitung ('fein gewürfelt'), Zustand ('zimmerwarm', 'vom Vortag'), Sorte ('mehligkochend', 'Type 405'), 'optional'.
- Keine Alternativen im name: aus 'Milch oder Sahne' oder 'Milch/Sahne' wird name 'Milch', note 'oder Schlagsahne'.
- Nie zwei Zutaten in einem Eintrag: 'Salz und Pfeffer' sind zwei Einträge.
- name in der Einzahl ('Zwiebel', 'Karotte'), auch bei mehreren Stück; die App setzt die Mehrzahl selbst.
- Eier immer mit unit 'Stk': ganze Eier 'Ei', nur Dotter 'Eigelb', nur Eiklar 'Eiweiß'. Die App rechnet daraus die Eier für den Einkauf.
- Konserven mit unit 'Dose' und dem Namen aus der Liste ('gehackte Tomaten', 'Kichererbsen'); frische Tomaten in g oder Stk als 'Tomate'.
- Jede Zutat nur einmal pro Rezept, außer sie steht in verschiedenen Gruppen.
- Diese Namen kennt die App schon. Passt eine Zutat zu einem davon, verwende ihn genau so geschrieben. Nur wenn keiner passt, nimm einen neuen, kurzen Namen:
${names.join(', ')}

REGELN
- Rechne Cups, Unzen und Fahrenheit in g, ml und °C um. Ist das Original in einer anderen Sprache, übersetze es ins Deutsche.
- Übernimm Mengen und Zutaten genau. Erfinde keine Zutaten und ändere das Rezept nicht.
- Teile die Zubereitung in kurze, klare Schritte: ein Arbeitsgang pro Schritt, im Imperativ ('Zwiebel schälen und fein würfeln.'). Nenne Hitze, Zeit und woran man erkennt, dass es fertig ist, soweit das Original das hergibt.
- tip, technique, mistake, speed und check: nur dort, wo sie wirklich helfen, nicht bei jedem Schritt. Kurz und konkret, kein Allgemeinwissen.
- Fehlen Zeiten oder Portionen im Original, schätze sie sinnvoll.
- Nährwerte gründlich berechnen: Für jede Zutat die tatsächliche Menge im Rezept mit üblichen Nährwerten je 100 g verrechnen (Stückzahlen in Gramm umrechnen, z. B. 1 Ei = 55 g, 1 EL Öl = 12 g), alles addieren und durch servings teilen. Frittierfett und Panade nur mit dem Teil, der im Essen bleibt. Kontrolle: kcal ≈ 4 × protein + 4 × carbs + 9 × fat. Nennt das Original Nährwerte, übernimm sie pro Portion.

BEISPIEL (nur zur Form)
${JSON.stringify(EXAMPLE_DE)}

REZEPTTEXT
`;

const en = `You convert recipes into a fixed JSON format for a cookbook app. The app has a cooking mode for beginners and a cooking trainer that makes experienced cooks better and faster.

TASK
Read the recipe (or recipes) at the end of this message and return it as JSON.

OUTPUT
- Reply ONLY with the JSON. No text before or after, no explanation, no Markdown, no code block.
- One recipe: one JSON object. Several recipes: a JSON array with one object per recipe.
- Keep the field names exactly as below. Write all texts in English.
- Do not use double quotes inside texts, only single quotes ('like this').

FIELDS
- title: name of the recipe.
- description: 1 short sentence on what makes the dish.
- category: exactly one of these values: ${CATEGORIES.join(', ')}.
- servings: number of servings (number).
- prep_minutes: active working time in minutes (number).
- cook_minutes: cooking, baking, resting and waiting time in minutes (number, 0 if none).
- difficulty: 1 = easy, 2 = medium, 3 = advanced.
- tags: 2 to 6 short lowercase keywords. First take every fitting one from this list (spelled exactly like this): ${TAG_PRESETS.en.join(', ')}. Add your own if useful, e.g. cuisine (italian) or main ingredient (mushrooms).
- source: book title and page if mentioned in the text, otherwise omit.
- ingredients: list. Each ingredient: amount (number with a decimal point, e.g. 0.5; omit for 'to taste'), unit (one of: ${unitList('en')}; omit if none), name (exactly one ingredient in its basic form, singular, e.g. 'onion'; alternatives and descriptions go into note, 'salt and pepper' are two entries), note (optional, e.g. 'finely diced' or 'or cream'), group (optional, only if the recipe splits ingredients into sections, e.g. 'For the sauce').
- steps: list in the correct order. Each step:
  - text: the instruction.
  - minutes: optional, only if this step involves waiting for a time (cooking, baking, resting). The app turns it into a timer.
  - tip: optional, for beginners: explain a term or avoid a typical beginner mistake.
  - technique: optional, for the trainer: exactly how the technique works (hand position, heat, movement).
  - mistake: optional, for the trainer: the most common mistake in this step and how to avoid it.
  - speed: optional, for the trainer: how to get this step done faster.
  - check: optional, for the trainer: how you can tell by sight, smell, sound or touch that it is right.
- nutrition: values for ONE serving: kcal, protein, carbs, fat (grams, carbs without fiber), optional fiber, sugar, salt (grams), plus note: a short calculation path (main ingredients with amount and kcal, total, divided by servings).
- trainer: object for the cooking trainer:
  - target_minutes: realistic total time for a practised cook (number).
  - skills: 1 to 3 techniques this recipe trains.
  - mise_en_place: list of what to prepare before the heat goes on.
  - workflow: list of hints on order and parallel work that save time.
  - progression: list of how to level up next time.

RULES
- Convert cups, ounces and Fahrenheit to g, ml and °C. If the original is in another language, translate it into English.
- Keep amounts and ingredients exactly. Do not invent ingredients or change the recipe.
- Split the method into short, clear steps: one action per step, in the imperative ('Peel and finely dice the onion.'). State heat, time and how to tell it is done, as far as the original allows.
- tip, technique, mistake, speed and check: only where they really help, not on every step. Short and specific, no general knowledge.
- If times or servings are missing in the original, estimate them sensibly.
- Calculate nutrition thoroughly: for each ingredient, take the actual amount in the recipe with common values per 100 g (convert pieces to grams, e.g. 1 egg = 55 g, 1 tbsp oil = 12 g), add everything up and divide by servings. For deep-frying fat and breading count only the part that stays in the food. Check: kcal ≈ 4 × protein + 4 × carbs + 9 × fat. If the original gives nutrition values, use them per serving.

EXAMPLE (format only)
${JSON.stringify(EXAMPLE_EN)}

RECIPE TEXT
`;

/** The prompt for a language; `names` are the ingredient names the app already uses (German only, see knownIngredientNames). */
export function buildPrompt(language: Lang, names: readonly string[] = CATALOG_NAMES, tags: readonly string[] = TAG_PRESETS[language]): string {
  return language === 'de' ? de(names, tags) : en;
}

export const PROMPTS: Record<Lang, string> = { de: buildPrompt('de'), en: buildPrompt('en') };

/** The prompt shown in the app, in the app language, with the ingredient names and tags of this device. */
export const importPrompt = (names?: readonly string[], tags?: readonly string[]) => buildPrompt(appLang, names, tags);
