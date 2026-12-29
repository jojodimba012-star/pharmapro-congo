import { useState } from 'react';
import {
  CheckSquare,
  HelpCircle,
  RotateCcw,
  Square,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { PharmacySize } from '../types';

interface CriterionOption {
  id: string;
  label: string;
  petite: string;
  grande: string;
}

const CRITERIA: CriterionOption[] = [
  {
    id: 'taille',
    label: 'Critère 1 - TAILLE DU MAGASIN',
    petite: 'Petit local, 1 comptoir, 2 à 4 étagères',
    grande: "Grand local, salle d'attente, 2-3 comptoirs, 10 étagères et plus",
  },
  {
    id: 'stock',
    label: 'Critère 2 - STOCK',
    petite:
      'Moins de 800 produits différents (produits courants : paracétamol, amoxi, malaria, vitamines)',
    grande:
      'Plus de 2000 produits différents (produits rares, diabète, tension, beauté, lait bébé)',
  },
  {
    id: 'personnel',
    label: 'Critère 3 - PERSONNEL',
    petite: '1 à 2 personnes (pharmacien + 1 vendeur)',
    grande:
      '4 à 10 personnes (pharmacien + assistants + vendeurs + caissier + comptable)',
  },
  {
    id: 'clients',
    label: 'Critère 4 - CLIENTS PAR JOUR',
    petite: '20 à 60 clients par jour',
    grande: '150 à 400 clients par jour, queue à la caisse',
  },
];

const SUMMARY_ROWS = [
  {
    critere: 'Surface',
    petite: 'Petite pièce',
    grande: "Grand local + salle d'attente",
  },
  {
    critere: 'Stock',
    petite: 'Moins de 800 produits',
    grande: 'Plus de 2000 produits',
  },
  {
    critere: 'Personnel',
    petite: '1 à 2 personnes',
    grande: '4 à 10 personnes',
  },
  {
    critere: 'Clients / jour',
    petite: '20 à 60',
    grande: '150 à 400',
  },
  {
    critere: 'Installation',
    petite: '50.000 FCFA',
    grande: '75.000 FCFA',
  },
  {
    critere: 'Abonnement',
    petite: '15.000 FCFA / mois',
    grande: '35.000 FCFA / mois',
  },
];

interface PharmacySizeClassifierProps {
  onAutoSelect: (size: PharmacySize) => void;
}

export function PharmacySizeClassifier({
  onAutoSelect,
}: PharmacySizeClassifierProps) {
  const [answers, setAnswers] = useState<Record<string, PharmacySize | null>>({
    taille: null,
    stock: null,
    personnel: null,
    clients: null,
  });

  const petiteCount = Object.values(answers).filter((v) => v === 'petite').length;
  const grandeCount = Object.values(answers).filter((v) => v === 'grande').length;
  const totalChecked = petiteCount + grandeCount;

  const handleToggle = (criterionId: string, value: PharmacySize) => {
    const nextValue: PharmacySize | null =
      answers[criterionId] === value ? null : value;
    const next = { ...answers, [criterionId]: nextValue };
    setAnswers(next);

    const nextPetite = Object.values(next).filter((v) => v === 'petite').length;
    const nextGrande = Object.values(next).filter((v) => v === 'grande').length;

    if (nextPetite >= 3) {
      onAutoSelect('petite');
    } else if (nextGrande >= 3) {
      onAutoSelect('grande');
    }
  };

  const handleReset = () => {
    setAnswers({
      taille: null,
      stock: null,
      personnel: null,
      clients: null,
    });
  };

  return (
    <section className="rounded-2xl border border-line bg-subtle p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0E7A4D] dark:text-[#6EE7B7]">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Aide pour choisir le type</span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-title">
            Comment classer cette pharmacie ? Coche ce que tu vois
          </h3>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-card text-xs font-semibold text-body hover:border-[#0E7A4D] hover:text-[#0E7A4D] dark:hover:text-[#6EE7B7] transition-colors whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Réinitialiser les coches
        </button>
      </div>

      {/* 4 critères à cocher */}
      <div className="space-y-3">
        {CRITERIA.map((item) => {
          const selected = answers[item.id];
          return (
            <div key={item.id} className="space-y-1.5">
              <div className="text-xs font-bold text-title tracking-wide">
                {item.label}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={selected === 'petite'}
                  onClick={() => handleToggle(item.id, 'petite')}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs leading-snug transition-colors cursor-pointer ${
                    selected === 'petite'
                      ? 'border-[#0E7A4D] bg-emerald-brand-soft text-title font-semibold'
                      : 'border-line bg-card text-body hover:border-[#0E7A4D]/60'
                  }`}
                >
                  {selected === 'petite' ? (
                    <CheckSquare className="w-4 h-4 shrink-0 mt-0.5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                  ) : (
                    <Square className="w-4 h-4 shrink-0 mt-0.5 text-muted" />
                  )}
                  <span>{item.petite}</span>
                </button>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={selected === 'grande'}
                  onClick={() => handleToggle(item.id, 'grande')}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs leading-snug transition-colors cursor-pointer ${
                    selected === 'grande'
                      ? 'border-[#D4AF37] bg-[#FDF6DE] dark:bg-[#3A2E0B] text-[#5C4506] dark:text-[#FDE68A] font-semibold'
                      : 'border-line bg-card text-body hover:border-[#D4AF37]/80'
                  }`}
                >
                  {selected === 'grande' ? (
                    <CheckSquare className="w-4 h-4 shrink-0 mt-0.5 text-[#B48A14] dark:text-[#FACC15]" />
                  ) : (
                    <Square className="w-4 h-4 shrink-0 mt-0.5 text-muted" />
                  )}
                  <span>{item.grande}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Résultat du calcul automatique */}
      {petiteCount >= 3 && (
        <div
          role="status"
          className="rounded-xl border-2 border-[#0E7A4D] bg-[#0E7A4D] text-white p-3.5 sm:p-4 flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#A7F3D0]" />
          <div className="space-y-0.5 text-sm">
            <p className="font-bold">
              C'est une PETITE PHARMACIE / DÉPÔT - Installation 50.000 FCFA -
              Abonnement 15.000 FCFA / mois
            </p>
            <p className="text-xs text-white/90">
              Score : {petiteCount}/4 Petite · {grandeCount}/4 Grande — Type
              sélectionné automatiquement (modifiable manuellement ci-dessous).
            </p>
          </div>
        </div>
      )}

      {grandeCount >= 3 && (
        <div
          role="status"
          className="rounded-xl border-2 border-[#B8921F] bg-[#D4AF37] text-[#111111] p-3.5 sm:p-4 flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#111111]" />
          <div className="space-y-0.5 text-sm">
            <p className="font-bold">
              C'est une GRANDE PHARMACIE - Installation 75.000 FCFA - Abonnement
              35.000 FCFA / mois
            </p>
            <p className="text-xs text-[#111111]/85">
              Score : {petiteCount}/4 Petite · {grandeCount}/4 Grande — Type
              sélectionné automatiquement (modifiable manuellement ci-dessous).
            </p>
          </div>
        </div>
      )}

      {petiteCount === 2 && grandeCount === 2 && (
        <div
          role="status"
          className="rounded-xl border border-[#D97706] bg-[#FEF3E2] dark:bg-[#3B260A] text-[#92400E] dark:text-[#FCD34D] p-3.5 sm:p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-sm">
            <p className="font-bold">
              Cas limite, regarde surtout le STOCK et le PERSONNEL. Si stock
              &gt; 2000 = Grande, sinon Petite.
            </p>
            <p className="text-xs opacity-90">
              Égalité 2 - 2 : sélectionne manuellement le type ci-dessous.
            </p>
          </div>
        </div>
      )}

      {totalChecked > 0 &&
        petiteCount < 3 &&
        grandeCount < 3 &&
        !(petiteCount === 2 && grandeCount === 2) && (
          <div className="rounded-xl border border-line bg-card px-3.5 py-2.5 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
            <span>
              Continue à cocher les critères ({totalChecked}/4 cochés).
            </span>
            <span className="font-mono font-semibold text-title">
              Petite : {petiteCount} · Grande : {grandeCount}
            </span>
          </div>
        )}

      {/* Tableau récapitulatif */}
      <div className="rounded-xl border border-line bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-subtle border-b border-line text-title">
              <tr>
                <th className="text-left px-3 py-2 font-bold">Critère</th>
                <th className="text-left px-3 py-2 font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                  Petite / Dépôt
                </th>
                <th className="text-left px-3 py-2 font-bold text-[#9A7409] dark:text-[#FACC15]">
                  Grande
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SUMMARY_ROWS.map((row) => (
                <tr key={row.critere}>
                  <td className="px-3 py-2 font-semibold text-title whitespace-nowrap">
                    {row.critere}
                  </td>
                  <td className="px-3 py-2 text-body">{row.petite}</td>
                  <td className="px-3 py-2 text-body">{row.grande}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Règle simple en bas */}
      <p className="rounded-xl border border-emerald-brand-border bg-emerald-brand-soft px-3.5 py-2.5 text-xs font-semibold text-[#0A3D24] dark:text-[#A7F3D0] leading-relaxed">
        Règle simple : 1 seul comptoir + 2 personnes = Petite 50.000 FCFA. 2
        comptoirs et + + 4 personnes et + = Grande 75.000 FCFA. Grossiste /
        Réseau avec entrepôt = 120.000 FCFA / mois.
      </p>
    </section>
  );
}
