import { useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Send,
  ShoppingCart,
  X,
} from 'lucide-react';
import { PhClient, WhatsAppReminderLog } from '../../typesPharma';

interface WhatsAppRemindersModalProps {
  open: boolean;
  onClose: () => void;
  clients: PhClient[];
  reminders: WhatsAppReminderLog[];
  enabled: boolean;
  template: string;
  onToggleEnabled: (enabled: boolean) => void;
  onUpdateTemplate: (template: string) => void;
  onSendReminder: (client: PhClient, messageText: string) => void;
  onSimulateReplyYes: (reminderId: string) => void;
}

export function WhatsAppRemindersModal({
  open,
  onClose,
  clients,
  reminders,
  enabled,
  template,
  onToggleEnabled,
  onUpdateTemplate,
  onSendReminder,
  onSimulateReplyYes,
}: WhatsAppRemindersModalProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>(
    clients[0]?.id ?? ''
  );
  const [draftTemplate, setDraftTemplate] = useState<string>(template);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const selectedClient =
    clients.find((c) => c.id === selectedClientId) ?? clients[0] ?? null;

  const buildPreview = (client: PhClient) => {
    const disease = client.diseases?.[0] || 'traitement';
    return draftTemplate
      .replace(/\{nom\}/gi, client.name)
      .replace(/\{maladie\}/gi, disease);
  };

  const handleSendNow = () => {
    if (!selectedClient) return;
    const msg = buildPreview(selectedClient);
    onSendReminder(selectedClient, msg);
    setFeedback(
      `Rappel WhatsApp envoyé à ${selectedClient.name} (2 jours avant fin de traitement).`
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <MessageCircle className="w-5 h-5 text-[#FACC15]" />
            <span>💬 Rappels WhatsApp Auto</span>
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

        <div className="p-4 sm:p-6 space-y-5 max-h-[84vh] overflow-y-auto">
          {/* Activation / Désactivation */}
          <div className="bg-subtle border border-line rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-title">
                Envoi automatique 2 jours avant fin du médicament
              </div>
              <div className="text-xs text-muted">
                Si le client répond OUI, la commande est préparée automatiquement
                dans Vente Rapide.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleEnabled(!enabled)}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                enabled
                  ? 'emerald-btn'
                  : 'bg-card border border-line text-muted'
              }`}
            >
              {enabled ? 'Rappels Activés ✓' : 'Rappels Désactivés'}
            </button>
          </div>

          {/* Personnaliser le texte du message */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-title">
                Texte du message WhatsApp automatique
              </label>
              <button
                type="button"
                onClick={() => {
                  onUpdateTemplate(draftTemplate);
                  setFeedback('Texte du message enregistré.');
                }}
                className="text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7] hover:underline cursor-pointer"
              >
                Sauvegarder le texte
              </button>
            </div>
            <textarea
              rows={2}
              value={draftTemplate}
              onChange={(e) => setDraftTemplate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-line text-xs sm:text-sm focus:outline-none focus:border-[#0E7A4D]"
            />
            <p className="text-[11px] text-muted">
              Variables disponibles : <code>{'{nom}'}</code> et{' '}
              <code>{'{maladie}'}</code>.
            </p>
          </div>

          {/* Envoyer un rappel maintenant */}
          {selectedClient && (
            <div className="bg-emerald-brand-soft/60 border border-emerald-brand-border rounded-xl p-4 space-y-3">
              <div className="text-xs font-bold text-title">
                Envoyer un rappel WhatsApp au client :
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedClient.id}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-line text-xs font-semibold bg-card"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.diseases?.[0] || 'Suivi'}) — {c.phone}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!enabled}
                  onClick={handleSendNow}
                  className="gold-btn px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Envoyer rappel auto
                </button>
                <a
                  href={`https://wa.me/${selectedClient.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                    buildPreview(selectedClient)
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="emerald-btn px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Ouvrir WhatsApp
                </a>
              </div>
              <div className="text-xs bg-card border border-line rounded-lg p-2.5 text-body italic">
                « {buildPreview(selectedClient)} »
              </div>
            </div>
          )}

          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Historique */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-title">
              Historique des rappels ({reminders.length})
            </div>
            {reminders.length === 0 ? (
              <p className="text-xs text-muted">Aucun rappel envoyé.</p>
            ) : (
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                {reminders.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-title">
                        Rappel envoyé le {r.dateLabel} à {r.clientName}{' '}
                        {r.status === 'oui'
                          ? '- Elle a répondu OUI'
                          : r.status === 'non'
                            ? '- Réponse NON'
                            : '- En attente de réponse'}
                      </div>
                      <div className="text-muted">
                        Médicament : {r.medicineName} ({r.disease})
                      </div>
                    </div>

                    {r.status === 'en_attente' ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSimulateReplyYes(r.id);
                          setFeedback(
                            `✅ ${r.clientName} a répondu OUI — commande préparée dans Vente Rapide !`
                          );
                        }}
                        className="gold-btn px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Client répond OUI → Préparer Vente
                      </button>
                    ) : r.status === 'oui' ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] font-bold whitespace-nowrap">
                        ✓ Préparé en caisse
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
