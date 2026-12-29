import { LOGO_URL } from '../types';

export interface GeneratedVideo {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickSupportedMime(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'mp4' },
    { mimeType: 'video/webm', ext: 'mp4' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/mp4', ext: 'mp4' };
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'mp4' };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generatePromoVideo(
  onProgress?: (pct: number) => void
): Promise<GeneratedVideo> {
  const width = 1280;
  const height = 720;
  const durationMs = 6000;
  const fps = 30;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas indisponible');
  }

  const logoImg = await loadImage(LOGO_URL);
  const { mimeType, ext } = pickSupportedMime();

  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
    videoBitsPerSecond: 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const renderFrame = (t: number) => {
    // Fond vert émeraude foncé -> blanc épuré selon la scène
    ctx.clearRect(0, 0, width, height);

    if (t < 0.34) {
      // Scène 1 : Logo & Slogan sur blanc propre
      const p = Math.min(1, t / 0.14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      // Bande supérieure émeraude
      ctx.fillStyle = '#0E7A4D';
      ctx.fillRect(0, 0, width, 16);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(0, 16, width, 4);

      if (logoImg) {
        const size = 280;
        const x = width / 2 - size / 2;
        const y = 110 + (1 - p) * 28;
        ctx.save();
        ctx.globalAlpha = p;
        drawRoundedRect(ctx, x - 16, y - 16, size + 32, size + 32, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#E2E8E5';
        ctx.stroke();
        ctx.drawImage(logoImg, x, y, size, size);
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = '#0E7A4D';
      ctx.font = 'bold 54px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Gère ta pharmacie autrement', width / 2, 505);

      ctx.fillStyle = '#4C6358';
      ctx.font = '500 26px "DM Sans", Arial, sans-serif';
      ctx.fillText(
        'Suivez vos stocks, vos ventes et vos dates de péremption en temps réel.',
        width / 2,
        560
      );
      ctx.fillStyle = '#0E7A4D';
      ctx.font = '600 26px "DM Sans", Arial, sans-serif';
      ctx.fillText('Plus jamais de médicament périmé.', width / 2, 602);
      ctx.restore();
    } else if (t < 0.68) {
      // Scène 2 : Les 3 piliers sur fond émeraude profond
      const local = (t - 0.34) / 0.34;
      const p = Math.min(1, local / 0.2);

      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#0E7A4D');
      grad.addColorStop(1, '#085435');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(88, 92, 64, 5);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 44px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Conçu pour les pharmacies du Congo', 88, 155);

      const cards = [
        {
          num: '01',
          title: 'Gestion des stocks',
          line: 'Alerte stock faible (< 10) et calcul',
          line2: 'automatique du bénéfice en FCFA.',
        },
        {
          num: '02',
          title: 'Alertes péremption',
          line: 'Vert, Orange, Rouge et Périmé',
          line2: 'classés par ordre d’urgence.',
        },
        {
          num: '03',
          title: 'Ventes rapides',
          line: 'Prix total automatique et stock',
          line2: 'déduit après chaque vente.',
        },
      ];

      cards.forEach((c, idx) => {
        const cardW = 344;
        const cardH = 300;
        const x = 88 + idx * (cardW + 36);
        const y = 240 + (1 - Math.min(1, Math.max(0, p * 1.4 - idx * 0.2))) * 35;

        ctx.save();
        drawRoundedRect(ctx, x, y, cardW, cardH, 20);
        ctx.fillStyle = 'rgba(255,255,255,0.97)';
        ctx.fill();

        ctx.fillStyle = '#D4AF37';
        ctx.font = 'bold 28px "IBM Plex Mono", monospace';
        ctx.fillText(c.num, x + 32, y + 60);

        ctx.fillStyle = '#0E7A4D';
        ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(c.title, x + 32, y + 122);

        ctx.fillStyle = '#4C6358';
        ctx.font = '500 21px "DM Sans", Arial, sans-serif';
        ctx.fillText(c.line, x + 32, y + 178);
        ctx.fillText(c.line2, x + 32, y + 212);
        ctx.restore();
      });

      ctx.fillStyle = '#E6F3EC';
      ctx.font = '500 22px "DM Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Simple, rapide et parfaitement lisible sur téléphone.',
        width / 2,
        625
      );
    } else {
      // Scène 3 : Tarifs FCFA + Appel à l'action Or
      const local = (t - 0.68) / 0.32;
      const p = Math.min(1, local / 0.25);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#0E7A4D';
      ctx.fillRect(0, 0, width, 16);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#0E7A4D';
      ctx.font = 'bold 46px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Tarifs transparents en FCFA', width / 2, 118);

      ctx.fillStyle = '#4C6358';
      ctx.font = '500 24px "DM Sans", Arial, sans-serif';
      ctx.fillText(
        'Installation unique • Puis essai gratuit de 14 jours inclus',
        width / 2,
        164
      );

      // Deux blocs tarifaires
      ctx.save();
      ctx.globalAlpha = p;
      drawRoundedRect(ctx, 110, 218, 490, 250, 20);
      ctx.fillStyle = '#F7FAF8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#E2E8E5';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0E7A4D';
      ctx.font = 'bold 26px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Installation (une fois)', 148, 276);

      ctx.fillStyle = '#14261D';
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillText('Petite pharmacie : 50.000 FCFA', 148, 340);
      ctx.fillText('Grande pharmacie : 75.000 FCFA', 148, 392);

      drawRoundedRect(ctx, 680, 218, 490, 250, 20);
      ctx.fillStyle = '#F7FAF8';
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0E7A4D';
      ctx.font = 'bold 26px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Abonnement après essai', 718, 276);

      ctx.fillStyle = '#14261D';
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillText('1 mois  :  15.000 FCFA', 718, 330);
      ctx.fillText('3 mois  :  35.000 FCFA', 718, 378);
      ctx.fillText('1 an    : 120.000 FCFA', 718, 426);
      ctx.restore();

      // Bouton Or CTA
      drawRoundedRect(ctx, width / 2 - 210, 520, 420, 74, 14);
      ctx.fillStyle = '#D4AF37';
      ctx.fill();
      ctx.fillStyle = '#14261D';
      ctx.textAlign = 'center';
      ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('Faire une demande d’abonnement', width / 2, 567);

      ctx.fillStyle = '#4C6358';
      ctx.font = '500 20px "DM Sans", Arial, sans-serif';
      ctx.fillText(
        'Paiement : Espèces · MTN MoMo · Airtel Money — PharmaPro Congo',
        width / 2,
        646
      );
    }

    // Barre de progression fine en bas
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(0, height - 6, width * Math.min(1, t), 6);
  };

  return new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Échec de la génération vidéo'));
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType.split(';')[0] || 'video/mp4' });
      const url = URL.createObjectURL(blob);
      resolve({
        blob,
        url,
        filename: `PharmaPro-Congo-Presentation.${ext}`,
        mimeType: blob.type,
      });
    };

    recorder.start();
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      renderFrame(t);
      onProgress?.(Math.round(t * 100));
      if (elapsed < durationMs) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
      }
    };

    requestAnimationFrame(tick);
  });
}

export function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
