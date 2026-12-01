import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
// @ts-expect-error script JavaScript sans types
import { buildStagingSql } from '../../scripts/build-staging-sql.mjs';

describe('installation de la préproduction', () => {
  it('le fichier SQL de préproduction est à jour (node scripts/build-staging-sql.mjs)', () => {
    expect(readFileSync('supabase/staging/installer-preproduction.sql', 'utf8')).toBe(buildStagingSql('.'));
  });
  it('le schéma de production (supabase/schema.sql) ne contient aucun marqueur', () => {
    expect(readFileSync('supabase/schema.sql', 'utf8')).not.toMatch(/'staging'/);
  });
  it('les migrations sont additives : aucune suppression de table, colonne ou donnée', () => {
    const sql = buildStagingSql('.').toLowerCase();
    expect(sql).not.toMatch(/drop\s+table|drop\s+column|truncate|delete\s+from/);
  });
});
