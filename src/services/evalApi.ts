/** Appels à la fonction serveur des évaluations (api/eval.ts). */
import { getBackend } from './cloud';
import type { EvalAnswers } from '../evals/types';

export class EvalApiError extends Error {
  constructor(message: string, readonly status: number, readonly submitted = false) {
    super(message);
  }
}

async function post<T>(body: Record<string, unknown>, admin = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (admin) {
    const token = await getBackend()?.accessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch('/api/eval', { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new EvalApiError('Serveur injoignable. Vérifie la connexion internet.', 0);
  }
  const json = (await res.json().catch(() => ({}))) as { error?: string; submitted?: boolean } & T;
  if (!res.ok) throw new EvalApiError(json.error || `Erreur ${res.status}`, res.status, !!json.submitted);
  return json;
}

export interface SavePayload {
  evalId: string;
  id: string;
  lastName: string;
  firstName: string;
  answers: EvalAnswers;
  meta: { activeSeconds: number; leaves: number; lastPart: number; seed: number; penalized: string[] };
  submit?: boolean;
}

export const saveCopy = (p: SavePayload) => post<{ ok: true; savedAt: string; submitted: boolean }>({ action: 'save', ...p });

/* ---------------------------- Professeur ---------------------------- */

export type CompId = 'ARG' | 'MES' | 'ACT' | 'VAL';
export type NotionStatus = 'acquis' | 'fragile' | 'en cours' | 'non acquis' | 'non évalué';

export interface ItemResult {
  earned: number;
  max: number;
  attempted: boolean;
  core: boolean;
  comp: CompId;
  notion: string;
  expected: string;
  review: boolean;
  overridden: boolean;
  penalized: boolean;
  matched?: string[];
}

export interface Grade {
  items: Record<string, ItemResult>;
  coreMax: number;
  coreEarned: number;
  coreAttemptedMax: number;
  bonusMax: number;
  bonusEarned: number;
  bonusAttempted: number;
  mastery: number;
  precision: number;
  coverage: number;
  noteExact: number;
  note: number;
  comps: Record<CompId, { level: number; ratio: number }>;
  notions: Record<string, NotionStatus>;
  toReview: number;
  groups: Record<string, { earned: number; max: number }>;
  penalized: number;
}

export interface Submission {
  id: string;
  eval_id: string;
  last_name: string;
  first_name: string;
  answers: EvalAnswers;
  meta: { activeSeconds?: number; leaves?: number; lastPart?: number; seed?: number; penalized?: string[] };
  overrides: Record<string, number>;
  status: 'draft' | 'submitted';
  started_at: string;
  updated_at: string;
  submitted_at: string | null;
  grade: Grade;
}

export interface EvalGroup {
  id: string;
  label: string;
  points: number;
  items: string[];
}

export interface ListResult {
  submissions: Submission[];
  competences: Record<CompId, string>;
  notions: Record<string, string>;
  groups: EvalGroup[];
}

export const listCopies = (evalId: string) => post<ListResult>({ action: 'list', evalId }, true);
export const overridePoints = (id: string, itemId: string, points: number | null) => post({ action: 'override', id, itemId, points }, true);
export const reopenCopy = (id: string) => post({ action: 'reopen', id }, true);
export const deleteCopy = (id: string) => post({ action: 'delete', id }, true);

/** Points corrigés hors de Rayon (fichier renvoyé par Claude) : [{ copyId, itemId, points }]. */
export const importPoints = (evalId: string, points: { copyId: string; itemId: string; points: number }[]) =>
  post<{ ok: true; applied: number; rejected: string[] }>({ action: 'importPoints', evalId, points }, true);
