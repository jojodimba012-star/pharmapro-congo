import { FormEvent, useState } from 'react';
import { CheckSquare, Square, Store, X } from 'lucide-react';
import {
  INSTALLATION_FEES,
  PharmacySize,
  PHARMAPRO_PLANS,
  SubscriptionPlan,
  SubscriptionRequest,
} from '../types';
import { formatFCFA, toDateInputValue } from '../lib/format';
import { PasswordInput } from './PasswordInput';
import { PharmacySizeClassifier } from './PharmacySizeClassifier';

export interface AdminCreatePharmacyPayload {
  requestId?: string;
  name: string;
  ownerName: string;
  district: string;
  city: string;
  phone: string;
  email: string;
  size: PharmacySize;
  selectedPlan: SubscriptionPlan | 'essai';
  installationPaid: boolean;
  installationDone: boolean;
  commissioningDone: boolean;
  trainingDone: boolean;
  trainingDate: string;
  trainedPeople: string;
  ownerPassword: string;
  trialStartDate: string;
}

interface SuperAdminRegisterModalProps {
  open: boolean;
  request?: SubscriptionRequest | null;
  onClose: () => void;
  onCreatePharmacy: (payload: AdminCreatePharmacyPayload) => void;
}

export function SuperAdminRegisterModal({
  open,
  request,
  onClose,
  onCreatePharmacy,
}: SuperAdminRegisterModalProps) {
  const [name, setName] = useState(request?.pharmacyName ?? '');
  const [ownerName, setOwnerName] = useState(request?.ownerName ?? '');
  const [district, setDistrict] = useState(request?.district ?? '');
  const [city, setCity] = useState(request?.city ?? 'Brazzaville');
  const [phone, setPhone] = useState(request?.phone ?? '+242 ');
  const [email, setEmail] = useState('');
  const [size, setSize] = useState<PharmacySize>('petite');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | 'essai'>(
    'essai'
  );
  const [installationPaid, setInstallationPaid] = useState<boolean>(true);
  const [installationDone, setInstallationDone] = useState<boolean>(false);
  const [commissioningDone, setCommissioningDone] = useState<boolean>(false);
  const [trainingDone, setTrainingDone] = useState<boolean>(false);
  const [trainingDate, setTrainingDate] = useState<string>(
    toDateInputValue(new Date())
  );
  const [trainedPeople, setTrainedPeople] = useState<string>(
    'Propriétaire, Gérant, Vendeur'
  );
  const [ownerPassword, setOwnerPassword] = useState('1234');
  const [trialStartDate, setTrialStartDate] = useState<string>(
    toDateInputValue(new Date())
  );
  const [error, setError] = useState('');

  if (!open) return null;

  const installationFee = INSTALLATION_FEES[size];
  const allOnboardingDone =
    installationDone && commissioningDone && trainingDone;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !name.trim() ||
      !ownerName.trim() ||
      !district.trim() ||
      !city.trim() ||
      !phone.trim()
    ) {
      setError(
        'Veuillez remplir le nom de la pharmacie, le pharmacien, le quartier, la ville et le téléphone.'
      );
      return;
    }
    if (ownerPassword.trim().length < 4) {
      setError('Le mot de passe pour la pharmacie doit contenir au moins 4 caractères.');
      return;
    }
    if (!trialStartDate) {
      setError('Veuillez choisir la date de début de l’essai de 14 jours.');
      return;
    }

    setError('');
    onCreatePharmacy({
      requestId: request?.id,
      name: name.trim(),
      ownerName: ownerName.trim(),
      district: district.trim(),
      city: city.trim(),
      phone: phone.trim(),
      email: email.trim(),
      size,
      selectedPlan,
      installationPaid,
      installationDone,
      commissioningDone,
      trainingDone,
      trainingDate,
      trainedPeople: trainedPeople.trim(),
      ownerPassword: ownerPassword.trim(),
      trialStartDate,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-brand-soft flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-title">
                Fiche d’inscription — Création de pharmacie
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Réservé au Super Admin. Crée le compte pharmacie, l’accès
                Propriétaire et démarre les 14 jours d’essai.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Nom de la pharmacie
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex : Pharmacie Sainte-Thérèse"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Nom du pharmacien
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ex : Dr. Arnaud Kanza"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Quartier
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Ex : Talangaï"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Ville
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Brazzaville"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Téléphone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+242 06 000 00 00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Email (optionnel)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@pharmacie.cg"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
          </div>

          <PharmacySizeClassifier
            onAutoSelect={(detectedSize) => setSize(detectedSize)}
          />

          <div>
            <label className="block text-sm font-medium text-body mb-2">
              Type de pharmacie (Frais d’installation)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSize('petite')}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  size === 'petite'
                    ? 'border-[#0E7A4D] bg-emerald-brand-soft'
                    : 'border-line bg-subtle hover:bg-card'
                }`}
              >
                <div className="text-sm font-bold text-title">
                  Petite pharmacie / Dépôt
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] mt-0.5">
                  50.000 FCFA installation
                </div>
              </button>
              <button
                type="button"
                onClick={() => setSize('grande')}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  size === 'grande'
                    ? 'border-[#0E7A4D] bg-emerald-brand-soft'
                    : 'border-line bg-subtle hover:bg-card'
                }`}
              >
                <div className="text-sm font-bold text-title">
                  Grande pharmacie
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] mt-0.5">
                  75.000 FCFA installation
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Abonnement (en FCFA)
              </label>
              <select
                value={selectedPlan}
                onChange={(e) =>
                  setSelectedPlan(e.target.value as SubscriptionPlan | 'essai')
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              >
                <option value="essai">Essai gratuit 14 jours (puis abonnement)</option>
                {PHARMAPRO_PLANS.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.label} — {formatFCFA(plan.price)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Installation payée
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInstallationPaid(true)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                    installationPaid
                      ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                      : 'bg-subtle text-body border-line'
                  }`}
                >
                  Oui
                </button>
                <button
                  type="button"
                  onClick={() => setInstallationPaid(false)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                    !installationPaid
                      ? 'bg-[#B42318] text-white border-[#B42318]'
                      : 'bg-subtle text-body border-line'
                  }`}
                >
                  Non
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Mot de passe pour la pharmacie
              </label>
              <PasswordInput
                value={ownerPassword}
                onChange={setOwnerPassword}
                placeholder="Ex : 1234"
                inputClassName="py-2.5"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-body mb-1">
                Date de début de l’essai (14 jours)
              </label>
              <input
                type="date"
                value={trialStartDate}
                onChange={(e) => setTrialStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>
          </div>

          {/* Suivi d'installation, mise en service et formation */}
          <div className="rounded-2xl border border-line bg-subtle p-4 space-y-3">
            <div>
              <div className="text-sm font-bold text-title">
                Suivi : Installation + Mise en service + Formation
              </div>
              <p className="text-xs text-muted mt-0.5">
                Tant que les 3 cases ne sont pas cochées, la pharmacie reste en
                statut « En cours d’installation ». Dès que les 3 sont cochées,
                les 14 jours d’essai gratuit démarrent.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={installationDone}
                onClick={() => setInstallationDone((v) => !v)}
                className={`flex items-start gap-2 p-3 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                  installationDone
                    ? 'border-[#0E7A4D] bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]'
                    : 'border-line bg-card text-body hover:border-[#0E7A4D]/60'
                }`}
              >
                {installationDone ? (
                  <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 shrink-0 mt-0.5 text-muted" />
                )}
                <span>Installation faite</span>
              </button>

              <button
                type="button"
                role="checkbox"
                aria-checked={commissioningDone}
                onClick={() => setCommissioningDone((v) => !v)}
                className={`flex items-start gap-2 p-3 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                  commissioningDone
                    ? 'border-[#0E7A4D] bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]'
                    : 'border-line bg-card text-body hover:border-[#0E7A4D]/60'
                }`}
              >
                {commissioningDone ? (
                  <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 shrink-0 mt-0.5 text-muted" />
                )}
                <span>Mise en service faite</span>
              </button>

              <button
                type="button"
                role="checkbox"
                aria-checked={trainingDone}
                onClick={() => setTrainingDone((v) => !v)}
                className={`flex items-start gap-2 p-3 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                  trainingDone
                    ? 'border-[#0E7A4D] bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]'
                    : 'border-line bg-card text-body hover:border-[#0E7A4D]/60'
                }`}
              >
                {trainingDone ? (
                  <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 shrink-0 mt-0.5 text-muted" />
                )}
                <span>Formation faite (Propriétaire + Gérant formés)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-body mb-1">
                  Date de formation
                </label>
                <input
                  type="date"
                  value={trainingDate}
                  onChange={(e) => setTrainingDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-body mb-1">
                  Personnes formées
                </label>
                <input
                  type="text"
                  value={trainedPeople}
                  onChange={(e) => setTrainedPeople(e.target.value)}
                  placeholder="Propriétaire, Gérant, Vendeur"
                  className="w-full px-3 py-2 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>
            </div>
          </div>

          <div className="bg-subtle border border-line rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted">
              Installation :{' '}
              <strong className="font-mono text-title">
                {formatFCFA(installationFee)}
              </strong>{' '}
              ({installationPaid ? 'Payée' : 'Non payée'})
            </span>
            <span
              className={`font-semibold ${
                allOnboardingDone && installationPaid
                  ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                  : 'text-[#B54708] dark:text-[#FCD34D]'
              }`}
            >
              {!allOnboardingDone
                ? 'Statut : En cours d’installation (essai bloqué jusqu’aux 3 coches)'
                : !installationPaid
                  ? 'En attente de paiement installation'
                  : selectedPlan === 'essai'
                    ? '14 jours d’essai gratuit dès la création'
                    : `Formule ${selectedPlan} sélectionnée`}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="sm:w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="sm:w-2/3 py-3 px-4 rounded-xl gold-btn btn-focus text-sm font-bold cursor-pointer"
            >
              Créer la pharmacie
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
