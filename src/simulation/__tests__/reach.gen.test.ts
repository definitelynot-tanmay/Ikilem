/**
 * Which archetypes does no life ever reach? Simulates varied characters until
 * every one has happened, and fails if some never do. Run with `npm run reach`
 * (up to about a minute); CI runs it when the simulation changes.
 */
import { expect, it } from 'vitest';
import { simulateLife } from '../engine';
import { EVENT_LIBRARY } from '../events/registry';
import { Rng } from '../rng';
import { LIBRARY_VERSION } from '../version';
import { randomProfile } from './characters';

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const MAX_LIVES = 1500;
/** Enough lives for the counts below to say something, even once everything has been seen. */
const MIN_LIVES = 500;

it.runIf(!!env.REPORT_REACH)('every archetype happens to someone', () => {
  const lives = new Map<string, number>(EVENT_LIBRARY.map((d) => [d.id, 0]));
  const told = new Set<string>();
  let n = 0;
  for (; n < MAX_LIVES && (n < MIN_LIVES || [...lives.values()].includes(0)); n++) {
    const settings = { masterSeed: `REACH-${n}`, libraryVersion: LIBRARY_VERSION };
    const { events } = simulateLife(randomProfile(new Rng(`reach/${n}`)), settings, n % 2 ? 'B' : 'A', { '*': 'auto' });
    for (const id of new Set(events.flatMap((e) => (e.defId && lives.has(e.defId) ? [e.defId] : [])))) lives.set(id, lives.get(id)! + 1);
    for (const e of events) if (e.scenario) told.add(`${e.defId}/${e.scenario}`);
  }
  const rare = [...lives].sort((a, b) => a[1] - b[1]).slice(0, 10).map(([id, c]) => `${id} (${c})`);
  const untold = EVENT_LIBRARY.flatMap((d) => (d.scenarios ?? []).map((sc) => `${d.id}/${sc.id}`)).filter((x) => !told.has(x));
  console.log(`${n} lives, library v${LIBRARY_VERSION}\nrarest archetypes: ${rare.join(', ')}\nscenarios not seen in these lives: ${untold.join(', ') || 'none'}`);
  expect([...lives].filter(([, c]) => c === 0).map(([id]) => id)).toEqual([]);
}, 180_000);
