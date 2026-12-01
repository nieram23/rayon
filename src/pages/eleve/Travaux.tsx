import { BookOpenCheck, Calculator, ClipboardList, FileSpreadsheet, LayoutGrid, Mail, Map, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DataModeTag, EmptyState, UnitTag } from '../../components/ui';
import { getUnit } from '../../content';
import { formatDate } from '../../lib/theme';
import { formatGrade, myProductions } from '../../services/studentProductions';
import { useApp } from '../../state/AppContext';
import { useStudentView } from '../../state/useStudentView';

const FORMS = [
  { icon: ClipboardList, label: 'Bons de commande' },
  { icon: FileSpreadsheet, label: 'Tableaux à compléter' },
  { icon: Map, label: 'Plans annotés' },
  { icon: Calculator, label: 'Calculs commerciaux' },
  { icon: Mail, label: 'Courriels professionnels' },
  { icon: LayoutGrid, label: 'Présentoirs organisés' },
  { icon: PenLine, label: 'Justifications écrites' },
];

export function Travaux() {
  const v = useStudentView();
  useApp(); // relit la liste quand les données changent
  const prods = v.mode === 'demo' ? [] : myProductions();
  const graded = prods.filter((p) => p.status.kind === 'corrigee');
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">Mes travaux</p>
        <h1 className="text-[2rem] font-extrabold sm:text-[2.4rem]">Mes productions</h1>
        <div className="flex flex-wrap items-center gap-3">
          <p className="max-w-2xl text-ink-2">Tout ce que tu réalises dans les annexes des dossiers sera rangé ici, avec la correction ou le retour de ton professeur.</p>
          <DataModeTag mode={v.mode} />
        </div>
      </header>
      {prods.length === 0 ? (
        <EmptyState icon={<BookOpenCheck className="size-6" />} title="Aucune production pour l’instant">
          Tes productions rédigées apparaîtront ici dès que tu les auras enregistrées dans un dossier.
          {v.mode === 'demo' && ' La démonstration ne simule pas de productions côté élève.'}
        </EmptyState>
      ) : (
        <section aria-labelledby="rendues">
          <h2 id="rendues" className="mb-3 text-[1.2rem] font-bold">
            Productions rendues <span className="text-ink-3">· {graded.length} corrigée{graded.length > 1 ? 's' : ''} sur {prods.length}</span>
          </h2>
          <ul className="card divide-y divide-line">
            {prods.map((p) => (
              <li key={p.activityId}>
                <Link to={`/dossiers/${p.unitId}/${p.stepId}`} className="flex flex-col gap-2 p-4 hover:bg-paper sm:flex-row sm:items-center sm:px-5">
                  <UnitTag unit={getUnit(p.unitId)!} />
                  <span className="flex-1">
                    <span className="block text-[0.93rem] font-bold">{p.title}</span>
                    <span className="block text-[0.8rem] text-ink-3">
                      {p.label} · rendue le {formatDate(p.submittedAt)}
                    </span>
                  </span>
                  {p.status.kind === 'corrigee' ? (
                    <span className="rounded-full bg-p1 px-3 py-1 text-[0.85rem] font-bold text-white">{formatGrade(p.status.grade)}/5</span>
                  ) : p.status.kind === 'modifiee' ? (
                    <span className="rounded-full bg-p1-soft px-3 py-1 text-[0.8rem] font-bold text-p1-dark">Modifiée · à corriger</span>
                  ) : (
                    <span className="rounded-full border border-line px-3 py-1 text-[0.8rem] font-bold text-ink-3">À corriger</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="formes">
        <h2 id="formes" className="mb-3 text-[1.2rem] font-bold">
          Les formes de travail prévues
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {FORMS.map((f) => (
            <li key={f.label} className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-card p-4">
              <f.icon className="size-5 text-ink-2" aria-hidden />
              <span className="text-[0.88rem] font-bold leading-snug">{f.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
