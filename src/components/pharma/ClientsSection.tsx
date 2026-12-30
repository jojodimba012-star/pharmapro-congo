import { useState, useMemo, FormEvent } from 'react';
import {
  UserPlus,
  Search,
  Phone,
  MapPin,
  Calendar,
  Award,
  Camera,
  MessageCircle,
  X,
  CheckCircle2,
  FileText,
  Stethoscope,
} from 'lucide-react';
import { HealthRecord, PhClient, WhatsAppReminderLog } from '../../typesPharma';
import { formatDateTimeFR } from '../../lib/format';
import { HealthBookPanel } from './HealthBookPanel';
import { WhatsAppRemindersModal } from './WhatsAppRemindersModal';

interface ClientsSectionProps {
  clients: PhClient[];
  whatsappReminders: WhatsAppReminderLog[];
  whatsappRemindersEnabled: boolean;
  whatsappTemplate: string;
  onAddClient: (payload: {
    name: string;
    phone: string;
    district: string;
    diseases: string[];
    usualMedicines: string[];
  }) => void;
  onAddPrescription: (clientId: string, note: string, imageUrl?: string) => void;
  onAddHealthRecord: (clientId: string, record: Omit<HealthRecord, 'id'>) => void;
  onUpdateAllergies: (clientId: string, allergies: string[]) => void;
  onToggleWhatsappReminders: (enabled: boolean) => void;
  onUpdateWhatsappTemplate: (template: string) => void;
  onSendWhatsappReminder: (client: PhClient, messageText: string) => void;
  onSimulateWhatsappReplyYes: (reminderId: string) => void;
}

export function ClientsSection({
  clients,
  whatsappReminders,
  whatsappRemindersEnabled,
  whatsappTemplate,
  onAddClient,
  onAddPrescription,
  onAddHealthRecord,
  onUpdateAllergies,
  onToggleWhatsappReminders,
  onUpdateWhatsappTemplate,
  onSendWhatsappReminder,
  onSimulateWhatsappReplyYes,
}: ClientsSectionProps) {
  const [search, setSearch] = useState('');
  const [newClientModal, setNewClientModal] = useState(false);
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientModalTab, setClientModalTab] = useState<'fiche' | 'carnet'>('fiche');
  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  );

  // Form state new client
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [diseaseInput, setDiseaseInput] = useState('Tension');
  const [usualMeds, setUsualMeds] = useState('');

  // Prescription modal state
  const [prescModal, setPrescModal] = useState(false);
  const [prescNote, setPrescNote] = useState('');
  const [prescImage, setPrescImage] = useState<string | undefined>(undefined);

  const filteredClients = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const handleCreateClient = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onAddClient({
      name: name.trim(),
      phone: phone.trim(),
      district: district.trim() || 'Brazzaville',
      diseases: [diseaseInput],
      usualMedicines: usualMeds
        ? usualMeds.split(',').map((s) => s.trim())
        : [],
    });
    setName('');
    setPhone('');
    setDistrict('');
    setUsualMeds('');
    setNewClientModal(false);
  };

  const handlePrescSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !prescNote.trim()) return;
    onAddPrescription(selectedClient.id, prescNote.trim(), prescImage);
    setPrescNote('');
    setPrescImage(undefined);
    setPrescModal(false);
  };

  // Mock photo upload handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setPrescImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            Clients & Ordonnances
          </h2>
          <p className="text-sm text-muted mt-1">
            Gérez vos patients, leurs ordonnances en photo et leurs points de fidélité.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setWaModalOpen(true)}
            className="emerald-btn btn-focus px-4 py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            💬 Rappels WhatsApp
          </button>
          <button
            type="button"
            onClick={() => setNewClientModal(true)}
            className="gold-btn btn-focus px-5 py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            + Nouveau Client
          </button>
        </div>
      </div>

      {/* Barre de recherche */}
      <div className="bg-card border border-line rounded-2xl p-4 flex items-center gap-3">
        <Search className="w-5 h-5 text-muted shrink-0" />
        <input
          type="text"
          placeholder="Rechercher par nom, téléphone ou quartier..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-sm focus:outline-none text-body"
        />
      </div>

      {/* Liste des clients */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClients.map((client) => {
          const points = client.loyaltyPoints ?? 0;
          const progressPct = Math.min(100, (points / 1000) * 100);
          return (
            <div
              key={client.id}
              onClick={() => {
                setSelectedClientId(client.id);
                setClientModalTab('fiche');
              }}
              className="bg-card border border-line rounded-2xl p-5 hover:border-[#0E7A4D] transition-colors cursor-pointer space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-title">{client.name}</h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] font-mono text-xs font-bold">
                    <Award className="w-3.5 h-3.5" />
                    {points} pts
                  </span>
                </div>

                <div className="text-xs text-muted space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 shrink-0 text-[#0E7A4D]" />
                    <span className="font-mono">{client.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-[#0E7A4D]" />
                    <span>{client.district}</span>
                  </div>
                </div>

                {client.diseases && client.diseases.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {client.diseases.map((d, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-subtle border border-line text-[11px] font-semibold text-body"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Barre de progression fidélité */}
              <div className="space-y-1 pt-2 border-t border-line">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Fidélité (Objectif 1000 pts)</span>
                  <span className="font-mono text-[#0E7A4D] dark:text-[#6EE7B7]">
                    {Math.round(progressPct)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-subtle overflow-hidden">
                  <div
                    className="h-full bg-[#0E7A4D] dark:bg-[#6EE7B7] transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {points >= 1000 && (
                  <p className="text-[11px] font-bold text-[#0E7A4D] dark:text-[#6EE7B7] pt-1">
                    🎉 Éligible -5% sur sa prochaine vente !
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredClients.length === 0 && (
        <div className="bg-card border border-line rounded-2xl p-10 text-center text-muted">
          Aucun client trouvé.
        </div>
      )}

      {/* Modal Fiche Client */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-xl font-bold text-title">{selectedClient.name}</h3>
                <div className="text-xs text-muted font-mono mt-0.5">
                  {selectedClient.phone} · {selectedClient.district}
                </div>
              </div>
              <button
                onClick={() => setSelectedClientId(null)}
                className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Onglets Fiche Client : Fiche & Ordonnances | Carnet Santé */}
            <div className="flex gap-2 p-1 bg-subtle border border-line rounded-xl">
              <button
                type="button"
                onClick={() => setClientModalTab('fiche')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  clientModalTab === 'fiche'
                    ? 'bg-card text-[#0E7A4D] dark:text-[#6EE7B7] border border-line'
                    : 'text-muted hover:text-title'
                }`}
              >
                Fiche & Ordonnances
              </button>
              <button
                type="button"
                onClick={() => setClientModalTab('carnet')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  clientModalTab === 'carnet'
                    ? 'bg-card text-[#0E7A4D] dark:text-[#6EE7B7] border border-line'
                    : 'text-muted hover:text-title'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                🩺 Carnet Santé
              </button>
            </div>

            {clientModalTab === 'carnet' ? (
              <HealthBookPanel
                client={selectedClient}
                onAddHealthRecord={onAddHealthRecord}
                onUpdateAllergies={onUpdateAllergies}
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-subtle border border-line rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-muted">Points Fidélité</div>
                      <span className="font-mono text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                        {selectedClient.loyaltyPoints ?? 0} / 1000 points
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                      Points Fidélité : {selectedClient.loyaltyPoints ?? 0} points
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-card border border-line overflow-hidden">
                      <div
                        className="h-full bg-[#0E7A4D] dark:bg-[#6EE7B7] transition-all"
                        style={{
                          width: `${Math.min(100, ((selectedClient.loyaltyPoints ?? 0) / 1000) * 100)}%`,
                        }}
                      />
                    </div>
                    {(selectedClient.loyaltyPoints ?? 0) >= 1000 ? (
                      <p className="text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7] bg-emerald-brand-soft border border-emerald-brand-border rounded-lg p-2">
                        🎉 Bravo ! {selectedClient.name} a 1.000 points, il gagne 5% de réduction sur sa prochaine vente !
                      </p>
                    ) : (
                      <p className="text-xs text-muted">
                        Règle : 1.000 FCFA d’achat = 10 points. À 1.000 points, le client gagne -5% de réduction.
                      </p>
                    )}
                  </div>

                  <div className="bg-subtle border border-line rounded-xl p-4 space-y-2">
                    <div className="text-xs font-bold text-muted">Suivi & Maladies</div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedClient.diseases?.map((d, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-card border border-line text-xs font-bold text-title"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-muted pt-1">
                      Médicaments habituels :{' '}
                      <strong className="text-title">
                        {selectedClient.usualMedicines?.join(', ') || 'Aucun'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Actions rapides WhatsApp rappel */}
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`https://wa.me/${selectedClient.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Bonjour ${selectedClient.name}, votre pharmacie PharmaPro vous rappelle de penser à renouveler vos médicaments habituels.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="gold-btn px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Envoyer rappel WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setPrescModal(true)}
                    className="emerald-btn px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    📸 Ajouter Ordonnance
                  </button>
                </div>

                {/* Historique des ordonnances */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-title">
                    Ordonnances enregistrées ({selectedClient.prescriptions?.length || 0})
                  </h4>
                  {(!selectedClient.prescriptions ||
                    selectedClient.prescriptions.length === 0) ? (
                    <p className="text-xs text-muted">Aucune ordonnance enregistrée.</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedClient.prescriptions.map((p) => (
                        <div
                          key={p.id}
                          className="bg-subtle border border-line rounded-xl p-4 space-y-2 text-sm"
                        >
                          <div className="flex items-center justify-between text-xs text-muted font-mono">
                            <span>{formatDateTimeFR(p.date)}</span>
                          </div>
                          <p className="text-body font-medium">{p.note}</p>
                          {p.imageUrl && (
                            <img
                              src={p.imageUrl}
                              alt="Ordonnance"
                              className="w-full max-h-48 object-cover rounded-lg border border-line mt-2"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal Ajout Ordonnance */}
      {prescModal && selectedClient && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handlePrescSubmit}
            className="bg-card text-body rounded-2xl border border-line w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-title">Ajouter une Ordonnance</h3>
              <button
                type="button"
                onClick={() => setPrescModal(false)}
                className="p-1.5 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Note / Médicaments prescrits
              </label>
              <textarea
                required
                rows={3}
                placeholder="Ex: Amoxicilline 500mg, Paracétamol..."
                value={prescNote}
                onChange={(e) => setPrescNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Photo de l’ordonnance (optionnel)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="w-full text-xs text-muted file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-brand-soft file:text-[#0E7A4D]"
              />
              {prescImage && (
                <img
                  src={prescImage}
                  alt="Aperçu"
                  className="w-full h-32 object-cover rounded-xl mt-2 border border-line"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPrescModal(false)}
                className="px-4 py-2.5 rounded-xl border border-line text-xs font-semibold text-muted hover:bg-subtle cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="gold-btn px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                Enregistrer l’ordonnance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nouveau Client */}
      {newClientModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateClient}
            className="bg-card text-body rounded-2xl border border-line w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-title">Nouveau Client</h3>
              <button
                type="button"
                onClick={() => setNewClientModal(false)}
                className="p-1.5 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Nom complet
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Maman Pauline"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Téléphone WhatsApp
              </label>
              <input
                type="text"
                required
                placeholder="+242 06 555 12 34"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm font-mono focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Quartier (Brazzaville / Pointe-Noire)
              </label>
              <input
                type="text"
                placeholder="Ex: Moungali"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Maladie / Suivi principal
              </label>
              <select
                value={diseaseInput}
                onChange={(e) => setDiseaseInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              >
                <option value="Tension">Tension</option>
                <option value="Diabète">Diabète</option>
                <option value="Asthme">Asthme</option>
                <option value="Autre">Autre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-body mb-1">
                Médicaments habituels (séparés par virgule)
              </label>
              <input
                type="text"
                placeholder="Ex: Amlodipine, Metformine"
                value={usualMeds}
                onChange={(e) => setUsualMeds(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setNewClientModal(false)}
                className="px-4 py-2.5 rounded-xl border border-line text-xs font-semibold text-muted hover:bg-subtle cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="gold-btn px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                Créer le client
              </button>
            </div>
          </form>
        </div>
      )}

      <WhatsAppRemindersModal
        open={waModalOpen}
        onClose={() => setWaModalOpen(false)}
        clients={clients}
        reminders={whatsappReminders}
        enabled={whatsappRemindersEnabled}
        template={whatsappTemplate}
        onToggleEnabled={onToggleWhatsappReminders}
        onUpdateTemplate={onUpdateWhatsappTemplate}
        onSendReminder={onSendWhatsappReminder}
        onSimulateReplyYes={onSimulateWhatsappReplyYes}
      />
    </div>
  );
}
