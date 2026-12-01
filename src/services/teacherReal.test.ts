import type { OpenActivity } from '../domain/chapter';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../content/chapters';
import { allActivities } from '../domain/check';
import type { Account, CloudBackend, DataRow } from './cloud';
import { PRODUCTION_STATE_KEY, RealTeacherData } from './teacherReal';

const acc = (id: string, name: string, cls: string, role: 'student' | 'admin' = 'student'): Account => ({
  id, username: id, displayName: name, classLabel: cls, role, createdAt: '2026-11-01T00:00:00Z', lastSeenAt: null,
});

describe('espace enseignant : vraies données', () => {
  const ch = CHAPTERS.d01;
  const acts = allActivities(ch);
  const open = acts.find((a) => a.kind === 'open')!;
  const first = acts.find((a) => a.kind !== 'open')!;
  const rows: DataRow[] = [
    {
      userId: 'lea',
      key: 'answers.d01',
      updatedAt: '',
      value: {
        answers: {
          [first.id]: { values: {}, attempts: 4, helpsUsed: 1, correct: 2, total: 5, updatedAt: '2026-11-05T10:00:00Z' },
          [open.id]: { values: {}, attempts: 1, helpsUsed: 0, submitted: true, updatedAt: '2026-11-05T11:00:00Z' },
        },
        selfAssessment: {},
        visited: [],
        lastVisitedAt: '2026-11-05T11:00:00Z',
      },
    },
  ];
  const writes: Array<[string, string, unknown]> = [];
  const backend = { upsert: async (u: string, list: Array<{ key: string; value: unknown }>) => list.forEach((l) => writes.push([u, l.key, l.value])) } as unknown as CloudBackend;
  const t = new RealTeacherData([acc('admin', 'Prof', '', 'admin'), acc('lea', 'Léa Martin', '1re MCV A'), acc('noah', 'Noah Petit', '1re MCV A'), acc('ines', 'Inès D.', '')], rows, backend, Date.parse('2026-11-05T12:00:00Z'));

  it('ne montre que les élèves, regroupés par classe', () => {
    expect(t.listStudents().map((s) => s.pseudo)).toEqual(['Léa Martin', 'Noah Petit', 'Inès D.']);
    expect(t.listClasses().map((c) => [c.label, c.level, c.studentIds.length])).toEqual([
      ['1re MCV A', 'Première', 2],
      ['Sans classe', '', 1],
    ]);
  });

  it('calcule la progression réelle, les productions rendues et les difficultés', () => {
    expect(t.progressOf('lea')[0]).toMatchObject({ unitId: 'd01', activitiesTotal: acts.length });
    expect(t.progressOf('noah')).toEqual([]);
    expect(t.productions()).toEqual([expect.objectContaining({ studentId: 'lea', unitId: 'd01', state: 'a-corriger' })]);
    expect(t.difficulties()[0].label).toMatch(/4 tentatives/);
  });

  it('enregistre les niveaux validés et le statut des productions dans les données de l’élève', async () => {
    await t.setTeacherLevel('lea', 'd01-r1', 3);
    expect(t.masteryOf('lea')).toEqual([expect.objectContaining({ outcomeId: 'd01-r1', level: 3, origin: 'enseignant' })]);
    await t.setProductionState(t.productions()[0].id, 'corrigee');
    expect(writes).toEqual([
      ['lea', 'mastery', t.masteryOf('lea')],
      ['lea', PRODUCTION_STATE_KEY, { [open.id]: 'corrigee' }],
    ]);
  });
});

describe('copies des productions rendues', () => {
  it('donne à l’enseignant la consigne et les réponses rédigées de l’élève', () => {
    const open = allActivities(CHAPTERS.d01).find((a) => a.kind === 'open') as OpenActivity;
    const values = Object.fromEntries(open.prompts.map((p, i) => [p.id, i === 0 ? 'Bonjour Monsieur,\nvoici mon analyse.' : '']));
    const t = new RealTeacherData(
      [{ id: 'e1', username: 'a.fick', displayName: 'Antonia FICK', classLabel: 'TPRO', role: 'student', createdAt: '', lastSeenAt: null }],
      [{ userId: 'e1', key: 'answers.d01', value: { answers: { [open.id]: { values, attempts: 0, helpsUsed: 0, submitted: true, updatedAt: '2026-12-01T09:00:00Z' } }, visited: [], selfAssessment: {}, lastVisitedAt: '2026-12-01T09:00:00Z' }, updatedAt: '' }],
      null,
    );
    const [p] = t.productions();
    expect(p.copy?.instructions).toBe(open.instructions);
    expect(p.copy?.responses[0]).toEqual({ label: open.prompts[0].label, text: 'Bonjour Monsieur,\nvoici mon analyse.' });
    expect(p.copy?.responses).toHaveLength(open.prompts.length);
  });
});

describe('notes des productions', () => {
  it('enregistre la note chez l’élève, passe la production « corrigée » et alimente la proposition', async () => {
    const open = allActivities(CHAPTERS.d01).find((a) => a.kind === 'open')!;
    const saved: Array<{ key: string; value: unknown }> = [];
    const backend = { upsert: async (_u: string, rows: Array<{ key: string; value: unknown }>) => void saved.push(...rows) } as unknown as CloudBackend;
    const t = new RealTeacherData(
      [acc('e1', 'Antonia FICK', 'TPRO')],
      [{ userId: 'e1', key: 'answers.d01', value: { answers: { [open.id]: { values: {}, attempts: 0, helpsUsed: 0, submitted: true, updatedAt: '2026-12-01T09:00:00Z' } }, visited: [], selfAssessment: {}, lastVisitedAt: '2026-12-01T09:00:00Z' }, updatedAt: '' }],
      backend,
    );
    const [p] = t.productions();
    expect(t.proposalOf('e1', 'd01-r1')).toMatchObject({ ready: false, toGrade: 1 });
    await t.setProductionGrade(p.id, 4);
    expect(p.grade).toBe(4);
    expect(p.state).toBe('corrigee');
    expect(saved.find((r) => r.key === 'teacher.grades')?.value).toMatchObject({ [open.id]: { grade: 4 } });
    expect(saved.find((r) => r.key === PRODUCTION_STATE_KEY)?.value).toMatchObject({ [open.id]: 'corrigee' });
    expect(t.proposalOf('e1', 'd01-r1')).toMatchObject({ ready: false, toGrade: 0 });
    await t.setProductionGrade(p.id, null);
    expect(p.grade).toBeUndefined();
  });
});
