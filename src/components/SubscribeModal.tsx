import { FormEvent, useState } from 'react';
import { CheckCircle2, Send, X } from 'lucide-react';

interface SubscribeModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitRequest: (payload: {
    pharmacyName: string;
    ownerName: string;
    district: string;
    city: string;
    phone: string;
  }) => void;
}

export function SubscribeModal({
  open,
  onClose,
  onSubmitRequest,
}: SubscribeModalProps) {
  const [pharmacyName, setPharmacyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('Brazzaville');
  const [phone, setPhone] = useState('+242 ');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setSubmitted(false);
    setError('');
    setPharmacyName('');
    setOwnerName('');
    setDistrict('');
    setCity('Brazzaville');
    setPhone('+242 ');
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !pharmacyName.trim() ||
      !ownerName.trim() ||
      !district.trim() ||
      !city.trim() ||
      phone.replace(/\D/g, '').length < 8
    ) {
      setError(
        'Veuillez remplir tous les champs (nom de la pharmacie, pharmacien, quartier, ville et téléphone WhatsApp).'
      );
      return;
    }

    setError('');
    onSubmitRequest({
      pharmacyName: pharmacyName.trim(),
      ownerName: ownerName.trim(),
      district: district.trim(),
      city: city.trim(),
      phone: phone.trim(),
    });
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-lg max-h-[92vh] overflow-y-auto p-6">
        {submitted ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-brand-soft flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-[#0E7A4D] dark:text-[#6EE7B7]" />
            </div>
            <h2 className="text-2xl font-bold text-title">
              Demande envoyée !
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Votre demande pour{' '}
              <strong className="text-title">{pharmacyName}</strong> est en
              attente de validation. Le Super Admin va vous contacter sur
              WhatsApp (<strong className="font-mono">{phone}</strong>) pour
              valider votre installation et créer votre accès.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="w-full gold-btn btn-focus py-3.5 px-5 rounded-xl text-sm font-bold cursor-pointer"
            >
              Retour à l’accueil
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold text-title">
                  Demande d’abonnement - PharmaPro Congo
                </h2>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">
                  Remplis ce formulaire, le Super Admin va te contacter pour
                  valider ton installation. L’essai gratuit de 14 jours démarre
                  après validation du paiement d’installation.
                </p>
              </div>
              <button
                onClick={handleClose}
                aria-label="Fermer"
                className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-emerald-brand-border bg-emerald-brand-soft p-3.5 text-xs sm:text-sm font-medium text-[#0A3D24] dark:text-[#A7F3D0] leading-relaxed">
              Les frais d’installation comprennent l’installation, la mise en
              service et la formation de ton équipe. La formation est offerte une
              seule fois au début.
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
                  placeholder="Ex : Pharmacie du Rond-Point"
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
                  placeholder="Ex : Dr. Jean-Paul Mboungou"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                />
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
                    placeholder="Ex : Moungali, Poto-Poto..."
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

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Téléphone WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+242 06 000 00 00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-[#B42318] dark:text-[#FCA5A5] font-medium"
                >
                  {error}
                </p>
              )}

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
                  Envoyer ma demande
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
