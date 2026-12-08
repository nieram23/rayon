/**
 * Évaluations en ligne : contenu affiché aux élèves.
 * Le corrigé n'est PAS ici : il vit uniquement côté serveur (api/eval.ts).
 */

export interface EvalOption {
  id: string;
  label: string;
}

export interface EvalDoc {
  title: string;
  text?: string[];
  table?: { headers: string[]; rows: string[][] };
}

interface Base {
  id: string;
  prompt: string;
  /** Aide de saisie affichée sous la question. */
  hint?: string;
}

export type EvalItem =
  | (Base & { kind: 'choice'; options: EvalOption[] })
  | (Base & { kind: 'multi'; options: EvalOption[] })
  | (Base & { kind: 'grid'; columns: EvalOption[]; rows: EvalOption[] })
  | (Base & { kind: 'number'; unit?: string })
  | (Base & { kind: 'text'; lines?: number });

export interface EvalPart {
  id: string;
  title: string;
  intro?: string;
  docs?: EvalDoc[];
  items: EvalItem[];
}

export interface EvalDefinition {
  id: string;
  /** Adresse publique : /eval-… */
  slug: string;
  title: string;
  subtitle: string;
  /** Durée de la séance, pour l'information du professeur uniquement. */
  durationMinutes: number;
  intro: string[];
  parts: EvalPart[];
}

export type EvalAnswer = string | string[] | Record<string, string>;
export type EvalAnswers = Record<string, EvalAnswer>;
