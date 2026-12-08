import { configDefaults, defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Adresse et clé publique de Supabase, injectées dans le site au moment de la construction.
 * Noms acceptés : les nôtres (VITE_…) ou ceux que crée l'intégration Supabase de Vercel.
 * Seules ces deux valeurs publiques sont injectées : la clé secrète reste côté serveur.
 */
function supabaseConfig(env: Record<string, string | undefined>) {
  const supabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || '';
const supabaseAnon =
  env.VITE_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  env.SUPABASE_PUBLISHABLE_KEY ||
  env.SUPABASE_ANON_KEY ||
  '';
  return { supabaseUrl, supabaseAnon };
}

/**
 * Serveur de développement uniquement (npm run dev) : répond à /api/eval avec une base en mémoire,
 * pour essayer les évaluations sans Supabase. Le simulateur (VITE_CLOUD=mock) y est reconnu comme professeur.
 * N'existe pas dans le site publié : Vercel exécute la vraie fonction api/eval.ts.
 */
function devEvalApi(): Plugin {
  const rows = new Map<string, Record<string, unknown>>();
  return {
    name: 'rayon-dev-eval-api',
    configureServer(server) {
      server.middlewares.use('/api/eval', (req, res) => {
        let raw = '';
        req.on('data', (c) => (raw += c));
        req.on('end', async () => {
          const mod = await server.ssrLoadModule('/api/eval.ts');
          const repo = {
            get: async (id: string) => (rows.get(id) as never) ?? null,
            insert: async (r: Record<string, unknown>) => void rows.set(r.id as string, structuredClone(r)),
            update: async (id: string, p: Record<string, unknown>) => void rows.set(id, { ...rows.get(id), ...structuredClone(p) }),
            list: async (evalId: string) => [...rows.values()].filter((r) => r.eval_id === evalId) as never,
            remove: async (id: string) => void rows.delete(id),
          };
          const isAdmin = async () => true; // développement local uniquement
          let out: { status: number; body: unknown };
          try {
            out = await mod.processAction(repo, JSON.parse(raw || '{}'), isAdmin);
          } catch (e) {
            out = { status: 500, body: { error: String(e) } };
          }
          res.statusCode = out.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(out.body));
        });
      });
    },
  };
}

// base './' : l'application fonctionne depuis n'importe quel dossier
// (serveur du lycée, ENT, hébergement statique gratuit).
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const { supabaseUrl, supabaseAnon } = supabaseConfig(env);
  // Type de déploiement Vercel (production, preview, development) ; « local » ailleurs.
  const deployEnv = env.VERCEL_ENV || 'local';
  return {
  base: './',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnon),
    'import.meta.env.VITE_DEPLOY_ENV': JSON.stringify(deployEnv),
  },
  plugins: [
    react(),
    tailwindcss(),
    devEvalApi(),
    {
      // Hors production : la page demande aux moteurs de recherche de ne pas l'indexer.
      name: 'rayon-noindex-hors-production',
      transformIndexHtml: (html: string) =>
        deployEnv === 'production' ? html : html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />'),
    },
  ],
  test: {
    environment: 'node',
    // Rendu complet des cahiers PDF (long) : npm run test:pdf
    exclude: [...configDefaults.exclude, '**/*.preview.test.tsx'],
  },
};
});
