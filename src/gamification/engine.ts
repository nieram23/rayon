/**
 * Moteur d'expérience (XP).
 *
 * Les XP ne sont pas un compteur que l'on incrémente : ils sont DÉDUITS des traces pédagogiques
 * (réponses, corrections, compétences validées). Chaque source a une clé unique, donc :
 *  - une actualisation, un double clic ou deux requêtes simultanées ne peuvent rien rapporter deux fois ;
 *  - refaire une activité déjà faite ne rapporte rien (pas de gain infini par répétition) ;
 *  - l'historique d'un ancien élève est repris automatiquement, avec les vraies dates.
 *
 * Les sources déjà obtenues sont mémorisées dans un registre (clé « gamification.ledger ») :
 * les XP acquis ne baissent jamais, même si l'élève recommence un dossier.
 */
import { CHAPTERS } from '../content/chapters';
import { UNITS } from '../content/units';
import type { Activity, ActivityAnswer, Chapter } from '../domain/chapter';
import { allActivities, isAutoCheckable, isDone } from '../domain/check';
import type { GradeMap } from '../domain/proposal';
import type { MasteryAssessment } from '../domain/types';
import { GRADES, MAX_LEVEL, XP_LABEL, XP_RULES, xpForLevel, type XpKind } from './config';

export interface XpEvent {
  /** Clé unique de la source (ex. « act:d01:m1-a2 »). */
  key: string;
  kind: XpKind;
  xp: number;
  /** Date de l'accomplissement (ISO). */
  at: string;
  /** Libellé détaillé : « Mission 2 « Préparer la commande » ». */
  detail: string;
  unitId?: string;
}

export type Ledger = Record<string, XpEvent>;

export interface StudentTraces {
  /** Réponses par dossier (clé « answers.<unité> »). */
  answers: Record<string, Record<string, ActivityAnswer> | undefined>;
  grades: GradeMap;
  mastery: MasteryAssessment[];
}

/**
 * Activité qui compte pour l'XP : une vraie tentative, pas un clic à vide.
 * Production : rendue. Activité vérifiée : au moins une bonne réponse, ou au moins la moitié des réponses saisies.
 */
export function isMeaningful(a: Activity, r: ActivityAnswer | undefined): boolean {
  if (!isDone(a, r)) return false;
  if (!isAutoCheckable(a)) return true;
  if ((r!.correct ?? 0) > 0) return true;
  const filled = Object.values(r!.values ?? {}).filter((v) => (Array.isArray(v) ? v.length > 0 : String(v).trim() !== '')).length;
  return !!r!.total && filled * 2 >= r!.total;
}

const latest = (dates: Array<string | undefined>) => dates.filter(Boolean).sort().at(-1) ?? '';

function chapterEvents(ch: Chapter, answers: Record<string, ActivityAnswer>, grades: GradeMap): XpEvent[] {
  const out: XpEvent[] = [];
  const u = ch.unitId;
  const scenario = UNITS.find((x) => x.id === u)?.kind === 'scenario';
  for (const step of ch.steps) {
    for (const a of step.activities) {
      const r = answers[a.id];
      if (!isMeaningful(a, r)) continue;
      out.push({ key: `act:${u}:${a.id}`, kind: 'activity', xp: XP_RULES.activity, at: r!.updatedAt, detail: `${a.label} « ${a.title} »`, unitId: u });
      if (isAutoCheckable(a) && (r!.attempts ?? 0) >= 2 && r!.total && r!.correct === r!.total)
        out.push({ key: `fix:${u}:${a.id}`, kind: 'correction', xp: XP_RULES.correction, at: r!.updatedAt, detail: `${a.label} « ${a.title} »`, unitId: u });
      const g = grades[a.id];
      if (!isAutoCheckable(a) && g)
        out.push({ key: `graded:${u}:${a.id}`, kind: 'productionGraded', xp: XP_RULES.productionGraded, at: g.gradedAt, detail: `${a.label} « ${a.title} »`, unitId: u });
    }
    if ((step.kind === 'mission' || step.kind === 'application') && step.activities.length && step.activities.every((a) => isMeaningful(a, answers[a.id]))) {
      const name = step.kind === 'mission' ? `Mission ${step.number ?? ''}`.trim() : `Application ${step.number ?? ''}`.trim();
      out.push({
        key: `step:${u}:${step.id}`,
        kind: 'mission',
        xp: XP_RULES.mission,
        at: latest(step.activities.map((a) => answers[a.id]?.updatedAt)),
        detail: `${name} « ${step.title} »`,
        unitId: u,
      });
    }
  }
  const acts = allActivities(ch);
  if (acts.length && acts.every((a) => isMeaningful(a, answers[a.id]))) {
    const unit = UNITS.find((x) => x.id === u);
    out.push({
      key: `unit:${u}`,
      kind: scenario ? 'scenario' : 'unit',
      xp: scenario ? XP_RULES.scenario : XP_RULES.unit,
      at: latest(acts.map((a) => answers[a.id]?.updatedAt)),
      detail: unit ? `${scenario ? 'Scénario' : 'Dossier'} ${unit.number} « ${unit.title} »` : u,
      unitId: u,
    });
  }
  return out;
}

/** Toutes les sources d'XP présentes dans les traces actuelles de l'élève. */
export function deriveEvents(t: StudentTraces): XpEvent[] {
  const out: XpEvent[] = [];
  for (const [unitId, ch] of Object.entries(CHAPTERS)) {
    const answers = t.answers[unitId];
    if (answers) out.push(...chapterEvents(ch, answers, t.grades));
  }
  for (const m of t.mastery) {
    if (m.origin !== 'enseignant' || m.level < 3) continue;
    const ref = UNITS.flatMap((u) => u.outcomes.map((o) => ({ o, u }))).find((x) => x.o.id === m.outcomeId);
    out.push({ key: `comp:${m.outcomeId}`, kind: 'competency', xp: XP_RULES.competency, at: m.assessedAt, detail: ref ? ref.o.text : m.outcomeId, unitId: ref?.u.id });
  }
  return out;
}

/**
 * Fusionne le registre mémorisé et les sources actuelles.
 * Une source déjà au registre garde sa date et son montant d'origine : rien n'est jamais retiré ni compté deux fois.
 */
export function mergeLedger(stored: Ledger, derived: XpEvent[]): { ledger: Ledger; added: XpEvent[] } {
  const ledger: Ledger = { ...stored };
  const added: XpEvent[] = [];
  for (const e of derived) {
    if (ledger[e.key]) continue;
    ledger[e.key] = e;
    added.push(e);
  }
  return { ledger, added };
}

export const totalXp = (ledger: Ledger) => Object.values(ledger).reduce((s, e) => s + e.xp, 0);

export interface LevelInfo {
  level: number;
  grade: string;
  /** XP au début du niveau actuel et au niveau suivant. */
  floor: number;
  next: number | null;
  /** Progression vers le niveau suivant (0 à 1). */
  ratio: number;
  /** Prochain grade et niveau requis. */
  nextGrade: { title: string; level: number } | null;
}

export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++;
  const floor = xpForLevel(level);
  const next = level < MAX_LEVEL ? xpForLevel(level + 1) : null;
  const grade = gradeOf(level);
  const ng = GRADES.find((g) => g.fromLevel > level);
  return {
    level,
    grade,
    floor,
    next,
    ratio: next ? Math.min(1, (xp - floor) / (next - floor)) : 1,
    nextGrade: ng ? { title: ng.title, level: ng.fromLevel } : null,
  };
}

export function gradeOf(level: number): string {
  return [...GRADES].reverse().find((g) => level >= g.fromLevel)!.title;
}

export const eventLabel = (e: XpEvent) => XP_LABEL[e.kind];
