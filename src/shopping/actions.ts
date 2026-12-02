import { db, type ShoppingItem } from '../db/db';

/** Ticks or unticks a generated line (by ingredient key) or a manual item. */
export async function setChecked(planId: number, key: string, manual: boolean, checked: boolean): Promise<void> {
  await db.transaction('rw', db.shopping, async () => {
    const row = await db.shopping.where('[planId+key]').equals([planId, key]).filter((s) => s.manual === manual).first();
    if (row) await db.shopping.update(row.id, { checked });
    else await db.shopping.add({ planId, key, manual, checked } as ShoppingItem);
  });
}

export async function addManualItem(planId: number, label: string): Promise<void> {
  const key = label.trim();
  if (!key) return;
  const exists = await db.shopping.where('[planId+key]').equals([planId, key]).filter((s) => s.manual).first();
  if (exists) await db.shopping.update(exists.id, { checked: false });
  else await db.shopping.add({ planId, key, manual: true, checked: false } as ShoppingItem);
}

export const removeManualItem = (id: number) => db.shopping.delete(id);

/** Unticks everything; manual items stay. */
export async function resetChecks(planId: number): Promise<void> {
  await db.shopping.where('planId').equals(planId).modify({ checked: false });
  await db.shopping.where('planId').equals(planId).filter((s) => !s.manual).delete();
}
