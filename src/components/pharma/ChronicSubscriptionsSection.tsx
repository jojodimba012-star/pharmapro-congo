import { useState, useMemo, FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { ChronicSubscription } from '../../types';
import { PhClient } from '../../typesPharma';
import { formatDateFR, formatFCFA } from '../../lib/format';

interface ChronicSubscriptionsSectionProps {
  subscriptions: ChronicSubscription[];
  clients: PhClient[];
  onAddSubscription: (payload: {
    clientId: string;
    disease: 'Tension' | 'Diabète' | 'Asthme' | 'Autre';
    packType: 'tension' | 'diabete' | 'asthme';
    renewalDay: number;
  }) => void;
  onTogglePrepared: (subId: string) => void;
}

export function ChronicSubscriptionsSection({
  subscriptions,
  clients,
  onAddSubscription,
  onTogglePrepared,
}: ChronicSubscriptionsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id ?? '');
  const [disease, setDisease] = useState<'Tension' | 'Diabète' | 'Asthme' | 'Autre'>('Tension');
  const [packType, setPackType] = useState<'tension' | 'diabete' | 'asthme'>('tension');
  const [renewalDay, setRenewalDay] = useState(5);

  const effectiveClientId = selectedClientId || clients[0]?.id || '';

  const activeCount = subscriptions.filter((s) => s.status === 'actif').length;
  const totalRevenue = subscriptions.reduce((sum, s) => sum + s.monthlyPrice, 0);
  const packsToPrepare = subscriptions.filter((s) => !s.preparedThisMonth).length;

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveClientId) return;
    onAddSubscription({
      clientId: effectiveClientId,
      disease,
      packType,
      renewalDay: Number(renewalDay) || 5,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            Abonnements Malades Chroniques
          </h2>
          <p className="text-sm text-muted mt-1">
            Gérez les packs mensuels (Tension, Diabète, Asthme) et les rappels patients.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="gold-btn btn-focus px-5 py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          + Nouvel Abonnement
        </button>
      </div>

      {/* KPIs du mois */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
            Revenus Abonnements ce mois
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7] mt-2">
            {formatFCFA(totalRevenue)}
          </div>
        </div>

        <div className="bg-card border border-line rounded-2xl p-5">
          <div className="text-xs font-medium text-muted">Abonnés actifs</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-title mt-2">
            {activeCount} patient{activeCount > 1 ? 's' : ''}
          </div>
        </div>

        <div className="bg-subtle border border-line rounded-2xl p-5">
          <div className="text-xs font-medium text-muted">Packs à préparer</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#D97706] mt-2">
            {packsToPrepare} pack{packsToPrepare > 1 ? 's' : ''} en attente
          </div>
        </div>
      </div>

      {/* Alerte 1er du mois */}
      <div className="p-4 rounded-2xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-sm font-semibold flex items-center gap-3">
        <Calendar className="w-5 h-5 shrink-0" />
        <span>
          Abonnements à préparer ce mois : <strong className="font-bold">{packsToPrepare} packs à préparer</strong> pour vos patients chroniques.
        </span>
      </div>

      {/* Liste des abonnements */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subscriptions.map((sub) => (
          <div
            key={sub.id}
            className="bg-card border border-line rounded-2xl p-5 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-title">{sub.clientName}</h3>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    sub.status === 'actif'
                      ? 'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]'
                      : 'bg-[#FDECEC] text-[#B42318] dark:text-[#FCA5A5]'
                  }`}
                >
                  {sub.status === 'actif' ? 'Actif' : 'À renouveler'}
                </span>
              </div>

              <div className="text-xs text-muted space-y-1">
                <div className="font-semibold text-title">{sub.packName}</div>
                <div>Maladie : <strong className="text-body">{sub.disease}</strong></div>
                <div className="font-mono">Début : {formatDateFR(sub.startDate)}</div>
                <div className="font-mono">Renouvellement : chaque {sub.renewalDay} du mois</div>
              </div>

              <div className="font-mono tabular-nums text-lg font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                {formatFCFA(sub.monthlyPrice)} / mois
              </div>
            </div>

            <div className="pt-3 border-t border-line flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onTogglePrepared(sub.id)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  sub.preparedThisMonth
                    ? 'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] border border-emerald-brand-border'
                    : 'bg-subtle text-body border border-line hover:border-[#0E7A4D]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {sub.preparedThisMonth ? 'Pack préparé ✓' : 'Préparer Pack'}
              </button>

              <a
                href={`https://wa.me/${sub.clientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Bonjour ${sub.clientName}, votre ${sub.packName} du mois est prêt, passez à la pharmacie PharmaPro. Montant : ${formatFCFA(
                    sub.monthlyPrice
                  )}.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl gold-btn text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Rappel WhatsApp
              </a>
            </div>
          </div>
        ))}
      </div>

      {subscriptions.length === 0 && (
        <div className="bg-card border border-line rounded-2xl p-10 text-center text-muted">
          Aucun abonnement malade chronique actif.
        </div>
      )}

      {/* Modal Nouvel Abonnement */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-card text-body rounded-2xl border border-line w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-title">Nouvel Abonnement Chronique</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Choisir le client
              </label>
              <select
                value={effectiveClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Maladie / Suivi
              </label>
              <select
                value={disease}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setDisease(val);
                  if (val === 'Tension') setPackType('tension');
                  else if (val === 'Diabète') setPackType('diabete');
                  else setPackType('asthme');
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              >
                <option value="Tension">Tension</option>
                <option value="Diabète">Diabète</option>
                <option value="Asthme">Asthme</option>
                <option value="Autre">Autre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Pack choisi
              </label>
              <select
                value={packType}
                onChange={(e) => setPackType(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              >
                <option value="tension">
                  Pack Tension : 15.000 FCFA / mois (Médicaments + Contrôle tension gratuit)
                </option>
                <option value="diabete">
                  Pack Diabète : 20.000 FCFA / mois (Médicaments + Contrôle glycémie gratuit)
                </option>
                <option value="asthme">
                  Pack Asthme : 12.000 FCFA / mois (Inhalateur + Suivi)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Jour de renouvellement (ex: 5 du mois)
              </label>
              <input
                type="number"
                min="1"
                max="28"
                value={renewalDay}
                onChange={(e) => setRenewalDay(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm font-mono focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-line text-xs font-semibold text-muted hover:bg-subtle cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="gold-btn px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                Créer l’abonnement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
