import { FormEvent, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ROLE_LABELS, TeamMember, UserRole } from '../../types';
import { normalizePhone } from '../../lib/storage';
import { PasswordInput } from '../PasswordInput';

interface TeamSectionProps {
  members: TeamMember[];
  currentUser: TeamMember;
  onAddMember: (payload: {
    name: string;
    phone: string;
    password: string;
    role: UserRole;
  }) => void;
  onUpdateMember: (
    id: string,
    payload: {
      name: string;
      phone: string;
      password: string;
      role: UserRole;
    }
  ) => void;
  onToggleMemberActive: (id: string, active: boolean) => void;
  onDeleteMember: (id: string) => void;
}

const ROLE_OPTIONS: { value: UserRole; title: string; summary: string }[] = [
  {
    value: 'proprietaire',
    title: 'Propriétaire / Gérant',
    summary: 'Voit tout : ventes, bénéfices, prix d’achat, équipe et journal.',
  },
  {
    value: 'pharmacien',
    title: 'Pharmacien / Pharmacienne',
    summary: 'Ajoute/modifie le stock, voit les péremptions et vend (prix de vente seul).',
  },
  {
    value: 'vendeur',
    title: 'Vendeur / Caissier',
    summary: 'Vente au comptoir uniquement, reçu imprimable, ses ventes du jour.',
  },
  {
    value: 'gestionnaire_stock',
    title: 'Gestionnaire de stock',
    summary: 'Gère le stock, l’inventaire et les alertes péremption. Aucune vente.',
  },
];

export function TeamSection({
  members,
  currentUser,
  onAddMember,
  onUpdateMember,
  onToggleMemberActive,
  onDeleteMember,
}: TeamSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('vendeur');
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activeOwnersCount = members.filter(
    (m) => m.role === 'proprietaire' && m.active
  ).length;

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setPassword('');
    setRole('vendeur');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (m: TeamMember) => {
    setEditingId(m.id);
    setName(m.name);
    setPhone(m.phone);
    setPassword(m.password);
    setRole(m.role);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Veuillez saisir le nom complet de l’employé.');
      return;
    }
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 6) {
      setError('Veuillez saisir un numéro de téléphone valide.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    const duplicate = members.some(
      (m) =>
        m.id !== editingId && normalizePhone(m.phone) === cleanPhone
    );
    if (duplicate) {
      setError('Un employé utilise déjà ce numéro de téléphone dans cette pharmacie.');
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      password: password.trim(),
      role,
    };

    if (editingId) {
      onUpdateMember(editingId, payload);
      setNotice(`Le compte de ${payload.name} a été mis à jour.`);
    } else {
      onAddMember(payload);
      setNotice(`${payload.name} (${ROLE_LABELS[payload.role]}) ajouté à l’équipe.`);
    }
    setModalOpen(false);
    window.setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-title tracking-tight">
            Mon Équipe
          </h2>
          <p className="text-sm text-muted mt-1">
            Créez les comptes de vos employés. Chaque membre se connecte avec le nom
            de la pharmacie, son téléphone et son mot de passe.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="emerald-btn btn-focus px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Ajouter un employé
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

      {/* Liste des membres */}
      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-title">
            <Users className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7]" />
            <span>{members.length} compte{members.length > 1 ? 's' : ''} enregistré{members.length > 1 ? 's' : ''}</span>
          </div>
          <span className="text-xs text-muted tabular-nums">
            {members.filter((m) => m.active).length} actif{members.filter((m) => m.active).length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-subtle text-xs text-muted border-b border-line">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Nom</th>
                <th className="text-left px-4 py-3 font-semibold">Téléphone</th>
                <th className="text-left px-4 py-3 font-semibold">Rôle</th>
                <th className="text-left px-4 py-3 font-semibold">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members.map((m) => {
                const isSelf = m.id === currentUser.id;
                const isLastOwner = m.role === 'proprietaire' && m.active && activeOwnersCount <= 1;

                return (
                  <tr key={m.id} className="hover:bg-subtle align-middle">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-title">
                        {m.name} {isSelf ? '(Vous)' : ''}
                      </div>
                      <div className="text-xs font-mono text-muted mt-0.5">
                        Mot de passe : {m.password}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-body whitespace-nowrap">
                      {m.phone}
                    </td>
                    <td className="px-4 py-3.5 text-body whitespace-nowrap">
                      {ROLE_LABELS[m.role]}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          m.active
                            ? 'text-[#0E7A4D] dark:text-[#6EE7B7]'
                            : 'text-[#B42318] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {m.active ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {confirmDeleteId === m.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              onDeleteMember(m.id);
                              setConfirmDeleteId(null);
                              setNotice(`${m.name} a été supprimé de l’équipe.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#B42318] text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirmer
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-line text-xs font-semibold text-muted cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(m)}
                            title="Modifier"
                            aria-label={`Modifier ${m.name}`}
                            className="p-2 rounded-lg text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {!isSelf && !isLastOwner && (
                            <>
                              <button
                                onClick={() => {
                                  onToggleMemberActive(m.id, !m.active);
                                  setNotice(
                                    m.active
                                      ? `${m.name} est désactivé et ne peut plus se connecter.`
                                      : `${m.name} a été réactivé.`
                                  );
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                  m.active
                                    ? 'bg-[#B42318] text-white hover:bg-[#911C13]'
                                    : 'emerald-btn'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                {m.active ? 'Désactiver' : 'Réactiver'}
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(m.id)}
                                title="Supprimer"
                                aria-label={`Supprimer ${m.name}`}
                                className="p-2 rounded-lg text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#3A1414] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Résumé des droits par rôle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ROLE_OPTIONS.map((opt) => (
          <div key={opt.value} className="bg-card border border-line rounded-xl p-4">
            <div className="text-sm font-bold text-title">{opt.title}</div>
            <p className="text-xs text-muted mt-1">{opt.summary}</p>
          </div>
        ))}
      </div>

      {/* Modal Ajouter / Modifier un employé */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card text-body rounded-2xl border border-line w-full max-w-md max-h-[92vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#0E7A4D] dark:text-[#6EE7B7]" />
                <h3 className="text-lg font-bold text-title">
                  {editingId ? 'Modifier l’employé' : 'Ajouter un employé'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Fermer"
                className="p-2 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Nom complet
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Junior Mbemba"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Téléphone (identifiant de connexion)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex : 064223344"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm font-mono tabular-nums focus:outline-none focus:border-[#0E7A4D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Mot de passe
                </label>
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  placeholder="Minimum 4 caractères"
                  inputClassName="py-2.5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-body mb-1">
                  Rôle
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line text-sm focus:outline-none focus:border-[#0E7A4D]"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.title}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted mt-1.5">
                  {ROLE_OPTIONS.find((o) => o.value === role)?.summary}
                </p>
              </div>

              {error && (
                <p className="text-sm font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="sm:w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="sm:w-2/3 py-3 px-4 rounded-xl emerald-btn btn-focus text-sm font-semibold cursor-pointer"
                >
                  {editingId ? 'Enregistrer' : 'Créer le compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
