import { CHAPTERS } from '../content/chapters';
import { UNITS } from '../content/units';
import type { GradeMap } from '../domain/proposal';
import { readChapter } from './chapterStore';
import { readJSON } from './storage';

/** Notes sur 5 données par l'enseignant (clé synchronisée depuis le serveur à la connexion). */
export const GRADES_KEY = 'teacher.grades';

export function readGrades(): GradeMap {
  return readJSON<GradeMap>(GRADES_KEY, {});
}

export type ProductionStatus =
  | { kind: 'a-corriger' }
  | { kind: 'corrigee'; grade: number }
  /** L'élève a modifié sa production après la note. */
  | { kind: 'modifiee'; previousGrade: number };

export function productionStatus(updatedAt: string | undefined, grade: { grade: number; gradedAt: string } | undefined): ProductionStatus {
  if (!grade) return { kind: 'a-corriger' };
  if (updatedAt && updatedAt > grade.gradedAt) return { kind: 'modifiee', previousGrade: grade.grade };
  return { kind: 'corrigee', grade: grade.grade };
}

export interface StudentProduction {
  unitId: string;
  stepId: string;
  activityId: string;
  label: string;
  title: string;
  submittedAt: string;
  status: ProductionStatus;
}

/** Productions rédigées rendues par l'élève connecté, les plus récentes d'abord. */
export function myProductions(): StudentProduction[] {
  const grades = readGrades();
  const out: StudentProduction[] = [];
  for (const u of UNITS) {
    const ch = CHAPTERS[u.id];
    if (!ch) continue;
    const rec = readChapter(u.id);
    for (const step of ch.steps)
      for (const a of step.activities) {
        const ans = rec.answers[a.id];
        if (a.kind !== 'open' || !ans?.submitted) continue;
        out.push({ unitId: u.id, stepId: step.id, activityId: a.id, label: a.label, title: a.title, submittedAt: ans.updatedAt, status: productionStatus(ans.updatedAt, grades[a.id]) });
      }
  }
  return out.sort((a, b) => (b.submittedAt > a.submittedAt ? 1 : -1));
}

export const formatGrade = (g: number) => String(g).replace('.', ',');
