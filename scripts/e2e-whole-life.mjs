/**
 * End-to-end check: a whole life through the real controls (issue #49), on
 * desktop and an iPhone 13 viewport. From the landing page to a character, every
 * decision up to 80, a reload on the way, and the retrospective, whose facts must
 * match a separate run of the engine from the stored decisions.
 * Screenshots go to E2E_SCREENSHOTS if it is set.
 *   node scripts/e2e-whole-life.mjs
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

const STORAGE_KEY = 'parallel-life/v3';
const SEED = 'E2E-LIFE';
const shots = process.env.E2E_SCREENSHOTS;
const check = (ok, message) => {
  if (!ok) throw new Error(message);
};

const server = await createServer({ logLevel: 'silent', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const engine = await server.ssrLoadModule('/src/simulation/index.ts');
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await playwright.chromium.launch();

async function live(name, options) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (part) => shots && page.screenshot({ path: `${shots}/life-${part}-${name}.png` });
  const fits = async (where) => check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${where} scrolls sideways`);
  // Nothing on the timeline is cut off or overlaps. Positions are read where they
  // are heading (inline transforms), not where an animation has got to.
  const whole = async () => {
    const flaws = await page.evaluate(() => {
      const found = [];
      const stage = document.querySelector('[class*="_stage_"]').getBoundingClientRect();
      const marker = document.querySelector('[class*="_marker_"][data-selected]');
      if (marker) {
        const x = new DOMMatrix(marker.style.transform).m41;
        const halo = 18;
        if (x < halo || x + marker.offsetWidth + halo > stage.width) found.push(`the selected marker is cut off at ${Math.round(x)} of ${Math.round(stage.width)}`);
      }
      const labels = [...document.querySelectorAll('[class*="_catBar_"] em')];
      for (const l of labels) {
        const r = l.getBoundingClientRect();
        if (r.left < stage.left - 1 || r.right > stage.right + 1) found.push(`"${l.textContent}" is cut off`);
      }
      const boxes = [...labels, ...document.querySelectorAll('[class*="_panelHead_"] :is(a, button)')].map((el) => [el.textContent, el.getBoundingClientRect()]);
      boxes.forEach(([a, p], i) => boxes.slice(i + 1).forEach(([b, q]) => {
        if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) found.push(`"${a}" overlaps "${b}"`);
      }));
      if (matchMedia('(pointer: coarse)').matches)
        for (const el of document.querySelectorAll('[class*="_timelinePanel_"] :is([class*="_panelHead_"], [class*="_cluster_"], [class*="_progression_"]) :is(a, button, label:not([class*="_speed_"]), select), [class*="_choiceRow_"] button')) {
          const { height } = el.getBoundingClientRect();
          if (height && height < 43.5) found.push(`"${el.textContent || el.getAttribute('aria-label')}" is only ${Math.round(height)} px high`);
        }
      return found;
    });
    check(!flaws.length, `on the timeline, ${flaws.join('; ')}`);
  };
  const button = (label) => page.getByRole('button', { name: label, exact: true });
  const age = async () => Number((await page.getByRole('group', { name: 'Annual progression' }).locator('strong').textContent()).replace('Age ', ''));

  // A character, from the landing page.
  await page.goto(base);
  await page.locator('main a').click();
  await page.locator('#name').fill('Ada Test');
  await page.locator('#seed-input').fill(SEED);
  await page.locator('#seed-input').press('Enter');
  await fits('the character page');
  await page.getByRole('link', { name: 'Begin at birth' }).click();

  // Every decision, answered with a different kind of choice each time.
  check((await age()) === 0, 'the lives do not start at birth');
  await button('Next year').click();
  check((await age()) === 1, 'Next year did not advance one year');
  await button('+5 years').click();
  const done = page.getByRole('link', { name: /Read both lives at 80/ });
  const rows = page.locator('[data-life]:has(> div > button:text-is("Let them decide"))');
  // A question is drawn just after the button is disabled, so wait for whichever comes next.
  const next = page.locator('button:enabled:text-is("To next decision")');
  const settled = () => rows.or(next).or(done).first().waitFor().catch(() => {
    throw new Error('the timeline offers neither a question, nor the next years, nor the retrospective');
  });
  let answered = 0;
  let reloaded = false;
  for (await settled(); !(await done.count()); await settled()) {
    check(answered < 150, 'the lives never reach 80');
    // Reload at an open decision: progress and the question must both come back.
    const at = await age();
    if (at >= 40 && !reloaded && (await rows.count())) {
      reloaded = true;
      await page.waitForTimeout(500); // state is stored a moment after it changes
      await page.reload();
      check((await age()) === at, `a reload at ${at} lost progress`);
      await shot('midway');
      await fits('the timeline');
      await rows.first().waitFor().catch(() => undefined);
      check((await rows.count()) > 0, 'the open decision was gone after a reload');
      continue;
    }
    if (await rows.count()) {
      await whole();
      const choices = rows.first().getByRole('button');
      const own = (await choices.allTextContents()).filter((x) => x !== 'Skip this situation').length;
      const before = await page.evaluate(() => document.querySelector('main').innerText);
      await choices.nth(answered % own).click();
      answered++;
      await page.waitForFunction((text) => document.querySelector('main').innerText !== text, before);
      continue;
    }
    // Once pressed, the lives run on to the next decision after every answer.
    await next.click();
  }
  check(answered >= 10, `only ${answered} decisions in two lives`);
  check(reloaded, 'the life was never reloaded midway');

  // The retrospective tells the same lives as the engine does on its own.
  await page.waitForTimeout(500);
  await done.click();
  await page.getByRole('heading', { name: /Two lives/ }).waitFor();
  await page.locator('dl').nth(1).waitFor();
  const stored = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY));
  check(stored.settings.masterSeed === SEED && stored.profile.name === 'Ada Test', 'the character or seed was not stored');
  const kept = Object.keys(stored.decisions.A).length + Object.keys(stored.decisions.B).length;
  check(kept === answered, `${answered} answers were given but ${kept} were stored`);
  const result = engine.simulatePair(stored.profile, stored.settings, stored.decisions);
  check(result.complete, 'the stored decisions do not lead to 80');
  for (const [i, life] of ['A', 'B'].entries()) {
    const { final } = engine.retrospective(result[life], stored.profile.attributes);
    const facts = await page.locator('dl').nth(i).locator('dd').allTextContents();
    const expected = [final.title, final.netWorth, final.relationship, final.place, final.wellbeing, final.health, final.value];
    check(JSON.stringify(facts) === JSON.stringify(expected), `life ${life} reads ${facts.join(', ')}; the engine says ${expected.join(', ')}`);
  }
  await fits('the retrospective');
  await shot('retrospective');
  check(!errors.length, `page errors: ${errors}`);
  await ctx.close();
  return answered;
}

const runs = await Promise.allSettled([
  ['desktop', { viewport: { width: 1280, height: 800 } }],
  ['iphone-13', playwright.devices['iPhone 13']],
].map(async ([name, options]) => {
  try {
    console.log(`${name.padEnd(9)} ok: from landing page to retrospective in ${await live(name, options)} decisions`);
  } catch (e) {
    console.error(`${name.padEnd(9)} FAIL: ${e.message}`);
    throw e;
  }
}));

await browser.close();
await server.close();
process.exit(runs.some((r) => r.status === 'rejected') ? 1 : 0);
