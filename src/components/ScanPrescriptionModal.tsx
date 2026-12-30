import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Medicine } from '../types';
import { CartSaleItem } from '../typesPharma';
import { formatFCFA, getExpiryStatus } from '../lib/format';

interface ScanPrescriptionModalProps {
  open: boolean;
  onClose: () => void;
  medicines: Medicine[];
  onAddToCart: (items: CartSaleItem[]) => void;
}

interface ScannedLine {
  uid: string;
  detectedName: string;
  matchedMedicineId: string;
  quantity: number;
  uncertain: boolean;
  note: string;
  manualPrice: number;
}

function matchMedicineInCatalog(
  detectedName: string,
  matchedCatalogName: string,
  medicines: Medicine[]
): Medicine | null {
  const usable = medicines.filter(
    (m) => m.quantity > 0 && getExpiryStatus(m.expirationDate).level !== 'perime'
  );
  const pool = usable.length > 0 ? usable : medicines;

  if (matchedCatalogName.trim()) {
    const target = matchedCatalogName.trim().toLowerCase();
    const exact = pool.find((m) => m.name.toLowerCase() === target);
    if (exact) return exact;
    const partial = pool.find(
      (m) =>
        m.name.toLowerCase().includes(target) || target.includes(m.name.toLowerCase())
    );
    if (partial) return partial;
  }

  const cleanDetected = detectedName.replace(/\?/g, '').trim().toLowerCase();
  if (!cleanDetected) return null;

  const firstWord = cleanDetected.split(/\s+/)[0];
  const byFirstWord =
    firstWord && firstWord.length >= 4
      ? pool.find((m) => m.name.toLowerCase().includes(firstWord))
      : undefined;
  if (byFirstWord) return byFirstWord;

  // Common brand/molecule synonym matching for Congo prescriptions
  if (cleanDetected.includes('doliprane') || cleanDetected.includes('paracetamol') || cleanDetected.includes('paracétamol')) {
    return (
      pool.find((m) => m.name.toLowerCase().includes('doliprane')) ??
      pool.find((m) => m.name.toLowerCase().includes('paracétamol')) ??
      null
    );
  }
  if (cleanDetected.includes('coartem') || cleanDetected.includes('artemether') || cleanDetected.includes('artéméther')) {
    return pool.find((m) => m.name.toLowerCase().includes('artéméther')) ?? null;
  }

  return null;
}

export function ScanPrescriptionModal({
  open,
  onClose,
  medicines,
  onAddToCart,
}: ScanPrescriptionModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [doctorNote, setDoctorNote] = useState<string>('');
  const [lines, setLines] = useState<ScannedLine[]>([]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  if (!open) return null;

  const usableMedicines = medicines.filter(
    (m) => m.quantity > 0 && getExpiryStatus(m.expirationDate).level !== 'perime'
  );
  const selectablePool = usableMedicines.length > 0 ? usableMedicines : medicines;

  const startLiveCamera = async () => {
    setCameraError(null);
    setApiError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "La caméra en direct n'est pas disponible sur ce navigateur. Utilisez le bouton Photo / Fichier ci-dessous."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setCameraError(
        "Impossible d'ouvrir la caméra. Autorisez l'accès caméra ou importez une photo de l'ordonnance."
      );
    }
  };

  const analyzeImageDataUrl = async (dataUrl: string, mimeType: string) => {
    setPreviewUrl(dataUrl);
    setAnalyzing(true);
    setApiError(null);
    setLines([]);
    setDoctorNote('');

    try {
      const response = await fetch('/api/scan-prescription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          catalogNames: medicines.map((m) => m.name),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        doctorNote?: string;
        items?: Array<{
          name: string;
          matchedCatalogName?: string;
          quantity?: number;
          uncertain?: boolean;
          note?: string;
        }>;
      };

      if (!response.ok) {
        setApiError(
          data.error || "Erreur lors de l'analyse de l'ordonnance par l'IA."
        );
        return;
      }

      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length === 0) {
        setApiError(
          "Aucun médicament détecté sur cette photo. Cliquez sur « Réessayer photo » avec plus de lumière."
        );
        return;
      }

      setDoctorNote(data.doctorNote || '');
      setLines(
        items.map((item, idx) => {
          const matched = matchMedicineInCatalog(
            item.name || '',
            item.matchedCatalogName || '',
            medicines
          );
          const isUncertain =
            Boolean(item.uncertain) ||
            (item.name || '').includes('?') ||
            !matched;
          return {
            uid: `scan-${Date.now()}-${idx}`,
            detectedName: item.name || '? Médicament illisible',
            matchedMedicineId: matched ? matched.id : '',
            quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
            uncertain: isUncertain,
            note: item.note || '',
            manualPrice: matched ? matched.sellingPrice : 1500,
          };
        })
      );
    } catch {
      setApiError(
        "Impossible de joindre le serveur d'analyse. Vérifiez votre connexion."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const captureFromLiveCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    stopCamera();
    void analyzeImageDataUrl(dataUrl, 'image/jpeg');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void analyzeImageDataUrl(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRetryPhoto = () => {
    setPreviewUrl(null);
    setLines([]);
    setApiError(null);
    setDoctorNote('');
    setCameraError(null);
  };

  const updateLine = (uid: string, patch: Partial<ScannedLine>) => {
    setLines((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, ...patch } : l))
    );
  };

  const removeLine = (uid: string) => {
    setLines((prev) => prev.filter((l) => l.uid !== uid));
  };

  const resolvedTotal = lines.reduce((sum, line) => {
    const med = medicines.find((m) => m.id === line.matchedMedicineId);
    const unitPrice = med ? med.sellingPrice : line.manualPrice;
    return sum + unitPrice * line.quantity;
  }, 0);

  const validCartItems: CartSaleItem[] = lines
    .map((line) => {
      const med = medicines.find((m) => m.id === line.matchedMedicineId);
      if (!med) return null;
      return {
        medicineId: med.id,
        medicineName: med.name,
        quantity: Math.min(Math.max(1, line.quantity), Math.max(1, med.quantity)),
        unitPrice: med.sellingPrice,
      };
    })
    .filter((x): x is CartSaleItem => x !== null);

  const handleSendToCart = () => {
    if (validCartItems.length === 0) return;
    onAddToCart(validCartItems);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl overflow-hidden my-auto shadow-2xl">
        <div className="px-5 py-4 bg-chrome text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Camera className="w-5 h-5 text-[#FACC15]" />
            <span>📸 Scanner Ordonnance IA</span>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {!previewUrl && !cameraActive && (
            <div className="bg-subtle border-2 border-dashed border-[#0E7A4D]/50 rounded-2xl p-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-brand-soft border border-emerald-brand-border flex items-center justify-center mx-auto">
                <Camera className="w-8 h-8 text-[#0E7A4D] dark:text-[#6EE7B7]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-title">
                  Prenez en photo l’ordonnance du docteur
                </h3>
                <p className="text-xs sm:text-sm text-muted mt-1">
                  L’IA lit automatiquement les médicaments (même manuscrits),
                  calcule les prix en FCFA et les prépare pour la Vente Rapide.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={startLiveCamera}
                  className="emerald-btn px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Ouvrir la caméra
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="gold-btn px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Photo / Galerie téléphone
                </button>
              </div>

              {cameraError && (
                <p className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                  {cameraError}
                </p>
              )}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {cameraActive && (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-black border border-line aspect-[4/3]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="w-1/3 py-3 px-4 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-subtle cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={captureFromLiveCamera}
                  className="w-2/3 py-3 px-4 rounded-xl gold-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Prendre la photo et lire
                </button>
              </div>
            </div>
          )}

          {previewUrl && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-subtle border border-line rounded-xl p-3">
                <div className="flex items-center gap-3">
                  <img
                    src={previewUrl}
                    alt="Aperçu ordonnance"
                    className="w-16 h-16 rounded-lg object-cover border border-line shrink-0"
                  />
                  <div>
                    <div className="text-sm font-bold text-title">
                      Photo de l’ordonnance
                    </div>
                    <div className="text-xs text-muted">
                      {analyzing
                        ? 'Analyse IA en cours...'
                        : apiError
                          ? 'Photo à reprendre ou vérifier'
                          : `${lines.length} médicament(s) détecté(s)`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRetryPhoto}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold hover:bg-emerald-brand-soft cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Réessayer photo
                </button>
              </div>

              {analyzing && (
                <div className="py-10 text-center space-y-3">
                  <Loader2 className="w-9 h-9 text-[#0E7A4D] dark:text-[#6EE7B7] animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-title">
                    Lecture de l’ordonnance par l’IA...
                  </p>
                  <p className="text-xs text-muted">
                    Reconnaissance des noms de médicaments et des quantités.
                  </p>
                </div>
              )}

              {apiError && !analyzing && (
                <div className="p-4 rounded-xl bg-[#FDECEC] dark:bg-[#3A1414] border border-[#F5C2C0] dark:border-[#7F1D1D] text-[#B42318] dark:text-[#FCA5A5] text-sm space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Lecture impossible</span>
                  </div>
                  <p className="text-xs">{apiError}</p>
                </div>
              )}

              {!analyzing && lines.length > 0 && (
                <div className="space-y-3">
                  {doctorNote && (
                    <div className="p-3 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border text-xs text-[#0E7A4D] dark:text-[#6EE7B7] font-semibold">
                      Note du médecin lue : {doctorNote}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {lines.map((line) => {
                      const matchedMed = medicines.find(
                        (m) => m.id === line.matchedMedicineId
                      );
                      const unitPrice = matchedMed
                        ? matchedMed.sellingPrice
                        : line.manualPrice;
                      const lineTotal = unitPrice * line.quantity;

                      return (
                        <div
                          key={line.uid}
                          className={`rounded-xl border p-3.5 space-y-2.5 ${
                            line.uncertain || !matchedMed
                              ? 'bg-[#FEF3C7]/40 dark:bg-[#3D2C13]/50 border-[#F59E0B]'
                              : 'bg-card border-line'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {line.uncertain ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F59E0B] text-white text-xs font-extrabold">
                                    ? À vérifier
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-brand-soft text-[#0E7A4D] dark:text-[#6EE7B7] text-xs font-bold">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Lu
                                  </span>
                                )}
                                <input
                                  type="text"
                                  value={line.detectedName}
                                  onChange={(e) =>
                                    updateLine(line.uid, {
                                      detectedName: e.target.value,
                                      uncertain: e.target.value.includes('?'),
                                    })
                                  }
                                  aria-label="Nom détecté sur l'ordonnance"
                                  className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg border border-line text-sm font-bold text-title"
                                />
                              </div>
                              {line.note && (
                                <p className="text-xs text-muted">
                                  Posologie : {line.note}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => removeLine(line.uid)}
                              aria-label="Retirer ce médicament"
                              className="p-1.5 rounded-lg text-muted hover:text-[#B42318] hover:bg-subtle cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                            <div className="sm:col-span-7">
                              <label className="block text-[11px] font-semibold text-muted mb-1">
                                Correspondance en stock (corriger si « ? »)
                              </label>
                              <select
                                value={line.matchedMedicineId}
                                onChange={(e) => {
                                  const med = medicines.find(
                                    (m) => m.id === e.target.value
                                  );
                                  updateLine(line.uid, {
                                    matchedMedicineId: e.target.value,
                                    uncertain: !e.target.value,
                                    manualPrice: med
                                      ? med.sellingPrice
                                      : line.manualPrice,
                                  });
                                }}
                                className="w-full px-3 py-2 rounded-lg border border-line text-xs font-semibold"
                              >
                                <option value="">
                                  -- Choisir le médicament en stock --
                                </option>
                                {selectablePool.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} — {formatFCFA(m.sellingPrice)} (Stock:{' '}
                                    {m.quantity})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-muted mb-1">
                                Qté
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={matchedMed ? Math.max(1, matchedMed.quantity) : 99}
                                value={line.quantity}
                                onChange={(e) =>
                                  updateLine(line.uid, {
                                    quantity: Math.max(
                                      1,
                                      Math.floor(Number(e.target.value) || 1)
                                    ),
                                  })
                                }
                                className="w-full px-2.5 py-2 rounded-lg border border-line text-xs font-mono font-bold text-center"
                              />
                            </div>

                            <div className="sm:col-span-3 text-right">
                              <div className="text-[11px] text-muted">
                                Prix ({formatFCFA(unitPrice)} / u.)
                              </div>
                              <div className="font-mono tabular-nums text-sm font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                                {formatFCFA(lineTotal)}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-subtle border border-line rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-muted">
                        Prix total estimé de l’ordonnance
                      </div>
                      <div className="font-mono tabular-nums text-2xl font-bold text-title">
                        {formatFCFA(resolvedTotal)}
                      </div>
                      {validCartItems.length < lines.length && (
                        <p className="text-[11px] text-[#B54708] dark:text-[#FCD34D] mt-0.5">
                          Sélectionnez un médicament du stock pour les lignes avec « ? » avant d’ajouter au panier.
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={validCartItems.length === 0}
                      onClick={handleSendToCart}
                      className="gold-btn px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Ajouter au panier ({validCartItems.length})
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
