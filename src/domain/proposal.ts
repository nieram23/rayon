import type { ActivityAnswer, Chapter } from './chapter';
import type { MasteryLevel } from './types';
import { allActivities, isAutoCheckable } from './check';

/**
 * Proposition de niveau de maîtrise pour un résultat attendu, calculée à partir de :
 *  - la réussite des activités vérifiées automatiquement (dernière vérification : bonnes réponses / total) ;
 *  - les notes sur 5 données par l'enseignant aux productions rédigées.
 *
 * Ce n'est qu'une PROPOSITION : le niveau officiel reste celui que l'enseignant valide.
 * Elle n'est calculée que lorsque toutes les activités liées au résultat sont faites
 * et toutes les productions liées notées.
 */

/** Note d'une production, sur 5. */
export interface ProductionGrade {
  grade: number;
  gradedAt: string;
}
export type GradeMap = Record<string, ProductionGrade>;

/** Une production rédigée compte double : elle mobilise davantage la compétence qu'une question fermée. */
export const PRODUCTION_WEIGHT = 2;

/** Seuils de passage d'un niveau à l'autre (score en %). */
export const LEVEL_THRESHOLDS: Array<[min: number, level: MasteryLevel]> = [
  [85, 4],
  [65, 3],
  [40, 2],
  [0, 1],
];

export function levelFromScore(score: number): MasteryLevel {
  return LEVEL_THRESHOLDS.find(([min]) => score >= min)![1];
}

export type Proposal =
  | {
      ready: true;
      level: MasteryLevel;
      /** Score global en %. */
      score: number;
      autoCount: number;
      /** Réussite moyenne des activités vérifiées automatiquement, en %. */
      autoScore: number | null;
      gradedCount: number;
      /** Moyenne des notes des productions, sur 5. */
      gradeAverage: number | null;
    }
  | {
      ready: false;
      /** Activités liées pas encore faites. */
      missing: number;
      /** Productions rendues pas encore notées. */
      toGrade: number;
      total: number;
    };

/** Ce qui alimente la proposition : activités du dossier liées à ce résultat attendu. */
export function proposeLevel(ch: Chapter, outcomeId: string, answers: Record<string, ActivityAnswer> | undefined, grades: GradeMap): Proposal | null {
  const linked = allActivities(ch).filter((a) => a.outcomeIds.includes(outcomeId));
  if (!linked.length) return null;
  const ans = answers ?? {};
  let missing = 0;
  let toGrade = 0;
  let weighted = 0;
  let weights = 0;
  let autoSum = 0;
  let autoCount = 0;
  let gradeSum = 0;
  let gradedCount = 0;

  for (const a of linked) {
    const r = ans[a.id];
    if (isAutoCheckable(a)) {
      if (!r || !r.attempts || !r.total) {
        missing++;
        continue;
      }
      const ratio = (r.correct ?? 0) / r.total;
      autoSum += ratio;
      autoCount++;
      weighted += ratio;
      weights += 1;
    } else {
      if (!r?.submitted) {
        missing++;
        continue;
      }
      const g = grades[a.id];
      if (!g) {
        toGrade++;
        continue;
      }
      const ratio = Math.min(5, Math.max(0, g.grade)) / 5;
      gradeSum += g.grade;
      gradedCount++;
      weighted += ratio * PRODUCTION_WEIGHT;
      weights += PRODUCTION_WEIGHT;
    }
  }

  if (missing || toGrade || !weights) return { ready: false, missing, toGrade, total: linked.length };
  const score = Math.round((weighted / weights) * 100);
  return {
    ready: true,
    level: levelFromScore(score),
    score,
    autoCount,
    autoScore: autoCount ? Math.round((autoSum / autoCount) * 100) : null,
    gradedCount,
    gradeAverage: gradedCount ? Math.round((gradeSum / gradedCount) * 10) / 10 : null,
  };
}
