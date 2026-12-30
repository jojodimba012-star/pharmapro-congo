import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crown,
  Plus,
  Shuffle,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PAYMENT_METHOD_LABELS, PaymentMethod } from '../../types';
import { HealthTontine } from '../../typesPharma';
import { formatFCFA } from '../../lib/format';

interface TontineSectionProps {
  tontines: HealthTontine[];
  onCreateTontine: (payload: {
    name: string;
    monthlyAmount: number;
    maxMembers: number;
  }) => void;
  onAddTontineMember: (
    tontineId: string,
    payload: { name: string; phone: string }
  ) => void;
  onPayTontineContribution: (
    tontineId: string,
    memberId: string,
    method: PaymentMethod
  ) => void;
  onPickMonthlyWinner: (tontineId: string, memberId?: string) => void;
  onSetNextMonthWinner: (tontineId: string, memberId: string) => void;
}

export function TontineSection({
  tontines,
  onCreateTontine,
  onAddTontineMember,
  onPayTontineContribution,
  onPickMonthlyWinner,
  onSetNextMonthWinner,
}: TontineSectionProps) {
  const [selectedTontineId, setSelectedTontineId] = useState<string>(
    tontines[0]?.id ?? ''
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('5000');
  const [newMaxMembers, setNewMaxMembers] = useState('10');

  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  const activeTontine =
    tontines.find((t) => t.id === selectedTontineId) ?? tontines[0] ?? null;

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateTontine({
      name: newName.trim(),
      monthlyAmount: Math.max(500, Number(newAmount) || 5000),
      maxMembers: Math.max(2, Number(newMaxMembers) || 10),
    });
    setNewName('');
    setCreateOpen(false);
  };

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    if (!activeTontine || !memberName.trim()) return;
    onAddTontineMember(activeTontine.id, {
      name: memberName.trim(),
      phone: memberPhone.trim() || '+242 06 000 00 00',
    });
    setMemberName('');
    setMemberPhone('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            💰 Tontine Santé — 100% Congo
          </h2>
          <p className="text-sm text-muted mt-1">
            Créez des tontines santé entre mamans et patients : chaque mois, un
            membre gagne le pot pour acheter ses médicaments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen((prev) => !prev)}
          className="gold-btn btn-focus px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Créer une Tontine
        </button>
      </div>

      {createOpen && (
        <form
          onSubmit={handleCreate}
          className="bg-card border-2 border-[#D4AF37] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-title">
              Nouvelle Tontine Santé
            </h3>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="p-1 text-muted hover:text-title cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Nom de la tontine
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Tontine Mamans Moungali"
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Cotisation / mois (FCFA)
              </label>
              <input
                type="number"
                min={500}
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Nombre de membres
              </label>
              <input
                type="number"
                min={2}
                max={50}
                required
                value={newMaxMembers}
                onChange={(e) => setNewMaxMembers(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm font-mono font-bold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="emerald-btn px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            Créer cette tontine
          </button>
        </form>
      )}

      {/* Sélecteur si plusieurs tontines */}
      {tontines.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tontines.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTontineId(t.id)}
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeTontine?.id === t.id
                  ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                  : 'bg-card text-title border-line hover:border-[#0E7A4D]'
              }`}
            >
              {t.name} · {formatFCFA(t.monthlyAmount)}/mois
            </button>
          ))}
        </div>
      )}

      {activeTontine ? (
        <div className="space-y-5">
          {/* Écran de victoire du mois */}
          <div className="rounded-2xl p-6 bg-gradient-to-r from-[#0E7A4D] to-[#0A5E3B] text-white border-2 border-[#D4AF37] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15] uppercase tracking-wider">
                <Crown className="w-4 h-4" />
                <span>
                  {activeTontine.name} · {activeTontine.maxMembers} membres ×{' '}
                  {formatFCFA(activeTontine.monthlyAmount)}
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-display font-extrabold">
                Tour de {activeTontine.currentWinnerName} ce mois-ci ! Elle
                reçoit {formatFCFA(activeTontine.currentPotAmount)} - Félicitations 🎉
              </div>
              <div className="text-xs text-white/85">
                Montant disponible en pharmacie pour acheter ses médicaments et
                packs santé.
              </div>
            </div>

            <button
              type="button"
              onClick={() => onPickMonthlyWinner(activeTontine.id)}
              className="gold-btn px-4 py-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-4 h-4" />
              Tirer gagnant du mois
            </button>
          </div>

          {/* Ajouter un membre */}
          <form
            onSubmit={handleAddMember}
            className="bg-subtle border border-line rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-title shrink-0">
              <UserPlus className="w-4 h-4 text-[#0E7A4D]" />
              <span>Ajouter membre :</span>
            </div>
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Nom du membre (ex: Maman Solange)"
              className="flex-1 px-3 py-2 rounded-xl border border-line text-xs"
            />
            <input
              type="tel"
              value={memberPhone}
              onChange={(e) => setMemberPhone(e.target.value)}
              placeholder="Téléphone (+242 06 ...)"
              className="sm:w-44 px-3 py-2 rounded-xl border border-line text-xs font-mono"
            />
            <button
              type="submit"
              className="emerald-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              + Ajouter
            </button>
          </form>

          {/* Tableau des membres */}
          <div className="bg-card border border-line rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-title flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0E7A4D]" />
                <span>
                  Tableau des cotisations ({activeTontine.members.length} /{' '}
                  {activeTontine.maxMembers} membres)
                </span>
              </h3>
              <span className="text-xs font-mono font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                Payé ce mois :{' '}
                {activeTontine.members.filter((m) => m.paidThisMonth).length} /{' '}
                {activeTontine.members.length}
              </span>
            </div>

            {activeTontine.members.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted">
                Ajoutez des membres à cette tontine pour démarrer les paiements.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-subtle text-xs text-muted border-b border-line">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Membre</th>
                      <th className="text-left px-4 py-3 font-semibold">
                        Cotisation ({formatFCFA(activeTontine.monthlyAmount)})
                      </th>
                      <th className="text-left px-4 py-3 font-semibold">
                        Tour / Gain
                      </th>
                      <th className="text-right px-4 py-3 font-semibold">
                        Actions paiement & tour
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {activeTontine.members.map((member) => (
                      <tr key={member.id} className="hover:bg-subtle">
                        <td className="px-4 py-3">
                          <div className="font-bold text-title">{member.name}</div>
                          <div className="text-[11px] font-mono text-muted">
                            {member.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {member.paidThisMonth ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Payé ({member.paymentMethod ? PAYMENT_METHOD_LABELS[member.paymentMethod] : 'OK'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FDECEC] dark:bg-[#3A1414] text-[#B42318] dark:text-[#FCA5A5] text-xs font-bold">
                              N&apos;a pas encore payé
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {member.alreadyWon ? (
                            <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] dark:bg-[#3D2C13] text-[#92400E] dark:text-[#FCD34D] text-xs font-bold">
                              Déjà gagné ({member.wonMonthLabel || 'Oui'})
                            </span>
                          ) : member.isNextMonthWinner ? (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-brand-soft border border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold">
                              ⭐ Gagne le mois prochain
                            </span>
                          ) : (
                            <span className="text-xs text-muted">En attente de tour</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {!member.paidThisMonth && (
                              <>
                                {(
                                  [
                                    { id: 'mtn_momo', label: 'MTN MoMo' },
                                    { id: 'airtel_money', label: 'Airtel' },
                                    { id: 'especes', label: 'Espèces' },
                                  ] as { id: PaymentMethod; label: string }[]
                                ).map((pm) => (
                                  <button
                                    key={pm.id}
                                    type="button"
                                    onClick={() =>
                                      onPayTontineContribution(
                                        activeTontine.id,
                                        member.id,
                                        pm.id
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-lg emerald-btn text-[11px] font-bold cursor-pointer"
                                  >
                                    Payer {pm.label}
                                  </button>
                                ))}
                              </>
                            )}
                            {!member.alreadyWon && !member.isNextMonthWinner && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSetNextMonthWinner(activeTontine.id, member.id)
                                }
                                className="px-2.5 py-1 rounded-lg border border-line bg-subtle text-[11px] font-bold text-title hover:border-[#D4AF37] cursor-pointer"
                              >
                                Désigner mois prochain
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface TontineClientModalProps {
  open: boolean;
  onClose: () => void;
  tontines: HealthTontine[];
  onPayTontineContribution: (
    tontineId: string,
    memberId: string,
    method: PaymentMethod
  ) => void;
}

export function TontineClientModal({
  open,
  onClose,
  tontines,
  onPayTontineContribution,
}: TontineClientModalProps) {
  if (!open) return null;
  const first = tontines[0] ?? null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Coins className="w-5 h-5 text-[#FACC15]" />
            <span>💰 Tontine Santé — 100% Congo</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6 space-y-4 max-h-[84vh] overflow-y-auto">
          {first ? (
            <>
              <div className="rounded-2xl p-5 bg-gradient-to-r from-[#0E7A4D] to-[#0A5E3B] text-white border-2 border-[#D4AF37]">
                <div className="text-xs font-bold text-[#FACC15] uppercase">
                  {first.name} · {first.maxMembers} membres ·{' '}
                  {formatFCFA(first.monthlyAmount)} / mois
                </div>
                <div className="text-lg sm:text-xl font-bold mt-1">
                  Tour de {first.currentWinnerName} ce mois-ci ! Elle reçoit{' '}
                  {formatFCFA(first.currentPotAmount)} - Félicitations 🎉
                </div>
              </div>

              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                {first.members.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 bg-card flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-title">{m.name}</div>
                      <div className="text-muted">
                        {m.alreadyWon
                          ? `A déjà gagné (${m.wonMonthLabel || 'Oui'})`
                          : m.isNextMonthWinner
                            ? '⭐ Gagne le mois prochain'
                            : 'En attente de tour'}
                      </div>
                    </div>
                    {m.paidThisMonth ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] font-bold">
                        Payé ✓
                      </span>
                    ) : (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onPayTontineContribution(first.id, m.id, 'mtn_momo')
                          }
                          className="gold-btn px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                        >
                          Payer MoMo
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onPayTontineContribution(first.id, m.id, 'airtel_money')
                          }
                          className="emerald-btn px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                        >
                          Airtel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted text-center">
              Aucune tontine active pour le moment.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
