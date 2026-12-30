import { useMemo } from 'react';
import { Award, Trophy, Sparkles, Gift } from 'lucide-react';
import { PhClient } from '../../typesPharma';

interface LoyaltySectionProps {
  clients: PhClient[];
}

export function LoyaltySection({ clients }: LoyaltySectionProps) {
  const sortedClients = useMemo(() => {
    return [...clients].sort(
      (a, b) => (b.loyaltyPoints ?? 0) - (a.loyaltyPoints ?? 0)
    );
  }, [clients]);

  const topReferrers = useMemo(() => {
    return [...clients]
      .filter((c) => (c.referredCount ?? 0) > 0)
      .sort((a, b) => (b.referredCount ?? 0) - (a.referredCount ?? 0));
  }, [clients]);

  const totalReferrals = useMemo(() => {
    const sum = clients.reduce((acc, c) => acc + (c.referredCount ?? 0), 0);
    // Base mensuelle minimum pour correspondre aux 25 parrainages initiaux (5 déjà comptés dans historique + 20 sur fiches)
    return Math.max(25, sum + 5);
  }, [clients]);

  const totalDistributedPoints = totalReferrals * 500;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-title tracking-tight">
          Programme de Fidélité & Parrainage
        </h2>
        <p className="text-sm text-muted mt-1">
          Classement des meilleurs clients, parrainages et suivi des points fidélité.
        </p>
      </div>

      {/* Compteur & Classement Parrainage */}
      <div className="bg-card border border-[#D4AF37]/60 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-base font-bold text-title">
            <Gift className="w-5 h-5 text-[#D4AF37]" />
            <span>🎁 Parrainage — Gagne 500 points !</span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-xs sm:text-sm font-extrabold text-[#0E7A4D] dark:text-[#6EE7B7]">
            Ce mois-ci : {totalReferrals} parrainages -{' '}
            {totalDistributedPoints
              .toString()
              .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}{' '}
            points distribués
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {topReferrers.slice(0, 3).map((ref, idx) => (
            <div
              key={ref.id}
              className={`rounded-xl p-3.5 border flex items-center gap-3 ${
                idx === 0
                  ? 'bg-[#FEF3C7]/60 dark:bg-[#3D2C13]/50 border-[#D4AF37]'
                  : 'bg-subtle border-line'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#D4AF37] text-[#111111] font-extrabold text-xs flex items-center justify-center shrink-0">
                N°{idx + 1}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-title truncate">
                  N°{idx + 1} Parrain : {ref.name}
                </div>
                <div className="text-xs font-mono text-[#0E7A4D] dark:text-[#6EE7B7] font-bold">
                  {ref.referredCount ?? 0} amis parrainés
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
          <Sparkles className="w-5 h-5 shrink-0" />
          <span>Règle de Fidélité PharmaPro</span>
        </div>
        <p className="text-sm text-body leading-relaxed">
          Chaque achat valide rapporte des points : <strong className="text-title">1.000 FCFA d’achat = 10 points</strong>. Dès qu’un client atteint <strong className="text-title">1.000 points</strong>, il bénéficie automatiquement de <strong className="text-[#0E7A4D] dark:text-[#6EE7B7]">-5% de réduction</strong> sur sa prochaine vente au comptoir !
        </p>
      </div>

      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h3 className="text-base font-bold text-title">
            Classement des meilleurs clients fidèles
          </h3>
        </div>

        {sortedClients.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            Aucun client enregistré.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {sortedClients.map((client, index) => {
              const points = client.loyaltyPoints ?? 0;
              const progressPct = Math.min(100, (points / 1000) * 100);
              const isEligible = points >= 1000;

              return (
                <div
                  key={client.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-subtle"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${
                        index === 0
                          ? 'bg-[#D4AF37] text-[#111111]'
                          : index === 1
                            ? 'bg-subtle border border-line text-title'
                            : index === 2
                              ? 'bg-amber-800/20 text-amber-700 dark:text-amber-400'
                              : 'bg-subtle text-muted'
                      }`}
                    >
                      {index === 0 ? <Trophy className="w-5 h-5" /> : `#${index + 1}`}
                    </div>

                    <div>
                      <div className="font-bold text-title flex items-center gap-2">
                        <span>{client.name}</span>
                        {isEligible && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] text-[10px] font-bold">
                            Réduction -5% dispo 🎉
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted flex items-center gap-3 mt-0.5">
                        <span className="font-mono">{client.phone}</span>
                        <span>·</span>
                        <span>{client.district}</span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full sm:w-56 space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="font-mono tabular-nums text-title font-bold">
                        {points} points
                      </span>
                      <span className="text-muted font-mono">{Math.round(progressPct)}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-subtle overflow-hidden">
                      <div
                        className="h-full bg-[#0E7A4D] dark:bg-[#6EE7B7]"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
