import { FormEvent, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  MessageCircle,
  UserPlus,
  X,
} from 'lucide-react';
import { PhClient } from '../typesPharma';

interface ReferralModalProps {
  open: boolean;
  onClose: () => void;
  clients: PhClient[];
  onRegisterWithReferral: (payload: {
    referralCode: string;
    friendName: string;
    friendPhone: string;
    friendDistrict: string;
  }) => { ok: boolean; message: string };
}

export function ReferralModal({
  open,
  onClose,
  clients,
  onRegisterWithReferral,
}: ReferralModalProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>(
    clients[0]?.id ?? ''
  );
  const [copied, setCopied] = useState(false);

  const [referralCodeInput, setReferralCodeInput] = useState('Marie123');
  const [friendName, setFriendName] = useState('');
  const [friendPhone, setFriendPhone] = useState('');
  const [friendDistrict, setFriendDistrict] = useState('Moungali');
  const [resultMsg, setResultMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  if (!open) return null;

  const activeClient =
    clients.find((c) => c.id === selectedClientId) ?? clients[0] ?? null;
  const code = activeClient?.referralCode || 'Marie123';
  const referralLink = `pharmapro.cg/parrain/${code}`;
  const shareText = `Rejoins la Pharmacie de la Paix sur PharmaPro Congo avec mon lien ${referralLink} et gagne 500 points fidélité automatiquement !`;

  const handleCopy = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(referralLink);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleRegisterFriend = (e: FormEvent) => {
    e.preventDefault();
    if (!friendName.trim() || !friendPhone.trim()) return;
    const res = onRegisterWithReferral({
      referralCode: referralCodeInput.trim(),
      friendName: friendName.trim(),
      friendPhone: friendPhone.trim(),
      friendDistrict: friendDistrict.trim() || 'Brazzaville',
    });
    setResultMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setFriendName('');
      setFriendPhone('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Gift className="w-5 h-5 text-[#FACC15]" />
            <span>🎁 Parraine un ami, gagne 500 points !</span>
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
          {clients.length > 0 && (
            <div className="bg-subtle border border-line rounded-xl p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-title">
                  Votre compte client :
                </label>
                <select
                  value={activeClient?.id ?? ''}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-line text-xs font-bold"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.loyaltyPoints} pts · {c.referredCount ?? 0} parrainages)
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-card border border-line rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-muted">
                    Votre lien de parrainage unique :
                  </div>
                  <div className="font-mono text-sm font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                    {referralLink}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-2 rounded-lg border border-line bg-subtle text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0E7A4D]" />
                      <span>Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copier lien</span>
                    </>
                  )}
                </button>
              </div>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full gold-btn py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Partager sur WhatsApp
              </a>
            </div>
          )}

          {/* Formulaire d'inscription parrainée */}
          <form
            onSubmit={handleRegisterFriend}
            className="bg-emerald-brand-soft/60 border border-emerald-brand-border rounded-xl p-4 space-y-3"
          >
            <div className="text-sm font-bold text-title flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[#0E7A4D]" />
              <span>Inscription d&apos;un ami avec un lien (+500 pts pour les 2)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={referralCodeInput}
                onChange={(e) => setReferralCodeInput(e.target.value)}
                placeholder="Code parrain (ex: Marie123)"
                className="px-3 py-2 rounded-lg border border-line text-xs font-mono font-bold"
                required
              />
              <input
                type="text"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="Nom de l'ami (ex: Maman Solange)"
                className="px-3 py-2 rounded-lg border border-line text-xs"
                required
              />
              <input
                type="tel"
                value={friendPhone}
                onChange={(e) => setFriendPhone(e.target.value)}
                placeholder="Téléphone (+242 06 ...)"
                className="px-3 py-2 rounded-lg border border-line text-xs font-mono"
                required
              />
              <input
                type="text"
                value={friendDistrict}
                onChange={(e) => setFriendDistrict(e.target.value)}
                placeholder="Quartier (ex: Moungali)"
                className="px-3 py-2 rounded-lg border border-line text-xs"
              />
            </div>

            {resultMsg && (
              <div
                className={`p-2.5 rounded-lg text-xs font-bold ${
                  resultMsg.ok
                    ? 'bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] border border-[#0E7A4D]'
                    : 'bg-[#FDECEC] text-[#B42318] border border-[#F5C2C0]'
                }`}
              >
                {resultMsg.text}
              </div>
            )}

            <button
              type="submit"
              className="w-full emerald-btn py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
            >
              Valider l&apos;inscription (+500 points chacun)
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
