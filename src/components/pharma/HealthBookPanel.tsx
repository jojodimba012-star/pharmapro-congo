import { FormEvent, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Stethoscope,
} from 'lucide-react';
import { HealthRecord, PhClient } from '../../typesPharma';
import { formatDateFR } from '../../lib/format';

interface HealthBookPanelProps {
  client: PhClient;
  readOnly?: boolean;
  onAddHealthRecord?: (
    clientId: string,
    record: Omit<HealthRecord, 'id'>
  ) => void;
  onUpdateAllergies?: (clientId: string, allergies: string[]) => void;
}

function isTensionDanger(systolic: number, diastolic: number): boolean {
  return systolic >= 14 || diastolic >= 9;
}

function isTensionCritical(systolic: number, diastolic: number): boolean {
  return systolic >= 15 || diastolic >= 10;
}

function isGlycemiaDanger(glycemia: number): boolean {
  return glycemia > 1.25 || glycemia < 0.65;
}

export function HealthBookPanel({
  client,
  readOnly = false,
  onAddHealthRecord,
  onUpdateAllergies,
}: HealthBookPanelProps) {
  const records = client.healthRecords ?? [];
  const allergies = client.allergies ?? [];

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [tensionText, setTensionText] = useState('13/8');
  const [glycemia, setGlycemia] = useState('1.05');
  const [weight, setWeight] = useState('76');
  const [note, setNote] = useState('');
  const [allergyInput, setAllergyInput] = useState('');

  const latest = records[records.length - 1] ?? null;
  const highAlertRecord =
    records.find((r) => isTensionCritical(r.systolic, r.diastolic)) ?? null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!onAddHealthRecord) return;
    const parts = tensionText.split('/').map((n) => Number(n.trim()));
    const systolic = Number.isFinite(parts[0]) && parts[0] > 0 ? parts[0] : 12;
    const diastolic = Number.isFinite(parts[1]) && parts[1] > 0 ? parts[1] : 8;
    const glyc = Number(glycemia.replace(',', '.')) || 1.0;
    const w = Number(weight.replace(',', '.')) || 70;

    onAddHealthRecord(client.id, {
      date,
      tensionText: `${systolic}/${diastolic}`,
      systolic,
      diastolic,
      glycemia: glyc,
      weight: w,
      note: note.trim() || undefined,
    });
    setNote('');
  };

  const handleAddAllergy = () => {
    if (!onUpdateAllergies || !allergyInput.trim()) return;
    const cleaned = allergyInput.trim();
    if (!allergies.includes(cleaned)) {
      onUpdateAllergies(client.id, [...allergies, cleaned]);
    }
    setAllergyInput('');
  };

  // Build SVG points for Tension & Glycémie
  const chartWidth = 480;
  const chartHeight = 130;
  const padX = 24;
  const padY = 18;
  const usableW = chartWidth - padX * 2;
  const usableH = chartHeight - padY * 2;

  const tensionPoints = records.map((r, i) => {
    const x =
      records.length <= 1
        ? chartWidth / 2
        : padX + (i / (records.length - 1)) * usableW;
    const clamped = Math.min(20, Math.max(8, r.systolic));
    const y = padY + ((20 - clamped) / 12) * usableH;
    return { x, y, r };
  });

  const glycPoints = records.map((r, i) => {
    const x =
      records.length <= 1
        ? chartWidth / 2
        : padX + (i / (records.length - 1)) * usableW;
    const clamped = Math.min(2.5, Math.max(0.6, r.glycemia));
    const y = padY + ((2.5 - clamped) / 1.9) * usableH;
    return { x, y, r };
  });

  return (
    <div className="space-y-4">
      {highAlertRecord && (
        <div className="p-3.5 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border-2 border-[#B42318] text-[#B42318] dark:text-[#FCA5A5] text-xs sm:text-sm font-extrabold flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            ⚠️ Tension {highAlertRecord.tensionText} - Conseillez au client
            d&apos;aller voir le docteur
          </span>
        </div>
      )}

      {/* Résumé Allergies, Maladies & Dernière mesure */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-subtle border border-line rounded-xl p-3.5 space-y-2">
          <div className="text-xs font-bold text-muted">
            Allergies & Maladies suivies
          </div>
          <div className="flex flex-wrap gap-1.5">
            {client.diseases.map((d, i) => (
              <span
                key={`dis-${i}`}
                className="px-2 py-0.5 rounded-md bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold"
              >
                {d}
              </span>
            ))}
            {allergies.length === 0 ? (
              <span className="text-xs text-muted">Aucune allergie connue</span>
            ) : (
              allergies.map((a, i) => (
                <span
                  key={`alg-${i}`}
                  className="px-2 py-0.5 rounded-md bg-[#FDECEC] dark:bg-[#3A1414] text-[#B42318] dark:text-[#FCA5A5] text-xs font-bold"
                >
                  Allergie : {a}
                </span>
              ))
            )}
          </div>
          {!readOnly && onUpdateAllergies && (
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={allergyInput}
                onChange={(e) => setAllergyInput(e.target.value)}
                placeholder="Ajouter allergie (ex: Pénicilline)"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-line text-xs"
              />
              <button
                type="button"
                onClick={handleAddAllergy}
                className="px-2.5 py-1.5 rounded-lg emerald-btn text-xs font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          )}
        </div>

        <div className="bg-subtle border border-line rounded-xl p-3.5 space-y-1.5">
          <div className="text-xs font-bold text-muted flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5 text-[#0E7A4D]" />
            <span>Dernière mesure enregistrée</span>
          </div>
          {latest ? (
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-card border border-line rounded-lg p-2">
                <div className="text-[10px] text-muted">Tension</div>
                <div
                  className={`font-mono font-bold text-sm ${
                    isTensionDanger(latest.systolic, latest.diastolic)
                      ? 'text-[#B42318] dark:text-[#FCA5A5]'
                      : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                  }`}
                >
                  {latest.tensionText}
                </div>
              </div>
              <div className="bg-card border border-line rounded-lg p-2">
                <div className="text-[10px] text-muted">Glycémie</div>
                <div
                  className={`font-mono font-bold text-sm ${
                    isGlycemiaDanger(latest.glycemia)
                      ? 'text-[#B42318] dark:text-[#FCA5A5]'
                      : 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                  }`}
                >
                  {latest.glycemia.toFixed(2)}
                </div>
              </div>
              <div className="bg-card border border-line rounded-lg p-2">
                <div className="text-[10px] text-muted">Poids</div>
                <div className="font-mono font-bold text-sm text-title">
                  {latest.weight} kg
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted pt-1">Aucune mesure encore saisie.</p>
          )}
        </div>
      </div>

      {/* Courbes Tension & Glycémie */}
      {records.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Courbe Tension */}
          <div className="bg-subtle border border-line rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-title">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#0E7A4D]" />
                Courbe Tension
              </span>
              <span className="text-[10px] text-muted">
                Vert = bon · Rouge = élevé
              </span>
            </div>
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-28 bg-card rounded-lg border border-line">
              {tensionPoints.length > 1 &&
                tensionPoints.slice(0, -1).map((pt, idx) => {
                  const next = tensionPoints[idx + 1];
                  const danger =
                    isTensionDanger(pt.r.systolic, pt.r.diastolic) ||
                    isTensionDanger(next.r.systolic, next.r.diastolic);
                  return (
                    <line
                      key={`tseg-${idx}`}
                      x1={pt.x}
                      y1={pt.y}
                      x2={next.x}
                      y2={next.y}
                      stroke={danger ? '#B42318' : '#0E7A4D'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  );
                })}
              {tensionPoints.map((pt, idx) => {
                const danger = isTensionDanger(pt.r.systolic, pt.r.diastolic);
                return (
                  <g key={`tpt-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="7"
                      fill={danger ? '#B42318' : '#0E7A4D'}
                    />
                    <text
                      x={pt.x}
                      y={Math.max(14, pt.y - 11)}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill={danger ? '#B42318' : '#0E7A4D'}
                    >
                      {pt.r.tensionText}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Courbe Glycémie */}
          <div className="bg-subtle border border-line rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-title">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#0E7A4D]" />
                Courbe Glycémie (g/L)
              </span>
              <span className="text-[10px] text-muted">
                Vert = bon · Rouge = danger
              </span>
            </div>
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-28 bg-card rounded-lg border border-line">
              {glycPoints.length > 1 &&
                glycPoints.slice(0, -1).map((pt, idx) => {
                  const next = glycPoints[idx + 1];
                  const danger =
                    isGlycemiaDanger(pt.r.glycemia) ||
                    isGlycemiaDanger(next.r.glycemia);
                  return (
                    <line
                      key={`gseg-${idx}`}
                      x1={pt.x}
                      y1={pt.y}
                      x2={next.x}
                      y2={next.y}
                      stroke={danger ? '#B42318' : '#0E7A4D'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  );
                })}
              {glycPoints.map((pt, idx) => {
                const danger = isGlycemiaDanger(pt.r.glycemia);
                return (
                  <g key={`gpt-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="7"
                      fill={danger ? '#B42318' : '#0E7A4D'}
                    />
                    <text
                      x={pt.x}
                      y={Math.max(14, pt.y - 11)}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill={danger ? '#B42318' : '#0E7A4D'}
                    >
                      {pt.r.glycemia.toFixed(2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* Ajouter une mesure (Pharmacien / Gérant) */}
      {!readOnly && onAddHealthRecord && (
        <form
          onSubmit={handleSubmit}
          className="bg-subtle border border-line rounded-xl p-4 space-y-3"
        >
          <div className="text-xs font-bold text-title flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#0E7A4D]" />
            <span>Ajouter une nouvelle mesure au Carnet Santé</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-line text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                Tension (ex: 14/9)
              </label>
              <input
                type="text"
                value={tensionText}
                onChange={(e) => setTensionText(e.target.value)}
                placeholder="14/9"
                className="w-full px-2.5 py-2 rounded-lg border border-line text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                Glycémie (g/L)
              </label>
              <input
                type="text"
                value={glycemia}
                onChange={(e) => setGlycemia(e.target.value)}
                placeholder="1.10"
                className="w-full px-2.5 py-2 rounded-lg border border-line text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                Poids (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="78"
                className="w-full px-2.5 py-2 rounded-lg border border-line text-xs font-mono"
                required
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Remarque optionnelle..."
              className="flex-1 px-3 py-2 rounded-lg border border-line text-xs"
            />
            <button
              type="submit"
              className="gold-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Enregistrer mesure
            </button>
          </div>
        </form>
      )}

      {/* Historique des mesures */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-title">
          Historique des mesures ({records.length})
        </div>
        {records.length === 0 ? (
          <p className="text-xs text-muted">Aucune mesure enregistrée.</p>
        ) : (
          <div className="space-y-2">
            {[...records].reverse().map((r) => {
              const bad =
                isTensionDanger(r.systolic, r.diastolic) ||
                isGlycemiaDanger(r.glycemia);
              return (
                <div
                  key={r.id}
                  className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    bad
                      ? 'bg-[#FDECEC]/60 dark:bg-[#3A1414]/40 border-[#F5C2C0]'
                      : 'bg-subtle border-line'
                  }`}
                >
                  <div className="font-mono font-semibold text-title flex items-center gap-1.5">
                    {bad ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#B42318]" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7A4D]" />
                    )}
                    <span>
                      {formatDateFR(r.date)} - Tension : {r.tensionText} -
                      Glycémie : {r.glycemia.toFixed(2)} - Poids : {r.weight}kg
                    </span>
                  </div>
                  {r.note && <span className="text-muted">{r.note}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
