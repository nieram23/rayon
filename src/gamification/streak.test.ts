import { describe, expect, it } from 'vitest';
import { computeStreak, isPauseWeek, weekStart } from './streak';

// Semaines de classe de novembre 2026 (lundis) : 2, 9, 16, 23, 30.
describe('régularité', () => {
  it('lundi de la semaine', () => {
    expect(weekStart('2026-12-03')).toBe('2026-11-30');
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
    expect(weekStart('2026-12-06')).toBe('2026-11-30');
  });

  it('une semaine compte quand l’objectif est atteint ; la semaine en cours ne fait jamais échouer', () => {
    const s = computeStreak(['2026-11-02', '2026-11-04', '2026-11-10', '2026-11-12', '2026-11-30'], '2026-12-01', 2);
    expect(s.current).toBe(0); // 16 et 23 manquées → série close
    expect(s.record).toBe(2);
    expect(s.thisWeek).toMatchObject({ done: 1, reached: false });
  });

  it('une seule semaine manquée est pardonnée (série en pause, pas remise à zéro)', () => {
    const s = computeStreak(['2026-11-02', '2026-11-03', '2026-11-16', '2026-11-17', '2026-11-23', '2026-11-24'], '2026-12-01', 2);
    expect(s.weeks.map((w) => w.status)).toEqual(['atteint', 'pardonne', 'atteint', 'atteint', 'en-cours']);
    expect(s.current).toBe(3);
  });

  it('les vacances ne cassent pas la série', () => {
    expect(isPauseWeek('2026-12-21')).toBe(true);
    expect(isPauseWeek('2026-12-28')).toBe(true);
    const s = computeStreak(['2026-12-14', '2026-12-15', '2027-01-04', '2027-01-05'], '2027-01-06', 2);
    expect(s.weeks.map((w) => w.status)).toEqual(['atteint', 'pause', 'pause', 'atteint']);
    expect(s.current).toBe(2);
  });

  it('le record ne baisse jamais', () => {
    const s = computeStreak(['2026-11-02', '2026-11-03', '2026-11-09', '2026-11-10'], '2026-12-08', 2);
    expect(s.current).toBe(0);
    expect(s.record).toBe(2);
  });

  it('aucune activité : tout à zéro, pas d’historique inventé', () => {
    const s = computeStreak([], '2026-12-01', 2);
    expect(s).toMatchObject({ current: 0, record: 0 });
    expect(s.weeks).toHaveLength(1);
  });

  it('série en pause signalée avec bienveillance après une semaine manquée', () => {
    const s = computeStreak(['2026-11-09', '2026-11-10', '2026-11-16', '2026-11-17'], '2026-12-01', 2);
    expect(s.onHold).toBe(true);
    expect(s.current).toBe(2);
  });
});
