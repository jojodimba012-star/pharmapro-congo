import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { Medicine, PaymentMethod, PharmacyAccount, Sale, TeamMember, TopView } from '../../types';
import { CongoFlag } from '../CongoFlag';
import { formatFCFA, isSameDay } from '../../lib/format';
import { PasswordInput } from '../PasswordInput';

interface PharmaHomeViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeAccount: PharmacyAccount;
  accounts: PharmacyAccount[];
  members: TeamMember[];
  medicines: Medicine[];
  sales: Sale[];
  onLoginSuccess: (accountId: string, member: TeamMember) => void;
  onNavigate: (view: TopView) => void;
  onOpenQuickSale: () => void;
  onOpenClients: () => void;
  onOpenManagerModal: () => void;
}

export function PharmaHomeView({
  theme,
  onToggleTheme,
  activeAccount,
  accounts,
  members,
  sales,
  onLoginSuccess,
  onNavigate,
  onOpenQuickSale,
  onOpenClients,
  onOpenManagerModal,
}: PharmaHomeViewProps) {
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedPharmaId, setSelectedPharmaId] = useState(activeAccount.id);
  const [errorMsg, setErrorMsg] = useState('');

  const targetAccount =
    accounts.find((a) => a.id === selectedPharmaId) ?? activeAccount;
  const targetMembers = members.filter((m) => m.accountId === targetAccount.id);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanPhone = phoneInput.trim();
    const cleanPass = passwordInput.trim();

    if (!cleanPhone || !cleanPass) {
      setErrorMsg('Veuillez saisir votre téléphone (ou matricule) et votre code secret.');
      return;
    }

    const found = targetMembers.find(
      (m) =>
        (m.phone === cleanPhone || m.id === cleanPhone || m.phone.includes(cleanPhone)) &&
        m.password === cleanPass &&
        m.active
    );

    if (found) {
      setLoginModalOpen(false);
      setPhoneInput('');
      setPasswordInput('');
      onLoginSuccess(targetAccount.id, found);
    } else {
      setErrorMsg('Téléphone ou mot de passe incorrect pour cette pharmacie.');
    }
  };

  const todaySales = sales.filter(
    (s) => s.accountId === targetAccount.id && isSameDay(s.createdAt, new Date())
  );
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalPrice, 0);

  return (
    <div className="relative min-h-screen bg-page text-body flex flex-col">
      {/* HEADER : "PharmaPro" + drapeau Congo + bouton "Connexion" */}
      <header className="sticky top-0 z-30 bg-chrome text-white border-b border-white/10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('accueil')}
            className="flex items-center gap-2 font-display font-bold text-lg sm:text-xl text-white tracking-tight cursor-pointer"
          >
            <span className="text-[#FACC15]">PharmaPro</span>
            <CongoFlag className="w-6 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="gold-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <UserCheck className="w-4 h-4" />
              <span>Connexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* CONTENU ACCUEIL PHARMAPRO */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 space-y-8">
        <div className="bg-card border border-line rounded-3xl p-6 sm:p-10 shadow-lg text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] mb-2 shadow-inner">
            <Stethoscope className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-4xl font-display font-extrabold text-title">
            PharmaPro Congo 🇨🇬
          </h1>
          <p className="text-base sm:text-lg text-muted max-w-xl mx-auto leading-relaxed">
            Gère ta pharmacie autrement. Ventes rapides en FCFA, fiches patients avec ordonnances, rappels WhatsApp et espace gérant sécurisé.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenQuickSale}
              className="emerald-btn btn-focus px-6 py-3.5 rounded-2xl font-bold text-base inline-flex items-center gap-2 cursor-pointer shadow-md"
            >
              <ShoppingBag className="w-5 h-5" />
              <span>Démarrer une vente</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenClients}
              className="px-6 py-3.5 rounded-2xl border border-line bg-card font-bold text-base text-title hover:bg-subtle inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Users className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              <span>Gérer les Clients</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div
            onClick={onOpenQuickSale}
            className="bg-card border border-line hover:border-[#0E7A4D] rounded-2xl p-6 cursor-pointer transition-all shadow-sm hover:shadow-md group space-y-3"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-brand-soft flex items-center justify-center text-[#0E7A4D] dark:text-[#6EE7B7]">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-title group-hover:text-[#0E7A4D] transition-colors">
              Caisse Vente Rapide
            </h3>
            <p className="text-sm text-muted">
              Recherche instantanée de médicaments en FCFA, panier, paiements Espèces / MoMo / Airtel et édition de ticket.
            </p>
          </div>

          <div
            onClick={onOpenClients}
            className="bg-card border border-line hover:border-[#0E7A4D] rounded-2xl p-6 cursor-pointer transition-all shadow-sm hover:shadow-md group space-y-3"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-brand-soft flex items-center justify-center text-[#0E7A4D] dark:text-[#6EE7B7]">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-title group-hover:text-[#0E7A4D] transition-colors">
              Clients & Ordonnances
            </h3>
            <p className="text-sm text-muted">
              Dossiers patients, historique d’achats, photos d’ordonnances et rappels automatiques WhatsApp de renouvellement.
            </p>
          </div>

          <div
            onClick={onOpenManagerModal}
            className="bg-card border border-line hover:border-[#D4AF37] rounded-2xl p-6 cursor-pointer transition-all shadow-sm hover:shadow-md group space-y-3 sm:col-span-2 lg:col-span-1"
          >
            <div className="w-12 h-12 rounded-xl bg-[#FDF6DE] dark:bg-[#3A2E0B] flex items-center justify-center text-[#B48A14] dark:text-[#FACC15]">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-title group-hover:text-[#D4AF37] transition-colors">
              Espace Gérant Privé
            </h3>
            <p className="text-sm text-muted">
              Protégé par code secret. Suivi des bénéfices, commandes fournisseurs Laborex/Pharmalab, vérification de médicaments et pharmacies de garde.
            </p>
          </div>
        </div>
      </main>

      {/* MODAL DE CONNEXION ÉQUIPE / GÉRANT / VENDEUR */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card text-body border border-line rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-title flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                  <span>Connexion PharmaPro</span>
                </h2>
                <p className="text-xs text-muted mt-1">
                  Connectez-vous avec votre téléphone ou matricule et votre code secret.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Pharmacie
                </label>
                <select
                  value={selectedPharmaId}
                  onChange={(e) => setSelectedPharmaId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.district})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Téléphone ou Matricule (ex: GER-001, 066124580)
                </label>
                <input
                  type="text"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="GER-001 ou 066124580"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Code secret
                </label>
                <PasswordInput
                  value={passwordInput}
                  onChange={setPasswordInput}
                  placeholder="1234"
                  inputClassName="py-2.5"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                  {errorMsg}
                </p>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  className="sm:w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="sm:w-2/3 py-3 px-4 rounded-xl gold-btn btn-focus text-sm font-bold cursor-pointer"
                >
                  Se connecter
                </button>
              </div>
            </form>

            <div className="pt-3 border-t border-line text-xs text-muted space-y-1">
              <p>💡 <strong>Comptes tests :</strong></p>
              <p>· Gérant Principal / Propriétaire : Matricule <code className="font-mono text-title">GER-001</code> (ou téléphone) / Code <code className="font-mono text-title">1234</code></p>
              <p>· Vendeur : Téléphone <code className="font-mono text-title">064223344</code> / Code <code className="font-mono text-title">1234</code></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
