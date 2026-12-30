import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Clé API GEMINI_API_KEY manquante côté serveur. Vérifiez votre configuration.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.post('/api/scan-prescription', async (req, res) => {
  try {
    const { imageBase64, mimeType, catalogNames } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      catalogNames?: string[];
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Aucune image d’ordonnance fournie.' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const safeMimeType =
      mimeType && /^image\/(png|jpeg|jpg|webp|heic|heif)$/i.test(mimeType)
        ? mimeType === 'image/jpg'
          ? 'image/jpeg'
          : mimeType
        : 'image/jpeg';

    const catalogHint =
      Array.isArray(catalogNames) && catalogNames.length > 0
        ? `Catalogue de médicaments disponibles en pharmacie : ${catalogNames.join(', ')}.`
        : '';

    const prompt = `Tu es un assistant pharmacien expert au Congo-Brazzaville. Analyse cette photo d'ordonnance médicale (même manuscrite ou difficile à lire).
Extrais chaque médicament prescrit avec :
- name : le nom du médicament (en français, avec dosage si lisible). Si le mot est illisible ou incertain, mets "?" au début ou indique ta meilleure lecture suivie de " ?".
- matchedCatalogName : si cela correspond à un médicament du catalogue fourni ci-dessous, indique le nom EXACT du catalogue, sinon "".
- quantity : le nombre de boîtes ou flacons à délivrer (entier >= 1, par défaut 1 si non précisé).
- uncertain : true si l'écriture est floue, douteuse ou partiellement illisible, false si la lecture est sûre.
- note : courte posologie ou remarque lue sur l'ordonnance (en français, ou "").

${catalogHint}
Réponds uniquement avec le JSON structuré demandé.`;

    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          mime_type: safeMimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  matchedCatalogName: { type: 'string' },
                  quantity: { type: 'integer' },
                  uncertain: { type: 'boolean' },
                  note: { type: 'string' },
                },
                required: ['name', 'matchedCatalogName', 'quantity', 'uncertain', 'note'],
              },
            },
            doctorNote: { type: 'string' },
          },
          required: ['items', 'doctorNote'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: "L'IA n'a pas renvoyé de lecture exploitable. Réessayez avec une photo plus nette.",
      });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      items?: Array<{
        name: string;
        matchedCatalogName?: string;
        quantity?: number;
        uncertain?: boolean;
        note?: string;
      }>;
      doctorNote?: string;
    };

    res.json({
      items: Array.isArray(parsed.items) ? parsed.items : [],
      doctorNote: parsed.doctorNote || '',
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Erreur lors de la lecture de l’ordonnance.';
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    console.error('Erreur /api/scan-prescription:', err);
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: message,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PharmaPro Congo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
