/**
 * Données de démonstration de la version de test (VITE_MOCK_SEED=1) : comptes fictifs, aucun élève réel.
 * Uniquement dans le simulateur local ; jamais dans le site relié à Supabase.
 */
import { CHAPTERS } from '../../content/chapters';
import type { ActivityAnswer } from '../../domain/chapter';
import { allActivities, isAutoCheckable } from '../../domain/check';
import { MOCK_ADMIN } from './mockBackend';

const DB_KEY = 'rayon-mock.db';
const PASSWORD = 'test123';

const at = (daysAgo: number, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const dayOf = (daysAgo: number) => at(daysAgo).slice(0, 10);

/** Réponses fictives : les n premières activités d'un dossier, étalées dans le temps. */
function answers(unitId: string, n: number, opts: { from: number; to: number; retryEvery?: number; score?: number }) {
  const acts = allActivities(CHAPTERS[unitId]).slice(0, n);
  const out: Record<string, ActivityAnswer> = {};
  acts.forEach((a, i) => {
    const daysAgo = Math.round(opts.from - ((opts.from - opts.to) * i) / Math.max(1, acts.length - 1));
    if (isAutoCheckable(a)) {
      const retry = opts.retryEvery && i % opts.retryEvery === 0;
      const total = 4;
      const correct = retry ? total : Math.round(total * (opts.score ?? 0.8));
      out[a.id] = { values: {}, attempts: retry ? 3 : 1, helpsUsed: retry ? 2 : 0, correct, total, updatedAt: at(daysAgo, 9 + (i % 6)) };
    } else {
      const first = a.kind === 'open' ? a.prompts[0]?.id : undefined;
      out[a.id] = {
        values: first ? { [first]: 'Bonjour,\nje propose de garder les deux canaux : le magasin pour le conseil et le site pour le retrait rapide.' } : {},
        attempts: 1,
        helpsUsed: 0,
        submitted: true,
        updatedAt: at(daysAgo, 11),
      };
    }
  });
  return out;
}

const record = (a: Record<string, ActivityAnswer>) => ({
  answers: a,
  selfAssessment: {},
  visited: [],
  lastVisitedAt: Object.values(a).map((x) => x.updatedAt).sort().at(-1),
});

export function seedMockDatabase() {
  try {
    if (localStorage.getItem(DB_KEY)) return;
  } catch {
    return;
  }
  const now = new Date().toISOString();
  const user = (id: string, username: string, displayName: string, role: 'admin' | 'student' = 'student') => ({
    id,
    username,
    displayName,
    classLabel: role === 'admin' ? '' : '1re MCV (démo)',
    role,
    createdAt: at(80),
    lastSeenAt: null,
    password: role === 'admin' ? MOCK_ADMIN.password : PASSWORD,
  });
  const users = [
    user('adm', MOCK_ADMIN.username, 'M. Bournicon', 'admin'),
    user('u-lea', 'lea.ancienne', 'Léa ANCIENNE'),
    user('u-ines', 'ines.reguliere', 'Inès RÉGULIÈRE'),
    user('u-tom', 'tom.difficulte', 'Tom DIFFICULTÉ'),
    user('u-noah', 'noah.nouveau', 'Noah NOUVEAU'),
  ];

  // Léa : travaille depuis la rentrée, avant la gamification (historique à reprendre).
  const leaD01 = answers('d01', allActivities(CHAPTERS.d01).length, { from: 60, to: 35, retryEvery: 5 });
  const leaD02 = answers('d02', 18, { from: 30, to: 12 });
  const leaOpen = allActivities(CHAPTERS.d01).filter((a) => a.kind === 'open').map((a) => a.id);
  // Inès : régulière, a déjà la gamification depuis 5 semaines.
  const inesD03 = answers('d03', 22, { from: 33, to: 1 });
  const inesDays = [33, 31, 26, 24, 19, 17, 12, 10, 5, 3, 1].map(dayOf);
  // Tom : en difficulté, beaucoup de tentatives et d'erreurs corrigées.
  const tomD01 = answers('d01', 12, { from: 20, to: 2, retryEvery: 2, score: 0.4 });

  const data = [
    { userId: 'u-lea', key: 'answers.d01', value: record(leaD01), updatedAt: now },
    { userId: 'u-lea', key: 'answers.d02', value: record(leaD02), updatedAt: now },
    {
      userId: 'u-lea',
      key: 'teacher.grades',
      value: Object.fromEntries(leaOpen.slice(0, 3).map((id, i) => [id, { grade: [4, 3, 5][i], gradedAt: at(30 - i) }])),
      updatedAt: now,
    },
    { userId: 'u-lea', key: 'teacher.productions', value: Object.fromEntries(leaOpen.slice(0, 3).map((id) => [id, 'corrigee'])), updatedAt: now },
    { userId: 'u-lea', key: 'mastery', value: [{ outcomeId: 'd01-r1', unitId: 'd01', level: 3, origin: 'enseignant', assessedAt: at(28) }], updatedAt: now },
    { userId: 'u-ines', key: 'answers.d03', value: record(inesD03), updatedAt: now },
    { userId: 'u-ines', key: 'activity.days', value: inesDays, updatedAt: now },
    { userId: 'u-tom', key: 'answers.d01', value: record(tomD01), updatedAt: now },
  ];
  localStorage.setItem(DB_KEY, JSON.stringify({ users, data }));
}
