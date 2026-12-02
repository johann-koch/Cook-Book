// Browser smoke test against the production build. Usage: npm run test:e2e
// Checks per viewport (phone, foldable, tablet, desktop): no console errors, no horizontal overflow, the app works,
// and after a reload while offline it still loads (service worker).
// Screenshots go to tests/e2e/shots/ so the layout can be looked at.
import { existsSync, mkdirSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';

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
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`no horizontal overflow (${label})`, overflow <= 0, `${overflow}px`);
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

  // Main flow: library -> cookbook -> recipe -> cook mode.
  await page.waitForFunction(() => document.body.innerText.includes('Starter'));
  await noOverflow('library');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-library.png` });

  await page.locator('a[href="#/kochbuch/1"]').click();
  await page.waitForFunction(() => document.body.innerText.includes('Kürbissuppe'));
  await page.locator('a[href="#/rezept/2"]').click();
  await page.waitForFunction(() => document.body.innerText.includes('Zubereitung'));
  await noOverflow('recipe');
  const small = await smallTargets();
  check('touch targets >= 44px', small.length === 0, small.join(', '));
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-recipe.png` });

  await page.locator('a ::-p-text(Kochmodus starten)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Schritt 1 von 7'));
  await page.locator('button ::-p-text(Weiter)').click();
  await page.locator('button ::-p-text(Weiter)').click();
  await page.waitForFunction(() => document.body.innerText.includes('Schritt 3 von 7'));
  check('cook mode works', true);
  await noOverflow('cook');
  await page.screenshot({ path: `tests/e2e/shots/${vp.name}-cook.png` });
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
