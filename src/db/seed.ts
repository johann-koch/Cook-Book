import { db, type Recipe } from './db';

type SeedRecipe = Omit<Recipe, 'id' | 'cookbookId' | 'createdAt'>;

export const SEED_RECIPES: SeedRecipe[] = [
  {
    title: 'Overnight Oats mit Beeren',
    description: 'Cremiges Frühstück, am Vorabend in 5 Minuten vorbereitet.',
    category: 'Frühstück',
    servings: 2,
    prepMinutes: 5,
    cookMinutes: 0,
    difficulty: 1,
    tags: ['vegetarisch', 'vorbereiten', 'schnell'],
    ingredients: [
      { name: 'Haferflocken (zart)', amount: 100, unit: 'g' },
      { name: 'Milch oder Haferdrink', amount: 200, unit: 'ml' },
      { name: 'Naturjoghurt', amount: 150, unit: 'g' },
      { name: 'Honig oder Ahornsirup', amount: 1, unit: 'EL' },
      { name: 'Chiasamen', amount: 1, unit: 'EL', note: 'optional' },
      { name: 'Salz', amount: 1, unit: 'Prise' },
      { name: 'Beeren (frisch oder TK)', amount: 150, unit: 'g' },
    ],
    steps: [
      {
        text: 'Haferflocken, Milch, Joghurt, Honig, Chiasamen und Salz in einer Schüssel gründlich verrühren.',
        tip: 'Die Prise Salz schmeckt man nicht heraus, sie macht das Ganze aber runder.',
      },
      { text: 'Die Mischung auf zwei Gläser mit Deckel verteilen.' },
      {
        text: 'Gläser verschließen und über Nacht, mindestens aber 4 Stunden, in den Kühlschrank stellen.',
        minutes: 240,
        tip: 'Die Flocken saugen die Flüssigkeit auf und werden weich. Ist es dir morgens zu fest, einen Schuss Milch unterrühren.',
      },
      {
        text: 'Morgens die Beeren darauf verteilen und sofort essen.',
        tip: 'TK-Beeren am Vorabend direkt obenauf geben: Über Nacht tauen sie auf und färben die Oats.',
      },
    ],
  },
  {
    title: 'Kürbissuppe mit Ingwer',
    description: 'Samtige Hokkaido-Suppe, der Kürbis muss nicht geschält werden.',
    category: 'Suppe',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 25,
    difficulty: 2,
    tags: ['vegetarisch', 'herbst'],
    ingredients: [
      { name: 'Hokkaido-Kürbis', amount: 1000, unit: 'g', note: 'ca. 1 kleiner Kürbis' },
      { name: 'Zwiebel', amount: 1, unit: 'Stk' },
      { name: 'Knoblauchzehe', amount: 1, unit: 'Stk' },
      { name: 'Ingwer', amount: 20, unit: 'g' },
      { name: 'Olivenöl', amount: 2, unit: 'EL' },
      { name: 'Gemüsebrühe', amount: 800, unit: 'ml' },
      { name: 'Kokosmilch', amount: 200, unit: 'ml' },
      { name: 'Salz' },
      { name: 'Pfeffer' },
      { name: 'Kürbiskerne', amount: 2, unit: 'EL', group: 'Zum Servieren' },
    ],
    steps: [
      {
        text: 'Kürbis waschen, halbieren und die Kerne mit einem Löffel herauskratzen. Das Fruchtfleisch mit Schale in ca. 3 cm große Würfel schneiden.',
        tip: 'Hokkaido-Schale wird beim Kochen weich. Bei anderen Sorten (z. B. Butternut) die Schale vorher abschälen.',
      },
      { text: 'Zwiebel und Knoblauch schälen und fein würfeln. Ingwer schälen und fein reiben.', tip: 'Ingwer lässt sich am einfachsten mit der Kante eines Teelöffels schälen.' },
      {
        text: 'Öl in einem großen Topf bei mittlerer Hitze erhitzen. Zwiebel darin 3 Minuten glasig dünsten, dann Knoblauch und Ingwer 1 Minute mitdünsten.',
        minutes: 4,
        tip: 'Glasig heißt: durchscheinend, aber noch nicht braun. Knoblauch verbrennt schnell und wird dann bitter.',
      },
      { text: 'Kürbiswürfel zugeben und 2 Minuten unter Rühren anschwitzen.', minutes: 2 },
      {
        text: 'Brühe angießen, aufkochen und zugedeckt bei kleiner Hitze 20 Minuten köcheln, bis der Kürbis ganz weich ist.',
        minutes: 20,
        tip: 'Test: Ein Würfel lässt sich mit einer Gabel mühelos zerdrücken.',
      },
      {
        text: 'Kokosmilch zugeben und alles mit dem Stabmixer fein pürieren.',
        tip: 'Topf dafür vom Herd nehmen und den Mixer erst einschalten, wenn er eingetaucht ist, sonst spritzt es. Profis passieren die Suppe zusätzlich durch ein feines Sieb.',
      },
      {
        text: 'Mit Salz und Pfeffer abschmecken. Kürbiskerne in einer trockenen Pfanne 2 Minuten rösten und über die Suppe streuen.',
        minutes: 2,
        tip: 'Zu dick? Etwas Brühe nachgießen. Ein Spritzer Zitronensaft hebt den Geschmack.',
      },
    ],
  },
  {
    title: 'Spaghetti Carbonara',
    description: 'Das Original aus Rom: ohne Sahne, nur Ei, Käse und Guanciale.',
    category: 'Hauptgericht',
    servings: 2,
    prepMinutes: 10,
    cookMinutes: 15,
    difficulty: 3,
    tags: ['italienisch', 'pasta', 'klassiker'],
    ingredients: [
      { name: 'Spaghetti', amount: 200, unit: 'g' },
      { name: 'Guanciale', amount: 100, unit: 'g', note: 'ersatzweise Pancetta' },
      { name: 'Eigelb', amount: 3, unit: 'Stk' },
      { name: 'Ei', amount: 1, unit: 'Stk' },
      { name: 'Pecorino Romano, fein gerieben', amount: 50, unit: 'g' },
      { name: 'Schwarzer Pfeffer, frisch gemahlen' },
      { name: 'Salz', note: 'für das Nudelwasser' },
    ],
    steps: [
      {
        text: 'Reichlich Wasser aufkochen und salzen. Guanciale in 1 cm breite Streifen schneiden.',
        tip: 'Pro 100 g Nudeln 1 l Wasser und 10 g Salz. Das Wasser soll schmecken wie leichte Brühe.',
      },
      {
        text: 'Eigelbe, Ei, den Pecorino und reichlich Pfeffer in einer Schüssel zu einer dicken Creme verrühren.',
      },
      {
        text: 'Guanciale in einer kalten, großen Pfanne ohne Öl bei mittlerer Hitze 8 Minuten auslassen, bis es knusprig ist. Pfanne vom Herd nehmen.',
        minutes: 8,
        tip: 'In der kalten Pfanne starten: So schmilzt das Fett langsam aus, bevor das Fleisch bräunt.',
      },
      { text: 'Spaghetti nach Packungsangabe minus 1 Minute kochen.', minutes: 9 },
      {
        text: 'Eine Tasse Nudelwasser abschöpfen. Spaghetti mit einer Zange direkt in die Pfanne zum Guanciale geben und gut schwenken.',
        tip: 'Das stärkehaltige Nudelwasser ist der Schlüssel für eine cremige Soße, nicht wegschütten.',
      },
      {
        text: '2 EL Nudelwasser in die Eiercreme rühren. Dann die Creme über die Nudeln geben und alles 1 Minute kräftig schwenken, bis eine glänzende Soße entsteht.',
        minutes: 1,
        tip: 'Die Pfanne darf nicht mehr auf der heißen Platte stehen, sonst stockt das Ei zu Rührei. Ideal sind ca. 65 °C: Die Soße bindet, ohne zu gerinnen. Zu dick: Nudelwasser nachgeben.',
      },
      { text: 'Sofort auf vorgewärmte Teller verteilen, mit Pecorino und Pfeffer bestreuen.' },
    ],
  },
];

/** Fills an empty database with a starter cookbook. Safe to call on every start. */
export async function seedIfEmpty(): Promise<void> {
  await db.transaction('rw', db.cookbooks, db.recipes, async () => {
    if ((await db.cookbooks.count()) > 0 || (await db.recipes.count()) > 0) return;
    const now = Date.now();
    const cookbookId = await db.cookbooks.add({
      title: 'Starter',
      description: 'Drei Testrezepte zum Ausprobieren.',
      color: '#c8553d',
      createdAt: now,
    });
    await db.recipes.bulkAdd(SEED_RECIPES.map((r, i) => ({ ...r, cookbookId, createdAt: now + i }) as Recipe));
  });
}
