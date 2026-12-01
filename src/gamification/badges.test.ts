import { describe, expect, it } from 'vitest';
import { badgeTotals, computeBadges } from './badges';
import type { Ledger, XpEvent } from './engine';
import { computeStreak } from './streak';

const ev = (kind: XpEvent['kind'], i: number, unitId = 'd01'): XpEvent => ({
  key: `${kind}:${unitId}:${i}`,
  kind,
  xp: 10,
  at: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}T10:00:00Z`,
  detail: '',
  unitId,
});
const ledgerOf = (list: XpEvent[]): Ledger => Object.fromEntries(list.map((e) => [e.key, e]));
const noStreak = computeStreak([], '2026-12-01', 2);
const get = (b: ReturnType<typeof computeBadges>, id: string) => b.find((x) => x.id === id)!;

describe('distinctions', () => {
  it('aucune activité : aucune distinction, prochains paliers affichés', () => {
    const b = computeBadges({}, noStreak, 0);
    expect(badgeTotals(b).earned).toBe(0);
    expect(get(b, 'premier-pas').next).toMatchObject({ threshold: 1 });
  });

  it('paliers bronze/argent… avec la date réelle du palier franchi', () => {
    const acts = Array.from({ length: 30 }, (_, i) => ev('activity', i));
    const b = computeBadges(ledgerOf(acts), noStreak, 0);
    expect(get(b, 'premier-pas').earned).toHaveLength(1);
    const assidu = get(b, 'assidu');
    expect(assidu.earned.map((e) => e.tier)).toEqual(['bronze']);
    expect(assidu.earned[0].at).toBe([...acts].sort((x, y) => (x.at < y.at ? -1 : 1))[24].at);
    expect(assidu.next).toMatchObject({ threshold: 100, tier: 'argent' });
  });

  it('explorateur et polyvalent comptent les dossiers et parties distincts', () => {
    const units = ['d01', 'd02', 'd09', 'd12', 'd12']; // parties 1, 1, 2, 3
    const b = computeBadges(ledgerOf(units.map((u, i) => ev('activity', i, u))), noStreak, 0);
    expect(get(b, 'explorateur').value).toBe(4);
    expect(get(b, 'polyvalent').value).toBe(3);
    expect(get(b, 'polyvalent').earned).toHaveLength(1);
  });

  it('régularité : fondée sur le record (qui ne baisse jamais)', () => {
    const s = computeStreak(['2026-11-02', '2026-11-03', '2026-11-09', '2026-11-10'], '2026-12-08', 2);
    expect(get(computeBadges({}, s, 4), 'regulier').earned.map((e) => e.tier)).toEqual(['bronze']);
  });

  it('total des distinctions possibles', () => {
    expect(badgeTotals(computeBadges({}, noStreak, 0)).total).toBeGreaterThan(30);
  });
});
