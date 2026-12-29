import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  CreditCard,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Sun,
  Users,
} from 'lucide-react';
import {
  ActivityLog,
  Medicine,
  PaymentMethod,
  PaymentRecord,
  PharmacyAccount,
  PharmaTab,
  ROLE_LABELS,
  ROLE_SHORT_LABELS,
  Sale,
  SubscriptionPlan,
  SubscriptionRequest,
  TeamMember,
  TopView,
  UserRole,
} from '../types';
import {
  computeAccountAccess,
  formatDateFR,
  formatFCFA,
  getExpiryStatus,
  isSameDay,
} from '../lib/format';
import { getRolePermissions } from '../lib/permissions';
import { PharmacyCrossMark } from './PharmaLogo';
import { ThemeMode, ThemeToggle } from './ThemeToggle';
import { PharmacyWatermark } from './PharmacyWatermark';
import { DiscreetAdminFooter } from './DiscreetAdminFooter';
import {
  BlockedPharmacyScreen,
  PendingInstallationScreen,
  RenewalRequestModal,
  SubscriptionManagementPanel,
  SubscriptionTopBanner,
  TrialExpiredGate,
} from './SubscriptionBannerAndGate';
import { StocksSection } from './pharma/StocksSection';
import { ExpiryAlertsSection } from './pharma/ExpiryAlertsSection';
import { SalesSection } from './pharma/SalesSection';
import { TeamSection } from './pharma/TeamSection';
import { ActivityLogSection } from './pharma/ActivityLogSection';
import { InventorySection } from './pharma/InventorySection';

interface PharmaWorkspaceProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSetTheme: (mode: ThemeMode) => void;
  activeAccount: PharmacyAccount;
  currentUser: TeamMember;
  members: TeamMember[];
  activityLogs: ActivityLog[];
  medicines: Medicine[];
  sales: Sale[];
  payments: PaymentRecord[];
  requests: SubscriptionRequest[];
  onLogout: () => void;
  onNavigate: (view: TopView) => void;
  onSubmitRenewalRequest: (payload: {
    accountId: string;
    pharmacyName: string;
    requestedPlan: SubscriptionPlan;
    paymentMethod: PaymentMethod;
  }) => void;
  onAddMedicine: (med: Omit<Medicine, 'id' | 'accountId' | 'updatedAt'>) => void;
  onUpdateMedicine: (id: string, med: Omit<Medicine, 'id' | 'accountId' | 'updatedAt'>) => void;
  onDeleteMedicine: (id: string) => void;
  onApplyInventory: (adjustments: { medicineId: string; newQuantity: number }[]) => void;
  onRecordSale: (payload: {
    medicineId: string;
    quantity: number;
    paymentMethod: PaymentMethod;
  }) => Sale | null;
  onCancelSale: (saleId: string) => void;
  onAddMember: (payload: {
    name: string;
    phone: string;
    password: string;
    role: UserRole;
  }) => void;
  onUpdateMember: (
    id: string,
    payload: {
      name: string;
      phone: string;
      password: string;
      role: UserRole;
    }
  ) => void;
  onToggleMemberActive: (id: string, active: boolean) => void;
  onDeleteMember: (id: string) => void;
}

const ALL_NAV_ITEMS: {
  id: PharmaTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Tableau', icon: LayoutDashboard },
  { id: 'stocks', label: 'Stocks', icon: Package },
  { id: 'inventaire', label: 'Inventaire', icon: ClipboardCheck },
  { id: 'peremptions', label: 'Péremptions', icon: AlertTriangle },
  { id: 'ventes', label: 'Ventes', icon: ShoppingCart },
  { id: 'equipe', label: 'Mon Équipe', icon: Users },
  { id: 'journal', label: 'Journal', icon: History },
  { id: 'abonnement', label: 'Abonnement', icon: CreditCard },
  { id: 'parametres', label: 'Paramètres', icon: Settings },
];

export function PharmaWorkspace({
  theme,
  onToggleTheme,
  onSetTheme,
  activeAccount,
  currentUser,
  members,
  activityLogs,
  medicines,
  sales,
  payments,
  requests,
  onLogout,
  onNavigate,
  onSubmitRenewalRequest,
  onAddMedicine,
  onUpdateMedicine,
  onDeleteMedicine,
  onApplyInventory,
  onRecordSale,
  onCancelSale,
  onAddMember,
  onUpdateMember,
  onToggleMemberActive,
  onDeleteMember,
}: PharmaWorkspaceProps) {
  const permissions = useMemo(
    () => getRolePermissions(currentUser.role),
    [currentUser.role]
  );

  const [tab, setTab] = useState<PharmaTab>(permissions.defaultTab);
  const [renewalModalOpen, setRenewalModalOpen] = useState(false);
  const [renewalInitialPlan, setRenewalInitialPlan] =
    useState<SubscriptionPlan>('mensuel');

  useEffect(() => {
    setTab(permissions.defaultTab);
  }, [currentUser.id, permissions.defaultTab]);

  const accountMedicines = useMemo(
    () => medicines.filter((m) => m.accountId === activeAccount.id),
    [medicines, activeAccount.id]
  );
  const accountSales = useMemo(
    () => sales.filter((s) => s.accountId === activeAccount.id),
    [sales, activeAccount.id]
  );
  const accountMembers = useMemo(
    () => members.filter((m) => m.accountId === activeAccount.id),
    [members, activeAccount.id]
  );
  const accountLogs = useMemo(
    () => activityLogs.filter((l) => l.accountId === activeAccount.id),
    [activityLogs, activeAccount.id]
  );

  const access = computeAccountAccess(activeAccount);

  const kpis = useMemo(() => {
    const totalUnits = accountMedicines.reduce((sum, m) => sum + m.quantity, 0);
    const totalStockValue = accountMedicines.reduce(
      (sum, m) => sum + m.quantity * m.sellingPrice,
      0
    );
    const totalPurchaseValue = accountMedicines.reduce(
      (sum, m) => sum + m.quantity * m.purchasePrice,
      0
    );
    const today = new Date();
    const todayAllSales = accountSales.filter((s) => isSameDay(s.createdAt, today));
    const salesToday = todayAllSales.reduce((sum, s) => sum + s.totalPrice, 0);
    const profitToday = todayAllSales.reduce((sum, s) => sum + s.profit, 0);

    const myTodaySales = todayAllSales.filter((s) => s.sellerId === currentUser.id);
    const mySalesTodayTotal = myTodaySales.reduce((sum, s) => sum + s.totalPrice, 0);

    const expiryAlertCount = accountMedicines.filter((m) => {
      const st = getExpiryStatus(m.expirationDate);
      return st.level === 'perime' || st.level === 'rouge';
    }).length;
    const outOfStockMeds = accountMedicines.filter((m) => m.quantity === 0);
    const lowStockMeds = accountMedicines.filter((m) => m.quantity < 10);
    const urgentExpiryMeds = accountMedicines
      .map((m) => ({ med: m, status: getExpiryStatus(m.expirationDate) }))
      .filter((x) => x.status.level === 'perime' || x.status.level === 'rouge')
      .sort((a, b) => a.status.daysLeft - b.status.daysLeft);

    return {
      totalUnits,
      totalStockValue,
      totalPurchaseValue,
      salesToday,
      profitToday,
      todayAllSalesCount: todayAllSales.length,
      mySalesTodayTotal,
      mySalesTodayCount: myTodaySales.length,
      expiryAlertCount,
      outOfStockMeds,
      lowStockMeds,
      urgentExpiryMeds,
    };
  }, [accountMedicines, accountSales, currentUser.id]);

  const openRenewalModal = (plan: SubscriptionPlan = 'mensuel') => {
    setRenewalInitialPlan(plan);
    setRenewalModalOpen(true);
  };

  const hasPendingRenewal = requests.some(
    (r) =>
      r.kind === 'reabonnement' &&
      r.accountId === activeAccount.id &&
      r.status === 'en_attente'
  );

  const navItems = ALL_NAV_ITEMS.filter((item) =>
    permissions.allowedTabs.includes(item.id)
  );

  const isTabAllowed = permissions.allowedTabs.includes(tab);

  return (
    <div className="relative min-h-screen bg-page text-body flex flex-col">
      {tab !== 'ventes' && <PharmacyWatermark variant="default" />}
      {/* Header fixe Vert émeraude (#0E7A4D) / Noir (#07130D), texte blanc */}
      <header className="sticky top-0 z-30 bg-chrome text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => onNavigate('accueil')}
              className="flex items-center gap-2 text-base font-display font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PharmacyCrossMark className="w-7 h-7 shrink-0" />
              <span className="hidden sm:inline">PharmaPro Congo</span>
            </button>

            <div className="min-w-0 pl-2 border-l border-white/20">
              <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[160px] sm:max-w-[260px]">
                {activeAccount.name}
              </div>
              <div className="text-[11px] text-[#FACC15] font-semibold truncate">
                {currentUser.name} · {ROLE_SHORT_LABELS[currentUser.role]}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm shrink-0">
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/25 text-white hover:bg-[#B42318] text-xs font-semibold whitespace-nowrap cursor-pointer"
              title="Déconnexion"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
            <button
              onClick={() => onNavigate('accueil')}
              className="p-2 rounded-lg text-white/90 hover:text-[#FACC15] hover:bg-white/10 cursor-pointer"
              aria-label="Accueil"
              title="Accueil"
            >
              <Home className="w-4 h-4" />
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {permissions.canManageSubscription && (
        <SubscriptionTopBanner
          account={activeAccount}
          onRequestRenewal={() => openRenewalModal('mensuel')}
        />
      )}

      {access.state === 'bloque' ? (
        <BlockedPharmacyScreen account={activeAccount} />
      ) : access.state === 'en_cours_installation' ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-card border border-[#F7D7A8] dark:border-[#92400E] rounded-2xl p-6 sm:p-8 max-w-lg w-full space-y-4">
            <h2 className="text-xl font-bold text-title">
              En cours d’installation
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Votre pharmacie <strong className="text-title">{activeAccount.name}</strong>{' '}
              est en cours de mise en place. Les 14 jours d’essai gratuit
              démarreront automatiquement dès que les 3 étapes ci-dessous seront
              validées par l’équipe PharmaPro Congo :
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2 text-body">
                <span>{activeAccount.installationDone ? '✅' : '⏳'}</span>
                <span>Installation de l’application</span>
              </li>
              <li className="flex items-center gap-2 text-body">
                <span>{activeAccount.commissioningDone ? '✅' : '⏳'}</span>
                <span>Mise en service (compte + stock)</span>
              </li>
              <li className="flex items-center gap-2 text-body">
                <span>{activeAccount.trainingDone ? '✅' : '⏳'}</span>
                <span>Formation (Propriétaire + Gérant formés)</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={onLogout}
              className="emerald-btn px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Retour à la connexion
            </button>
          </div>
        </div>
      ) : access.state === 'en_attente_installation' ? (
        <PendingInstallationScreen account={activeAccount} />
      ) : access.state === 'essai_termine' || access.state === 'abonnement_expire' ? (
        permissions.canManageSubscription ? (
          <TrialExpiredGate
            account={activeAccount}
            onRequestRenewal={openRenewalModal}
            hasPendingRenewal={hasPendingRenewal}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="bg-card border border-line rounded-2xl p-8 max-w-md text-center space-y-4">
              <ShieldAlert className="w-10 h-10 text-[#B42318] dark:text-[#FCA5A5] mx-auto" />
              <h2 className="text-xl font-bold text-title">
                Abonnement expiré
              </h2>
              <p className="text-sm text-muted">
                Accès refusé, demandez au propriétaire de renouveler l’abonnement
                PharmaPro Congo pour continuer.
              </p>
              <button
                onClick={onLogout}
                className="emerald-btn px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        )
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row">
          {/* Menu latéral Desktop adapté au rôle */}
          <aside className="relative z-20 hidden lg:flex lg:flex-col lg:w-60 shrink-0 bg-chrome text-white p-4 gap-1.5 border-r border-white/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4AF37] text-[#111111]'
                      : 'text-white/90 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.id === 'peremptions' && kpis.expiryAlertCount > 0 && (
                    <span
                      className={`font-mono text-xs font-bold ${
                        active ? 'text-[#111111]' : 'text-[#FCD34D]'
                      }`}
                    >
                      {kpis.expiryAlertCount}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="mt-auto pt-4 border-t border-white/15">
              <button
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white/90 hover:bg-[#B42318] hover:text-white cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                Changer d’utilisateur
              </button>
            </div>
          </aside>

          <main
            key={`${activeAccount.id}-${currentUser.id}`}
            className="relative z-10 flex-1 min-w-0 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10"
          >
            {!isTabAllowed ? (
              <div className="bg-card border border-[#F5C2C0] dark:border-[#7F1D1D] rounded-2xl p-8 text-center max-w-lg mx-auto space-y-4">
                <ShieldAlert className="w-10 h-10 text-[#B42318] dark:text-[#FCA5A5] mx-auto" />
                <h2 className="text-xl font-bold text-title">
                  Accès refusé, demandez au propriétaire
                </h2>
                <p className="text-sm text-muted">
                  Votre rôle ({ROLE_LABELS[currentUser.role]}) ne permet pas
                  d’ouvrir cette rubrique.
                </p>
                <button
                  onClick={() => setTab(permissions.defaultTab)}
                  className="emerald-btn px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Revenir à mon espace
                </button>
              </div>
            ) : (
              <>
                {tab === 'dashboard' && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-title tracking-tight">
                          {activeAccount.name}
                        </h1>
                        <p className="text-sm text-muted mt-1">
                          Bonjour <strong className="text-body">{currentUser.name}</strong> ·{' '}
                          {ROLE_LABELS[currentUser.role]} · {activeAccount.district},{' '}
                          {activeAccount.city}
                        </p>
                      </div>
                      {permissions.canSell ? (
                        <button
                          onClick={() => setTab('ventes')}
                          className="emerald-btn px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                        >
                          <ShoppingCart className="w-4 h-4" />
                          Nouvelle vente
                        </button>
                      ) : (
                        <button
                          onClick={() => setTab('inventaire')}
                          className="emerald-btn px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                        >
                          <ClipboardCheck className="w-4 h-4" />
                          Faire un inventaire
                        </button>
                      )}
                    </div>

                    {/* KPIs strictement filtrés selon le rôle */}
                    {currentUser.role === 'proprietaire' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                        <div className="bg-card border border-line rounded-2xl p-5">
                          <div className="text-xs font-medium text-muted">
                            Total ventes du jour
                          </div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-title mt-2">
                            {formatFCFA(kpis.salesToday)}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            {kpis.todayAllSalesCount} vente(s) aujourd’hui
                          </div>
                        </div>

                        <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-2xl p-5">
                          <div className="text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
                            Bénéfice total du jour
                          </div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7] mt-2">
                            {formatFCFA(kpis.profitToday)}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            Prix de vente − Prix d’achat
                          </div>
                        </div>

                        <div className="bg-card border border-line rounded-2xl p-5">
                          <div className="text-xs font-medium text-muted">
                            Valeur du stock
                          </div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-title mt-2">
                            {formatFCFA(kpis.totalStockValue)}
                          </div>
                          <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                            Achat : {formatFCFA(kpis.totalPurchaseValue)} · {kpis.totalUnits} u.
                          </div>
                        </div>

                        <div
                          className={`rounded-2xl p-5 border ${
                            kpis.expiryAlertCount > 0
                              ? 'bg-[#FDECEC] dark:bg-[#3A1414] border-[#F5C2C0] dark:border-[#7F1D1D]'
                              : 'bg-emerald-brand-soft border-emerald-brand-border'
                          }`}
                        >
                          <div
                            className={`text-xs font-semibold ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            Alertes péremption
                          </div>
                          <div
                            className={`font-mono tabular-nums text-3xl font-bold mt-2 ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            {kpis.expiryAlertCount}
                          </div>
                          <div
                            className={`text-xs mt-1 ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            Expirent dans &lt; 30 j ou périmés
                          </div>
                        </div>
                      </div>
                    )}

                    {currentUser.role === 'pharmacien' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-card border border-line rounded-2xl p-5">
                          <div className="text-xs font-medium text-muted">
                            Médicaments en stock
                          </div>
                          <div className="font-mono tabular-nums text-3xl font-bold text-title mt-2">
                            {kpis.totalUnits}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            {accountMedicines.length} référence(s)
                          </div>
                        </div>

                        <div
                          className={`rounded-2xl p-5 border ${
                            kpis.expiryAlertCount > 0
                              ? 'bg-[#FDECEC] dark:bg-[#3A1414] border-[#F5C2C0] dark:border-[#7F1D1D]'
                              : 'bg-emerald-brand-soft border-emerald-brand-border'
                          }`}
                        >
                          <div
                            className={`text-xs font-semibold ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            Alertes péremption
                          </div>
                          <div
                            className={`font-mono tabular-nums text-3xl font-bold mt-2 ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            {kpis.expiryAlertCount}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            À vérifier en priorité
                          </div>
                        </div>

                        <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-2xl p-5">
                          <div className="text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
                            Mes ventes du jour
                          </div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7] mt-2">
                            {formatFCFA(kpis.mySalesTodayTotal)}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            {kpis.mySalesTodayCount} vente(s) effectuée(s)
                          </div>
                        </div>
                      </div>
                    )}

                    {currentUser.role === 'gestionnaire_stock' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-card border border-line rounded-2xl p-5">
                          <div className="text-xs font-medium text-muted">
                            Médicaments en stock
                          </div>
                          <div className="font-mono tabular-nums text-3xl font-bold text-title mt-2">
                            {kpis.totalUnits}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            {accountMedicines.length} référence(s)
                          </div>
                        </div>

                        <div
                          className={`rounded-2xl p-5 border ${
                            kpis.expiryAlertCount > 0
                              ? 'bg-[#FDECEC] dark:bg-[#3A1414] border-[#F5C2C0] dark:border-[#7F1D1D]'
                              : 'bg-emerald-brand-soft border-emerald-brand-border'
                          }`}
                        >
                          <div
                            className={`text-xs font-semibold ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            Alertes péremption
                          </div>
                          <div
                            className={`font-mono tabular-nums text-3xl font-bold mt-2 ${
                              kpis.expiryAlertCount > 0
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            }`}
                          >
                            {kpis.expiryAlertCount}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            &lt; 30 jours ou périmés
                          </div>
                        </div>

                        <div className="bg-card border border-[#F5C2C0] dark:border-[#7F1D1D] rounded-2xl p-5">
                          <div className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                            Ruptures & stocks faibles
                          </div>
                          <div className="font-mono tabular-nums text-3xl font-bold text-[#B42318] dark:text-[#FCA5A5] mt-2">
                            {kpis.lowStockMeds.length}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            Dont {kpis.outOfStockMeds.length} en rupture totale
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className="bg-card border border-line rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <h2 className="text-base font-bold text-title">
                            Alertes péremption urgentes
                          </h2>
                          <button
                            onClick={() => setTab('peremptions')}
                            className="text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            Tout voir
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {kpis.urgentExpiryMeds.length === 0 ? (
                          <p className="text-sm text-muted">
                            Aucun médicament en urgence de péremption.
                          </p>
                        ) : (
                          <ul className="divide-y divide-line">
                            {kpis.urgentExpiryMeds.slice(0, 4).map(({ med, status }) => (
                              <li
                                key={med.id}
                                className="py-3 flex items-center justify-between gap-3 text-sm"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-title truncate">
                                    {med.name}
                                  </div>
                                  <div
                                    className={`text-xs font-semibold ${
                                      status.level === 'perime'
                                        ? 'text-body'
                                        : 'text-[#B42318] dark:text-[#FCA5A5]'
                                    }`}
                                  >
                                    {status.label}
                                  </div>
                                </div>
                                <span className="font-mono tabular-nums text-xs text-muted shrink-0">
                                  {formatDateFR(med.expirationDate)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="bg-card border border-line rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <h2 className="text-base font-bold text-title">
                            Stocks faibles (&lt; 10 unités)
                          </h2>
                          <button
                            onClick={() => setTab('stocks')}
                            className="text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            Gérer stock
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {kpis.lowStockMeds.length === 0 ? (
                          <p className="text-sm text-muted">
                            Tous les médicaments ont un stock suffisant.
                          </p>
                        ) : (
                          <ul className="divide-y divide-line">
                            {kpis.lowStockMeds.slice(0, 4).map((med) => (
                              <li
                                key={med.id}
                                className="py-3 flex items-center justify-between gap-3 text-sm"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-title truncate">
                                    {med.name}
                                  </div>
                                  <div className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                                    {med.quantity === 0
                                      ? 'En rupture de stock'
                                      : 'Stock faible - Commander'}
                                  </div>
                                </div>
                                <span className="font-mono tabular-nums font-bold text-[#B42318] dark:text-[#FCA5A5] shrink-0">
                                  {med.quantity} restant{med.quantity > 1 ? 's' : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'stocks' && (
                  <StocksSection
                    medicines={accountMedicines}
                    canSeePurchasePrice={permissions.canSeePurchaseAndProfit}
                    canAddEdit={permissions.canAddEditMedicine}
                    canDelete={permissions.canDeleteMedicine}
                    onAddMedicine={onAddMedicine}
                    onUpdateMedicine={onUpdateMedicine}
                    onDeleteMedicine={onDeleteMedicine}
                  />
                )}

                {tab === 'inventaire' && (
                  <InventorySection
                    medicines={accountMedicines}
                    onApplyInventory={onApplyInventory}
                  />
                )}

                {tab === 'peremptions' && (
                  <ExpiryAlertsSection
                    medicines={accountMedicines}
                    canRemoveExpired={permissions.canDeleteMedicine}
                    canSeeValue={permissions.canSeePurchaseAndProfit}
                    onQuickRemoveExpired={onDeleteMedicine}
                  />
                )}

                {tab === 'ventes' && (
                  <SalesSection
                    medicines={accountMedicines}
                    sales={accountSales}
                    currentUser={currentUser}
                    permissions={permissions}
                    pharmacyName={activeAccount.name}
                    teamMembers={accountMembers}
                    onRecordSale={onRecordSale}
                    onCancelSale={onCancelSale}
                  />
                )}

                {tab === 'equipe' && (
                  <TeamSection
                    members={accountMembers}
                    currentUser={currentUser}
                    onAddMember={onAddMember}
                    onUpdateMember={onUpdateMember}
                    onToggleMemberActive={onToggleMemberActive}
                    onDeleteMember={onDeleteMember}
                  />
                )}

                {tab === 'journal' && (
                  <ActivityLogSection
                    logs={accountLogs}
                    members={accountMembers}
                  />
                )}

                {tab === 'abonnement' && (
                  <SubscriptionManagementPanel
                    account={activeAccount}
                    payments={payments}
                    requests={requests}
                    onRequestRenewal={openRenewalModal}
                  />
                )}

                {tab === 'parametres' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-title tracking-tight">
                        Paramètres
                      </h2>
                      <p className="text-sm text-muted mt-1">
                        Préférences d’affichage et informations de votre session.
                      </p>
                    </div>

                    <div className="bg-card border border-line rounded-2xl p-6 space-y-4">
                      <h3 className="text-base font-bold text-title">
                        Apparence (Mode Clair / Sombre)
                      </h3>
                      <p className="text-sm text-muted">
                        Ce réglage s’applique immédiatement à toute l’application
                        et reste mémorisé sur votre appareil.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                        <button
                          type="button"
                          onClick={() => onSetTheme('light')}
                          className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                            theme === 'light'
                              ? 'border-[#0E7A4D] bg-emerald-brand-soft text-title'
                              : 'border-line bg-subtle text-muted hover:text-title'
                          }`}
                        >
                          <Sun className="w-5 h-5 text-[#D97706] shrink-0" />
                          <div>
                            <div className="font-bold text-sm">Mode Clair</div>
                            <div className="text-xs opacity-80">Blanc & Vert émeraude</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSetTheme('dark')}
                          className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                            theme === 'dark'
                              ? 'border-[#D4AF37] bg-emerald-brand-soft text-title'
                              : 'border-line bg-subtle text-muted hover:text-title'
                          }`}
                        >
                          <Moon className="w-5 h-5 text-[#FACC15] shrink-0" />
                          <div>
                            <div className="font-bold text-sm">Mode Sombre</div>
                            <div className="text-xs opacity-80">Noir vert foncé</div>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="bg-card border border-line rounded-2xl p-6 space-y-4 text-sm">
                      <h3 className="text-base font-bold text-title">
                        Mon compte connecté
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="text-xs text-muted">Nom</div>
                          <div className="font-semibold text-title">{currentUser.name}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted">Rôle</div>
                          <div className="font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
                            {ROLE_LABELS[currentUser.role]}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted">Téléphone</div>
                          <div className="font-mono tabular-nums font-semibold text-title">
                            {currentUser.phone}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted">Pharmacie</div>
                          <div className="font-semibold text-title">{activeAccount.name}</div>
                        </div>
                      </div>
                      <div className="pt-2">
                        <button
                          onClick={onLogout}
                          className="px-4 py-2.5 rounded-xl bg-[#B42318] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-[#911C13]"
                        >
                          <LogOut className="w-4 h-4" />
                          Déconnexion
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      )}

      <DiscreetAdminFooter
        onNavigate={onNavigate}
        className={!access.isBlocked ? 'pb-20 lg:pb-4' : ''}
      />

      {/* Navigation mobile inférieure adaptée au rôle */}
      {!access.isBlocked && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-chrome text-white border-t border-white/10 flex overflow-x-auto no-print">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex-1 min-w-[68px] py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                  active ? 'text-[#FACC15]' : 'text-white/80'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <RenewalRequestModal
        key={`${activeAccount.id}-${renewalInitialPlan}-${renewalModalOpen}`}
        open={renewalModalOpen}
        account={activeAccount}
        initialPlan={renewalInitialPlan}
        onClose={() => setRenewalModalOpen(false)}
        onSubmitRenewal={onSubmitRenewalRequest}
      />
    </div>
  );
}
