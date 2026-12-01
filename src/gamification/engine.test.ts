import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../content/chapters';
import type { ActivityAnswer } from '../domain/chapter';
import { allActivities, isAutoCheckable } from '../domain/check';
import { GRADES, MAX_LEVEL, XP_RULES, xpForLevel } from './config';
import { deriveEvents, levelInfo, mergeLedger, totalXp } from './engine';

const d01 = CHAPTERS.d01;
const acts = allActivities(d01);
const done = (a: (typeof acts)[number], extra: Partial<ActivityAnswer> = {}): ActivityAnswer =>
  isAutoCheckable(a)
    ? { values: {}, attempts: 1, helpsUsed: 0, correct: 3, total: 4, updatedAt: '2026-10-05T10:00:00Z', ...extra }
    : { values: {}, attempts: 0, helpsUsed: 0, submitted: true, updatedAt: '2026-10-05T10:00:00Z', ...extra };
const allDone = Object.fromEntries(acts.map((a) => [a.id, done(a)]));

describe('moteur XP', () => {
  it('une activité terminée rapporte 10 XP, une fois', () => {
    const a = acts.find(isAutoCheckable)!;
    const ev = deriveEvents({ answers: { d01: { [a.id]: done(a) } }, grades: {}, mastery: [] });
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ kind: 'activity', xp: XP_RULES.activity, at: '2026-10-05T10:00:00Z' });
  });

  it('vérifier une activité laissée vide ne rapporte rien (pas de clic inutile)', () => {
    const a = acts.find(isAutoCheckable)!;
    const empty = deriveEvents({ answers: { d01: { [a.id]: done(a, { correct: 0, total: 4, values: {} }) } }, grades: {}, mastery: [] });
    expect(empty).toHaveLength(0);
    const tried = deriveEvents({ answers: { d01: { [a.id]: done(a, { correct: 0, total: 4, values: { q1: 'x', q2: '3' } }) } }, grades: {}, mastery: [] });
    expect(tried).toHaveLength(1); // réponses fausses mais réelles : l'effort compte
  });

  it('recommencer ou revérifier une activité ne rapporte rien de plus', () => {
    const a = acts.find(isAutoCheckable)!;
    const once = deriveEvents({ answers: { d01: { [a.id]: done(a) } }, grades: {}, mastery: [] });
    const r1 = mergeLedger({}, once);
    const again = deriveEvents({ answers: { d01: { [a.id]: done(a, { attempts: 9, updatedAt: '2026-11-01T00:00:00Z' }) } }, grades: {}, mastery: [] });
    const r2 = mergeLedger(r1.ledger, again);
    expect(r2.added).toHaveLength(0);
    expect(totalXp(r2.ledger)).toBe(XP_RULES.activity);
  });

  it('erreur corrigée : plusieurs vérifications puis réussite complète', () => {
    const a = acts.find(isAutoCheckable)!;
    const ev = deriveEvents({ answers: { d01: { [a.id]: done(a, { attempts: 3, correct: 4, total: 4 }) } }, grades: {}, mastery: [] });
    expect(ev.map((e) => e.kind).sort()).toEqual(['activity', 'correction']);
  });

  it('dossier entier : activités + missions + dossier, sans double comptage du dossier', () => {
    const ev = deriveEvents({ answers: { d01: allDone }, grades: {}, mastery: [] });
    const steps = d01.steps.filter((s) => (s.kind === 'mission' || s.kind === 'application') && s.activities.length).length;
    expect(ev.filter((e) => e.kind === 'activity')).toHaveLength(acts.length);
    expect(ev.filter((e) => e.kind === 'mission')).toHaveLength(steps);
    expect(ev.filter((e) => e.kind === 'unit')).toHaveLength(1);
    expect(new Set(ev.map((e) => e.key)).size).toBe(ev.length);
  });

  it('production notée et compétence validée (niveau 3 ou 4 seulement, par l’enseignant)', () => {
    const open = acts.find((a) => !isAutoCheckable(a))!;
    const ev = deriveEvents({
      answers: { d01: { [open.id]: done(open) } },
      grades: { [open.id]: { grade: 1, gradedAt: '2026-11-02T08:00:00Z' } },
      mastery: [
        { outcomeId: 'd01-r1', unitId: 'd01', level: 3, origin: 'enseignant', assessedAt: '2026-11-03T08:00:00Z' },
        { outcomeId: 'd02-r1', unitId: 'd02', level: 2, origin: 'enseignant', assessedAt: '2026-11-03T08:00:00Z' },
        { outcomeId: 'd03-r1', unitId: 'd03', level: 4, origin: 'indicatif', assessedAt: '2026-11-03T08:00:00Z' },
      ],
    });
    expect(ev.find((e) => e.kind === 'productionGraded')?.xp).toBe(XP_RULES.productionGraded); // même pour 1/5
    expect(ev.filter((e) => e.kind === 'competency').map((e) => e.key)).toEqual(['comp:d01-r1']);
  });

  it('les XP acquis ne baissent jamais, même si l’élève recommence le dossier', () => {
    const r1 = mergeLedger({}, deriveEvents({ answers: { d01: allDone }, grades: {}, mastery: [] }));
    const r2 = mergeLedger(r1.ledger, deriveEvents({ answers: { d01: {} }, grades: {}, mastery: [] }));
    expect(totalXp(r2.ledger)).toBe(totalXp(r1.ledger));
  });

  it('ancien élève : l’historique est repris avec les vraies dates', () => {
    const r = mergeLedger({}, deriveEvents({ answers: { d01: allDone }, grades: {}, mastery: [] }));
    expect(Object.values(r.ledger).every((e) => e.at.startsWith('2026-10-05'))).toBe(true);
  });
});

describe('niveaux et grades', () => {
  it('courbe croissante, premiers niveaux rapides', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(20);
    for (let l = 2; l <= MAX_LEVEL; l++) expect(xpForLevel(l)).toBeGreaterThan(xpForLevel(l - 1));
    expect(xpForLevel(MAX_LEVEL)).toBeLessThan(15000);
  });
  it('niveau, grade et progression', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, grade: 'Stagiaire', ratio: 0 });
    const l = levelInfo(xpForLevel(10) + 1);
    expect(l).toMatchObject({ level: 10, grade: 'Employé commercial', nextGrade: { level: 15 } });
    expect(levelInfo(999999)).toMatchObject({ level: MAX_LEVEL, grade: GRADES.at(-1)!.title, next: null, ratio: 1 });
  });
});
