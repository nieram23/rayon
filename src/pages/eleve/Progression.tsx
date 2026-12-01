import { useState } from 'react';
import { CalendarCheck, History, Info, Sparkles } from 'lucide-react';
import { EmptyState, SectionHeader } from '../../components/ui';
import { getUnit } from '../../content';
import { GRADES, XP_LABEL, XP_RULES, xpForLevel } from '../../gamification/config';
import type { XpEvent } from '../../gamification/engine';
import { readPrefs, savePrefs } from '../../gamification/store';
import type { WeekStatus } from '../../gamification/streak';
import { CareerCard, LevelBadge } from '../../gamification/ui';
import { refreshGamification, useGamification } from '../../gamification/useGamification';
import { cx } from '../../lib/theme';
import { NotFound } from '../NotFound';

const fmt = (n: number) => n.toLocaleString('fr-FR');
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

const WEEK_STYLE: Record<WeekStatus, { cls: string; label: string }> = {
  atteint: { cls: 'bg-p1 text-white', label: 'Objectif atteint' },
  pause: { cls: 'hatch bg-ink/5 text-ink-3', label: 'Vacances ou pause' },
  pardonne: { cls: 'bg-tag-soft text-ink-2', label: 'Semaine libre (série conservée)' },
  manque: { cls: 'border border-line-2 text-ink-3', label: 'Semaine libre' },
  'en-cours': { cls: 'border-2 border-ink text-ink', label: 'Semaine en cours' },
};

export function Progression() {
  const g = useGamification();
  const [prefs, setPrefs] = useState(readPrefs);
  if (!g) return <NotFound />;

  const started = g.meta ? g.meta.startedAt : null;
  const retro = g.history.filter((e) => started && e.at < started);
  const byDay = new Map<string, XpEvent[]>();
  for (const e of g.history) {
    const k = e.at.slice(0, 10);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k)!.push(e);
  }
  const weeks = g.streak.weeks.slice(-12);

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <p className="eyebrow">Ma progression</p>
        <h1 className="text-[2rem] font-extrabold sm:text-[2.4rem]">Mon parcours professionnel</h1>
        <p className="max-w-2xl text-ink-2">
          Ton expérience grandit avec le travail réellement fait : activités, missions, erreurs corrigées, compétences validées. Elle ne compte jamais
          dans tes notes et elle ne baisse jamais.
        </p>
      </header>

      <CareerCard state={g} />

      {g.meta && g.meta.retroXp > 0 && (
        <div className="flex gap-3 rounded-2xl border border-p1/30 bg-p1-soft p-4 text-[0.92rem]">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-p1-dark" aria-hidden />
          <p>
            <strong>Ton travail d’avant a été compté.</strong> {fmt(g.meta.retroXp)} XP ont été repris de ce que tu avais déjà fait sur Rayon (
            {retro.length} accomplissements, avec leurs vraies dates).
          </p>
        </div>
      )}

      {/* ---------------- Grades ---------------- */}
      <section aria-labelledby="grades">
        <SectionHeader id="grades" eyebrow="Carrière fictive" title="Les grades" />
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-9">
          {GRADES.map((gr, i) => {
            const reached = g.level.level >= gr.fromLevel;
            const current = reached && (GRADES[i + 1] ? g.level.level < GRADES[i + 1].fromLevel : true);
            return (
              <li
                key={gr.title}
                className={cx(
                  'flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center',
                  current ? 'border-ink bg-card shadow-sm' : reached ? 'border-line bg-card' : 'border-dashed border-line-2 opacity-60',
                )}
                aria-current={current ? 'step' : undefined}
              >
                <LevelBadge level={gr.fromLevel} size={40} />
                <span className="text-[0.82rem] leading-tight font-bold">{gr.title}</span>
                <span className="text-[0.7rem] text-ink-3">{fmt(xpForLevel(gr.fromLevel))} XP</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[0.78rem] text-ink-3">Grades fictifs d’une carrière commerciale : ce ne sont pas des qualifications professionnelles.</p>
      </section>

      {/* ---------------- Régularité ---------------- */}
      <section aria-labelledby="regularite">
        <SectionHeader id="regularite" eyebrow={`Objectif : ${g.streak.goal} jours de travail par semaine`} title="Ma régularité" />
        <div className="card p-5">
          <ol className="flex flex-wrap gap-2" aria-label="Dernières semaines">
            {weeks.map((w) => (
              <li key={w.monday} className="flex flex-col items-center gap-1">
                <span
                  className={cx('grid size-10 place-items-center rounded-xl text-[0.8rem] font-bold', WEEK_STYLE[w.status].cls)}
                  title={`Semaine du ${new Date(w.monday + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${WEEK_STYLE[w.status].label} (${w.days.length} jour${w.days.length > 1 ? 's' : ''})`}
                >
                  {w.days.length || ''}
                </span>
                <span className="text-[0.65rem] text-ink-3">{new Date(w.monday + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[0.78rem] text-ink-2">
            {(['atteint', 'pardonne', 'pause', 'en-cours'] as WeekStatus[]).map((k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className={cx('size-3 rounded', WEEK_STYLE[k].cls)} aria-hidden /> {WEEK_STYLE[k].label}
              </li>
            ))}
          </ul>
          <p className="mt-3 flex gap-2 text-[0.82rem] text-ink-3">
            <CalendarCheck className="size-4 shrink-0" aria-hidden />
            Un jour compte quand tu as vraiment travaillé (une vérification ou une production rendue), pas quand tu te connectes. Les vacances ne comptent
            pas. Une semaine sans travail ne fait pas perdre ta série, et rien ne te fait perdre d’XP. Les jours antérieurs à la gamification sont repris
            de tes réponses quand leur date est connue : cette partie de l’historique peut être incomplète.
          </p>
        </div>
      </section>

      {/* ---------------- Barème ---------------- */}
      <section aria-labelledby="bareme">
        <SectionHeader id="bareme" eyebrow="Comment ça marche" title="Gagner de l’expérience" />
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(XP_RULES) as Array<keyof typeof XP_RULES>).map((k) => (
            <li key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3 text-[0.88rem]">
              <span>{XP_LABEL[k]}</span>
              <strong className="shrink-0">+{XP_RULES[k]} XP</strong>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex gap-2 text-[0.82rem] text-ink-3">
          <Info className="size-4 shrink-0" aria-hidden />
          Chaque accomplissement ne rapporte qu’une fois : refaire une activité déjà faite ne rapporte rien, mais corriger ses erreurs, si.
        </p>
      </section>

      {/* ---------------- Historique ---------------- */}
      <section aria-labelledby="historique">
        <SectionHeader id="historique" eyebrow={`${g.history.length} accomplissements`} title="Mon historique d’expérience" />
        {g.history.length === 0 ? (
          <EmptyState icon={<History className="size-6" />} title="Pas encore d’expérience">
            Termine ta première activité dans un dossier : ton premier gain d’expérience apparaîtra ici.
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4">
            {[...byDay.entries()].slice(0, 30).map(([day, events]) => (
              <div key={day} className="card overflow-hidden">
                <p className="flex items-center justify-between border-b border-line bg-paper px-4 py-2 text-[0.82rem] font-bold text-ink-2 first-letter:uppercase">
                  <span className="first-letter:uppercase">{dayLabel(events[0].at)}</span>
                  <span>
                    +{events.reduce((s, e) => s + e.xp, 0)} XP{started && events[0].at < started ? ' · repris de ton historique' : ''}
                  </span>
                </p>
                <ul className="divide-y divide-line">
                  {events.map((e) => {
                    const u = e.unitId ? getUnit(e.unitId) : undefined;
                    return (
                      <li key={e.key} className="flex items-start gap-3 px-4 py-2.5 text-[0.88rem]">
                        <strong className="w-16 shrink-0 text-p1-dark">+{e.xp} XP</strong>
                        <span className="min-w-0 flex-1">
                          <span className="font-bold">{XP_LABEL[e.kind]}</span>
                          <span className="text-ink-3">
                            {' '}
                            — {u ? `${u.kind === 'dossier' ? 'D' : 'S'}${String(u.number).padStart(2, '0')} · ` : ''}
                            {e.detail}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {byDay.size > 30 && <p className="text-[0.82rem] text-ink-3">Les journées plus anciennes sont comptées dans ton total.</p>}
          </div>
        )}
      </section>

      {/* ---------------- Réglages ---------------- */}
      <section aria-labelledby="reglages" className="card p-5">
        <h2 id="reglages" className="text-[1.05rem] font-bold">
          Réglages
        </h2>
        <label className="mt-3 flex items-center gap-3 text-[0.92rem]">
          <input
            type="checkbox"
            className="size-5 accent-[var(--color-ink)]"
            checked={prefs.animations}
            onChange={(e) => {
              const p = { ...prefs, animations: e.target.checked };
              savePrefs(p);
              setPrefs(p);
              refreshGamification();
            }}
          />
          Afficher les notifications « +XP » et les changements de niveau
        </label>
      </section>
    </div>
  );
}
