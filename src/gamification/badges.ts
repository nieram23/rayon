/**
 * Distinctions (badges à paliers). Déduites du registre d'XP — qui ne baisse jamais — et des jours travaillés :
 * conditions transparentes, résultat déterministe, jamais de perte, aucune part de hasard.
 */
import { UNITS } from '../content/units';
import type { Ledger, XpEvent } from './engine';
import type { StreakInfo } from './streak';

export type Tier = 'bronze' | 'argent' | 'or' | 'platine';
export const TIERS: Tier[] = ['bronze', 'argent', 'or', 'platine'];
export const TIER_LABEL: Record<Tier, string> = { bronze: 'Bronze', argent: 'Argent', or: 'Or', platine: 'Platine' };

export type BadgeCategory = 'Travail' | 'Persévérance' | 'Régularité' | 'Métier';

interface BadgeDef {
  id: string;
  title: string;
  category: BadgeCategory;
  /** Ce qui est compté, au singulier/pluriel. */
  unit: [string, string];
  /** Seuils des paliers (1 seuil = distinction unique). */
  thresholds: number[];
  describe: (n: number) => string;
}

export const BADGES: BadgeDef[] = [
  { id: 'premier-pas', title: 'Premier pas', category: 'Travail', unit: ['activité', 'activités'], thresholds: [1], describe: () => 'Terminer sa première activité' },
  { id: 'assidu', title: 'Assidu', category: 'Travail', unit: ['activité', 'activités'], thresholds: [25, 100, 200, 350], describe: (n) => `Terminer ${n} activités` },
  { id: 'professionnel', title: 'Professionnel', category: 'Métier', unit: ['mission', 'missions'], thresholds: [5, 15, 35, 60], describe: (n) => `Terminer ${n} missions ou applications` },
  { id: 'dossier-boucle', title: 'Dossier bouclé', category: 'Métier', unit: ['dossier', 'dossiers'], thresholds: [1, 3, 7, 13], describe: (n) => `Terminer ${n} dossier${n > 1 ? 's' : ''} en entier` },
  { id: 'seconde-chance', title: 'Seconde chance', category: 'Persévérance', unit: ['erreur corrigée', 'erreurs corrigées'], thresholds: [1], describe: () => 'Corriger une erreur et réussir entièrement' },
  { id: 'perseverance', title: 'Persévérance', category: 'Persévérance', unit: ['erreur corrigée', 'erreurs corrigées'], thresholds: [5, 15, 30, 60], describe: (n) => `Corriger ${n} erreurs` },
  { id: 'redacteur', title: 'Rédacteur', category: 'Métier', unit: ['production corrigée', 'productions corrigées'], thresholds: [1, 5, 12, 25], describe: (n) => `Faire corriger ${n} production${n > 1 ? 's' : ''} rédigée${n > 1 ? 's' : ''}` },
  { id: 'competent', title: 'Compétent', category: 'Métier', unit: ['compétence validée', 'compétences validées'], thresholds: [1, 5, 12, 20], describe: (n) => `Faire valider ${n} compétence${n > 1 ? 's' : ''} au niveau 3 ou 4` },
  { id: 'explorateur', title: 'Explorateur', category: 'Travail', unit: ['dossier exploré', 'dossiers explorés'], thresholds: [3, 6, 10, 14], describe: (n) => `Travailler dans ${n} dossiers différents` },
  { id: 'polyvalent', title: 'Polyvalent', category: 'Métier', unit: ['partie', 'parties'], thresholds: [3], describe: () => 'Travailler dans les trois parties du programme' },
  { id: 'regulier', title: 'Régulier', category: 'Régularité', unit: ['semaine d’affilée', 'semaines d’affilée'], thresholds: [2, 4, 8, 16], describe: (n) => `Atteindre son objectif ${n} semaines d’affilée` },
  { id: 'fidele', title: 'Fidèle au poste', category: 'Régularité', unit: ['jour travaillé', 'jours travaillés'], thresholds: [10, 30, 60, 100], describe: (n) => `Travailler ${n} jours au total` },
  { id: 'scenariste', title: 'Situation maîtrisée', category: 'Métier', unit: ['scénario', 'scénarios'], thresholds: [1, 2], describe: (n) => `Terminer ${n} scénario${n > 1 ? 's' : ''} transversal${n > 1 ? 'aux' : ''}` },
];

export interface BadgeState {
  id: string;
  title: string;
  category: BadgeCategory;
  /** Valeur actuelle comptée. */
  value: number;
  unit: string;
  /** Paliers obtenus, avec date quand elle est connue. */
  earned: Array<{ tier: Tier | null; threshold: number; at: string | null; label: string }>;
  /** Prochain palier à atteindre. */
  next: { threshold: number; tier: Tier | null; label: string } | null;
  multiTier: boolean;
}

/** Date à laquelle le n-ième événement d'une liste a été obtenu. */
const nthDate = (events: XpEvent[], n: number) => [...events].sort((a, b) => (a.at < b.at ? -1 : 1))[n - 1]?.at ?? null;

export function computeBadges(ledger: Ledger, streak: StreakInfo, workedDays: number): BadgeState[] {
  const ev = Object.values(ledger);
  const by = (k: XpEvent['kind']) => ev.filter((e) => e.kind === k);
  const activities = by('activity');
  const unitsOf = (list: XpEvent[]) => {
    const firsts = new Map<string, XpEvent>();
    for (const e of [...list].sort((a, b) => (a.at < b.at ? -1 : 1))) if (e.unitId && !firsts.has(e.unitId)) firsts.set(e.unitId, e);
    return [...firsts.values()];
  };
  const explored = unitsOf(activities);
  const partsFirst = new Map<string, XpEvent>();
  for (const e of explored) {
    const p = UNITS.find((u) => u.id === e.unitId)?.partId;
    if (p && !partsFirst.has(p)) partsFirst.set(p, e);
  }
  const sources: Record<string, { value: number; events: XpEvent[] | null }> = {
    'premier-pas': { value: activities.length, events: activities },
    assidu: { value: activities.length, events: activities },
    professionnel: { value: by('mission').length, events: by('mission') },
    'dossier-boucle': { value: by('unit').length, events: by('unit') },
    'seconde-chance': { value: by('correction').length, events: by('correction') },
    perseverance: { value: by('correction').length, events: by('correction') },
    redacteur: { value: by('productionGraded').length, events: by('productionGraded') },
    competent: { value: by('competency').length, events: by('competency') },
    explorateur: { value: explored.length, events: explored },
    polyvalent: { value: partsFirst.size, events: [...partsFirst.values()] },
    regulier: { value: streak.record, events: null },
    fidele: { value: workedDays, events: null },
    scenariste: { value: by('scenario').length, events: by('scenario') },
  };

  return BADGES.map((b) => {
    const src = sources[b.id];
    const multi = b.thresholds.length > 1;
    const tierOf = (i: number): Tier | null => (multi ? TIERS[Math.min(i, TIERS.length - 1)] : null);
    const earned = b.thresholds
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => src.value >= t)
      .map(({ t, i }) => ({ tier: tierOf(i), threshold: t, at: src.events ? nthDate(src.events, t) : null, label: b.describe(t) }));
    const ni = b.thresholds.findIndex((t) => src.value < t);
    return {
      id: b.id,
      title: b.title,
      category: b.category,
      value: src.value,
      unit: src.value > 1 ? b.unit[1] : b.unit[0],
      earned,
      next: ni === -1 ? null : { threshold: b.thresholds[ni], tier: tierOf(ni), label: b.describe(b.thresholds[ni]) },
      multiTier: multi,
    };
  });
}

/** Nombre de distinctions (chaque palier compte) obtenues / possibles. */
export function badgeTotals(badges: BadgeState[]) {
  return {
    earned: badges.reduce((s, b) => s + b.earned.length, 0),
    total: BADGES.reduce((s, b) => s + b.thresholds.length, 0),
  };
}
