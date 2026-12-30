import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  Medicine,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  Sale,
  TeamMember,
} from '../../types';
import { CartSaleItem, PhClient } from '../../typesPharma';
import {
  formatDateTimeFR,
  formatFCFA,
  getExpiryStatus,
  isSameDay,
  isWithinLastDays,
} from '../../lib/format';
import { RolePermissions } from '../../lib/permissions';

interface SalesSectionProps {
  medicines: Medicine[];
  sales: Sale[];
  currentUser: TeamMember;
  permissions: RolePermissions;
  pharmacyName: string;
  teamMembers: TeamMember[];
  clients: PhClient[];
  pendingCartItems?: CartSaleItem[];
  onClearPendingCartItems?: () => void;
  onOpenScanPrescription?: () => void;
  onRecordSale: (payload: {
    medicineId: string;
    quantity: number;
    paymentMethod: PaymentMethod;
    clientId?: string;
    useLoyaltyDiscount?: boolean;
  }) => Sale | null;
  onRecordCartSale?: (payload: {
    items: CartSaleItem[];
    paymentMethod: PaymentMethod;
    clientId?: string;
    useLoyaltyDiscount?: boolean;
  }) => Sale[];
  onCancelSale: (saleId: string) => void;
}

type HistoryFilter = 'jour' | 'semaine' | 'mois' | 'tout';

export function SalesSection({
  medicines,
  sales,
  currentUser,
  permissions,
  pharmacyName,
  teamMembers,
  clients,
  pendingCartItems,
  onClearPendingCartItems,
  onOpenScanPrescription,
  onRecordSale,
  onRecordCartSale,
  onCancelSale,
}: SalesSectionProps) {
  const isCounterMode = currentUser.role === 'vendeur';
  const availableMedicines = medicines.filter(
    (m) => m.quantity > 0 && getExpiryStatus(m.expirationDate).level !== 'perime'
  );
  const allPositiveMedicines = medicines.filter((m) => m.quantity > 0);
  const selectableMedicines = isCounterMode ? availableMedicines : allPositiveMedicines;

  const [selectedMedId, setSelectedMedId] = useState<string>(
    availableMedicines[0]?.id ?? selectableMedicines[0]?.id ?? ''
  );
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<CartSaleItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('especes');
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [useLoyaltyDiscount, setUseLoyaltyDiscount] = useState<boolean>(false);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('jour');
  const [sellerFilter, setSellerFilter] = useState<string>('tous');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [receiptSales, setReceiptSales] = useState<Sale[] | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingCartItems && pendingCartItems.length > 0) {
      setCart((prev) => {
        const merged = [...prev];
        for (const incoming of pendingCartItems) {
          const existingIdx = merged.findIndex(
            (i) => i.medicineId === incoming.medicineId
          );
          const med = medicines.find((m) => m.id === incoming.medicineId);
          const maxQty = med ? med.quantity : incoming.quantity;
          if (existingIdx >= 0) {
            merged[existingIdx] = {
              ...merged[existingIdx],
              quantity: Math.min(
                maxQty,
                merged[existingIdx].quantity + incoming.quantity
              ),
            };
          } else {
            merged.push({
              ...incoming,
              quantity: Math.min(maxQty, Math.max(1, incoming.quantity)),
            });
          }
        }
        return merged;
      });
      setSuccessMsg(
        `${pendingCartItems.length} médicament(s) de l’ordonnance ajoutés au panier.`
      );
      setError('');
      onClearPendingCartItems?.();
    }
  }, [pendingCartItems, medicines, onClearPendingCartItems]);

  const selectedMed = medicines.find((m) => m.id === selectedMedId) ?? null;
  const expiry = selectedMed ? getExpiryStatus(selectedMed.expirationDate) : null;
  const selectedClient = clients.find((c) => c.id === selectedClientId) ?? null;
  const clientHasLoyaltyDiscount = (selectedClient?.loyaltyPoints ?? 0) >= 1000;

  const isCartActive = cart.length > 0;

  const rawTotalPreview = isCartActive
    ? cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    : selectedMed
      ? quantity * selectedMed.sellingPrice
      : 0;

  const rawProfitPreview = isCartActive
    ? cart.reduce((sum, item) => {
        const med = medicines.find((m) => m.id === item.medicineId);
        const cost = med ? med.purchasePrice : 0;
        return sum + (item.unitPrice - cost) * item.quantity;
      }, 0)
    : selectedMed
      ? quantity * (selectedMed.sellingPrice - selectedMed.purchasePrice)
      : 0;

  const finalTotalPreview =
    useLoyaltyDiscount && clientHasLoyaltyDiscount
      ? Math.round(rawTotalPreview * 0.95)
      : rawTotalPreview;
  const finalProfitPreview =
    useLoyaltyDiscount && clientHasLoyaltyDiscount
      ? Math.round(rawProfitPreview * 0.95)
      : rawProfitPreview;

  const now = useMemo(() => new Date(), []);

  // Ventes visibles selon le rôle
  const scopedSales = useMemo(() => {
    if (permissions.canSeeAllSales) return sales;
    // Pharmacien et Vendeur voient uniquement LEURS ventes du jour
    return sales.filter(
      (s) => s.sellerId === currentUser.id && isSameDay(s.createdAt, now)
    );
  }, [sales, permissions.canSeeAllSales, currentUser.id, now]);

  const todaySalesTotal = useMemo(
    () =>
      scopedSales
        .filter((s) => isSameDay(s.createdAt, now))
        .reduce((sum, s) => sum + s.totalPrice, 0),
    [scopedSales, now]
  );

  const todayProfitTotal = useMemo(
    () =>
      scopedSales
        .filter((s) => isSameDay(s.createdAt, now))
        .reduce((sum, s) => sum + s.profit, 0),
    [scopedSales, now]
  );

  const filteredSales = useMemo(() => {
    const sorted = [...scopedSales].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return sorted.filter((s) => {
      if (permissions.canSeeAllSales) {
        if (historyFilter === 'jour' && !isSameDay(s.createdAt, now)) return false;
        if (historyFilter === 'semaine' && !isWithinLastDays(s.createdAt, 7, now))
          return false;
        if (historyFilter === 'mois' && !isWithinLastDays(s.createdAt, 30, now))
          return false;
        if (sellerFilter !== 'tous' && s.sellerId !== sellerFilter) return false;
      }
      return true;
    });
  }, [scopedSales, permissions.canSeeAllSales, historyFilter, sellerFilter, now]);

  const filteredTotal = filteredSales.reduce((sum, s) => sum + s.totalPrice, 0);
  const filteredProfit = filteredSales.reduce((sum, s) => sum + s.profit, 0);

  const adjustQty = (delta: number) => {
    if (!selectedMed) return;
    setError('');
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > selectedMed.quantity) return selectedMed.quantity;
      return next;
    });
  };

  const handleAddSelectedToCart = () => {
    setError('');
    setSuccessMsg(null);
    if (!selectedMed) {
      setError('Veuillez choisir un médicament.');
      return;
    }
    if (expiry && expiry.level === 'perime') {
      setError('Ajout bloqué : ce médicament est PÉRIMÉ.');
      return;
    }
    if (quantity <= 0 || quantity > selectedMed.quantity) {
      setError('Quantité indisponible en stock.');
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.medicineId === selectedMed.id);
      if (idx >= 0) {
        const nextQty = Math.min(selectedMed.quantity, prev[idx].quantity + quantity);
        return prev.map((c, i) => (i === idx ? { ...c, quantity: nextQty } : c));
      }
      return [
        ...prev,
        {
          medicineId: selectedMed.id,
          medicineName: selectedMed.name,
          quantity,
          unitPrice: selectedMed.sellingPrice,
        },
      ];
    });
    setQuantity(1);
  };

  const updateCartItemQty = (medicineId: string, delta: number) => {
    const med = medicines.find((m) => m.id === medicineId);
    const maxQty = med ? med.quantity : 99;
    setCart((prev) =>
      prev.map((item) => {
        if (item.medicineId !== medicineId) return item;
        const next = Math.min(maxQty, Math.max(1, item.quantity + delta));
        return { ...item, quantity: next };
      })
    );
  };

  const removeCartItem = (medicineId: string) => {
    setCart((prev) => prev.filter((item) => item.medicineId !== medicineId));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg(null);

    if (isCartActive) {
      for (const item of cart) {
        const med = medicines.find((m) => m.id === item.medicineId);
        if (!med || med.quantity < item.quantity) {
          setError(`Stock insuffisant pour ${item.medicineName}.`);
          return;
        }
        if (getExpiryStatus(med.expirationDate).level === 'perime') {
          setError(`Vente bloquée : ${item.medicineName} est PÉRIMÉ.`);
          return;
        }
      }

      if (onRecordCartSale) {
        const recordedList = onRecordCartSale({
          items: cart,
          paymentMethod,
          clientId: selectedClientId || undefined,
          useLoyaltyDiscount: useLoyaltyDiscount && clientHasLoyaltyDiscount,
        });
        if (recordedList.length > 0) {
          setReceiptSales(recordedList);
          setSuccessMsg(
            `Vente du panier encaissée : ${recordedList.length} article(s) (${formatFCFA(finalTotalPreview)}).`
          );
          setCart([]);
          setUseLoyaltyDiscount(false);
        }
      } else {
        const recorded: Sale[] = [];
        for (const item of cart) {
          const s = onRecordSale({
            medicineId: item.medicineId,
            quantity: item.quantity,
            paymentMethod,
            clientId: selectedClientId || undefined,
            useLoyaltyDiscount: useLoyaltyDiscount && clientHasLoyaltyDiscount,
          });
          if (s) recorded.push(s);
        }
        if (recorded.length > 0) {
          setReceiptSales(recorded);
          setSuccessMsg(
            `Vente du panier encaissée : ${recorded.length} article(s) (${formatFCFA(finalTotalPreview)}).`
          );
          setCart([]);
          setUseLoyaltyDiscount(false);
        }
      }
      return;
    }

    if (!selectedMed) {
      setError('Veuillez choisir un médicament.');
      return;
    }
    if (expiry && expiry.level === 'perime') {
      setError('Vente bloquée : ce médicament est PÉRIMÉ - Ne pas vendre.');
      return;
    }
    if (quantity <= 0) {
      setError('La quantité doit être supérieure à 0.');
      return;
    }
    if (quantity > selectedMed.quantity) {
      setError(
        permissions.canSeeTotalStockCount
          ? `Stock insuffisant. Il ne reste que ${selectedMed.quantity} unité${selectedMed.quantity > 1 ? 's' : ''}.`
          : 'Quantité indisponible actuellement. Réduisez la quantité ou demandez au pharmacien.'
      );
      return;
    }

    const recorded = onRecordSale({
      medicineId: selectedMed.id,
      quantity,
      paymentMethod,
      clientId: selectedClientId || undefined,
      useLoyaltyDiscount: useLoyaltyDiscount && clientHasLoyaltyDiscount,
    });

    if (recorded) {
      setReceiptSales([recorded]);
      setSuccessMsg(
        `Vente encaissée : ${quantity} × ${selectedMed.name} (${formatFCFA(finalTotalPreview)}).`
      );
      setQuantity(1);
      setUseLoyaltyDiscount(false);
    }
  };

  const receiptTotal = receiptSales
    ? receiptSales.reduce((sum, s) => sum + s.totalPrice, 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            {isCounterMode ? 'Vente au comptoir' : 'Gestion des ventes'}
          </h2>
          <p className="text-sm text-muted mt-1">
            {isCounterMode
              ? 'Choisissez un médicament, la quantité, encaissez puis imprimez le reçu.'
              : 'Le stock diminue automatiquement après chaque vente validée.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {onOpenScanPrescription && (
            <button
              type="button"
              onClick={onOpenScanPrescription}
              className="gold-btn btn-focus px-4 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Camera className="w-4 h-4" />
              <span>📸 Scanner Ordonnance</span>
            </button>
          )}

          <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-xl px-5 py-3">
            <div className="text-xs font-medium text-[#0E7A4D] dark:text-[#6EE7B7]">
              {permissions.canSeeTotalPharmacyRevenue
                ? 'Total ventes du jour'
                : 'Mes ventes du jour'}
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
              {formatFCFA(todaySalesTotal)}
            </div>
          </div>

          {permissions.canSeePurchaseAndProfit && (
            <div className="bg-card border border-line rounded-xl px-5 py-3">
              <div className="text-xs font-medium text-muted">
                Bénéfice du jour
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-title">
                {formatFCFA(todayProfitTotal)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Formulaire de vente (très gros boutons en mode Vendeur) */}
      <form
        onSubmit={handleSubmit}
        className="bg-card border border-line rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-bold text-title">
            <ShoppingCart className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
            <span>{isCounterMode ? 'Nouvel encaissement' : 'Enregistrer une vente'}</span>
          </div>
          {onOpenScanPrescription && (
            <button
              type="button"
              onClick={onOpenScanPrescription}
              className="text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Scanner une ordonnance photo IA
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className={isCounterMode ? 'md:col-span-12' : 'md:col-span-5'}>
            <label className="block text-sm font-medium text-body mb-1.5">
              Médicament
            </label>
            <select
              value={selectedMedId}
              onChange={(e) => {
                setSelectedMedId(e.target.value);
                setQuantity(1);
                setError('');
              }}
              className={`w-full px-4 rounded-xl border border-line focus:outline-none focus:border-[#0E7A4D] ${
                isCounterMode ? 'py-4 text-base font-semibold' : 'py-2.5 text-sm'
              }`}
            >
              {selectableMedicines.length === 0 ? (
                <option value="">Aucun médicament disponible</option>
              ) : (
                selectableMedicines.map((m) => {
                  const st = getExpiryStatus(m.expirationDate);
                  const stockText = permissions.canSeeTotalStockCount
                    ? ` (Stock: ${m.quantity})`
                    : '';
                  const expText = st.level === 'perime' ? ' [PÉRIMÉ]' : '';
                  return (
                    <option key={m.id} value={m.id}>
                      {m.name} — {formatFCFA(m.sellingPrice)}
                      {stockText}
                      {expText}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className={isCounterMode ? 'md:col-span-5' : 'md:col-span-2'}>
            <label className="block text-sm font-medium text-body mb-1.5">
              Quantité
            </label>
            {isCounterMode ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustQty(-1)}
                  aria-label="Diminuer la quantité"
                  className="w-14 h-14 rounded-xl border border-line bg-subtle hover:bg-emerald-brand-soft text-title flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-6 h-6" />
                </button>
                <div className="flex-1 h-14 rounded-xl border border-line bg-card flex items-center justify-center font-mono tabular-nums text-2xl font-bold text-title">
                  {quantity}
                </div>
                <button
                  type="button"
                  onClick={() => adjustQty(1)}
                  aria-label="Augmenter la quantité"
                  className="w-14 h-14 rounded-xl border border-line bg-subtle hover:bg-emerald-brand-soft text-title flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
            ) : (
              <input
                type="number"
                min="1"
                max={selectedMed ? selectedMed.quantity : undefined}
                value={quantity}
                onChange={(e) => {
                  const val = Math.max(1, Math.floor(Number(e.target.value) || 1));
                  setQuantity(val);
                  setError('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
              />
            )}
          </div>

          <div className={isCounterMode ? 'md:col-span-7' : 'md:col-span-3'}>
            <label className="block text-sm font-medium text-body mb-1.5">
              Mode de paiement
            </label>
            {isCounterMode ? (
              <div className="grid grid-cols-3 gap-2">
                {(['especes', 'mtn_momo', 'airtel_money'] as PaymentMethod[]).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`h-14 px-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                        paymentMethod === method
                          ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                          : 'bg-subtle text-body border-line hover:border-[#0E7A4D]'
                      }`}
                    >
                      {PAYMENT_METHOD_LABELS[method]}
                    </button>
                  )
                )}
              </div>
            ) : (
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              >
                <option value="especes">Espèces</option>
                <option value="mtn_momo">MTN MoMo</option>
                <option value="airtel_money">Airtel Money</option>
              </select>
            )}
          </div>

          <div className={isCounterMode ? 'md:col-span-12' : 'md:col-span-2'}>
            <button
              type="button"
              onClick={handleAddSelectedToCart}
              disabled={!selectedMed || expiry?.level === 'perime'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] font-bold text-xs sm:text-sm hover:bg-emerald-brand-soft transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Panier</span>
            </button>
          </div>
        </div>

        {/* Panier multi-articles (peuplé via Scan Ordonnance IA ou bouton + Panier) */}
        {isCartActive && (
          <div className="bg-emerald-brand-soft/60 border border-emerald-brand-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-title flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                <span>Panier en cours ({cart.length} article{cart.length > 1 ? 's' : ''})</span>
              </div>
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5] hover:underline cursor-pointer"
              >
                Vider le panier
              </button>
            </div>

            <div className="divide-y divide-line bg-card rounded-xl border border-line">
              {cart.map((item) => (
                <div
                  key={item.medicineId}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-title truncate">
                      {item.medicineName}
                    </div>
                    <div className="text-xs font-mono text-muted">
                      {formatFCFA(item.unitPrice)} / boîte
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCartItemQty(item.medicineId, -1)}
                      className="w-7 h-7 rounded-lg border border-line bg-subtle flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-bold w-6 text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartItemQty(item.medicineId, 1)}
                      className="w-7 h-7 rounded-lg border border-line bg-subtle flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-[#0E7A4D] dark:text-[#6EE7B7] min-w-[90px] text-right">
                    {formatFCFA(item.unitPrice * item.quantity)}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartItem(item.medicineId)}
                    aria-label="Retirer"
                    className="p-1 text-muted hover:text-[#B42318] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Client & Carte de Fidélité */}
        <div className="bg-subtle border border-line rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-title flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#0E7A4D]" />
              <span>Client & Fidélité (pour cumuler les points)</span>
            </label>
            {selectedClient && (
              <span className="font-mono text-xs text-[#0E7A4D] dark:text-[#6EE7B7] font-bold">
                Points actuels : {selectedClient.loyaltyPoints ?? 0} pts
              </span>
            )}
          </div>

          <select
            value={selectedClientId}
            onChange={(e) => {
              setSelectedClientId(e.target.value);
              setUseLoyaltyDiscount(false);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm bg-card focus:outline-none focus:border-[#0E7A4D]"
          >
            <option value="">-- Aucun client sélectionné (Anonyme) --</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone}) — {c.loyaltyPoints ?? 0} pts
              </option>
            ))}
          </select>

          {selectedClient && clientHasLoyaltyDiscount && (
            <div className="p-3 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                🎉 Bravo ! <strong>{selectedClient.name}</strong> a {selectedClient.loyaltyPoints} points, il gagne 5% de réduction sur cette vente !
              </span>
              <button
                type="button"
                onClick={() => setUseLoyaltyDiscount((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  useLoyaltyDiscount
                    ? 'bg-[#0E7A4D] text-white'
                    : 'bg-card border border-[#0E7A4D] text-[#0E7A4D]'
                }`}
              >
                {useLoyaltyDiscount ? 'Réduction -5% appliquée ✓' : 'Utiliser Réduction (-5%)'}
              </button>
            </div>
          )}
        </div>

        {!isCounterMode && !isCartActive && expiry && expiry.level === 'perime' && (
          <div className="p-3.5 rounded-xl bg-[#1F2421] dark:bg-[#0D1310] border border-[#4B5563] text-white text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>PÉRIMÉ - Ne pas vendre ce médicament. Choisissez un autre produit.</span>
          </div>
        )}

        {!isCounterMode && !isCartActive && expiry && expiry.level === 'rouge' && (
          <div className="p-3.5 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5] text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              URGENT : expire dans {expiry.daysLeft} jour{expiry.daysLeft > 1 ? 's' : ''}{' '}
              — vendre vite ou retourner.
            </span>
          </div>
        )}

        <div className="bg-subtle border border-line rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-xs text-muted">Total à encaisser</div>
              <div
                className={`font-mono tabular-nums font-bold text-title ${
                  isCounterMode ? 'text-3xl sm:text-4xl' : 'text-2xl'
                }`}
              >
                {formatFCFA(finalTotalPreview)}
                {useLoyaltyDiscount && clientHasLoyaltyDiscount && (
                  <span className="ml-2 text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                    (-5% fidélité)
                  </span>
                )}
              </div>
            </div>
            {permissions.canSeePurchaseAndProfit && (
              <div>
                <div className="text-xs text-muted">Bénéfice estimé</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                  {formatFCFA(finalProfitPreview)}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={
              !isCartActive &&
              (!selectedMed ||
                expiry?.level === 'perime' ||
                selectableMedicines.length === 0)
            }
            className={`gold-btn btn-focus rounded-xl font-bold cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
              isCounterMode
                ? 'px-8 py-4 text-lg w-full sm:w-auto'
                : 'px-6 py-3.5 text-sm'
            }`}
          >
            {isCartActive
              ? `Valider le panier (${cart.length})`
              : isCounterMode
                ? 'Encaisser'
                : 'Valider la vente'}
          </button>
        </div>

        {error && (
          <p className="text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5]">
            {error}
          </p>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-sm font-semibold flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {successMsg}
            </span>
            {receiptSales && receiptSales.length > 0 && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg emerald-btn text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimer reçu
              </button>
            )}
          </div>
        )}
      </form>

      {/* Historique des ventes */}
      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-title">
              {permissions.canSeeAllSales
                ? 'Qui a vendu quoi ? — Historique complet'
                : 'Mes ventes du jour'}
            </h3>
            <p className="text-xs text-muted font-mono tabular-nums mt-0.5">
              Total : <strong className="text-body">{formatFCFA(filteredTotal)}</strong>
              {permissions.canSeePurchaseAndProfit && (
                <>
                  {' '}
                  · Bénéfice :{' '}
                  <strong className="text-[#0E7A4D] dark:text-[#6EE7B7]">
                    {formatFCFA(filteredProfit)}
                  </strong>
                </>
              )}
            </p>
          </div>

          {permissions.canSeeAllSales && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrer par vendeur"
                value={sellerFilter}
                onChange={(e) => setSellerFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold"
              >
                <option value="tous">Tous les vendeurs</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 bg-subtle border border-line rounded-lg">
                {(
                  [
                    { id: 'jour', label: 'Jour' },
                    { id: 'semaine', label: 'Semaine' },
                    { id: 'mois', label: 'Mois' },
                    { id: 'tout', label: 'Tout' },
                  ] as { id: HistoryFilter; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setHistoryFilter(t.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      historyFilter === t.id
                        ? 'bg-card text-[#0E7A4D] dark:text-[#6EE7B7] border border-line'
                        : 'text-muted hover:text-title'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {filteredSales.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            Aucune vente enregistrée pour cette sélection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-subtle text-xs text-muted border-b border-line">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Date & heure</th>
                  {permissions.canSeeAllSales && (
                    <th className="text-left px-4 py-3 font-semibold">Vendeur</th>
                  )}
                  <th className="text-left px-4 py-3 font-semibold">Médicament</th>
                  <th className="text-right px-4 py-3 font-semibold">Qté</th>
                  <th className="text-left px-4 py-3 font-semibold">Paiement</th>
                  <th className="text-right px-4 py-3 font-semibold">Total</th>
                  {permissions.canSeePurchaseAndProfit && (
                    <th className="text-right px-4 py-3 font-semibold">Bénéfice</th>
                  )}
                  <th className="text-right px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-subtle">
                    <td className="px-4 py-3 text-xs font-mono tabular-nums text-muted whitespace-nowrap">
                      {formatDateTimeFR(s.createdAt)}
                    </td>
                    {permissions.canSeeAllSales && (
                      <td className="px-4 py-3 font-semibold text-body whitespace-nowrap">
                        {s.sellerName}
                      </td>
                    )}
                    <td className="px-4 py-3 font-medium text-title">
                      {s.medicineName}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-body">
                      {s.quantity}
                    </td>
                    <td className="px-4 py-3 text-muted whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[s.paymentMethod]}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-[#0E7A4D] dark:text-[#6EE7B7] whitespace-nowrap">
                      {formatFCFA(s.totalPrice)}
                    </td>
                    {permissions.canSeePurchaseAndProfit && (
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-body whitespace-nowrap">
                        +{formatFCFA(s.profit)}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptSales([s])}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                          title="Afficher / Imprimer reçu"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Reçu
                        </button>
                        {permissions.canSeeAllSales &&
                          (confirmCancelId === s.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => {
                                  onCancelSale(s.id);
                                  setConfirmCancelId(null);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#B42318] text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                onClick={() => setConfirmCancelId(null)}
                                className="px-2 py-1 rounded-lg border border-line text-xs text-muted cursor-pointer"
                              >
                                Non
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmCancelId(s.id)}
                              className="inline-flex items-center gap-1 text-xs text-muted hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer"
                              title="Annuler et remettre en stock"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Annuler
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal reçu imprimable */}
      {receiptSales && receiptSales.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card text-body rounded-2xl border border-line w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between no-print">
              <h3 className="text-lg font-bold text-title">Reçu de caisse</h3>
              <button
                onClick={() => setReceiptSales(null)}
                aria-label="Fermer"
                className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="receipt-print-area bg-subtle border border-line rounded-xl p-5 space-y-3 text-sm">
              <div className="text-center border-b border-line pb-3">
                <div className="font-display font-bold text-base text-title">
                  {pharmacyName}
                </div>
                <div className="text-xs text-muted mt-0.5">
                  Reçu PharmaPro Congo
                </div>
                <div className="text-xs font-mono tabular-nums text-muted mt-1">
                  {formatDateTimeFR(receiptSales[0].createdAt)}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Servi par</span>
                  <span className="font-semibold text-title">
                    {receiptSales[0].sellerName}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Paiement</span>
                  <span className="font-semibold text-title">
                    {PAYMENT_METHOD_LABELS[receiptSales[0].paymentMethod]}
                  </span>
                </div>
              </div>

              <div className="border-t border-b border-line py-3 space-y-2.5">
                {receiptSales.map((rs) => (
                  <div key={rs.id} className="space-y-0.5">
                    <div className="font-semibold text-title">
                      {rs.medicineName}
                    </div>
                    <div className="flex justify-between text-xs font-mono tabular-nums text-muted">
                      <span>
                        {rs.quantity} × {formatFCFA(rs.unitPrice)}
                      </span>
                      <span className="font-bold text-title">
                        {formatFCFA(rs.totalPrice)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-baseline pt-1">
                <span className="font-bold text-title">TOTAL PAYÉ</span>
                <span className="font-mono tabular-nums text-xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                  {formatFCFA(receiptTotal)}
                </span>
              </div>

              <div className="text-center text-xs text-muted pt-2 border-t border-line">
                Merci pour votre visite — Bon rétablissement !
              </div>
            </div>

            <div className="flex gap-2 no-print">
              <button
                type="button"
                onClick={() => setReceiptSales(null)}
                className="w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="w-2/3 py-3 px-4 rounded-xl gold-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimer reçu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
