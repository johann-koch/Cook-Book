import { CATEGORIES, LABELS, type Category } from '../i18n/labels';

const EXTRA_ALIASES: Record<string, Category> = {
  hauptspeise: 'main', hauptgang: 'main', 'main course': 'main', 'main dish': 'main', entree: 'main', dinner: 'main',
  nachspeise: 'dessert', nachtisch: 'dessert', süßspeise: 'dessert', sweets: 'dessert',
  kuchen: 'baking', gebäck: 'baking', brot: 'baking', torte: 'baking', bread: 'baking', cake: 'baking',
  eintopf: 'soup', stew: 'soup', suppen: 'soup', soups: 'soup',
  vorspeisen: 'starter', appetizer: 'starter', appetiser: 'starter',
  salate: 'salad', salads: 'salad',
  beilagen: 'side', side: 'side', sides: 'side',
  getränke: 'drink', drinks: 'drink', beverage: 'drink',
  snacks: 'snack', fingerfood: 'snack',
  brunch: 'breakfast',
};

const ALIASES: Record<string, Category> = (() => {
  const map: Record<string, Category> = { ...EXTRA_ALIASES };
  for (const c of CATEGORIES) map[c] = c;
  for (const labels of Object.values(LABELS)) for (const c of CATEGORIES) map[labels.categories[c].toLocaleLowerCase('de-DE')] = c;
  return map;
})();

/** Category id from an id or a label/synonym in any supported language. */
export function categoryFromText(text: string | undefined): Category | undefined {
  const s = text?.trim().toLocaleLowerCase('de-DE');
  return s ? ALIASES[s] : undefined;
}
