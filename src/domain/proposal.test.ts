import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../content/chapters';
import { allActivities, isAutoCheckable } from './check';
import type { ActivityAnswer } from './chapter';
import { levelFromScore, proposeLevel, type GradeMap } from './proposal';

const ch = CHAPTERS.d01;
const OUT = 'd01-r1';
const linked = allActivities(ch).filter((a) => a.outcomeIds.includes(OUT));
const autos = linked.filter(isAutoCheckable);
const opens = linked.filter((a) => !isAutoCheckable(a));

function answers(ratio: number): Record<string, ActivityAnswer> {
  const out: Record<string, ActivityAnswer> = {};
  for (const a of autos) out[a.id] = { values: {}, attempts: 1, helpsUsed: 0, correct: Math.round(ratio * 10), total: 10, updatedAt: '' };
  for (const a of opens) out[a.id] = { values: {}, attempts: 0, helpsUsed: 0, submitted: true, updatedAt: '' };
  return out;
}
const gradesAll = (g: number): GradeMap => Object.fromEntries(opens.map((a) => [a.id, { grade: g, gradedAt: '' }]));

describe('proposition de niveau de compétence', () => {
  it('le dossier 1 contient des activités automatiques et des productions liées à d01-r1', () => {
    expect(autos.length).toBeGreaterThan(0);
    expect(opens.length).toBeGreaterThan(0);
  });

  it('seuils : 85 → 4, 65 → 3, 40 → 2, sinon 1', () => {
    expect([100, 85, 84, 65, 64, 40, 39, 0].map(levelFromScore)).toEqual([4, 4, 3, 3, 2, 2, 1, 1]);
  });

  it('en attente tant que des activités manquent', () => {
    const p = proposeLevel(ch, OUT, {}, {});
    expect(p).toMatchObject({ ready: false, missing: linked.length });
  });

  it('en attente tant que des productions rendues ne sont pas notées', () => {
    const p = proposeLevel(ch, OUT, answers(1), {});
    expect(p).toMatchObject({ ready: false, missing: 0, toGrade: opens.length });
  });

  it('combine réussite automatique et notes /5, les productions comptant double', () => {
    const p = proposeLevel(ch, OUT, answers(0.8), gradesAll(3));
    const expected = Math.round(((autos.length * 0.8 + opens.length * 0.6 * 2) / (autos.length + opens.length * 2)) * 100);
    expect(p).toMatchObject({ ready: true, score: expected, level: levelFromScore(expected), autoScore: 80, gradeAverage: 3, gradedCount: opens.length });
  });

  it('tout réussi et 5/5 partout : niveau 4 ; tout raté et 0/5 : niveau 1', () => {
    expect(proposeLevel(ch, OUT, answers(1), gradesAll(5))).toMatchObject({ ready: true, level: 4, score: 100 });
    expect(proposeLevel(ch, OUT, answers(0), gradesAll(0))).toMatchObject({ ready: true, level: 1, score: 0 });
  });

  it('un résultat sans activité liée ne reçoit pas de proposition', () => {
    expect(proposeLevel(ch, 'inexistant', {}, {})).toBeNull();
  });
});
