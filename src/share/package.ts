import { MEALS, db, type CookSession, type Meal, type Recipe, type ShoppingItem, type WeekPlan } from '../db/db';
import { planColor } from '../ui/colors';
import { lang, type Lang } from '../i18n/i18n';
import { parseRecipe, type RecipeData } from '../import/parse';
import { SEED_VERSION } from '../db/seed';
import { rememberTags } from '../tags/tags';
import { fromDataUrl, toDataUrl, type PhotoData } from '../photos/photos';

/** Photo fields of a recipe in a file, only if both are valid images. */
function photoOf(raw: Record<string, unknown>): { photo?: string; photoThumb?: string } {
  return fromDataUrl(raw.photo) && fromDataUrl(raw.photoThumb) ? { photo: raw.photo as string, photoThumb: raw.photoThumb as string } : {};
}

function photoFrom(photo: string, thumb: string): PhotoData | undefined {
  const full = fromDataUrl(photo);
  const small = fromDataUrl(thumb);
  return full && small ? { type: full.type, full: full.buffer, thumb: small.buffer } : undefined;
}

/**
 * Exchange format for sharing with friends and for backups. Ids are replaced by `ref`s that are only
 * valid inside one file, so a file can be imported into any database.
 */
export type PackageKind = 'recipe' | 'cookbook' | 'plan' | 'shopping' | 'backup';

export interface PackageCookbook {
  ref: number;
  title: string;
  description?: string;
  author?: string;
  color: string;
  pinned?: boolean;
}
/**
 * cookbookRefs: all cookbooks of the recipe in this file. cookbookRef (the first one) is still written,
 * so app versions from before multiple cookbooks per recipe can read the file.
 */
/** photo and photoThumb: the stored (already small) images as data URLs. */
export type PackageRecipe = RecipeData & { ref: number; cookbookRef?: number; cookbookRefs?: number[]; photo?: string; photoThumb?: string };
export interface PackagePlan {
  ref: number;
  name: string;
  days: number[];
  meals: Meal[];
  servings: number;
  color?: string;
  entries: { day: number; meal: Meal; recipeRef: number; servings: number; order: number }[];
  shopping?: { key: string; checked: boolean; manual: boolean }[];
}
export type PackageSession = Omit<CookSession, 'id' | 'recipeId'> & { recipeRef: number };

export interface SharePackage {
  app: 'kochbuch';
  format: 1;
  kind: PackageKind;
  /** Shown to the receiver: "Italienisch", "Mein Wochenplan" ... */
  title: string;
  exportedAt: string;
  language: Lang;
  cookbooks: PackageCookbook[];
  recipes: PackageRecipe[];
  plans: PackagePlan[];
  sessions?: PackageSession[];
}

const strip = <T extends { id?: number; createdAt?: number }>(o: T) => {
  const { id: _id, createdAt: _c, ...rest } = o;
  return rest;
};

function pack(kind: PackageKind, title: string, parts: Partial<SharePackage>): SharePackage {
  return { app: 'kochbuch', format: 1, kind, title, exportedAt: new Date().toISOString(), language: lang, cookbooks: [], recipes: [], plans: [], ...parts };
}

/**
 * books: the cookbooks that are part of the file; memberships in other cookbooks are not sent.
 * Photos go along except for shopping lists, which only need the ingredients.
 */
async function packRecipes(recipes: Recipe[], books: ReadonlySet<number> = new Set(), photos = true): Promise<PackageRecipe[]> {
  const stored = photos ? await db.photos.bulkGet(recipes.filter((r) => r.photo).map((r) => r.id)) : [];
  const byId = new Map(stored.filter((p) => !!p).map((p) => [p.recipeId, p]));
  return recipes.map((r) => {
    const { cookbookIds, photo: _stamp, ...rest } = strip(r);
    const refs = cookbookIds.filter((id) => books.has(id));
    const p = byId.get(r.id);
    return {
      ...rest,
      ref: r.id,
      ...(refs.length ? { cookbookRef: refs[0], cookbookRefs: refs } : {}),
      ...(p ? { photo: toDataUrl(p.type, p.full), photoThumb: toDataUrl(p.type, p.thumb) } : {}),
    };
  });
}

function packPlan(plan: WeekPlan, entries: { day: number; meal: Meal; recipeId: number; servings: number; order: number }[], shopping?: ShoppingItem[]): PackagePlan {
  return {
    ref: plan.id,
    name: plan.name,
    days: plan.days,
    meals: plan.meals,
    servings: plan.servings,
    color: planColor(plan),
    entries: entries.map((e) => ({ day: e.day, meal: e.meal, recipeRef: e.recipeId, servings: e.servings, order: e.order })),
    ...(shopping ? { shopping: shopping.map((s) => ({ key: s.key, checked: s.checked, manual: s.manual })) } : {}),
  };
}

export async function exportRecipe(id: number): Promise<SharePackage> {
  const r = (await db.recipes.get(id))!;
  return pack('recipe', r.title, { recipes: await packRecipes([r]) });
}

export async function exportCookbook(id: number): Promise<SharePackage> {
  const book = (await db.cookbooks.get(id))!;
  const recipes = await db.recipes.where('cookbookIds').equals(id).toArray();
  return pack('cookbook', book.title, { cookbooks: [{ ref: book.id, ...strip(book) }], recipes: await packRecipes(recipes, new Set([id])) });
}

/** A plan travels with its recipes, so the receiver can cook it; with `shopping` also the ticks and own items. */
export async function exportPlan(id: number, kind: 'plan' | 'shopping' = 'plan'): Promise<SharePackage> {
  const plan = (await db.plans.get(id))!;
  const entries = (await db.planEntries.where('planId').equals(id).toArray()).filter((e) => plan.days.includes(e.day) && plan.meals.includes(e.meal));
  const recipes = (await db.recipes.bulkGet([...new Set(entries.map((e) => e.recipeId))])).filter((r): r is Recipe => !!r);
  const known = new Set(recipes.map((r) => r.id));
  const shopping = kind === 'shopping' ? await db.shopping.where('planId').equals(id).toArray() : undefined;
  return pack(kind, plan.name, { recipes: await packRecipes(recipes, new Set(), kind === 'plan'), plans: [packPlan(plan, entries.filter((e) => known.has(e.recipeId)), shopping)] });
}

export async function exportBackup(): Promise<SharePackage> {
  const [cookbooks, recipes, plans, entries, shopping, sessions] = await Promise.all([
    db.cookbooks.toArray(),
    db.recipes.toArray(),
    db.plans.toArray(),
    db.planEntries.toArray(),
    db.shopping.toArray(),
    db.sessions.toArray(),
  ]);
  return pack('backup', 'Sicherung', {
    cookbooks: cookbooks.map((b) => ({ ref: b.id, ...strip(b) })),
    recipes: await packRecipes(recipes, new Set(cookbooks.map((b) => b.id))),
    plans: plans.map((p) =>
      packPlan(
        p,
        entries.filter((e) => e.planId === p.id),
        shopping.filter((s) => s.planId === p.id),
      ),
    ),
    sessions: sessions.map(({ id: _id, recipeId, ...s }) => ({ ...s, recipeRef: recipeId })),
  });
}

// ---------------------------------------------------------------- reading

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const text = (v: unknown, max = 500): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const KINDS: PackageKind[] = ['recipe', 'cookbook', 'plan', 'shopping', 'backup'];
const COLOR = /^#[0-9a-f]{3,8}$/i;
export const MAX_FILE_BYTES = 30 * 1024 * 1024;

export class PackageError extends Error {}

/** Finds the data in an exported .html file (or plain .json) and checks every part. Files come from others: nothing is trusted. */
export function readPackage(content: string): SharePackage {
  const embedded = content.match(/<script[^>]*id="kochbuch-data"[^>]*>([\s\S]*?)<\/script>/);
  let data: unknown;
  try {
    data = JSON.parse(embedded ? embedded[1]! : content);
  } catch {
    throw new PackageError('Diese Datei ist keine Kochbuch-Datei oder sie ist beschädigt.');
  }
  if (!isObj(data) || data.app !== 'kochbuch') throw new PackageError('Diese Datei ist keine Kochbuch-Datei.');
  if (data.format !== 1) throw new PackageError('Diese Datei stammt aus einer neueren Version der App. Bitte die App aktualisieren.');

  const kind = KINDS.includes(data.kind as PackageKind) ? (data.kind as PackageKind) : 'recipe';
  const errors: string[] = [];
  const recipes: PackageRecipe[] = [];
  for (const [i, raw] of arr(data.recipes).entries()) {
    const ref = isObj(raw) ? num(raw.ref) : undefined;
    const recipe = parseRecipe(raw, `Rezept ${i + 1}`, errors, []);
    if (recipe && ref !== undefined) {
      const refs = [...new Set([...arr((raw as Obj).cookbookRefs).map(num), num((raw as Obj).cookbookRef)].filter((r): r is number => r !== undefined))];
      const language = (raw as Obj).language;
      // Favorites are personal: only a backup brings them back.
      const favorite = kind === 'backup' && (raw as Obj).favorite === true;
      recipes.push({
        ...recipe,
        ref,
        ...(refs.length ? { cookbookRef: refs[0], cookbookRefs: refs } : {}),
        ...(language === 'de' || language === 'en' ? { language } : {}),
        ...(favorite ? { favorite } : {}),
        ...photoOf(raw as Obj),
      });
    }
  }
  const recipeRefs = new Set(recipes.map((r) => r.ref));

  const cookbooks: PackageCookbook[] = arr(data.cookbooks).flatMap((b) => {
    if (!isObj(b) || num(b.ref) === undefined || !text(b.title)) return [];
    const book: PackageCookbook = { ref: num(b.ref)!, title: text(b.title, 120)!, color: typeof b.color === 'string' && COLOR.test(b.color) ? b.color : '#c8553d' };
    if (text(b.description)) book.description = text(b.description);
    if (text(b.author, 120)) book.author = text(b.author, 120);
    if (kind === 'backup' && b.pinned === true) book.pinned = true;
    return [book];
  });

  const plans: PackagePlan[] = arr(data.plans).flatMap((p) => {
    if (!isObj(p) || num(p.ref) === undefined) return [];
    const days = [...new Set(arr(p.days).filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort((a, b) => a - b);
    const meals = MEALS.filter((m) => arr(p.meals).includes(m));
    const entries = arr(p.entries).flatMap((e) => {
      if (!isObj(e) || !recipeRefs.has(num(e.recipeRef)!) || !MEALS.includes(e.meal as Meal)) return [];
      const day = num(e.day);
      if (day === undefined || !Number.isInteger(day) || day < 0 || day > 6) return [];
      return [{ day, meal: e.meal as Meal, recipeRef: num(e.recipeRef)!, servings: Math.max(1, Math.round(num(e.servings) ?? 2)), order: num(e.order) ?? 0 }];
    });
    const shopping = arr(p.shopping).flatMap((s) =>
      isObj(s) && text(s.key, 200) ? [{ key: text(s.key, 200)!, checked: s.checked === true, manual: s.manual === true }] : [],
    );
    return [
      {
        ref: num(p.ref)!,
        name: text(p.name, 120) ?? 'Wochenplan',
        days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
        meals: meals.length ? meals : [...MEALS],
        servings: Math.max(1, Math.round(num(p.servings) ?? 2)),
        ...(typeof p.color === 'string' && COLOR.test(p.color) ? { color: p.color } : {}),
        entries,
        ...(arr(p.shopping).length ? { shopping } : {}),
      },
    ];
  });

  const sessions: PackageSession[] = arr(data.sessions).flatMap((s) => {
    if (!isObj(s) || !recipeRefs.has(num(s.recipeRef)!) || num(s.startedAt) === undefined || num(s.totalSeconds) === undefined) return [];
    const session: PackageSession = {
      recipeRef: num(s.recipeRef)!,
      startedAt: num(s.startedAt)!,
      totalSeconds: num(s.totalSeconds)!,
      stepSeconds: arr(s.stepSeconds).filter((x): x is number => typeof x === 'number'),
    };
    if (num(s.rating) !== undefined) session.rating = num(s.rating);
    if (text(s.note)) session.note = text(s.note);
    return [session];
  });

  if (!recipes.length && !plans.length && !cookbooks.length) throw new PackageError('In dieser Datei ist nichts Lesbares enthalten.');
  return {
    app: 'kochbuch',
    format: 1,
    kind,
    title: text(data.title, 120) ?? 'Geteilte Rezepte',
    exportedAt: text(data.exportedAt, 40) ?? '',
    language: data.language === 'en' ? 'en' : 'de',
    cookbooks,
    recipes,
    plans,
    ...(sessions.length ? { sessions } : {}),
  };
}

// ---------------------------------------------------------------- importing

/** Same dish: same title and the same steps. Lets a friend's file be imported twice without duplicates. */
const fingerprint = (r: Pick<Recipe, 'title' | 'steps'>) => `${r.title.trim().toLocaleLowerCase('de-DE')}|${r.steps.map((s) => s.text.trim()).join('|')}`;

export interface ImportPreview {
  newRecipes: number;
  knownRecipes: number;
  cookbooks: { title: string; exists: boolean }[];
  plans: string[];
}

export async function previewImport(pkg: SharePackage): Promise<ImportPreview> {
  const existing = new Set((await db.recipes.toArray()).map(fingerprint));
  const known = pkg.recipes.filter((r) => existing.has(fingerprint(r))).length;
  const titles = new Set((await db.cookbooks.toArray()).map((b) => b.title));
  return {
    newRecipes: pkg.recipes.length - known,
    knownRecipes: known,
    cookbooks: pkg.cookbooks.map((b) => ({ title: b.title, exists: titles.has(b.title) })),
    plans: pkg.plans.map((p) => p.name),
  };
}

export interface ImportOptions {
  /** Cookbook for recipes that come without one (a single shared recipe, the recipes of a plan). */
  targetCookbookId?: number;
  /** Backup restore: delete everything first. */
  replace?: boolean;
}

export interface ImportResult {
  recipeIds: number[];
  added: number;
  planIds: number[];
  cookbookIds: number[];
}

export async function importPackage(pkg: SharePackage, options: ImportOptions = {}): Promise<ImportResult> {
  const tables = [db.cookbooks, db.recipes, db.plans, db.planEntries, db.shopping, db.sessions, db.meta, db.photos];
  return db.transaction('rw', tables, async () => {
    if (options.replace) {
      await Promise.all([db.cookbooks.clear(), db.recipes.clear(), db.plans.clear(), db.planEntries.clear(), db.shopping.clear(), db.sessions.clear(), db.photos.clear()]);
      // The restored data replaces the bundled cookbooks too: do not add them again.
      await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
    }
    const now = Date.now();
    let order = 0;

    // Cookbooks with the same title are merged.
    const bookIds = new Map<number, number>();
    for (const book of pkg.cookbooks) {
      const same = await db.cookbooks.where('title').equals(book.title).first();
      const { ref, ...data } = book;
      bookIds.set(ref, same?.id ?? (await db.cookbooks.add({ ...data, createdAt: now + order++ } as never)));
    }

    await rememberTags(pkg.recipes.flatMap((r) => r.tags));
    const byPrint = new Map((await db.recipes.toArray()).map((r) => [fingerprint(r), r.id]));
    const recipeIds = new Map<number, number>();
    let added = 0;
    for (const recipe of pkg.recipes) {
      const { ref, cookbookRef: _first, cookbookRefs, photo, photoThumb, ...data } = recipe;
      const image = photo && photoThumb ? photoFrom(photo, photoThumb) : undefined;
      const fromFile = (cookbookRefs ?? []).map((r) => bookIds.get(r)).filter((id): id is number => id !== undefined);
      const cookbookIds = fromFile.length ? fromFile : options.targetCookbookId !== undefined ? [options.targetCookbookId] : [];
      const known = byPrint.get(fingerprint(recipe));
      if (known !== undefined) {
        // Already here: it only joins the cookbooks of the file.
        await db.recipes
          .where('id')
          .equals(known)
          .modify((r) => {
            r.cookbookIds = [...new Set([...r.cookbookIds, ...cookbookIds])];
          });
        // A photo from the file fills in a missing one, but never replaces the user's own.
        if (image && !(await db.photos.get(known))) {
          await db.photos.put({ recipeId: known, ...image });
          await db.recipes.update(known, { photo: now });
        }
        recipeIds.set(ref, known);
        continue;
      }
      const id = await db.recipes.add({ language: pkg.language, ...data, cookbookIds, ...(image ? { photo: now } : {}), createdAt: now + order++ } as Recipe);
      if (image) await db.photos.put({ recipeId: id, ...image });
      byPrint.set(fingerprint(recipe), id);
      recipeIds.set(ref, id);
      added++;
    }

    const planIds: number[] = [];
    for (const plan of pkg.plans) {
      const planId = await db.plans.add({ name: plan.name, days: plan.days, meals: plan.meals, servings: plan.servings, color: plan.color, createdAt: now + order++ } as WeekPlan);
      planIds.push(planId);
      await db.planEntries.bulkAdd(plan.entries.map((e) => ({ planId, day: e.day, meal: e.meal, recipeId: recipeIds.get(e.recipeRef)!, servings: e.servings, order: e.order })) as never[]);
      if (plan.shopping) await db.shopping.bulkAdd(plan.shopping.map((s) => ({ planId, ...s })) as never[]);
    }

    if (pkg.sessions) {
      await db.sessions.bulkAdd(pkg.sessions.map(({ recipeRef, ...s }) => ({ ...s, recipeId: recipeIds.get(recipeRef)! })) as never[]);
    }
    return { recipeIds: [...new Set(recipeIds.values())], added, planIds, cookbookIds: [...new Set(bookIds.values())] };
  });
}
