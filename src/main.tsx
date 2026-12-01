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
    const { App } = await import('./App');
    root.render(
      <StrictMode>
        {check.label === 'staging' && <StagingBanner />}
        <App />
      </StrictMode>,
    );
    return;
  }
  const { App } = await import('./App');
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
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
