import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { EVAL_KEYS, EVAL_SQL, gradeSubmission, parseNumber, processAction, type Answers, type EvalRepo, type KeyItem, type SubmissionRow } from '../../api/eval';
import { EVALS, evalFromPath } from '.';
import type { EvalItem } from './types';
import { buildSequence } from './EvalApp';

const def = EVALS[0];
const key = EVAL_KEYS[def.id];
const clientItems = def.parts.flatMap((p, pi) => p.items.map((it) => ({ it, pi })));

/** Réponse juste pour une question du corrigé. */
function good(k: KeyItem): unknown {
  switch (k.kind) {
    case 'choice':
      return k.answer;
    case 'multi':
      return k.answer;
    case 'grid':
      return { ...k.answer };
    case 'number':
      return String(k.answer).replace('.', ',');
    case 'text':
      return 'Vous ' + k.rubric.map((c) => c.label).join(', ') + ' : ' + k.expected;
  }
}

/** Réponse fausse plausible. */
function bad(k: KeyItem, it: EvalItem): unknown {
  switch (k.kind) {
    case 'choice':
      return (it as Extract<EvalItem, { kind: 'choice' }>).options.find((o) => o.id !== k.answer)!.id;
    case 'multi':
      return k.all.filter((o) => !k.answer.includes(o));
    case 'grid': {
      const cols = (it as Extract<EvalItem, { kind: 'grid' }>).columns.map((c) => c.id);
      return Object.fromEntries(Object.entries(k.answer).map(([r, c]) => [r, cols.find((x) => x !== c)!]));
    }
    case 'number':
      return String(k.answer * 3 + 7);
    case 'text':
      return 'je ne sais pas trop quoi dire ici';
  }
}

describe('évaluation « Caractériser les produits » : contenu et corrigé', () => {
  it('le SQL intégré au serveur est celui de la migration', () => {
    expect(EVAL_SQL).toBe(readFileSync('supabase/migrations/20261208_01_eval_submissions.sql', 'utf8'));
  });

  it('chaque question affichée a un corrigé cohérent, et inversement', () => {
    expect(Object.keys(key.items).sort()).toEqual(clientItems.map((c) => c.it.id).sort());
    for (const { it, pi } of clientItems) {
      const k = key.items[it.id];
      expect(k.kind, it.id).toBe(it.kind);
      // Partie attendue = les 7 mini-études de cas ; l'étude de cas finale = supplément (invisible pour l'élève).
      expect(k.core, it.id).toBe(true);
      void pi;
      if (it.kind === 'choice' && k.kind === 'choice') {
        expect(it.options.map((o) => o.id)).toContain(k.answer);
        expect(it.options).toHaveLength(k.options);
      }
      if (it.kind === 'multi' && k.kind === 'multi') expect(it.options.map((o) => o.id).sort()).toEqual([...k.all].sort());
      if (it.kind === 'grid' && k.kind === 'grid') {
        expect(Object.keys(k.answer).sort()).toEqual(it.rows.map((r) => r.id).sort());
        for (const c of Object.values(k.answer)) expect(it.columns.map((x) => x.id)).toContain(c);
      }
    }
  });

  it('le corrigé n’est jamais dans le contenu envoyé aux élèves', () => {
    const src = readFileSync('src/evals/caracteriserProduits.ts', 'utf8');
    expect(src).not.toMatch(/answer|expected|correct/i);
  });

  it('chaque notion est vérifiée par au moins deux questions de forme différente', () => {
    for (const n of Object.keys(key.notions)) {
      const its = Object.values(key.items).filter((k) => k.notion === n && k.core);
      expect(its.length, n).toBeGreaterThanOrEqual(2);
      expect(new Set(its.map((k) => k.kind)).size, n).toBeGreaterThanOrEqual(2);
    }
  });

  it('chaque compétence est évaluée dans la partie attendue', () => {
    for (const c of ['ARG', 'MES', 'ACT', 'VAL']) expect(Object.values(key.items).some((k) => k.comp === c && k.core)).toBe(true);
  });

  it('adresse du devoir, avec ou sans accents', () => {
    expect(evalFromPath('/eval-caracteriser-les-produits')?.id).toBe(def.id);
    expect(evalFromPath('/eval-caract%C3%A9riser-les-produits')?.id).toBe(def.id);
    expect(evalFromPath('/eval-inconnu')).toBeNull();
    expect(evalFromPath('/')).toBeUndefined();
  });
});

describe('ordre des questions', () => {
  it('les études de cas sont mélangées, mais leurs questions restent groupées et dans l’ordre', () => {
    for (const seed of [3, 17, 2024]) {
      const seq = buildSequence(def, seed);
      const partsSeen = seq.map((q) => q.part.id).filter((p, i, arr) => arr.indexOf(p) === i);
      // Chaque étude de cas apparaît d'un seul bloc.
      expect(partsSeen.length).toBe(def.parts.length);
      for (const p of def.parts) {
        const ids = seq.filter((q) => q.part.id === p.id).map((q) => q.item.id);
        expect(ids).toEqual(p.items.map((it) => it.id));
      }
      // L'étude de cas finale vient toujours en dernier, dans l'ordre.
      expect(partsSeen.slice(7)).toEqual(['k1', 'k2', 'k3', 'k4']);
    }
  });

  it('chaque copie a toutes les questions une fois, l’étude de cas finale en dernier', () => {
    const ids = clientItems.map((c) => c.it.id).sort();
    for (const seed of [1, 42, 123456789]) {
      const seq = buildSequence(def, seed).map((q) => q.item.id);
      expect([...seq].sort()).toEqual(ids);
      // L'étude de cas finale (onze dernières questions) vient après les sept mini-études de cas.
      expect(seq.slice(-11)).toEqual(key.groups.find((g) => g.id === 'final')!.items);
    }
  });

  it('deux voisins ne voient pas les questions dans le même ordre', () => {
    const orders = new Set(Array.from({ length: 30 }, (_, i) => buildSequence(def, i * 7919 + 3).map((q) => q.item.id).join()));
    expect(orders.size).toBeGreaterThan(25); // 7 cas : 5 040 ordres possibles
    // Même copie, même ordre (rechargement de la page).
    expect(buildSequence(def, 99).map((q) => q.item.id)).toEqual(buildSequence(def, 99).map((q) => q.item.id));
  });
});

describe('correction', () => {
  const allGood = Object.fromEntries(Object.entries(key.items).map(([id, k]) => [id, good(k)])) as Answers;

  it('lit les nombres saisis à la française', () => {
    expect(parseNumber('+ 25 %')).toBe(25);
    expect(parseNumber('−20')).toBe(-20);
    expect(parseNumber('54 600 €')).toBe(54600);
    expect(parseNumber('12,5')).toBe(12.5);
    expect(parseNumber('vingt')).toBeNull();
  });

  it('copie parfaite : 20/20 et 6 partout ; copie vide : 0', () => {
    const g = gradeSubmission(key, allGood);
    expect(g.note).toBe(20);
    expect(Object.values(g.comps).every((c) => c.level === 6)).toBe(true);
    expect(gradeSubmission(key, {}).note).toBe(0);
    expect(gradeSubmission(key, allGood).groups.final).toEqual({ earned: 13, max: 13 });
  });

  it('un taux juste mais de mauvais signe vaut la moitié des points', () => {
    const g = gradeSubmission(key, { q6: '20' });
    expect(g.items.q6.earned).toBe(0.5);
  });

  it('cocher au hasard dans une question à choix multiples ne rapporte rien en moyenne', () => {
    expect(gradeSubmission(key, { q4: ['a', 'b'] }).items.q4.earned).toBe(0);
    expect(gradeSubmission(key, { q4: ['a', 'b', 'c', 'd'] }).items.q4.earned).toBe(0);
  });

  it('le professeur peut fixer les points d’une réponse rédigée', () => {
    const g = gradeSubmission(key, { q17: 'Il est moins cher et de même qualité.' }, { q17: 1 });
    expect(g.items.q17.earned).toBe(1);
    expect(g.items.q17.overridden).toBe(true);
  });

  /** Profils d'élèves : la note doit rester juste entre « lent appliqué » et « rapide négligé ». */
  function profile(coreShare: number, accuracy: number, bonusShare: number) {
    const answers: Answers = {};
    const core = clientItems.filter((c) => key.items[c.it.id].core);
    const bonus = clientItems.filter((c) => !key.items[c.it.id].core);
    const take = (list: typeof core, share: number) => list.slice(0, Math.round(list.length * share));
    const done = [...take(core, coreShare), ...take(bonus, bonusShare)];
    done.forEach(({ it }, i) => {
      const k = key.items[it.id];
      // Erreurs réparties régulièrement selon la justesse visée.
      const ok = (i + 1) * accuracy - Math.floor(i * accuracy) >= 1 || accuracy === 1;
      answers[it.id] = ok ? good(k) : bad(k, it);
    });
    return gradeSubmission(key, answers);
  }

  it('lent mais appliqué ≥ rapide mais négligé ; rapide et appliqué en tête', () => {
    const slowCareful = profile(0.75, 1, 0);
    const fastCareless = profile(1, 0.6, 1);
    const fastCareful = profile(1, 0.95, 1);
    const slowCareless = profile(0.7, 0.55, 0);
    expect(fastCareful.note).toBeGreaterThan(slowCareful.note);
    expect(fastCareful.note).toBeGreaterThan(fastCareless.note);
    expect(slowCareless.note).toBeLessThan(fastCareless.note);
  });

  const fill = (ids: string[], ok = true) =>
    Object.fromEntries(ids.map((id) => [id, ok ? good(key.items[id]) : bad(key.items[id], clientItems.find((c) => c.it.id === id)!.it)])) as Answers;
  const group = (id: string) => key.groups.find((g) => g.id === id)!.items;

  it('barème : 7 mini-études de cas sur 1 point, étude de cas finale sur 13', () => {
    expect(key.groups.reduce((s, g) => s + g.points, 0)).toBe(20);
    expect(key.groups.filter((g) => g.id !== 'final').map((g) => g.points)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    // Chaque question appartient à un et un seul groupe, dans l'ordre d'affichage.
    expect(key.groups.flatMap((g) => g.items)).toEqual(clientItems.map((c) => c.it.id));
    const allCases = key.groups.filter((g) => g.id !== 'final').flatMap((g) => g.items);
    expect(gradeSubmission(key, fill(allCases)).note).toBe(7);
    expect(gradeSubmission(key, fill(group('final'))).note).toBe(13);
    expect(gradeSubmission(key, fill(group('c3'))).groups.c3).toEqual({ earned: 1, max: 1 });
  });

  it('quitter la page pendant une question la met à 0, sauf décision du professeur', () => {
    const answers = fill(group('c1'));
    expect(gradeSubmission(key, answers).groups.c1.earned).toBe(1);
    const g = gradeSubmission(key, answers, {}, ['q3']);
    expect(g.items.q3.earned).toBe(0);
    expect(g.items.q3.penalized).toBe(true);
    expect(g.groups.c1.earned).toBeCloseTo(2 / 3, 2);
    expect(g.penalized).toBe(1);
    expect(gradeSubmission(key, answers, { q3: 1 }, ['q3']).items.q3.earned).toBe(1);
  });

  it('répondre entièrement au hasard donne une note faible', () => {
    let total = 0;
    const runs = 200;
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let r = 0; r < runs; r++) {
      const answers: Answers = {};
      for (const { it } of clientItems) {
        if (it.kind === 'choice') answers[it.id] = it.options[Math.floor(rnd() * it.options.length)].id;
        else if (it.kind === 'multi') answers[it.id] = it.options.filter(() => rnd() < 0.5).map((o) => o.id);
        else if (it.kind === 'grid') answers[it.id] = Object.fromEntries(it.rows.map((row) => [row.id, it.columns[Math.floor(rnd() * it.columns.length)].id]));
        else if (it.kind === 'number') answers[it.id] = String(Math.round(rnd() * 100));
        else answers[it.id] = 'bof';
      }
      total += gradeSubmission(key, answers).noteExact;
    }
    expect(total / runs).toBeLessThan(8);
  });
});

describe('serveur des évaluations', () => {
  function memoryRepo(): EvalRepo & { rows: Map<string, SubmissionRow> } {
    const rows = new Map<string, SubmissionRow>();
    return {
      rows,
      get: async (id) => rows.get(id) ?? null,
      insert: async (r) => void rows.set(r.id, structuredClone(r)),
      update: async (id, p) => void rows.set(id, { ...rows.get(id)!, ...structuredClone(p) }),
      list: async (e) => [...rows.values()].filter((r) => r.eval_id === e),
      remove: async (id) => void rows.delete(id),
    };
  }
  const ID = '6f1c2d4e-8a9b-4c3d-9e2f-1a2b3c4d5e6f';
  const yes = async () => true;
  const no = async () => false;

  it('enregistre, rend la copie puis refuse toute modification', async () => {
    const repo = memoryRepo();
    const base = { action: 'save', evalId: def.id, id: ID, lastName: 'martin', firstName: ' Léa ', answers: { q5: '25', zz: 'inconnue' }, meta: { activeSeconds: 60, leaves: 1 } };
    expect((await processAction(repo, base, no)).status).toBe(200);
    const row = repo.rows.get(ID)!;
    expect(row).toMatchObject({ last_name: 'MARTIN', first_name: 'Léa', status: 'draft' });
    expect(row.answers).toEqual({ q5: '25' });
    expect((await processAction(repo, { ...base, submit: true }, no)).status).toBe(200);
    expect(repo.rows.get(ID)!.status).toBe('submitted');
    const again = await processAction(repo, { ...base, answers: { q5: '99' } }, no);
    expect(again.status).toBe(409);
    expect(repo.rows.get(ID)!.answers).toEqual({ q5: '25' });
  });

  it('une question passée hors de la page reste à 0 : l’élève ne peut pas effacer la pénalité', async () => {
    const repo = memoryRepo();
    const base = { action: 'save', evalId: def.id, id: ID, lastName: 'A', firstName: 'B', answers: {} };
    await processAction(repo, { ...base, meta: { penalized: ['q5', 'inconnue'] } }, no);
    await processAction(repo, { ...base, meta: { penalized: [] } }, no);
    expect(repo.rows.get(ID)!.meta.penalized).toEqual(['q5']);
    await processAction(repo, { ...base, meta: { penalized: ['q6'] } }, no);
    expect(repo.rows.get(ID)!.meta.penalized).toEqual(['q5', 'q6']);
  });

  it('importe les points d’une correction faite hors de Rayon', async () => {
    const repo = memoryRepo();
    await processAction(repo, { action: 'save', evalId: def.id, id: ID, lastName: 'A', firstName: 'B', answers: { q17: 'bof' }, submit: true }, no);
    const body = { action: 'importPoints', evalId: def.id, points: [{ copyId: ID, itemId: 'q17', points: 0.75 }, { copyId: ID, itemId: 'zz', points: 1 }] };
    expect((await processAction(repo, body, no)).status).toBe(403);
    const out = await processAction(repo, body, yes);
    expect(out.body).toMatchObject({ applied: 1 });
    expect(repo.rows.get(ID)!.overrides).toEqual({ q17: 0.75 });
  });

  it('refuse une évaluation inconnue, une copie sans nom ou sans identifiant valide', async () => {
    const repo = memoryRepo();
    expect((await processAction(repo, { action: 'save', evalId: 'x', id: ID, lastName: 'A', firstName: 'B' }, no)).status).toBe(400);
    expect((await processAction(repo, { action: 'save', evalId: def.id, id: ID, lastName: '', firstName: 'B' }, no)).status).toBe(400);
    expect((await processAction(repo, { action: 'save', evalId: def.id, id: 'abc', lastName: 'A', firstName: 'B' }, no)).status).toBe(400);
  });

  it('résultats, points fixés, réouverture et suppression : professeur uniquement', async () => {
    const repo = memoryRepo();
    await processAction(repo, { action: 'save', evalId: def.id, id: ID, lastName: 'A', firstName: 'B', answers: { q17: 'moins cher' }, submit: true }, no);
    expect((await processAction(repo, { action: 'list', evalId: def.id }, no)).status).toBe(403);
    const list = await processAction(repo, { action: 'list', evalId: def.id }, yes);
    expect((list.body as { submissions: unknown[] }).submissions).toHaveLength(1);
    expect((await processAction(repo, { action: 'override', id: ID, itemId: 'q17', points: 2 }, yes)).status).toBe(400);
    expect((await processAction(repo, { action: 'override', id: ID, itemId: 'q17', points: 0.5 }, yes)).status).toBe(200);
    expect(repo.rows.get(ID)!.overrides).toEqual({ q17: 0.5 });
    await processAction(repo, { action: 'reopen', id: ID }, yes);
    expect(repo.rows.get(ID)!.status).toBe('draft');
    await processAction(repo, { action: 'delete', id: ID }, yes);
    expect(repo.rows.size).toBe(0);
  });
});
