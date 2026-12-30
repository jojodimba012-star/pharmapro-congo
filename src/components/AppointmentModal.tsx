import { FormEvent, useState } from 'react';
import { Calendar, CheckCircle2, Clock, X } from 'lucide-react';
import { AppointmentMotif } from '../typesPharma';

interface AppointmentModalProps {
  open: boolean;
  onClose: () => void;
  pharmacyName: string;
  onCreateAppointment: (payload: {
    clientName: string;
    clientPhone: string;
    date: string;
    time: string;
    motif: AppointmentMotif;
  }) => void;
}

const HOURS = ['09h00', '10h00', '11h00', '12h00', '14h00', '15h00', '16h00', '17h00'];
const MOTIFS: AppointmentMotif[] = [
  'Conseil Diabète',
  'Conseil Tension',
  'Conseil Bébé',
  'Autre',
];

export function AppointmentModal({
  open,
  onClose,
  pharmacyName,
  onCreateAppointment,
}: AppointmentModalProps) {
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('10h00');
  const [motif, setMotif] = useState<AppointmentMotif>('Conseil Diabète');
  const [confirmed, setConfirmed] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) return;
    onCreateAppointment({
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      date,
      time,
      motif,
    });
    setConfirmed(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-lg overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Calendar className="w-5 h-5 text-[#FACC15]" />
            <span>📅 Prendre Rendez-vous Pharmacien</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmed(false);
              onClose();
            }}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {confirmed ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-brand-soft border border-emerald-brand-border flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              </div>
              <h3 className="text-lg font-bold text-title">
                Rendez-vous enregistré !
              </h3>
              <p className="text-sm text-muted">
                Vous recevrez un rappel WhatsApp automatique 1 heure avant :{' '}
                <strong className="text-title">
                  « Rappel : Rendez-vous à {time} à la {pharmacyName} »
                </strong>
                . Plus d&apos;attente, vous passez directement à votre heure.
              </p>
              <button
                type="button"
                onClick={() => {
                  setConfirmed(false);
                  setClientName('');
                  setClientPhone('');
                  onClose();
                }}
                className="gold-btn px-6 py-3 rounded-xl text-sm font-bold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-muted">
                Évitez la file d&apos;attente à la <strong className="text-title">{pharmacyName}</strong> : choisissez votre créneau avec le pharmacien.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-body mb-1">
                    Votre nom
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Maman Marie"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-body mb-1">
                    Téléphone WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+242 06 555 12 34"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-body mb-1">
                    Jour
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-body mb-1">
                    Heure
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-line text-sm font-mono font-bold"
                    >
                      {HOURS.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-body mb-1.5">
                  Motif du conseil
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {MOTIFS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMotif(m)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        motif === m
                          ? 'bg-[#0E7A4D] text-white border-[#0E7A4D]'
                          : 'bg-subtle text-body border-line hover:border-[#0E7A4D]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full gold-btn py-3.5 rounded-xl text-sm font-bold cursor-pointer"
              >
                Confirmer mon rendez-vous
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
