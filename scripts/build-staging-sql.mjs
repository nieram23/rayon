// Construit supabase/staging/installer-preproduction.sql à partir du schéma et des migrations.
// Usage : node scripts/build-staging-sql.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

export function buildStagingSql(root = '.') {
  const header = `-- ============================================================================
-- Rayon · installation de la base de PRÉPRODUCTION (fichier généré, ne pas modifier à la main)
-- À coller UNIQUEMENT dans le SQL Editor du projet Supabase de préproduction (« rayon-staging »).
-- Vérifie le nom du projet en haut de l'écran Supabase avant de cliquer sur Run.
-- Jamais dans le projet des élèves : la dernière instruction y poserait un marqueur « staging ».
-- ============================================================================
`;
  const schema = readFileSync(`${root}/supabase/schema.sql`, 'utf8');
  const migrations = readdirSync(`${root}/supabase/migrations`).filter((f) => f.endsWith('.sql')).sort()
    .map((f) => `\n-- ---- migration ${f} ----\n` + readFileSync(`${root}/supabase/migrations/${f}`, 'utf8'));
  const marker = `
-- ---- marqueur de préproduction ----
insert into public.rayon_environment (label) values ('staging')
on conflict (singleton) do nothing;

select public.rayon_environment_label() as environnement; -- doit afficher : staging
`;
  return header + '\n' + schema + migrations.join('') + marker;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync('supabase/staging/installer-preproduction.sql', buildStagingSql());
  console.log('supabase/staging/installer-preproduction.sql écrit.');
}
