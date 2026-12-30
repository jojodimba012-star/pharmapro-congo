import { useMemo, useState } from 'react';
import { MapPin, Moon, Navigation, Phone, X } from 'lucide-react';
import { PharmacyAccount } from '../types';
import { PharmacyGuard } from '../typesPharma';

interface OnDutyPharmaciesModalProps {
  open: boolean;
  onClose: () => void;
  activeAccount: PharmacyAccount;
}

const STATIC_GUARD_PHARMACIES: PharmacyGuard[] = [
  {
    id: 'guard-1',
    name: 'Pharmacie Centrale Poto-Poto',
    district: 'Poto-Poto',
    phone: '+242 05 538 91 20',
    statusText: 'Ouverte jusqu’à 22h',
    addressHint: 'Avenue de France, près du Rond-Point Poto-Poto',
    coordsLabel: '4°15\'42"S 15°16\'48"E',
  },
  {
    id: 'guard-2',
    name: 'Pharmacie du Marché Total',
    district: 'Bacongo',
    phone: '+242 06 720 33 19',
    statusText: 'De garde 24h/24',
    addressHint: 'Face au Marché Total, Avenue Matsoua',
    coordsLabel: '4°17\'18"S 15°15\'32"E',
  },
  {
    id: 'guard-3',
    name: 'Pharmacie Saint-Michel Centre-Ville',
    district: 'Centre-ville',
    phone: '+242 06 645 10 88',
    statusText: 'Ouverte jusqu’à 23h · Dimanche & Fériés',
    addressHint: 'Boulevard Denis Sassou-Nguesso, Centre-ville',
    coordsLabel: '4°16\'14"S 15°17\'05"E',
  },
  {
    id: 'guard-4',
    name: 'Pharmacie Sainte-Thérèse Talangaï',
    district: 'Talangaï',
    phone: '+242 06 815 44 20',
    statusText: 'De garde cette nuit (24h/24)',
    addressHint: 'Avenue Marien Ngouabi, arrêt Maman Mboualé',
    coordsLabel: '4°13\'55"S 15°17\'40"E',
  },
  {
    id: 'guard-5',
    name: 'Pharmacie Lumumba Océan',
    district: 'Pointe-Noire',
    phone: '+242 06 944 12 05',
    statusText: 'De garde 24h/24 · Nuit & Dimanche',
    addressHint: 'Avenue Charles de Gaulle, Centre-ville Pointe-Noire',
    coordsLabel: '4°47\'11"S 11°51\'49"E',
  },
];

const DISTRICT_PIN_POS: Record<string, { x: number; y: number }> = {
  Talangaï: { x: 255, y: 42 },
  Moungali: { x: 215, y: 92 },
  'Poto-Poto': { x: 185, y: 122 },
  'Centre-ville': { x: 210, y: 160 },
  Bacongo: { x: 125, y: 192 },
  'Pointe-Noire': { x: 48, y: 130 },
};

export function OnDutyPharmaciesModal({
  open,
  onClose,
  activeAccount,
}: OnDutyPharmaciesModalProps) {
  const [districtFilter, setDistrictFilter] = useState<string>('Tous');
  const [mapTarget, setMapTarget] = useState<PharmacyGuard | null>(null);

  const list = useMemo(() => {
    const items: PharmacyGuard[] = [];
    if (activeAccount.isOnDutyToday) {
      items.push({
        id: `active-${activeAccount.id}`,
        name: activeAccount.name,
        district: activeAccount.district || 'Moungali',
        phone: activeAccount.phone,
        statusText: 'De garde aujourd’hui · Ouverte jusqu’à 22h & Nuit',
        addressHint: `${activeAccount.district}, ${activeAccount.city} (Votre pharmacie PharmaPro)`,
        coordsLabel: '4°15\'55"S 15°16\'22"E',
        isActivePharmacy: true,
      });
    }
    for (const p of STATIC_GUARD_PHARMACIES) {
      if (p.name !== activeAccount.name) {
        items.push(p);
      }
    }
    return items;
  }, [activeAccount]);

  const districts = [
    'Tous',
    'Moungali',
    'Poto-Poto',
    'Bacongo',
    'Centre-ville',
    'Talangaï',
    'Pointe-Noire',
  ];

  const filtered = useMemo(() => {
    if (districtFilter === 'Tous') return list;
    return list.filter((p) =>
      p.district.toLowerCase().includes(districtFilter.toLowerCase())
    );
  }, [list, districtFilter]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-[#B42318] w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-[#B42318] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Moon className="w-5 h-5 text-[#FDE047]" />
            <span>🚨 Pharmacie de Garde Aujourd&apos;hui</span>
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

        <div className="p-4 sm:p-6 space-y-4 max-h-[84vh] overflow-y-auto">
          <div className="p-3.5 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-xs sm:text-sm font-bold text-[#911C13] dark:text-[#FCA5A5]">
            🌙 Fini de tourner dans Brazzaville la nuit, PharmaPro vous montre
            qui est ouvert ! (Nuit, Dimanche & Jours fériés)
          </div>

          {/* Filtre par quartier */}
          <div className="flex flex-wrap gap-1.5">
            {districts.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDistrictFilter(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  districtFilter === d
                    ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                    : 'bg-subtle text-body border-line hover:border-[#0E7A4D]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Carte interactive intégrée lorsqu'on clique sur "Voir sur la carte" */}
          {mapTarget && (
            <div className="bg-subtle border-2 border-[#0E7A4D] rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7] uppercase">
                    Localisation sur la carte
                  </div>
                  <div className="text-sm font-bold text-title">
                    {mapTarget.name} ({mapTarget.district})
                  </div>
                  <div className="text-xs text-muted">{mapTarget.addressHint}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMapTarget(null)}
                  className="text-xs font-bold text-muted hover:text-title cursor-pointer"
                >
                  Fermer carte
                </button>
              </div>

              <svg
                viewBox="0 0 320 220"
                className="w-full h-44 rounded-xl bg-[#ECF6F1] dark:bg-[#10291D] border border-line"
              >
                {/* Fleuve Congo / Océan décoratif */}
                <path
                  d="M0 205 Q 160 175 320 198 L 320 220 L 0 220 Z"
                  fill="#93C5FD"
                  opacity="0.45"
                />
                <text x="195" y="212" fontSize="10" fill="#1E3A8A" fontWeight="700">
                  Fleuve Congo
                </text>
                {Object.entries(DISTRICT_PIN_POS).map(([name, pos]) => {
                  const selected =
                    mapTarget.district.toLowerCase().includes(name.toLowerCase()) ||
                    (name === 'Moungali' && mapTarget.isActivePharmacy);
                  return (
                    <g key={name}>
                      <line
                        x1={pos.x}
                        y1={pos.y}
                        x2={185}
                        y2={122}
                        stroke="#BFE2D0"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={selected ? 9 : 5}
                        fill={selected ? '#B42318' : '#0E7A4D'}
                      />
                      {selected && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={15}
                          fill="none"
                          stroke="#B42318"
                          strokeWidth="2"
                          opacity="0.6"
                        />
                      )}
                      <text
                        x={pos.x}
                        y={pos.y - 12}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={selected ? '800' : '600'}
                        fill={selected ? '#B42318' : '#0A3D24'}
                      >
                        {name}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-muted flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5 text-[#0E7A4D]" />
                  GPS : {mapTarget.coordsLabel}
                </span>
                <a
                  href={`tel:${mapTarget.phone.replace(/\s+/g, '')}`}
                  className="emerald-btn px-3.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Appeler {mapTarget.phone}
                </a>
              </div>
            </div>
          )}

          {/* Liste des pharmacies de garde */}
          <div className="space-y-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  p.isActivePharmacy
                    ? 'bg-emerald-brand-soft border-2 border-[#0E7A4D]'
                    : 'bg-subtle border-line'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-title text-sm sm:text-base">
                      {p.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#B42318] text-white text-[11px] font-bold">
                      {p.statusText}
                    </span>
                  </div>
                  <div className="text-xs text-muted flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1 font-semibold text-body">
                      <MapPin className="w-3.5 h-3.5 text-[#0E7A4D]" />
                      Quartier : {p.district}
                    </span>
                    <span className="font-mono font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                      {p.phone}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <a
                    href={`tel:${p.phone.replace(/\s+/g, '')}`}
                    className="emerald-btn px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Appeler
                  </a>
                  <button
                    type="button"
                    onClick={() => setMapTarget(p)}
                    className="gold-btn px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Voir sur la carte
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
