/**
 * Retakes the README's screenshots, always of the same two lives:
 *   npm run screenshots [name…]    (names: landing, profile, simulation, decision, retrospective, graph, phone)
 * Needs Playwright. Files go to docs/screenshots, or to SCREENSHOTS_DIR.
 */
import { createRequire } from 'node:module';
import { createServer } from 'vite';

let playwright;
try {
  playwright = createRequire(import.meta.url)('playwright');
} catch {
  console.log('Playwright is not installed: no screenshots taken.');
  process.exit(1);
}

const dir = process.env.SCREENSHOTS_DIR ?? 'docs/screenshots';
const only = process.argv.slice(2);
const server = await createServer({ logLevel: 'silent', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const { DEFAULT_PROFILE, DEFAULT_SETTINGS } = await server.ssrLoadModule('/src/simulation/index.ts');
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await playwright.chromium.launch();

const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const auto = { A: { '*': 'auto' }, B: { '*': 'auto' } };
const none = { A: {}, B: {} };
const lives = (progressAge, decisions) => ({ profile: DEFAULT_PROFILE, settings: { ...DEFAULT_SETTINGS, masterSeed: 'README' }, decisions, progressAge });

/** Scrolls until this is just below the top edge. */
const top = (locator, gap = 40) => locator.evaluate((el, g) => scrollBy({ top: el.getBoundingClientRect().top - g, behavior: 'instant' }), gap);

/** name: [browser options, page, stored state, what to do before the shutter] */
const SHOTS = {
  landing: [DESKTOP, '', null, async (page) => {
    await page.waitForFunction(() => document.querySelector('canvas')?.width !== 300);
    await page.waitForTimeout(3000); // photographs fade in
  }],
  profile: [DESKTOP, '#profile', lives(0, none), async (page) => {
    await page.getByRole('heading', { name: 'Identity' }).scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, innerHeight * 0.9));
  }],
  simulation: [DESKTOP, '#simulation', lives(44, auto), null],
  decision: [DESKTOP, '#simulation', lives(18, none), async (page) => {
    const ask = page.getByRole('button', { name: 'Let them decide' }).first();
    for (let i = 0; i < 60 && !(await ask.count()); i++) await page.waitForTimeout(100);
    await top(page.getByRole('article').first());
  }],
  retrospective: [DESKTOP, '#retrospective', lives(80, auto), (page) => top(page.getByRole('heading', { name: 'Final circumstances' }), 150)],
  graph: [DESKTOP, '#retrospective', lives(80, auto), (page) => top(page.getByRole('heading', { name: 'What shaped each life' }), 110)],
  phone: [{ ...playwright.devices['iPhone 13'] }, '#simulation', lives(44, auto), null],
};

const unknown = only.filter((name) => !SHOTS[name]);
if (unknown.length) throw new Error(`no such screenshot: ${unknown.join(', ')}`);
for (const [name, [options, hash, state, prepare]] of Object.entries(SHOTS)) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await browser.newContext(options);
  if (state) await ctx.addInitScript((s) => localStorage.setItem('parallel-life/v3', s), JSON.stringify(state));
  const page = await ctx.newPage();
  await page.goto(base + hash);
  await page.locator('main').waitFor();
  await prepare?.(page);
  await page.waitForTimeout(1500); // slow reveals
  await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 78 });
  console.log(`${dir}/${name}.jpg`);
  await ctx.close();
}
await browser.close();
await server.close();
