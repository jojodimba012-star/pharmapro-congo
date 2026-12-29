import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Home,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  PaymentRecord,
  PharmacyAccount,
  SubscriptionPlan,
  SubscriptionRequest,
  TeamMember,
  TopView,
} from '../types';
import {
  computeAccountAccess,
  formatDateFR,
  formatDateTimeFR,
  formatFCFA,
  getPlanTypeLabel,
  isCurrentMonth,
} from '../lib/format';
import {
  DEFAULT_ADMIN_PASSWORD,
  getSuperAdminPassword,
  setSuperAdminPassword,
} from '../lib/storage';
import { PharmacyCrossMark } from './PharmaLogo';
import { ThemeMode, ThemeToggle } from './ThemeToggle';
import { PasswordInput } from './PasswordInput';
import { PharmacyWatermark } from './PharmacyWatermark';
import { DiscreetAdminFooter } from './DiscreetAdminFooter';
import {
  AdminCreatePharmacyPayload,
  SuperAdminRegisterModal,
} from './SuperAdminRegisterModal';

interface SuperAdminPanelProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  accounts: PharmacyAccount[];
  members: TeamMember[];
  payments: PaymentRecord[];
  requests: SubscriptionRequest[];
  isAuthenticated: boolean;
  onAuthenticate: () => void;
  onLogout: () => void;
  onNavigate: (view: TopView) => void;
  onAdminCreatePharmacy: (payload: AdminCreatePharmacyPayload) => void;
  onValidateRenewalRequest: (requestId: string) => void;
  onRefuseRequest: (requestId: string) => void;
  onMarkInstallationPaid: (
    accountId: string,
    paid: boolean,
    method: PaymentMethod
  ) => void;
  onUpdateOnboarding: (
    accountId: string,
    patch: {
      installationDone?: boolean;
      commissioningDone?: boolean;
      trainingDone?: boolean;
      trainingDate?: string;
      trainedPeople?: string;
    }
  ) => boolean;
  onActivatePlan: (
    accountId: string,
    plan: SubscriptionPlan,
    method: PaymentMethod
  ) => string;
  onToggleBlocked: (accountId: string, blocked: boolean) => void;
  onDeleteAccount: (accountId: string) => void;
  onSetTrialDaysLeft: (accountId: string, daysLeft: number) => void;
  onOpenAccountSpace: (account: PharmacyAccount) => void;
}

export function SuperAdminPanel({
  theme,
  onToggleTheme,
  accounts,
  members,
  payments,
  requests,
  isAuthenticated,
  onAuthenticate,
  onLogout,
  onNavigate,
  onAdminCreatePharmacy,
  onValidateRenewalRequest,
  onRefuseRequest,
  onMarkInstallationPaid,
  onUpdateOnboarding,
  onActivatePlan,
  onToggleBlocked,
  onDeleteAccount,
  onSetTrialDaysLeft,
  onOpenAccountSpace,
}: SuperAdminPanelProps) {
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');

  // Mot de passe oublié (réinitialisation)
  const [showForgotForm, setShowForgotForm] = useState(false);
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetError, setResetError] = useState('');

  // Changement de mot de passe après connexion
  const [showPassChange, setShowPassChange] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'pharmacies' | 'demandes'>('pharmacies');
  const [reqFilter, setReqFilter] = useState<'toutes' | 'en_attente' | 'validee' | 'refusee'>('toutes');
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [registerRequest, setRegisterRequest] = useState<SubscriptionRequest | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'toutes' | 'essai' | 'actif' | 'expire' | 'bloque'
  >('toutes');
  const [methodByAccount, setMethodByAccount] = useState<Record<string, PaymentMethod>>(
    {}
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const pendingRequestsCount = requests.filter((r) => r.status === 'en_attente').length;
  const filteredRequests = useMemo(() => {
    return [...requests]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .filter((r) => (reqFilter === 'toutes' ? true : r.status === reqFilter));
  }, [requests, reqFilter]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 4500);
  };

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    const expected = getSuperAdminPassword().trim();
    const typed = passwordInput.trim();
    setLoginNotice('');

    if (typed === expected) {
      setLoginError('');
      setPasswordInput('');
      setShowForgotForm(false);
      onAuthenticate();
    } else {
      setLoginError(
        'Mot de passe incorrect. Vérifie ce que tu as tapé en cliquant sur l’œil.'
      );
    }
  };

  const handleResetForgotPassword = (e: FormEvent) => {
    e.preventDefault();
    const nextPass = resetNewPass.trim();
    const confirmPass = resetConfirmPass.trim();
    setResetError('');

    if (nextPass.length < 6) {
      setResetError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (nextPass !== confirmPass) {
      setResetError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setSuperAdminPassword(nextPass);
    setPasswordInput(nextPass);
    setResetNewPass('');
    setResetConfirmPass('');
    setShowForgotForm(false);
    setLoginError('');
    setLoginNotice(
      'Nouveau mot de passe enregistré. Cliquez sur l’œil pour vérifier puis sur Se connecter.'
    );
  };

  const handleChangePassword = (e: FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    setPassSuccess(null);

    const currentExpected = getSuperAdminPassword().trim();
    const oldTyped = oldPassword.trim();
    const nextPass = newPassword.trim();
    const confirmPass = confirmNewPassword.trim();

    if (oldTyped !== currentExpected) {
      setPassMsg(
        'Ancien mot de passe incorrect. Vérifie ce que tu as tapé en cliquant sur l’œil.'
      );
      return;
    }
    if (nextPass.length < 6) {
      setPassMsg('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (nextPass !== confirmPass) {
      setPassMsg('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }

    setSuperAdminPassword(nextPass);
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPassSuccess(
      'Nouveau mot de passe enregistré. Il fonctionnera dès votre prochaine connexion.'
    );
    showToast('Mot de passe Super Admin mis à jour avec succès.');
  };

  const stats = useMemo(() => {
    const now = new Date();
    let trialCount = 0;
    let activeCount = 0;
    let expiredCount = 0;

    accounts.forEach((acc) => {
      const access = computeAccountAccess(acc);
      if (access.state === 'abonnement_actif') activeCount += 1;
      else if (access.state === 'essai_ok' || access.state === 'essai_urgent')
        trialCount += 1;
      else if (
        access.state === 'essai_termine' ||
        access.state === 'abonnement_expire'
      ) {
        expiredCount += 1;
      }
    });

    const totalThisMonth = payments
      .filter((p) => isCurrentMonth(p.createdAt, now))
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      total: accounts.length,
      trialCount,
      activeCount,
      expiredCount,
      totalThisMonth,
    };
  }, [accounts, payments]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      const access = computeAccountAccess(acc);
      if (statusFilter === 'essai' && access.statusDisplay !== 'Essai gratuit') {
        return false;
      }
      if (statusFilter === 'actif' && access.statusDisplay !== 'Actif') {
        return false;
      }
      if (statusFilter === 'expire' && access.statusDisplay !== 'Expiré') {
        return false;
      }
      if (statusFilter === 'bloque' && access.statusDisplay !== 'Bloqué') {
        return false;
      }
      if (
        q &&
        !acc.name.toLowerCase().includes(q) &&
        !acc.district.toLowerCase().includes(q) &&
        !acc.city.toLowerCase().includes(q) &&
        !acc.ownerName.toLowerCase().includes(q) &&
        !acc.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [accounts, search, statusFilter]);

  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-page text-body flex flex-col">
        <PharmacyWatermark variant="login" />
        <header className="sticky top-0 z-30 bg-chrome text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              onClick={() => onNavigate('accueil')}
              className="flex items-center gap-2 text-base font-display font-bold text-white whitespace-nowrap cursor-pointer"
            >
              <PharmacyCrossMark className="w-7 h-7 shrink-0" />
              <span>PharmaPro Congo</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('accueil')}
                className="text-sm font-medium text-white/90 hover:text-[#FACC15] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Accueil</span>
              </button>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center p-4">
          <div className="bg-card border border-line rounded-2xl w-full max-w-md p-6 sm:p-8">
            <div className="w-12 h-12 rounded-xl bg-emerald-brand-soft flex items-center justify-center mb-5">
              <Lock className="w-6 h-6 text-[#0E7A4D] dark:text-[#6EE7B7]" />
            </div>
            <h1 className="text-2xl font-bold text-title tracking-tight">
              Super Admin - PharmaPro
            </h1>
            <p className="text-sm text-muted mt-1.5 mb-6">
              Espace réservé à l’administrateur PharmaPro Congo. Saisissez le mot
              de passe Super Admin pour gérer les pharmacies et les paiements.
            </p>

            {!showForgotForm ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="superadmin-password"
                    className="block text-sm font-medium text-body mb-1.5"
                  >
                    Mot de passe Super Admin
                  </label>
                  <PasswordInput
                    id="superadmin-password"
                    value={passwordInput}
                    onChange={(val) => {
                      setPasswordInput(val);
                      setLoginError('');
                      setLoginNotice('');
                    }}
                    placeholder="Ex : PharmaPro@2026"
                    autoFocus
                    autoComplete="current-password"
                    leftIcon={<Lock className="w-4 h-4" />}
                  />
                </div>

                {loginNotice && (
                  <p
                    role="status"
                    className="p-3 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-sm font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]"
                  >
                    {loginNotice}
                  </p>
                )}

                {loginError && (
                  <p
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]"
                  >
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full gold-btn btn-focus py-3.5 px-4 rounded-xl text-sm font-bold cursor-pointer"
                >
                  Se connecter au Super Admin
                </button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotForm(true);
                      setResetError('');
                      setLoginError('');
                      setLoginNotice('');
                    }}
                    className="text-sm font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    Mot de passe oublié ?
                  </button>
                  <span className="text-xs text-muted">
                    Cliquez sur l’œil pour vérifier
                  </span>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetForgotPassword} className="space-y-4">
                <div className="p-3 rounded-xl bg-subtle border border-line text-xs text-muted">
                  Réinitialisez le mot de passe Super Admin en saisissant un
                  nouveau mot de passe ci-dessous (au moins 6 caractères).
                </div>

                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-sm font-medium text-body mb-1.5"
                  >
                    Nouveau mot de passe
                  </label>
                  <PasswordInput
                    id="reset-new-password"
                    value={resetNewPass}
                    onChange={(val) => {
                      setResetNewPass(val);
                      setResetError('');
                    }}
                    placeholder="Ex : PharmaPro@2026"
                    autoFocus
                    autoComplete="new-password"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-sm font-medium text-body mb-1.5"
                  >
                    Confirmer nouveau mot de passe
                  </label>
                  <PasswordInput
                    id="reset-confirm-password"
                    value={resetConfirmPass}
                    onChange={(val) => {
                      setResetConfirmPass(val);
                      setResetError('');
                    }}
                    placeholder="Retapez le nouveau mot de passe"
                    autoComplete="new-password"
                  />
                </div>

                {resetError && (
                  <p
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]"
                  >
                    {resetError}
                  </p>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    className="w-full gold-btn btn-focus py-3 px-4 rounded-xl text-sm font-bold cursor-pointer"
                  >
                    Enregistrer le nouveau mot de passe
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSuperAdminPassword(DEFAULT_ADMIN_PASSWORD);
                      setPasswordInput(DEFAULT_ADMIN_PASSWORD);
                      setShowForgotForm(false);
                      setResetError('');
                      setLoginError('');
                      setLoginNotice(
                        `Mot de passe réinitialisé par défaut : ${DEFAULT_ADMIN_PASSWORD}`
                      );
                    }}
                    className="w-full emerald-btn py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Remettre {DEFAULT_ADMIN_PASSWORD}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotForm(false);
                      setResetError('');
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
                  >
                    Retour à la connexion
                  </button>
                </div>
              </form>
            )}

            <p className="text-xs text-muted mt-5 pt-4 border-t border-line">
              Mot de passe par défaut :{' '}
              <span className="font-mono font-semibold text-title">
                {DEFAULT_ADMIN_PASSWORD}
              </span>{' '}
              (modifiable après connexion).
            </p>
          </div>
        </main>
        <DiscreetAdminFooter onNavigate={onNavigate} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-page text-body">
      <PharmacyWatermark variant="default" />
      {/* Header fixe Vert émeraude (#0E7A4D) / Noir (#07130D), texte Blanc */}
      <header className="sticky top-0 z-30 bg-chrome text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm sm:text-lg font-display font-bold text-white whitespace-nowrap shrink-0">
            <ShieldCheck className="w-6 h-6 shrink-0 text-[#FACC15]" />
            <span>Super Admin - PharmaPro</span>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-white/90">
            <button
              onClick={() => onNavigate('pharmapro')}
              className="hover:text-[#FACC15] whitespace-nowrap cursor-pointer"
            >
              Espace Pharmacie
            </button>
            <button
              onClick={() => onNavigate('accueil')}
              className="hover:text-[#FACC15] whitespace-nowrap cursor-pointer"
            >
              Accueil
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setRegisterRequest(null);
                setRegisterModalOpen(true);
              }}
              className="gold-btn px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Créer pharmacie</span>
            </button>
            <button
              onClick={() => setShowPassChange((v) => !v)}
              title="Changer le mot de passe"
              className="p-2 rounded-lg border border-white/25 text-white hover:bg-white/10 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              onClick={onLogout}
              title="Déconnexion"
              className="p-2 sm:px-3 sm:py-2 rounded-lg border border-white/25 text-white hover:bg-[#B42318] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Quitter</span>
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-title tracking-tight">
              Super Admin - PharmaPro
            </h1>
            <p className="text-sm text-muted mt-1">
              Seul le Super Admin crée les pharmacies, valide les demandes
              d’abonnement et active les réabonnements en FCFA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start relative z-10">
            <button
              type="button"
              onClick={() => setActiveTab('pharmacies')}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'pharmacies'
                  ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                  : 'bg-card text-title border-line hover:bg-emerald-brand-soft hover:border-[#0E7A4D]'
              }`}
            >
              Pharmacies ({accounts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('demandes');
                setReqFilter('toutes');
              }}
              aria-pressed={activeTab === 'demandes'}
              className={`group px-4 py-2.5 rounded-xl text-sm font-bold border transition-all duration-150 whitespace-nowrap cursor-pointer inline-flex items-center gap-2 shadow-sm ${
                activeTab === 'demandes'
                  ? 'bg-[#D4AF37] text-[#111111] border-[#B8921F] hover:bg-[#C49F28]'
                  : 'bg-card text-title border-[#D4AF37]/70 hover:bg-[#FDF6DE] hover:border-[#D4AF37] dark:hover:bg-[#3A2E0B] dark:hover:border-[#FACC15]'
              }`}
            >
              <Inbox
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'demandes'
                    ? 'text-[#111111]'
                    : 'text-[#B48A14] dark:text-[#FACC15]'
                }`}
              />
              <span>Demandes d’abonnement</span>
              <span
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                  activeTab === 'demandes'
                    ? 'bg-[#111111] text-[#FACC15]'
                    : pendingRequestsCount > 0
                      ? 'bg-[#B42318] text-white'
                      : 'bg-subtle text-muted border border-line'
                }`}
              >
                {pendingRequestsCount}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-semibold pl-1 border-l ${
                  activeTab === 'demandes'
                    ? 'border-[#111111]/25 text-[#111111]'
                    : 'border-line text-[#0E7A4D] dark:text-[#6EE7B7] group-hover:text-[#9A7409] dark:group-hover:text-[#FACC15]'
                }`}
              >
                <span>Voir</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>
        </div>

        {showPassChange && (
          <form
            onSubmit={handleChangePassword}
            className="bg-card border border-line rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-title flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                Changer mon mot de passe Super Admin
              </h2>
              <button
                type="button"
                onClick={() => setShowPassChange(false)}
                className="text-xs font-semibold text-muted hover:text-title cursor-pointer"
              >
                Fermer
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-body mb-1.5">
                  Ancien mot de passe
                </label>
                <PasswordInput
                  value={oldPassword}
                  onChange={(val) => {
                    setOldPassword(val);
                    setPassMsg(null);
                    setPassSuccess(null);
                  }}
                  placeholder="Mot de passe actuel"
                  autoComplete="current-password"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1.5">
                  Nouveau mot de passe
                </label>
                <PasswordInput
                  value={newPassword}
                  onChange={(val) => {
                    setNewPassword(val);
                    setPassMsg(null);
                    setPassSuccess(null);
                  }}
                  placeholder="Minimum 6 caractères"
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1.5">
                  Confirmer nouveau mot de passe
                </label>
                <PasswordInput
                  value={confirmNewPassword}
                  onChange={(val) => {
                    setConfirmNewPassword(val);
                    setPassMsg(null);
                    setPassSuccess(null);
                  }}
                  placeholder="Retapez le nouveau mot de passe"
                  autoComplete="new-password"
                />
              </div>
            </div>

            {passMsg && (
              <p
                role="alert"
                className="p-3 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]"
              >
                {passMsg}
              </p>
            )}
            {passSuccess && (
              <p
                role="status"
                className="p-3 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-sm font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]"
              >
                {passSuccess}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="gold-btn btn-focus px-5 py-3 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                Enregistrer le nouveau mot de passe
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPassChange(false);
                  setPassMsg(null);
                }}
                className="px-4 py-3 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        )}

        {toast && (
          <div
            role="status"
            className="p-4 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-sm font-semibold"
          >
            {toast}
          </div>
        )}

        {activeTab === 'demandes' && (
          <div className="space-y-5">
            <div className="bg-card border border-line rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-title">
                  Demandes d’abonnement ({filteredRequests.length})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {pendingRequestsCount} demande{pendingRequestsCount > 1 ? 's' : ''} en attente de validation par le Super Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('pharmacies')}
                className="px-3.5 py-2 rounded-xl border border-line bg-subtle text-xs font-semibold text-title hover:bg-emerald-brand-soft hover:border-[#0E7A4D] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Retour aux pharmacies
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-card border border-line rounded-xl">
                {(
                  [
                    { id: 'toutes', label: `Toutes (${requests.length})` },
                    { id: 'en_attente', label: `En attente (${pendingRequestsCount})` },
                    { id: 'validee', label: 'Validées' },
                    { id: 'refusee', label: 'Refusées' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReqFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      reqFilter === f.id
                        ? 'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] border border-emerald-brand-border'
                        : 'text-muted hover:text-title'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setRegisterRequest(null);
                  setRegisterModalOpen(true);
                }}
                className="emerald-btn px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Inscrire manuellement une pharmacie
              </button>
            </div>

            {filteredRequests.length === 0 ? (
              <div className="bg-card border border-line rounded-2xl p-10 text-center text-sm text-muted">
                Aucune demande dans cette catégorie.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-card border border-line rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-title">
                          {req.pharmacyName}
                        </h3>
                        <span
                          className={`text-xs font-bold ${
                            req.kind === 'reabonnement'
                              ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                              : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                          }`}
                        >
                          {req.kind === 'reabonnement'
                            ? `· Réabonnement (${req.requestedPlan ? getPlanTypeLabel(req.requestedPlan) : 'Formule'})`
                            : '· Nouvelle pharmacie'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-1 text-xs sm:text-sm text-muted">
                        <div>
                          Pharmacien : <strong className="text-body">{req.ownerName}</strong>
                        </div>
                        <div>
                          Quartier : <strong className="text-body">{req.district}</strong>
                        </div>
                        <div>
                          Ville : <strong className="text-body">{req.city}</strong>
                        </div>
                        <div className="font-mono tabular-nums">
                          Tél. : <strong className="text-body">{req.phone}</strong>
                        </div>
                      </div>

                      <div className="text-xs font-mono tabular-nums text-muted">
                        Date : {formatDateTimeFR(req.createdAt)}
                        {req.paymentMethod
                          ? ` · Paiement : ${PAYMENT_METHOD_LABELS[req.paymentMethod]}`
                          : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                          req.status === 'validee'
                            ? 'bg-emerald-brand-soft border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7]'
                            : req.status === 'refusee'
                              ? 'bg-[#FDECEC] dark:bg-[#3A1414] border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5]'
                              : 'bg-[#FEF3E2] dark:bg-[#3B260A] border-[#F7D7A8] dark:border-[#92400E] text-[#B54708] dark:text-[#FCD34D]'
                        }`}
                      >
                        {req.status === 'validee'
                          ? 'Validée'
                          : req.status === 'refusee'
                            ? 'Refusée'
                            : 'En attente'}
                      </span>

                      {req.status === 'en_attente' && (
                        <>
                          {req.kind === 'nouvelle_pharmacie' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRegisterRequest(req);
                                setRegisterModalOpen(true);
                              }}
                              className="gold-btn btn-focus px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Voir / Valider
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onValidateRenewalRequest(req.id);
                                showToast(
                                  `Réabonnement validé pour ${req.pharmacyName}.`
                                );
                              }}
                              className="emerald-btn btn-focus px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Voir / Valider
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onRefuseRequest(req.id);
                              showToast(`Demande de ${req.pharmacyName} refusée.`);
                            }}
                            className="px-3.5 py-2.5 rounded-xl border border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#3A1414] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-4 h-4" />
                            Refuser
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'pharmacies' && (
          <>
        {/* Dashboard Super Admin — 5 indicateurs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-card border border-line rounded-2xl p-5">
            <div className="text-xs font-medium text-muted">Total pharmacies</div>
            <div className="font-mono tabular-nums text-3xl font-bold text-title mt-2">
              {stats.total}
            </div>
          </div>

          <div className="bg-card border border-line rounded-2xl p-5">
            <div className="text-xs font-medium text-muted">En essai gratuit</div>
            <div className="font-mono tabular-nums text-3xl font-bold text-[#D97706] dark:text-[#FBBF24] mt-2">
              {stats.trialCount}
            </div>
          </div>

          <div className="bg-card border border-emerald-brand-border rounded-2xl p-5">
            <div className="text-xs font-medium text-[#0E7A4D] dark:text-[#6EE7B7]">
              Abonnement actif
            </div>
            <div className="font-mono tabular-nums text-3xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7] mt-2">
              {stats.activeCount}
            </div>
          </div>

          <div className="bg-card border border-[#F5C2C0] dark:border-[#7F1D1D] rounded-2xl p-5">
            <div className="text-xs font-medium text-[#B42318] dark:text-[#FCA5A5]">
              Abonnement expiré
            </div>
            <div className="font-mono tabular-nums text-3xl font-bold text-[#B42318] dark:text-[#FCA5A5] mt-2">
              {stats.expiredCount}
            </div>
          </div>

          <div className="bg-emerald-brand-soft border border-[#0E7A4D] rounded-2xl p-5">
            <div className="text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
              Argent reçu ce mois
            </div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7] mt-2">
              {formatFCFA(stats.totalThisMonth)}
            </div>
          </div>
        </div>

        {/* Recherche & filtres */}
        <div className="bg-card border border-line rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom de pharmacie, quartier, pharmacien ou téléphone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle border border-line rounded-xl self-start">
            {(
              [
                { id: 'toutes', label: 'Toutes' },
                { id: 'essai', label: 'Essai gratuit' },
                { id: 'actif', label: 'Actif' },
                { id: 'expire', label: 'Expiré' },
                { id: 'bloque', label: 'Bloqué' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-card text-[#0E7A4D] dark:text-[#6EE7B7] border border-line'
                    : 'text-muted hover:text-title'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Liste des pharmacies */}
        {filteredAccounts.length === 0 ? (
          <div className="bg-card border border-line rounded-2xl p-10 text-center text-sm text-muted">
            Aucune pharmacie ne correspond à ce filtre.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAccounts.map((acc) => {
              const access = computeAccountAccess(acc);
              const selectedMethod =
                methodByAccount[acc.id] ?? acc.installationPaymentMethod ?? 'mtn_momo';
              const isBlocked = Boolean(acc.isBlocked || acc.subscriptionStatus === 'bloque');

              const statusColorClass =
                access.statusDisplay === 'Actif'
                  ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                  : access.statusDisplay === 'Essai gratuit' ||
                      access.statusDisplay === "En cours d'installation"
                    ? 'text-[#B54708] dark:text-[#FCD34D]'
                    : 'text-[#B42318] dark:text-[#FCA5A5]';

              const planTypeText =
                acc.subscriptionStatus === 'actif' && acc.subscriptionPlan
                  ? getPlanTypeLabel(acc.subscriptionPlan)
                  : 'Aucun';

              const startDateDisplay =
                acc.subscriptionStatus === 'actif'
                  ? acc.subscriptionStartDate
                  : acc.trialStartDate;
              const endDateDisplay =
                acc.subscriptionStatus === 'actif'
                  ? acc.subscriptionEndDate
                  : acc.trialEndDate;

              return (
                <div
                  key={acc.id}
                  className="bg-card border border-line rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <PharmacyCrossMark className="w-9 h-9 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold text-title truncate">
                          {acc.name}
                        </h2>
                        <div className="text-sm text-muted mt-0.5">
                          Quartier : <strong className="text-body">{acc.district}</strong> · Ville : {acc.city} · Pharmacien :{' '}
                          <strong className="text-body">{acc.ownerName}</strong>
                        </div>
                        <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                          Tél. : {acc.phone} · Créée le : {formatDateFR(acc.createdAt)} ·{' '}
                          {acc.size === 'grande'
                            ? 'Grande pharmacie (75.000 FCFA)'
                            : 'Petite pharmacie / Dépôt (50.000 FCFA)'}
                        </div>
                        {(() => {
                          const accMembers = members.filter((m) => m.accountId === acc.id);
                          const owner = accMembers.find((m) => m.role === 'proprietaire');
                          return (
                            <div className="text-xs text-[#0E7A4D] dark:text-[#6EE7B7] font-medium mt-1">
                              Compte Propriétaire :{' '}
                              <span className="font-mono">
                                {owner ? `${owner.phone} / ${owner.password}` : 'Créé à l’activation'}
                              </span>{' '}
                              · Équipe : {accMembers.length} compte{accMembers.length > 1 ? 's' : ''}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenAccountSpace(acc)}
                      className="px-4 py-2 rounded-xl border border-line text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer self-start"
                    >
                      Ouvrir la pharmacie
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 bg-subtle border border-line rounded-xl p-4 text-sm">
                    <div>
                      <div className="text-xs text-muted">Installation</div>
                      <div
                        className={`font-bold mt-0.5 ${
                          acc.installationPaid
                            ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            : 'text-[#B42318] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {acc.installationPaid ? 'Payée' : 'Non Payée'}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-muted">Statut</div>
                      <div className={`font-bold mt-0.5 ${statusColorClass}`}>
                        {access.statusDisplay}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-muted">Jours d’essai restants</div>
                      <div className="font-semibold text-body mt-0.5 tabular-nums">
                        {access.state === 'en_cours_installation'
                          ? 'En attente des 3 étapes'
                          : acc.installationPaid
                            ? `Il reste ${access.trialDaysLeft} jour${access.trialDaysLeft > 1 ? 's' : ''}`
                            : 'Non démarré'}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-muted">Type d’abonnement</div>
                      <div className="font-semibold text-body mt-0.5">
                        {planTypeText}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-muted">Date de début</div>
                      <div className="font-mono tabular-nums font-semibold text-body mt-0.5">
                        {formatDateFR(startDateDisplay)}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-muted">Date de fin</div>
                      <div className="font-mono tabular-nums font-semibold text-body mt-0.5">
                        {formatDateFR(endDateDisplay)}
                      </div>
                    </div>
                  </div>

                  {/* Suivi des 3 étapes (si activé sur cette pharmacie) */}
                  {(acc.installationDone !== undefined ||
                    acc.commissioningDone !== undefined ||
                    acc.trainingDone !== undefined) && (
                    <div className="bg-subtle border border-line rounded-xl p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-title">
                          Suivi installation / mise en service / formation
                        </span>
                        <span className="text-muted">
                          {acc.trainingDate
                            ? `Formation : ${formatDateFR(acc.trainingDate)}`
                            : ''}
                          {acc.trainedPeople
                            ? ` · Formés : ${acc.trainedPeople}`
                            : ''}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            {
                              key: 'installationDone' as const,
                              label: 'Installation faite',
                              checked: Boolean(acc.installationDone),
                            },
                            {
                              key: 'commissioningDone' as const,
                              label: 'Mise en service faite',
                              checked: Boolean(acc.commissioningDone),
                            },
                            {
                              key: 'trainingDone' as const,
                              label: 'Formation faite (Propriétaire + Gérant)',
                              checked: Boolean(acc.trainingDone),
                            },
                          ]
                        ).map((step) => (
                          <button
                            key={step.key}
                            type="button"
                            onClick={() => {
                              const nextChecked = !step.checked;
                              const trialStarted = onUpdateOnboarding(acc.id, {
                                [step.key]: nextChecked,
                              });
                              showToast(
                                trialStarted
                                  ? `${acc.name} : les 3 étapes sont validées, les 14 jours d’essai gratuit démarrent !`
                                  : `${acc.name} : ${step.label} ${nextChecked ? 'cochée' : 'décochée'}.`
                              );
                            }}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                              step.checked
                                ? 'bg-emerald-brand-soft border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7]'
                                : 'bg-card border-line text-muted hover:border-[#0E7A4D]/60'
                            }`}
                          >
                            {step.checked ? (
                              <CheckSquare className="w-4 h-4 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 shrink-0" />
                            )}
                            <span className="text-left">{step.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Boutons d'action couleurs fortes visibles en Clair ET en Sombre */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <select
                      aria-label={`Mode de paiement pour ${acc.name}`}
                      value={selectedMethod}
                      onChange={(e) =>
                        setMethodByAccount((prev) => ({
                          ...prev,
                          [acc.id]: e.target.value as PaymentMethod,
                        }))
                      }
                      className="px-3 py-2.5 rounded-xl border border-line text-xs font-semibold"
                    >
                      <option value="especes">Espèces</option>
                      <option value="mtn_momo">MTN MoMo</option>
                      <option value="airtel_money">Airtel Money</option>
                    </select>

                    <button
                      onClick={() => {
                        const nextPaid = !acc.installationPaid;
                        onMarkInstallationPaid(acc.id, nextPaid, selectedMethod);
                        showToast(
                          nextPaid
                            ? `${acc.name} : Installation Payée (${PAYMENT_METHOD_LABELS[selectedMethod]}). Essai gratuit de 14 jours démarré automatiquement.`
                            : `${acc.name} : Installation remise en Non Payée.`
                        );
                      }}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
                        acc.installationPaid
                          ? 'bg-emerald-brand-soft border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7]'
                          : 'bg-card border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft'
                      }`}
                    >
                      {acc.installationPaid ? (
                        <CheckSquare className="w-4 h-4 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0" />
                      )}
                      Installation Payée
                    </button>

                    {/* Jaune : Activer 1 mois - 15.000 FCFA */}
                    <button
                      onClick={() => {
                        const msg = onActivatePlan(acc.id, 'mensuel', selectedMethod);
                        showToast(`${acc.name} : ${msg} (30 jours).`);
                      }}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Activer 1 mois - 15.000 FCFA
                    </button>

                    {/* Bleu nuit : Activer 3 mois - 35.000 FCFA */}
                    <button
                      onClick={() => {
                        const msg = onActivatePlan(acc.id, 'trimestriel', selectedMethod);
                        showToast(`${acc.name} : ${msg} (90 jours).`);
                      }}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-bold navy-btn whitespace-nowrap cursor-pointer"
                    >
                      Activer 3 mois - 35.000 FCFA
                    </button>

                    {/* Vert : Activer 1 an - 120.000 FCFA */}
                    <button
                      onClick={() => {
                        const msg = onActivatePlan(acc.id, 'annuel', selectedMethod);
                        showToast(`${acc.name} : ${msg} (365 jours).`);
                      }}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-bold emerald-btn whitespace-nowrap cursor-pointer"
                    >
                      Activer 1 an - 120.000 FCFA
                    </button>

                    {/* Rouge : Désactiver */}
                    <button
                      onClick={() => {
                        onToggleBlocked(acc.id, !isBlocked);
                        showToast(
                          !isBlocked
                            ? `${acc.name} est maintenant bloquée (désactivée).`
                            : `${acc.name} a été réactivée.`
                        );
                      }}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        isBlocked
                          ? 'bg-[#374151] text-white hover:bg-[#1F2937]'
                          : 'bg-[#B42318] text-white hover:bg-[#911C13]'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5 shrink-0" />
                      {isBlocked ? 'Réactiver' : 'Désactiver'}
                    </button>

                    {confirmDeleteId === acc.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            onDeleteAccount(acc.id);
                            setConfirmDeleteId(null);
                            showToast(`Pharmacie « ${acc.name} » supprimée.`);
                          }}
                          className="px-3 py-2.5 rounded-xl bg-[#B42318] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          Confirmer suppression
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-2.5 rounded-xl border border-line text-xs font-semibold text-muted cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(acc.id)}
                        className="px-3.5 py-2.5 rounded-xl border border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#3A1414] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        Supprimer
                      </button>
                    )}

                    {acc.installationPaid &&
                      acc.subscriptionStatus !== 'actif' &&
                      !isBlocked && (
                        <div className="flex items-center gap-1 p-1 bg-subtle border border-line rounded-xl ml-auto">
                          <span className="text-[11px] text-muted px-1.5">
                            Test essai :
                          </span>
                          <button
                            onClick={() => onSetTrialDaysLeft(acc.id, 14)}
                            className="px-2 py-1 text-[11px] font-bold rounded-lg text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-card cursor-pointer"
                          >
                            14j
                          </button>
                          <button
                            onClick={() => onSetTrialDaysLeft(acc.id, 3)}
                            className="px-2 py-1 text-[11px] font-bold rounded-lg text-[#B54708] dark:text-[#FCD34D] hover:bg-card cursor-pointer"
                          >
                            3j
                          </button>
                          <button
                            onClick={() => onSetTrialDaysLeft(acc.id, 0)}
                            className="px-2 py-1 text-[11px] font-bold rounded-lg text-[#B42318] dark:text-[#FCA5A5] hover:bg-card cursor-pointer"
                          >
                            0j
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Journal global des recettes en FCFA */}
        <div className="bg-card border border-line rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line">
            <h3 className="text-base font-bold text-title">
              Journal des paiements reçus (FCFA)
            </h3>
          </div>
          {payments.length === 0 ? (
            <div className="p-6 text-sm text-muted">
              Aucun paiement enregistré pour le moment.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-subtle text-xs text-muted border-b border-line">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Date</th>
                    <th className="text-left px-4 py-3 font-semibold">Pharmacie</th>
                    <th className="text-left px-4 py-3 font-semibold">Libellé</th>
                    <th className="text-left px-4 py-3 font-semibold">Mode</th>
                    <th className="text-right px-4 py-3 font-semibold">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...payments]
                    .sort(
                      (a, b) =>
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime()
                    )
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-subtle">
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-muted whitespace-nowrap">
                          {formatDateTimeFR(p.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-title">
                          {p.accountName}
                        </td>
                        <td className="px-4 py-3 text-body">{p.label}</td>
                        <td className="px-4 py-3 text-muted">
                          {PAYMENT_METHOD_LABELS[p.method]}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-[#0E7A4D] dark:text-[#6EE7B7] whitespace-nowrap">
                          {formatFCFA(p.amount)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {/* Section permanente : Changer mon mot de passe Super Admin */}
        <form
          onSubmit={handleChangePassword}
          className="bg-card border border-line rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div>
            <h3 className="text-base font-bold text-title flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              Changer mon mot de passe Super Admin
            </h3>
            <p className="text-xs text-muted mt-1">
              Cliquez sur l’icône œil pour vérifier chaque mot de passe saisi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-body mb-1.5">
                Ancien mot de passe
              </label>
              <PasswordInput
                value={oldPassword}
                onChange={(val) => {
                  setOldPassword(val);
                  setPassMsg(null);
                  setPassSuccess(null);
                }}
                placeholder="Mot de passe actuel"
                autoComplete="current-password"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-body mb-1.5">
                Nouveau mot de passe
              </label>
              <PasswordInput
                value={newPassword}
                onChange={(val) => {
                  setNewPassword(val);
                  setPassMsg(null);
                  setPassSuccess(null);
                }}
                placeholder="Minimum 6 caractères"
                autoComplete="new-password"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-body mb-1.5">
                Confirmer nouveau mot de passe
              </label>
              <PasswordInput
                value={confirmNewPassword}
                onChange={(val) => {
                  setConfirmNewPassword(val);
                  setPassMsg(null);
                  setPassSuccess(null);
                }}
                placeholder="Retapez le nouveau mot de passe"
                autoComplete="new-password"
              />
            </div>
          </div>

          {passMsg && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]"
            >
              {passMsg}
            </p>
          )}
          {passSuccess && (
            <p
              role="status"
              className="p-3 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-sm font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]"
            >
              {passSuccess}
            </p>
          )}

          <button
            type="submit"
            className="gold-btn btn-focus px-5 py-3 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            Enregistrer le nouveau mot de passe
          </button>
        </form>
          </>
        )}
      </main>
      <DiscreetAdminFooter onNavigate={onNavigate} />

      <SuperAdminRegisterModal
        key={`${registerRequest?.id ?? 'manual'}-${registerModalOpen}`}
        open={registerModalOpen}
        request={registerRequest}
        onClose={() => {
          setRegisterModalOpen(false);
          setRegisterRequest(null);
        }}
        onCreatePharmacy={(payload) => {
          onAdminCreatePharmacy(payload);
          showToast(
            payload.installationDone &&
              payload.commissioningDone &&
              payload.trainingDone &&
              payload.installationPaid
              ? `Pharmacie « ${payload.name} » créée avec succès (14 jours d’essai démarrés).`
              : `Pharmacie « ${payload.name} » créée en statut « En cours d’installation » (les 14 jours d’essai démarreront quand les 3 cases seront cochées).`
          );
          setActiveTab('pharmacies');
        }}
      />
    </div>
  );
}
