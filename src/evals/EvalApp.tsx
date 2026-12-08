import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, Check, CheckCircle2, ChevronLeft, ChevronRight, CloudOff, Loader2, Send } from 'lucide-react';
import { Logo } from '../components/illustrations';
import { Calculator } from '../components/chapter/Calculator';
import { cx } from '../lib/theme';
import { EvalApiError, saveCopy } from '../services/evalApi';
import type { EvalAnswer, EvalAnswers, EvalDefinition, EvalDoc, EvalItem, EvalOption, EvalPart } from './types';

/* ------------------------------------------------------------------ */
/* Copie conservée sur le poste (reprise après fermeture de l'onglet)  */
/* ------------------------------------------------------------------ */

interface Copy {
  id: string;
  lastName: string;
  firstName: string;
  answers: EvalAnswers;
  seed: number;
  activeSeconds: number;
  leaves: number;
  /** Questions affichées au moment où l'élève a quitté la page : 0 point. */
  penalized?: string[];
  part: number;
  submitted: boolean;
}

const storeKey = (evalId: string) => `rayon-eval.${evalId}`;

function readCopy(evalId: string): Copy | null {
  try {
    const raw = localStorage.getItem(storeKey(evalId));
    return raw ? (JSON.parse(raw) as Copy) : null;
  } catch {
    return null;
  }
}
function writeCopy(evalId: string, c: Copy | null) {
  try {
    if (c) localStorage.setItem(storeKey(evalId), JSON.stringify(c));
    else localStorage.removeItem(storeKey(evalId));
  } catch {
    /* stockage indisponible : la copie part quand même au serveur */
  }
}

function newId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Mélange stable des propositions, propre à chaque copie (limite la copie sur le voisin). */
function shuffled<T>(list: T[], seed: number, salt: string): T[] {
  let h = seed;
  for (const ch of salt) h = (Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0) % 4294967296;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function isAnswered(item: EvalItem, a: EvalAnswer | undefined): boolean {
  if (a === undefined) return false;
  switch (item.kind) {
    case 'choice':
    case 'number':
      return typeof a === 'string' && a.trim() !== '';
    case 'text':
      return typeof a === 'string' && a.trim().length >= 3;
    case 'multi':
      return Array.isArray(a) && a.length > 0;
    case 'grid':
      return typeof a === 'object' && !Array.isArray(a) && item.rows.every((r) => !!(a as Record<string, string>)[r.id]);
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

type SaveState = 'idle' | 'saving' | 'saved' | 'offline';

export function EvalApp({ def }: { def: EvalDefinition }) {
  const [copy, setCopy] = useState<Copy | null>(() => readCopy(def.id));
  const [started, setStarted] = useState(false);

  useEffect(() => {
    document.title = `${def.title} · Devoir · Rayon`;
  }, [def.title]);

  const begin = (lastName: string, firstName: string) => {
    const c: Copy = { id: newId(), lastName, firstName, answers: {}, seed: Math.floor(Math.random() * 1e9), activeSeconds: 0, leaves: 0, part: 0, submitted: false };
    writeCopy(def.id, c);
    setCopy(c);
    setStarted(true);
  };

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4">
          <Logo subtitle={false} />
          <span className="rounded-full bg-tag px-3 py-1 text-[0.78rem] font-bold">Devoir</span>
          <span className="ml-auto truncate text-right font-display font-bold">{def.title}</span>
        </div>
      </header>
      {copy?.submitted ? (
        <Done def={def} copy={copy} onNext={() => { writeCopy(def.id, null); setCopy(null); setStarted(false); }} />
      ) : copy && started ? (
        <Work def={def} initial={copy} onSubmitted={setCopy} />
      ) : (
        <Start def={def} existing={copy} onResume={() => setStarted(true)} onBegin={begin} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Accueil : NOM et prénom                                             */
/* ------------------------------------------------------------------ */

function Start({ def, existing, onResume, onBegin }: { def: EvalDefinition; existing: Copy | null; onResume: () => void; onBegin: (l: string, f: string) => void }) {
  const [last, setLast] = useState('');
  const [first, setFirst] = useState('');
  const [other, setOther] = useState(false);
  const ok = last.trim().length >= 2 && first.trim().length >= 2;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <p className="eyebrow">{def.subtitle}</p>
      <h1 className="mt-1 font-display text-[2rem] leading-tight font-extrabold">{def.title}</h1>
      <div className="mt-4 flex flex-col gap-2 text-ink-2">
        {def.intro.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>

      {existing && !other ? (
        <div className="card mt-6 flex flex-col gap-4 p-5">
          <p>
            Une copie est déjà commencée sur cet ordinateur au nom de{' '}
            <strong>
              {existing.lastName} {existing.firstName}
            </strong>
            .
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={onResume} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-bold text-paper">
              Reprendre ma copie <ChevronRight className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => setOther(true)} className="min-h-11 rounded-full border border-line-2 bg-card px-5 font-bold">
              Ce n’est pas moi
            </button>
          </div>
        </div>
      ) : (
        <form
          className="card mt-6 flex flex-col gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) onBegin(last.trim().toUpperCase(), first.trim());
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 font-bold">
              NOM
              <input
                value={last}
                onChange={(e) => setLast(e.target.value.toUpperCase())}
                autoComplete="family-name"
                className="h-12 rounded-xl border border-line-2 bg-white px-3 font-normal uppercase"
                required
              />
            </label>
            <label className="flex flex-col gap-1.5 font-bold">
              Prénom
              <input value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" className="h-12 rounded-xl border border-line-2 bg-white px-3 font-normal" required />
            </label>
          </div>
          <button type="submit" disabled={!ok} className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-ink px-6 font-bold text-paper disabled:opacity-40">
            Commencer le devoir <ChevronRight className="size-4" aria-hidden />
          </button>
        </form>
      )}
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Devoir                                                              */
/* ------------------------------------------------------------------ */

function Work({ def, initial, onSubmitted }: { def: EvalDefinition; initial: Copy; onSubmitted: (c: Copy) => void }) {
  const [copy, setCopyState] = useState(initial);
  const [save, setSave] = useState<SaveState>('idle');
  const [confirm, setConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const copyRef = useRef(copy);
  const dirty = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const currentIdRef = useRef<string | null>(null);
  const currentNumRef = useRef(1);
  const [leftOn, setLeftOn] = useState<number | null>(null);

  const update = useCallback(
    (fn: (c: Copy) => Copy) => {
      setCopyState((c) => {
        const n = fn(c);
        copyRef.current = n;
        writeCopy(def.id, n);
        return n;
      });
    },
    [def.id],
  );

  const push = useCallback(
    async (submit = false) => {
      const c = copyRef.current;
      setSave('saving');
      dirty.current = false;
      try {
        await saveCopy({
          evalId: def.id,
          id: c.id,
          lastName: c.lastName,
          firstName: c.firstName,
          answers: c.answers,
          meta: { activeSeconds: c.activeSeconds, leaves: c.leaves, lastPart: c.part, seed: c.seed, penalized: c.penalized ?? [] },
          submit,
        });
        setSave('saved');
        return true;
      } catch (e) {
        if (e instanceof EvalApiError && e.submitted) {
          const done = { ...copyRef.current, submitted: true };
          writeCopy(def.id, done);
          onSubmitted(done);
          return true;
        }
        dirty.current = true;
        setSave('offline');
        if (submit) throw e;
        return false;
      }
    },
    [def.id, onSubmitted],
  );

  const schedule = useCallback(
    (ms: number) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void push(), ms);
    },
    [push],
  );

  // Premier enregistrement (le professeur voit la copie apparaître), puis toutes les 30 s si besoin.
  useEffect(() => {
    void push();
    const iv = setInterval(() => {
      if (dirty.current) void push();
    }, 30000);
    return () => clearInterval(iv);
  }, [push]);

  // Temps de travail et sorties de la page.
  useEffect(() => {
    const tick = setInterval(() => {
      if (document.visibilityState === 'visible') {
        const c = copyRef.current;
        const n = { ...c, activeSeconds: c.activeSeconds + 5 };
        copyRef.current = n;
        setCopyState(n);
        writeCopy(def.id, n);
      }
    }, 5000);
    // Anti-triche : quitter la page (autre onglet, autre fenêtre, autre logiciel) met la question affichée à 0.
    const penalize = () => {
      const id = currentIdRef.current;
      update((c) => ({
        ...c,
        leaves: c.leaves + 1,
        penalized: id && !(c.penalized ?? []).includes(id) ? [...(c.penalized ?? []), id] : c.penalized,
      }));
      setLeftOn(currentNumRef.current);
      dirty.current = true;
      void push();
    };
    let blurTimer: ReturnType<typeof setTimeout> | null = null;
    const onVis = () => {
      if (document.visibilityState === 'hidden') penalize();
    };
    const onBlur = () => {
      if (blurTimer) clearTimeout(blurTimer);
      // Petit délai : un clic dans la barre d'adresse ou une notification ne compte pas.
      blurTimer = setTimeout(() => {
        if (!document.hasFocus() && document.visibilityState === 'visible') penalize();
      }, 1500);
    };
    const onFocus = () => {
      if (blurTimer) clearTimeout(blurTimer);
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(tick);
      if (blurTimer) clearTimeout(blurTimer);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [def.id, push, update]);

  const setAnswer = (id: string, v: EvalAnswer) => {
    update((c) => ({ ...c, answers: { ...c.answers, [id]: v } }));
    dirty.current = true;
    setSave('saving');
    schedule(2500);
  };

  // Questions une par une, dans un ordre tiré au hasard pour chaque copie.
  const sequence = useMemo(() => buildSequence(def, copy.seed), [def, copy.seed]);
  const pos = Math.min(Math.max(copy.part, 0), sequence.length - 1);
  const current = sequence[pos];
  currentIdRef.current = current.item.id;
  currentNumRef.current = pos + 1;

  const goTo = (i: number) => {
    update((c) => ({ ...c, part: i }));
    if (dirty.current) void push();
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const total = sequence.length;
  const answered = sequence.filter((q) => isAnswered(q.item, copy.answers[q.item.id])).length;
  const last = pos >= total - 1;

  const submit = async () => {
    setSending(true);
    setSendError(null);
    try {
      await push(true);
      const done = { ...copyRef.current, submitted: true };
      writeCopy(def.id, done);
      onSubmitted(done);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : 'Envoi impossible.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 pt-5 pb-28">
      <div ref={topRef} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="font-bold">
          {copy.lastName} {copy.firstName}
        </p>
        <SaveChip state={save} />
        <button type="button" onClick={() => setConfirm(true)} className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-full border border-ink bg-card px-4 text-[0.9rem] font-bold">
          <Send className="size-4" aria-hidden /> Terminer le devoir
        </button>
      </div>

      <nav aria-label="Questions du devoir" className="mt-4">
        <ol className="flex flex-wrap gap-1.5">
          {sequence.map((q, i) => {
            const done = isAnswered(q.item, copy.answers[q.item.id]);
            return (
              <li key={q.item.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === pos ? 'step' : undefined}
                  aria-label={`Question ${i + 1}${done ? ' (répondue)' : ''}`}
                  className={cx(
                    'grid size-9 place-items-center rounded-full border text-[0.85rem] font-bold tabular-nums',
                    i === pos ? 'border-ink bg-ink text-paper' : done ? 'border-p1 bg-p1-soft text-p1-dark' : 'border-line-2 bg-card text-ink-2',
                  )}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label="Questions répondues">
          <div className="h-full rounded-full bg-p1 transition-[width]" style={{ width: `${(answered / total) * 100}%` }} />
        </div>
      </nav>

      {leftOn !== null && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-m1/40 bg-m1/10 p-4 text-m1" role="alert">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p className="flex-1">
            <strong>Tu as quitté la page pendant la question {leftOn} : elle vaut 0 point.</strong> Reste sur cette page jusqu’à la fin du devoir (la
            calculatrice est en bas à droite).
          </p>
          <button type="button" onClick={() => setLeftOn(null)} className="font-bold underline underline-offset-4">
            J’ai compris
          </button>
        </div>
      )}

      <QuestionView q={current} num={pos + 1} total={total} copy={copy} onAnswer={setAnswer} />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {pos > 0 && (
          <button type="button" onClick={() => goTo(pos - 1)} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line-2 bg-card px-5 font-bold">
            <ChevronLeft className="size-4" aria-hidden /> Question précédente
          </button>
        )}
        {!last ? (
          <button type="button" onClick={() => goTo(pos + 1)} className="ml-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 font-bold text-paper">
            Question suivante <ChevronRight className="size-4" aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="ml-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 font-bold text-paper">
            <Send className="size-4" aria-hidden /> Terminer le devoir
          </button>
        )}
      </div>

      <Calculator allowPercent={false} />

      {confirm && (
        <Modal onClose={() => !sending && setConfirm(false)}>
          <h2 className="font-display text-[1.4rem] font-extrabold">Rendre ta copie ?</h2>
          {answered < total ? (
            <p className="mt-2 text-ink-2">
              Tu as répondu à <strong>{answered}</strong> questions sur {total}. S’il te reste du temps, relis tes réponses ou continue : tout ce que tu réussis en plus compte.
            </p>
          ) : (
            <p className="mt-2 text-ink-2">Tu as répondu à toutes les questions. Prends une minute pour te relire avant de rendre.</p>
          )}
          <p className="mt-2 font-bold">Une fois rendue, ta copie ne pourra plus être modifiée.</p>
          {sendError && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-m1/10 p-3 text-m1" role="alert">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {sendError} Ne ferme pas la page et préviens ton professeur.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={sending} onClick={() => setConfirm(false)} className="min-h-11 rounded-full border border-line-2 bg-card px-5 font-bold">
              Continuer le devoir
            </button>
            <button type="button" disabled={sending} onClick={() => void submit()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-bold text-paper">
              {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />} Rendre ma copie
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

function SaveChip({ state }: { state: SaveState }) {
  if (state === 'offline')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-m1/10 px-3 py-1 text-[0.82rem] font-bold text-m1" role="status">
        <CloudOff className="size-3.5" aria-hidden /> Non enregistré — nouvel essai automatique
      </span>
    );
  if (state === 'saving')
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.82rem] text-ink-3" role="status">
        <Loader2 className="size-3.5 animate-spin" aria-hidden /> Enregistrement…
      </span>
    );
  if (state === 'saved')
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.82rem] text-p1-dark" role="status">
        <CheckCircle2 className="size-3.5" aria-hidden /> Enregistré
      </span>
    );
  return null;
}

function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink/50 px-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="card w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Partie et questions                                                 */
/* ------------------------------------------------------------------ */

export interface SequencedQuestion {
  item: EvalItem;
  part: EvalPart;
}

/**
 * Ordre des questions propre à une copie : chaque bloc de parties est mélangé séparément
 * (la partie attendue d'abord, le supplément ensuite), pour que deux voisins n'aient pas la même question à l'écran.
 * Avec des études de cas, ce sont les cas qui sont mélangés ; leurs questions restent dans l'ordre.
 */
export function buildSequence(def: EvalDefinition, seed: number): SequencedQuestion[] {
  const blocks = def.orderBlocks ?? [{ size: def.parts.length, shuffle: 'items' as const }];
  const out: SequencedQuestion[] = [];
  let start = 0;
  blocks.forEach((block, b) => {
    const parts = def.parts.slice(start, start + block.size);
    const qs = (ps: EvalPart[]) => ps.flatMap((part) => part.items.map((item) => ({ item, part })));
    if (block.shuffle === 'items') out.push(...shuffled(qs(parts), seed, `bloc-${b}`));
    else if (block.shuffle === 'parts') out.push(...qs(shuffled(parts, seed, `bloc-${b}`)));
    else out.push(...qs(parts));
    start += block.size;
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Documents : texte, tableau ou graphique                             */
/* ------------------------------------------------------------------ */

const SERIES_STYLE = [
  { color: '#1f6f5c', dash: '', marker: 'circle' },
  { color: '#c2412d', dash: '7 5', marker: 'square' },
  { color: '#2d5fa8', dash: '2 4', marker: 'triangle' },
  { color: '#b7791f', dash: '10 4 2 4', marker: 'diamond' },
  { color: '#6b3fa0', dash: '', marker: 'square' },
  { color: '#444444', dash: '7 5', marker: 'circle' },
] as const;

function Marker({ x, y, kind, color }: { x: number; y: number; kind: (typeof SERIES_STYLE)[number]['marker']; color: string }) {
  if (kind === 'square') return <rect x={x - 4} y={y - 4} width={8} height={8} fill={color} />;
  if (kind === 'triangle') return <path d={`M${x},${y - 5} L${x + 5},${y + 4} L${x - 5},${y + 4} Z`} fill={color} />;
  if (kind === 'diamond') return <path d={`M${x},${y - 5} L${x + 5},${y} L${x},${y + 5} L${x - 5},${y} Z`} fill={color} />;
  return <circle cx={x} cy={y} r={4} fill={color} />;
}

/** Graphique en courbes (lecture de tendances, sans valeurs affichées sur les points). */
function LineChart({ chart }: { chart: NonNullable<EvalDoc['chart']> }) {
  const W = 640, H = 300, L = 56, R = 16, T = 16, B = 40;
  const all = chart.series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const step = chart.yStep ?? 100;
  const max = Math.max(step, Math.ceil(Math.max(...all) / step) * step);
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, chart.labels.length - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  return (
    <div className="bg-white px-2 py-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e4e1d8" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#6b6b6b">
              {t.toLocaleString('fr-FR')}
            </text>
          </g>
        ))}
        {chart.labels.map((l, i) => (
          <text key={l} x={x(i)} y={H - B + 20} textAnchor="middle" fontSize="12" fill="#6b6b6b">
            {l}
          </text>
        ))}
        <text x={14} y={T + (H - T - B) / 2} fontSize="12" fill="#6b6b6b" transform={`rotate(-90 14 ${T + (H - T - B) / 2})`} textAnchor="middle">
          {chart.yLabel}
        </text>
        {chart.series.map((s, si) => {
          const st = SERIES_STYLE[si % SERIES_STYLE.length];
          const pts = s.values.map((v, i) => (v === null ? null : ([x(i), y(v)] as const)));
          const path = pts.reduce((acc, p, i) => (p ? `${acc}${acc && pts[i - 1] ? ' L' : ' M'}${p[0]},${p[1]}` : acc), '');
          return (
            <g key={s.name}>
              <path d={path} fill="none" stroke={st.color} strokeWidth={3} strokeDasharray={st.dash} />
              {pts.map((p, i) => (p ? <Marker key={i} x={p[0]} y={p[1]} kind={st.marker} color={st.color} /> : null))}
            </g>
          );
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 px-2 text-[0.9rem]">
        {chart.series.map((s, si) => {
          const st = SERIES_STYLE[si % SERIES_STYLE.length];
          return (
            <li key={s.name} className="inline-flex items-center gap-2">
              <svg width="34" height="12" aria-hidden>
                <line x1="1" x2="33" y1="6" y2="6" stroke={st.color} strokeWidth="3" strokeDasharray={st.dash} />
                <Marker x={17} y={6} kind={st.marker} color={st.color} />
              </svg>
              {s.name}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DocView({ doc: d }: { doc: EvalDoc }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-p3/30 bg-p3-soft">
      <p className="bg-p3 px-4 py-2 text-[0.85rem] font-bold text-white">{d.title}</p>
      {d.text?.map((t) => (
        <p key={t} className="px-4 py-2">
          {t}
        </p>
      ))}
      {d.chart && <LineChart chart={d.chart} />}
      {d.table && (
        <div className="overflow-x-auto bg-white">
          <table className="w-full text-[0.95rem]">
            <thead>
              <tr>
                {d.table.headers.map((h) => (
                  <th key={h} className="border-b border-line px-3 py-2 text-left font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.table.rows.map((r) => (
                <tr key={r.join('|')}>
                  {r.map((c, i) => (
                    <td key={i} className={cx('border-b border-line px-3 py-2', i > 0 && 'tabular-nums')}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function QuestionView({ q, num, total, copy, onAnswer }: { q: SequencedQuestion; num: number; total: number; copy: Copy; onAnswer: (id: string, v: EvalAnswer) => void }) {
  const { part, item } = q;
  return (
    <section className="mt-6" aria-labelledby={`q-${item.id}`}>
      <p className="eyebrow">
        Question {num} sur {total} · {part.title}
      </p>
      {part.intro && <p className="mt-2 text-ink-2">{part.intro}</p>}
      {part.docs?.map((d) => (
        <DocView key={d.title} doc={d} />
      ))}
      {item.docs?.map((d) => (
        <DocView key={d.title} doc={d} />
      ))}
      {(copy.penalized ?? []).includes(item.id) && (
        <p className="mt-4 rounded-xl bg-m1/10 px-4 py-2 text-[0.9rem] font-bold text-m1">Page quittée pendant cette question : elle vaut 0 point.</p>
      )}
      <div id={`q-${item.id}`} className="mt-5">
        <ItemView key={item.id} num={num} item={item} value={copy.answers[item.id]} seed={copy.seed} onChange={(v) => onAnswer(item.id, v)} />
      </div>
    </section>
  );
}

function ItemView({ num, item, value, seed, onChange }: { num: number; item: EvalItem; value: EvalAnswer | undefined; seed: number; onChange: (v: EvalAnswer) => void }) {
  const answered = isAnswered(item, value);
  return (
    <article className={cx('card p-5', answered && 'border-p1/40')}>
      <div className="flex items-start gap-3">
        <span className={cx('grid size-8 shrink-0 place-items-center rounded-full text-[0.9rem] font-extrabold', answered ? 'bg-p1 text-white' : 'bg-tag')}>
          {answered ? <Check className="size-4" aria-label="Répondu" /> : num}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">{item.prompt}</p>
          {item.hint && <p className="mt-1 text-[0.88rem] text-ink-3">{item.hint}</p>}
          <div className="mt-3">
            <Field item={item} value={value} seed={seed} onChange={onChange} />
          </div>
        </div>
      </div>
    </article>
  );
}

function OptionButton({ selected, onClick, children, role }: { selected: boolean; onClick: () => void; children: ReactNode; role: 'radio' | 'checkbox' }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={cx(
        'flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left',
        selected ? 'border-ink bg-ink text-paper' : 'border-line-2 bg-white hover:border-ink',
      )}
    >
      <span className={cx('grid size-5 shrink-0 place-items-center border-2', role === 'radio' ? 'rounded-full' : 'rounded-md', selected ? 'border-paper bg-paper text-ink' : 'border-ink-3')}>
        {selected && <Check className="size-3.5" aria-hidden />}
      </span>
      <span>{children}</span>
    </button>
  );
}

function Field({ item, value, seed, onChange }: { item: EvalItem; value: EvalAnswer | undefined; seed: number; onChange: (v: EvalAnswer) => void }) {
  const options = useMemo<EvalOption[]>(() => ('options' in item ? shuffled(item.options, seed, item.id) : []), [item, seed]);

  switch (item.kind) {
    case 'choice':
      return (
        <div role="radiogroup" aria-label={item.prompt} className="flex flex-col gap-2">
          {options.map((o) => (
            <OptionButton key={o.id} role="radio" selected={value === o.id} onClick={() => onChange(o.id)}>
              {o.label}
            </OptionButton>
          ))}
        </div>
      );
    case 'multi': {
      const set = new Set(Array.isArray(value) ? value : []);
      return (
        <div className="flex flex-col gap-2">
          {options.map((o) => (
            <OptionButton
              key={o.id}
              role="checkbox"
              selected={set.has(o.id)}
              onClick={() => {
                const n = new Set(set);
                if (n.has(o.id)) n.delete(o.id);
                else n.add(o.id);
                onChange([...n]);
              }}
            >
              {o.label}
            </OptionButton>
          ))}
        </div>
      );
    }
    case 'grid': {
      const g = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, string>;
      return (
        <div className="flex flex-col gap-2">
          {item.rows.map((r) => (
            <div key={r.id} className="rounded-xl border border-line bg-white p-3">
              <p className="text-[0.95rem]">{r.label}</p>
              <div role="radiogroup" aria-label={r.label} className="mt-2 flex flex-wrap gap-2">
                {item.columns.map((c) => {
                  const on = g[r.id] === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => onChange({ ...g, [r.id]: c.id })}
                      className={cx('min-h-10 rounded-full border px-3.5 text-[0.9rem] font-bold', on ? 'border-ink bg-ink text-paper' : 'border-line-2 bg-paper hover:border-ink')}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case 'number':
      return (
        <label className="inline-flex items-center gap-2">
          <span className="sr-only">Réponse</span>
          <input
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value.slice(0, 20))}
            inputMode="decimal"
            autoComplete="off"
            className="h-12 w-44 rounded-xl border border-line-2 bg-white px-3 text-right font-display text-[1.15rem] font-bold tabular-nums"
            placeholder="…"
          />
          {item.unit && <span className="font-bold text-ink-2">{item.unit}</span>}
        </label>
      );
    case 'text':
      return (
        <textarea
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value.slice(0, 1500))}
          rows={item.lines ?? 4}
          className="w-full rounded-xl border border-line-2 bg-white p-3 leading-relaxed"
          aria-label={item.prompt}
          spellCheck
        />
      );
  }
}

/* ------------------------------------------------------------------ */
/* Copie rendue                                                        */
/* ------------------------------------------------------------------ */

function Done({ def, copy, onNext }: { def: EvalDefinition; copy: Copy; onNext: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <main className="mx-auto max-w-xl px-4 py-12 text-center">
      <CheckCircle2 className="mx-auto size-14 text-p1" aria-hidden />
      <h1 className="mt-4 font-display text-[1.9rem] font-extrabold">Copie rendue</h1>
      <p className="mt-2 text-ink-2">
        Merci {copy.firstName} {copy.lastName}. Ton devoir « {def.title} » a bien été envoyé à ton professeur.
      </p>
      <p className="mt-1 text-ink-3">Tu peux fermer cette page.</p>
      <div className="mt-10">
        {ask ? (
          <p className="flex flex-wrap items-center justify-center gap-3 text-[0.9rem]">
            Préparer cet ordinateur pour un autre élève ?
            <button type="button" onClick={onNext} className="rounded-full bg-ink px-4 py-2 font-bold text-paper">
              Oui
            </button>
            <button type="button" onClick={() => setAsk(false)} className="font-bold underline underline-offset-4">
              Non
            </button>
          </p>
        ) : (
          <button type="button" onClick={() => setAsk(true)} className="text-[0.85rem] text-ink-3 underline underline-offset-4">
            Nouvelle copie sur cet ordinateur
          </button>
        )}
      </div>
    </main>
  );
}

export function EvalNotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-[1.8rem] font-extrabold">Devoir introuvable</h1>
      <p className="mt-2 text-ink-2">Vérifie l’adresse donnée par ton professeur.</p>
    </main>
  );
}
