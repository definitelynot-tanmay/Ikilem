import { describe, expect, it } from 'vitest';
import { reviseDecision } from '../decisions';
import { simulatePair } from '../engine';
import { DEFAULT_PROFILE, END_AGE } from '../profile';
import { createSimulator, firstDifference } from '../progress';
import type { DecisionMap, LifeId, SimulationResult, SimulationSettings } from '../types';
import { LIBRARY_VERSION } from '../version';

const S = (seed: string, libraryVersion = LIBRARY_VERSION): SimulationSettings => ({ masterSeed: seed, libraryVersion });
const AUTO = { A: { '*': 'auto' }, B: { '*': 'auto' } };

/** Answers whatever is pending with one of its options, as a reader would. */
function answer(decisions: Record<LifeId, DecisionMap>, r: SimulationResult, turn: number): Record<LifeId, DecisionMap> {
  const next = { A: { ...decisions.A }, B: { ...decisions.B } };
  for (const l of r.pending) {
    const p = r[l].pending!;
    next[l][p.dilemmaId] = p.options[turn % p.options.length].id;
  }
  return next;
}

describe('resuming a simulation', () => {
  it('gives the same lives as a full run, year by year, in old and new libraries', () => {
    for (const [seed, version] of [['STEP-1', LIBRARY_VERSION], ['STEP-2', 1], ['STEP-3', 5]] as const) {
      const settings = S(seed, version);
      const simulate = createSimulator();
      for (let age = 0; age <= END_AGE; age += age % 10 === 9 ? 1 : 3) {
        expect(simulate(DEFAULT_PROFILE, settings, AUTO, age)).toEqual(simulatePair(DEFAULT_PROFILE, settings, AUTO, age));
      }
    }
  });

  it('gives the same lives through real answers, revisions, a change of default and a rewind', () => {
    const settings = S('ANSWERS');
    const simulate = createSimulator();
    let decisions: Record<LifeId, DecisionMap> = { A: {}, B: {} };
    let asked = 0;
    const same = (age: number) => {
      const r = simulate(DEFAULT_PROFILE, settings, decisions, age);
      expect(r).toEqual(simulatePair(DEFAULT_PROFILE, settings, decisions, age));
      return r;
    };
    for (let turn = 0; turn < 90; turn++) {
      const r = same(END_AGE);
      if (!r.pending.length) break;
      asked++;
      decisions = answer(decisions, r, turn);
    }
    expect(asked).toBeGreaterThan(10);
    expect(simulate(DEFAULT_PROFILE, settings, decisions, END_AGE).complete).toBe(true);
    const keys = Object.keys(decisions.A);
    decisions = { ...decisions, A: reviseDecision(decisions.A, keys[Math.floor(keys.length / 2)]) };
    same(END_AGE);
    decisions = { ...decisions, A: { ...decisions.A, '*': 'auto' } };
    same(END_AGE);
    same(20);
    same(0);
    same(55);
    const { '*': _default, ...explicit } = decisions.A;
    decisions = { ...decisions, A: explicit };
    same(END_AGE);
  });

  it('simulates only what is new', () => {
    const settings = S('REUSE');
    const simulate = createSimulator();
    const at60 = simulate(DEFAULT_PROFILE, settings, AUTO, 60);
    const at61 = simulate(DEFAULT_PROFILE, settings, AUTO, 61);
    expect(at61.A.years[60]).toBe(at60.A.years[60]);
    expect(simulate(DEFAULT_PROFILE, settings, AUTO, 10).A.years).toHaveLength(11);
    expect(simulate(DEFAULT_PROFILE, settings, AUTO, 61).A.years[61]).toBe(at61.A.years[61]);
    // Another character or other settings start over.
    expect(simulate({ ...DEFAULT_PROFILE }, settings, AUTO, 61).A.years[5]).not.toBe(at61.A.years[5]);
  });

  it('finds the first age that a change of answers can affect', () => {
    expect(firstDifference({ 'x@20': 'a' }, { 'x@20': 'a' })).toBe(Infinity);
    expect(firstDifference({ 'x@20': 'a', 'y@30': 'b' }, { 'x@20': 'a', 'y@30': 'c', 'z@41': 'd' })).toBe(30);
    expect(firstDifference({ 'x@20': 'a' }, {})).toBe(20);
    expect(firstDifference({ 'x@20': 'a' }, { 'x@20': 'a', '*': 'auto' })).toBe(0);
  });
});
