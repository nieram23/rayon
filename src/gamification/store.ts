/**
 * État de gamification de l'élève connecté, calculé à partir des données du poste
 * (qui sont la copie synchronisée de celles du serveur).
 */
import { CHAPTERS } from '../content/chapters';
import type { GradeMap } from '../domain/proposal';
import type { MasteryAssessment } from '../domain/types';
import { readChapter } from '../services/chapterStore';
import { KEYS, readJSON, writeJSON } from '../services/storage';
import { DEFAULT_WEEKLY_GOAL } from './config';
import { readDays } from './days';
import { deriveEvents, levelInfo, mergeLedger, totalXp, type Ledger, type LevelInfo, type XpEvent } from './engine';
import { computeStreak, dayKey, type StreakInfo } from './streak';
import { computeBadges, type BadgeState } from './badges';

export const LEDGER_KEY = 'gamification.ledger';
export const META_KEY = 'gamification.meta';
export const PREFS_KEY = 'gamification.prefs';

export interface GamificationMeta {
  /** Première ouverture avec la gamification : tout ce qui est antérieur est « repris de l'historique ». */
  startedAt: string;
  /** XP repris de l'historique à cette date. */
  retroXp: number;
}

export interface GamificationPrefs {
  /** Animations et notifications « +XP » (désactivables). */
  animations: boolean;
}

export function readPrefs(): GamificationPrefs {
  return { animations: true, ...readJSON<Partial<GamificationPrefs>>(PREFS_KEY, {}) };
}
export function savePrefs(p: GamificationPrefs) {
  writeJSON(PREFS_KEY, p);
}

export interface GamificationState {
  xp: number;
  level: LevelInfo;
  streak: StreakInfo;
  /** Historique, du plus récent au plus ancien. */
  history: XpEvent[];
  meta: GamificationMeta | null;
  badges: BadgeState[];
  records: {
    /** Jours travaillés connus au total. */
    workedDays: number;
    /** Semaines où l'objectif a été atteint. */
    weeksReached: number;
    /** Meilleure journée (XP gagnés le même jour). */
    bestDay: { day: string; xp: number } | null;
    activities: number;
    missions: number;
    units: number;
    corrections: number;
  };
}

function traces() {
  const answers: Record<string, ReturnType<typeof readChapter>['answers']> = {};
  for (const unitId of Object.keys(CHAPTERS)) {
    const r = readChapter(unitId);
    if (Object.keys(r.answers).length) answers[unitId] = r.answers;
  }
  return {
    answers,
    grades: readJSON<GradeMap>('teacher.grades', {}),
    mastery: readJSON<MasteryAssessment[]>(KEYS.mastery, []),
  };
}

/**
 * Met le registre à jour et renvoie les nouvelles sources d'XP.
 * Premier passage : l'historique est repris d'un bloc, sans notifications (firstRun).
 */
export function syncLedger(now = new Date()): { added: XpEvent[]; firstRun: boolean } {
  const stored = readJSON<Ledger>(LEDGER_KEY, {});
  const { ledger, added } = mergeLedger(stored, deriveEvents(traces()));
  let meta = readJSON<GamificationMeta | null>(META_KEY, null);
  const firstRun = !meta;
  if (added.length) writeJSON(LEDGER_KEY, ledger);
  if (!meta) {
    meta = { startedAt: now.toISOString(), retroXp: totalXp(ledger) };
    writeJSON(META_KEY, meta);
  }
  return { added: firstRun ? [] : added, firstRun };
}

export function readState(now = new Date()): GamificationState {
  const ledger = readJSON<Ledger>(LEDGER_KEY, {});
  const xp = totalXp(ledger);
  const history = Object.values(ledger).sort((a, b) => (b.at > a.at ? 1 : b.at < a.at ? -1 : a.key.localeCompare(b.key)));
  // Jours travaillés : ceux notés depuis la gamification + ceux attestés par l'historique (dates réelles, liste incomplète).
  const days = new Set(readDays());
  for (const e of history) if (e.kind !== 'competency' && e.kind !== 'productionGraded' && e.at) days.add(dayKey(new Date(e.at)));
  const streak = computeStreak(days, dayKey(now), DEFAULT_WEEKLY_GOAL);
  const perDay = new Map<string, number>();
  for (const e of history) if (e.at) perDay.set(dayKey(new Date(e.at)), (perDay.get(dayKey(new Date(e.at))) ?? 0) + e.xp);
  const best = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
  const count = (k: XpEvent['kind']) => history.filter((e) => e.kind === k).length;
  return {
    xp,
    level: levelInfo(xp),
    streak,
    history,
    meta: readJSON<GamificationMeta | null>(META_KEY, null),
    badges: computeBadges(ledger, streak, days.size),
    records: {
      workedDays: days.size,
      weeksReached: streak.weeks.filter((w) => w.status === 'atteint').length,
      bestDay: best ? { day: best[0], xp: best[1] } : null,
      activities: count('activity'),
      missions: count('mission'),
      units: count('unit') + count('scenario'),
      corrections: count('correction'),
    },
  };
}
