/**
 * End-to-end check: revising a decision, saving, opening and replaying
 * (issue #57), on desktop and an iPhone 13 viewport. Two lives at 45 are saved,
 * one decision is revised, the saved copy is verified and opened, and Replay
 * runs it again from birth. What the timeline shows is compared with a separate
 * run of the engine at every step.
 * Screenshots go to E2E_SCREENSHOTS if it is set.
 *   node scripts/e2e-revise-replay.mjs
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
const AGE = 45;
const shots = process.env.E2E_SCREENSHOTS;
const check = (ok, message) => {
  if (!ok) throw new Error(message);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (map) => Object.entries(map).sort(([a], [b]) => a.localeCompare(b));

const server = await createServer({ logLevel: 'silent', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const engine = await server.ssrLoadModule('/src/simulation/index.ts');
const { buildStory } = await server.ssrLoadModule('/src/features/explorer/story.ts');
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;

// 1. Two lives at 45, every decision made by hand.
const profile = engine.DEFAULT_PROFILE;
const settings = { ...engine.DEFAULT_SETTINGS, masterSeed: 'E2E-REVISE' };
const decisions = { A: {}, B: {} };
const run = (map, age = AGE) => engine.simulatePair(profile, settings, map, age);
for (let n = 0, r = run(decisions); r.pending.length; r = run(decisions), n++) {
  check(n < 100, 'the lives never reach 45');
  for (const life of r.pending) {
    const { dilemmaId, options } = r[life].pending;
    decisions[life][dilemmaId] = options[n % options.length].id;
  }
}
const original = run(decisions);
const major = (result) => buildStory(result).filter((i) => i.major && i.kind !== 'pending').map((i) => `Life ${i.life}, age ${i.age}: ${i.title}`).sort();
const made = original.A.events.filter((e) => e.dilemmaId && decisions.A[e.dilemmaId]);
const target = made[Math.floor(made.length / 2)];
check(made.length >= 5 && target.age < AGE - 5, 'this seed has too few decisions to revise one');
const cleared = engine.reviseDecision(decisions.A, target.dilemmaId);

const browser = await playwright.chromium.launch();

async function visit(name, options) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, [STORAGE_KEY, JSON.stringify({ profile, settings, decisions, progressAge: AGE, speed: 'normal' })]);
  const button = (label) => page.getByRole('button', { name: label, exact: true });
  const stored = (test) => page.waitForFunction(([key, src]) => new Function('s', `return ${src}`)(JSON.parse(localStorage.getItem(key))), [STORAGE_KEY, test])
    .then(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY));
  /** The timeline shows exactly the moments the engine gives. */
  const shows = async (what, result) => {
    const expected = major(result);
    const read = () => page.locator('[class*="_marker_"]:not([data-kind="pending"])').evaluateAll((ms) => ms.map((m) => m.getAttribute('aria-label').replace(/^(Life ., age \d+), [^:]+: /, '$1: ')).sort());
    let found = [];
    for (let i = 0; i < 40; i++) {
      found = await read();
      if (same(found, expected)) return;
      await page.waitForTimeout(100);
    }
    const missing = expected.filter((x) => !found.includes(x));
    const extra = found.filter((x) => !expected.includes(x));
    throw new Error(`${what}: the timeline lacks ${missing.slice(0, 3).join('; ') || 'nothing'} and adds ${extra.slice(0, 3).join('; ') || 'nothing'}`);
  };

  /** On a touch screen, each small link answers within 44 px of height, and no other control does there. */
  const tappable = async (where, atLeast) => {
    const links = await page.locator('.caps.hairline-link').count();
    check(links >= atLeast, `only ${links} small links on the ${where}`);
    const missed = await page.evaluate(() => {
      if (!matchMedia('(pointer: coarse)').matches) return [];
      return [...document.querySelectorAll('.caps.hairline-link')].filter((link) => {
        link.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = link.getBoundingClientRect();
        return [-21, 0, 21].some((dy) => !link.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + dy)));
      }).map((link) => link.textContent.trim());
    });
    check(!missed.length, `on the ${where}, a tap just beside these misses them: ${missed.join(', ')}`);
  };

  await page.goto(`${base}#simulation`);
  await shows('at the start', original);
  await button('Save').click();
  await button('Saved ✓').waitFor();

  // 2. Revise a decision in the middle of life A.
  const marker = page.locator(`[class*="_marker_"][data-kind="decision"][aria-label^="Life A, age ${target.age},"][aria-label$=${JSON.stringify(`: ${target.title}`)}]`);
  await marker.dispatchEvent('click');
  await button('Revise this decision').click();
  const row = page.locator('[class*="_choiceRow_"][data-life="A"]');
  await row.waitFor();
  let now = await stored(`!(${JSON.stringify(target.dilemmaId)} in s.decisions.A)`);
  check(same(sorted(now.decisions.A), sorted(cleared)), 'revising did not clear exactly the later decisions of life A');
  check(same(sorted(now.decisions.B), sorted(decisions.B)), 'revising life A changed life B');
  await shows('after revising', run({ A: cleared, B: decisions.B }));
  if (shots) await page.screenshot({ path: `${shots}/revise-${name}.png` });

  const { options: choices } = run({ A: cleared, B: decisions.B }).A.pending;
  const other = choices.find((o) => o.id !== target.optionId);
  await row.getByRole('button', { name: other.label, exact: true }).click();
  now = await stored(`s.decisions.A[${JSON.stringify(target.dilemmaId)}] === ${JSON.stringify(other.id)}`);
  const revised = run(now.decisions);
  check(!same(major(revised), major(original)), 'another choice changed nothing');
  await shows('after choosing again', revised);

  // 3. The saved copy still verifies, and opens as it was.
  await page.getByRole('link', { name: '← Profile' }).click();
  await button('Verify').waitFor();
  await tappable('profile page', 8);
  await button('Verify').click();
  await page.getByText('Replays exactly').waitFor();
  await button('Open').click();
  await shows('after opening the saved simulation', original);
  now = await stored(`${JSON.stringify(target.dilemmaId)} in s.decisions.A && s.decisions.A[${JSON.stringify(target.dilemmaId)}] === ${JSON.stringify(target.optionId)}`);
  check(same(now.decisions, decisions) && now.progressAge === AGE, 'the saved simulation did not open as it was');

  // 4. Replay from birth: the same decisions bring the same years, without asking again.
  await button('Replay').click();
  await shows('back at birth', run(decisions, 0));
  await button('+5 years').click();
  await shows('replaying to 5', run(decisions, 5));
  await button('To next decision').click();
  const onward = run(decisions, 80);
  check(onward.age >= AGE, 'the engine itself does not replay past the decisions made');
  await shows('replaying past 45', onward);
  if (shots) await page.screenshot({ path: `${shots}/replay-${name}.png` });
  await page.evaluate(() => { location.hash = '#retrospective'; });
  await page.getByRole('link', { name: '← Timeline' }).waitFor();
  await tappable('retrospective', 2);
  check(!errors.length, `page errors: ${errors}`);
  await ctx.close();
}

const runs = await Promise.allSettled([
  ['desktop', { viewport: { width: 1280, height: 800 } }],
  ['iphone-13', playwright.devices['iPhone 13']],
].map(async ([name, options]) => {
  try {
    await visit(name, options);
    console.log(`${name.padEnd(9)} ok: revised "${target.title}" at ${target.age}, opened the saved lives, and replayed them exactly`);
  } catch (e) {
    console.error(`${name.padEnd(9)} FAIL: ${e.message}`);
    throw e;
  }
}));

await browser.close();
await server.close();
process.exit(runs.some((r) => r.status === 'rejected') ? 1 : 0);
