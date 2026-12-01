import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CheckCircle2, Flame, Lock, Medal, RotateCcw, Star, Target, Trophy } from 'lucide-react';
import { cx, formatDate } from '../lib/theme';
import { badgeTotals, TIER_LABEL, type BadgeCategory, type BadgeState, type Tier } from './badges';
import type { GamificationState } from './store';
import { LevelBadge, masteredCount, XpBar } from './ui';

const fmt = (n: number) => n.toLocaleString('fr-FR');

const TIER_COLOR: Record<Tier | 'unique' | 'locked', { fill: string; ring: string; text: string }> = {
  bronze: { fill: '#b9783f', ring: '#e7c3a0', text: 'text-[#8a5528]' },
  argent: { fill: '#8d97a3', ring: '#dfe4ea', text: 'text-[#5d6672]' },
  or: { fill: '#d4a018', ring: '#f6e3a3', text: 'text-[#97700a]' },
  platine: { fill: '#3f8fa6', ring: '#c4e6ee', text: 'text-[#22697d]' },
  unique: { fill: '#1f8a70', ring: '#bfe6da', text: 'text-p1-dark' },
  locked: { fill: '#cfcac0', ring: '#ece8df', text: 'text-ink-3' },
};

/** Couleur du cadre d'avatar selon le grade atteint (récompense cosmétique, jamais pédagogique). */
function frameColor(level: number) {
  if (level >= 40) return TIER_COLOR.platine.fill;
  if (level >= 25) return TIER_COLOR.or.fill;
  if (level >= 10) return TIER_COLOR.argent.fill;
  if (level >= 5) return TIER_COLOR.bronze.fill;
  return 'rgba(245,242,234,.35)';
}

function MedalIcon({ badge, size = 52 }: { badge: BadgeState; size?: number }) {
  const best = badge.earned.at(-1);
  const key: keyof typeof TIER_COLOR = !best ? 'locked' : best.tier ?? 'unique';
  const c = TIER_COLOR[key];
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden className="shrink-0">
      <path d="M17 2h8l-4 16h-8Z" fill={best ? '#3b3f48' : '#d9d4ca'} />
      <path d="M27 2h8l4 16h-8Z" fill={best ? '#5b616d' : '#e3dfd6'} />
      <circle cx="26" cy="32" r="17" fill={c.ring} />
      <circle cx="26" cy="32" r="13" fill={c.fill} />
      {best ? (
        <path d="m26 24.5 2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7Z" fill="#fff" fillOpacity=".9" />
      ) : (
        <rect x="21" y="29" width="10" height="8" rx="1.5" fill="#fff" fillOpacity=".8" />
      )}
    </svg>
  );
}

function BadgeCard({ b }: { b: BadgeState }) {
  const best = b.earned.at(-1);
  const pct = b.next ? Math.min(100, Math.round((b.value / b.next.threshold) * 100)) : 100;
  return (
    <li className={cx('flex gap-3 rounded-2xl border p-4', best ? 'border-line bg-card' : 'border-dashed border-line-2 bg-card/60')}>
      <MedalIcon badge={b} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold">{b.title}</span>
          {best?.tier && <span className={cx('text-[0.78rem] font-bold', TIER_COLOR[best.tier].text)}>{TIER_LABEL[best.tier]}</span>}
        </p>
        {best ? (
          <p className="text-[0.8rem] text-ink-2">
            {best.label}
            {best.at ? ` · le ${formatDate(best.at)}` : ''}
          </p>
        ) : (
          <p className="flex items-center gap-1 text-[0.8rem] text-ink-3">
            <Lock className="size-3" aria-hidden /> {b.next?.label}
          </p>
        )}
        {b.next && (
          <div className="mt-2">
            <div className="flex justify-between text-[0.72rem] text-ink-3">
              <span>{best ? `Prochain : ${b.next.tier ? TIER_LABEL[b.next.tier] : b.next.label}` : 'Progression'}</span>
              <span>
                {fmt(Math.min(b.value, b.next.threshold))}/{fmt(b.next.threshold)}
              </span>
            </div>
            <div
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/8"
              role="progressbar"
              aria-label={`${b.title} : ${b.value} sur ${b.next.threshold}`}
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-ink/60" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        {!b.next && b.multiTier && <p className="mt-1 text-[0.75rem] font-bold text-p1-dark">Tous les paliers obtenus</p>}
      </div>
    </li>
  );
}

function StatTile({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="flex items-center gap-1.5 text-[0.78rem] font-bold text-ink-3">
        {icon} {label}
      </p>
      <p className="mt-1 font-display text-[1.4rem] leading-tight font-extrabold">{value}</p>
      {hint && <p className="text-[0.75rem] text-ink-3">{hint}</p>}
    </div>
  );
}

const CATEGORIES: BadgeCategory[] = ['Travail', 'Métier', 'Persévérance', 'Régularité'];

/** Profil joueur : identité, carrière, statistiques, distinctions et records. */
export function GameProfile({ state, name, classLabel, since }: { state: GamificationState; name: string; classLabel?: string; since?: string }) {
  const m = masteredCount();
  const totals = badgeTotals(state.badges);
  const r = state.records;
  const s = state.streak;
  const recent = state.badges
    .flatMap((b) => b.earned.filter((e) => e.at).map((e) => ({ b, e })))
    .sort((x, y) => (x.e.at! < y.e.at! ? 1 : -1))
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-10">
      {/* ---------------- Carte joueur ---------------- */}
      <section aria-labelledby="joueur" className="overflow-hidden rounded-[1.75rem] bg-ink text-paper">
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex items-center gap-5">
            <span
              className="grid size-24 shrink-0 place-items-center rounded-full bg-tag font-display text-[2.6rem] font-extrabold text-ink"
              style={{ boxShadow: `0 0 0 5px #16181d, 0 0 0 9px ${frameColor(state.level.level)}` }}
              aria-hidden
            >
              {name.slice(0, 1).toUpperCase()}
            </span>
            <div className="md:hidden">
              <LevelBadge level={state.level.level} size={56} />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[0.85rem] font-bold text-paper/60">
                  {classLabel ? `${classLabel} · ` : ''}
                  {since ? `sur Rayon depuis le ${formatDate(since)}` : 'Bac Pro MCV'}
                </p>
                <h1 id="joueur" className="text-[2rem] leading-tight font-extrabold sm:text-[2.4rem]">
                  {name}
                </h1>
                <p className="mt-1 text-[1.15rem] font-bold text-tag">
                  {state.level.grade} · niveau {state.level.level}
                </p>
              </div>
              <span className="hidden md:block">
                <LevelBadge level={state.level.level} size={72} />
              </span>
            </div>
            <XpBar state={state} dark />
            <p className="text-[0.82rem] text-paper/60">
              {state.level.nextGrade
                ? `Prochain grade : ${state.level.nextGrade.title} au niveau ${state.level.nextGrade.level}.`
                : 'Grade le plus élevé atteint.'}{' '}
              {totals.earned} distinction{totals.earned > 1 ? 's' : ''} sur {totals.total}.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- Statistiques ---------------- */}
      <section aria-labelledby="stats">
        <h2 id="stats" className="mb-3 text-[1.3rem] font-bold">
          Mes statistiques
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatTile icon={<Star className="size-4" aria-hidden />} label="Expérience" value={`${fmt(state.xp)} XP`} />
          <StatTile icon={<Flame className="size-4" aria-hidden />} label="Série actuelle" value={`${s.current} sem.`} hint={`Record : ${s.record} sem.`} />
          <StatTile icon={<CalendarCheck className="size-4" aria-hidden />} label="Jours travaillés" value={fmt(r.workedDays)} hint={`${r.weeksReached} semaine${r.weeksReached > 1 ? 's' : ''} objectif atteint`} />
          <StatTile icon={<Target className="size-4" aria-hidden />} label="Compétences" value={`${m.done}/${m.total}`} hint="validées 3 ou 4" />
          <StatTile icon={<Trophy className="size-4" aria-hidden />} label="Distinctions" value={`${totals.earned}/${totals.total}`} />
          <StatTile icon={<CheckCircle2 className="size-4" aria-hidden />} label="Activités" value={fmt(r.activities)} />
          <StatTile icon={<Medal className="size-4" aria-hidden />} label="Missions" value={fmt(r.missions)} />
          <StatTile icon={<Trophy className="size-4" aria-hidden />} label="Dossiers terminés" value={fmt(r.units)} />
          <StatTile icon={<RotateCcw className="size-4" aria-hidden />} label="Erreurs corrigées" value={fmt(r.corrections)} />
          <StatTile
            icon={<Star className="size-4" aria-hidden />}
            label="Meilleure journée"
            value={r.bestDay ? `+${fmt(r.bestDay.xp)} XP` : '—'}
            hint={r.bestDay ? new Date(r.bestDay.day + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : undefined}
          />
        </div>
      </section>

      {/* ---------------- Dernières réussites ---------------- */}
      {recent.length > 0 && (
        <section aria-labelledby="recentes">
          <h2 id="recentes" className="mb-3 text-[1.3rem] font-bold">
            Mes dernières distinctions
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {recent.map(({ b, e }) => (
              <li key={b.id + e.threshold} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
                <MedalIcon badge={{ ...b, earned: [e] }} size={40} />
                <div className="min-w-0">
                  <p className="text-[0.92rem] font-bold">
                    {b.title}
                    {e.tier ? ` ${TIER_LABEL[e.tier]}` : ''}
                  </p>
                  <p className="text-[0.75rem] text-ink-3">le {formatDate(e.at!)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------------- Distinctions ---------------- */}
      <section aria-labelledby="distinctions">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="distinctions" className="text-[1.3rem] font-bold">
            Mes distinctions
          </h2>
          <p className="text-[0.85rem] text-ink-3">
            {totals.earned} obtenue{totals.earned > 1 ? 's' : ''} sur {totals.total} · conditions transparentes, jamais retirées
          </p>
        </div>
        <div className="flex flex-col gap-6">
          {CATEGORIES.map((cat) => (
            <div key={cat}>
              <h3 className="mb-2 text-[0.8rem] font-bold tracking-wide text-ink-3 uppercase">{cat}</h3>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {state.badges
                  .filter((b) => b.category === cat)
                  .map((b) => (
                    <BadgeCard key={b.id} b={b} />
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Link to="/progression" className="card flex items-center justify-between gap-3 p-5 hover:border-ink">
        <span>
          <span className="block font-bold">Mon historique d’expérience et ma régularité</span>
          <span className="text-[0.85rem] text-ink-3">Chaque gain d’XP avec sa date, mes semaines, les grades et le barème.</span>
        </span>
        <ArrowRight className="size-5 shrink-0" aria-hidden />
      </Link>
    </div>
  );
}
