import { readJSON, writeJSON } from '../services/storage';
import { GAMIFICATION_ENABLED } from './config';
import { dayKey } from './streak';

/** Jours où l'élève a réellement travaillé (clé synchronisée « activity.days »). */
export const DAYS_KEY = 'activity.days';

export function readDays(): string[] {
  const v = readJSON<unknown>(DAYS_KEY, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

/** Note la journée : appelé après une vérification ou une production rendue (jamais à la simple connexion). */
export function recordActivityDay(now = new Date()) {
  if (!GAMIFICATION_ENABLED) return;
  const k = dayKey(now);
  const days = readDays();
  if (days.includes(k)) return;
  writeJSON(DAYS_KEY, [...days, k].sort().slice(-400));
}
