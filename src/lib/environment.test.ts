import { describe, expect, it } from 'vitest';
import { checkEnvironment, resolveDeployEnv } from './environment';

const reply = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const base = { supabaseUrl: 'https://abc.supabase.co', anonKey: 'anon' };

describe('garde-fou d’environnement (navigateur)', () => {
  it('production : aucune vérification, aucun appel réseau', async () => {
    let called = false;
    const r = await checkEnvironment({ deployEnv: 'production', ...base, fetchFn: (async () => { called = true; }) as unknown as typeof fetch });
    expect(r).toEqual({ ok: true, label: 'production' });
    expect(called).toBe(false);
  });

  it('préproduction reliée à une base marquée « staging » : autorisée', async () => {
    expect(await checkEnvironment({ deployEnv: 'preview', ...base, fetchFn: reply(200, 'staging') })).toEqual({ ok: true, label: 'staging' });
  });

  it('préproduction reliée à une base sans marqueur (cas de la base actuelle des élèves) : bloquée', async () => {
    const r = await checkEnvironment({ deployEnv: 'preview', ...base, fetchFn: reply(404, { message: 'function not found' }) });
    expect(r.ok).toBe(false);
  });

  it('préproduction reliée à la base marquée « production » : bloquée', async () => {
    const r = await checkEnvironment({ deployEnv: 'preview', ...base, fetchFn: reply(200, 'production') });
    expect(r.ok).toBe(false);
  });

  it('poste local relié à une base : même règle', async () => {
    expect((await checkEnvironment({ deployEnv: 'local', ...base, fetchFn: reply(200, null) })).ok).toBe(false);
  });

  it('erreur réseau : bloquée', async () => {
    const r = await checkEnvironment({ deployEnv: 'preview', ...base, fetchFn: (async () => { throw new Error('offline'); }) as unknown as typeof fetch });
    expect(r.ok).toBe(false);
  });

  it('sans base configurée (aperçu local) : autorisée, rien ne peut être écrit sur un serveur', async () => {
    expect(await checkEnvironment({ deployEnv: 'local' })).toEqual({ ok: true, label: 'sans-serveur' });
  });
});

describe('reconnaissance du site des élèves', () => {
  it('rayon-iota.vercel.app est la production, même si VERCEL_ENV manquait à la construction', () => {
    expect(resolveDeployEnv('rayon-iota.vercel.app', undefined)).toBe('production');
    expect(resolveDeployEnv('rayon-iota.vercel.app', 'local')).toBe('production');
  });
  it('les autres adresses suivent VERCEL_ENV', () => {
    expect(resolveDeployEnv('rayon-git-feature-x.vercel.app', 'preview')).toBe('preview');
    expect(resolveDeployEnv('localhost', undefined)).toBe('local');
    expect(resolveDeployEnv('autre.vercel.app', 'production')).toBe('production');
  });
});
