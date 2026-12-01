import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Flame, Sparkles, Star, Target, X } from 'lucide-react';
import { ALL_OUTCOMES } from '../content';
import { cx } from '../lib/theme';
import { KEYS, readJSON } from '../services/storage';
import type { MasteryAssessment } from '../domain/types';
import { onReward, type Reward } from './useGamification';
import { XP_LABEL } from './config';
import type { GamificationState } from './store';
import type { StreakInfo } from './streak';

const fmt = (n: number) => n.toLocaleString('fr-FR');
const DOW = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function masteredCount(): { done: number; total: number } {
  const m = readJSON<MasteryAssessment[]>(KEYS.mastery, []);
  const ok = new Set(m.filter((a) => a.origin === 'enseignant' && a.level >= 3).map((a) => a.outcomeId));
  return { done: ok.size, total: ALL_OUTCOMES.length };
}

/** Insigne de niveau : hexagone sobre, couleur selon le grade. */
export function LevelBadge({ level, size = 64 }: { level: number; size?: number }) {
  const tone = level >= 40 ? '#b8860b' : level >= 25 ? '#4b5cc4' : level >= 10 ? '#1f8a70' : '#3b3f48';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`Niveau ${level}`} className="shrink-0">
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29Z" fill={tone} />
      <path d="M32 9 52 20.5v23L32 55 12 43.5v-23Z" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
      <text x="32" y="39" textAnchor="middle" fontSize={level >= 10 ? 20 : 22} fontWeight="800" fill="#fff" fontFamily="inherit">
        {level}
      </text>
    </svg>
  );
}

export function XpBar({ state, dark }: { state: GamificationState; dark?: boolean }) {
  const { level, xp } = state;
  const pctValue = Math.round(level.ratio * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[0.85rem]">
        <span className={cx('font-bold', dark ? 'text-paper' : 'text-ink')}>
          {fmt(xp)} {level.next ? `/ ${fmt(level.next)} XP` : 'XP · niveau maximum'}
        </span>
        {level.next && <span className={dark ? 'text-paper/70' : 'text-ink-3'}>{pctValue} % vers le niveau {level.level + 1}</span>}
      </div>
      <div
        className={cx('mt-1.5 h-3 overflow-hidden rounded-full', dark ? 'bg-paper/15' : 'bg-ink/8')}
        role="progressbar"
        aria-label={`Progression vers le niveau ${level.level + 1}`}
        aria-valuenow={pctValue}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-tag transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${Math.max(3, pctValue)}%` }} />
      </div>
    </div>
  );
}

export function WeekDots({ streak, compact }: { streak: StreakInfo; compact?: boolean }) {
  const monday = new Date(streak.thisWeek.monday + 'T12:00:00');
  const today = new Date();
  return (
    <ol className="flex gap-1.5" aria-label="Jours travaillés cette semaine">
      {DOW.map((d, i) => {
        const day = new Date(monday);
        day.setDate(monday.getDate() + i);
        const k = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
        const worked = streak.thisWeek.days.includes(k);
        const isToday = day.toDateString() === today.toDateString();
        return (
          <li key={d} className="flex flex-col items-center gap-1">
            <span
              className={cx(
                'grid place-items-center rounded-full text-[0.7rem] font-bold',
                compact ? 'size-7' : 'size-8',
                worked ? 'bg-p1 text-white' : 'border border-line-2 text-ink-3',
                isToday && !worked && 'border-ink',
              )}
              aria-label={`${d} : ${worked ? 'travaillé' : 'libre'}`}
            >
              {worked ? '✓' : ''}
            </span>
            <span className="text-[0.68rem] text-ink-3">{d}</span>
          </li>
        );
      })}
    </ol>
  );
}

function streakMessage(s: StreakInfo): string {
  if (s.thisWeek.pause) return 'Vacances : pas d’objectif cette semaine. Ta série est conservée.';
  if (s.thisWeek.reached) return 'Objectif de la semaine atteint. Bravo, tu peux revenir quand tu veux.';
  if (s.onHold) return 'Ta série t’attend : une semaine d’objectif suffit pour la relancer.';
  const left = s.goal - s.thisWeek.done;
  return `Encore ${left} jour${left > 1 ? 's' : ''} de travail cette semaine pour atteindre ton objectif.`;
}

/** Carte « carrière » de l'accueil : où j'en suis en quelques secondes. */
export function CareerCard({ state }: { state: GamificationState }) {
  const m = masteredCount();
  const s = state.streak;
  return (
    <section aria-labelledby="carriere" className="card overflow-hidden">
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <LevelBadge level={state.level.level} />
            <div className="min-w-0">
              <p className="eyebrow">Ma carrière · niveau {state.level.level}</p>
              <h2 id="carriere" className="font-display text-[1.6rem] leading-tight font-extrabold">
                {state.level.grade}
              </h2>
              {state.level.nextGrade && (
                <p className="text-[0.85rem] text-ink-3">
                  Prochain grade : {state.level.nextGrade.title} au niveau {state.level.nextGrade.level}
                </p>
              )}
            </div>
          </div>
          <XpBar state={state} />
          <div className="grid grid-cols-3 gap-2">
            <MiniStat icon={<Flame className="size-4" aria-hidden />} label="Régularité" value={`${s.current} sem.`} hint={`Record : ${s.record}`} />
            <MiniStat icon={<Star className="size-4" aria-hidden />} label="Expérience" value={`${fmt(state.xp)} XP`} />
            <MiniStat icon={<Target className="size-4" aria-hidden />} label="Compétences" value={`${m.done}/${m.total}`} hint="validées 3 ou 4" />
          </div>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl bg-paper p-4">
          <div className="flex items-center justify-between">
            <p className="text-[0.95rem] font-bold">Objectif de la semaine</p>
            <span className={cx('rounded-full px-2.5 py-0.5 text-[0.8rem] font-bold', s.thisWeek.reached ? 'bg-p1 text-white' : 'bg-card text-ink-2')}>
              {Math.min(s.thisWeek.done, s.goal)}/{s.goal} jours
            </span>
          </div>
          <WeekDots streak={s} />
          <p className="text-[0.85rem] text-ink-2">{streakMessage(s)}</p>
          <Link to="/progression" className="mt-auto inline-flex items-center gap-1.5 text-[0.88rem] font-bold text-ink hover:underline">
            Ma progression et mon historique <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function MiniStat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="flex items-center gap-1.5 text-[0.75rem] font-bold text-ink-3">
        {icon} {label}
      </p>
      <p className="mt-0.5 font-display text-[1.1rem] font-extrabold">{value}</p>
      {hint && <p className="text-[0.7rem] text-ink-3">{hint}</p>}
    </div>
  );
}

/** Notifications discrètes « +XP » (désactivables dans Ma progression). */
export function RewardToasts() {
  const [items, setItems] = useState<Reward[]>([]);
  useEffect(
    () =>
      onReward((r) => {
        setItems((list) => (list.some((x) => x.id === r.id) ? list : [...list, r].slice(-3)));
        window.setTimeout(() => setItems((list) => list.filter((x) => x.id !== r.id)), r.levelUp ? 7000 : 4500);
      }),
    [],
  );
  if (!items.length) return null;
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-24 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6">
      {items.map((r) => (
        <div
          key={r.id}
          className="pointer-events-auto animate-rise rounded-2xl border border-ink/10 bg-ink p-4 text-paper shadow-xl motion-reduce:animate-none"
        >
          <div className="flex items-start gap-3">
            {r.levelUp ? <Award className="mt-0.5 size-5 shrink-0 text-tag" aria-hidden /> : <Sparkles className="mt-0.5 size-5 shrink-0 text-tag" aria-hidden />}
            <div className="min-w-0 flex-1">
              {r.levelUp && (
                <p className="font-display text-[1.05rem] font-extrabold">
                  Niveau {r.levelUp.level} atteint{r.levelUp.gradeChanged ? ` · ${r.levelUp.grade}` : ''}
                </p>
              )}
              <p className="font-bold text-tag">+{r.xp} XP</p>
              <ul className="mt-0.5 text-[0.82rem] text-paper/80">
                {r.events.slice(0, 3).map((e) => (
                  <li key={e.key}>
                    +{e.xp} · {labelOf(e.kind)}
                  </li>
                ))}
                {r.events.length > 3 && <li>et {r.events.length - 3} autre{r.events.length > 4 ? 's' : ''}</li>}
              </ul>
            </div>
            <button
              type="button"
              aria-label="Fermer"
              className="rounded-md p-1 text-paper/60 hover:text-paper"
              onClick={() => setItems((list) => list.filter((x) => x.id !== r.id))}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

const labelOf = (k: keyof typeof XP_LABEL) => XP_LABEL[k];
