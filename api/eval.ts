/**
 * Fonction serveur Vercel : évaluations en ligne (sans compte élève).
 *
 * Le corrigé et le calcul des notes vivent UNIQUEMENT ici, côté serveur :
 * ils ne sont jamais envoyés au navigateur des élèves.
 *
 * Actions (POST /api/eval, corps JSON { action, ... }) :
 *  - save      (public)  : enregistre la copie en cours ; { submit: true } la rend définitivement.
 *  - list      (admin)   : copies d'une évaluation, avec la correction et la note calculées.
 *  - override  (admin)   : le professeur fixe lui-même les points d'une question.
 *  - reopen    (admin)   : rouvre une copie rendue par erreur.
 *  - delete    (admin)   : supprime une copie (essais).
 *
 * (Code volontairement intégré à ce fichier : aucun import relatif dans les fonctions Vercel.)
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/* ========================================================================== */
/* Corrigé                                                                    */
/* ========================================================================== */

export type CompId = 'ARG' | 'MES' | 'ACT' | 'VAL';

export const COMPETENCES: Record<CompId, string> = {
  ARG: 'Argumenter',
  MES: 'C4B.4 · Mesurer et analyser les résultats et les écarts',
  ACT: 'C4B.4 · Proposer les actions correctives',
  VAL: 'C4B.5 · Valoriser les produits et/ou les services',
};

/** Les critères d'une réponse rédigée totalisent 3 (ou plus) pour une réponse complète. */
const RUBRIC_SCALE = 3;

interface Criterion {
  label: string;
  re: RegExp;
  pts: number;
}

type KeyBody =
  | { kind: 'choice'; answer: string; options: number }
  | { kind: 'multi'; answer: string[]; all: string[] }
  | { kind: 'grid'; answer: Record<string, string> }
  | { kind: 'number'; answer: number; tol: number; signHalf?: boolean }
  | { kind: 'text'; rubric: Criterion[]; minLength?: number };

export type KeyItem = KeyBody & {
  points: number;
  comp: CompId;
  notion: string;
  /** Toutes les questions valent 1 : « 10 questions justes sur 19 » ≈ 10/20. */
  /** Partie « attendue » du devoir. Le reste (core: false) est du bonus, sans que l'élève le sache. */
  core: boolean;
  /** Réponse attendue, en clair, pour le professeur. */
  expected: string;
};

export interface EvalGroup {
  id: string;
  label: string;
  /** Points de la note sur 20 attribués à ce groupe de questions. */
  points: number;
  items: string[];
}

export interface EvalKey {
  id: string;
  title: string;
  notions: Record<string, string>;
  /** Barème : chaque mini-étude de cas et l'étude de cas finale (total 20). */
  groups: EvalGroup[];
  items: Record<string, KeyItem>;
}

const CARACTERISER: EvalKey = {
  id: 'caracteriser-les-produits',
  title: 'Caractériser les produits',
  notions: {
    banal: 'Bien banal / anomal',
    durable: 'Bien durable / non durable',
    taux: "Taux d'évolution",
    cycle: 'Cycle de vie',
    assort: 'Assortiment',
    cond: 'Conditionnement, emballage, packaging',
    marque: 'Marques',
  },
  groups: [
    { id: 'c1', label: 'Biens banals et biens anomaux', points: 1, items: ['q1', 'q3', 'q1c'] },
    { id: 'c2', label: 'Biens durables et biens non durables', points: 1, items: ['q2', 'q4', 'q2c'] },
    { id: 'c3', label: 'Calculer les taux d’évolution', points: 1, items: ['q5', 'q6', 'q6b', 'q7'] },
    { id: 'c4', label: 'Le cycle de vie d’un produit', points: 1, items: ['q8', 'q9', 'q10'] },
    { id: 'c5', label: 'Caractériser l’assortiment', points: 1, items: ['q11', 'q12b', 'q12'] },
    { id: 'c6', label: 'Conditionnement et emballage', points: 1, items: ['q13', 'q14', 'b3'] },
    { id: 'c7', label: 'Identifier les marques', points: 1, items: ['q15', 'q16', 'q17'] },
    { id: 'final', label: 'Étude de cas finale · Altitude 23', points: 13, items: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11'] },
  ],
  items: {
    // ---------------- Partie 1 · produits
    q1: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'banal', core: true,
      answer: { r1: 'B', r2: 'A', r3: 'B', r4: 'A', r5: 'B', r6: 'A' },
      expected: 'Gourde B · VTT électrique A · Barre B · Montre GPS A · Chaussettes B · Kayak A',
    },
    q2: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'durable', core: true,
      answer: { r1: 'ND', r2: 'D', r3: 'ND', r4: 'D', r5: 'ND', r6: 'D' },
      expected: 'Cartouche ND · Tente D · Crème solaire ND · Bâtons D · Gel ND · Réchaud D',
    },
    q3: { kind: 'choice', points: 1, comp: 'ARG', notion: 'banal', core: true, answer: 'a', options: 4, expected: 'Bien banal : achat fréquent, par habitude' },
    q4: {
      kind: 'multi', points: 1, comp: 'ARG', notion: 'durable', core: true, answer: ['a', 'c'], all: ['a', 'b', 'c', 'd'],
      expected: 'Justes : t-shirt durable et banal ; champagne de mariage non durable et anomal',
    },
    // ---------------- Partie 2 · taux
    q5: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: true, answer: 25, tol: 0.15, signHalf: true, expected: '(300 − 240) ÷ 240 × 100 = + 25 %' },
    q6: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: true, answer: -20, tol: 0.15, signHalf: true, expected: '(120 − 150) ÷ 150 × 100 = − 20 %' },
    q6b: { kind: 'choice', points: 1, comp: 'MES', notion: 'taux', core: true, answer: 'a', options: 4, expected: '(40 − 50) ÷ 50 × 100 = − 20 %' },
    q7: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: true, answer: 54600, tol: 1, expected: '52 000 × 1,05 = 54 600 €' },
    // ---------------- Partie 3 · cycle de vie
    q8: {
      kind: 'grid', points: 1, comp: 'MES', notion: 'cycle', core: true,
      answer: { r1: 'cro', r2: 'mat', r3: 'dec', r4: 'lan' },
      expected: 'Padel croissance · Basket maturité · MP3 déclin · Lunettes connectées lancement',
    },
    q9: {
      kind: 'grid', points: 1, comp: 'ACT', notion: 'cycle', core: true,
      answer: { r1: 'agr', r2: 'main', r3: 'red', r4: 'avant' },
      expected: 'Padel agrandir · Basket maintenir · MP3 réduire et déstocker · Lunettes mettre en avant',
    },
    q10: { kind: 'choice', points: 1, comp: 'MES', notion: 'cycle', core: true, answer: 'a', options: 4, expected: 'Le produit entre en maturité' },
    // ---------------- Partie 4 · assortiment
    q11: { kind: 'grid', points: 1, comp: 'VAL', notion: 'assort', core: true, answer: { r1: 'ep', r2: 'lpp' }, expected: 'Glisse Spot étroit et profond · Supérette large et peu profond' },
    q12: {
      kind: 'grid', points: 1, comp: 'ACT', notion: 'assort', core: true,
      answer: { r1: 'pl', r2: 'pp', r3: 'ml', r4: 'mp' },
      expected: 'Skateboard plus large · Coloris plus profond · Accessoires moins large · Marques moins profond',
    },
    // ---------------- Partie 5 · conditionnement
    q13: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'cond', core: true,
      answer: { r1: 'C', r2: 'E', r3: 'P', r4: 'E', r5: 'C', r6: 'P' },
      expected: 'Pot de miel C · Carton de 12 E · Étiquette et couleurs P · Film du lot E · Bouteille C · Forme du flacon P',
    },
    q14: { kind: 'choice', points: 1, comp: 'VAL', notion: 'cond', core: true, answer: 'a', options: 4, expected: "L'étui en carton (la gourde est le produit)" },
    // ---------------- Partie 6 · marques
    q15: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'marque', core: true,
      answer: { r1: 'mn', r2: 'ens', r3: 'pp', r4: 'prem', r5: 'propre' },
      expected: 'Café Maestro MN · MarchéPlus MDD enseigne · Prix Malin premier prix · Terre d’Origine premium · Velika MDD propre',
    },
    q16: { kind: 'number', points: 1, comp: 'ARG', notion: 'marque', core: true, answer: -25, tol: 0.15, signHalf: true, expected: '(2,70 − 3,60) ÷ 3,60 × 100 = − 25 %' },
    q17: {
      kind: 'text', points: 1, comp: 'ARG', notion: 'marque', core: true, minLength: 25,
      expected: 'Prix plus bas (0,90 € ou 25 % d’économie) ; qualité équivalente (souvent même type de fabricant) ; marque garantie par le magasin. Formulé pour le client.',
      rubric: [
        { label: 'avantage prix / économie', re: /moins cher|économi|economi|prix (plus |moins )?bas|0[,.]9|90 ?(c|centimes)|25 ?%|petit prix|budget/i, pts: 1.5 },
        { label: 'qualité équivalente', re: /qualit|équivalent|equivalent|aussi bon|même (usine|fabricant|produit)|fabriqu|pareil|identique/i, pts: 1 },
        { label: 'garantie / confiance enseigne', re: /garanti|confiance|satisfait|rembours|notre marque|marque (du|de notre|de l['’]) ?(magasin|enseigne)|seulement (ici|chez)|exclusi/i, pts: 0.5 },
        { label: 's’adresse au client', re: /\bvous\b|\bvotre\b/i, pts: 0.5 },
      ],
    },
    q1c: { kind: 'choice', points: 1, comp: 'VAL', notion: 'banal', core: true, answer: 'a', options: 4, expected: 'Espace conseil : achat réfléchi (bien anomal), besoin d’un vendeur' },
    q2c: { kind: 'number', points: 1, comp: 'ARG', notion: 'durable', core: true, answer: 58.8, tol: 0.05, expected: '12 × 4,90 = 58,80 €' },
    q12b: { kind: 'number', points: 1, comp: 'VAL', notion: 'assort', core: true, answer: 24, tol: 0, expected: '4 coloris × 6 tailles = 24 références' },
    b3: { kind: 'choice', points: 1, comp: 'VAL', notion: 'cond', core: true, answer: 'a', options: 4, expected: 'Point vert : participation financière à la collecte, pas « recyclable »' },
    // ---------------- Étude de cas finale Altitude 23 (supplément, invisible pour l'élève)
    f1: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'banal', core: true,
      answer: { r1: 'AD', r2: 'BN', r3: 'AD', r4: 'BD' },
      expected: 'Chaussures anomal et durable · Gel banal et non durable · Tente anomal et durable · Chaussettes banal et durable',
    },
    f2: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: true, answer: 34.9, tol: 0.15, signHalf: true, expected: '(340 − 252) ÷ 252 × 100 ≈ + 34,9 %' },
    f3: {
      kind: 'grid', points: 1, comp: 'MES', notion: 'cycle', core: true,
      answer: { r1: 'cro', r2: 'dec', r3: 'mat', r4: 'lan' },
      expected: 'Chaussures croissance · Tente déclin · Cartouche maturité · Gourde lancement',
    },
    f4: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: true, answer: 44, tol: 0.15, signHalf: true, expected: '1,20 × 1,20 = 1,44 → + 44 %' },
    f5: { kind: 'choice', points: 1, comp: 'VAL', notion: 'assort', core: true, answer: 'a', options: 4, expected: 'Étroit et profond (660 ÷ 6 = 110 références par famille)' },
    f6: { kind: 'choice', points: 1, comp: 'ACT', notion: 'assort', core: true, answer: 'a', options: 4, expected: 'Option B : renforcer la spécialité trail, en croissance' },
    f7: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'cond', core: true,
      answer: { r1: 'C', r2: 'E', r3: 'E', r4: 'P' },
      expected: 'Étui conditionnement · Carton de 24 emballage · Palette emballage · Logo, photo, mention packaging',
    },
    f8: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'marque', core: true,
      answer: { r1: 'mn', r2: 'ens', r3: 'pp' },
      expected: 'Nordvik marque nationale · Altitude MDD enseigne · Base Camp MDD premier prix',
    },
    f9: { kind: 'number', points: 1, comp: 'ARG', notion: 'marque', core: true, answer: -20.4, tol: 0.15, signHalf: true, expected: '(39 − 49) ÷ 49 × 100 ≈ − 20,4 %' },
    f10: {
      kind: 'text', points: 1, comp: 'ARG', notion: 'marque', core: true, minLength: 25,
      expected: '10 € moins chère (− 20 %) pour la même fonction de filtration ; marque du magasin, garantie et conseillée par l’équipe. Formulé pour le client.',
      rubric: [
        { label: 'avantage prix', re: /moins ch[èe]re|[ée]conomi|10 ?(€|euros)|20 ?%|prix/i, pts: 1.5 },
        { label: 'même fonction / qualité', re: /m[êe]me|qualit|filtr|[ée]quivalent|aussi (bien|bonne|efficace)|pareil/i, pts: 1 },
        { label: 'marque du magasin / garantie', re: /garanti|notre marque|marque du magasin|exclusi|seulement (ici|chez)|confiance|nous/i, pts: 0.5 },
        { label: 's’adresse au client', re: /\bvous\b|\bvotre\b/i, pts: 0.5 },
      ],
    },
    f11: {
      kind: 'text', points: 1, comp: 'ACT', notion: 'cycle', core: true, minLength: 30,
      expected: 'Chaussures de trail : croissance (+ 40 % puis + 34,9 %) → agrandir la place, éviter les ruptures. Tente : déclin (− 10 % puis − 24,1 %) → réduire la place, déstocker.',
      rubric: [
        { label: 'chaussures en croissance', re: /croissance/i, pts: 0.75 },
        { label: 'tente en déclin', re: /d[ée]clin/i, pts: 0.75 },
        { label: 'agrandir / commander plus', re: /agrandi|augment.{0,25}(place|espace|stock|command)|plus de (place|stock)|davantage|command(er|e) plus|rupture/i, pts: 0.5 },
        { label: 'réduire / déstocker', re: /r[ée]dui|d[ée]stock|promo|solde|moins de place|retir|diminu/i, pts: 0.5 },
        { label: 'chiffres à l’appui', re: /\d+ ?%|34|24|40|\d{2,3} (à|->|→) ?\d/i, pts: 0.5 },
      ],
    },
  },
};

export const EVAL_KEYS: Record<string, EvalKey> = { [CARACTERISER.id]: CARACTERISER };

/* ========================================================================== */
/* Correction                                                                 */
/* ========================================================================== */

export type Answers = Record<string, unknown>;

export interface ItemResult {
  earned: number;
  max: number;
  attempted: boolean;
  core: boolean;
  comp: CompId;
  notion: string;
  expected: string;
  /** Question à relire par le professeur (réponse rédigée notée automatiquement). */
  review: boolean;
  overridden: boolean;
  /** L'élève a quitté la page pendant cette question : 0 point (sauf décision du professeur). */
  penalized: boolean;
  /** Critères repérés dans une réponse rédigée. */
  matched?: string[];
}

export type NotionStatus = 'acquis' | 'fragile' | 'en cours' | 'non acquis' | 'non évalué';

export interface Grade {
  items: Record<string, ItemResult>;
  coreMax: number;
  coreEarned: number;
  coreAttemptedMax: number;
  bonusMax: number;
  bonusEarned: number;
  bonusAttempted: number;
  /** Part de la partie attendue réussie (0–1). */
  mastery: number;
  /** Justesse des réponses données (0–1), toutes questions tentées confondues. */
  precision: number;
  /** Part de la partie attendue traitée (0–1). */
  coverage: number;
  noteExact: number;
  /** Note sur 20 arrondie au demi-point. */
  note: number;
  comps: Record<CompId, { level: number; ratio: number }>;
  notions: Record<string, NotionStatus>;
  toReview: number;
  /** Points obtenus par groupe (mini-études de cas sur 1, étude de cas finale sur 13). */
  groups: Record<string, { earned: number; max: number }>;
  penalized: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;


export function parseNumber(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  const s = raw
    .replace(/[\s  ]/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/[%€]/g, '')
    .replace(/,/g, '.');
  if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

function isAttempted(k: KeyItem, a: unknown): boolean {
  if (a === undefined || a === null) return false;
  switch (k.kind) {
    case 'choice':
      return typeof a === 'string' && a !== '';
    case 'multi':
      return Array.isArray(a) && a.length > 0;
    case 'grid':
      return typeof a === 'object' && Object.values(a as Record<string, unknown>).some((v) => typeof v === 'string' && v);
    case 'number':
      return typeof a === 'string' ? a.trim() !== '' : typeof a === 'number';
    case 'text':
      return typeof a === 'string' && a.trim().length >= 3;
  }
}

/** Fraction des points obtenue (0–1) et critères repérés pour une réponse rédigée. */
function scoreItem(k: KeyItem, a: unknown): { ratio: number; matched?: string[] } {
  switch (k.kind) {
    case 'choice':
      return { ratio: a === k.answer ? 1 : 0 };
    case 'multi': {
      // Chaque affirmation bien classée (cochée ou non) compte ; le hasard (moitié juste) vaut 0.
      const picked = new Set(Array.isArray(a) ? (a as string[]) : []);
      const good = k.all.filter((o) => picked.has(o) === k.answer.includes(o)).length;
      const half = k.all.length / 2;
      return { ratio: Math.max(0, (good - half) / half) };
    }
    case 'grid': {
      const rows = Object.keys(k.answer);
      const got = (a ?? {}) as Record<string, unknown>;
      return { ratio: rows.filter((r) => got[r] === k.answer[r]).length / rows.length };
    }
    case 'number': {
      const n = parseNumber(a);
      if (n === null) return { ratio: 0 };
      if (Math.abs(n - k.answer) <= k.tol) return { ratio: 1 };
      // Bonne valeur mais mauvais sens (hausse / baisse) : la moitié des points.
      if (k.signHalf && Math.abs(Math.abs(n) - Math.abs(k.answer)) <= k.tol) return { ratio: 0.5 };
      return { ratio: 0 };
    }
    case 'text': {
      const t = typeof a === 'string' ? a : '';
      if (t.trim().length < (k.minLength ?? 10)) return { ratio: 0, matched: [] };
      const hit = k.rubric.filter((c) => c.re.test(t));
      const pts = hit.reduce((s, c) => s + c.pts, 0);
      // Barème des critères sur 3 : la réponse complète vaut la question entière.
      return { ratio: Math.min(1, pts / RUBRIC_SCALE), matched: hit.map((c) => c.label) };
    }
  }
}

/**
 * Note sur 20 : chaque mini-étude de cas sur 1 point (7 points), l'étude de cas finale sur 13 points.
 * Dans chaque groupe, toutes les questions pèsent autant ; une question non traitée ou passée hors de la page vaut 0.
 * plafonnée à 20.
 */
export function gradeSubmission(key: EvalKey, answers: Answers, overrides: Record<string, unknown> = {}, penalizedIds: string[] = []): Grade {
  const items: Record<string, ItemResult> = {};
  const penalties = new Set(penalizedIds);
  let coreMax = 0, coreEarned = 0, coreAttemptedMax = 0, bonusMax = 0, bonusEarned = 0, bonusAttempted = 0;
  let attemptedMax = 0, attemptedEarned = 0, toReview = 0;

  for (const [id, k] of Object.entries(key.items)) {
    const a = answers[id];
    const attempted = isAttempted(k, a);
    const { ratio, matched } = attempted ? scoreItem(k, a) : { ratio: 0, matched: undefined };
    const ov = overrides[id];
    const overridden = typeof ov === 'number' && Number.isFinite(ov);
    const penalized = penalties.has(id);
    const earned = overridden ? Math.max(0, Math.min(k.points, ov as number)) : penalized ? 0 : round2(ratio * k.points);
    const review = k.kind === 'text' && attempted && !overridden && !penalized;
    if (review) toReview++;
    items[id] = { earned, max: k.points, attempted, core: k.core, comp: k.comp, notion: k.notion, expected: k.expected, review, overridden, penalized, matched };

    if (k.core) {
      coreMax += k.points;
      coreEarned += earned;
      if (attempted) coreAttemptedMax += k.points;
    } else {
      bonusMax += k.points;
      bonusEarned += earned;
      if (attempted) bonusAttempted++;
    }
    if (attempted) {
      attemptedMax += k.points;
      attemptedEarned += earned;
    }
  }

  const mastery = coreMax ? coreEarned / coreMax : 0;
  const coverage = coreMax ? coreAttemptedMax / coreMax : 0;
  const precision = attemptedMax ? attemptedEarned / attemptedMax : 0;
  // Barème : chaque mini-étude de cas sur 1 point, l'étude de cas finale sur 13 (total 20).
  const groups: Record<string, { earned: number; max: number }> = {};
  let noteExact = 0;
  for (const g of key.groups) {
    const its = g.items.map((id) => items[id]).filter(Boolean);
    const max = its.reduce((s, it) => s + it.max, 0);
    const got = its.reduce((s, it) => s + it.earned, 0);
    const earnedPts = max ? (g.points * got) / max : 0;
    groups[g.id] = { earned: round2(earnedPts), max: g.points };
    noteExact += earnedPts;
  }
  noteExact = Math.min(20, noteExact);

  // Notions : deux questions de forme différente vérifient chaque notion.
  const notions: Record<string, NotionStatus> = {};
  for (const n of Object.keys(key.notions)) {
    const rs = Object.values(items).filter((it) => it.notion === n && it.attempted).map((it) => it.earned / it.max);
    if (!rs.length) notions[n] = 'non évalué';
    else if (rs.every((r) => r >= 0.75)) notions[n] = 'acquis';
    else if (rs.every((r) => r < 0.5)) notions[n] = 'non acquis';
    else if (rs.some((r) => r >= 0.75) && rs.some((r) => r < 0.5)) notions[n] = 'fragile';
    else notions[n] = 'en cours';
  }

  // Compétences (0–6) : questions attendues (non traitées = 0) + questions bonus traitées.
  // Une notion « fragile » (réussie sous une forme, ratée sous une autre : hasard probable) pèse 10 % de moins.
  const comps = {} as Record<CompId, { level: number; ratio: number }>;
  for (const c of Object.keys(COMPETENCES) as CompId[]) {
    const its = Object.values(items).filter((it) => it.comp === c && (it.core || it.attempted));
    const max = its.reduce((s, it) => s + it.max, 0);
    let ratio = max ? its.reduce((s, it) => s + it.earned, 0) / max : 0;
    if (its.some((it) => notions[it.notion] === 'fragile')) ratio *= 0.9;
    comps[c] = { ratio: round2(ratio), level: Math.round(6 * ratio) };
  }

  return {
    items,
    coreMax, coreEarned: round2(coreEarned), coreAttemptedMax,
    bonusMax, bonusEarned: round2(bonusEarned), bonusAttempted,
    mastery: round2(mastery), precision: round2(precision), coverage: round2(coverage),
    noteExact: round2(noteExact),
    note: Math.round(noteExact * 2) / 2,
    comps, notions, toReview,
    groups,
    penalized: penalties.size,
  };
}

/* ========================================================================== */
/* Stockage                                                                   */
/* ========================================================================== */

export interface SubmissionRow {
  id: string;
  eval_id: string;
  last_name: string;
  first_name: string;
  answers: Answers;
  meta: Record<string, unknown>;
  overrides: Record<string, unknown>;
  status: 'draft' | 'submitted';
  started_at: string;
  updated_at: string;
  submitted_at: string | null;
}

/** Accès aux copies : Supabase en ligne, mémoire pour les tests et le serveur de développement. */
export interface EvalRepo {
  get(id: string): Promise<SubmissionRow | null>;
  insert(row: SubmissionRow): Promise<void>;
  update(id: string, patch: Partial<SubmissionRow>): Promise<void>;
  list(evalId: string): Promise<SubmissionRow[]>;
  remove(id: string): Promise<void>;
}

export const EVAL_SQL = "-- ============================================================================\n-- Rayon · migration 20261208_01 · copies des évaluations en ligne\n-- Additive et idempotente : peut être relancée sans effet ; ne touche à aucune donnée existante.\n--\n-- Les élèves passent une évaluation sans se connecter (NOM et prénom saisis au début).\n-- Leurs copies passent uniquement par la fonction serveur api/eval.ts (clé de service) :\n-- aucun accès direct depuis le navigateur, ni pour les visiteurs ni pour les comptes.\n-- ============================================================================\n\ncreate table if not exists public.eval_submissions (\n  id           uuid primary key,\n  eval_id      text not null,\n  last_name    text not null,\n  first_name   text not null,\n  answers      jsonb not null default '{}'::jsonb,\n  meta         jsonb not null default '{}'::jsonb,\n  overrides    jsonb not null default '{}'::jsonb,\n  status       text not null default 'draft' check (status in ('draft', 'submitted')),\n  started_at   timestamptz not null default now(),\n  updated_at   timestamptz not null default now(),\n  submitted_at timestamptz\n);\n\ncreate index if not exists eval_submissions_eval_idx on public.eval_submissions (eval_id);\n\nalter table public.eval_submissions enable row level security;\nrevoke all on public.eval_submissions from anon, authenticated;\n\n-- Prise en compte immédiate de la nouvelle table par l'API Supabase.\nnotify pgrst, 'reload schema';\n";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY = 60_000;

function cleanName(v: unknown) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
}

/** Ne garde que les réponses aux questions connues, sous une forme raisonnable. */
function cleanAnswers(key: EvalKey, raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const k = key.items[id];
    if (!k) continue;
    if (typeof v === 'string') out[id] = v.slice(0, k.kind === 'text' ? 2000 : 40);
    else if (Array.isArray(v)) out[id] = v.filter((x) => typeof x === 'string').slice(0, 10).map((x) => (x as string).slice(0, 20));
    else if (v && typeof v === 'object') {
      const g: Record<string, string> = {};
      for (const [r, c] of Object.entries(v as Record<string, unknown>).slice(0, 20)) if (typeof c === 'string') g[r.slice(0, 20)] = c.slice(0, 20);
      out[id] = g;
    }
  }
  return out;
}

function cleanMeta(key: EvalKey, raw: unknown, previous: Record<string, unknown> = {}): Record<string, unknown> {
  const m = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(v, 1e9)) : undefined);
  // Questions pendant lesquelles l'élève a quitté la page : on ne peut qu'en ajouter, jamais en retirer.
  const prev = Array.isArray(previous.penalized) ? (previous.penalized as unknown[]) : [];
  const next = Array.isArray(m.penalized) ? (m.penalized as unknown[]) : [];
  const penalized = [...new Set([...prev, ...next])].filter((id): id is string => typeof id === 'string' && id in key.items);
  return { activeSeconds: num(m.activeSeconds), leaves: num(m.leaves), lastPart: num(m.lastPart), seed: num(m.seed), penalized };
}

export const penalizedOf = (meta: Record<string, unknown> | null | undefined) =>
  Array.isArray(meta?.penalized) ? (meta!.penalized as unknown[]).filter((x): x is string => typeof x === 'string') : [];

export interface Outcome {
  status: number;
  body: unknown;
}

/** Cœur de l'API, indépendant de Supabase (testé avec une base en mémoire). */
export async function processAction(repo: EvalRepo, body: Record<string, unknown>, isAdmin: () => Promise<boolean>): Promise<Outcome> {
  const action = body.action;
  const evalId = typeof body.evalId === 'string' ? body.evalId : '';

  if (action === 'save') {
    const key = EVAL_KEYS[evalId];
    if (!key) return { status: 400, body: { error: 'Évaluation inconnue.' } };
    const id = typeof body.id === 'string' ? body.id : '';
    if (!UUID_RE.test(id)) return { status: 400, body: { error: 'Copie non identifiée.' } };
    const lastName = cleanName(body.lastName).toUpperCase();
    const firstName = cleanName(body.firstName);
    if (!lastName || !firstName) return { status: 400, body: { error: 'Indique ton NOM et ton prénom.' } };
    const now = new Date().toISOString();
    const answers = cleanAnswers(key, body.answers);
    const submit = body.submit === true;
    const existing = await repo.get(id);
    const meta = cleanMeta(key, body.meta, existing?.meta ?? {});
    if (existing && existing.eval_id !== evalId) return { status: 400, body: { error: 'Copie non identifiée.' } };
    if (existing?.status === 'submitted') return { status: 409, body: { error: 'Cette copie a déjà été rendue.', submitted: true } };
    const patch = {
      last_name: lastName,
      first_name: firstName,
      answers,
      meta,
      updated_at: now,
      ...(submit ? { status: 'submitted' as const, submitted_at: now } : {}),
    };
    if (existing) await repo.update(id, patch);
    else await repo.insert({ id, eval_id: evalId, overrides: {}, status: 'draft', started_at: now, submitted_at: null, ...patch });
    return { status: 200, body: { ok: true, savedAt: now, submitted: submit } };
  }

  if (!(await isAdmin())) return { status: 403, body: { error: 'Accès réservé au professeur connecté.' } };

  if (action === 'list') {
    const key = EVAL_KEYS[evalId];
    if (!key) return { status: 400, body: { error: 'Évaluation inconnue.' } };
    const rows = await repo.list(evalId);
    const submissions = rows.map((r) => ({ ...r, grade: gradeSubmission(key, r.answers ?? {}, r.overrides ?? {}, penalizedOf(r.meta)) }));
    return { status: 200, body: { submissions, competences: COMPETENCES, notions: key.notions, groups: key.groups.map(({ id, label, points, items }) => ({ id, label, points, items })) } };
  }

  if (action === 'importPoints') {
    // Correction faite hors de Rayon (par exemple par Claude) : { points: [{ copyId, itemId, points }] }.
    const key = EVAL_KEYS[evalId];
    if (!key) return { status: 400, body: { error: 'Évaluation inconnue.' } };
    const list = Array.isArray(body.points) ? (body.points as Record<string, unknown>[]) : [];
    if (!list.length || list.length > 2000) return { status: 400, body: { error: 'Aucun point à importer.' } };
    const byCopy = new Map<string, Record<string, number>>();
    const rejected: string[] = [];
    for (const p of list) {
      const copyId = typeof p.copyId === 'string' ? p.copyId : '';
      const itemId = typeof p.itemId === 'string' ? p.itemId : '';
      const pts = typeof p.points === 'number' ? p.points : NaN;
      const k = key.items[itemId];
      if (!UUID_RE.test(copyId) || !k || !(pts >= 0 && pts <= k.points)) {
        rejected.push(`${copyId || '?'} / ${itemId || '?'}`);
        continue;
      }
      byCopy.set(copyId, { ...(byCopy.get(copyId) ?? {}), [itemId]: Math.round(pts * 100) / 100 });
    }
    let applied = 0;
    for (const [copyId, pts] of byCopy) {
      const row = await repo.get(copyId);
      if (!row || row.eval_id !== evalId) {
        rejected.push(`${copyId} (copie introuvable)`);
        continue;
      }
      await repo.update(copyId, { overrides: { ...(row.overrides ?? {}), ...pts } });
      applied += Object.keys(pts).length;
    }
    return { status: 200, body: { ok: true, applied, rejected } };
  }

  const id = typeof body.id === 'string' ? body.id : '';
  const row = UUID_RE.test(id) ? await repo.get(id) : null;
  if (!row) return { status: 404, body: { error: 'Copie introuvable.' } };

  if (action === 'override') {
    const key = EVAL_KEYS[row.eval_id];
    const itemId = typeof body.itemId === 'string' ? body.itemId : '';
    const k = key?.items[itemId];
    if (!k) return { status: 400, body: { error: 'Question inconnue.' } };
    const overrides = { ...(row.overrides ?? {}) };
    if (body.points === null) delete overrides[itemId];
    else if (typeof body.points === 'number' && body.points >= 0 && body.points <= k.points) overrides[itemId] = body.points;
    else return { status: 400, body: { error: `Points entre 0 et ${k.points}.` } };
    await repo.update(id, { overrides });
    return { status: 200, body: { ok: true } };
  }

  if (action === 'reopen') {
    await repo.update(id, { status: 'draft', submitted_at: null });
    return { status: 200, body: { ok: true } };
  }

  if (action === 'delete') {
    await repo.remove(id);
    return { status: 200, body: { ok: true } };
  }

  return { status: 400, body: { error: 'Action inconnue.' } };
}

/* ========================================================================== */
/* Supabase                                                                   */
/* ========================================================================== */

function adminClient(): SupabaseClient | null {
  const e = process.env;
  const url = e.VITE_SUPABASE_URL || e.NEXT_PUBLIC_SUPABASE_URL || e.SUPABASE_URL;
  const key = e.SUPABASE_SERVICE_ROLE_KEY || e.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Même garde-fou que api/admin.ts : une préproduction n'écrit jamais dans la base des élèves. */
async function unsafeEnvironmentReason(sb: SupabaseClient, env: Record<string, string | undefined> = process.env): Promise<string | null> {
  if (env.VERCEL_ENV === 'production') return null;
  try {
    const { data, error } = await sb.rpc('rayon_environment_label');
    if (!error && data === 'staging') return null;
    if (!error && data === 'production') return 'Préproduction reliée à la base de production : action refusée.';
    return 'Base non marquée comme préproduction : action refusée par sécurité.';
  } catch {
    return 'Vérification de la base impossible : action refusée par sécurité.';
  }
}

const missingTable = (e: { message?: string; code?: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /eval_submissions/.test(e.message ?? '') && /exist|find|schema cache/i.test(e.message ?? ''));

/** Crée la table des copies si elle manque (production uniquement, comme api/admin.ts). */
async function installTable(): Promise<boolean> {
  const e = process.env;
  if (e.VERCEL_ENV !== 'production') return false;
  const raw = e.POSTGRES_URL_NON_POOLING || e.POSTGRES_URL || e.DATABASE_URL;
  if (!raw) return false;
  const connectionString = raw.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
  const pg = (await import('pg')).default;
  const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    await client.query(EVAL_SQL);
  } finally {
    await client.end();
  }
  return true;
}

class SupabaseRepo implements EvalRepo {
  constructor(private sb: SupabaseClient) {}
  private t() {
    return this.sb.from('eval_submissions');
  }
  private check(error: { message: string; code?: string } | null) {
    if (error) throw Object.assign(new Error(error.message), { code: error.code, missing: missingTable(error) });
  }
  async get(id: string) {
    const { data, error } = await this.t().select('*').eq('id', id).maybeSingle();
    this.check(error);
    return (data as SubmissionRow | null) ?? null;
  }
  async insert(row: SubmissionRow) {
    const { error } = await this.t().insert(row);
    this.check(error);
  }
  async update(id: string, patch: Partial<SubmissionRow>) {
    const { error } = await this.t().update(patch).eq('id', id);
    this.check(error);
  }
  async list(evalId: string) {
    const { data, error } = await this.t().select('*').eq('eval_id', evalId).order('last_name').order('first_name');
    this.check(error);
    return (data as SubmissionRow[]) ?? [];
  }
  async remove(id: string) {
    const { error } = await this.t().delete().eq('id', id);
    this.check(error);
  }
}

type Req = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type Res = { status: (code: number) => Res; json: (body: unknown) => void; setHeader: (k: string, v: string) => void };

async function isAdminRequest(sb: SupabaseClient, req: Req): Promise<boolean> {
  const h = req.headers.authorization ?? req.headers.Authorization;
  const header = Array.isArray(h) ? h[0] : h;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return false;
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return false;
  const { data: prof } = await sb.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  return prof?.role === 'admin';
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée.' });

  const sb = adminClient();
  if (!sb) return res.status(500).json({ error: 'Serveur non configuré.' });
  const unsafe = await unsafeEnvironmentReason(sb);
  if (unsafe) return res.status(503).json({ error: unsafe });

  let body: Record<string, unknown>;
  try {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
    if (raw.length > MAX_BODY) return res.status(413).json({ error: 'Copie trop volumineuse.' });
    body = JSON.parse(raw || '{}');
  } catch {
    return res.status(400).json({ error: 'Requête illisible.' });
  }

  const repo = new SupabaseRepo(sb);
  const run = () => processAction(repo, body, () => isAdminRequest(sb, req));
  try {
    let out: Outcome;
    try {
      out = await run();
    } catch (e) {
      if (!(e as { missing?: boolean }).missing) throw e;
      // Première utilisation : la table n'existe pas encore.
      if (!(await installTable())) {
        return res.status(500).json({ error: 'Table des évaluations absente : lance supabase/migrations/20261208_01_eval_submissions.sql dans Supabase.' });
      }
      await new Promise((r) => setTimeout(r, 1500));
      out = await run();
    }
    return res.status(out.status).json(out.body);
  } catch (e) {
    return res.status(500).json({ error: e instanceof Error ? e.message : 'Erreur serveur.' });
  }
}
