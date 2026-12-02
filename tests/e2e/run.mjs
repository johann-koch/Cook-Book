// Browser smoke test against the production build. Usage: npm run test:e2e
// Checks per viewport (phone, foldable, tablet, desktop): no console errors, no horizontal overflow, the app works,
// and after a reload while offline it still loads (service worker).
// Screenshots go to tests/e2e/shots/ so the layout can be looked at.
import { existsSync, mkdirSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const AI_ANSWER = readFileSync('src/import/fixtures/ai-answer-gulasch.txt', 'utf-8');

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error('No Chrome found - set CHROME_PATH.');
if (!existsSync('dist/index.html')) throw new Error('dist/ missing - run "npm run build" first.');

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844, ...touch, deviceScaleFactor: 3 },
  { name: 'fold-closed', width: 344, height: 882, ...touch },
  { name: 'fold-open', width: 884, height: 1104, ...touch },
  { name: 'ipad-portrait', width: 820, height: 1180, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  { name: 'ipad-landscape', width: 1180, height: 820, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  { name: 'desktop', width: 1440, height: 900 },
];

const server = await preview({ logLevel: 'error', preview: { port: 4411, strictPort: false, host: '127.0.0.1' } });
const base = server.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
mkdirSync('tests/e2e/shots', { recursive: true });

let failed = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
};

for (const vp of VIEWPORTS) {
  console.log(`\n> ${vp.name}`);
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setViewport(vp);

  await page.goto(base, { waitUntil: 'networkidle0' });
  await page.waitForSelector('main');

  const noOverflow = async (label) => {
    const overflow = await page.evaluate(() =>
      Math.max(
        document.documentElement.scrollWidth - window.innerWidth,
        ...[...document.querySelectorAll('main, form, section, ul, ol, [role=dialog]')]
          .filter((el) => !el.closest('[data-scroll-x]'))
          .map((el) => el.scrollWidth - el.clientWidth),
      ),
    );
    // Name the widest element sticking out on the right, so a failure says where to look.
    const culprit = overflow > 0 ? await page.evaluate(() => {
      const w = window.innerWidth;
      const out = [...document.querySelectorAll('body *')].filter((el) => !el.closest('[data-scroll-x]') && el.getBoundingClientRect().right > w + 0.5);
      const el = out.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).pop();
      const box = [...document.querySelectorAll('main, form, section, ul, ol, [role=dialog]')].find((b) => !b.closest('[data-scroll-x]') && b.scrollWidth > b.clientWidth);
      if (!el && box) return 'inside ' + box.tagName.toLowerCase() + '#' + box.id + '.' + String(box.className).slice(0, 60) + ' "' + (box.textContent ?? '').slice(0, 40) + '"';
      return el ? el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 60) + ' "' + (el.textContent ?? '').slice(0, 30) + '"' : '';
    }) : '';
    check(`no horizontal overflow (${label})`, overflow <= 0, `${overflow}px ${culprit}`);
  };
  const smallTargets = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('button, a, [role=button], summary')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.height < 44 || r.width < 44);
        })
        .map((el) => el.textContent.trim().slice(0, 20) || el.getAttribute('aria-label')),
    );

  // Start page (empty: no plan or pins yet), then the library.
  await page.waitForFunction(() => document.body.innerText.includes('Angepinnte Kochbücher'));
  await noOverflow('start');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-start-empty.png` });
  await page.goto(`${base}#/bibliothek`, { waitUntil: 'networkidle0' });

  // Main flow: library -> cookbook -> recipe -> cook mode.
  await page.waitForFunction(() => document.body.innerText.includes('Gemüseküche'));
  await noOverflow('library');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-library.png` });

  await page.locator('a ::-p-text(Gemüseküche)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Kürbissuppe'));
  await noOverflow('cookbook');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cookbook.png` });
  await page.locator('button[aria-label="Auf Startseite anpinnen"]').click();
  await page.locator('button ::-p-text(Bearbeiten)').click();
  await page.waitForSelector('[role=dialog]');
  await noOverflow('cookbook settings');
  const smallBook = await smallTargets();
  check('cookbook settings touch targets >= 44px', smallBook.length === 0, smallBook.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cookbook-settings.png` });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'));
  // Add recipes from the whole collection, like adding songs to a playlist.
  await page.locator('button ::-p-text(Rezepte hinzufügen)').click();
  await page.waitForSelector('[role=dialog] input[type=search]');
  await page.type('[role=dialog] input[type=search]', 'Carbonara');
  await page.locator('[role=dialog] button[aria-pressed] ::-p-text(Carbonara)').click();
  await page.waitForSelector('[role=dialog] button[aria-pressed=true]');
  await noOverflow('add recipes');
  const smallAdd = await smallTargets();
  check('add recipes touch targets >= 44px', smallAdd.length === 0, smallAdd.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cookbook-add.png` });
  await page.locator('[role=dialog] button ::-p-text(Fertig)').click();
  await page.waitForFunction(() => !document.querySelector('[role=dialog]') && document.body.innerText.includes('Carbonara'));
  await page.locator('a ::-p-text(Kürbissuppe)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Zubereitung'));
  await noOverflow('recipe');
  const small = await smallTargets();
  check('touch targets >= 44px', small.length === 0, small.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipe.png` });
  await page.locator('button[aria-label="Favorit"]').click();
  check('recipe shows nutrition', await page.evaluate(() => document.body.innerText.includes('Nährwerte pro Portion')));
  await page.evaluate(() => document.getElementById('h-nutrition')?.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipe-nutrition.png` });
  await page.locator('button ::-p-text(Zu Kochbuch hinzufügen)').click();
  await page.waitForSelector('[role=dialog] [role=checkbox]');
  await page.locator('[role=dialog] [role=checkbox] ::-p-text(Asiatisch)').click();
  await page.waitForFunction(() => document.querySelectorAll('[role=dialog] [aria-checked=true]').length >= 3);
  await noOverflow('add to cookbook');
  const smallMember = await smallTargets();
  check('add to cookbook touch targets >= 44px', smallMember.length === 0, smallMember.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipe-cookbooks.png` });
  await page.locator('[role=dialog] button ::-p-text(Fertig)').click();
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'));

  // Photo: a 12-megapixel camera-like image is shrunk before it is stored.
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 4032;
    canvas.height = 3024;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 4032, 3024);
    g.addColorStop(0, '#e8a33d');
    g.addColorStop(1, '#7a3b12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4032, 3024);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `hsl(${(i * 37) % 60 + 20} 70% ${30 + (i % 40)}%)`;
      ctx.beginPath();
      ctx.arc((i * 997) % 4032, (i * 613) % 3024, 40 + (i % 9) * 20, 0, Math.PI * 2);
      ctx.fill();
    }
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.95));
    const input = document.querySelector('[data-testid=photo-input]');
    const files = new DataTransfer();
    files.items.add(new File([blob], 'kamera.jpg', { type: 'image/jpeg' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.waitForSelector('img[alt^="Kürbissuppe"]', { timeout: 20000 });
  await page.evaluate(() => document.querySelector('img[alt^="Kürbissuppe"]').closest('main').querySelector('button, a').scrollIntoView({ block: 'start' }));
  await noOverflow('recipe photo');
  const smallPhoto = await smallTargets();
  check('recipe photo touch targets >= 44px', smallPhoto.length === 0, smallPhoto.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipe-photo.png` });

  await page.locator('a ::-p-text(Kochmodus starten)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Schritt 1 von 7'));
  await page.locator('button ::-p-text(Weiter)').click();
  await page.locator('button ::-p-text(Weiter)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Schritt 3 von 7'));
  check('cook mode works', true);
  // Two timers in parallel: start one, go on, start the next.
  await page.locator('button ::-p-text(Timer starten)').click();
  await page.locator('button ::-p-text(Weiter)').click();
  await page.locator('button ::-p-text(Timer starten)').click();
  await page.waitForFunction(() => document.querySelectorAll('[aria-label=Timer] button').length === 2);
  check('two timers run in parallel', true);
  await page.waitForFunction(() => !document.querySelector('[aria-label=Timer] button')?.textContent?.includes('4:00'), { timeout: 5000 });
  check('timer counts down', true);
  await noOverflow('cook');
  const smallCook = await smallTargets();
  check('cook touch targets >= 44px', smallCook.length === 0, smallCook.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cook.png` });
  await page.locator('[aria-label=Timer] button').click();
  await page.waitForSelector('[role=dialog]');
  await noOverflow('timer');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-timer.png` });
  await page.keyboard.press('Escape');

  // Cooking trainer: briefing -> training -> debrief -> save.
  await page.goto(`${base}#/bibliothek`, { waitUntil: 'networkidle0' });
  await page.locator('a ::-p-text(Italienisch)').click();
  await page.locator('a ::-p-text(Spaghetti Carbonara)').click();
  await page.locator('a ::-p-text(Kochtrainer)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Training starten'));
  await noOverflow('trainer briefing');
  const smallBrief = await smallTargets();
  check('trainer touch targets >= 44px', smallBrief.length === 0, smallBrief.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-trainer-brief.png` });
  await page.locator('button ::-p-text(Training starten)').click();
  await page.locator('button ::-p-text(Weiter)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Schritt 2'));
  await noOverflow('trainer step');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-trainer-step.png` });
  while (!(await page.$('xpath/.//button[normalize-space()="Fertig"]'))) await page.locator('button ::-p-text(Weiter)').click();
  await page.locator('button ::-p-text(Fertig)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Auswertung'));
  await noOverflow('trainer debrief');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-trainer-debrief.png`, fullPage: true });
  await page.locator('button ::-p-text(Speichern)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Bestzeit'));
  check('trainer session saved', true);

  await page.goto(`${base}#/bibliothek`, { waitUntil: 'networkidle0' });
  // Week plan: create from the library, fill automatically, look at it and at the dialog.
  await page.locator('button ::-p-text(Neuer Wochenplan)').click();
  await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Mein Wochenplan');
  await page.locator('button ::-p-text(Automatisch füllen)').click();
  await page.locator('[role=dialog] button ::-p-text(Leere Mahlzeiten füllen)').click();
  await page.waitForFunction(() => !document.querySelector('[role=dialog]') && document.body.innerText.includes('21 Rezepte'));
  check('plan fills automatically', true);
  await noOverflow('plan');
  const smallPlan = await smallTargets();
  check('plan touch targets >= 44px', smallPlan.length === 0, smallPlan.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-plan.png` });
  await page.locator('button ::-p-text(Automatisch füllen)').click();
  await page.waitForSelector('[role=dialog]');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-generate.png` });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'));
  // Plan settings: cook only on Mo, Di, Fr.
  await page.locator('button ::-p-text(Einstellungen)').click();
  await page.waitForSelector('[aria-label=Kochtage]');
  for (const d of ['Mittwoch', 'Donnerstag', 'Samstag', 'Sonntag']) await page.locator(`[aria-label=Kochtage] button[aria-label=${d}]`).click();
  await noOverflow('plan settings');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-plan-settings.png` });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.body.innerText.includes('Mo, Di, Fr'));
  check('cooking days selectable', true);

  // Shopping list from the plan: tick an item, look at the layout.
  await page.locator('a ::-p-text(Einkaufsliste)').click();
  await page.waitForFunction(() => document.body.textContent.includes('Vorrat prüfen'));
  await page.locator('section [role=checkbox]').click();
  await page.waitForFunction(() => document.body.textContent.includes('Erledigt'));
  await noOverflow('shopping');
  const smallShop = await smallTargets();
  check('shopping touch targets >= 44px', smallShop.length === 0, smallShop.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-shopping.png` });

  // Sharing: a file exported by the app (fixture) comes in via "Datei importieren".
  await page.goto(`${base}#/datei`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('input[type=file]');
  const input = await page.$('input[type=file]');
  await input.uploadFile('src/import/fixtures/share-recipe.html');
  await page.waitForFunction(() => document.body.innerText.includes('Importieren'));
  await noOverflow('file import preview');
  const smallImport = await smallTargets();
  check('file import touch targets >= 44px', smallImport.length === 0, smallImport.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-file-import.png` });
  await page.locator('button ::-p-text(Importieren)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Übernommen'));
  check('shared file imports', true);
  await page.goto(`${base}#/daten`, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.body.innerText.includes('Sicherung erstellen'));
  await noOverflow('data');
  await page.waitForFunction(() => document.body.innerText.includes('1 Foto,'), { timeout: 5000 }).catch(() => {});
  const photoSize = await page.evaluate(() => /1 Foto, zusammen (\d+) KB/.exec(document.body.innerText)?.[1]);
  check('photo stored small (<= 300 KB)', !!photoSize && Number(photoSize) <= 300, `${photoSize} KB`);
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-data.png` });
  await page.goto(`${base}#/rezepte?q=Kürbis`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('main li img');
  await noOverflow('recipe list with photo');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipes-photo.png` });

  // Recipe list filtered by tag.
  await page.goto(`${base}#/rezepte?tag=vegan`, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.body.innerText.includes('Rote-Linsen-Dal'));
  check('tag filter hides other recipes', !(await page.evaluate(() => document.body.innerText.includes('Spaghetti Carbonara'))));
  await noOverflow('recipes by tag');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipes-tag.png` });

  // Ingredient search: choose a group and a product, see the matching recipes.
  await page.goto(`${base}#/rezepte`, { waitUntil: 'networkidle0' });
  await page.locator('button ::-p-text(Nach Zutaten suchen)').click();
  await page.waitForSelector('[role=dialog] [aria-label=Gruppen]');
  await page.locator('[role=dialog] [aria-label=Gruppen] button ::-p-text(Nudeln)').click();
  await page.locator('[role=dialog] button ::-p-text(Pecorino)').click();
  await noOverflow('ingredient search');
  const smallIng = await smallTargets();
  check('ingredient search touch targets >= 44px', smallIng.length === 0, smallIng.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-ingredients.png` });
  await page.locator('[role=dialog] button ::-p-text(anzeigen)').click();
  await page.waitForFunction(() => !document.querySelector('[role=dialog]') && document.body.innerText.includes('Spaghetti Carbonara'));
  check('ingredient search filters recipes', !(await page.evaluate(() => document.body.innerText.includes('Hummus'))));
  await noOverflow('recipes by ingredient');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipes-ingredients.png` });

  // Import: paste an AI answer, check the preview, save, then open the editor.
  await page.goto(`${base}#/neu`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('textarea');
  await page.evaluate((text) => {
    const el = document.querySelector('textarea');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, AI_ANSWER);
  await page.waitForFunction(() => document.body.innerText.includes('10 Zutaten'));
  await noOverflow('import');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-import.png`, fullPage: false });
  await page.locator('button ::-p-text(Rezept speichern)').click();
  await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Rindergulasch');
  check('import saves recipe', true);
  await page.locator('a ::-p-text(Bearbeiten)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Zutat hinzufügen'));
  await noOverflow('editor');
  const smallEditor = await smallTargets();
  check('editor touch targets >= 44px', smallEditor.length === 0, smallEditor.join(', '));
  await page.evaluate(() => [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Nährwerte pro Portion')?.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-editor-nutrition.png` });
  await page.evaluate(() => document.getElementById('tags-label')?.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-editor-tags.png` });
  await page.locator('button ::-p-text(Stichworte bearbeiten)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Löschen geht'));
  await page.evaluate(() => document.getElementById('tags-label')?.scrollIntoView({ block: 'start' }));
  await noOverflow('editing tags');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-editor-tags-edit.png` });
  await page.locator('button ::-p-text(Fertig)').click();
  await page.evaluate(() => [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Zutaten')?.scrollIntoView());
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-editor.png` });
  await page.goto(base, { waitUntil: 'networkidle0' });

  // Start page with plan, favorite and pinned cookbook from the steps above.
  await page.goto(base, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.body.innerText.includes('Angepinnte Kochbücher') && document.body.innerText.includes('Gemüseküche'));
  await noOverflow('start filled');
  const smallStart = await smallTargets();
  check('start touch targets >= 44px', smallStart.length === 0, smallStart.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-start.png`, fullPage: true });

  // Favorites as their own cookbook, and a new empty cookbook.
  await page.goto(`${base}#/bibliothek`, { waitUntil: 'networkidle0' });
  await page.locator('a[href$="/favoriten"]').click();
  await page.waitForFunction(() => document.body.innerText.includes('Kürbissuppe'));
  await noOverflow('favorites');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-favorites.png` });
  await page.goto(`${base}#/bibliothek`, { waitUntil: 'networkidle0' });
  await page.locator('button ::-p-text(Neues Kochbuch)').click();
  await page.waitForSelector('[role=dialog] input');
  await noOverflow('new cookbook');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cookbook-new.png` });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.body.innerText.includes('noch leer'));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cookbook-empty.png` });

  // Settings page, then a light theme with the largest font size on the main screens.
  await page.goto(`${base}#/einstellungen`, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.body.innerText.includes('Weckerton'));
  await noOverflow('settings');
  const smallSettings = await smallTargets();
  check('settings touch targets >= 44px', smallSettings.length === 0, smallSettings.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-settings.png` });
  await page.locator('button[role=radio] ::-p-text(Hell)').click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  const lightAccent = await page.evaluate(() => document.documentElement.style.getPropertyValue('--c-accent'));
  check('light accent keeps its hue', !['#000000', '#ffffff', ''].includes(lightAccent), lightAccent);
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-settings-light.png` });
  // An own, very dark accent: stored in the custom list and lightened enough to read on the dark theme.
  await page.locator('button[role=radio] ::-p-text(Dunkel)').click();
  await page.type('input[placeholder="#3a7bd5"]', '#1e3a8a');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[aria-label="Akzentfarbe: Eigene Farben"] [aria-checked=true]');
  const accent = await page.evaluate(() => document.documentElement.style.getPropertyValue('--c-accent'));
  check('own dark accent is lightened on dark theme', accent !== '#1e3a8a', accent);
  await noOverflow('settings custom color');
  const smallColor = await smallTargets();
  check('color picker touch targets >= 44px', smallColor.length === 0, smallColor.join(', '));
  await page.evaluate(() => document.querySelector('[aria-label="Akzentfarbe: Eigene Farben"]')?.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-settings-color.png` });
  await page.evaluate(() => localStorage.setItem('settings', JSON.stringify({ theme: 'warm', fontSize: 'xlarge' })));
  // A hash change does not reload; the stored settings only apply after a reload.
  await page.reload({ waitUntil: 'networkidle0' });
  check('warm theme applied', await page.evaluate(() => document.documentElement.dataset.theme === 'warm'));
  for (const [name, hash, text] of [
    ['start', '', 'Angepinnte Kochbücher'],
    ['library', 'bibliothek', 'Kochbücher'],
    ['recipes', 'rezepte', 'Rezepte'],
    ['plans', 'plaene', 'Wochenpl'],
  ]) {
    await page.goto(`${base}#/${hash}`, { waitUntil: 'networkidle0' });
    await page.waitForFunction((t) => document.body.innerText.includes(t), {}, text);
    await noOverflow(`${name} large font`);
    await page.screenshot({ path: `tests/e2e/shots/${vp.name}-${name}-warm-large.png` });
  }
  await page.goto(base + '#/rezepte?q=Hummus', { waitUntil: 'networkidle0' });
  await page.locator('a ::-p-text(Hummus)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Zubereitung'));
  await noOverflow('recipe large font');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipe-warm-large.png` });
  await page.evaluate(() => localStorage.removeItem('settings'));
  await page.goto(base, { waitUntil: 'networkidle0' });

  // Offline: wait for the service worker to take control, then reload without network.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle0' });
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('main');
  check('loads offline after reload', true);
  await page.setOfflineMode(false);

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

await browser.close();
await new Promise((resolve) => server.httpServer.close(resolve));
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
