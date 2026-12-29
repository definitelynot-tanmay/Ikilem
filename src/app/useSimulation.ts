import { useMemo } from 'react';
import { createSimulator } from '../simulation';
import { useLab } from './store';

/** Shared by the pages, so opening the retrospective does not simulate the lives again. */
const simulate = createSimulator();

/** Both lives as far as the reader has advanced them. */
export function useSimulation() {
  const { profile, settings, decisions, progressAge } = useLab().state;
  return useMemo(() => simulate(profile, settings, decisions, progressAge), [profile, settings, decisions, progressAge]);
}
