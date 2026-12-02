import { CATEGORY_LABEL, DAY_LONG, MEAL_LABEL, MEALS } from '../db/db';
import { formatMinutes, formatQuantity, ingredientLabel } from '../recipes/format';
import { buildShoppingList } from '../shopping/list';
import { formatNutrient } from '../nutrition/nutrition';
import type { PackageRecipe, SharePackage } from './package';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const KIND_LABEL: Record<SharePackage['kind'], string> = {
  recipe: 'Rezept',
  cookbook: 'Kochbuch',
  plan: 'Wochenplan',
  shopping: 'Einkaufsliste',
  backup: 'Sicherung',
};

function recipeHtml(r: PackageRecipe): string {
  const meta = [CATEGORY_LABEL[r.category], formatMinutes(r.prepMinutes + r.cookMinutes), `${r.servings} Portionen`].join(' · ');
  const ingredients = r.ingredients.map((i) => `<li>${esc([formatQuantity(i), ingredientLabel(i)].filter(Boolean).join(' '))}${i.note ? ` <small>(${esc(i.note)})</small>` : ''}</li>`).join('');
  const steps = r.steps.map((s) => `<li>${esc(s.text)}${s.tip ? `<br><small>Tipp: ${esc(s.tip)}</small>` : ''}</li>`).join('');
  const n = r.nutrition;
  const nutrition = n ? `<p class="meta">Pro Portion (geschätzt): ${n.kcal} kcal · Eiweiß ${formatNutrient(n.protein)} g · Kohlenhydrate ${formatNutrient(n.carbs)} g · Fett ${formatNutrient(n.fat)} g</p>` : '';
  // Only a checked data URL (see readPackage / packRecipes) ends up here, never a link.
  const photo = r.photo?.startsWith('data:image/') ? `<img src="${esc(r.photo)}" alt="" style="width:100%;max-width:32rem;border-radius:1rem;display:block;margin:.5rem 0">` : '';
  return `<article><h2>${esc(r.title)}</h2>${photo}<p class="meta">${esc(meta)}</p>${nutrition}${r.description ? `<p>${esc(r.description)}</p>` : ''}<h3>Zutaten</h3><ul>${ingredients}</ul><h3>Zubereitung</h3><ol>${steps}</ol></article>`;
}

function planHtml(pkg: SharePackage): string {
  const recipes = new Map(pkg.recipes.map((r) => [r.ref, r]));
  return pkg.plans
    .map((p) => {
      const days = p.days
        .map((d) => {
          const meals = MEALS.filter((m) => p.meals.includes(m))
            .map((m) => {
              const names = p.entries
                .filter((e) => e.day === d && e.meal === m)
                .sort((a, b) => a.order - b.order)
                .map((e) => esc(recipes.get(e.recipeRef)?.title ?? ''));
              return names.length ? `<li><b>${MEAL_LABEL[m]}:</b> ${names.join(', ')}</li>` : '';
            })
            .join('');
          return meals ? `<h3>${DAY_LONG[d]}</h3><ul>${meals}</ul>` : '';
        })
        .join('');
      return `<section><h2>${esc(p.name)}</h2>${days}</section>`;
    })
    .join('');
}

function shoppingHtml(pkg: SharePackage): string {
  const plan = pkg.plans[0];
  if (!plan) return '';
  const recipes = new Map(pkg.recipes.map(({ photo: _p, photoThumb: _t, ...r }) => [r.ref, { ...r, id: r.ref, cookbookIds: [], createdAt: 0 }]));
  const entries = plan.entries.map((e, i) => ({ ...e, id: i, planId: 0, recipeId: e.recipeRef }));
  const ticked = new Set((plan.shopping ?? []).filter((s) => s.checked && !s.manual).map((s) => s.key));
  const lines = buildShoppingList(plan, entries, recipes).filter((l) => !ticked.has(l.key));
  const own = (plan.shopping ?? []).filter((s) => s.manual && !s.checked).map((s) => `<li>${esc(s.key)}</li>`);
  const items = lines.map((l) => `<li>${esc([l.quantity, l.name].filter(Boolean).join(' '))}</li>`);
  return `<section><h2>Einkaufsliste</h2><ul>${[...items, ...own].join('')}</ul></section>`;
}

/**
 * A file that is useful on its own (readable in any browser or mail preview) and carries the data for the app.
 * Shared as .html because messengers and the Web Share API accept it everywhere, unlike .json.
 */
export function packageToHtml(pkg: SharePackage): string {
  // "<" escaped so recipe text can never close the script tag.
  const data = JSON.stringify(pkg).replace(/</g, '\\u003c');
  const body =
    pkg.kind === 'shopping'
      ? shoppingHtml(pkg) + planHtml(pkg)
      : pkg.kind === 'plan'
        ? planHtml(pkg) + pkg.recipes.map(recipeHtml).join('')
        : pkg.kind === 'backup'
          ? `<p>${pkg.recipes.length} Rezepte, ${pkg.cookbooks.length} Kochbücher, ${pkg.plans.length} Wochenpläne.</p>`
          : pkg.recipes.map(recipeHtml).join('');
  return `<!DOCTYPE html>
<html lang="${pkg.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(`${KIND_LABEL[pkg.kind]}: ${pkg.title}`)}</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;max-width:42rem;margin:0 auto;padding:1rem;color:#222;background:#fffaf5}
h1{font-size:1.6rem;margin:.2rem 0}h2{margin-top:2rem;border-top:1px solid #ddd;padding-top:1rem}
.meta,small{color:#666}.hint{background:#fdebd9;border-radius:.75rem;padding:.75rem 1rem}
li{margin:.25rem 0}
</style>
</head>
<body>
<p class="meta">${KIND_LABEL[pkg.kind]}</p>
${pkg.kind === 'recipe' ? '' : `<h1>${esc(pkg.title)}</h1>`}
<p class="hint">Mit der Kochbuch-App übernehmen: App öffnen, <b>Hinzufügen</b> tippen, dann <b>Datei importieren</b> und diese Datei wählen.</p>
${body}
<script type="application/json" id="kochbuch-data">${data}</script>
</body>
</html>
`;
}

/** "Kochbuch - Italienisch.html", safe for every file system. */
export function packageFileName(pkg: SharePackage): string {
  const title = pkg.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Export';
  const date = pkg.kind === 'backup' ? ` ${pkg.exportedAt.slice(0, 10)}` : '';
  return `${KIND_LABEL[pkg.kind]} - ${title}${date}.html`;
}
