import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Medicine,
  MedicineCategory,
  PHARMAPRO_CATEGORIES,
} from '../../types';
import {
  addDays,
  formatDateFR,
  formatFCFA,
  getExpiryStatus,
  toDateInputValue,
} from '../../lib/format';

interface StocksSectionProps {
  medicines: Medicine[];
  canSeePurchasePrice: boolean;
  canAddEdit: boolean;
  canDelete: boolean;
  onAddMedicine: (med: Omit<Medicine, 'id' | 'accountId' | 'updatedAt'>) => void;
  onUpdateMedicine: (
    id: string,
    med: Omit<Medicine, 'id' | 'accountId' | 'updatedAt'>
  ) => void;
  onDeleteMedicine: (id: string) => void;
}

interface MedicineFormState {
  name: string;
  category: MedicineCategory;
  quantity: string;
  purchasePrice: string;
  sellingPrice: string;
  supplier: string;
  expirationDate: string;
}

const DEFAULT_FORM = (): MedicineFormState => ({
  name: '',
  category: 'Antibiotique',
  quantity: '20',
  purchasePrice: '1000',
  sellingPrice: '1600',
  supplier: 'Laborex Congo',
  expirationDate: toDateInputValue(addDays(new Date(), 180)),
});

export function StocksSection({
  medicines,
  canSeePurchasePrice,
  canAddEdit,
  canDelete,
  onAddMedicine,
  onUpdateMedicine,
  onDeleteMedicine,
}: StocksSectionProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'toutes' | MedicineCategory>(
    'toutes'
  );
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MedicineFormState>(DEFAULT_FORM());
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines
      .filter((m) => {
        if (q && !m.name.toLowerCase().includes(q) && !m.supplier.toLowerCase().includes(q)) {
          return false;
        }
        if (categoryFilter !== 'toutes' && m.category !== categoryFilter) {
          return false;
        }
        if (lowStockOnly && m.quantity >= 10) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }, [medicines, search, categoryFilter, lowStockOnly]);

  const lowStockCount = medicines.filter((m) => m.quantity < 10).length;

  const unitProfitPreview =
    (Number(form.sellingPrice) || 0) - (Number(form.purchasePrice) || 0);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM());
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (med: Medicine) => {
    setEditingId(med.id);
    setForm({
      name: med.name,
      category: med.category,
      quantity: String(med.quantity),
      purchasePrice: String(med.purchasePrice),
      sellingPrice: String(med.sellingPrice),
      supplier: med.supplier,
      expirationDate: med.expirationDate,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const qty = Number(form.quantity);
    const buy = Number(form.purchasePrice);
    const sell = Number(form.sellingPrice);

    if (!form.name.trim()) {
      setFormError('Veuillez saisir le nom du médicament.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 0) {
      setFormError('La quantité doit être un nombre positif ou nul.');
      return;
    }
    if (!Number.isFinite(buy) || buy < 0 || !Number.isFinite(sell) || sell < 0) {
      setFormError('Les prix d’achat et de vente doivent être valides en FCFA.');
      return;
    }
    if (!form.expirationDate) {
      setFormError('Veuillez choisir une date d’expiration.');
      return;
    }

    const existingMed = editingId ? medicines.find((m) => m.id === editingId) : null;
    const finalBuy = canSeePurchasePrice
      ? Math.round(buy)
      : existingMed
        ? existingMed.purchasePrice
        : Math.round(sell * 0.6);

    const payload = {
      name: form.name.trim(),
      category: form.category,
      quantity: Math.floor(qty),
      purchasePrice: finalBuy,
      sellingPrice: Math.round(sell),
      supplier: form.supplier.trim() || 'Non précisé',
      expirationDate: form.expirationDate,
    };

    if (editingId) {
      onUpdateMedicine(editingId, payload);
    } else {
      onAddMedicine(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            Gestion des stocks
          </h2>
          <p className="text-sm text-muted">
            {medicines.length} référence{medicines.length > 1 ? 's' : ''}
            {lowStockCount > 0 ? (
              <>
                {' '}
                ·{' '}
                <span className="text-[#B42318] dark:text-[#FCA5A5] font-semibold">
                  {lowStockCount} en stock faible (&lt; 10)
                </span>
              </>
            ) : null}
          </p>
        </div>

        {canAddEdit && (
          <button
            onClick={openCreateModal}
            className="emerald-btn btn-focus px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un médicament
          </button>
        )}
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-card border border-line rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un médicament par nom ou fournisseur..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as 'toutes' | MedicineCategory)
          }
          className="px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
        >
          <option value="toutes">Toutes les catégories</option>
          {PHARMAPRO_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setLowStockOnly((v) => !v)}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-2 ${
            lowStockOnly
              ? 'bg-[#B42318] text-white border-[#B42318]'
              : 'bg-card text-[#B42318] dark:text-[#FCA5A5] border-[#F5C2C0] dark:border-[#7F1D1D] hover:bg-[#FDECEC] dark:hover:bg-[#3A1414]'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Stock faible ({lowStockCount})
        </button>
      </div>

      {/* Tableau responsive */}
      {filtered.length === 0 ? (
        <div className="bg-card border border-line rounded-2xl p-10 text-center">
          <p className="text-muted text-sm mb-4">
            Aucun médicament ne correspond à votre recherche.
          </p>
          {canAddEdit && (
            <button
              onClick={openCreateModal}
              className="emerald-btn px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Ajouter le premier médicament
            </button>
          )}
        </div>
      ) : (
        <div className="bg-card/60 border border-line rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-subtle/60 text-xs text-muted border-b border-line">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Médicament</th>
                  <th className="text-left px-4 py-3 font-semibold">Quantité</th>
                  {canSeePurchasePrice && (
                    <th className="text-right px-4 py-3 font-semibold">Achat</th>
                  )}
                  <th className="text-right px-4 py-3 font-semibold">Vente</th>
                  {canSeePurchasePrice && (
                    <th className="text-right px-4 py-3 font-semibold">Bénéfice</th>
                  )}
                  <th className="text-left px-4 py-3 font-semibold">Expiration</th>
                  {(canAddEdit || canDelete) && (
                    <th className="text-right px-4 py-3 font-semibold">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((med) => {
                  const profit = med.sellingPrice - med.purchasePrice;
                  const low = med.quantity < 10;
                  const expiry = getExpiryStatus(med.expirationDate);

                  return (
                    <tr key={med.id} className="hover:bg-subtle align-middle">
                      <td className="px-4 py-3.5 min-w-[200px]">
                        <div className="font-semibold text-title">{med.name}</div>
                        <div className="text-xs text-muted mt-0.5">
                          {med.category} · {med.supplier}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div
                          className={`font-mono tabular-nums font-bold ${
                            low
                              ? 'text-[#B42318] dark:text-[#FCA5A5]'
                              : 'text-body'
                          }`}
                        >
                          {med.quantity} unités
                        </div>
                        {low && (
                          <div className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5] mt-0.5">
                            Stock faible - Commander
                          </div>
                        )}
                      </td>

                      {canSeePurchasePrice && (
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-muted whitespace-nowrap">
                          {formatFCFA(med.purchasePrice)}
                        </td>
                      )}

                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-body whitespace-nowrap">
                        {formatFCFA(med.sellingPrice)}
                      </td>

                      {canSeePurchasePrice && (
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] whitespace-nowrap">
                          {profit >= 0 ? `+${formatFCFA(profit)}` : formatFCFA(profit)}
                        </td>
                      )}

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono tabular-nums text-xs text-body">
                          {formatDateFR(med.expirationDate)}
                        </div>
                        <div
                          className={`text-xs font-semibold mt-0.5 ${
                            expiry.level === 'perime'
                              ? 'text-body'
                              : expiry.level === 'rouge'
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : expiry.level === 'orange'
                                  ? 'text-[#B54708] dark:text-[#FCD34D]'
                                  : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                          }`}
                        >
                          {expiry.shortLabel}
                        </div>
                      </td>

                      {(canAddEdit || canDelete) && (
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          {confirmDeleteId === med.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  onDeleteMedicine(med.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#B42318] text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirmer
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 rounded-lg border border-line text-xs font-semibold text-muted cursor-pointer"
                              >
                                Annuler
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              {canAddEdit && (
                                <button
                                  onClick={() => openEditModal(med)}
                                  aria-label={`Modifier ${med.name}`}
                                  className="p-2 rounded-lg text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => setConfirmDeleteId(med.id)}
                                  aria-label={`Supprimer ${med.name}`}
                                  className="p-2 rounded-lg text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#3A1414] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Ajouter / Modifier médicament */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card text-body rounded-2xl border border-line w-full max-w-lg max-h-[92vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h3 className="text-xl font-bold text-title">
                {editingId ? 'Modifier le médicament' : 'Ajouter un médicament'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Fermer"
                className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Nom du médicament
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex : Amoxicilline 500 mg"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    Catégorie
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as MedicineCategory })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                  >
                    {PHARMAPRO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    Quantité en stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                  />
                </div>
              </div>

              <div className={`grid grid-cols-1 ${canSeePurchasePrice ? 'sm:grid-cols-2' : ''} gap-3`}>
                {canSeePurchasePrice && (
                  <div>
                    <label className="block text-sm font-medium text-body mb-1">
                      Prix d’achat (FCFA)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.purchasePrice}
                      onChange={(e) =>
                        setForm({ ...form, purchasePrice: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    Prix de vente (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.sellingPrice}
                    onChange={(e) =>
                      setForm({ ...form, sellingPrice: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                  />
                </div>
              </div>

              {canSeePurchasePrice && (
                <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-xl px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-[#0E7A4D] dark:text-[#6EE7B7]">
                    Bénéfice automatique par unité
                  </span>
                  <span
                    className={`font-mono tabular-nums font-bold ${
                      unitProfitPreview < 0
                        ? 'text-[#B42318] dark:text-[#FCA5A5]'
                        : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                    }`}
                  >
                    {formatFCFA(unitProfitPreview)}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    Fournisseur
                  </label>
                  <input
                    type="text"
                    value={form.supplier}
                    onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                    placeholder="Ex : Laborex Congo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    Date d’expiration
                  </label>
                  <input
                    type="date"
                    value={form.expirationDate}
                    onChange={(e) =>
                      setForm({ ...form, expirationDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-sm font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {formError}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="sm:w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="sm:w-2/3 py-3 px-4 rounded-xl emerald-btn btn-focus text-sm font-semibold cursor-pointer"
                >
                  {editingId ? 'Enregistrer les modifications' : 'Ajouter au stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
