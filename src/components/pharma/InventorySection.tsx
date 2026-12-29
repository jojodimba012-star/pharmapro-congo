import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Search } from 'lucide-react';
import { Medicine } from '../../types';
import { formatDateFR } from '../../lib/format';

interface InventorySectionProps {
  medicines: Medicine[];
  onApplyInventory: (adjustments: { medicineId: string; newQuantity: number }[]) => void;
}

export function InventorySection({
  medicines,
  onApplyInventory,
}: InventorySectionProps) {
  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...medicines]
      .filter((m) =>
        q
          ? m.name.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }, [medicines, search]);

  const pendingAdjustments = useMemo(() => {
    return medicines
      .filter((m) => counts[m.id] !== undefined && counts[m.id].trim() !== '')
      .map((m) => {
        const parsed = Math.max(0, Math.floor(Number(counts[m.id])));
        if (!Number.isFinite(parsed) || parsed === m.quantity) return null;
        return { medicineId: m.id, name: m.name, oldQty: m.quantity, newQuantity: parsed };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [medicines, counts]);

  const handleSave = () => {
    if (pendingAdjustments.length === 0) return;
    onApplyInventory(
      pendingAdjustments.map((a) => ({
        medicineId: a.medicineId,
        newQuantity: a.newQuantity,
      }))
    );
    setCounts({});
    setNotice(
      `Inventaire validé : ${pendingAdjustments.length} médicament${pendingAdjustments.length > 1 ? 's' : ''} mis à jour.`
    );
    window.setTimeout(() => setNotice(null), 4500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            Inventaire physique
          </h2>
          <p className="text-sm text-muted mt-1">
            Saisissez les quantités réellement comptées en rayon pour ajuster le
            stock.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={pendingAdjustments.length === 0}
          className="emerald-btn btn-focus px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ClipboardCheck className="w-4 h-4" />
          Valider les écarts ({pendingAdjustments.length})
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-sm font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-card border border-line rounded-2xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un médicament à inventorier..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
          />
        </div>
      </div>

      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-subtle text-xs text-muted border-b border-line">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Médicament</th>
                <th className="text-left px-4 py-3 font-semibold">Expiration</th>
                <th className="text-right px-4 py-3 font-semibold">Stock système</th>
                <th className="text-right px-4 py-3 font-semibold">Stock compté</th>
                <th className="text-right px-4 py-3 font-semibold">Écart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((med) => {
                const raw = counts[med.id] ?? '';
                const hasVal = raw.trim() !== '' && Number.isFinite(Number(raw));
                const counted = hasVal ? Math.max(0, Math.floor(Number(raw))) : med.quantity;
                const delta = hasVal ? counted - med.quantity : 0;

                return (
                  <tr key={med.id} className="hover:bg-subtle align-middle">
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <div className="font-semibold text-title">{med.name}</div>
                      <div className="text-xs text-muted mt-0.5">
                        {med.category} · {med.supplier}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-xs text-muted whitespace-nowrap">
                      {formatDateFR(med.expirationDate)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-body whitespace-nowrap">
                      {med.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <input
                        type="number"
                        min="0"
                        value={raw}
                        placeholder={String(med.quantity)}
                        onChange={(e) =>
                          setCounts((prev) => ({
                            ...prev,
                            [med.id]: e.target.value,
                          }))
                        }
                        className="w-24 px-3 py-2 rounded-lg border border-line text-sm font-mono tabular-nums text-right focus:outline-none focus:border-[#0E7A4D]"
                      />
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                        delta < 0
                          ? 'text-[#B42318] dark:text-[#FCA5A5]'
                          : delta > 0
                            ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            : 'text-muted'
                      }`}
                    >
                      {!hasVal || delta === 0 ? '—' : delta > 0 ? `+${delta}` : delta}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
