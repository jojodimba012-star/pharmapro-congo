import { FormEvent, useMemo, useState } from 'react';
import { Home, Lock, Phone, Store, UserCheck } from 'lucide-react';
import {
  PharmacyAccount,
  ROLE_SHORT_LABELS,
  TeamMember,
  TopView,
} from '../types';
import { normalizePhone } from '../lib/storage';
import { PharmacyCrossMark } from './PharmaLogo';
import { ThemeMode, ThemeToggle } from './ThemeToggle';
import { PasswordInput } from './PasswordInput';
import { PharmacyWatermark } from './PharmacyWatermark';
import { DiscreetAdminFooter } from './DiscreetAdminFooter';

interface PharmacyLoginViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  accounts: PharmacyAccount[];
  members: TeamMember[];
  initialAccountId?: string;
  onLoginSuccess: (accountId: string, member: TeamMember) => void;
  onNavigate: (view: TopView) => void;
}

export function PharmacyLoginView({
  theme,
  onToggleTheme,
  accounts,
  members,
  initialAccountId,
  onLoginSuccess,
  onNavigate,
}: PharmacyLoginViewProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    initialAccountId && accounts.some((a) => a.id === initialAccountId)
      ? initialAccountId
      : accounts[0]?.id ?? ''
  );
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const quickAccounts = useMemo(() => {
    return members.filter((m) => m.accountId === 'ph-paix');
  }, [members]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const account = accounts.find((a) => a.id === selectedAccountId);
    if (!account) {
      setError('Veuillez choisir votre pharmacie.');
      return;
    }
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone) {
      setError('Veuillez saisir votre numéro de téléphone.');
      return;
    }
    if (!password.trim()) {
      setError('Veuillez saisir votre mot de passe.');
      return;
    }

    const match = members.find(
      (m) =>
        m.accountId === account.id &&
        normalizePhone(m.phone) === cleanPhone &&
        m.password === password.trim()
    );

    if (!match) {
      setError(
        'Identifiants incorrects. Vérifiez le nom de la pharmacie, votre téléphone et votre mot de passe.'
      );
      return;
    }

    if (!match.active) {
      setError('Compte désactivé par le propriétaire.');
      return;
    }

    onLoginSuccess(account.id, match);
  };

  const handleQuickFill = (member: TeamMember) => {
    setSelectedAccountId(member.accountId);
    setPhone(member.phone);
    setPassword(member.password);
    setError('');
  };

  return (
    <div className="relative min-h-screen bg-page text-body flex flex-col">
      <PharmacyWatermark variant="login" />
      <header className="sticky top-0 z-30 bg-chrome text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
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
              className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 hover:text-[#FACC15] px-2.5 py-1.5 rounded-lg hover:bg-white/10 whitespace-nowrap cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Accueil</span>
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulaire de connexion */}
          <div className="lg:col-span-7 bg-card border border-line rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-emerald-brand-soft flex items-center justify-center shrink-0">
                <UserCheck className="w-6 h-6 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-title tracking-tight">
                  Connexion Équipe
                </h1>
                <p className="text-sm text-muted">
                  Connectez-vous avec votre pharmacie, téléphone et mot de passe.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-pharmacy"
                  className="block text-sm font-medium text-body mb-1.5"
                >
                  Nom de la pharmacie
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="login-pharmacy"
                    value={selectedAccountId}
                    onChange={(e) => {
                      setSelectedAccountId(e.target.value);
                      setError('');
                    }}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-line text-sm font-medium focus:outline-none focus:border-[#0E7A4D]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} — {acc.district}, {acc.city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-phone"
                  className="block text-sm font-medium text-body mb-1.5"
                >
                  Téléphone
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setError('');
                    }}
                    placeholder="Ex : 066124580 ou +242 06 612 45 80"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-body mb-1.5"
                >
                  Mot de passe
                </label>
                <PasswordInput
                  id="login-password"
                  value={password}
                  onChange={(val) => {
                    setPassword(val);
                    setError('');
                  }}
                  placeholder="Saisissez votre mot de passe"
                  autoComplete="current-password"
                  leftIcon={<Lock className="w-4 h-4" />}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]"
                >
                  {error}{' '}
                  <span className="font-normal">
                    Vérifie ce que tu as tapé en cliquant sur l’œil.
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="w-full gold-btn btn-focus py-3.5 px-5 rounded-xl text-base font-bold cursor-pointer"
              >
                Se connecter
              </button>
            </form>
          </div>

          {/* Comptes de démonstration rapides */}
          <div className="lg:col-span-5 bg-card border border-line rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-title">
                Comptes de test — Pharmacie de la Paix
              </h2>
              <p className="text-xs text-muted mt-1">
                Cliquez sur un profil pour pré-remplir la connexion et tester les
                droits de chaque rôle (mot de passe :{' '}
                <span className="font-mono font-bold text-title">1234</span>).
              </p>
            </div>

            <div className="space-y-2.5">
              {quickAccounts.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => handleQuickFill(member)}
                  className="w-full text-left p-3.5 rounded-xl border border-line bg-subtle hover:border-[#0E7A4D] hover:bg-emerald-brand-soft transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-title">
                      {member.name}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        member.active
                          ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                          : 'text-[#B42318] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {member.active ? ROLE_SHORT_LABELS[member.role] : 'Désactivé'}
                    </span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-muted mt-1">
                    Tél. {member.phone} · Mot de passe : {member.password}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
      <DiscreetAdminFooter onNavigate={onNavigate} />
    </div>
  );
}
