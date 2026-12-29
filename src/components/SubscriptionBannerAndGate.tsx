import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import {
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  PaymentRecord,
  PharmacyAccount,
  PHARMAPRO_PLANS,
  PlanOption,
  SubscriptionPlan,
  SubscriptionRequest,
} from '../types';
import {
  computeAccountAccess,
  formatDateFR,
  formatDateTimeFR,
  formatFCFA,
  getPlanTypeLabel,
} from '../lib/format';

interface RenewalModalProps {
  open: boolean;
  account: PharmacyAccount;
  initialPlan?: SubscriptionPlan;
  onClose: () => void;
  onSubmitRenewal: (payload: {
    accountId: string;
    pharmacyName: string;
    requestedPlan: SubscriptionPlan;
    paymentMethod: PaymentMethod;
  }) => void;
}

export function RenewalRequestModal({
  open,
  account,
  initialPlan = 'mensuel',
  onClose,
  onSubmitRenewal,
}: RenewalModalProps) {
  const [pharmacyName, setPharmacyName] = useState(account.name);
  const [requestedPlan, setRequestedPlan] = useState<SubscriptionPlan>(initialPlan);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mtn_momo');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitRenewal({
      accountId: account.id,
      pharmacyName: pharmacyName.trim() || account.name,
      requestedPlan,
      paymentMethod,
    });
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-md max-h-[92vh] overflow-y-auto p-6">
        {submitted ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-brand-soft flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-[#0E7A4D] dark:text-[#6EE7B7]" />
            </div>
            <h3 className="text-xl font-bold text-title">
              Demande de réabonnement envoyée
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Votre demande a été transmise au Super Admin. Il validera votre
              réabonnement après confirmation du paiement en FCFA.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="w-full gold-btn py-3 rounded-xl text-sm font-bold cursor-pointer"
            >
              Fermer
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="text-lg font-bold text-title">
                  Demander un réabonnement
                </h3>
                <p className="text-xs text-muted mt-1">
                  Le Super Admin validera votre réabonnement après réception du
                  paiement.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Fermer"
                className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Nom de la pharmacie
                </label>
                <input
                  type="text"
                  value={pharmacyName}
                  onChange={(e) => setPharmacyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Mois / Formule demandé(e)
                </label>
                <select
                  value={requestedPlan}
                  onChange={(e) =>
                    setRequestedPlan(e.target.value as SubscriptionPlan)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                >
                  {PHARMAPRO_PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.typeName}) — {formatFCFA(p.price)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1.5">
                  Moyen de paiement
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      { id: 'mtn_momo', label: 'Mobile Money (MTN MoMo)' },
                      { id: 'airtel_money', label: 'Mobile Money (Airtel Money)' },
                      { id: 'especes', label: 'Espèces' },
                    ] as { id: PaymentMethod; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`px-4 py-3 rounded-xl border text-left text-sm font-semibold transition-colors cursor-pointer ${
                        paymentMethod === m.id
                          ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                          : 'bg-subtle text-body border-line hover:border-[#0E7A4D]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="sm:w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="sm:w-2/3 py-3 px-4 rounded-xl gold-btn btn-focus text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Envoyer la demande
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

interface TrialBannerProps {
  account: PharmacyAccount;
  onRequestRenewal: () => void;
}

export function SubscriptionTopBanner({ account, onRequestRenewal }: TrialBannerProps) {
  const access = computeAccountAccess(account);

  if (
    access.state === 'en_attente_installation' ||
    access.state === 'en_cours_installation' ||
    access.state === 'bloque'
  ) {
    return null;
  }

  if (access.state === 'abonnement_actif') {
    const closeToEnd = access.daysLeft <= 7;
    return (
      <div
        className={`relative z-20 border-b px-4 sm:px-6 py-2.5 ${
          closeToEnd
            ? 'bg-[#D97706] border-[#B45309] text-white'
            : 'bg-emerald-brand-soft border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7]'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2 font-medium">
            {closeToEnd ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>
              Statut : <strong>Actif</strong> · Abonnement{' '}
              <strong>{getPlanTypeLabel(account.subscriptionPlan)}</strong> · Date de fin :{' '}
              <strong className="font-mono tabular-nums">
                {formatDateFR(account.subscriptionEndDate)}
              </strong>
              {closeToEnd ? ` (${access.daysLeft} j restant${access.daysLeft > 1 ? 's' : ''})` : ''}
            </span>
          </div>
          <button
            onClick={onRequestRenewal}
            className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              closeToEnd
                ? 'bg-[#111111] text-[#FACC15] hover:bg-[#222222]'
                : 'underline underline-offset-2 hover:opacity-80'
            }`}
          >
            Demander un réabonnement
          </button>
        </div>
      </div>
    );
  }

  if (access.state === 'essai_ok') {
    return (
      <div className="relative z-20 bg-[#0E7A4D] text-white px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <Clock className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">{access.bannerMessage}</span>
          </div>
          <button
            onClick={onRequestRenewal}
            className="px-3 py-1 rounded-lg bg-[#D4AF37] text-[#111111] text-xs font-bold hover:bg-[#C49F28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Demander un réabonnement
          </button>
        </div>
      </div>
    );
  }

  if (access.state === 'essai_urgent') {
    return (
      <div className="relative z-20 bg-[#D97706] text-white px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">{access.bannerMessage}</span>
          </div>
          <button
            onClick={onRequestRenewal}
            className="px-3 py-1 rounded-lg bg-[#111111] text-[#FACC15] text-xs font-bold hover:bg-[#222222] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Demander un réabonnement
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-20 bg-[#B42318] text-white px-4 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <span className="flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          Essai terminé — Envoyez une demande de réabonnement au Super Admin.
        </span>
        <button
          onClick={onRequestRenewal}
          className="px-3 py-1 rounded-lg bg-[#FACC15] text-[#111111] text-xs font-bold cursor-pointer"
        >
          Demander un réabonnement
        </button>
      </div>
    </div>
  );
}

interface PendingInstallationScreenProps {
  account: PharmacyAccount;
}

export function PendingInstallationScreen({
  account,
}: PendingInstallationScreenProps) {
  return (
    <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-card border border-line rounded-2xl p-6 sm:p-10 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-brand-soft flex items-center justify-center mb-5">
          <Lock className="w-7 h-7 text-[#0E7A4D] dark:text-[#6EE7B7]" />
        </div>

        <p className="text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5] mb-2">
          Installation : Non Payée
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-title mb-3">
          En attente de paiement installation
        </h2>
        <p className="text-muted text-base leading-relaxed max-w-lg mx-auto mb-8">
          La pharmacie <strong className="text-title">{account.name}</strong> ({account.district},{' '}
          {account.city}) est enregistrée. Votre essai gratuit de 14 jours
          démarrera automatiquement dès que le Super Admin aura validé le paiement
          d’installation.
        </p>

        <div className="bg-subtle border border-line rounded-xl p-5 text-left mb-8">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-line">
            <span className="text-sm text-muted">
              Installation{' '}
              {account.size === 'grande'
                ? 'Grande pharmacie'
                : 'Petite pharmacie / Dépôt'}
            </span>
            <span className="font-mono tabular-nums font-bold text-lg text-title">
              {formatFCFA(account.installationFee)}
            </span>
          </div>
          <div className="pt-3 space-y-2 text-sm text-muted">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 shrink-0 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              <span>Modes acceptés : Espèces, MTN MoMo ou Airtel Money</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 shrink-0 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              <span>Après validation : 14 jours d’essai gratuit complet</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted">
          Une fois votre paiement confirmé par l’administrateur PharmaPro Congo,
          votre accès s’activera automatiquement.
        </p>
      </div>
    </div>
  );
}

interface BlockedPharmacyScreenProps {
  account: PharmacyAccount;
}

export function BlockedPharmacyScreen({
  account,
}: BlockedPharmacyScreenProps) {
  return (
    <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-card border border-[#F5C2C0] dark:border-[#7F1D1D] rounded-2xl p-6 sm:p-10 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FDECEC] dark:bg-[#3A1414] flex items-center justify-center mb-5">
          <Ban className="w-7 h-7 text-[#B42318] dark:text-[#FCA5A5]" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#B42318] dark:text-[#FCA5A5] mb-3">
          Pharmacie bloquée
        </h2>
        <p className="text-muted text-base max-w-lg mx-auto mb-8">
          L’accès à <strong className="text-title">{account.name}</strong> a été
          temporairement désactivé par l’administrateur PharmaPro Congo.
        </p>
        <p className="text-xs text-muted">
          Contactez l’administrateur PharmaPro Congo pour réactiver votre compte.
        </p>
      </div>
    </div>
  );
}

interface TrialExpiredGateProps {
  account: PharmacyAccount;
  onRequestRenewal: (plan?: SubscriptionPlan) => void;
  hasPendingRenewal: boolean;
}

export function TrialExpiredGate({
  account,
  onRequestRenewal,
  hasPendingRenewal,
}: TrialExpiredGateProps) {
  return (
    <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-card border border-[#F5C2C0] dark:border-[#7F1D1D] rounded-2xl p-6 sm:p-10 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FDECEC] dark:bg-[#3A1414] flex items-center justify-center mb-5">
          <AlertTriangle className="w-7 h-7 text-[#B42318] dark:text-[#FCA5A5]" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#B42318] dark:text-[#FCA5A5] mb-3">
          Essai / Abonnement terminé
        </h2>
        <p className="text-muted text-base max-w-lg mx-auto mb-8">
          La période d’accès de{' '}
          <strong className="text-title">{account.name}</strong> est terminée.
          Envoyez une demande de réabonnement : le Super Admin validera votre
          accès dès confirmation du paiement en FCFA.
        </p>

        {hasPendingRenewal && (
          <div className="mb-6 p-3.5 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-sm font-semibold">
            Une demande de réabonnement est déjà en attente de validation par le
            Super Admin.
          </div>
        )}

        <button
          onClick={() => onRequestRenewal('mensuel')}
          className="gold-btn btn-focus px-8 py-4 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Demander un réabonnement
        </button>

        <p className="text-xs text-muted mt-6">
          1 mois : 15.000 FCFA · 3 mois : 35.000 FCFA · 1 an : 120.000 FCFA
        </p>
      </div>
    </div>
  );
}

interface SubscriptionManagementPanelProps {
  account: PharmacyAccount;
  payments: PaymentRecord[];
  requests: SubscriptionRequest[];
  onRequestRenewal: (plan?: SubscriptionPlan) => void;
}

export function SubscriptionManagementPanel({
  account,
  payments,
  requests,
  onRequestRenewal,
}: SubscriptionManagementPanelProps) {
  const access = computeAccountAccess(account);
  const plans: PlanOption[] = PHARMAPRO_PLANS;
  const accountPayments = payments
    .filter((p) => p.accountId === account.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const accountRequests = requests
    .filter((r) => r.kind === 'reabonnement' && r.accountId === account.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const statusLabel =
    access.state === 'abonnement_actif'
      ? 'Actif'
      : access.state === 'essai_ok' || access.state === 'essai_urgent'
        ? `Essai gratuit (${access.trialDaysLeft} jour${access.trialDaysLeft > 1 ? 's' : ''} restant${access.trialDaysLeft > 1 ? 's' : ''})`
        : access.state === 'en_cours_installation'
          ? 'En cours d’installation'
          : access.state === 'en_attente_installation'
            ? 'En attente de paiement installation'
            : access.state === 'bloque'
              ? 'Bloqué'
              : 'Expiré';

  const statusColor =
    access.state === 'abonnement_actif' || access.state === 'essai_ok'
      ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
      : access.state === 'essai_urgent' || access.state === 'en_cours_installation'
        ? 'text-[#B54708] dark:text-[#FCD34D]'
        : 'text-[#B42318] dark:text-[#FCA5A5]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-title">
            Abonnement et Réabonnement
          </h2>
          <p className="text-sm text-muted mt-1">
            {account.name} · Seul le Super Admin valide et active les abonnements en
            FCFA.
          </p>
        </div>

        <button
          onClick={() => onRequestRenewal('mensuel')}
          className="gold-btn btn-focus px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Demander un réabonnement
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-muted mb-1">Installation</div>
          <div
            className={`text-lg font-bold ${
              account.installationPaid
                ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                : 'text-[#B42318] dark:text-[#FCA5A5]'
            }`}
          >
            {account.installationPaid ? 'Payée' : 'Non Payée'}
          </div>
          <div className="text-xs font-mono tabular-nums text-muted mt-1">
            {formatFCFA(account.installationFee)}
          </div>
        </div>

        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-muted mb-1">Statut</div>
          <div className={`text-lg font-bold ${statusColor}`}>{statusLabel}</div>
        </div>

        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-muted mb-1">Type d’abonnement</div>
          <div className="text-lg font-bold text-title">
            {account.subscriptionStatus === 'actif'
              ? getPlanTypeLabel(account.subscriptionPlan)
              : 'Essai gratuit'}
          </div>
          <div className="text-xs text-muted mt-1">
            Début :{' '}
            {formatDateFR(
              account.subscriptionStatus === 'actif'
                ? account.subscriptionStartDate
                : account.trialStartDate
            )}
          </div>
        </div>

        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-muted mb-1">Date de fin</div>
          <div className="text-lg font-bold font-mono tabular-nums text-title">
            {formatDateFR(
              account.subscriptionStatus === 'actif'
                ? account.subscriptionEndDate
                : account.trialEndDate
            )}
          </div>
          <div className="text-xs text-muted mt-1">
            {access.state === 'abonnement_actif'
              ? `${access.daysLeft} jour${access.daysLeft > 1 ? 's' : ''} restant${access.daysLeft > 1 ? 's' : ''}`
              : 'Après essai : demander un réabonnement'}
          </div>
        </div>
      </div>

      {/* Formules disponibles (envoient une demande au Super Admin) */}
      <div className="bg-card border border-line rounded-2xl p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-title">
            Formules PharmaPro Congo (FCFA)
          </h3>
          <p className="text-sm text-muted">
            Choisissez une formule pour envoyer votre demande de réabonnement au
            Super Admin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="bg-subtle border border-line rounded-xl p-5 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="text-sm font-semibold text-muted">
                  Abonnement {plan.typeName}
                </div>
                <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl font-bold font-mono tabular-nums text-title">
                    {formatFCFA(plan.price)}
                  </span>
                  <span className="text-xs text-muted">/ {plan.label}</span>
                </div>
                {plan.regularPrice && (
                  <div className="text-xs text-muted mt-1">
                    au lieu de{' '}
                    <span className="line-through font-mono tabular-nums">
                      {formatFCFA(plan.regularPrice)}
                    </span>
                  </div>
                )}
                <div className="text-xs text-muted mt-3">
                  Accès complet pendant {plan.durationDays} jours après
                  validation par le Super Admin.
                </div>
              </div>
              <button
                onClick={() => onRequestRenewal(plan.id)}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold whitespace-nowrap transition-colors gold-btn btn-focus cursor-pointer"
              >
                Demander un réabonnement
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Demandes de réabonnement envoyées */}
      {accountRequests.length > 0 && (
        <div className="bg-card border border-line rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line">
            <h3 className="text-base font-bold text-title">
              Mes demandes de réabonnement
            </h3>
          </div>
          <ul className="divide-y divide-line">
            {accountRequests.map((req) => (
              <li
                key={req.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-title">
                    {req.requestedPlan ? getPlanTypeLabel(req.requestedPlan) : 'Réabonnement'}
                  </span>{' '}
                  ·{' '}
                  <span className="text-muted">
                    {req.paymentMethod ? PAYMENT_METHOD_LABELS[req.paymentMethod] : 'Non précisé'}
                  </span>
                  <div className="text-xs font-mono tabular-nums text-muted mt-0.5">
                    Demandé le {formatDateTimeFR(req.createdAt)}
                  </div>
                </div>
                <span
                  className={`text-xs font-bold ${
                    req.status === 'validee'
                      ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                      : req.status === 'refusee'
                        ? 'text-[#B42318] dark:text-[#FCA5A5]'
                        : 'text-[#B54708] dark:text-[#FCD34D]'
                  }`}
                >
                  {req.status === 'validee'
                    ? 'Validée'
                    : req.status === 'refusee'
                      ? 'Refusée'
                      : 'En attente'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h3 className="text-base font-bold text-title">
            Historique des paiements validés
          </h3>
        </div>
        {accountPayments.length === 0 ? (
          <div className="p-6 text-sm text-muted">
            Aucun paiement enregistré pour cette pharmacie.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-subtle text-xs text-muted border-b border-line">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Date</th>
                  <th className="text-left px-5 py-3 font-semibold">Libellé</th>
                  <th className="text-left px-5 py-3 font-semibold">Mode</th>
                  <th className="text-right px-5 py-3 font-semibold">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {accountPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-subtle">
                    <td className="px-5 py-3 text-muted font-mono tabular-nums whitespace-nowrap">
                      {formatDateTimeFR(p.createdAt)}
                    </td>
                    <td className="px-5 py-3 font-medium text-title">{p.label}</td>
                    <td className="px-5 py-3 text-muted">
                      {PAYMENT_METHOD_LABELS[p.method]}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] whitespace-nowrap">
                      {formatFCFA(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
