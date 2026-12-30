import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  XCircle,
} from 'lucide-react';
import { PharmacistAppointment } from '../../typesPharma';
import { parseDateOnly } from '../../lib/format';

interface AppointmentsSectionProps {
  pharmacyName: string;
  appointments: PharmacistAppointment[];
  onUpdateStatus: (
    id: string,
    status: PharmacistAppointment['status'],
    newDate?: string,
    newTime?: string
  ) => void;
  onMarkReminderSent: (id: string) => void;
}

function formatDayName(dateStr: string): string {
  const dt = parseDateOnly(dateStr);
  const label = dt.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function AppointmentsSection({
  pharmacyName,
  appointments,
  onUpdateStatus,
  onMarkReminderSent,
}: AppointmentsSectionProps) {
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newTime, setNewTime] = useState('11h00');

  const sorted = useMemo(
    () =>
      [...appointments].sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
      ),
    [appointments]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            📅 Rendez-vous Pharmacien
          </h2>
          <p className="text-sm text-muted mt-1">
            Agenda du jour, confirmation des créneaux et rappel WhatsApp automatique 1h avant.
          </p>
        </div>

        <div className="bg-emerald-brand-soft border border-emerald-brand-border rounded-xl px-5 py-3">
          <div className="text-xs font-medium text-[#0E7A4D] dark:text-[#6EE7B7]">
            Rendez-vous actifs
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
            {sorted.filter((a) => a.status !== 'annule').length}
          </div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-card border border-line rounded-2xl p-8 text-center text-sm text-muted">
          Aucun rendez-vous prévu pour le moment.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((rdv) => {
            const reminderText = `Rappel : Rendez-vous à ${rdv.time} à la ${pharmacyName}`;
            const statusColor =
              rdv.status === 'confirme'
                ? 'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7]'
                : rdv.status === 'annule'
                  ? 'bg-[#FDECEC] text-[#B42318] dark:bg-[#3A1414] dark:text-[#FCA5A5]'
                  : 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#3D2C13] dark:text-[#FCD34D]';
            const statusLabel =
              rdv.status === 'confirme'
                ? 'Confirmé ✓'
                : rdv.status === 'deplace'
                  ? 'Déplacé'
                  : rdv.status === 'annule'
                    ? 'Annulé'
                    : 'En attente';

            return (
              <div
                key={rdv.id}
                className="bg-card border border-line rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-title">
                        {formatDayName(rdv.date)} {rdv.time} - {rdv.clientName} -{' '}
                        {rdv.motif}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${statusColor}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    <div className="text-xs text-muted flex items-center gap-2 font-mono">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{rdv.clientPhone}</span>
                      {rdv.reminderSent && (
                        <span className="text-[#0E7A4D] dark:text-[#6EE7B7] font-bold">
                          · Rappel 1h avant envoyé ✓
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {rdv.status !== 'confirme' && rdv.status !== 'annule' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(rdv.id, 'confirme')}
                        className="emerald-btn px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirmer
                      </button>
                    )}

                    {rdv.status !== 'annule' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleId(rdv.id);
                          setNewDate(rdv.date);
                          setNewTime(rdv.time);
                        }}
                        className="px-3.5 py-2 rounded-xl border border-line bg-subtle text-xs font-bold text-title hover:border-[#0E7A4D] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        Déplacer
                      </button>
                    )}

                    {rdv.status !== 'annule' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(rdv.id, 'annule')}
                        className="px-3.5 py-2 rounded-xl border border-[#F5C2C0] text-[#B42318] dark:text-[#FCA5A5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Annuler
                      </button>
                    )}

                    {rdv.status !== 'annule' && (
                      <a
                        href={`https://wa.me/${rdv.clientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                          reminderText
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onMarkReminderSent(rdv.id)}
                        className="gold-btn px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Rappel WhatsApp 1h avant
                      </a>
                    )}
                  </div>
                </div>

                {rescheduleId === rdv.id && (
                  <div className="bg-subtle border border-line rounded-xl p-3 flex flex-wrap items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#0E7A4D]" />
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-line text-xs"
                    />
                    <select
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-line text-xs font-mono"
                    >
                      {['09h00', '10h00', '11h00', '14h00', '15h00', '16h00', '17h00'].map(
                        (h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateStatus(rdv.id, 'deplace', newDate, newTime);
                        setRescheduleId(null);
                      }}
                      className="gold-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Enregistrer nouvel horaire
                    </button>
                    <button
                      type="button"
                      onClick={() => setRescheduleId(null)}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-muted cursor-pointer"
                    >
                      Fermer
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
