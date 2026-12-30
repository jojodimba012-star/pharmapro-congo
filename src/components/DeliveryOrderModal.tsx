import { FormEvent, useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  MapPin,
  Minus,
  Phone,
  Pill,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Medicine, PAYMENT_METHOD_LABELS, PaymentMethod } from '../types';
import { DeliveryOrder, DeliveryOrderItem, DeliveryStatus } from '../typesPharma';
import { formatDateTimeFR, formatFCFA, getExpiryStatus } from '../lib/format';

interface DeliveryOrderModalProps {
  open: boolean;
  onClose: () => void;
  pharmacyName: string;
  pharmacyAccountId: string;
  medicines: Medicine[];
  latestDeliveryOrder?: DeliveryOrder | null;
  onCreateDeliveryOrder: (payload: {
    accountId: string;
    pharmacyName: string;
    clientName: string;
    clientPhone: string;
    district: string;
    street: string;
    landmark: string;
    items: DeliveryOrderItem[];
    paymentMethod: PaymentMethod;
  }) => DeliveryOrder;
}

const DELIVERY_FEE = 1000;

const TRACKING_STEPS: {
  id: DeliveryStatus;
  label: string;
  emoji: string;
}[] = [
  { id: 'recue', label: 'Commande reçue', emoji: '✅' },
  { id: 'en_preparation', label: 'En préparation', emoji: '💊' },
  { id: 'en_route', label: 'Livreur en route', emoji: '🛵' },
  { id: 'livree', label: 'Livré', emoji: '🏠' },
];

export function DeliveryOrderModal({
  open,
  onClose,
  pharmacyName,
  pharmacyAccountId,
  medicines,
  latestDeliveryOrder,
  onCreateDeliveryOrder,
}: DeliveryOrderModalProps) {
  const [search, setSearch] = useState('');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [district, setDistrict] = useState('Moungali');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('especes');
  const [error, setError] = useState('');
  const [showTracking, setShowTracking] = useState(false);

  const availableMedicines = useMemo(
    () =>
      medicines.filter(
        (m) => m.quantity > 0 && getExpiryStatus(m.expirationDate).level !== 'perime'
      ),
    [medicines]
  );

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return availableMedicines;
    return availableMedicines.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  }, [availableMedicines, search]);

  const selectedItems: DeliveryOrderItem[] = useMemo(() => {
    return availableMedicines
      .filter((m) => (selectedQty[m.id] ?? 0) > 0)
      .map((m) => ({
        medicineId: m.id,
        medicineName: m.name,
        quantity: selectedQty[m.id],
        unitPrice: m.sellingPrice,
      }));
  }, [availableMedicines, selectedQty]);

  const subtotal = selectedItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const totalAmount = subtotal > 0 ? subtotal + DELIVERY_FEE : 0;

  if (!open) return null;

  const adjustMedQty = (med: Medicine, delta: number) => {
    setError('');
    setSelectedQty((prev) => {
      const current = prev[med.id] ?? 0;
      const next = Math.max(0, Math.min(med.quantity, current + delta));
      return { ...prev, [med.id]: next };
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedItems.length === 0) {
      setError('Sélectionnez au moins un médicament pour votre livraison.');
      return;
    }
    if (!clientName.trim() || !clientPhone.trim()) {
      setError('Indiquez votre nom et votre numéro de téléphone.');
      return;
    }
    if (!district.trim() || !street.trim() || !landmark.trim()) {
      setError('Indiquez votre quartier, rue et un repère précis.');
      return;
    }

    onCreateDeliveryOrder({
      accountId: pharmacyAccountId,
      pharmacyName,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      district: district.trim(),
      street: street.trim(),
      landmark: landmark.trim(),
      items: selectedItems,
      paymentMethod,
    });

    setSelectedQty({});
    setShowTracking(true);
  };

  const activeOrder = latestDeliveryOrder ?? null;
  const activeStepIndex = activeOrder
    ? TRACKING_STEPS.findIndex((s) => s.id === activeOrder.status)
    : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Bike className="w-5 h-5 text-[#FACC15]" />
            <span>🛵 Commander + Livraison 30 min</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[84vh] overflow-y-auto">
          {/* Bannière distance + frais + délai */}
          <div className="p-4 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                {pharmacyName} - à 500m - Livraison 1.000 FCFA - Arrivée dans 30 min
              </div>
            </div>
            {activeOrder && (
              <button
                type="button"
                onClick={() => setShowTracking((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-[#0E7A4D] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {showTracking ? 'Nouvelle commande' : 'Suivre ma commande'}
              </button>
            )}
          </div>

          {showTracking && activeOrder ? (
            <div className="space-y-5">
              <div className="bg-subtle border border-line rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-muted">
                      Commande du {formatDateTimeFR(activeOrder.createdAt)}
                    </div>
                    <h3 className="text-lg font-bold text-title">
                      Suivi en direct de votre livraison
                    </h3>
                  </div>
                  <span className="font-mono font-bold text-base text-[#0E7A4D] dark:text-[#6EE7B7]">
                    {formatFCFA(activeOrder.totalAmount)}
                  </span>
                </div>

                {/* Barre de progression 4 étapes */}
                <div className="space-y-3">
                  <div className="w-full h-2.5 bg-card rounded-full overflow-hidden border border-line">
                    <div
                      className="h-full bg-[#0E7A4D] transition-all duration-300"
                      style={{
                        width: `${((Math.max(0, activeStepIndex) + 1) / TRACKING_STEPS.length) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TRACKING_STEPS.map((step, idx) => {
                      const reached = idx <= activeStepIndex;
                      const current = idx === activeStepIndex;
                      return (
                        <div
                          key={step.id}
                          className={`p-2.5 rounded-xl border text-center text-xs font-bold ${
                            current
                              ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                              : reached
                                ? 'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] border-emerald-brand-border'
                                : 'bg-card text-muted border-line'
                          }`}
                        >
                          <div className="text-base">{step.emoji}</div>
                          <div className="mt-0.5">{step.label}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Infos livreur */}
                <div className="bg-card border border-line rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-emerald-brand-soft border border-emerald-brand-border flex items-center justify-center">
                      <Bike className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                    </div>
                    <div>
                      <div className="text-xs text-muted">Votre livreur</div>
                      <div className="font-bold text-title">
                        {activeOrder.driverName}
                      </div>
                      <div className="text-xs font-mono text-[#0E7A4D] dark:text-[#6EE7B7] font-semibold">
                        {activeOrder.driverPhone}
                      </div>
                    </div>
                  </div>
                  <a
                    href={`tel:${activeOrder.driverPhone.replace(/\s+/g, '')}`}
                    className="emerald-btn px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Appeler le livreur
                  </a>
                </div>

                <div className="text-xs text-muted space-y-1">
                  <div>
                    <strong className="text-title">Adresse :</strong>{' '}
                    {activeOrder.district}, {activeOrder.street} (Repère :{' '}
                    {activeOrder.landmark})
                  </div>
                  <div>
                    <strong className="text-title">Paiement :</strong>{' '}
                    {activeOrder.paymentMethod === 'especes'
                      ? 'Espèces à la livraison'
                      : PAYMENT_METHOD_LABELS[activeOrder.paymentMethod]}
                  </div>
                  <div>
                    <strong className="text-title">Articles :</strong>{' '}
                    {activeOrder.items
                      .map((i) => `${i.quantity} × ${i.medicineName}`)
                      .join(', ')}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Choisir médicaments */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-sm font-bold text-title flex items-center gap-1.5">
                    <Pill className="w-4 h-4 text-[#0E7A4D]" />
                    <span>1. Choisissez vos médicaments</span>
                  </label>
                  <div className="relative sm:w-64">
                    <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Rechercher un médicament..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-line text-xs"
                    />
                  </div>
                </div>

                <div className="max-h-52 overflow-y-auto divide-y divide-line border border-line rounded-xl bg-subtle">
                  {filteredMedicines.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted">
                      Aucun médicament trouvé.
                    </div>
                  ) : (
                    filteredMedicines.map((med) => {
                      const qty = selectedQty[med.id] ?? 0;
                      return (
                        <div
                          key={med.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-title truncate">
                              {med.name}
                            </div>
                            <div className="text-xs font-mono text-[#0E7A4D] dark:text-[#6EE7B7] font-bold">
                              {formatFCFA(med.sellingPrice)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustMedQty(med, -1)}
                              disabled={qty === 0}
                              className="w-7 h-7 rounded-lg border border-line bg-card flex items-center justify-center cursor-pointer disabled:opacity-40"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono font-bold w-6 text-center text-xs">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustMedQty(med, 1)}
                              className="w-7 h-7 rounded-lg border border-line bg-card flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 2. Adresse et coordonnées */}
              <div className="space-y-3">
                <div className="text-sm font-bold text-title">
                  2. Votre adresse de livraison (Brazzaville / Pointe-Noire)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Votre nom (ex: Maman Nadège)"
                    className="px-3.5 py-2.5 rounded-xl border border-line text-sm"
                    required
                  />
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Téléphone (+242 06 ...)"
                    className="px-3.5 py-2.5 rounded-xl border border-line text-sm"
                    required
                  />
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Quartier (ex: Moungali, Poto-Poto)"
                    className="px-3.5 py-2.5 rounded-xl border border-line text-sm"
                    required
                  />
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Rue / Avenue / Numéro"
                    className="px-3.5 py-2.5 rounded-xl border border-line text-sm"
                    required
                  />
                </div>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Repère précis (ex: À côté de l’école, portail vert)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm"
                  required
                />
              </div>

              {/* 3. Paiement */}
              <div className="space-y-2">
                <div className="text-sm font-bold text-title">
                  3. Mode de paiement
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'especes', label: 'Espèces à la livraison' },
                      { id: 'mtn_momo', label: 'MTN MoMo' },
                      { id: 'airtel_money', label: 'Airtel Money' },
                    ] as { id: PaymentMethod; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        paymentMethod === opt.id
                          ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                          : 'bg-subtle text-body border-line hover:border-[#0E7A4D]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                  {error}
                </p>
              )}

              {/* Résumé & validation */}
              <div className="bg-subtle border border-line rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5 text-xs">
                  <div className="text-muted">
                    Médicaments : <strong>{formatFCFA(subtotal)}</strong> ·
                    Livraison : <strong>{formatFCFA(DELIVERY_FEE)}</strong>
                  </div>
                  <div className="font-mono tabular-nums text-xl font-bold text-title">
                    Total : {formatFCFA(totalAmount)}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={selectedItems.length === 0}
                  className="gold-btn btn-focus px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Confirmer livraison 30 min
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
