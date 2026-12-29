import { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { ActivityLog, ROLE_SHORT_LABELS, TeamMember } from '../../types';
import { formatDateTimeFR } from '../../lib/format';

interface ActivityLogSectionProps {
  logs: ActivityLog[];
  members: TeamMember[];
}

const KIND_LABELS: Record<ActivityLog['kind'], string> = {
  vente: 'Vente',
  stock: 'Stock',
  inventaire: 'Inventaire',
  equipe: 'Équipe',
  abonnement: 'Abonnement',
};

const KIND_COLORS: Record<ActivityLog['kind'], string> = {
  vente: 'text-[#0E7A4D] dark:text-[#6EE7B7]',
  stock: 'text-[#1E3A8A] dark:text-[#93C5FD]',
  inventaire: 'text-[#B54708] dark:text-[#FCD34D]',
  equipe: 'text-[#7C3AED] dark:text-[#C4B5FD]',
  abonnement: 'text-[#B45309] dark:text-[#FACC15]',
};

export function ActivityLogSection({ logs, members }: ActivityLogSectionProps) {
  const [kindFilter, setKindFilter] = useState<'tous' | ActivityLog['kind']>('tous');
  const [actorFilter, setActorFilter] = useState<string>('tous');

  const filtered = useMemo(() => {
    return [...logs]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .filter((log) => {
        if (kindFilter !== 'tous' && log.kind !== kindFilter) return false;
        if (actorFilter !== 'tous' && log.actorId !== actorFilter) return false;
        return true;
      });
  }, [logs, kindFilter, actorFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-title tracking-tight">
          Journal d’activité
        </h2>
        <p className="text-sm text-muted mt-1">
          Historique complet de toutes les actions de l’équipe (visible uniquement
          par le Propriétaire).
        </p>
      </div>

      <div className="bg-card border border-line rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <select
          aria-label="Filtrer par type d’action"
          value={kindFilter}
          onChange={(e) =>
            setKindFilter(e.target.value as 'tous' | ActivityLog['kind'])
          }
          className="px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
        >
          <option value="tous">Toutes les actions</option>
          <option value="vente">Ventes</option>
          <option value="stock">Stocks</option>
          <option value="inventaire">Inventaires</option>
          <option value="equipe">Équipe</option>
          <option value="abonnement">Abonnements</option>
        </select>

        <select
          aria-label="Filtrer par employé"
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
        >
          <option value="tous">Tous les employés</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({ROLE_SHORT_LABELS[m.role]})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2 text-sm font-bold text-title">
          <History className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7]" />
          <span>{filtered.length} action{filtered.length > 1 ? 's' : ''}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            Aucune activité enregistrée pour ce filtre.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {filtered.map((log) => (
              <li
                key={log.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-subtle"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-title">
                    {log.action}
                  </div>
                  <div className="text-xs text-muted mt-0.5 flex flex-wrap items-center gap-2">
                    <span className={`font-bold ${KIND_COLORS[log.kind]}`}>
                      {KIND_LABELS[log.kind]}
                    </span>
                    <span>·</span>
                    <span>{ROLE_SHORT_LABELS[log.actorRole]}</span>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted whitespace-nowrap shrink-0">
                  {formatDateTimeFR(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
