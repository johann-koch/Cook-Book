import { LABELS, UNITS, type UnitCode } from '../i18n/labels';

/** Extra spellings on top of every language's labels. */
const EXTRA_ALIASES: Record<string, UnitCode> = {
  gr: 'g', gramm: 'g', gram: 'g', grams: 'g',
  kilo: 'kg', kilogramm: 'kg', kilogram: 'kg',
  milliliter: 'ml', millilitre: 'ml',
  liter: 'l', litre: 'l', liters: 'l',
  'el.': 'tbsp', esslöffel: 'tbsp', essl: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tbs: 'tbsp',
  'tl.': 'tsp', teelöffel: 'tsp', teel: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  'stk.': 'pc', stück: 'pc', stueck: 'pc', st: 'pc', 'st.': 'pc', piece: 'pc', pieces: 'pc', pcs: 'pc',
  prisen: 'pinch', pinches: 'pinch',
  'msp.': 'knifetip', messerspitze: 'knifetip',
  dosen: 'can', tin: 'can', cans: 'can',
  'pck.': 'pack', päckchen: 'pack', packung: 'pack', packet: 'pack', package: 'pack',
  tassen: 'cup', cups: 'cup',
  scheiben: 'slice', slices: 'slice',
  zweige: 'sprig', sprigs: 'sprig',
  zehen: 'clove', cloves: 'clove',
  blätter: 'leaf', leaves: 'leaf',
  bunde: 'bunch', bunches: 'bunch',
  handvoll: 'handful',
};

const ALIASES: Record<string, UnitCode> = (() => {
  const map: Record<string, UnitCode> = { ...EXTRA_ALIASES };
  for (const code of UNITS) map[code] = code;
  for (const labels of Object.values(LABELS)) for (const code of UNITS) map[labels.units[code].toLowerCase()] = code;
  return map;
})();

/** Unit code for known units in any language, otherwise the trimmed text; undefined when empty. */
export function normalizeUnit(unit: string | undefined): string | undefined {
  const u = unit?.trim();
  if (!u) return undefined;
  return ALIASES[u.toLocaleLowerCase('de-DE')] ?? u;
}

export const isUnitCode = (u: string | undefined): u is UnitCode => !!u && (UNITS as readonly string[]).includes(u);

/** Counted units get fractions when scaled, weights and volumes get round numbers. */
export const COUNT_UNITS = new Set<string>(['pc', 'tbsp', 'tsp', 'pinch', 'knifetip', 'bunch', 'can', 'pack', 'cup', 'tub', 'slice', 'sprig', 'clove', 'leaf', 'handful']);
