import { CARACTERISER_LES_PRODUITS } from './caracteriserProduits';
import type { EvalDefinition } from './types';

/** Évaluations en ligne, de la plus récente à la plus ancienne. */
export const EVALS: EvalDefinition[] = [CARACTERISER_LES_PRODUITS];

export const findEval = (id: string) => EVALS.find((e) => e.id === id);

/** Adresse /eval-… demandée (avec ou sans accents), ou null. */
export function evalFromPath(pathname: string): EvalDefinition | null | undefined {
  let p = pathname;
  try {
    p = decodeURIComponent(pathname);
  } catch {
    /* adresse mal encodée : on garde la forme brute */
  }
  const m = /\/eval-([^/?#]+)\/?$/.exec(p);
  if (!m) return undefined;
  const slug = m[1].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return EVALS.find((e) => e.slug === slug) ?? null;
}

export const evalUrl = (e: EvalDefinition, origin = typeof location !== 'undefined' ? location.origin : '') => `${origin}/eval-${e.slug}`;

export type { EvalDefinition } from './types';
