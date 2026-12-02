import { lang, type Lang } from './i18n';

/** Language-neutral ids stored in the database. */
export const CATEGORIES = ['breakfast', 'starter', 'soup', 'salad', 'main', 'side', 'dessert', 'baking', 'snack', 'drink'] as const;
export type Category = (typeof CATEGORIES)[number];

export const MEALS = ['fruehstueck', 'mittag', 'abend'] as const;
export type Meal = (typeof MEALS)[number];

/** Unit codes; anything else is stored as free text. */
export const UNITS = [
  'g', 'kg', 'mg', 'ml', 'cl', 'dl', 'l',
  'tbsp', 'tsp', 'pc', 'pinch', 'knifetip', 'bunch', 'can', 'pack', 'cup', 'tub', 'slice', 'sprig', 'clove', 'leaf', 'handful',
] as const;
export type UnitCode = (typeof UNITS)[number];

interface Labels {
  categories: Record<Category, string>;
  meals: Record<Meal, string>;
  difficulty: Record<1 | 2 | 3, string>;
  daysShort: string[];
  daysLong: string[];
  units: Record<UnitCode, string>;
}

const METRIC = { g: 'g', kg: 'kg', mg: 'mg', ml: 'ml', cl: 'cl', dl: 'dl', l: 'l' } as const;

export const LABELS: Record<Lang, Labels> = {
  de: {
    categories: {
      breakfast: 'Frühstück',
      starter: 'Vorspeise',
      soup: 'Suppe',
      salad: 'Salat',
      main: 'Hauptgericht',
      side: 'Beilage',
      dessert: 'Dessert',
      baking: 'Backen',
      snack: 'Snack',
      drink: 'Getränk',
    },
    meals: { fruehstueck: 'Frühstück', mittag: 'Mittag', abend: 'Abend' },
    difficulty: { 1: 'Einfach', 2: 'Mittel', 3: 'Anspruchsvoll' },
    daysShort: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    daysLong: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
    units: {
      ...METRIC,
      tbsp: 'EL', tsp: 'TL', pc: 'Stk', pinch: 'Prise', knifetip: 'Msp', bunch: 'Bund', can: 'Dose', pack: 'Pck',
      cup: 'Tasse', tub: 'Becher', slice: 'Scheibe', sprig: 'Zweig', clove: 'Zehe', leaf: 'Blatt', handful: 'Handvoll',
    },
  },
  en: {
    categories: {
      breakfast: 'Breakfast',
      starter: 'Starter',
      soup: 'Soup',
      salad: 'Salad',
      main: 'Main course',
      side: 'Side dish',
      dessert: 'Dessert',
      baking: 'Baking',
      snack: 'Snack',
      drink: 'Drink',
    },
    meals: { fruehstueck: 'Breakfast', mittag: 'Lunch', abend: 'Dinner' },
    difficulty: { 1: 'Easy', 2: 'Medium', 3: 'Advanced' },
    daysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    daysLong: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    units: {
      ...METRIC,
      tbsp: 'tbsp', tsp: 'tsp', pc: 'pc', pinch: 'pinch', knifetip: 'knife tip', bunch: 'bunch', can: 'can', pack: 'pack',
      cup: 'cup', tub: 'tub', slice: 'slice', sprig: 'sprig', clove: 'clove', leaf: 'leaf', handful: 'handful',
    },
  },
};

const L = LABELS[lang];
export const CATEGORY_LABEL = L.categories;
export const MEAL_LABEL = L.meals;
export const DIFFICULTY_LABEL = L.difficulty;
export const DAY_SHORT = L.daysShort;
export const DAY_LONG = L.daysLong;

/** Display text of a stored unit (code or free text). */
export const unitLabel = (unit: string | undefined): string => (unit ? (L.units[unit as UnitCode] ?? unit) : '');
