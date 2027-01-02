import { describe, expect, it } from 'vitest';
import { simulateLife } from '../engine';
import { Rng } from '../rng';
import { randomProfile } from './characters';

/**
 * Situations that could never happen before library v14 (issue #59). The seeds
 * come from the reach report (reach.gen.test.ts), which looks at every archetype.
 */
const life = (n: number, libraryVersion: number) =>
  simulateLife(randomProfile(new Rng(`reach/${n}`)), { masterSeed: `REACH-${n}`, libraryVersion }, n % 2 ? 'B' : 'A', { '*': 'auto' });
const find = (n: number, version: number, defId: string, scenario?: string) => life(n, version).events.find((e) => e.defId === defId && e.scenario && (!scenario || e.scenario === scenario));

describe('situations made reachable in library v14', () => {
  it('an old mentor or boss can return, once they have been out of touch', () => {
    for (const [n, scenario] of [[0, 'job-offer'], [4, 'advice-in-crisis']] as const) {
      expect(find(n, 13, 'mentor-returns'), `life ${n}, v13`).toBeUndefined();
      const result = life(n, 14);
      const event = result.events.find((e) => e.defId === 'mentor-returns' && e.scenario === scenario)!;
      expect(event, `life ${n}, v14`).toBeDefined();
      const [name] = event.people!;
      const before = result.events.filter((e) => e.people?.includes(name) && e.age < event.age);
      expect(before.length, 'someone they already knew').toBeGreaterThan(0);
      expect(event.age - before[before.length - 1].age).toBeGreaterThanOrEqual(5);
    }
  });

  it('wanting recognition or approval can come to a reckoning', () => {
    for (const [n, scenario] of [[155, 'recognition'], [178, 'approval']] as const) {
      expect(find(n, 13, 'ambition-reckoning', scenario)).toBeUndefined();
      expect(find(n, 14, 'ambition-reckoning', scenario), `life ${n}`).toBeDefined();
    }
  });
});

/** Rare before library v15 (issue #67): under 1% of varied lives each, and now between 1% and 2%. */
describe('situations made likelier in library v15', () => {
  it.each([
    ['sabbatical', 'second-leave', [0, 25, 102]],
    ['divorce-terms', undefined, [15, 151, 155]],
    ['partner-criminal-links', undefined, [5, 65, 109]],
  ] as const)('%s comes up where it did not before', (defId, scenario, seeds) => {
    for (const n of seeds) {
      expect(find(n, 14, defId, scenario), `life ${n}, v14`).toBeUndefined();
      expect(find(n, 15, defId, scenario), `life ${n}, v15`).toBeDefined();
    }
  });
});
