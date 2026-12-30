import { useEffect, useState } from 'react';
import {
  ActivityLog,
  AppState,
  ChronicSubscription,
  INSTALLATION_FEES,
  Medicine,
  PaymentMethod,
  PaymentRecord,
  PharmacyAccount,
  PHARMAPRO_PLANS,
  Sale,
  SubscriptionPlan,
  SubscriptionRequest,
  TeamMember,
  TopView,
  UserRole,
} from './types';
import {
  AppointmentMotif,
  BabyProfile,
  CartSaleItem,
  DeliveryOrder,
  DeliveryOrderItem,
  DeliveryStatus,
  HealthRecord,
  HealthTontine,
  PhClient,
  PharmacistAppointment,
  SupplierOrder,
  WhatsAppReminderLog,
} from './typesPharma';
import { addDays, formatFCFA, startOfDay, toDateInputValue } from './lib/format';
import {
  formatHourMinuteFR,
  generateId,
  loadAppState,
  normalizePhone,
  saveAppState,
  STORAGE_KEY,
} from './lib/storage';
import { LandingView } from './components/LandingView';
import { PharmacyLoginView } from './components/PharmacyLoginView';
import { PharmaWorkspace } from './components/PharmaWorkspace';
import { SuperAdminPanel } from './components/SuperAdminPanel';
import { SubscribeModal } from './components/SubscribeModal';
import { ScanPrescriptionModal } from './components/ScanPrescriptionModal';
import { DeliveryOrderModal } from './components/DeliveryOrderModal';
import { OnDutyPharmaciesModal } from './components/OnDutyPharmaciesModal';
import { ClientHealthBookModal } from './components/ClientHealthBookModal';
import { ReferralModal } from './components/ReferralModal';
import { AppointmentModal } from './components/AppointmentModal';
import { BabySpaceModal } from './components/pharma/BabySpaceSection';
import { TontineClientModal } from './components/pharma/TontineSection';
import { WhatsAppRemindersModal } from './components/pharma/WhatsAppRemindersModal';
import { AdminCreatePharmacyPayload } from './components/SuperAdminRegisterModal';
import { ThemeMode } from './components/ThemeToggle';

const THEME_STORAGE_KEY = 'pharmapro_theme';

function loadInitialTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark'
      ? 'dark'
      : 'light';
  } catch {
    return 'light';
  }
}

function makeLog(
  accountId: string,
  actor: TeamMember,
  kind: ActivityLog['kind'],
  action: string
): ActivityLog {
  return {
    id: generateId('log'),
    accountId,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    kind,
    action,
    createdAt: new Date().toISOString(),
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [view, setView] = useState<TopView>('accueil');
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [onDutyOpen, setOnDutyOpen] = useState(false);
  const [healthBookOpen, setHealthBookOpen] = useState(false);
  const [referralOpen, setReferralOpen] = useState(false);
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [babyOpen, setBabyOpen] = useState(false);
  const [tontineOpen, setTontineOpen] = useState(false);
  const [homeWhatsappOpen, setHomeWhatsappOpen] = useState(false);
  const [pendingCartItems, setPendingCartItems] = useState<CartSaleItem[]>([]);
  const [latestDeliveryOrderId, setLatestDeliveryOrderId] = useState<string | null>(null);

  // Synchroniser le thème global sur <html> + localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Stockage local indisponible
    }
  }, [theme]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Synchronisation inter-onglets (données + thème)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setState(loadAppState());
      } else if (e.key === THEME_STORAGE_KEY) {
        setTheme(e.newValue === 'dark' ? 'dark' : 'light');
      }
    };
    const onGoToTarifs = () => {
      setView('accueil');
      window.setTimeout(() => {
        const el = document.getElementById('tarifs');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pharmapro:goto-tarifs', onGoToTarifs);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pharmapro:goto-tarifs', onGoToTarifs);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const openSubscribe = () => {
    setSubscribeOpen(true);
  };

  const activePharma =
    state.accounts.find((a) => a.id === state.activePharmaAccountId) ??
    state.accounts[0];

  const currentUser =
    state.currentUserId && activePharma
      ? state.members.find(
          (m) =>
            m.id === state.currentUserId &&
            m.accountId === activePharma.id &&
            m.active
        ) ?? null
      : null;

  const handleLoginSuccess = (accountId: string, member: TeamMember) => {
    setState((prev) => ({
      ...prev,
      activePharmaAccountId: accountId,
      currentUserId: member.id,
    }));
    setView('pharmapro');
  };

  const handleLogout = () => {
    setState((prev) => ({
      ...prev,
      currentUserId: null,
    }));
  };

  // Le pharmacien envoie UNIQUEMENT une demande "En attente" (aucun compte créé)
  const handleSubmitNewRequest = (payload: {
    pharmacyName: string;
    ownerName: string;
    district: string;
    city: string;
    phone: string;
  }) => {
    const newReq: SubscriptionRequest = {
      id: generateId('req'),
      kind: 'nouvelle_pharmacie',
      pharmacyName: payload.pharmacyName,
      ownerName: payload.ownerName,
      district: payload.district,
      city: payload.city,
      phone: payload.phone,
      status: 'en_attente',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
    }));
  };

  // Le pharmacien demande un réabonnement depuis son espace
  const handleSubmitRenewalRequest = (payload: {
    accountId: string;
    pharmacyName: string;
    requestedPlan: SubscriptionPlan;
    paymentMethod: PaymentMethod;
  }) => {
    const acc = state.accounts.find((a) => a.id === payload.accountId);
    if (!acc) return;

    const newReq: SubscriptionRequest = {
      id: generateId('req'),
      kind: 'reabonnement',
      accountId: acc.id,
      pharmacyName: payload.pharmacyName,
      ownerName: acc.ownerName,
      district: acc.district,
      city: acc.city,
      phone: acc.phone,
      requestedPlan: payload.requestedPlan,
      paymentMethod: payload.paymentMethod,
      status: 'en_attente',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const planLabel =
        PHARMAPRO_PLANS.find((p) => p.id === payload.requestedPlan)?.label ?? '';
      const nextLogs = actor
        ? [
            makeLog(
              acc.id,
              actor,
              'abonnement',
              `${actor.name} a demandé un réabonnement (${planLabel}) à ${formatHourMinuteFR(new Date())}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;

      return {
        ...prev,
        requests: [newReq, ...prev.requests],
        activityLogs: nextLogs,
      };
    });
  };

  // UNIQUEMENT le Super Admin crée la pharmacie et valide son installation / essai
  const handleAdminCreatePharmacy = (payload: AdminCreatePharmacyPayload) => {
    const id = generateId('ph');
    const ownerId = generateId('usr');
    const nowIso = new Date().toISOString();
    const trialStart = startOfDay(new Date(payload.trialStartDate));
    const trialStartStr = toDateInputValue(trialStart);
    const trialEndStr = toDateInputValue(addDays(trialStart, 14));
    const fee = INSTALLATION_FEES[payload.size];

    const chosenPlan =
      payload.selectedPlan !== 'essai'
        ? PHARMAPRO_PLANS.find((p) => p.id === payload.selectedPlan)
        : undefined;

    const allOnboardingDone = Boolean(
      payload.installationDone &&
        payload.commissioningDone &&
        payload.trainingDone
    );
    const isReadyToStart = Boolean(payload.installationPaid && allOnboardingDone);
    const isPaidActivePlan = Boolean(isReadyToStart && chosenPlan);

    const newAccount: PharmacyAccount = {
      id,
      name: payload.name,
      ownerName: payload.ownerName,
      district: payload.district,
      city: payload.city,
      phone: payload.phone,
      email: payload.email || undefined,
      size: payload.size,
      installationFee: fee,
      installationPaid: payload.installationPaid,
      installationPaidAt: payload.installationPaid ? trialStartStr : undefined,
      installationPaymentMethod: payload.installationPaid ? 'mtn_momo' : undefined,
      trialStartDate: isReadyToStart ? trialStartStr : undefined,
      trialEndDate: isReadyToStart ? trialEndStr : undefined,
      subscriptionStatus: !payload.installationPaid
        ? 'en_attente_installation'
        : !allOnboardingDone
          ? 'en_cours_installation'
          : isPaidActivePlan
            ? 'actif'
            : 'essai',
      subscriptionPlan: isPaidActivePlan && chosenPlan ? chosenPlan.id : undefined,
      subscriptionStartDate: isPaidActivePlan ? trialStartStr : undefined,
      subscriptionEndDate:
        isPaidActivePlan && chosenPlan
          ? toDateInputValue(addDays(trialStart, chosenPlan.durationDays))
          : undefined,
      installationDone: payload.installationDone,
      commissioningDone: payload.commissioningDone,
      trainingDone: payload.trainingDone,
      trainingDate: payload.trainingDate || undefined,
      trainedPeople: payload.trainedPeople || undefined,
      createdAt: nowIso,
    };

    const newOwner: TeamMember = {
      id: ownerId,
      accountId: id,
      name: payload.ownerName,
      phone: normalizePhone(payload.phone) || payload.phone,
      password: payload.ownerPassword || '1234',
      role: 'proprietaire',
      active: true,
      createdAt: nowIso,
    };

    const newPayments: PaymentRecord[] = [];
    if (payload.installationPaid) {
      newPayments.push({
        id: generateId('pay'),
        accountId: id,
        accountName: payload.name,
        kind: 'installation' as const,
        label: `Installation ${payload.size === 'grande' ? 'Grande pharmacie' : 'Petite pharmacie / Dépôt'}`,
        amount: fee,
        method: 'mtn_momo' as PaymentMethod,
        createdAt: nowIso,
      });
    }
    if (isPaidActivePlan && chosenPlan) {
      newPayments.push({
        id: generateId('pay'),
        accountId: id,
        accountName: payload.name,
        kind: 'abonnement' as const,
        label: `Abonnement ${chosenPlan.typeName} (${chosenPlan.label})`,
        amount: chosenPlan.price,
        method: 'mtn_momo' as PaymentMethod,
        plan: chosenPlan.id,
        createdAt: nowIso,
      });
    }

    setState((prev) => ({
      ...prev,
      accounts: [newAccount, ...prev.accounts],
      members: [newOwner, ...prev.members],
      payments: [...newPayments, ...prev.payments],
      requests: payload.requestId
        ? prev.requests.map((r) =>
            r.id === payload.requestId
              ? { ...r, status: 'validee' as const, processedAt: nowIso }
              : r
          )
        : prev.requests,
    }));
  };

  const handleRefuseRequest = (requestId: string) => {
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'refusee' as const,
              processedAt: new Date().toISOString(),
            }
          : r
      ),
    }));
  };

  const handleMarkInstallationPaid = (
    accountId: string,
    paid: boolean,
    method: PaymentMethod
  ) => {
    const today = startOfDay(new Date());
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === accountId);
      if (!target) return prev;

      const updatedAccounts = prev.accounts.map((acc) => {
        if (acc.id !== accountId) return acc;
        if (paid) {
          const hasTracking =
            acc.installationDone !== undefined ||
            acc.commissioningDone !== undefined ||
            acc.trainingDone !== undefined;
          const onboardingReady =
            !hasTracking ||
            Boolean(
              acc.installationDone &&
                acc.commissioningDone &&
                acc.trainingDone
            );

          return {
            ...acc,
            installationPaid: true,
            installationPaidAt: toDateInputValue(today),
            installationPaymentMethod: method,
            trialStartDate: onboardingReady ? toDateInputValue(today) : undefined,
            trialEndDate: onboardingReady
              ? toDateInputValue(addDays(today, 14))
              : undefined,
            subscriptionStatus:
              acc.subscriptionStatus === 'actif'
                ? ('actif' as const)
                : onboardingReady
                  ? ('essai' as const)
                  : ('en_cours_installation' as const),
            isBlocked: false,
          };
        }
        return {
          ...acc,
          installationPaid: false,
          installationPaidAt: undefined,
          trialStartDate: undefined,
          trialEndDate: undefined,
          subscriptionStatus: 'en_attente_installation' as const,
          subscriptionPlan: undefined,
          subscriptionStartDate: undefined,
          subscriptionEndDate: undefined,
        };
      });

      const hasOwner = prev.members.some(
        (m) => m.accountId === target.id && m.role === 'proprietaire'
      );
      const nextMembers =
        paid && !hasOwner
          ? [
              {
                id: generateId('usr'),
                accountId: target.id,
                name: target.ownerName,
                phone: normalizePhone(target.phone) || target.phone,
                password: '1234',
                role: 'proprietaire' as const,
                active: true,
                createdAt: new Date().toISOString(),
              },
              ...prev.members,
            ]
          : prev.members;

      const nextPayments = paid
        ? [
            {
              id: generateId('pay'),
              accountId: target.id,
              accountName: target.name,
              kind: 'installation' as const,
              label: `Installation ${target.size === 'grande' ? 'Grande pharmacie' : 'Petite pharmacie / Dépôt'}`,
              amount: target.installationFee,
              method,
              createdAt: new Date().toISOString(),
            },
            ...prev.payments,
          ]
        : prev.payments;

      return {
        ...prev,
        accounts: updatedAccounts,
        members: nextMembers,
        payments: nextPayments,
      };
    });
  };

  const handleUpdateOnboarding = (
    accountId: string,
    patch: {
      installationDone?: boolean;
      commissioningDone?: boolean;
      trainingDone?: boolean;
      trainingDate?: string;
      trainedPeople?: string;
    }
  ): boolean => {
    const existing = state.accounts.find((a) => a.id === accountId);
    let trialJustStarted = false;
    if (existing) {
      const wasDone =
        existing.installationDone !== undefined ||
        existing.commissioningDone !== undefined ||
        existing.trainingDone !== undefined
          ? Boolean(
              existing.installationDone &&
                existing.commissioningDone &&
                existing.trainingDone
            )
          : true;
      const nextInst = patch.installationDone ?? Boolean(existing.installationDone);
      const nextComm = patch.commissioningDone ?? Boolean(existing.commissioningDone);
      const nextTrain = patch.trainingDone ?? Boolean(existing.trainingDone);
      trialJustStarted =
        nextInst &&
        nextComm &&
        nextTrain &&
        !wasDone &&
        existing.installationPaid &&
        existing.subscriptionStatus !== 'actif';
    }

    const today = startOfDay(new Date());
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) => {
        if (acc.id !== accountId) return acc;
        const wasDone =
          acc.installationDone !== undefined ||
          acc.commissioningDone !== undefined ||
          acc.trainingDone !== undefined
            ? Boolean(
                acc.installationDone &&
                  acc.commissioningDone &&
                  acc.trainingDone
              )
            : true;
        const nextInst = patch.installationDone ?? Boolean(acc.installationDone);
        const nextComm = patch.commissioningDone ?? Boolean(acc.commissioningDone);
        const nextTrain = patch.trainingDone ?? Boolean(acc.trainingDone);
        const nowDone = nextInst && nextComm && nextTrain;

        const baseUpdated: PharmacyAccount = {
          ...acc,
          installationDone: nextInst,
          commissioningDone: nextComm,
          trainingDone: nextTrain,
          trainingDate: patch.trainingDate ?? acc.trainingDate,
          trainedPeople: patch.trainedPeople ?? acc.trainedPeople,
        };

        if (nowDone && !wasDone && acc.installationPaid && acc.subscriptionStatus !== 'actif') {
          return {
            ...baseUpdated,
            trialStartDate: toDateInputValue(today),
            trialEndDate: toDateInputValue(addDays(today, 14)),
            subscriptionStatus: 'essai' as const,
          };
        }

        if (!nowDone && acc.subscriptionStatus !== 'actif' && acc.installationPaid) {
          return {
            ...baseUpdated,
            subscriptionStatus: 'en_cours_installation' as const,
          };
        }

        return baseUpdated;
      }),
    }));
    return trialJustStarted;
  };

  const handleActivatePlan = (
    accountId: string,
    planId: SubscriptionPlan,
    method: PaymentMethod
  ): string => {
    const target = state.accounts.find((a) => a.id === accountId);
    if (!target) return '';
    const plan = PHARMAPRO_PLANS.find((p) => p.id === planId);
    if (!plan) return '';

    const today = startOfDay(new Date());
    const startDate = toDateInputValue(today);
    const endDate = toDateInputValue(addDays(today, plan.durationDays));

    setState((prev) => {
      const hasOwner = prev.members.some(
        (m) => m.accountId === target.id && m.role === 'proprietaire'
      );
      const nextMembers = !hasOwner
        ? [
            {
              id: generateId('usr'),
              accountId: target.id,
              name: target.ownerName,
              phone: normalizePhone(target.phone) || target.phone,
              password: '1234',
              role: 'proprietaire' as const,
              active: true,
              createdAt: new Date().toISOString(),
            },
            ...prev.members,
          ]
        : prev.members;

      const actor =
        prev.members.find((m) => m.id === prev.currentUserId) ??
        nextMembers.find((m) => m.accountId === target.id && m.role === 'proprietaire');

      const nextLogs = actor
        ? [
            makeLog(
              target.id,
              actor,
              'abonnement',
              `${plan.activationMessage} à ${formatHourMinuteFR(new Date())}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;

      return {
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === accountId
            ? {
                ...acc,
                installationPaid: true,
                installationPaidAt: acc.installationPaidAt ?? startDate,
                installationPaymentMethod: acc.installationPaymentMethod ?? method,
                subscriptionStatus: 'actif',
                subscriptionPlan: plan.id,
                subscriptionStartDate: startDate,
                subscriptionEndDate: endDate,
                isBlocked: false,
              }
            : acc
        ),
        members: nextMembers,
        activityLogs: nextLogs,
        payments: [
          {
            id: generateId('pay'),
            accountId: target.id,
            accountName: target.name,
            kind: 'abonnement',
            label: `Abonnement ${plan.typeName} (${plan.label})`,
            amount: plan.price,
            method,
            plan: plan.id,
            createdAt: new Date().toISOString(),
          },
          ...prev.payments,
        ],
      };
    });

    return plan.activationMessage;
  };

  const handleValidateRenewalRequest = (requestId: string) => {
    const req = state.requests.find((r) => r.id === requestId);
    if (!req || !req.accountId) return;
    const planId: SubscriptionPlan = req.requestedPlan ?? 'mensuel';
    const method: PaymentMethod = req.paymentMethod ?? 'mtn_momo';
    handleActivatePlan(req.accountId, planId, method);
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'validee' as const,
              processedAt: new Date().toISOString(),
            }
          : r
      ),
    }));
  };

  const handleToggleBlocked = (accountId: string, blocked: boolean) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) => {
        if (acc.id !== accountId) return acc;
        if (blocked) {
          return {
            ...acc,
            isBlocked: true,
            subscriptionStatus: 'bloque',
          };
        }
        return {
          ...acc,
          isBlocked: false,
          subscriptionStatus: !acc.installationPaid
            ? 'en_attente_installation'
            : acc.subscriptionPlan && acc.subscriptionEndDate
              ? 'actif'
              : 'essai',
        };
      }),
    }));
  };

  const handleDeleteAccount = (accountId: string) => {
    setState((prev) => {
      const remaining = prev.accounts.filter((a) => a.id !== accountId);
      const removedCurrent = prev.members.some(
        (m) => m.id === prev.currentUserId && m.accountId === accountId
      );
      return {
        ...prev,
        accounts: remaining,
        members: prev.members.filter((m) => m.accountId !== accountId),
        activityLogs: prev.activityLogs.filter((l) => l.accountId !== accountId),
        medicines: prev.medicines.filter((m) => m.accountId !== accountId),
        sales: prev.sales.filter((s) => s.accountId !== accountId),
        activePharmaAccountId:
          prev.activePharmaAccountId === accountId
            ? remaining[0]?.id ?? ''
            : prev.activePharmaAccountId,
        currentUserId: removedCurrent ? null : prev.currentUserId,
      };
    });
  };

  const handleSetTrialDaysLeft = (accountId: string, daysLeft: number) => {
    const today = startOfDay(new Date());
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              isBlocked: false,
              trialStartDate: toDateInputValue(addDays(today, -(14 - daysLeft))),
              trialEndDate: toDateInputValue(addDays(today, daysLeft)),
              subscriptionStatus: daysLeft > 0 ? 'essai' : 'expire',
            }
          : acc
      ),
    }));
  };

  const handleAddMedicine = (
    med: Omit<Medicine, 'id' | 'accountId' | 'updatedAt'>
  ) => {
    const now = new Date();
    const newMed: Medicine = {
      ...med,
      id: generateId('med'),
      accountId: state.activePharmaAccountId,
      updatedAt: now.toISOString(),
    };
    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'stock',
              `${actor.name} a ajouté ${med.quantity} ${med.name} à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;
      return {
        ...prev,
        medicines: [newMed, ...prev.medicines],
        activityLogs: nextLogs,
      };
    });
  };

  const handleUpdateMedicine = (
    id: string,
    med: Omit<Medicine, 'id' | 'accountId' | 'updatedAt'>
  ) => {
    const now = new Date();
    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'stock',
              `${actor.name} a modifié ${med.name} (stock : ${med.quantity}) à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;
      return {
        ...prev,
        medicines: prev.medicines.map((m) =>
          m.id === id ? { ...m, ...med, updatedAt: now.toISOString() } : m
        ),
        activityLogs: nextLogs,
      };
    });
  };

  const handleDeleteMedicine = (id: string) => {
    const now = new Date();
    setState((prev) => {
      const target = prev.medicines.find((m) => m.id === id);
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs =
        actor && target
          ? [
              makeLog(
                prev.activePharmaAccountId,
                actor,
                'stock',
                `${actor.name} a supprimé ${target.name} à ${formatHourMinuteFR(now)}`
              ),
              ...prev.activityLogs,
            ]
          : prev.activityLogs;
      return {
        ...prev,
        medicines: prev.medicines.filter((m) => m.id !== id),
        activityLogs: nextLogs,
      };
    });
  };

  const handleApplyInventory = (
    adjustments: { medicineId: string; newQuantity: number }[]
  ) => {
    if (adjustments.length === 0) return;
    const now = new Date();
    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const adjMap = new Map(adjustments.map((a) => [a.medicineId, a.newQuantity]));
      const newLogs: ActivityLog[] = [];

      const updatedMedicines = prev.medicines.map((m) => {
        if (!adjMap.has(m.id)) return m;
        const newQty = adjMap.get(m.id)!;
        if (actor && newQty !== m.quantity) {
          newLogs.push(
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'inventaire',
              `${actor.name} a ajusté ${m.name} de ${m.quantity} à ${newQty} unités (inventaire) à ${formatHourMinuteFR(now)}`
            )
          );
        }
        return { ...m, quantity: newQty, updatedAt: now.toISOString() };
      });

      return {
        ...prev,
        medicines: updatedMedicines,
        activityLogs: [...newLogs, ...prev.activityLogs],
      };
    });
  };

  const handleRecordSale = (payload: {
    medicineId: string;
    quantity: number;
    paymentMethod: PaymentMethod;
    clientId?: string;
    useLoyaltyDiscount?: boolean;
  }): Sale | null => {
    if (!currentUser) return null;
    const med = state.medicines.find((m) => m.id === payload.medicineId);
    if (!med || med.quantity < payload.quantity) return null;

    const now = new Date();
    let rawTotal = med.sellingPrice * payload.quantity;
    let profit = (med.sellingPrice - med.purchasePrice) * payload.quantity;
    let unitPrice = med.sellingPrice;

    if (payload.useLoyaltyDiscount) {
      rawTotal = Math.round(rawTotal * 0.95);
      profit = Math.round(profit * 0.95);
    }

    const earnedPoints = Math.floor(rawTotal / 1000) * 10;

    const sale: Sale = {
      id: generateId('sale'),
      accountId: state.activePharmaAccountId,
      medicineId: med.id,
      medicineName: med.name,
      quantity: payload.quantity,
      unitPrice,
      unitCost: med.purchasePrice,
      totalPrice: rawTotal,
      profit,
      paymentMethod: payload.paymentMethod,
      sellerId: currentUser.id,
      sellerName: currentUser.name,
      createdAt: now.toISOString(),
    };

    const logEntry = makeLog(
      state.activePharmaAccountId,
      currentUser,
      'vente',
      `${currentUser.name} a vendu ${payload.quantity} ${med.name} (${formatFCFA(rawTotal)}) à ${formatHourMinuteFR(now)}`
    );

    setState((prev) => {
      let updatedClients = prev.clients;
      if (payload.clientId) {
        updatedClients = prev.clients.map((c) => {
          if (c.id !== payload.clientId) return c;
          const currentPts = c.loyaltyPoints ?? 0;
          const newPts = payload.useLoyaltyDiscount ? 0 : currentPts + earnedPoints;
          return { ...c, loyaltyPoints: newPts };
        });
      }

      return {
        ...prev,
        medicines: prev.medicines.map((m) =>
          m.id === med.id
            ? {
                ...m,
                quantity: Math.max(0, m.quantity - payload.quantity),
                updatedAt: now.toISOString(),
              }
            : m
        ),
        sales: [sale, ...prev.sales],
        activityLogs: [logEntry, ...prev.activityLogs],
        clients: updatedClients,
      };
    });

    return sale;
  };

  const handleRecordCartSale = (payload: {
    items: CartSaleItem[];
    paymentMethod: PaymentMethod;
    clientId?: string;
    useLoyaltyDiscount?: boolean;
  }): Sale[] => {
    if (!currentUser || payload.items.length === 0) return [];
    const now = new Date();
    const recorded: Sale[] = [];
    const qtyByMed = new Map<string, number>();

    for (const item of payload.items) {
      const med = state.medicines.find((m) => m.id === item.medicineId);
      if (!med) continue;
      const alreadyAllocated = qtyByMed.get(med.id) ?? 0;
      if (med.quantity - alreadyAllocated < item.quantity) continue;
      qtyByMed.set(med.id, alreadyAllocated + item.quantity);

      let rawTotal = med.sellingPrice * item.quantity;
      let profit = (med.sellingPrice - med.purchasePrice) * item.quantity;
      if (payload.useLoyaltyDiscount) {
        rawTotal = Math.round(rawTotal * 0.95);
        profit = Math.round(profit * 0.95);
      }

      recorded.push({
        id: generateId('sale'),
        accountId: state.activePharmaAccountId,
        medicineId: med.id,
        medicineName: med.name,
        quantity: item.quantity,
        unitPrice: med.sellingPrice,
        unitCost: med.purchasePrice,
        totalPrice: rawTotal,
        profit,
        paymentMethod: payload.paymentMethod,
        sellerId: currentUser.id,
        sellerName: currentUser.name,
        createdAt: now.toISOString(),
      });
    }

    if (recorded.length === 0) return [];

    const grandTotal = recorded.reduce((sum, s) => sum + s.totalPrice, 0);
    const earnedPoints = Math.floor(grandTotal / 1000) * 10;
    const summaryText = recorded
      .map((s) => `${s.quantity} ${s.medicineName}`)
      .join(', ');

    const logEntry = makeLog(
      state.activePharmaAccountId,
      currentUser,
      'vente',
      `${currentUser.name} a vendu ${summaryText} (${formatFCFA(grandTotal)}) à ${formatHourMinuteFR(now)}`
    );

    setState((prev) => {
      let updatedClients = prev.clients;
      if (payload.clientId) {
        updatedClients = prev.clients.map((c) => {
          if (c.id !== payload.clientId) return c;
          const currentPts = c.loyaltyPoints ?? 0;
          const newPts = payload.useLoyaltyDiscount ? 0 : currentPts + earnedPoints;
          return { ...c, loyaltyPoints: newPts };
        });
      }

      return {
        ...prev,
        medicines: prev.medicines.map((m) => {
          const soldQty = qtyByMed.get(m.id);
          if (!soldQty) return m;
          return {
            ...m,
            quantity: Math.max(0, m.quantity - soldQty),
            updatedAt: now.toISOString(),
          };
        }),
        sales: [...recorded, ...prev.sales],
        activityLogs: [logEntry, ...prev.activityLogs],
        clients: updatedClients,
      };
    });

    return recorded;
  };

  const handleCreateSupplierOrder = (payload: {
    supplierName: string;
    items: {
      medicineId?: string;
      medicineName: string;
      quantity: number;
      unitCost?: number;
    }[];
    autoGenerated?: boolean;
  }) => {
    const now = new Date();
    const order: SupplierOrder = {
      id: generateId('sup'),
      accountId: state.activePharmaAccountId,
      supplierName: payload.supplierName,
      items: payload.items,
      status: 'en_attente',
      autoGenerated: payload.autoGenerated ?? true,
      expectedDeliveryText: 'Livraison demain matin',
      createdAt: now.toISOString(),
    };
    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const itemSummary = payload.items
        .map((i) => `${i.quantity} ${i.medicineName}`)
        .join(', ');
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'stock',
              `${actor.name} a envoyé une commande auto à ${payload.supplierName} (${itemSummary}) à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;
      return {
        ...prev,
        supplierOrders: [order, ...(prev.supplierOrders ?? [])],
        activityLogs: nextLogs,
      };
    });
  };

  const handleMarkSupplierOrderReceived = (orderId: string) => {
    const now = new Date();
    setState((prev) => {
      const order = (prev.supplierOrders ?? []).find((o) => o.id === orderId);
      if (!order || order.status === 'recue') return prev;
      const addByMedId = new Map<string, number>();
      for (const item of order.items) {
        if (item.medicineId) {
          addByMedId.set(
            item.medicineId,
            (addByMedId.get(item.medicineId) ?? 0) + item.quantity
          );
        }
      }
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'stock',
              `${actor.name} a réceptionné la commande ${order.supplierName} à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;
      return {
        ...prev,
        medicines: prev.medicines.map((m) => {
          const added = addByMedId.get(m.id);
          if (!added) return m;
          return {
            ...m,
            quantity: m.quantity + added,
            updatedAt: now.toISOString(),
          };
        }),
        supplierOrders: (prev.supplierOrders ?? []).map((o) =>
          o.id === orderId
            ? { ...o, status: 'recue' as const, receivedAt: now.toISOString() }
            : o
        ),
        activityLogs: nextLogs,
      };
    });
  };

  const handleToggleAutoOrder = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === prev.activePharmaAccountId
          ? { ...acc, autoOrderEnabled: enabled }
          : acc
      ),
    }));
  };

  const handleCreateDeliveryOrder = (payload: {
    accountId: string;
    pharmacyName: string;
    clientName: string;
    clientPhone: string;
    district: string;
    street: string;
    landmark: string;
    items: DeliveryOrderItem[];
    paymentMethod: PaymentMethod;
  }): DeliveryOrder => {
    const subtotal = payload.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const deliveryFee = 1000;
    const newOrder: DeliveryOrder = {
      id: generateId('del'),
      accountId: payload.accountId,
      pharmacyName: payload.pharmacyName,
      clientName: payload.clientName,
      clientPhone: payload.clientPhone,
      district: payload.district,
      street: payload.street,
      landmark: payload.landmark,
      items: payload.items,
      subtotal,
      deliveryFee,
      totalAmount: subtotal + deliveryFee,
      paymentMethod: payload.paymentMethod,
      status: 'recue',
      driverName: 'Patrick Nkouka',
      driverPhone: '+242 06 882 14 90',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      deliveryOrders: [newOrder, ...(prev.deliveryOrders ?? [])],
    }));
    setLatestDeliveryOrderId(newOrder.id);
    return newOrder;
  };

  const handleUpdateDeliveryStatus = (orderId: string, nextStatus: DeliveryStatus) => {
    setState((prev) => ({
      ...prev,
      deliveryOrders: (prev.deliveryOrders ?? []).map((o) =>
        o.id === orderId ? { ...o, status: nextStatus } : o
      ),
    }));
  };

  const handleAddClient = (payload: {
    name: string;
    phone: string;
    district: string;
    diseases: string[];
    usualMedicines: string[];
  }) => {
    const newClient: PhClient = {
      id: generateId('client'),
      accountId: state.activePharmaAccountId,
      name: payload.name,
      phone: payload.phone,
      district: payload.district,
      diseases: payload.diseases,
      usualMedicines: payload.usualMedicines,
      loyaltyPoints: 0,
      prescriptions: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
    }));
  };

  const handleAddPrescription = (clientId: string, note: string, imageUrl?: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              prescriptions: [
                { id: generateId('presc'), date: now, note, imageUrl },
                ...c.prescriptions,
              ],
            }
          : c
      ),
    }));
  };

  const handleAddSubscription = (payload: {
    clientId: string;
    disease: 'Tension' | 'Diabète' | 'Asthme' | 'Autre';
    packType: 'tension' | 'diabete' | 'asthme';
    renewalDay: number;
  }) => {
    const client = state.clients.find((c) => c.id === payload.clientId);
    if (!client) return;

    const prices = { tension: 15000, diabete: 20000, asthme: 12000 };
    const names = {
      tension: 'Pack Tension (Médicaments + Contrôle tension)',
      diabete: 'Pack Diabète (Médicaments + Contrôle glycémie)',
      asthme: 'Pack Asthme (Inhalateur + Suivi)',
    };

    const newSub: ChronicSubscription = {
      id: generateId('sub'),
      accountId: state.activePharmaAccountId,
      clientId: client.id,
      clientName: client.name,
      clientPhone: client.phone,
      disease: payload.disease,
      packType: payload.packType,
      packName: names[payload.packType],
      monthlyPrice: prices[payload.packType],
      startDate: new Date().toISOString(),
      renewalDay: payload.renewalDay,
      status: 'actif',
      preparedThisMonth: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      chronicSubscriptions: [newSub, ...prev.chronicSubscriptions],
    }));
  };

  const handleTogglePrepared = (subId: string) => {
    setState((prev) => ({
      ...prev,
      chronicSubscriptions: prev.chronicSubscriptions.map((s) =>
        s.id === subId ? { ...s, preparedThisMonth: !s.preparedThisMonth } : s
      ),
    }));
  };

  const handleCancelSale = (saleId: string) => {
    const now = new Date();
    setState((prev) => {
      const sale = prev.sales.find((s) => s.id === saleId);
      if (!sale) return prev;
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'vente',
              `${actor.name} a annulé la vente de ${sale.quantity} ${sale.medicineName} à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;

      return {
        ...prev,
        medicines: prev.medicines.map((m) =>
          m.id === sale.medicineId
            ? {
                ...m,
                quantity: m.quantity + sale.quantity,
                updatedAt: now.toISOString(),
              }
            : m
        ),
        sales: prev.sales.filter((s) => s.id !== saleId),
        activityLogs: nextLogs,
      };
    });
  };

  const handleAddMember = (payload: {
    name: string;
    phone: string;
    password: string;
    role: UserRole;
  }) => {
    const now = new Date();
    const newMember: TeamMember = {
      id: generateId('usr'),
      accountId: state.activePharmaAccountId,
      name: payload.name,
      phone: payload.phone,
      password: payload.password,
      role: payload.role,
      active: true,
      createdAt: now.toISOString(),
    };
    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'equipe',
              `${actor.name} a créé le compte de ${payload.name} à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;
      return {
        ...prev,
        members: [...prev.members, newMember],
        activityLogs: nextLogs,
      };
    });
  };

  const handleUpdateMember = (
    id: string,
    payload: {
      name: string;
      phone: string;
      password: string;
      role: UserRole;
    }
  ) => {
    const now = new Date();
    setState((prev) => {
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs = actor
        ? [
            makeLog(
              prev.activePharmaAccountId,
              actor,
              'equipe',
              `${actor.name} a modifié le compte de ${payload.name} à ${formatHourMinuteFR(now)}`
            ),
            ...prev.activityLogs,
          ]
        : prev.activityLogs;
      return {
        ...prev,
        members: prev.members.map((m) =>
          m.id === id ? { ...m, ...payload } : m
        ),
        activityLogs: nextLogs,
      };
    });
  };

  const handleToggleMemberActive = (id: string, active: boolean) => {
    const now = new Date();
    setState((prev) => {
      const target = prev.members.find((m) => m.id === id);
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs =
        actor && target
          ? [
              makeLog(
                prev.activePharmaAccountId,
                actor,
                'equipe',
                `${actor.name} a ${active ? 'réactivé' : 'désactivé'} le compte de ${target.name} à ${formatHourMinuteFR(now)}`
              ),
              ...prev.activityLogs,
            ]
          : prev.activityLogs;
      return {
        ...prev,
        members: prev.members.map((m) => (m.id === id ? { ...m, active } : m)),
        currentUserId:
          !active && prev.currentUserId === id ? null : prev.currentUserId,
        activityLogs: nextLogs,
      };
    });
  };

  const handleDeleteMember = (id: string) => {
    const now = new Date();
    setState((prev) => {
      const target = prev.members.find((m) => m.id === id);
      const actor = prev.members.find((m) => m.id === prev.currentUserId);
      const nextLogs =
        actor && target
          ? [
              makeLog(
                prev.activePharmaAccountId,
                actor,
                'equipe',
                `${actor.name} a supprimé le compte de ${target.name} à ${formatHourMinuteFR(now)}`
              ),
              ...prev.activityLogs,
            ]
          : prev.activityLogs;
      return {
        ...prev,
        members: prev.members.filter((m) => m.id !== id),
        currentUserId: prev.currentUserId === id ? null : prev.currentUserId,
        activityLogs: nextLogs,
      };
    });
  };

  const handleOpenAccountSpace = (account: PharmacyAccount) => {
    const owner = state.members.find(
      (m) => m.accountId === account.id && m.role === 'proprietaire' && m.active
    );
    setState((prev) => ({
      ...prev,
      activePharmaAccountId: account.id,
      currentUserId: owner?.id ?? null,
    }));
    setView('pharmapro');
  };

  // --- 7 Nouvelles fonctionnalités ---
  const handleAddHealthRecord = (
    clientId: string,
    record: Omit<HealthRecord, 'id'>
  ) => {
    const newRecord: HealthRecord = {
      ...record,
      id: generateId('hr'),
    };
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? { ...c, healthRecords: [newRecord, ...(c.healthRecords ?? [])] }
          : c
      ),
    }));
  };

  const handleUpdateAllergies = (clientId: string, allergies: string[]) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId ? { ...c, allergies } : c
      ),
    }));
  };

  const handleToggleWhatsappReminders = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === (activePharma?.id ?? prev.activePharmaAccountId)
          ? { ...acc, whatsappRemindersEnabled: enabled }
          : acc
      ),
    }));
  };

  const handleUpdateWhatsappTemplate = (template: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === (activePharma?.id ?? prev.activePharmaAccountId)
          ? { ...acc, whatsappTemplate: template }
          : acc
      ),
    }));
  };

  const handleSendWhatsappReminder = (client: PhClient, messageText: string) => {
    const accId = activePharma?.id ?? state.activePharmaAccountId;
    const now = new Date();
    const dateLabel = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}`;
    const newLog: WhatsAppReminderLog = {
      id: generateId('wa'),
      accountId: accId,
      clientId: client.id,
      clientName: client.name,
      clientPhone: client.phone,
      disease: client.diseases[0] ?? 'Suivi chronique',
      medicineName: client.usualMedicines[0] ?? 'Renouvellement mensuel',
      messageText,
      sentAt: now.toISOString(),
      dateLabel,
      status: 'en_attente',
    };
    setState((prev) => ({
      ...prev,
      whatsappReminders: [newLog, ...(prev.whatsappReminders ?? [])],
    }));
  };

  const handleSimulateWhatsappReplyYes = (reminderId: string) => {
    const reminder = (state.whatsappReminders ?? []).find(
      (r) => r.id === reminderId
    );
    if (!reminder) return;
    const accId = reminder.accountId || activePharma?.id || state.activePharmaAccountId;
    const client = state.clients.find((c) => c.id === reminder.clientId);
    const accMeds = state.medicines.filter(
      (m) => m.accountId === accId && m.quantity > 0
    );

    const matchedItems: CartSaleItem[] = [];
    const targetNames = [
      reminder.medicineName,
      ...(client?.usualMedicines ?? []),
    ].filter(Boolean);

    for (const rawName of targetNames) {
      const token = rawName.toLowerCase().split(' ')[0];
      const found = accMeds.find(
        (m) =>
          m.name.toLowerCase().includes(token) &&
          !matchedItems.some((i) => i.medicineId === m.id)
      );
      if (found) {
        matchedItems.push({
          medicineId: found.id,
          medicineName: found.name,
          quantity: 1,
          unitPrice: found.sellingPrice,
        });
      }
    }
    if (matchedItems.length === 0 && accMeds[0]) {
      matchedItems.push({
        medicineId: accMeds[0].id,
        medicineName: accMeds[0].name,
        quantity: 1,
        unitPrice: accMeds[0].sellingPrice,
      });
    }

    setState((prev) => ({
      ...prev,
      whatsappReminders: (prev.whatsappReminders ?? []).map((r) =>
        r.id === reminderId ? { ...r, status: 'oui' as const } : r
      ),
    }));

    if (matchedItems.length > 0) {
      setPendingCartItems(matchedItems);
      setHomeWhatsappOpen(false);
      setView('pharmapro');
    }
  };

  const handleRegisterWithReferral = (payload: {
    referralCode: string;
    friendName: string;
    friendPhone: string;
    friendDistrict: string;
  }): { ok: boolean; message: string } => {
    const codeNorm = payload.referralCode.trim().toLowerCase();
    const accId = activePharma?.id ?? state.activePharmaAccountId;
    const referrer = state.clients.find(
      (c) =>
        c.accountId === accId &&
        (c.referralCode ?? '').trim().toLowerCase() === codeNorm
    );
    if (!referrer) {
      return {
        ok: false,
        message: 'Code de parrainage introuvable. Vérifiez par ex. Marie123.',
      };
    }
    const cleanFirst =
      payload.friendName.trim().split(' ')[0].replace(/[^a-zA-Z0-9]/g, '') ||
      'Ami';
    const newClient: PhClient = {
      id: generateId('client'),
      accountId: accId,
      name: payload.friendName.trim(),
      phone: payload.friendPhone.trim(),
      district: payload.friendDistrict.trim() || 'Brazzaville',
      diseases: [],
      usualMedicines: [],
      loyaltyPoints: 500,
      prescriptions: [],
      referralCode: `${cleanFirst}${Math.floor(100 + Math.random() * 899)}`,
      referredCount: 0,
      referredBy: referrer.name,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      clients: [
        newClient,
        ...prev.clients.map((c) =>
          c.id === referrer.id
            ? {
                ...c,
                loyaltyPoints: (c.loyaltyPoints ?? 0) + 500,
                referredCount: (c.referredCount ?? 0) + 1,
              }
            : c
        ),
      ],
    }));
    return {
      ok: true,
      message: `Bravo ! ${referrer.name} et ${newClient.name} ont reçu +500 points chacun.`,
    };
  };

  const handleCreateAppointment = (payload: {
    clientName: string;
    clientPhone: string;
    date: string;
    time: string;
    motif: AppointmentMotif;
  }) => {
    const newAppt: PharmacistAppointment = {
      id: generateId('rdv'),
      accountId: activePharma?.id ?? state.activePharmaAccountId,
      clientName: payload.clientName,
      clientPhone: payload.clientPhone,
      date: payload.date,
      time: payload.time,
      motif: payload.motif,
      status: 'en_attente',
      reminderSent: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      appointments: [newAppt, ...(prev.appointments ?? [])],
    }));
  };

  const handleUpdateAppointmentStatus = (
    id: string,
    status: PharmacistAppointment['status'],
    newDate?: string,
    newTime?: string
  ) => {
    setState((prev) => ({
      ...prev,
      appointments: (prev.appointments ?? []).map((a) =>
        a.id === id
          ? {
              ...a,
              status,
              date: newDate ?? a.date,
              time: newTime ?? a.time,
            }
          : a
      ),
    }));
  };

  const handleMarkAppointmentReminderSent = (id: string) => {
    setState((prev) => ({
      ...prev,
      appointments: (prev.appointments ?? []).map((a) =>
        a.id === id ? { ...a, reminderSent: true } : a
      ),
    }));
  };

  const handleAddBaby = (payload: {
    babyName: string;
    parentName: string;
    parentPhone: string;
    birthDate: string;
    weightKg: number;
  }) => {
    const newBaby: BabyProfile = {
      id: generateId('baby'),
      accountId: activePharma?.id ?? state.activePharmaAccountId,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      babyProfiles: [newBaby, ...(prev.babyProfiles ?? [])],
    }));
  };

  const handleReserveVaccine = (babyId: string, label: string) => {
    setState((prev) => ({
      ...prev,
      babyProfiles: (prev.babyProfiles ?? []).map((b) =>
        b.id === babyId
          ? { ...b, lastVaccineReserved: label }
          : b
      ),
    }));
  };

  const handleOrderBabyPack = (items: CartSaleItem[]) => {
    setPendingCartItems(items);
  };

  const handleCreateTontine = (payload: {
    name: string;
    monthlyAmount: number;
    maxMembers: number;
  }) => {
    const newTontine: HealthTontine = {
      id: generateId('tont'),
      accountId: activePharma?.id ?? state.activePharmaAccountId,
      name: payload.name,
      monthlyAmount: payload.monthlyAmount,
      maxMembers: payload.maxMembers,
      currentWinnerName: 'À tirer au sort',
      currentPotAmount: payload.monthlyAmount * payload.maxMembers,
      members: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      tontines: [newTontine, ...(prev.tontines ?? [])],
    }));
  };

  const handleAddTontineMember = (
    tontineId: string,
    payload: { name: string; phone: string }
  ) => {
    setState((prev) => ({
      ...prev,
      tontines: (prev.tontines ?? []).map((t) =>
        t.id === tontineId
          ? {
              ...t,
              members: [
                ...t.members,
                {
                  id: generateId('tm'),
                  name: payload.name,
                  phone: payload.phone,
                  paidThisMonth: false,
                  alreadyWon: false,
                },
              ],
            }
          : t
      ),
    }));
  };

  const handlePayTontineContribution = (
    tontineId: string,
    memberId: string,
    method: PaymentMethod
  ) => {
    setState((prev) => ({
      ...prev,
      tontines: (prev.tontines ?? []).map((t) =>
        t.id === tontineId
          ? {
              ...t,
              members: t.members.map((m) =>
                m.id === memberId
                  ? { ...m, paidThisMonth: true, paymentMethod: method }
                  : m
              ),
            }
          : t
      ),
    }));
  };

  const handlePickMonthlyWinner = (tontineId: string, memberId?: string) => {
    const monthLabel = new Date().toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric',
    });
    setState((prev) => ({
      ...prev,
      tontines: (prev.tontines ?? []).map((t) => {
        if (t.id !== tontineId) return t;
        const candidates = t.members.filter((m) => !m.alreadyWon);
        const chosen = memberId
          ? t.members.find((m) => m.id === memberId)
          : candidates.find((m) => m.isNextMonthWinner) ?? candidates[0];
        if (!chosen) return t;
        return {
          ...t,
          currentWinnerName: chosen.name,
          currentPotAmount:
            t.monthlyAmount * Math.max(t.maxMembers, t.members.length),
          members: t.members.map((m) =>
            m.id === chosen.id
              ? {
                  ...m,
                  alreadyWon: true,
                  wonMonthLabel: monthLabel,
                  isNextMonthWinner: false,
                }
              : m
          ),
        };
      }),
    }));
  };

  const handleSetNextMonthWinner = (tontineId: string, memberId: string) => {
    setState((prev) => ({
      ...prev,
      tontines: (prev.tontines ?? []).map((t) =>
        t.id === tontineId
          ? {
              ...t,
              members: t.members.map((m) => ({
                ...m,
                isNextMonthWinner: m.id === memberId,
              })),
            }
          : t
      ),
    }));
  };

  const handleToggleOnDutyToday = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === (activePharma?.id ?? prev.activePharmaAccountId)
          ? { ...acc, isOnDutyToday: enabled }
          : acc
      ),
    }));
  };

  return (
    <>
      {view === 'accueil' && (
        <LandingView
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigate={setView}
          onOpenSubscribe={openSubscribe}
          onOpenScanPrescription={() => setScanOpen(true)}
          onOpenDeliveryOrder={() => setDeliveryOpen(true)}
          onOpenOnDutyPharmacies={() => setOnDutyOpen(true)}
          onOpenHealthBook={() => setHealthBookOpen(true)}
          onOpenReferral={() => setReferralOpen(true)}
          onOpenAppointment={() => setAppointmentOpen(true)}
          onOpenBabySpace={() => setBabyOpen(true)}
          onOpenTontine={() => setTontineOpen(true)}
          onOpenWhatsAppReminders={() => setHomeWhatsappOpen(true)}
        />
      )}

      {view === 'pharmapro' &&
        (activePharma ? (
          currentUser ? (
            <PharmaWorkspace
              theme={theme}
              onToggleTheme={toggleTheme}
              onSetTheme={setTheme}
              activeAccount={activePharma}
              currentUser={currentUser}
              members={state.members}
              activityLogs={state.activityLogs}
              medicines={state.medicines}
              sales={state.sales}
              payments={state.payments}
              requests={state.requests}
              clients={state.clients}
              chronicSubscriptions={state.chronicSubscriptions}
              supplierOrders={state.supplierOrders ?? []}
              deliveryOrders={state.deliveryOrders ?? []}
              whatsappReminders={state.whatsappReminders ?? []}
              appointments={state.appointments ?? []}
              babyProfiles={state.babyProfiles ?? []}
              tontines={state.tontines ?? []}
              pendingCartItems={pendingCartItems}
              onClearPendingCartItems={() => setPendingCartItems([])}
              onOpenScanPrescription={() => setScanOpen(true)}
              onLogout={handleLogout}
              onNavigate={setView}
              onSubmitRenewalRequest={handleSubmitRenewalRequest}
              onAddMedicine={handleAddMedicine}
              onUpdateMedicine={handleUpdateMedicine}
              onDeleteMedicine={handleDeleteMedicine}
              onApplyInventory={handleApplyInventory}
              onRecordSale={handleRecordSale}
              onRecordCartSale={handleRecordCartSale}
              onCancelSale={handleCancelSale}
              onAddClient={handleAddClient}
              onAddPrescription={handleAddPrescription}
              onAddSubscription={handleAddSubscription}
              onTogglePrepared={handleTogglePrepared}
              onCreateSupplierOrder={handleCreateSupplierOrder}
              onMarkSupplierOrderReceived={handleMarkSupplierOrderReceived}
              onToggleAutoOrder={handleToggleAutoOrder}
              onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onToggleMemberActive={handleToggleMemberActive}
              onDeleteMember={handleDeleteMember}
              onAddHealthRecord={handleAddHealthRecord}
              onUpdateAllergies={handleUpdateAllergies}
              onToggleWhatsappReminders={handleToggleWhatsappReminders}
              onUpdateWhatsappTemplate={handleUpdateWhatsappTemplate}
              onSendWhatsappReminder={handleSendWhatsappReminder}
              onSimulateWhatsappReplyYes={handleSimulateWhatsappReplyYes}
              onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
              onMarkAppointmentReminderSent={handleMarkAppointmentReminderSent}
              onAddBaby={handleAddBaby}
              onReserveVaccine={handleReserveVaccine}
              onOrderBabyPack={handleOrderBabyPack}
              onCreateTontine={handleCreateTontine}
              onAddTontineMember={handleAddTontineMember}
              onPayTontineContribution={handlePayTontineContribution}
              onPickMonthlyWinner={handlePickMonthlyWinner}
              onSetNextMonthWinner={handleSetNextMonthWinner}
              onToggleOnDutyToday={handleToggleOnDutyToday}
            />
          ) : (
            <PharmacyLoginView
              theme={theme}
              onToggleTheme={toggleTheme}
              accounts={state.accounts}
              members={state.members}
              initialAccountId={activePharma.id}
              onLoginSuccess={handleLoginSuccess}
              onNavigate={setView}
            />
          )
        ) : (
          <div className="min-h-screen bg-page text-body flex items-center justify-center p-6">
            <div className="bg-card border border-line rounded-2xl p-8 text-center max-w-md space-y-4">
              <h2 className="text-xl font-bold text-title">
                Aucune pharmacie enregistrée
              </h2>
              <p className="text-sm text-muted">
                Faites une demande d’abonnement pour que le Super Admin active
                votre pharmacie.
              </p>
              <button
                onClick={openSubscribe}
                className="gold-btn px-6 py-3 rounded-xl text-sm font-bold cursor-pointer"
              >
                Faire une demande d’abonnement
              </button>
            </div>
          </div>
        ))}

      {view === 'superadmin' && (
        <SuperAdminPanel
          theme={theme}
          onToggleTheme={toggleTheme}
          accounts={state.accounts}
          members={state.members}
          payments={state.payments}
          requests={state.requests}
          isAuthenticated={adminAuthenticated}
          onAuthenticate={() => setAdminAuthenticated(true)}
          onLogout={() => {
            setAdminAuthenticated(false);
            setView('accueil');
          }}
          onNavigate={setView}
          onAdminCreatePharmacy={handleAdminCreatePharmacy}
          onValidateRenewalRequest={handleValidateRenewalRequest}
          onRefuseRequest={handleRefuseRequest}
          onMarkInstallationPaid={handleMarkInstallationPaid}
          onUpdateOnboarding={handleUpdateOnboarding}
          onActivatePlan={handleActivatePlan}
          onToggleBlocked={handleToggleBlocked}
          onDeleteAccount={handleDeleteAccount}
          onSetTrialDaysLeft={handleSetTrialDaysLeft}
          onOpenAccountSpace={handleOpenAccountSpace}
        />
      )}

      <SubscribeModal
        open={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
        onSubmitRequest={handleSubmitNewRequest}
      />

      <ScanPrescriptionModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        medicines={state.medicines.filter(
          (m) => m.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        onAddToCart={(items) => {
          setPendingCartItems(items);
          setView('pharmapro');
        }}
      />

      <DeliveryOrderModal
        open={deliveryOpen}
        onClose={() => setDeliveryOpen(false)}
        pharmacyName={activePharma?.name ?? 'Pharmacie de la Paix'}
        pharmacyAccountId={activePharma?.id ?? state.activePharmaAccountId}
        medicines={state.medicines.filter(
          (m) => m.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        latestDeliveryOrder={
          (state.deliveryOrders ?? []).find(
            (d) => d.id === latestDeliveryOrderId
          ) ??
          (state.deliveryOrders ?? [])[0] ??
          null
        }
        onCreateDeliveryOrder={handleCreateDeliveryOrder}
      />

      {activePharma && (
        <OnDutyPharmaciesModal
          open={onDutyOpen}
          onClose={() => setOnDutyOpen(false)}
          activeAccount={activePharma}
        />
      )}

      <ClientHealthBookModal
        open={healthBookOpen}
        onClose={() => setHealthBookOpen(false)}
        clients={state.clients.filter(
          (c) => c.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
      />

      <ReferralModal
        open={referralOpen}
        onClose={() => setReferralOpen(false)}
        clients={state.clients.filter(
          (c) => c.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        onRegisterWithReferral={handleRegisterWithReferral}
      />

      <AppointmentModal
        open={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
        pharmacyName={activePharma?.name ?? 'Pharmacie de la Paix'}
        onCreateAppointment={handleCreateAppointment}
      />

      <BabySpaceModal
        open={babyOpen}
        onClose={() => setBabyOpen(false)}
        medicines={state.medicines.filter(
          (m) => m.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        babies={(state.babyProfiles ?? []).filter(
          (b) => b.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        onAddBaby={handleAddBaby}
        onReserveVaccine={handleReserveVaccine}
        onOrderBabyPack={handleOrderBabyPack}
      />

      <TontineClientModal
        open={tontineOpen}
        onClose={() => setTontineOpen(false)}
        tontines={(state.tontines ?? []).filter(
          (t) => t.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        onPayTontineContribution={handlePayTontineContribution}
      />

      <WhatsAppRemindersModal
        open={homeWhatsappOpen}
        onClose={() => setHomeWhatsappOpen(false)}
        clients={state.clients.filter(
          (c) => c.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        reminders={(state.whatsappReminders ?? []).filter(
          (w) => w.accountId === (activePharma?.id ?? state.activePharmaAccountId)
        )}
        enabled={activePharma?.whatsappRemindersEnabled ?? true}
        template={
          activePharma?.whatsappTemplate ??
          'Bonjour {nom}, ton médicament {maladie} finit demain, tu veux qu’on te prépare le renouvellement ? Réponds OUI'
        }
        onToggleEnabled={handleToggleWhatsappReminders}
        onUpdateTemplate={handleUpdateWhatsappTemplate}
        onSendReminder={handleSendWhatsappReminder}
        onSimulateReplyYes={handleSimulateWhatsappReplyYes}
      />
    </>
  );
}
