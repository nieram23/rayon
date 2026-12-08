import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, FileJson, Upload, ChevronDown, ChevronRight, ClipboardList, Copy, Download, ExternalLink, Info, Loader2, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { EVALS, evalUrl, findEval } from '../../evals';
import type { EvalAnswer, EvalDefinition, EvalItem } from '../../evals/types';
import { cx } from '../../lib/theme';
import { downloadText } from '../../lib/exportCsv';
import { Button, EmptyState, SectionHeader, Stat } from '../../components/ui';
import { deleteCopy, importPoints, listCopies, overridePoints, reopenCopy, type CompId, type ListResult, type NotionStatus, type Submission } from '../../services/evalApi';

const COMP_ORDER: CompId[] = ['ARG', 'MES', 'ACT', 'VAL'];
const COMP_SHORT: Record<CompId, string> = { ARG: 'Argum.', MES: 'Mesurer', ACT: 'Actions', VAL: 'Valoriser' };

const fmt = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const minutes = (s?: number) => (s ? Math.round(s / 60) : 0);

/* ------------------------------------------------------------------ */
/* Liste des évaluations                                               */
/* ------------------------------------------------------------------ */

export function TeacherEvals() {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeader eyebrow="Devoirs en ligne" title="Gestion des évaluations" />
      <p className="max-w-3xl text-ink-2">
        Les élèves passent le devoir sans se connecter : ils saisissent leur NOM et leur prénom. Leurs copies sont enregistrées au fur et à mesure et corrigées
        automatiquement ; tu relis les réponses rédigées et tu peux ajuster les points.
      </p>
      <ul className="grid gap-4 md:grid-cols-2">
        {EVALS.map((e) => (
          <li key={e.id} className="card flex flex-col gap-3 p-5">
            <p className="eyebrow">{e.subtitle}</p>
            <h3 className="font-display text-[1.3rem] font-extrabold">{e.title}</h3>
            <EvalLink def={e} />
            <Link to={`/enseignant/evaluations/${e.id}`} className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-ink px-5 font-bold text-paper">
              Voir les résultats <ChevronRight className="size-4" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EvalLink({ def }: { def: EvalDefinition }) {
  const url = evalUrl(def);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-paper px-3 py-2 text-[0.88rem]">
      <code className="min-w-0 flex-1 truncate">{url}</code>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
        className="inline-flex items-center gap-1 font-bold"
      >
        <Copy className="size-3.5" aria-hidden /> {copied ? 'Copié' : 'Copier'}
      </button>
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold">
        <ExternalLink className="size-3.5" aria-hidden /> Ouvrir
      </a>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Résultats d'une évaluation                                          */
/* ------------------------------------------------------------------ */

export function TeacherEvalResults() {
  const { evalId = '' } = useParams();
  const def = findEval(evalId);
  const [data, setData] = useState<ListResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [onlySubmitted, setOnlySubmitted] = useState(false);
  const [importing, setImporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await listCopies(evalId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
    }
  }, [evalId]);

  useEffect(() => {
    void load();
    const iv = setInterval(() => document.visibilityState === 'visible' && void load(), 30000);
    return () => clearInterval(iv);
  }, [load]);

  const rows = useMemo(() => (data?.submissions ?? []).filter((s) => !onlySubmitted || s.status === 'submitted'), [data, onlySubmitted]);

  if (!def) return <EmptyState icon={<ClipboardList className="size-6" />} title="Évaluation inconnue" />;

  const submitted = (data?.submissions ?? []).filter((s) => s.status === 'submitted');
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const avgNote = avg(rows.map((s) => s.grade.note));
  const toReview = rows.reduce((s, r) => s + r.grade.toReview, 0);

  return (
    <div className="flex flex-col gap-6">
      <Link to="/enseignant/evaluations" className="inline-flex items-center gap-1.5 self-start text-[0.9rem] font-bold text-ink-2">
        <ArrowLeft className="size-4" aria-hidden /> Toutes les évaluations
      </Link>
      <SectionHeader
        eyebrow="Résultats"
        title={def.title}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void load()} disabled={loading}>
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />} Actualiser
            </Button>
            <Button variant="secondary" disabled={!rows.length || !data} onClick={() => data && downloadText(`evaluation-${def.id}.csv`, buildCsv(rows, data))}>
              <Download className="size-4" aria-hidden /> Export Pronote (CSV)
            </Button>
            <Button variant="secondary" disabled={!rows.length || !data} onClick={() => data && downloadText(`copies-${def.id}.json`, buildCorrectionExport(def, rows, data))}>
              <FileJson className="size-4" aria-hidden /> Copies pour correction (JSON)
            </Button>
            <Button variant="secondary" disabled={!data} onClick={() => setImporting(true)}>
              <Upload className="size-4" aria-hidden /> Importer une correction
            </Button>
          </div>
        }
      />
      <EvalLink def={def} />

      {error && (
        <div className="card flex items-start gap-3 p-4 text-m1" role="alert">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>
            <strong>Impossible de charger les copies :</strong> {error}
          </p>
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Copies rendues" value={submitted.length} hint={`${data.submissions.length - submitted.length} en cours (non rendues)`} />
            <Stat label="Moyenne de la classe" value={avgNote === null ? '—' : `${fmt(avgNote)} / 20`} hint={onlySubmitted ? 'Copies rendues' : 'Toutes les copies affichées'} />
            <Stat label="Réponses rédigées à relire" value={toReview} hint="Notées automatiquement ; vérifie et ajuste si besoin" accent={toReview ? 'text-[#a5401f]' : undefined} />
            <Stat label="Temps moyen de travail" value={`${fmt(avg(rows.map((r) => minutes(r.meta.activeSeconds))) ?? 0, 0)} min`} />
          </div>

          <div className="card p-5">
            <h3 className="font-bold">Barème (moyenne de la classe)</h3>
            <ul className="mt-3 mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {data.groups.map((g) => {
                const v = avg(rows.map((r) => r.grade.groups[g.id]?.earned ?? 0));
                return (
                  <li key={g.id} className="rounded-xl bg-paper px-3 py-2 text-[0.88rem]">
                    <span className="font-bold">{g.label}</span>
                    <br />
                    {v === null ? '—' : `${fmt(v, 2)} / ${g.points}`}
                  </li>
                );
              })}
            </ul>
            <h3 className="font-bold">Compétences de la classe (moyenne sur 6)</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {COMP_ORDER.map((c) => {
                const v = avg(rows.map((r) => r.grade.comps[c].level));
                return (
                  <li key={c} className="flex items-center gap-3">
                    <Level value={v === null ? null : Math.round(v * 10) / 10} />
                    <span className="text-[0.92rem]">{data.competences[c]}</span>
                  </li>
                );
              })}
            </ul>
            <h3 className="mt-5 font-bold">Notions</h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(data.notions).map(([n, label]) => {
                const counted = rows.filter((r) => r.grade.notions[n] !== 'non évalué');
                const ok = counted.filter((r) => r.grade.notions[n] === 'acquis').length;
                const fragile = counted.filter((r) => r.grade.notions[n] === 'fragile').length;
                return (
                  <li key={n} className="rounded-xl bg-paper px-3 py-2 text-[0.88rem]">
                    <span className="font-bold">{label}</span>
                    <br />
                    {counted.length ? `${ok}/${counted.length} acquis${fragile ? ` · ${fragile} fragile${fragile > 1 ? 's' : ''}` : ''}` : '—'}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-[0.92rem] font-bold">
              <input type="checkbox" checked={onlySubmitted} onChange={(e) => setOnlySubmitted(e.target.checked)} className="size-4" /> Copies rendues uniquement
            </label>
          </div>

          {rows.length === 0 ? (
            <EmptyState icon={<ClipboardList className="size-6" />} title="Aucune copie pour l’instant">
              Les copies apparaissent dès qu’un élève commence le devoir.
            </EmptyState>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[860px] text-[0.9rem]">
                <thead className="bg-paper text-left text-[0.8rem] text-ink-3">
                  <tr>
                    <th className="px-3 py-2">Élève</th>
                    <th className="px-2 py-2">Statut</th>
                    <th className="px-2 py-2">Temps</th>
                    <th className="px-2 py-2" title="Part des questions traitées">Traité</th>
                    <th className="px-2 py-2" title="Mini-études de cas (1 point chacune)">Cas /7</th>
                    <th className="px-2 py-2" title="Étude de cas finale">Finale /13</th>
                    <th className="px-2 py-2">Note /20</th>
                    {COMP_ORDER.map((c) => (
                      <th key={c} className="px-2 py-2" title={data.competences[c]}>
                        {COMP_SHORT[c]} /6
                      </th>
                    ))}
                    <th className="px-2 py-2">Alertes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => (
                    <Fragment key={s.id}>
                      <tr className={cx('cursor-pointer border-t border-line hover:bg-paper', open === s.id && 'bg-paper')} onClick={() => setOpen(open === s.id ? null : s.id)}>
                        <td className="px-3 py-2 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            {open === s.id ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
                            {s.last_name} {s.first_name}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <span className={cx('rounded-full px-2 py-0.5 text-[0.78rem] font-bold', s.status === 'submitted' ? 'bg-p1-soft text-p1-dark' : 'bg-tag-soft text-[#7a5a0c]')}>
                            {s.status === 'submitted' ? 'Rendue' : 'En cours'}
                          </span>
                        </td>
                        <td className="px-2 py-2 tabular-nums">{minutes(s.meta.activeSeconds)} min</td>
                        <td className="px-2 py-2 tabular-nums">{Math.round(s.grade.coverage * 100)} %</td>
                        <td className="px-2 py-2 tabular-nums">{fmt(casesTotal(s), 2)}</td>
                        <td className="px-2 py-2 tabular-nums">{fmt(s.grade.groups.final?.earned ?? 0, 2)}</td>
                        <td className="px-2 py-2 font-display text-[1.05rem] font-bold tabular-nums">{fmt(s.grade.note)}</td>
                        {COMP_ORDER.map((c) => (
                          <td key={c} className="px-2 py-2">
                            <Level value={s.grade.comps[c].level} small />
                          </td>
                        ))}
                        <td className="px-2 py-2 text-[0.8rem]">
                          <Alerts s={s} />
                        </td>
                      </tr>
                      {open === s.id && (
                        <tr>
                          <td colSpan={9 + COMP_ORDER.length} className="border-t border-line bg-white p-0">
                            <Detail def={def} s={s} data={data} onChanged={load} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <HowGraded />
          {importing && <ImportModal evalId={def.id} onClose={() => setImporting(false)} onDone={load} />}
        </>
      )}
      {!data && !error && (
        <p className="inline-flex items-center gap-2 text-ink-3" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Chargement des copies…
        </p>
      )}
    </div>
  );
}

/** Score du groupe (mini-étude de cas ou étude finale) qui commence par cette question. */
function groupScore(data: ListResult, s: Submission, firstItemId?: string) {
  const g = data.groups.find((x) => x.items[0] === firstItemId);
  if (!g) return null;
  return <span className="ml-2 text-ink">— {fmt(s.grade.groups[g.id]?.earned ?? 0, 2)} / {g.points}</span>;
}

const casesTotal = (s: Submission) =>
  Object.entries(s.grade.groups)
    .filter(([id]) => id !== 'final')
    .reduce((sum, [, g]) => sum + g.earned, 0);

function Level({ value, small }: { value: number | null; small?: boolean }) {
  if (value === null) return <span className="text-ink-3">—</span>;
  const color = value >= 5 ? 'bg-m4 text-white' : value >= 4 ? 'bg-m3 text-white' : value >= 2.5 ? 'bg-m2 text-ink' : 'bg-m1 text-white';
  return <span className={cx('inline-grid place-items-center rounded-lg font-bold tabular-nums', small ? 'h-7 min-w-7 px-1.5 text-[0.85rem]' : 'h-9 min-w-9 px-2', color)}>{fmt(value)}</span>;
}

function Alerts({ s }: { s: Submission }) {
  const fragile = Object.values(s.grade.notions).filter((n) => n === 'fragile').length;
  const out: string[] = [];
  if (s.grade.penalized) out.push(`${s.grade.penalized} question${s.grade.penalized > 1 ? 's' : ''} à 0 (page quittée)`);
  if (s.grade.toReview) out.push(`${s.grade.toReview} à relire`);
  if (fragile) out.push(`${fragile} notion${fragile > 1 ? 's' : ''} fragile${fragile > 1 ? 's' : ''}`);
  return out.length ? <span className="text-[#a5401f]">{out.join(' · ')}</span> : <span className="text-ink-3">—</span>;
}

/* ------------------------------------------------------------------ */
/* Détail d'une copie                                                  */
/* ------------------------------------------------------------------ */

const NOTION_STYLE: Record<NotionStatus, string> = {
  acquis: 'bg-p1-soft text-p1-dark',
  fragile: 'bg-p2-soft text-p2-dark',
  'en cours': 'bg-tag-soft text-[#7a5a0c]',
  'non acquis': 'bg-m1/10 text-m1',
  'non évalué': 'bg-paper text-ink-3',
};

function Detail({ def, s, data, onChanged }: { def: EvalDefinition; s: Submission; data: ListResult; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      await onChanged();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Action impossible.');
    } finally {
      setBusy(false);
    }
  };
  const g = s.grade;

  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-[0.88rem] text-ink-2">
        <span>
          Mini-études de cas : <strong>{fmt(casesTotal(s), 2)}</strong> / 7
        </span>
        <span>
          Étude de cas finale : <strong>{fmt(g.groups.final?.earned ?? 0, 2)}</strong> / 13
        </span>
        <span>
          Questions traitées : {Math.round(g.coverage * 100)} % · justesse {Math.round(g.precision * 100)} %
        </span>
        <span>
          Note exacte : <strong>{fmt(g.noteExact, 2)}</strong> → {fmt(g.note)} / 20
        </span>
        <span>Sorties de page : {s.meta.leaves ?? 0}{g.penalized ? ` (${g.penalized} question${g.penalized > 1 ? 's' : ''} à 0)` : ''}</span>
        <span>Commencée le {new Date(s.started_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(data.notions).map(([n, label]) => (
          <span key={n} className={cx('rounded-full px-3 py-1 text-[0.8rem] font-bold', NOTION_STYLE[g.notions[n]])}>
            {label} : {g.notions[n]}
          </span>
        ))}
      </div>

      {def.parts.map((p) => (
        <section key={p.id}>
          <h4 className="eyebrow">
            {p.title}
            {groupScore(data, s, p.items[0]?.id)}
          </h4>
          <ul className="mt-2 flex flex-col gap-2">
            {p.items.map((it) => (
              <ItemResultRow key={it.id} item={it} s={s} busy={busy} onOverride={(pts) => act(() => overridePoints(s.id, it.id, pts))} />
            ))}
          </ul>
        </section>
      ))}

      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        {s.status === 'submitted' && (
          <Button variant="secondary" disabled={busy} onClick={() => confirm('Rouvrir cette copie ? L’élève pourra de nouveau la modifier depuis son ordinateur.') && void act(() => reopenCopy(s.id))}>
            <RotateCcw className="size-4" aria-hidden /> Rouvrir la copie
          </Button>
        )}
        <Button variant="danger" disabled={busy} onClick={() => confirm(`Supprimer définitivement la copie de ${s.last_name} ${s.first_name} ?`) && void act(() => deleteCopy(s.id))}>
          <Trash2 className="size-4" aria-hidden /> Supprimer la copie
        </Button>
      </div>
    </div>
  );
}

function answerText(item: EvalItem, a: EvalAnswer | undefined): string {
  if (a === undefined || a === '' || (Array.isArray(a) && !a.length)) return '';
  switch (item.kind) {
    case 'choice':
      return item.options.find((o) => o.id === a)?.label ?? String(a);
    case 'multi':
      return (a as string[]).map((id) => item.options.find((o) => o.id === id)?.label ?? id).join(' / ');
    case 'grid': {
      const g = a as Record<string, string>;
      return item.rows.map((r) => `${r.label.split(' :')[0].split(' –')[0]} → ${item.columns.find((c) => c.id === g[r.id])?.label ?? '—'}`).join(' · ');
    }
    case 'number':
      return `${a} ${item.unit ?? ''}`.trim();
    case 'text':
      return String(a);
  }
}

function ItemResultRow({ item, s, busy, onOverride }: { item: EvalItem; s: Submission; busy: boolean; onOverride: (pts: number | null) => void }) {
  const r = s.grade.items[item.id];
  const [val, setVal] = useState('');
  if (!r) return null;
  const text = answerText(item, s.answers[item.id]);
  const ratio = r.max ? r.earned / r.max : 0;
  const tone = !r.attempted ? 'border-line bg-paper' : ratio >= 0.75 ? 'border-p1/40 bg-p1-soft/40' : ratio >= 0.4 ? 'border-tag bg-tag-soft/50' : 'border-m1/30 bg-m1/5';
  return (
    <li className={cx('rounded-xl border p-3', tone)}>
      <div className="flex flex-wrap items-start gap-3">
        <p className="min-w-0 flex-1 text-[0.9rem] font-bold">
          {item.prompt}
          
        </p>
        <span className="font-display font-bold tabular-nums">
          {fmt(r.earned, 2)} / {fmt(r.max)}
        </span>
      </div>
      <p className={cx('mt-1 whitespace-pre-wrap text-[0.9rem]', !text && 'text-ink-3 italic')}>{text || 'Pas de réponse'}</p>
      <p className="mt-1 text-[0.82rem] text-ink-3">Attendu : {r.expected}</p>
      {r.penalized && !r.overridden && (
        <p className="mt-1 text-[0.82rem] font-bold text-m1">Page quittée pendant cette question : 0 point. Tu peux annuler en fixant toi-même les points.</p>
      )}
      {((item.kind === 'text' && r.attempted) || r.penalized) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.85rem]">
          <span className="text-ink-2">
            {r.overridden
              ? 'Points fixés par toi.'
              : r.penalized
                ? 'Points :'
                : `Correction automatique${r.matched?.length ? ` : ${r.matched.join(', ')}` : ' : aucun critère repéré'} — à relire.`}
          </span>
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            inputMode="decimal"
            placeholder={`0 à ${r.max}`}
            className="h-9 w-20 rounded-lg border border-line-2 bg-white px-2 text-right"
            aria-label="Points attribués"
          />
          <button
            type="button"
            disabled={busy || val.trim() === ''}
            onClick={() => {
              const n = Number(val.replace(',', '.'));
              if (Number.isFinite(n)) onOverride(n);
              setVal('');
            }}
            className="rounded-full bg-ink px-3 py-1 font-bold text-paper disabled:opacity-40"
          >
            Fixer les points
          </button>
          {r.overridden && (
            <button type="button" disabled={busy} onClick={() => onOverride(null)} className="font-bold underline underline-offset-4">
              Revenir à la correction automatique
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function HowGraded() {
  return (
    <details className="card p-5 text-[0.92rem] text-ink-2">
      <summary className="inline-flex cursor-pointer items-center gap-2 font-bold text-ink">
        <Info className="size-4" aria-hidden /> Comment la note et les compétences sont calculées
      </summary>
      <div className="mt-3 flex flex-col gap-2">
        <p>
          <strong>Note /20 = 7 mini-études de cas sur 1 point chacune + étude de cas finale sur 13 points</strong>, arrondie au demi-point.
        </p>
        <ul className="list-disc pl-5">
          <li>Les 7 mini-études de cas (une par notion) sont présentées dans un ordre différent pour chaque élève ; l’étude de cas finale vient toujours en dernier.</li>
          <li>Dans chaque étude de cas, toutes les questions pèsent autant. Une grille ou une réponse rédigée en partie juste rapporte une partie de la question ; une question non traitée compte 0.</li>
          <li>Anti-triche : si l’élève quitte la page (autre onglet, autre fenêtre, autre logiciel), la question affichée à ce moment vaut 0. Tu peux annuler en fixant toi-même les points.</li>
          <li>Questions à cocher multiples : répondre au hasard donne 0 en moyenne. Taux avec le mauvais signe : la moitié des points.</li>
        </ul>
        <p>
          <strong>Compétences (0 à 6)</strong> : réussite sur toutes les questions de la compétence. Chaque notion est vérifiée par au moins deux questions de forme
          différente : si l’élève réussit l’une et rate l’autre, la notion est « fragile » (réponse au hasard probable) et la compétence perd 10 %.
        </p>
        <p>
          <strong>Correction par Claude</strong> : toutes les questions sont corrigées automatiquement. Pour une relecture complète, télécharge « Copies pour correction
          (JSON) », envoie le fichier à Claude, puis importe le fichier de points qu’il te renvoie avec « Importer une correction ».
        </p>
      </div>
    </details>
  );
}

function buildCsv(rows: Submission[], data: ListResult) {
  const esc = (v: string | number) => {
    const t = String(v);
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const head = ['NOM', 'Prénom', 'Statut', 'Note /20', 'Note exacte', ...data.groups.map((g) => `${g.label} (/${g.points})`), ...COMP_ORDER.map((c) => `${data.competences[c]} (/6)`), 'Questions à 0 (page quittée)', 'Temps (min)'];
  const lines = rows.map((s) =>
    [
      s.last_name,
      s.first_name,
      s.status === 'submitted' ? 'Rendue' : 'Non rendue',
      fmt(s.grade.note),
      fmt(s.grade.noteExact, 2),
      ...data.groups.map((g) => fmt(s.grade.groups[g.id]?.earned ?? 0, 2)),
      ...COMP_ORDER.map((c) => s.grade.comps[c].level),
      s.grade.penalized,
      minutes(s.meta.activeSeconds),
    ]
      .map(esc)
      .join(';'),
  );
  return '﻿' + [head.map(esc).join(';'), ...lines].join('\r\n');
}

/* ------------------------------------------------------------------ */
/* Correction hors de Rayon (Claude)                                   */
/* ------------------------------------------------------------------ */

/** Copies et énoncés dans un format lisible par Claude, pour une correction complète. */
function buildCorrectionExport(def: EvalDefinition, rows: Submission[], data: ListResult) {
  const groupOf = (id: string) => data.groups.find((g) => g.items.includes(id));
  const sample = rows[0]?.grade.items ?? {};
  const questions = def.parts.flatMap((p) =>
    p.items.map((it) => ({
      id: it.id,
      etude_de_cas: groupOf(it.id)?.label ?? p.title,
      contexte: p.intro ?? '',
      documents: [...(p.docs ?? []), ...(it.docs ?? [])].map((d) => ({ titre: d.title, texte: d.text ?? [], tableau: d.table ?? null, graphique: d.chart ?? null })),
      type: it.kind,
      enonce: it.prompt,
      ...('options' in it ? { propositions: it.options } : {}),
      ...(it.kind === 'grid' ? { lignes: it.rows, colonnes: it.columns } : {}),
      ...(it.kind === 'number' && it.unit ? { unite: it.unit } : {}),
      reponse_attendue: sample[it.id]?.expected ?? '',
      points_max: sample[it.id]?.max ?? 1,
    })),
  );
  const copies = rows.map((s) => ({
    copyId: s.id,
    nom: s.last_name,
    prenom: s.first_name,
    statut: s.status === 'submitted' ? 'rendue' : 'non rendue',
    note_auto_sur_20: s.grade.note,
    reponses: Object.fromEntries(
      def.parts.flatMap((p) =>
        p.items.map((it) => {
          const r = s.grade.items[it.id];
          return [
            it.id,
            {
              reponse: answerText(it, s.answers[it.id]) || null,
              brut: s.answers[it.id] ?? null,
              points_auto: r?.earned ?? 0,
              page_quittee: !!r?.penalized,
              points_fixes_par_le_professeur: r?.overridden ?? false,
            },
          ];
        }),
      ),
    ),
  }));
  return JSON.stringify(
    {
      format: 'rayon-eval-copies/1',
      consigne_pour_claude:
        'Corrige chaque réponse (surtout les réponses rédigées) avec la réponse attendue et points_max. Une question à page_quittee: true vaut 0 sauf avis contraire du professeur. ' +
        `Renvoie un fichier JSON { "format": "rayon-eval-points/1", "evalId": "${def.id}", "points": [{ "copyId": "…", "itemId": "…", "points": 0.5, "commentaire": "…" }] } ` +
        'avec uniquement les questions dont tu changes les points.',
      evalId: def.id,
      titre: def.title,
      exporte_le: new Date().toISOString(),
      bareme: data.groups.map((g) => ({ etude_de_cas: g.label, points: g.points, questions: g.items })),
      questions,
      copies,
    },
    null,
    2,
  );
}

function ImportModal({ evalId, onClose, onDone }: { evalId: string; onClose: () => void; onDone: () => Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const json = JSON.parse(text) as { evalId?: string; points?: { copyId: string; itemId: string; points: number }[] };
      if (json.evalId && json.evalId !== evalId) throw new Error('Ce fichier concerne une autre évaluation.');
      if (!Array.isArray(json.points) || !json.points.length) throw new Error('Aucun point trouvé dans ce fichier.');
      const res = await importPoints(
        evalId,
        json.points.map(({ copyId, itemId, points }) => ({ copyId, itemId, points })),
      );
      await onDone();
      setMsg(`${res.applied} question${res.applied > 1 ? 's' : ''} corrigée${res.applied > 1 ? 's' : ''}.${res.rejected.length ? ` Ignorées : ${res.rejected.join(', ')}.` : ''}`);
    } catch (e) {
      setMsg(e instanceof SyntaxError ? 'Fichier illisible : ce n’est pas du JSON.' : e instanceof Error ? e.message : 'Import impossible.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink/50 px-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="card flex w-full max-w-2xl flex-col gap-3 p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display text-[1.3rem] font-extrabold">Importer une correction</h2>
        <p className="text-[0.92rem] text-ink-2">
          Choisis le fichier de points renvoyé par Claude, ou colle son contenu. Les points importés remplacent la correction automatique des questions concernées ; tu
          peux toujours les modifier ensuite.
        </p>
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void f.text().then(setText);
          }}
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          className="w-full rounded-xl border border-line-2 bg-white p-3 font-mono text-[0.8rem]"
          placeholder='{ "format": "rayon-eval-points/1", "points": [...] }'
        />
        {msg && (
          <p className="rounded-xl bg-paper p-3 text-[0.9rem]" role="status">
            {msg}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          <Button disabled={busy || !text.trim()} onClick={() => void run()}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />} Importer les points
          </Button>
        </div>
      </div>
    </div>
  );
}
