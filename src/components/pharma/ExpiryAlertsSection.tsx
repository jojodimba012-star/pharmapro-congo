import { useMemo, useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, Clock } from 'lucide-react';
import { Medicine } from '../../types';
import {
  ExpiryLevel,
  formatDateFR,
  formatFCFA,
  getExpiryStatus,
} from '../../lib/format';

interface ExpiryAlertsSectionProps {
  medicines: Medicine[];
  canRemoveExpired: boolean;
  canSeeValue: boolean;
  onQuickRemoveExpired: (id: string) => void;
}

export function ExpiryAlertsSection({
  medicines,
  canRemoveExpired,
  canSeeValue,
  onQuickRemoveExpired,
}: ExpiryAlertsSectionProps) {
  const [filter, setFilter] = useState<'tous' | ExpiryLevel>('tous');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const enriched = useMemo(() => {
    return medicines
      .map((med) => ({ med, status: getExpiryStatus(med.expirationDate) }))
      .sort((a, b) => {
        if (a.status.priority !== b.status.priority) {
          return a.status.priority - b.status.priority;
        }
        return a.status.daysLeft - b.status.daysLeft;
      });
  }, [medicines]);

  const counts = useMemo(() => {
    return enriched.reduce(
      (acc, item) => {
        acc[item.status.level] += 1;
        return acc;
      },
      { perime: 0, rouge: 0, orange: 0, vert: 0 }
    );
  }, [enriched]);

  const lessThan30Count = counts.perime + counts.rouge;

  const visible = enriched.filter((item) =>
    filter === 'tous' ? true : item.status.level === filter
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-title tracking-tight">
          Alertes Péremption
        </h2>
        <p className="text-sm text-muted mt-1">
          Liste classée automatiquement par ordre d’urgence pour éviter toute perte.
        </p>
      </div>

      {/* Compteur principal exigé */}
      <div
        className={`rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          lessThan30Count > 0
            ? 'bg-[#FDECEC] dark:bg-[#3A1414] border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5]'
            : 'bg-emerald-brand-soft border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7]'
        }`}
      >
        <div className="flex items-center gap-3">
          {lessThan30Count > 0 ? (
            <AlertTriangle className="w-6 h-6 shrink-0" />
          ) : (
            <CheckCircle2 className="w-6 h-6 shrink-0" />
          )}
          <div>
            <div className="font-bold text-lg tabular-nums">
              {lessThan30Count} médicament{lessThan30Count > 1 ? 's' : ''} expire
              {lessThan30Count > 1 ? 'nt' : ''} dans moins de 30 jours
            </div>
            <div className="text-sm opacity-90">
              Dont {counts.perime} déjà périmé{counts.perime > 1 ? 's' : ''} et{' '}
              {counts.rouge} urgent{counts.rouge > 1 ? 's' : ''} (1 à 29 jours restants).
            </div>
          </div>
        </div>
      </div>

      {/* Filtres interactifs 4 niveaux */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        <button
          onClick={() => setFilter('tous')}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            filter === 'tous'
              ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
              : 'bg-card border-line text-title hover:bg-subtle'
          }`}
        >
          <div className="text-xs opacity-80">Tous</div>
          <div className="font-mono tabular-nums text-xl font-bold mt-0.5">
            {enriched.length}
          </div>
        </button>

        <button
          onClick={() => setFilter('perime')}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            filter === 'perime'
              ? 'bg-[#1F2421] dark:bg-[#4B5563] text-white border-[#1F2421] dark:border-[#6B7280]'
              : 'bg-card border-line text-body hover:bg-subtle'
          }`}
        >
          <div className="text-xs opacity-80">Noir / Gris · Périmé</div>
          <div className="font-mono tabular-nums text-xl font-bold mt-0.5">
            {counts.perime}
          </div>
        </button>

        <button
          onClick={() => setFilter('rouge')}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            filter === 'rouge'
              ? 'bg-[#B42318] text-white border-[#B42318]'
              : 'bg-card border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#3A1414]'
          }`}
        >
          <div className="text-xs opacity-80">Rouge · &lt; 30 jours</div>
          <div className="font-mono tabular-nums text-xl font-bold mt-0.5">
            {counts.rouge}
          </div>
        </button>

        <button
          onClick={() => setFilter('orange')}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            filter === 'orange'
              ? 'bg-[#D97706] text-white border-[#D97706]'
              : 'bg-card border-[#F7D7A8] dark:border-[#92400E] text-[#B54708] dark:text-[#FCD34D] hover:bg-[#FEF3E2] dark:hover:bg-[#3B260A]'
          }`}
        >
          <div className="text-xs opacity-80">Orange · 30 à 90 j</div>
          <div className="font-mono tabular-nums text-xl font-bold mt-0.5">
            {counts.orange}
          </div>
        </button>

        <button
          onClick={() => setFilter('vert')}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer col-span-2 lg:col-span-1 ${
            filter === 'vert'
              ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
              : 'bg-card border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft'
          }`}
        >
          <div className="text-xs opacity-80">Vert · &gt; 90 jours</div>
          <div className="font-mono tabular-nums text-xl font-bold mt-0.5">
            {counts.vert}
          </div>
        </button>
      </div>

      {/* Liste classée par urgence */}
      {visible.length === 0 ? (
        <div className="bg-card border border-line rounded-2xl p-8 text-center text-sm text-muted">
          Aucun médicament dans cette catégorie de péremption.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(({ med, status }) => {
            const valueAtRisk = med.quantity * med.sellingPrice;
            return (
              <div
                key={med.id}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${status.bgClass} ${status.borderClass} ${status.textClass}`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {status.level === 'perime' ? (
                      <Ban className="w-4 h-4 shrink-0" />
                    ) : status.level === 'rouge' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : status.level === 'orange' ? (
                      <Clock className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{status.label}</span>
                  </div>
                  <div className="text-lg font-bold">{med.name}</div>
                  <div className="text-xs opacity-90">
                    {med.category} · {med.supplier} · Stock :{' '}
                    <span className="font-mono tabular-nums font-semibold">
                      {med.quantity} unités
                    </span>
                    {canSeeValue && (
                      <>
                        {' '}
                        · Valeur :{' '}
                        <span className="font-mono tabular-nums font-semibold">
                          {formatFCFA(valueAtRisk)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="font-mono tabular-nums text-sm font-bold">
                    Exp. : {formatDateFR(med.expirationDate)}
                  </div>
                  <div className="text-xs font-semibold opacity-90 tabular-nums">
                    {status.daysLeft <= 0
                      ? `Dépassé de ${Math.abs(status.daysLeft)} jour${Math.abs(status.daysLeft) > 1 ? 's' : ''}`
                      : `Dans ${status.daysLeft} jour${status.daysLeft > 1 ? 's' : ''}`}
                  </div>
                  {canRemoveExpired && status.level === 'perime' && (
                    confirmId === med.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            onQuickRemoveExpired(med.id);
                            setConfirmId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#B42318] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirmer retrait
                        </button>
                        <button
                          onClick={() => setConfirmId(null)}
                          className="px-3 py-1.5 rounded-lg bg-white/15 text-white text-xs font-semibold cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmId(med.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#111111] text-xs font-bold hover:bg-[#C49F28] cursor-pointer"
                      >
                        Retirer du stock
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
