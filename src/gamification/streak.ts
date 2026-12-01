/**
 * Régularité : jours travaillés et série de semaines où l'objectif est atteint.
 *
 * Règles (pensées pour ne jamais culpabiliser) :
 *  - un jour compte s'il contient une activité pédagogique réelle (vérification, production rendue,
 *    XP obtenu) ; une simple connexion ne compte pas ;
 *  - une semaine de vacances (zone A) ou de pause ne compte pas et ne casse rien ;
 *  - une semaine manquée est pardonnée : la série est mise en pause, pas remise à zéro ;
 *    il faut deux semaines manquées d'affilée pour la clore ;
 *  - la semaine en cours ne peut pas faire échouer la série ;
 *  - le record ne baisse jamais ; aucune perte d'XP, de niveau ou de compétence.
 */
import { DEFAULT_WEEKLY_GOAL, PAUSES } from './config';

/** Date locale « AAAA-MM-JJ » (heure de Paris du navigateur). */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const parseDay = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

/** Lundi de la semaine d'un jour donné. */
export function weekStart(k: string): string {
  const d = parseDay(k);
  const dow = (d.getDay() + 6) % 7; // lundi = 0
  d.setDate(d.getDate() - dow);
  return dayKey(d);
}

function addDays(k: string, n: number): string {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function pauseOf(k: string, pauses = PAUSES) {
  return pauses.find((p) => k >= p.from && k < p.to);
}

/** Une semaine est en pause si au moins 4 de ses 5 jours de classe sont en vacances. */
export function isPauseWeek(monday: string, pauses = PAUSES): boolean {
  let off = 0;
  for (let i = 0; i < 5; i++) if (pauseOf(addDays(monday, i), pauses)) off++;
  return off >= 4;
}

export type WeekStatus = 'atteint' | 'pause' | 'manque' | 'pardonne' | 'en-cours';

export interface WeekInfo {
  monday: string;
  days: string[];
  status: WeekStatus;
}

export interface StreakInfo {
  /** Série actuelle (semaines où l'objectif est atteint). */
  current: number;
  record: number;
  goal: number;
  /** Semaine en cours. */
  thisWeek: { monday: string; days: string[]; done: number; reached: boolean; pause: boolean };
  /** Historique des semaines, de la plus ancienne à la plus récente. */
  weeks: WeekInfo[];
  /** La série est en pause après une semaine manquée : un message bienveillant invite à revenir. */
  onHold: boolean;
}

export function computeStreak(days: Iterable<string>, today: string, goal = DEFAULT_WEEKLY_GOAL, pauses = PAUSES): StreakInfo {
  const set = new Set([...days].filter((d) => d <= today));
  const byWeek = new Map<string, string[]>();
  for (const d of [...set].sort()) {
    const w = weekStart(d);
    if (!byWeek.has(w)) byWeek.set(w, []);
    byWeek.get(w)!.push(d);
  }
  const thisMonday = weekStart(today);
  const thisDays = byWeek.get(thisMonday) ?? [];
  const weeks: WeekInfo[] = [];
  let current = 0;
  let record = 0;
  let missedInARow = 0;

  const first = [...byWeek.keys()].sort()[0];
  if (first) {
    for (let w = first; w < thisMonday; w = addDays(w, 7)) {
      const wd = byWeek.get(w) ?? [];
      let status: WeekStatus;
      if (wd.length >= goal) {
        status = 'atteint';
        current++;
        missedInARow = 0;
      } else if (isPauseWeek(w, pauses)) {
        status = 'pause';
      } else {
        missedInARow++;
        if (missedInARow >= 2) {
          status = 'manque';
          current = 0;
        } else status = 'pardonne';
      }
      record = Math.max(record, current);
      weeks.push({ monday: w, days: wd, status });
    }
  }
  const reached = thisDays.length >= goal;
  if (reached) {
    current++;
    record = Math.max(record, current);
  }
  const pause = isPauseWeek(thisMonday, pauses);
  weeks.push({ monday: thisMonday, days: thisDays, status: reached ? 'atteint' : pause ? 'pause' : 'en-cours' });
  return {
    current,
    record,
    goal,
    thisWeek: { monday: thisMonday, days: thisDays, done: thisDays.length, reached, pause },
    weeks,
    onHold: !reached && missedInARow === 1 && current > 0,
  };
}
