import { useState } from 'react';
import { Stethoscope, X } from 'lucide-react';
import { PhClient } from '../typesPharma';
import { HealthBookPanel } from './pharma/HealthBookPanel';

interface ClientHealthBookModalProps {
  open: boolean;
  onClose: () => void;
  clients: PhClient[];
}

export function ClientHealthBookModal({
  open,
  onClose,
  clients,
}: ClientHealthBookModalProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>(
    clients[0]?.id ?? ''
  );

  if (!open) return null;

  const client =
    clients.find((c) => c.id === selectedClientId) ?? clients[0] ?? null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Stethoscope className="w-5 h-5 text-[#FACC15]" />
            <span>🩺 Mon Carnet de Santé Numérique</span>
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
          {clients.length > 0 && (
            <div className="bg-subtle border border-line rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-title">
                Choisir votre profil patient :
              </label>
              <select
                value={client?.id ?? ''}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-line text-xs font-bold"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
          )}

          {client ? (
            <HealthBookPanel client={client} readOnly />
          ) : (
            <div className="p-6 text-center text-sm text-muted">
              Aucun carnet de santé enregistré pour le moment.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
