/**
 * End-to-end check: the landing gallery loads on demand (issue #43), on desktop
 * and an iPhone 13 viewport. The landing page draws it, other pages never fetch
 * it, and without it the heading and the way in still work. The page also needs
 * nothing from the simulation, which loads in the background (issue #46), and
 * going back to it keeps the simulation's state. A page that fails to load says so
 * and can be tried again (issue #55).
 * Screenshots go to E2E_SCREENSHOTS if it is set.
 *   node scripts/e2e-landing.mjs
 */
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  console.log('Playwright is not installed: skipping end-to-end check.');
  process.exit(process.env.REQUIRE_BROWSERS ? 1 : 0);
}

const shots = process.env.E2E_SCREENSHOTS;
const check = (ok, message) => {
  if (!ok) throw new Error(message);
};
/** The gallery's code and three.js, under their development and built names. */
const GALLERY_CODE = /createGallery|\/three[.-]/;
/** The state and the simulation, under their development names. */
const SIMULATION_CODE = /\/src\/(simulation|app\/(Lab|store))/;
const PROFILE_CODE = /ProfilePage/;

const server = await createServer({ logLevel: 'silent', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await playwright.chromium.launch();
let failed = false;

await Promise.all([
  ['desktop', { viewport: { width: 1280, height: 800 } }],
  ['iphone-13', playwright.devices['iPhone 13']],
].map(async ([name, options]) => {
  const ctx = await browser.newContext(options);
  try {
    const open = async (hash, { blocked } = {}) => {
      const page = await ctx.newPage();
      const fetched = [];
      const errors = [];
      page.on('request', (r) => GALLERY_CODE.test(r.url()) && fetched.push(r.url()));
      page.on('pageerror', (e) => errors.push(e.message));
      if (blocked) await page.route(blocked, (r) => r.abort());
      await page.goto(base + hash);
      return { page, fetched, errors };
    };

    // createGallery sizes the canvas, so a canvas that is no longer 300x150 means the scene started.
    const landing = await open('');
    await landing.page.waitForFunction(() => {
      const c = document.querySelector('canvas');
      return c && c.width !== 300 && c.height !== 150;
    });
    check(landing.fetched.length > 0, 'the landing page did not fetch the gallery');
    check(!landing.errors.length, `landing page errors: ${landing.errors}`);
    if (shots) {
      await landing.page.waitForTimeout(2500);
      await landing.page.screenshot({ path: `${shots}/landing-${name}.png` });
    }

    const other = await open('#/profile');
    await other.page.locator('main').waitFor();
    await other.page.waitForLoadState('networkidle');
    check(!other.fetched.length, `the profile page fetched the gallery: ${other.fetched}`);

    const without = await open('', { blocked: GALLERY_CODE });
    await without.page.locator('h1').waitFor();
    // The heading is drawn before the gallery is asked for, so give the request time to go out.
    for (let i = 0; i < 100 && !without.fetched.length; i++) await without.page.waitForTimeout(100);
    check(without.fetched.length > 0, 'nothing was blocked, so the fallback was not tested');
    await without.page.locator('main a').click();
    await without.page.waitForFunction(() => location.hash.length > 2);
    check(!without.errors.length, `errors without the gallery: ${without.errors}`);

    const light = await open('', { blocked: SIMULATION_CODE });
    await light.page.locator('main a').waitFor();
    await light.page.waitForTimeout(2500); // past the background load, which fails here
    check(await light.page.locator('h1').isVisible(), 'the landing page needs the simulation');
    check(!light.errors.length, `errors without the simulation: ${light.errors}`);

    // A page whose code does not load says so, and a retry brings it, with the state, once it can.
    const alert = (page) => page.getByRole('alert');
    const retry = (page) => page.getByRole('button', { name: 'Try again' });
    for (const [what, code, from] of [['simulation', SIMULATION_CODE, ''], ['profile page', PROFILE_CODE, '#simulation']]) {
      const { page } = await open(from);
      await page.evaluate(() => localStorage.setItem('parallel-life/v3', JSON.stringify({ profile: { name: 'Kept Test' } })));
      await page.close();
      const failing = await open(from, { blocked: code });
      await failing.page.evaluate(() => { location.hash = '#profile'; });
      await alert(failing.page).waitFor();
      check(/did not load/.test(await alert(failing.page).textContent()), `no explanation when the ${what} does not load`);
      if (shots) await failing.page.screenshot({ path: `${shots}/load-failed-${name}.png` });
      await ctx.setOffline(true);
      await retry(failing.page).click();
      await failing.page.getByText('still offline').waitFor();
      await ctx.setOffline(false);
      await failing.page.getByRole('link', { name: 'Back to the start' }).click();
      await failing.page.locator('main[data-section="landing"]').waitFor();
      check(!(await alert(failing.page).count()), 'the failure is still shown on the landing page');
      await failing.page.evaluate(() => { location.hash = '#profile'; });
      await failing.page.unroute(code);
      await retry(failing.page).click();
      check((await failing.page.locator('#name').inputValue()) === 'Kept Test', `the ${what} lost the state after a retry`);
      check(!failing.errors.length, `errors when the ${what} does not load: ${failing.errors}`);
      await failing.page.close();
    }

    // Leave for the landing page right after an edit, before it is written to storage, and come back.
    const state = await open('');
    await state.page.waitForRequest(SIMULATION_CODE);
    await state.page.locator('main a').click();
    const field = state.page.locator('#name');
    await field.fill('Ada Test');
    await state.page.evaluate(() => { location.hash = '#home'; });
    await state.page.locator('main[data-section="landing"]').waitFor();
    await state.page.evaluate(() => { location.hash = '#profile'; });
    check((await field.inputValue()) === 'Ada Test', 'going back to the landing page lost an edit');
    await state.page.waitForTimeout(500);
    await state.page.reload();
    check((await field.inputValue()) === 'Ada Test', 'the edit was not stored');
    console.log(`${name.padEnd(9)} ok: landing page loads the gallery alone, works without it or the simulation, explains a failed load, and keeps state`);
  } catch (e) {
    failed = true;
    console.error(`${name.padEnd(9)} FAIL: ${e.message}`);
  }
  await ctx.close();
}));

await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
