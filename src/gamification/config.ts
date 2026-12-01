/**
 * Réglages de la gamification. Un seul endroit pour les barèmes, la courbe et les grades :
 * les noms, seuils et niveaux sont ainsi identiques partout dans l'application.
 * (Phase 4 : ces valeurs deviendront modifiables depuis l'espace enseignant.)
 */

/**
 * Interrupteur général. Activée par défaut ; pour la couper sans toucher au code :
 * Vercel > Settings > Environment Variables : VITE_GAMIFICATION = off (Production), puis Redeploy.
 * Le site pédagogique fonctionne alors exactement comme avant ; les données de gamification restent en base.
 */
export const GAMIFICATION_ENABLED = import.meta.env.VITE_GAMIFICATION !== 'off';

/** Barème d'expérience. Chaque source ne rapporte qu'une seule fois (clé unique). */
export const XP_RULES = {
  /** Activité (annexe) terminée : vérifiée au moins une fois, ou production enregistrée. */
  activity: 10,
  /** Activité réussie entièrement après au moins une vérification incomplète. */
  correction: 20,
  /** Étape « mission » ou « application » dont toutes les activités sont faites. */
  mission: 50,
  /** Dossier terminé (toutes les activités faites). */
  unit: 100,
  /** Scénario transversal terminé. */
  scenario: 150,
  /** Production rédigée corrigée et notée par le professeur (quelle que soit la note). */
  productionGraded: 20,
  /** Compétence validée par le professeur au niveau 3 ou 4. */
  competency: 100,
} as const;

export type XpKind = keyof typeof XP_RULES;

export const XP_LABEL: Record<XpKind, string> = {
  activity: 'Activité terminée',
  correction: 'Erreur corrigée',
  mission: 'Mission terminée',
  unit: 'Dossier terminé',
  scenario: 'Scénario terminé',
  productionGraded: 'Production corrigée par ton professeur',
  competency: 'Compétence validée',
};

/**
 * Courbe de niveaux, calibrée sur le contenu réel (≈ 15 000 XP pour tout faire, corrections comprises) :
 * niveau 2 dès 20 XP (2 activités), niveau 10 vers 800 XP (≈ un dossier et demi),
 * niveau 50 vers 12 400 XP (presque tout le parcours de Première et Terminale).
 */
export const MAX_LEVEL = 50;
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round((24.5 * Math.pow(Math.min(level, MAX_LEVEL) - 1, 1.6)) / 10) * 10;
}

/** Grades fictifs de la carrière commerciale (ce ne sont pas des qualifications professionnelles). */
export const GRADES: Array<{ fromLevel: number; title: string }> = [
  { fromLevel: 1, title: 'Stagiaire' },
  { fromLevel: 5, title: 'Employé junior' },
  { fromLevel: 10, title: 'Employé commercial' },
  { fromLevel: 15, title: 'Conseiller de vente' },
  { fromLevel: 20, title: 'Conseiller confirmé' },
  { fromLevel: 25, title: 'Conseiller expert' },
  { fromLevel: 30, title: 'Chef d’équipe' },
  { fromLevel: 40, title: 'Responsable de rayon' },
  { fromLevel: 50, title: 'Directeur de magasin' },
];

/** Objectif de régularité par défaut : nombre de jours de travail par semaine. */
export const DEFAULT_WEEKLY_GOAL = 2;

/**
 * Semaines sans travail attendu (vacances scolaires zone A, académie de Limoges).
 * Dates : premier jour de vacances → jour de reprise (exclu). Source : calendrier officiel 2026-2027.
 * Les PFMP et autres pauses seront réglables par l'enseignant (phase 2).
 */
export const PAUSES: Array<{ label: string; from: string; to: string }> = [
  { label: 'Vacances d’été', from: '2026-07-04', to: '2026-09-01' },
  { label: 'Vacances de la Toussaint', from: '2026-10-17', to: '2026-11-02' },
  { label: 'Vacances de Noël', from: '2026-12-19', to: '2027-01-04' },
  { label: 'Vacances d’hiver', from: '2027-02-13', to: '2027-03-01' },
  { label: 'Vacances de printemps', from: '2027-04-10', to: '2027-04-26' },
  { label: 'Vacances d’été', from: '2027-07-03', to: '2027-09-01' },
];
