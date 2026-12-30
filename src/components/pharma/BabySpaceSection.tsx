import { FormEvent, useState } from 'react';
import {
  Baby,
  CheckCircle2,
  Heart,
  MessageCircle,
  Package,
  Plus,
  ShoppingCart,
  Syringe,
  X,
} from 'lucide-react';
import { Medicine } from '../../types';
import { BabyProfile, CartSaleItem } from '../../typesPharma';
import { formatFCFA, parseDateOnly } from '../../lib/format';

interface BabySpaceContentProps {
  medicines: Medicine[];
  babies: BabyProfile[];
  onAddBaby: (payload: {
    babyName: string;
    parentName: string;
    parentPhone: string;
    birthDate: string;
    weightKg: number;
  }) => void;
  onReserveVaccine: (babyId: string, label: string) => void;
  onOrderBabyPack?: (items: CartSaleItem[]) => void;
  isClientView?: boolean;
}

function getAgeMonths(birthDate: string): number {
  const b = parseDateOnly(birthDate);
  const now = new Date();
  const months =
    (now.getFullYear() - b.getFullYear()) * 12 +
    (now.getMonth() - b.getMonth());
  return Math.max(0, months);
}

export function BabySpaceContent({
  medicines,
  babies,
  onAddBaby,
  onReserveVaccine,
  onOrderBabyPack,
  isClientView = false,
}: BabySpaceContentProps) {
  const [babyName, setBabyName] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [birthDate, setBirthDate] = useState('2026-04-01');
  const [weightKg, setWeightKg] = useState('7.5');
  const [packFeedback, setPackFeedback] = useState<string | null>(null);

  const babyProducts = [
    {
      keyword: 'Lait Bébé',
      title: 'Lait Bébé 1er Âge (Boîte 400 g)',
      price: 7500,
    },
    {
      keyword: 'Couches Bébé',
      title: 'Couches Bébé Confort (Paquet de 40)',
      price: 8500,
    },
    {
      keyword: 'Vitamines Bébé',
      title: 'Vitamines Bébé D3 + Fer (Flacon)',
      price: 6000,
    },
    {
      keyword: 'Sirop',
      title: 'Produits Bébé & Soins doux',
      price: 2500,
    },
  ];

  const handleCreateBaby = (e: FormEvent) => {
    e.preventDefault();
    if (!babyName.trim()) return;
    onAddBaby({
      babyName: babyName.trim(),
      parentName: parentName.trim() || 'Maman',
      parentPhone: parentPhone.trim() || '+242 06 000 00 00',
      birthDate,
      weightKg: Number(weightKg) || 6.5,
    });
    setBabyName('');
    setParentName('');
    setParentPhone('');
  };

  const handleOrderPack = () => {
    const lait = medicines.find((m) =>
      m.name.toLowerCase().includes('lait bébé')
    );
    const couches = medicines.find((m) =>
      m.name.toLowerCase().includes('couches bébé')
    );
    const vitamines = medicines.find((m) =>
      m.name.toLowerCase().includes('vitamines bébé')
    );

    const items: CartSaleItem[] = [];
    if (lait && lait.quantity > 0) {
      items.push({
        medicineId: lait.id,
        medicineName: lait.name,
        quantity: 1,
        unitPrice: 6500,
      });
    }
    if (couches && couches.quantity > 0) {
      items.push({
        medicineId: couches.id,
        medicineName: couches.name,
        quantity: 1,
        unitPrice: 7000,
      });
    }
    if (vitamines && vitamines.quantity > 0) {
      items.push({
        medicineId: vitamines.id,
        medicineName: vitamines.name,
        quantity: 1,
        unitPrice: 5000,
      });
    }

    if (onOrderBabyPack && items.length > 0) {
      onOrderBabyPack(items);
    }
    setPackFeedback(
      isClientView
        ? 'Pack Bébé du mois (Lait + Couches + Vitamines à 18.500 FCFA) préparé !'
        : 'Pack Bébé du mois ajouté dans Vente Rapide (18.500 FCFA).'
    );
  };

  return (
    <div className="space-y-5">
      {/* Bannière rose clair Conseil Maman */}
      <div className="rounded-2xl p-4 sm:p-5 bg-[#FDF2F8] dark:bg-[#3A1629] border-2 border-[#F9A8D4] dark:border-[#9D174D] space-y-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#9D174D] dark:text-[#FBCFE8]">
          <Heart className="w-4 h-4 fill-current shrink-0" />
          <span>Conseil Maman de la semaine</span>
        </div>
        <p className="text-xs sm:text-sm text-[#831843] dark:text-[#FCE7F3] font-medium leading-relaxed">
          « Bébé 6 mois : commence la bouillie, voici nos conseils : préparez une
          bouillie légère de maïs ou riz bien cuite le matin, en plus de la tétée
          ou du lait infantile, sans ajouter de sel. »
        </p>
      </div>

      {/* Pack Bébé du mois + Produits Bébé */}
      <div className="bg-[#FDF2F8]/70 dark:bg-[#3A1629]/50 border border-[#F9A8D4] dark:border-[#9D174D] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#BE185D] dark:text-[#F9A8D4]">
              <Package className="w-4 h-4" />
              <span>Offre Spéciale Maman</span>
            </div>
            <h3 className="text-lg font-bold text-[#831843] dark:text-white mt-0.5">
              Pack Bébé du mois : Lait + Couches + Vitamines
            </h3>
            <p className="text-xs text-[#9D174D] dark:text-[#FBCFE8]">
              <span className="line-through font-mono">22.000 FCFA</span>{' '}
              <strong className="font-mono text-base ml-1">18.500 FCFA</strong>{' '}
              (prix réduit en 1 seul pack)
            </p>
          </div>
          <button
            type="button"
            onClick={handleOrderPack}
            className="px-5 py-3 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
          >
            <ShoppingCart className="w-4 h-4" />
            Pack Bébé du mois
          </button>
        </div>

        {packFeedback && (
          <div className="p-3 rounded-xl bg-white/90 dark:bg-[#1A2E24] border border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{packFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {babyProducts.map((prod) => (
            <div
              key={prod.title}
              className="bg-card border border-[#FBCFE8] dark:border-[#831843] rounded-xl p-3 flex items-center justify-between gap-2"
            >
              <div className="text-xs font-bold text-title">{prod.title}</div>
              <div className="font-mono text-xs font-extrabold text-[#BE185D] dark:text-[#F9A8D4] whitespace-nowrap">
                {formatFCFA(prod.price)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Suivi Bébés & Rappels Vaccins */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-title flex items-center gap-2">
          <Baby className="w-5 h-5 text-[#DB2777]" />
          <span>Suivi Bébés & Rappels Vaccins ({babies.length})</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {babies.map((b) => {
            const months = getAgeMonths(b.birthDate);
            const vaccineDue = months >= 6;
            const vaccineMsg =
              months >= 9
                ? `Ton bébé a ${months} mois, c'est l'heure du vaccin, tu veux qu'on te réserve ?`
                : `Ton bébé a ${months} mois, prochain contrôle croissance & vaccin prévu bientôt.`;

            return (
              <div
                key={b.id}
                className="bg-card border border-[#F9A8D4] dark:border-[#9D174D] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-title text-sm">
                      {b.babyName} ({months} mois)
                    </div>
                    <div className="text-xs text-muted">
                      Maman : {b.parentName} · Poids :{' '}
                      <strong className="font-mono">{b.weightKg} kg</strong>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#FDF2F8] dark:bg-[#3A1629] text-[#BE185D] dark:text-[#FBCFE8] font-mono text-[11px] font-bold">
                    Né(e) {b.birthDate}
                  </span>
                </div>

                {vaccineDue && (
                  <div className="p-3 rounded-xl bg-[#FDF2F8] dark:bg-[#3A1629] border border-[#F9A8D4] text-xs text-[#9D174D] dark:text-[#FBCFE8] space-y-2">
                    <div className="font-bold flex items-start gap-1.5">
                      <Syringe className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{vaccineMsg}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {b.lastVaccineReserved ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-brand-soft text-[#0E7A4D] font-bold">
                          ✓ {b.lastVaccineReserved}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onReserveVaccine(b.id, `Vaccin ${months} mois réservé`)
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#DB2777] text-white font-bold cursor-pointer"
                        >
                          Réserver le vaccin
                        </button>
                      )}
                      <a
                        href={`https://wa.me/${b.parentPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                          `Bonjour ${b.parentName}, ${vaccineMsg}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg emerald-btn font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Rappel WhatsApp
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Ajouter un bébé */}
        <form
          onSubmit={handleCreateBaby}
          className="bg-subtle border border-line rounded-2xl p-4 space-y-3"
        >
          <div className="text-xs font-bold text-title flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#DB2777]" />
            <span>Enregistrer un bébé pour le suivi vaccins & poids</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={babyName}
              onChange={(e) => setBabyName(e.target.value)}
              placeholder="Nom du bébé (ex: Bébé Grâce)"
              className="px-3 py-2 rounded-lg border border-line text-xs"
            />
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-line text-xs"
            />
            <input
              type="number"
              step="0.1"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="Poids (kg)"
              className="px-3 py-2 rounded-lg border border-line text-xs font-mono"
            />
            <input
              type="text"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              placeholder="Nom de la maman"
              className="px-3 py-2 rounded-lg border border-line text-xs"
            />
            <input
              type="tel"
              value={parentPhone}
              onChange={(e) => setParentPhone(e.target.value)}
              placeholder="Téléphone WhatsApp"
              className="px-3 py-2 rounded-lg border border-line text-xs font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-xs font-bold cursor-pointer"
            >
              + Ajouter Bébé
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BabySpaceSection(props: BabySpaceContentProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-title tracking-tight">
          🧒 Espace Bébé & Maman
        </h2>
        <p className="text-sm text-muted mt-1">
          Lait bébé, couches, vitamines, suivi vaccins et Pack Bébé du mois à prix réduit.
        </p>
      </div>
      <BabySpaceContent {...props} />
    </div>
  );
}

interface BabySpaceModalProps extends BabySpaceContentProps {
  open: boolean;
  onClose: () => void;
}

export function BabySpaceModal({
  open,
  onClose,
  ...rest
}: BabySpaceModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-[#F9A8D4] w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-[#BE185D] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Baby className="w-5 h-5 text-[#FDE047]" />
            <span>🧒 Espace Bébé & Maman</span>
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
        <div className="p-4 sm:p-6 max-h-[84vh] overflow-y-auto">
          <BabySpaceContent {...rest} isClientView />
        </div>
      </div>
    </div>
  );
}
