import { useEffect, useState } from 'react';
import {
  ActivityLog,
  AppState,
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
import { addDays, startOfDay, toDateInputValue } from './lib/format';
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
  }): Sale | null => {
    if (!currentUser) return null;
    const med = state.medicines.find((m) => m.id === payload.medicineId);
    if (!med || med.quantity < payload.quantity) return null;

    const now = new Date();
    const sale: Sale = {
      id: generateId('sale'),
      accountId: state.activePharmaAccountId,
      medicineId: med.id,
      medicineName: med.name,
      quantity: payload.quantity,
      unitPrice: med.sellingPrice,
      unitCost: med.purchasePrice,
      totalPrice: med.sellingPrice * payload.quantity,
      profit: (med.sellingPrice - med.purchasePrice) * payload.quantity,
      paymentMethod: payload.paymentMethod,
      sellerId: currentUser.id,
      sellerName: currentUser.name,
      createdAt: now.toISOString(),
    };

    const logEntry = makeLog(
      state.activePharmaAccountId,
      currentUser,
      'vente',
      `${currentUser.name} a vendu ${payload.quantity} ${med.name} à ${formatHourMinuteFR(now)}`
    );

    setState((prev) => ({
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
    }));

    return sale;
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

  return (
    <>
      {view === 'accueil' && (
        <LandingView
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigate={setView}
          onOpenSubscribe={openSubscribe}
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
              onLogout={handleLogout}
              onNavigate={setView}
              onSubmitRenewalRequest={handleSubmitRenewalRequest}
              onAddMedicine={handleAddMedicine}
              onUpdateMedicine={handleUpdateMedicine}
              onDeleteMedicine={handleDeleteMedicine}
              onApplyInventory={handleApplyInventory}
              onRecordSale={handleRecordSale}
              onCancelSale={handleCancelSale}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onToggleMemberActive={handleToggleMemberActive}
              onDeleteMember={handleDeleteMember}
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
    </>
  );
}
