import { decisionAge } from './decisions';
import { pairOf, simulateLife } from './engine';
import { END_AGE, START_AGE } from './profile';
import { streamsFor } from './seed';
import type { DecisionMap, LifeId, LifeResult, Profile, SimulationResult, SimulationSettings } from './types';
import { generateWorld, type World } from './world';

/** The signature of simulatePair. */
type Simulate = (profile: Profile, settings: SimulationSettings, decisions: Record<LifeId, DecisionMap>, untilAge?: number) => SimulationResult;

/**
 * The first age at which two sets of answers can lead to different years.
 * Answers belong to an age (`archetype@age`); a change to anything else, such
 * as the '*' default, can matter from birth. Infinity: nothing changed.
 */
export function firstDifference(before: DecisionMap, after: DecisionMap): number {
  let first = Infinity;
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[key] !== after[key]) first = Math.min(first, decisionAge(key) ?? START_AGE);
  }
  return first;
}

/**
 * simulatePair with a memory: it continues from the years it already knows
 * instead of starting both lives at birth. Stepping a year simulates that
 * year, answering a decision simulates from its age on, and rewinding
 * simulates nothing. The result is always identical to simulatePair's.
 *
 * It remembers one simulation: a different profile or settings object starts
 * over. Results share their years, so treat them as read-only.
 */
export function createSimulator(): Simulate {
  let known: { profile: Profile; settings: SimulationSettings; world: World; lives: Partial<Record<LifeId, { decisions: DecisionMap; result: LifeResult }>> } | null = null;

  return function simulate(profile, settings, decisions, untilAge = END_AGE) {
    if (!known || known.profile !== profile || known.settings !== settings) {
      known = { profile, settings, world: generateWorld(streamsFor(settings.masterSeed).worldKey, START_AGE, END_AGE, profile.setting), lives: {} };
    }
    const { world, lives } = known;
    const run = (life: LifeId): LifeResult => {
      const before = lives[life];
      const changedAt = before ? firstDifference(before.decisions, decisions[life]) : START_AGE;
      const from = before && { ...before.result, years: before.result.years.filter((y) => y.age < changedAt) };
      const result = simulateLife(profile, settings, life, decisions[life], untilAge, world, from);
      // A rewind keeps the longer life, so stepping forward again costs nothing.
      const rewound = before && changedAt === Infinity && before.result.years.length > result.years.length;
      if (!rewound) lives[life] = { decisions: decisions[life], result };
      return result;
    };
    return pairOf(run('A'), run('B'), world, untilAge);
  };
}
