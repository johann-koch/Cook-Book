import { MEALS, db, type Meal, type PlanEntry, type WeekPlan } from '../db/db';
import { planColor } from '../ui/colors';
import type { NewEntry } from './generate';
import { getSettings } from '../settings/settings';

export async function createPlan(): Promise<number> {
  const count = await db.plans.count();
  return db.plans.add({
    name: count ? `Wochenplan ${count + 1}` : 'Mein Wochenplan',
    days: [0, 1, 2, 3, 4, 5, 6],
    meals: [...MEALS],
    servings: getSettings().planServings,
    color: planColor({ id: count + 1 }),
    createdAt: Date.now(),
  } as WeekPlan);
}

export async function updatePlan(id: number, patch: Partial<Omit<WeekPlan, 'id'>>): Promise<void> {
  await db.plans.update(id, patch);
}

export async function duplicatePlan(id: number): Promise<number> {
  return db.transaction('rw', db.plans, db.planEntries, async () => {
    const plan = await db.plans.get(id);
    if (!plan) throw new Error('Plan not found');
    const { id: _id, ...rest } = plan;
    const newId = await db.plans.add({ ...rest, name: `${plan.name} (Kopie)`, createdAt: Date.now() } as WeekPlan);
    const entries = await db.planEntries.where('planId').equals(id).toArray();
    await db.planEntries.bulkAdd(entries.map(({ id: _e, ...e }) => ({ ...e, planId: newId }) as PlanEntry));
    return newId;
  });
}

export async function deletePlan(id: number): Promise<void> {
  await db.transaction('rw', db.plans, db.planEntries, db.shopping, async () => {
    await db.planEntries.where('planId').equals(id).delete();
    await db.shopping.where('planId').equals(id).delete();
    await db.plans.delete(id);
  });
}

/** Appends a recipe to a meal. */
export async function addEntry(planId: number, day: number, meal: Meal, recipeId: number, servings: number): Promise<number> {
  const siblings = await db.planEntries.where('[planId+day+meal]').equals([planId, day, meal]).toArray();
  const order = siblings.reduce((max, e) => Math.max(max, e.order + 1), 0);
  return db.planEntries.add({ planId, day, meal, recipeId, servings, order } as PlanEntry);
}

export async function removeEntry(id: number): Promise<void> {
  await db.planEntries.delete(id);
}

export async function setEntryServings(id: number, servings: number): Promise<void> {
  await db.planEntries.update(id, { servings: Math.max(1, servings) });
}

/** Swaps an entry with the one before it in the same meal. */
export async function moveEntryUp(entry: PlanEntry): Promise<void> {
  await db.transaction('rw', db.planEntries, async () => {
    const siblings = (await db.planEntries.where('[planId+day+meal]').equals([entry.planId, entry.day, entry.meal]).toArray()).sort(
      (a, b) => a.order - b.order,
    );
    const i = siblings.findIndex((e) => e.id === entry.id);
    if (i <= 0) return;
    [siblings[i - 1], siblings[i]] = [siblings[i]!, siblings[i - 1]!];
    await Promise.all(siblings.map((e, order) => db.planEntries.update(e.id, { order })));
  });
}

export async function applyGenerated(planId: number, entries: NewEntry[], replace: boolean): Promise<void> {
  await db.transaction('rw', db.planEntries, async () => {
    if (replace) await db.planEntries.where('planId').equals(planId).delete();
    await db.planEntries.bulkAdd(entries as PlanEntry[]);
  });
}

export async function clearPlan(planId: number): Promise<void> {
  await db.planEntries.where('planId').equals(planId).delete();
}
