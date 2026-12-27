import { LIBRARY_VERSION } from '../version';
import { simulateLife } from '../engine';
import { DEFAULT_PROFILE } from '../profile';
import { describe, expect, it } from 'vitest';
import { SECOND_TELLINGS } from '../events/library/second-tellings';
import { EVENT_BY_ID, EVENT_LIBRARY, validateLibrary } from '../events/registry';
import { SKIP_EVENT } from '../types';
import type { LifeEventDef } from '../events/types';

/** A valid event to break in one way per test. */
const base = (): LifeEventDef => ({
  ...EVENT_BY_ID['old-friend-returns'],
  id: 'test-event',
  since: 1,
  ages: [20, 40],
  followUps: [{ id: 'loneliness', factor: 1.5, years: 2 }],
  lasting: [{ key: 'mood', amount: 2, years: 2 }],
});
const problems = (patch: Partial<LifeEventDef>) => validateLibrary([...Object.values(EVENT_BY_ID), { ...base(), ...patch }]).filter((p) => p.includes('test-event'));

describe('event library validation', () => {
  it('accepts the shipped library and a valid event', () => {
    expect(validateLibrary()).toEqual([]);
    expect(problems({})).toEqual([]);
  });

  it('rejects impossible versions and age windows', () => {
    expect(problems({ since: 0 }).join()).toMatch(/library version/);
    expect(problems({ since: 99 }).join()).toMatch(/library version/);
    expect(problems({ ages: [90, 95] }).join()).toMatch(/never overlaps/);
    expect(problems({ ages: [40, 20] }).join()).toMatch(/bad age range/);
  });

  it('never words two questions the same way', () => {
    const seen = new Map<string, string>();
    for (const d of EVENT_LIBRARY)
      for (const [where, prompt] of [[`${d.id}/response`, d.response?.prompt], ...(d.scenarios ?? []).map((s) => [`${d.id}/${s.id}`, s.dilemma?.prompt])] as [string, unknown][]) {
        if (typeof prompt !== 'string') continue;
        expect(seen.get(prompt), `${where} repeats "${prompt}"`).toBeUndefined();
        seen.set(prompt, where);
      }
  });

  it('tells every event in at least two ways, and a second telling changes only the words', () => {
    for (const d of EVENT_LIBRARY) expect(d.scenarios!.length, d.id).toBeGreaterThanOrEqual(2);
    for (const id of Object.keys(SECOND_TELLINGS)) {
      const [first, ...rest] = EVENT_BY_ID[id].scenarios!;
      const told = rest.filter((s) => s.id.startsWith('told-'));
      expect(told.length, id).toBeGreaterThanOrEqual(1);
      for (const s of told) {
        expect([s.effects, s.lasting, s.followUps, s.apply, s.tone, s.weight, s.dilemma?.options], id).toEqual([first.effects, first.lasting, first.followUps, first.apply, first.tone, first.weight, first.dilemma?.options]);
        expect(!!s.dilemma, id).toBe(!!first.dilemma);
      }
    }
  });

  it('never asks one question in both of its wordings in the same life', () => {
    const asked = Object.keys(SECOND_TELLINGS).filter((id) => EVENT_BY_ID[id].scenarios![0].dilemma);
    for (const id of asked) expect(EVENT_BY_ID[id].recursFrom, `${id} returns, so a retelling could pose as new circumstances`).toBeUndefined();
    for (let i = 0; i < 150; i++) {
      const r = simulateLife(DEFAULT_PROFILE, { masterSeed: `TOLD-${i}`, libraryVersion: LIBRARY_VERSION }, 'A', { '*': 'auto' });
      for (const id of asked) expect(new Set(r.events.filter((e) => e.defId === id).map((e) => e.scenario)).size, `${id} in TOLD-${i}`).toBeLessThanOrEqual(1);
    }
  });

  it('checks recursion and scenario versions', () => {
    const sc = EVENT_BY_ID['career-pivot'].scenarios![0];
    const two = [sc, { ...sc, id: 'second' }];
    expect(problems({ scenarios: two, recursFrom: 1 })).toEqual([]);
    expect(problems({ scenarios: two, recursFrom: 99 }).join()).toMatch(/recursFrom/);
    expect(problems({ scenarios: [sc], recursFrom: 1 }).join()).toMatch(/second dilemma scenario|at least two dilemma/);
    expect(problems({ scenarios: [{ ...sc, since: 99 }, sc] }).join()).toMatch(/library version/);
  });

  it('rejects broken follow-ups and lasting effects', () => {
    expect(problems({ followUps: [{ id: 'no-such-event', factor: 2, years: 2 }] }).join()).toMatch(/unknown follow-up/);
    expect(problems({ followUps: [{ id: 'loneliness', factor: 0, years: 2 }] }).join()).toMatch(/positive factor/);
    expect(problems({ followUps: [{ id: 'loneliness', factor: 2, years: 0 }] }).join()).toMatch(/at least one year/);
    expect(problems({ lasting: [{ key: 'happiness', amount: 2, years: 2 }] }).join()).toMatch(/unknown key happiness/);
  });

  it('rejects reserved and duplicate option ids', () => {
    const sc = base().scenarios![0];
    const opts = sc.dilemma!.options;
    const withOptions = (options: typeof opts) => ({ scenarios: [{ ...sc, dilemma: { ...sc.dilemma!, options } }] });
    expect(problems(withOptions([{ ...opts[0], id: SKIP_EVENT }, opts[1]])).join()).toMatch(/reserved/);
    expect(problems(withOptions([opts[0], { ...opts[1], id: opts[0].id }])).join()).toMatch(/duplicate option ids/);
    expect(problems(withOptions([opts[0]])).join()).toMatch(/at least two options/);
  });

  it('rejects duplicate ids and scenarios', () => {
    expect(validateLibrary([base(), base()])).toContain('duplicate id test-event');
    const sc = base().scenarios![0];
    expect(problems({ scenarios: [sc, sc] }).join()).toMatch(/duplicate scenario/);
  });
});
