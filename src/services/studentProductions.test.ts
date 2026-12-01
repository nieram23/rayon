import { describe, expect, it } from 'vitest';
import { productionStatus } from './studentProductions';

describe('statut d’une production vu par l’élève', () => {
  it('sans note : à corriger', () => {
    expect(productionStatus('2026-12-01T09:00:00Z', undefined)).toEqual({ kind: 'a-corriger' });
  });
  it('notée après le dernier enregistrement : corrigée avec la note', () => {
    expect(productionStatus('2026-12-01T09:00:00Z', { grade: 4, gradedAt: '2026-12-01T10:00:00Z' })).toEqual({ kind: 'corrigee', grade: 4 });
  });
  it('modifiée par l’élève après la note : de nouveau à corriger, note précédente conservée', () => {
    expect(productionStatus('2026-12-02T09:00:00Z', { grade: 3, gradedAt: '2026-12-01T10:00:00Z' })).toEqual({ kind: 'modifiee', previousGrade: 3 });
  });
});
