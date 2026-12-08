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

export interface EvalKey {
  id: string;
  title: string;
  notions: Record<string, string>;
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
      expected: 'Cartouche ND · Tente D · Crème solaire ND · Raquette D · Gel ND · Casque D',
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
      expected: 'Escalade plus large · Coloris plus profond · Nutrition moins large · Marques moins profond',
    },
    // ---------------- Partie 5 · conditionnement
    q13: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'cond', core: true,
      answer: { r1: 'C', r2: 'E', r3: 'P', r4: 'E', r5: 'C', r6: 'P' },
      expected: 'Tube C · Carton de 24 E · Couleurs et logo P · Film du pack E · Flacon C · Forme du flacon P',
    },
    q14: { kind: 'choice', points: 1, comp: 'VAL', notion: 'cond', core: true, answer: 'a', options: 4, expected: "L'étui en carton (la gourde est le produit)" },
    // ---------------- Partie 6 · marques
    q15: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'marque', core: true,
      answer: { r1: 'mn', r2: 'ens', r3: 'pp', r4: 'prem', r5: 'propre' },
      expected: 'Nordvik MN · MarchéPlus MDD enseigne · Prix Malin premier prix · Terre d’Origine premium · Velika MDD propre',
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
    // ---------------- Partie 7 · (bonus, invisible pour l'élève)
    b1: { kind: 'choice', points: 1, comp: 'MES', notion: 'taux', core: false, answer: 'a', options: 4, expected: 'Soustraction inversée : (92 − 80) ÷ 80 × 100 = + 15 %' },
    q12b: { kind: 'number', points: 1, comp: 'VAL', notion: 'assort', core: true, answer: 24, tol: 0, expected: '4 coloris × 6 tailles = 24 références' },
    b3: { kind: 'choice', points: 1, comp: 'VAL', notion: 'cond', core: false, answer: 'a', options: 4, expected: 'Point vert : participation financière à la collecte, pas « recyclable »' },
    b4: {
      kind: 'text', points: 1, comp: 'ACT', notion: 'cycle', core: false, minLength: 20,
      expected: 'Déclin (− 25 % puis − 30 %). Actions : déstocker (promotion, soldes), réduire la place en rayon, arrêter les commandes / retirer le produit.',
      rubric: [
        { label: 'phase de déclin', re: /d[ée]clin/i, pts: 0.75 },
        { label: 'déstocker / promotion', re: /d[ée]stock|promo|solde|r[ée]duction de prix|remise|prix barr|braderie|liquid|baisser le prix/i, pts: 1 },
        { label: 'réduire la place', re: /(r[ée]dui|dimin|lib[ée]r|enlev).{0,40}(place|espace|lin[ée]aire|rayon|stock)|moins de place/i, pts: 0.75 },
        { label: 'arrêter / retirer', re: /(arr[êe]t|stop|ne plus|plus de|cesser).{0,25}(command|achet|vend)|retir|d[ée]r[ée]f[ée]renc|supprim/i, pts: 0.75 },
      ],
    },
    // ---------------- Partie 8 · (bonus)
    b5: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: false, answer: 8, tol: 0.15, signHalf: true, expected: '1,20 × 0,90 = 1,08 → + 8 %' },
    b6: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: false, answer: 25, tol: 0.15, expected: '1 ÷ 0,80 = 1,25 → + 25 %' },
    b7: {
      kind: 'text', points: 1, comp: 'VAL', notion: 'cond', core: false, minLength: 20,
      expected: 'Deux éléments de packaging cohérents avec « nature / écologie » : couleurs (vert…), logo, photo de nature, mention écologique, matière recyclée…',
      rubric: [
        { label: 'couleurs', re: /couleur|vert|bleu|marron|beige|blanc|noir|orange|jaune|rouge/i, pts: 0.75 },
        { label: 'logo / nom', re: /logo|nom de la marque|nom altitude|typograph|police|écriture|ecriture/i, pts: 0.75 },
        { label: 'image / illustration', re: /photo|image|dessin|illustr|montagne|nature|paysage|for[êe]t|lac|sommet/i, pts: 0.75 },
        { label: 'message / matière', re: /slogan|phrase|message|mention|[ée]colo|recycl|plan[èe]te|sans plastique|kraft|carton|mati[èe]re|forme/i, pts: 0.75 },
      ],
    },
    b8: {
      kind: 'text', points: 1, comp: 'ACT', notion: 'cycle', core: false, minLength: 25,
      expected: 'Trottinettes + 35 % : croissance → agrandir la place, éviter les ruptures. Skateboards − 12 % puis − 18 % : déclin → réduire la place, déstocker.',
      rubric: [
        { label: 'trottinettes en croissance', re: /croissance/i, pts: 0.75 },
        { label: 'skateboards en déclin', re: /d[ée]clin/i, pts: 0.75 },
        { label: 'agrandir pour les trottinettes', re: /agrandi|augment.{0,25}(place|espace|stock|command)|plus de (place|stock|trottinettes)|davantage|command(er|e) plus|rupture/i, pts: 0.75 },
        { label: 'réduire / déstocker les skateboards', re: /r[ée]dui|d[ée]stock|promo|solde|moins de place|retir|diminu/i, pts: 0.75 },
      ],
    },
    // ---------------- Parties 9 et 10 · (bonus)
    b9: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'banal', core: false,
      answer: { r1: 'AD', r2: 'BN', r3: 'AN', r4: 'BD' },
      expected: 'Sac de couchage anomal et durable · Lyophilisé banal et non durable · Feu d’artifice anomal et non durable · Chaussettes banal et durable',
    },
    b10: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: false, answer: -7.5, tol: 0.15, signHalf: true, expected: '(44 400 − 48 000) ÷ 48 000 × 100 = − 7,5 %' },
    b11: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: false, answer: 300, tol: 0, expected: '360 ÷ 1,20 = 300 gourdes' },
    b12: { kind: 'choice', points: 1, comp: 'ACT', notion: 'cycle', core: false, answer: 'a', options: 4, expected: 'Lancement : mettre en avant pour faire connaître' },
    b13: { kind: 'choice', points: 1, comp: 'VAL', notion: 'assort', core: false, answer: 'a', options: 4, expected: 'Spécialiste : étroit et profond' },
    b16: { kind: 'number', points: 1, comp: 'VAL', notion: 'assort', core: false, answer: 90, tol: 0, expected: '540 ÷ 6 = 90 références par famille' },
    b14: {
      kind: 'multi', points: 1, comp: 'ARG', notion: 'marque', core: false, answer: ['a', 'b'], all: ['a', 'b', 'c', 'd'],
      expected: 'Justes : marge plus élevée ; fidélisation',
    },
    b15: {
      kind: 'grid', points: 1, comp: 'VAL', notion: 'cond', core: false,
      answer: { r1: 'rec', r2: 'pct', r3: 'tri', r4: 'nat' },
      expected: 'Möbius recyclable · Möbius % matière recyclée · Triman + Info-tri où trier · Tidy Man ne pas jeter dans la nature',
    },
    b17: { kind: 'number', points: 1, comp: 'MES', notion: 'taux', core: false, answer: 21, tol: 0.15, signHalf: true, expected: '1,10 × 1,10 = 1,21 → + 21 %' },
    b18: {
      kind: 'text', points: 1, comp: 'ARG', notion: 'banal', core: false, minLength: 25,
      expected: 'Bien anomal : rassurer par au moins deux arguments ou services (garantie, essai / montage en magasin, conseil, qualité : imperméable, légère…, paiement en plusieurs fois, échange / retour).',
      rubric: [
        { label: 'garantie / retour', re: /garanti|SAV|service apr[èe]s|[ée]chang|retour|rembours|satisfait/i, pts: 1 },
        { label: 'essai / démonstration', re: /essa[iy]|test|montage|monter|d[ée]monstr|voir (la|en)|exposition|expos[ée]e/i, pts: 1 },
        { label: 'qualité du produit', re: /qualit|imperm[ée]able|l[ée]g[èe]re|solide|r[ée]sistant|robuste|durable|longtemps|ann[ée]es|confort/i, pts: 1 },
        { label: 'facilité de paiement / conseil', re: /plusieurs fois|[ée]chelonn|paiement|cr[ée]dit|conseil|accompagn/i, pts: 0.5 },
        { label: 's’adresse au client', re: /\bvous\b|\bvotre\b/i, pts: 0.5 },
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
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Justesse sous laquelle les points bonus ne comptent pas, et à partir de laquelle ils comptent en entier. */
const BONUS_PRECISION_MIN = 0.5;
const BONUS_PRECISION_FULL = 0.8;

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
 * Note sur 20 = 20 × (points de base + points bonus × facteur de justesse) ÷ nombre de questions de base, plafonnée à 20.
 * Chaque question vaut 1 point. Le facteur vaut 1 à partir de 80 % de réponses justes, 0 sous 50 %, progressif entre les deux.
 * plafonnée à 20.
 */
export function gradeSubmission(key: EvalKey, answers: Answers, overrides: Record<string, unknown> = {}): Grade {
  const items: Record<string, ItemResult> = {};
  let coreMax = 0, coreEarned = 0, coreAttemptedMax = 0, bonusMax = 0, bonusEarned = 0, bonusAttempted = 0;
  let attemptedMax = 0, attemptedEarned = 0, toReview = 0;

  for (const [id, k] of Object.entries(key.items)) {
    const a = answers[id];
    const attempted = isAttempted(k, a);
    const { ratio, matched } = attempted ? scoreItem(k, a) : { ratio: 0, matched: undefined };
    const ov = overrides[id];
    const overridden = typeof ov === 'number' && Number.isFinite(ov);
    const earned = overridden ? Math.max(0, Math.min(k.points, ov as number)) : round2(ratio * k.points);
    const review = k.kind === 'text' && attempted && !overridden;
    if (review) toReview++;
    items[id] = { earned, max: k.points, attempted, core: k.core, comp: k.comp, notion: k.notion, expected: k.expected, review, overridden, matched };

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
  // Une question bonus juste vaut 1 point, comme une question de base : 19 points = 20/20, d'où qu'ils viennent.
  // Pour ne pas récompenser les réponses au hasard, les points bonus comptent en entier à partir de 80 % de
  // réponses justes, pas du tout sous 50 %, et progressivement entre les deux.
  const bonusFactor = Math.max(0, Math.min(1, (precision - BONUS_PRECISION_MIN) / (BONUS_PRECISION_FULL - BONUS_PRECISION_MIN)));
  const noteExact = coreMax ? Math.min(20, (20 * (coreEarned + bonusEarned * bonusFactor)) / coreMax) : 0;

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

function cleanMeta(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  const m = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(v, 1e9)) : undefined);
  return { activeSeconds: num(m.activeSeconds), leaves: num(m.leaves), lastPart: num(m.lastPart), seed: num(m.seed) };
}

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
    const meta = cleanMeta(body.meta);
    const submit = body.submit === true;
    const existing = await repo.get(id);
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
    const submissions = rows.map((r) => ({ ...r, grade: gradeSubmission(key, r.answers ?? {}, r.overrides ?? {}) }));
    return { status: 200, body: { submissions, competences: COMPETENCES, notions: key.notions } };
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
