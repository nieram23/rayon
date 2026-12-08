import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { checkEnvironment, DEPLOY_ENV, IS_PRODUCTION_DEPLOY } from './lib/environment';
import './index.css';

const root = createRoot(document.getElementById('root')!);

/**
 * Hors production, l'application n'est chargée (import dynamique) qu'après vérification
 * du marqueur de la base : aucun client Supabase n'est créé, aucune connexion n'est possible
 * tant que la base n'est pas reconnue comme base de préproduction.
 */
async function start() {
  if (!IS_PRODUCTION_DEPLOY) {
    const check = await checkEnvironment({
      deployEnv: DEPLOY_ENV,
      supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
    });
    if (!check.ok) {
      root.render(<Blocked reason={check.reason} />);
      return;
    }
    if (check.label === 'staging') document.title = `[PRÉPROD] ${document.title}`;
    if (await renderEval(check.label === 'staging' ? <StagingBanner /> : null)) return;
    const { App } = await import('./App');
    root.render(
      <StrictMode>
        {check.label === 'staging' && <StagingBanner />}
        {import.meta.env.VITE_MOCK_SEED === '1' && <DemoBanner />}
        <App />
      </StrictMode>,
    );
    return;
  }
  if (await renderEval(null)) return;
  const { App } = await import('./App');
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

/**
 * Devoirs en ligne (/eval-…) : page autonome, sans connexion ni compte élève.
 * Renvoie true si l'adresse est celle d'un devoir.
 */
async function renderEval(banner: ReactNode): Promise<boolean> {
  if (!/\/eval-/.test(location.pathname)) return false;
  const [{ evalFromPath }, { EvalApp, EvalNotFound }] = await Promise.all([import('./evals'), import('./evals/EvalApp')]);
  const def = evalFromPath(location.pathname);
  root.render(
    <StrictMode>
      {banner}
      {def ? <EvalApp def={def} /> : <EvalNotFound />}
    </StrictMode>,
  );
  return true;
}

function StagingBanner() {
  return (
    <div
      role="note"
      style={{ background: '#7c2d12', color: '#fff', font: '600 12px/1.4 system-ui, sans-serif', padding: '4px 12px', textAlign: 'center', letterSpacing: '0.04em' }}
    >
      PRÉPRODUCTION · base de test séparée · aucune donnée d'élève réelle
    </div>
  );
}

/** Version de test publiée : comptes fictifs et remise à zéro. */
function DemoBanner() {
  return (
    <div role="note" style={{ background: '#16181d', color: '#f5f2ea', font: '13px/1.5 system-ui, sans-serif', padding: '8px 14px', display: 'flex', flexWrap: 'wrap', gap: '6px 16px', alignItems: 'center', justifyContent: 'center' }}>
      <strong style={{ color: '#f2c14e' }}>VERSION DE TEST · données fictives</strong>
      <span>Professeur : m.bournicon / test-admin</span>
      <span>Élèves (mot de passe test123) : lea.ancienne · ines.reguliere · tom.difficulte · noah.nouveau</span>
      <button
        type="button"
        onClick={() => {
          try {
            localStorage.clear();
          } catch {
            /* ignoré */
          }
          location.reload();
        }}
        style={{ background: 'transparent', color: '#f5f2ea', border: '1px solid #f5f2ea66', borderRadius: 999, padding: '2px 10px', cursor: 'pointer', font: 'inherit' }}
      >
        Remettre la démo à zéro
      </button>
    </div>
  );
}

function Blocked({ reason }: { reason: string }): ReactNode {
  return (
    <main style={{ maxWidth: 560, margin: '12vh auto', padding: 24, font: '16px/1.5 system-ui, sans-serif', color: '#16181d' }}>
      <h1 style={{ fontSize: 22, margin: '0 0 12px', color: '#b91c1c' }}>Préproduction bloquée</h1>
      <p>{reason}</p>
      <p style={{ color: '#555', fontSize: 14 }}>
        Aucune connexion ni aucune écriture n'a été effectuée. Voir docs/gamification/01-preproduction.md.
      </p>
    </main>
  );
}

void start();
