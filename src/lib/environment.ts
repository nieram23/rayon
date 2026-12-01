/**
 * Garde-fou d'environnement : empêche toute préproduction (ou poste de développement)
 * d'écrire dans la base de production.
 *
 * Principe : la base de préproduction porte un marqueur « staging »
 * (supabase/migrations/20261201_01_environment_marker.sql + supabase/staging/marquer-staging.sql).
 * Tout site qui n'est PAS le déploiement de production vérifie ce marqueur AVANT de charger
 * l'application, donc avant toute connexion ou écriture. Sans marqueur « staging », tout est bloqué :
 * la base reliée pourrait être celle des élèves.
 *
 * Le déploiement de production n'effectue aucune vérification (sa base n'a pas encore le marqueur).
 */

export type DeployEnv = 'production' | 'preview' | 'development' | 'local';

function readDeployEnv(raw: unknown): DeployEnv {
  return raw === 'production' || raw === 'preview' || raw === 'development' ? raw : 'local';
}

/** Valeur de VERCEL_ENV au moment de la construction (injectée par vite.config.ts). */
/** Adresses du site des élèves : reconnues comme production même si VERCEL_ENV manquait à la construction. */
export const PRODUCTION_HOSTS = ['rayon-iota.vercel.app'];

export function resolveDeployEnv(hostname: string | undefined, raw: unknown): DeployEnv {
  return hostname && PRODUCTION_HOSTS.includes(hostname) ? 'production' : readDeployEnv(raw);
}
export const DEPLOY_ENV: DeployEnv = resolveDeployEnv(typeof location !== 'undefined' ? location.hostname : undefined, import.meta.env.VITE_DEPLOY_ENV);
export const IS_PRODUCTION_DEPLOY = DEPLOY_ENV === 'production';

export type EnvironmentCheck =
  | { ok: true; label: 'production' | 'staging' | 'sans-serveur' }
  | { ok: false; reason: string };

export interface CheckInput {
  deployEnv: DeployEnv;
  supabaseUrl?: string;
  anonKey?: string;
  fetchFn?: typeof fetch;
}

export const BLOCKED_NO_MARKER =
  "La base de données reliée à ce site n'est pas marquée comme base de préproduction. " +
  "Par sécurité, le site est bloqué : il pourrait s'agir de la base des élèves.";

export async function checkEnvironment({ deployEnv, supabaseUrl, anonKey, fetchFn = fetch }: CheckInput): Promise<EnvironmentCheck> {
  if (deployEnv === 'production') return { ok: true, label: 'production' };
  if (!supabaseUrl || !anonKey) return { ok: true, label: 'sans-serveur' };
  let res: Response;
  try {
    res = await fetchFn(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/rayon_environment_label`, {
      method: 'POST',
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch {
    return { ok: false, reason: 'Vérification de la base impossible (réseau). Le site reste bloqué par sécurité.' };
  }
  if (!res.ok) return { ok: false, reason: BLOCKED_NO_MARKER };
  let label: unknown;
  try {
    label = await res.json();
  } catch {
    return { ok: false, reason: BLOCKED_NO_MARKER };
  }
  if (label === 'staging') return { ok: true, label: 'staging' };
  if (label === 'production') {
    return { ok: false, reason: 'Ce site de préproduction est relié à la base de PRODUCTION. Tout est bloqué : corrige les variables « Preview » dans Vercel.' };
  }
  return { ok: false, reason: BLOCKED_NO_MARKER };
}
