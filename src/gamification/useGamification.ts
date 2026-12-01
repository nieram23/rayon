import { useEffect, useSyncExternalStore } from 'react';
import { useApp } from '../state/AppContext';
import { GAMIFICATION_ENABLED } from './config';
import { levelInfo, totalXp, type XpEvent } from './engine';
import { readPrefs, readState, syncLedger, LEDGER_KEY } from './store';
import { readJSON } from '../services/storage';
import type { Ledger } from './engine';

/* Petit magasin réactif : les composants se mettent à jour quand le registre change. */
let version = 0;
const listeners = new Set<() => void>();
const bump = () => {
  version++;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export interface Reward {
  id: string;
  events: XpEvent[];
  xp: number;
  levelUp: { level: number; grade: string; gradeChanged: boolean } | null;
}
type RewardListener = (r: Reward) => void;
const rewardListeners = new Set<RewardListener>();
export function onReward(l: RewardListener) {
  rewardListeners.add(l);
  return () => {
    rewardListeners.delete(l);
  };
}
const seen = new Set<string>();

/** À monter une fois dans l'espace élève : met le registre à jour après chaque réponse enregistrée. */
export function useGamificationSync() {
  const { dataRevision, mode } = useApp();
  useEffect(() => {
    if (!GAMIFICATION_ENABLED || mode === 'demo') return;
    const before = levelInfo(totalXp(readJSON<Ledger>(LEDGER_KEY, {})));
    const { added } = syncLedger();
    const fresh = added.filter((e) => !seen.has(e.key));
    fresh.forEach((e) => seen.add(e.key));
    bump();
    if (!fresh.length || !readPrefs().animations) return;
    const after = levelInfo(totalXp(readJSON<Ledger>(LEDGER_KEY, {})));
    const reward: Reward = {
      id: fresh.map((e) => e.key).join('|'),
      events: fresh,
      xp: fresh.reduce((s, e) => s + e.xp, 0),
      levelUp: after.level > before.level ? { level: after.level, grade: after.grade, gradeChanged: after.grade !== before.grade } : null,
    };
    rewardListeners.forEach((l) => l(reward));
  }, [dataRevision, mode]);
}

/** État courant (XP, niveau, régularité, historique). null si la gamification est désactivée. */
export function useGamification() {
  const { mode, dataRevision } = useApp();
  useSyncExternalStore(subscribe, () => version);
  void dataRevision;
  if (!GAMIFICATION_ENABLED || mode === 'demo') return null;
  return readState();
}

export function refreshGamification() {
  bump();
}
