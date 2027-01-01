import { DEFAULT_PROFILE } from '../profile';
import type { Rng } from '../rng';
import type { Profile } from '../types';

const LEVEL3 = ['low', 'moderate', 'high'] as const;

/** A character anywhere in the space the profile page allows, extremes included. */
export function randomProfile(r: Rng): Profile {
  const attributes = Object.fromEntries(Object.keys(DEFAULT_PROFILE.attributes).map((k) => [k, r.chance(0.2) ? r.pick([0, 100]) : r.int(0, 100)])) as Profile['attributes'];
  return {
    ...DEFAULT_PROFILE,
    setting: r.pick(['rural', 'town', 'suburb', 'city'] as const),
    household: { income: r.pick(['struggling', 'lower-middle', 'middle', 'affluent'] as const), structure: r.pick(['two', 'single', 'extended', 'grandparents', 'foster'] as const) },
    childhood: {
      support: r.pick(LEVEL3),
      involvement: r.pick(LEVEL3),
      expectations: r.pick(['none', 'gentle', 'strong'] as const),
      education: r.pick(['limited', 'standard', 'excellent'] as const),
      social: r.pick(['difficult', 'ordinary', 'nurturing'] as const),
      exposure: r.pick(['narrow', 'some', 'wide'] as const),
    },
    attributes,
    luck: r.pick(['set', 'random'] as const),
    value: r.pick(['security', 'achievement', 'connection', 'freedom'] as const),
  };
}
