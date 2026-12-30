import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Baby,
  Bike,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Coins,
  Download,
  Gift,
  Home,
  MessageCircle,
  Pause,
  Play,
  Settings,
  Siren,
  Stethoscope,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { LOGO_URL, PharmacySize, PHARMAPRO_PLANS, TopView } from '../types';
import { formatFCFA } from '../lib/format';
import { GeneratedVideo, generatePromoVideo, triggerDownload } from '../lib/videoGenerator';
import { ThemeMode, ThemeToggle } from './ThemeToggle';
import { PWAInstallButton } from './PWAInstallButton';
import { CongoFlag } from './CongoFlag';

interface LandingViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (view: TopView) => void;
  onOpenSubscribe: (size?: PharmacySize) => void;
  onOpenScanPrescription: () => void;
  onOpenDeliveryOrder: () => void;
  onOpenOnDutyPharmacies: () => void;
  onOpenHealthBook: () => void;
  onOpenReferral: () => void;
  onOpenAppointment: () => void;
  onOpenBabySpace: () => void;
  onOpenTontine: () => void;
  onOpenWhatsAppReminders: () => void;
}

export function LandingView({
  theme,
  onToggleTheme,
  onNavigate,
  onOpenSubscribe,
  onOpenScanPrescription,
  onOpenDeliveryOrder,
  onOpenOnDutyPharmacies,
  onOpenHealthBook,
  onOpenReferral,
  onOpenAppointment,
  onOpenBabySpace,
  onOpenTontine,
  onOpenWhatsAppReminders,
}: LandingViewProps) {
  const [videoGenerating, setVideoGenerating] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedVideo | null>(null);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const promoVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPromoPlaying, setIsPromoPlaying] = useState(false);

  const handleTogglePromoVideo = () => {
    const video = promoVideoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.muted = false;
      video.volume = 1;
      void video.play();
    } else {
      video.pause();
    }
  };

  const handleDownloadVideo = async () => {
    setVideoError(null);
    setVideoGenerating(true);
    setVideoProgress(0);
    try {
      const video = await generatePromoVideo((pct) => setVideoProgress(pct));
      setGeneratedVideo(video);
      triggerDownload(video.url, video.filename);
    } catch {
      setVideoError(
        'Votre navigateur ne permet pas la génération vidéo directe. Veuillez réessayer sur Chrome ou Edge.'
      );
    } finally {
      setVideoGenerating(false);
    }
  };

  const scrollToTarifs = () => {
    const el = document.getElementById('tarifs');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative min-h-screen bg-page text-body">
      {/* Une seule barre fixe en haut : Maison | PharmaPro Congo ▾ | Paramètres + Clair/Sombre */}
      <header className="sticky top-0 z-30 bg-chrome text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 h-14 flex items-center justify-between sm:grid sm:grid-cols-[1fr_auto_1fr] gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setNavMenuOpen(false);
              onNavigate('accueil');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Accueil"
            title="Accueil"
            className="sm:justify-self-start w-9 h-9 sm:w-10 sm:h-10 rounded-lg inline-flex items-center justify-center text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            <Home className="w-5 h-5" />
          </button>

          <div className="relative flex items-center justify-center min-w-0">
            <button
              type="button"
              onClick={() => setNavMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-sm sm:text-base font-display font-bold tracking-tight text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>PharmaPro Congo</span>
              <CongoFlag className="w-5 h-3.5" />
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  navMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {navMenuOpen && (
              <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-52 bg-card border border-line rounded-xl shadow-lg py-1.5 z-40 text-sm text-body">
                <a
                  href="#fonctionnalites"
                  onClick={() => setNavMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-subtle font-medium"
                >
                  Fonctionnalités
                </a>
                <a
                  href="#comment-ca-marche"
                  onClick={() => setNavMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-subtle font-medium"
                >
                  Comment ça se passe ?
                </a>
                <a
                  href="#tarifs"
                  onClick={() => setNavMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-subtle font-medium"
                >
                  Tarifs (FCFA)
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setNavMenuOpen(false);
                    onNavigate('pharmapro');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-subtle font-semibold text-[#0E7A4D] dark:text-[#6EE7B7] cursor-pointer"
                >
                  Ouvrir l’espace Pharmacie
                </button>
              </div>
            )}
          </div>

          <div className="sm:justify-self-end flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNavMenuOpen(false);
                onNavigate('pharmapro');
              }}
              aria-label="Paramètres"
              title="Paramètres et espace Pharmacie"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg inline-flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* Hero Section centré : Grand logo 200x200 en haut, textes en dessous, boutons en bas */}
      <section className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-10 sm:pb-14">
        <div className="flex flex-col items-center text-center">
          {/* Gros bouton rouge clignotant : Pharmacie de Garde en direct */}
          <button
            type="button"
            onClick={onOpenOnDutyPharmacies}
            className="mb-4 w-full max-w-2xl px-5 py-3.5 rounded-2xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-extrabold text-sm sm:text-base shadow-[0_8px_24px_rgba(220,38,38,0.45)] border-2 border-[#FCA5A5] animate-pulse inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
          >
            <Siren className="w-5 h-5 shrink-0" />
            <span>🚨 Pharmacie de Garde Aujourd’hui</span>
          </button>

          {/* Alerte Épidémie / Santé Publique */}
          <div className="mb-6 w-full max-w-2xl p-4 rounded-2xl bg-[#FEF3C7] dark:bg-[#3D2C13] border border-[#F59E0B] text-[#92400E] dark:text-[#FCD34D] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 text-center">
            <span>⚠️ Alerte Santé Publique (Congo) : Saison des pluies - Renforcez vos stocks d’antipaludiques (Artéméther) et de moustiquaires traitées.</span>
          </div>

          {/* Grand logo PharmaPro officiel 200x200 avec drapeau du Congo bien visible */}
          <div className="relative z-10 inline-flex items-center justify-center">
            <div className="w-[200px] h-[200px] rounded-3xl bg-white border-2 border-[#D4AF37]/70 shadow-[0_14px_34px_rgba(14,122,77,0.18)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] p-2 flex items-center justify-center">
              <img
                src={LOGO_URL}
                alt="Logo officiel PharmaPro Congo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-2xl"
              />
            </div>
            <span className="absolute -top-2 -right-3 bg-white dark:bg-[#13261D] p-1.5 rounded-xl border border-[#D4AF37]/70 shadow-md inline-flex items-center justify-center">
              <CongoFlag className="w-8 h-[22px] rounded-[3px]" />
            </span>
          </div>
          <p className="mt-3 text-sm sm:text-base font-extrabold tracking-[0.26em] uppercase text-[#0E7A4D] dark:text-[#6EE7B7] inline-flex items-center justify-center gap-2">
            <span>PHARMAPRO CONGO</span>
            <CongoFlag className="w-6 h-4 rounded-[2px]" />
          </p>

          {/* Textes centrés sous le grand logo */}
          <p className="mt-4 text-sm sm:text-base font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
            Pharmacies et dépôts pharmaceutiques au Congo
          </p>
          <h1
            className="mt-2 font-display font-extrabold text-title tracking-tight leading-[1.08] max-w-3xl"
            style={{
              fontSize: 'clamp(2.25rem, 5vw, 3.75rem)',
              textWrap: 'balance',
            }}
          >
            Gère ta pharmacie autrement
          </h1>
          <p className="mt-4 text-base sm:text-xl text-muted leading-relaxed max-w-2xl">
            Suivez vos stocks, vos ventes et vos dates de péremption en temps
            réel. Plus jamais de médicament périmé.
          </p>

          {/* Raccourci rapide vers la section Tarifs */}
          <button
            type="button"
            onClick={scrollToTarifs}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-transparent border border-[#D4AF37] text-[#9A7409] dark:text-[#FACC15] hover:bg-[#D4AF37]/10 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <Tag className="w-4 h-4 shrink-0" />
            <span>Voir les tarifs d’abonnement</span>
            <ArrowDown className="w-4 h-4 shrink-0" />
          </button>

          {/* Grand cadre vidéo de présentation PharmaPro */}
          <div className="mt-7 w-full max-w-3xl bg-card border-2 border-[#D4AF37]/80 rounded-2xl p-3 sm:p-4 shadow-[0_14px_34px_rgba(14,122,77,0.16)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="text-xs sm:text-sm font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                🎬 Découvrez PharmaPro en vidéo
              </p>
              {isPromoPlaying && (
                <button
                  type="button"
                  onClick={handleTogglePromoVideo}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0E7A4D] text-white text-xs font-bold hover:bg-[#085435] transition-colors cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
              )}
            </div>

            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-[#0E7A4D]/40">
              <video
                ref={promoVideoRef}
                src="/assets/aistudio/lv_0_20261231002145_413e3d20.mp4"
                playsInline
                preload="metadata"
                controls={isPromoPlaying}
                onPlay={() => setIsPromoPlaying(true)}
                onPause={() => setIsPromoPlaying(false)}
                onEnded={() => setIsPromoPlaying(false)}
                className="w-full h-full object-contain"
              />

              {!isPromoPlaying && (
                <button
                  type="button"
                  onClick={handleTogglePromoVideo}
                  aria-label="Lancer la vidéo de présentation PharmaPro"
                  className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/15 transition-colors cursor-pointer group"
                >
                  <span className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white border-4 border-[#D4AF37] shadow-[0_8px_28px_rgba(212,175,55,0.55)] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Play className="w-9 h-9 sm:w-11 sm:h-11 text-[#D4AF37] fill-[#D4AF37] ml-1" />
                  </span>
                </button>
              )}
            </div>

            <p className="text-xs sm:text-sm font-semibold text-muted text-center pt-0.5">
              Vente en 2 clics - Clients + Fidélité - Abonnement Tension
            </p>
          </div>

          {/* Boutons centrés sous les textes */}
          <div className="mt-7 w-full max-w-md flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onOpenSubscribe('petite')}
              className="w-full gold-btn btn-focus px-6 py-3.5 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              Faire une demande d’abonnement
              <ArrowRight className="w-4 h-4" />
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={handleDownloadVideo}
              disabled={videoGenerating}
              className="w-full px-6 py-3.5 rounded-xl border border-[#0E7A4D] dark:border-[#6EE7B7] text-[#0E7A4D] dark:text-[#6EE7B7] font-semibold text-base hover:bg-emerald-brand-soft transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {videoGenerating
                ? `Création vidéo (${videoProgress}%)`
                : 'Télécharger la vidéo (MP4)'}
            </button>

            <button
              type="button"
              onClick={onOpenScanPrescription}
              className="w-full gold-btn btn-focus px-6 py-4 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-md"
            >
              <Camera className="w-5 h-5" />
              <span>📸 Scanner Ordonnance</span>
            </button>

            <button
              type="button"
              onClick={onOpenDeliveryOrder}
              className="w-full px-6 py-3.5 rounded-xl bg-card border-2 border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] font-bold text-base hover:bg-emerald-brand-soft transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-sm"
            >
              <Bike className="w-5 h-5" />
              <span>🛵 Commander + Livraison 30 min</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pharmapro')}
              className="w-full emerald-btn btn-focus px-8 py-3.5 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-md"
            >
              Ouvrir l’espace Pharmacie
              <ArrowRight className="w-5 h-5" />
            </button>

            {videoError && (
              <p className="text-sm text-[#B42318] dark:text-[#FCA5A5]">
                {videoError}
              </p>
            )}
          </div>

          {/* 6 Services Santé & Famille Congo en accès direct */}
          <div className="mt-7 w-full max-w-3xl space-y-4 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Espace Bébé & Maman en rose clair */}
              <div className="rounded-2xl p-4 sm:p-5 bg-[#FDF2F8] dark:bg-[#3A1629] border-2 border-[#F9A8D4] dark:border-[#9D174D] flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D] dark:text-[#F9A8D4]">
                    🧒 PharmaPro Enfant / Bébé
                  </div>
                  <h3 className="text-base font-bold text-[#831843] dark:text-[#FCE7F3]">
                    Espace Bébé & Maman
                  </h3>
                  <p className="text-xs text-[#9D174D] dark:text-[#FBCFE8]">
                    Bébé 6 mois : commence la bouillie, voici nos conseils + Pack Bébé du mois à 18.500 FCFA.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenBabySpace}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Baby className="w-4 h-4 shrink-0" />
                  <span>🧒 Espace Bébé</span>
                </button>
              </div>

              {/* Parrainage - Gagne des points */}
              <div className="rounded-2xl p-4 sm:p-5 bg-card border-2 border-[#D4AF37] flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#9A7409] dark:text-[#FACC15]">
                    🎁 Parrainage Fidélité
                  </div>
                  <h3 className="text-base font-bold text-title">
                    Parraine un ami, gagne 500 points !
                  </h3>
                  <p className="text-xs text-muted font-mono truncate">
                    pharmapro.cg/parrain/Marie123
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenReferral}
                  className="w-full gold-btn btn-focus px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>🎁 Parrainage (+500 pts)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={onOpenAppointment}
                className="px-3 py-3 rounded-xl bg-card border-2 border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>📅 Rendez-vous</span>
              </button>

              <button
                type="button"
                onClick={onOpenHealthBook}
                className="px-3 py-3 rounded-xl bg-card border-2 border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center"
              >
                <Stethoscope className="w-4 h-4 shrink-0" />
                <span>🩺 Carnet Santé</span>
              </button>

              <button
                type="button"
                onClick={onOpenTontine}
                className="px-3 py-3 rounded-xl bg-card border-2 border-[#D4AF37] text-[#9A7409] dark:text-[#FACC15] hover:bg-[#D4AF37]/10 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center"
              >
                <Coins className="w-4 h-4 shrink-0" />
                <span>💰 Tontine Santé</span>
              </button>

              <button
                type="button"
                onClick={onOpenWhatsAppReminders}
                className="px-3 py-3 rounded-xl bg-card border-2 border-[#0E7A4D] text-[#0E7A4D] dark:text-[#6EE7B7] hover:bg-emerald-brand-soft text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>💬 Rappels WhatsApp</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-line py-6">
          <div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
              14 jours
            </div>
            <div className="text-sm text-muted mt-0.5">
              Essai gratuit après installation
            </div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
              4 niveaux
            </div>
            <div className="text-sm text-muted mt-0.5">
              Alertes péremption automatiques
            </div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
              100% FCFA
            </div>
            <div className="text-sm text-muted mt-0.5">
              Prix clairs pour chaque pharmacie
            </div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
              Mobile Money
            </div>
            <div className="text-sm text-muted mt-0.5">
              Espèces, MTN MoMo, Airtel Money
            </div>
          </div>
        </div>
      </section>

      {/* Fonctionnalités essentielles */}
      <section
        id="fonctionnalites"
        className="relative z-10 bg-subtle/80 border-y border-line py-14 sm:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-title tracking-tight">
              Tout le nécessaire pour votre officine
            </h2>
            <p className="text-muted mt-2">
              Conçu pour être simple et parfaitement lisible sur téléphone comme
              sur ordinateur pour gérer vos médicaments au quotidien.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 bg-card border border-line rounded-2xl p-6">
              <div className="font-mono text-xs text-[#D4AF37] font-semibold mb-2">
                01. Gestion des stocks
              </div>
              <h3 className="text-xl font-bold text-title mb-2">
                Bénéfice automatique et alerte stock faible
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                Enregistrez chaque médicament avec sa catégorie, sa quantité, son
                prix d’achat, son prix de vente, son fournisseur et sa date
                d’expiration. Dès que la quantité passe sous 10 boîtes, une alerte
                rouge « Stock faible - Commander » s’affiche.
              </p>
            </div>

            <div className="md:col-span-5 bg-card border border-line rounded-2xl p-6">
              <div className="font-mono text-xs text-[#D4AF37] font-semibold mb-2">
                02. Alertes péremption
              </div>
              <h3 className="text-xl font-bold text-title mb-3">
                Classement visuel par urgence
              </h3>
              <ul className="space-y-1.5 text-sm">
                <li className="text-[#0E7A4D] dark:text-[#6EE7B7] font-medium">
                  Vert (&gt; 90 jours) · OK
                </li>
                <li className="text-[#B54708] dark:text-[#FCD34D] font-medium">
                  Orange (30 à 90 jours) · Attention, expire bientôt
                </li>
                <li className="text-[#B42318] dark:text-[#FCA5A5] font-medium">
                  Rouge (&lt; 30 jours) · URGENT - Vendre vite ou retourner
                </li>
                <li className="text-body font-medium">
                  Noir / Gris (dépassé) · PÉRIMÉ - Ne pas vendre
                </li>
              </ul>
            </div>

            <div className="md:col-span-5 bg-card border border-line rounded-2xl p-6">
              <div className="font-mono text-xs text-[#D4AF37] font-semibold mb-2">
                03. Ventes quotidiennes
              </div>
              <h3 className="text-xl font-bold text-title mb-2">
                Caisse rapide et stock mis à jour
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                Choisissez le médicament, indiquez la quantité : le prix total en
                FCFA est calculé instantanément et le stock diminue automatiquement.
                Consultez l’historique du jour, de la semaine et du mois.
              </p>
            </div>

            <div className="md:col-span-7 bg-card border border-line rounded-2xl p-6">
              <div className="font-mono text-xs text-[#D4AF37] font-semibold mb-2">
                04. Tableau de bord pharmacie
              </div>
              <h3 className="text-xl font-bold text-title mb-2">
                Vos chiffres essentiels en un coup d’œil
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                Visualisez instantanément le total de médicaments en stock, la
                valeur totale du stock en FCFA, le total des ventes du jour et le
                nombre de médicaments qui expirent dans moins de 30 jours.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section Comment ça se passe ? — 3 étapes */}
      <section
        id="comment-ca-marche"
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-14 sm:pt-16 pb-2"
      >
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-title tracking-tight">
            Comment ça se passe ?
          </h2>
          <p className="text-muted mt-2">
            3 étapes simples pour démarrer sereinement avec toute votre équipe.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-card border border-line rounded-2xl p-6 space-y-2">
            <div className="font-mono text-xs font-bold text-[#D4AF37]">
              Étape 1
            </div>
            <h3 className="text-lg font-bold text-title">
              Tu fais une demande d’abonnement
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Remplis le formulaire avec les coordonnées de ta pharmacie et ton
              numéro WhatsApp.
            </p>
          </div>

          <div className="bg-emerald-brand-soft border border-[#0E7A4D] rounded-2xl p-6 space-y-2">
            <div className="font-mono text-xs font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
              Étape 2
            </div>
            <h3 className="text-lg font-bold text-title">
              On t’installe + on te met en service + on te forme
            </h3>
            <p className="text-sm text-body leading-relaxed">
              Tout est inclus dans les frais d’installation (50.000 FCFA Petite
              / Dépôt ou 75.000 FCFA Grande pharmacie).
            </p>
          </div>

          <div className="bg-card border border-line rounded-2xl p-6 space-y-2">
            <div className="font-mono text-xs font-bold text-[#D4AF37]">
              Étape 3
            </div>
            <h3 className="text-lg font-bold text-title">
              14 jours d’essai gratuit
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              Tu profites de 14 jours d’essai gratuit, puis tu paies ton
              abonnement mensuel 15.000 / 35.000 / 120.000 FCFA.
            </p>
          </div>
        </div>
      </section>

      {/* Section Prix — UNIQUEMENT PharmaPro Congo */}
      <section
        id="tarifs"
        className="relative z-10 scroll-mt-16 max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20"
      >
        <div className="max-w-3xl mb-10">
          <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-title tracking-tight">
            Nos Tarifs - PharmaPro Congo
          </h2>
          <p className="text-muted mt-2 leading-relaxed">
            Les frais d’installation comprennent : Installation + Mise en service
            + Formation incluse. Essai gratuit de 14 jours après validation du
            paiement d’installation.
          </p>
        </div>

        <div className="mb-10">
          <h3 className="text-lg font-bold text-title mb-4">
            01. Installation (une fois, à payer avant de commencer)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-card border border-line rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="text-base font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                  Petite pharmacie / Dépôt
                </div>
                <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-title">
                  50.000 FCFA
                </div>
                <p className="text-sm text-muted mt-2">
                  Installation une fois, à payer avant de commencer.
                </p>
                <div className="mt-4 rounded-xl bg-subtle border border-line p-4 text-xs sm:text-sm space-y-2">
                  <div className="font-bold text-title">
                    Inclus dans les 50.000 FCFA :
                  </div>
                  <ul className="space-y-1.5 text-body">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>Installation de l’application</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>
                        Mise en service (création du compte + premiers médicaments)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>
                        Formation du propriétaire + gérant + vendeur (1 à 2 heures)
                        pour utiliser Vente, Stock, Péremption
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>
                        Assistance gratuite pendant les 14 jours d’essai
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
              <button
                onClick={() => onOpenSubscribe('petite')}
                className="gold-btn btn-focus py-3 px-5 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                Faire une demande d’abonnement
              </button>
            </div>

            <div className="bg-card border-2 border-[#0E7A4D] rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="text-base font-bold text-[#0E7A4D] dark:text-[#6EE7B7]">
                  Grande pharmacie
                </div>
                <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-title">
                  75.000 FCFA
                </div>
                <p className="text-sm text-muted mt-2">
                  Installation une fois, à payer avant de commencer.
                </p>
                <div className="mt-4 rounded-xl bg-emerald-brand-soft border border-emerald-brand-border p-4 text-xs sm:text-sm space-y-2">
                  <div className="font-bold text-title">
                    Inclus dans les 75.000 FCFA :
                  </div>
                  <ul className="space-y-1.5 text-body">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>Installation de l’application</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>
                        Mise en service (création du compte + tout le stock)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>
                        Formation du propriétaire + gérant + tous les vendeurs (2 à
                        3 heures)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>
                        Assistance gratuite pendant les 14 jours d’essai
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
              <button
                onClick={() => onOpenSubscribe('grande')}
                className="gold-btn btn-focus py-3 px-5 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                Faire une demande d’abonnement
              </button>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-title mb-4">
            02. Abonnement après les 14 jours d’essai
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PHARMAPRO_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 border flex flex-col justify-between gap-5 ${
                  plan.id === 'annuel'
                    ? 'bg-emerald-brand-soft border-[#0E7A4D]'
                    : 'bg-card border-line'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-[#0E7A4D] dark:text-[#6EE7B7]">
                    Abonnement {plan.label} ({plan.typeName})
                  </div>
                  <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-title">
                    {formatFCFA(plan.price)}
                  </div>
                  <div className="text-sm text-muted mt-1">
                    / {plan.label}
                    {plan.regularPrice ? (
                      <>
                        {' '}
                        (au lieu de{' '}
                        <span className="line-through font-mono tabular-nums">
                          {formatFCFA(plan.regularPrice)}
                        </span>
                        )
                      </>
                    ) : null}
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-muted">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0" />
                      Stocks, ventes et alertes péremption
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#0E7A4D] dark:text-[#6EE7B7] shrink-0" />
                      Activation immédiate pour {plan.durationDays} jours
                    </li>
                  </ul>
                </div>
                <button
                  onClick={() => onOpenSubscribe('petite')}
                  className={`${
                    plan.id === 'mensuel'
                      ? 'gold-btn'
                      : plan.id === 'trimestriel'
                        ? 'navy-btn'
                        : 'emerald-btn'
                  } btn-focus py-3 px-4 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap`}
                >
                  Faire une demande d’abonnement
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pied de page avec navigation Accueil | Tarifs | Pharmacie + lien discret Admin */}
      <footer className="relative z-10 border-t border-line bg-subtle/85 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col items-center gap-4 text-sm">
          <nav
            aria-label="Navigation du bas"
            className="flex flex-wrap items-center justify-center gap-2 sm:gap-4"
          >
            <button
              type="button"
              onClick={() => {
                onNavigate('accueil');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-card text-title hover:border-[#0E7A4D] hover:text-[#0E7A4D] dark:hover:text-[#6EE7B7] font-semibold transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Accueil</span>
            </button>
            <button
              type="button"
              onClick={scrollToTarifs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4AF37] bg-card text-[#9A7409] dark:text-[#FACC15] hover:bg-[#D4AF37]/10 font-bold transition-colors cursor-pointer"
            >
              <Tag className="w-4 h-4 shrink-0" />
              <span>Tarifs</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pharmapro')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-card text-title hover:border-[#0E7A4D] hover:text-[#0E7A4D] dark:hover:text-[#6EE7B7] font-semibold transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>Pharmacie</span>
            </button>
          </nav>

          <p className="text-xs text-muted text-center inline-flex flex-wrap items-center justify-center gap-1.5">
            <CongoFlag className="w-5 h-3.5" />
            <span>Fait au Congo, pour les pharmacies du Congo</span>
            <span>·</span>
            <span className="font-display font-bold text-title">
              PharmaPro Congo
            </span>
            <span>· Paiements : Espèces, MTN MoMo, Airtel Money</span>
          </p>

          <button
            type="button"
            onClick={() => onNavigate('superadmin')}
            className="text-[10px] leading-none text-[#A3AEA8] dark:text-[#4F665B] hover:text-muted transition-colors cursor-pointer select-none pt-1"
          >
            Admin
          </button>
        </div>
      </footer>

      {generatedVideo && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-card text-body rounded-2xl border border-line w-full max-w-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-bold text-title">
                <Play className="w-4 h-4" />
                Vidéo promotionnelle prête
              </div>
              <button
                onClick={() => {
                  URL.revokeObjectURL(generatedVideo.url);
                  setGeneratedVideo(null);
                }}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-muted hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <video
                src={generatedVideo.url}
                controls
                autoPlay
                className="w-full rounded-xl border border-line bg-black"
              />
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-sm text-muted">
                  Le téléchargement de{' '}
                  <strong className="text-title">{generatedVideo.filename}</strong> a
                  démarré.
                </span>
                <button
                  onClick={() =>
                    triggerDownload(generatedVideo.url, generatedVideo.filename)
                  }
                  className="gold-btn px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Télécharger encore
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
