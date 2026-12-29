import { PharmacyAccount, PHARMAPRO_PLANS, PlanOption, SubscriptionPlan } from '../types';

export function formatFCFA(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const negative = safe < 0;
  const digits = Math.abs(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}${digits} FCFA`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateOnly(value: string): Date {
  if (!value) return startOfDay(new Date());
  const datePart = value.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return startOfDay(new Date(value));
  return new Date(y, m - 1, d);
}

export function formatDateFR(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '—';
  const date = parseDateOnly(isoOrDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTimeFR(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysUntil(isoOrDate: string | undefined): number {
  if (!isoOrDate) return 0;
  const today = startOfDay(new Date());
  const target = parseDateOnly(isoOrDate);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86400000);
}

export type ExpiryLevel = 'perime' | 'rouge' | 'orange' | 'vert';

export interface ExpiryStatus {
  level: ExpiryLevel;
  daysLeft: number;
  label: string;
  shortLabel: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  priority: number;
}

export function getExpiryStatus(expirationDate: string): ExpiryStatus {
  const days = daysUntil(expirationDate);
  if (days <= 0) {
    return {
      level: 'perime',
      daysLeft: days,
      label: 'PÉRIMÉ - Ne pas vendre',
      shortLabel: 'PÉRIMÉ',
      bgClass: 'bg-[#1F2421] dark:bg-[#0D1310]',
      textClass: 'text-white dark:text-[#F3F4F6]',
      borderClass: 'border-[#1F2421] dark:border-[#4B5563]',
      priority: 0,
    };
  }
  if (days < 30) {
    return {
      level: 'rouge',
      daysLeft: days,
      label: 'URGENT - Vendre vite ou retourner',
      shortLabel: 'URGENT (< 30 j)',
      bgClass: 'bg-[#FDECEC] dark:bg-[#3A1414]',
      textClass: 'text-[#B42318] dark:text-[#FCA5A5]',
      borderClass: 'border-[#F5C2C0] dark:border-[#7F1D1D]',
      priority: 1,
    };
  }
  if (days <= 90) {
    return {
      level: 'orange',
      daysLeft: days,
      label: 'Attention, expire bientôt',
      shortLabel: 'Bientôt (30-90 j)',
      bgClass: 'bg-[#FEF3E2] dark:bg-[#3B260A]',
      textClass: 'text-[#B54708] dark:text-[#FCD34D]',
      borderClass: 'border-[#F7D7A8] dark:border-[#92400E]',
      priority: 2,
    };
  }
  return {
    level: 'vert',
    daysLeft: days,
    label: 'OK',
    shortLabel: 'OK (> 90 j)',
    bgClass: 'bg-[#ECF6F1] dark:bg-[#0E3323]',
    textClass: 'text-[#0E7A4D] dark:text-[#6EE7B7]',
    borderClass: 'border-[#BFE2D0] dark:border-[#1E6B4B]',
    priority: 3,
  };
}

export function getPharmaPlans(): PlanOption[] {
  return PHARMAPRO_PLANS;
}

export function getPlanTypeLabel(plan?: SubscriptionPlan): string {
  if (plan === 'mensuel') return 'Mensuel';
  if (plan === 'trimestriel') return 'Trimestriel';
  if (plan === 'annuel') return 'Annuel';
  return 'Aucun';
}

export function isOnboardingComplete(account: PharmacyAccount): boolean {
  const hasTracking =
    account.installationDone !== undefined ||
    account.commissioningDone !== undefined ||
    account.trainingDone !== undefined;
  if (!hasTracking) return true;
  return Boolean(
    account.installationDone &&
      account.commissioningDone &&
      account.trainingDone
  );
}

export type AccessState =
  | 'bloque'
  | 'en_attente_installation'
  | 'en_cours_installation'
  | 'essai_ok'
  | 'essai_urgent'
  | 'essai_termine'
  | 'abonnement_actif'
  | 'abonnement_expire';

export interface AccountAccessInfo {
  state: AccessState;
  statusDisplay:
    | 'Essai gratuit'
    | 'Actif'
    | 'Expiré'
    | 'Bloqué'
    | "En cours d'installation";
  isBlocked: boolean;
  trialDaysLeft: number;
  daysLeft: number;
  bannerTone: 'vert' | 'orange' | 'rouge';
  bannerMessage: string;
}

export function computeAccountAccess(account: PharmacyAccount): AccountAccessInfo {
  // Pharmacie désactivée / bloquée par le Super Admin
  if (account.isBlocked || account.subscriptionStatus === 'bloque') {
    return {
      state: 'bloque',
      statusDisplay: 'Bloqué',
      isBlocked: true,
      trialDaysLeft: 0,
      daysLeft: 0,
      bannerTone: 'rouge',
      bannerMessage: 'Compte pharmacie désactivé par le Super Admin',
    };
  }

  // Tant que les 3 cases (Installation, Mise en service, Formation) ne sont pas cochées
  if (!isOnboardingComplete(account)) {
    return {
      state: 'en_cours_installation',
      statusDisplay: "En cours d'installation",
      isBlocked: true,
      trialDaysLeft: 0,
      daysLeft: 0,
      bannerTone: 'orange',
      bannerMessage:
        "En cours d'installation : les 14 jours d'essai gratuit démarrent dès que l'installation, la mise en service et la formation sont validées.",
    };
  }

  // Tant que l'installation n'est pas Payée, accès bloqué sur "En attente de paiement installation"
  if (!account.installationPaid) {
    return {
      state: 'en_attente_installation',
      statusDisplay: 'Bloqué',
      isBlocked: true,
      trialDaysLeft: 0,
      daysLeft: 0,
      bannerTone: 'rouge',
      bannerMessage: 'En attente de paiement installation',
    };
  }

  // Abonnement payant actif
  if (account.subscriptionStatus === 'actif' && account.subscriptionEndDate) {
    const days = daysUntil(account.subscriptionEndDate);
    if (days > 0) {
      return {
        state: 'abonnement_actif',
        statusDisplay: 'Actif',
        isBlocked: false,
        trialDaysLeft: 0,
        daysLeft: days,
        bannerTone: 'vert',
        bannerMessage: `Abonnement ${getPlanTypeLabel(account.subscriptionPlan)} actif jusqu'au ${formatDateFR(account.subscriptionEndDate)}`,
      };
    }
    return {
      state: 'abonnement_expire',
      statusDisplay: 'Expiré',
      isBlocked: true,
      trialDaysLeft: 0,
      daysLeft: 0,
      bannerTone: 'rouge',
      bannerMessage: 'Essai terminé',
    };
  }

  // Essai gratuit de 14 jours
  const trialDays = Math.max(0, daysUntil(account.trialEndDate));
  if (trialDays <= 0) {
    return {
      state: 'essai_termine',
      statusDisplay: 'Expiré',
      isBlocked: true,
      trialDaysLeft: 0,
      daysLeft: 0,
      bannerTone: 'rouge',
      bannerMessage: 'Essai terminé',
    };
  }
  if (trialDays <= 3) {
    return {
      state: 'essai_urgent',
      statusDisplay: 'Essai gratuit',
      isBlocked: false,
      trialDaysLeft: trialDays,
      daysLeft: trialDays,
      bannerTone: 'orange',
      bannerMessage:
        trialDays === 3
          ? "Il te reste 3 jours d'essai, active ton abonnement pour continuer"
          : `Il te reste ${trialDays} jour${trialDays > 1 ? 's' : ''} d'essai, active ton abonnement pour continuer`,
    };
  }
  return {
    state: 'essai_ok',
    statusDisplay: 'Essai gratuit',
    isBlocked: false,
    trialDaysLeft: trialDays,
    daysLeft: trialDays,
    bannerTone: 'vert',
    bannerMessage: `Essai gratuit : Il te reste ${trialDays} jours`,
  };
}

export function isSameDay(iso: string, ref: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function isCurrentMonth(iso: string, ref: Date): boolean {
  const d = new Date(iso);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
}

export function isWithinLastDays(iso: string, days: number, ref: Date): boolean {
  const d = startOfDay(new Date(iso)).getTime();
  const limit = startOfDay(addDays(ref, -(days - 1))).getTime();
  return d >= limit && d <= startOfDay(ref).getTime();
}
