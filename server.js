import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '12mb' }));

app.use((req, res, next) => {
  if (req.path.endsWith('.js')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
});

app.post('/api/ai/generate-trailer', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.'
    });
  }

  const {
    title,
    category,
    speaker,
    minutes,
    durationSeconds,
    summary,
    outcomes,
    contentType,
    frames
  } = req.body || {};

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    return res.status(400).json({ error: 'Title is required to generate trailer highlights.' });
  }

  const totalSecs = Math.max(
    15,
    Math.min(
      36000,
      Math.round(Number(durationSeconds) || (Number(minutes) || 5) * 60)
    )
  );

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const parts = [
      {
        text: [
          'You are an expert video editor creating trailer highlights for an executive learning and cinema streaming platform.',
          `Title: ${cleanTitle}`,
          `Category / Series: ${String(category || 'Masterclass').trim()}`,
          `Format: ${contentType === 'series_episode' ? 'Series Episode' : 'Movie / Standalone Masterclass'}`,
          `Speaker / Director: ${String(speaker || 'Executive Faculty').trim()}`,
          `Total Video Duration in Seconds: ${totalSecs}`,
          summary ? `Summary: ${String(summary).trim()}` : '',
          Array.isArray(outcomes) && outcomes.length ? `Key Topics/Outcomes: ${outcomes.join(', ')}` : '',
          '',
          'Create:',
          '1. trailerTagline: A punchy 4-8 word trailer hook line.',
          '2. highlightBadge: A crisp 2-3 word badge label (e.g. "AI Highlight Cut", "Key Moment").',
          '3. teaserSummary: A compelling 1-2 sentence trailer teaser.',
          `4. clips: Exactly 3 distinct highlight segments within 0 to ${totalSecs} seconds, ordered sequentially. Each clip must have name (2-4 words like "Opening Hook", "Core Breakthrough", "Climax Takeaway"), startSec (integer), endSec (integer > startSec, ideally 5-25s long), and note (short 1-sentence reason why this segment hooks viewers).`
        ]
          .filter(Boolean)
          .join('\n')
      }
    ];

    if (Array.isArray(frames)) {
      for (const frame of frames.slice(0, 4)) {
        if (typeof frame === 'string' && frame.startsWith('data:image/')) {
          const comma = frame.indexOf(',');
          if (comma > 0) {
            const header = frame.slice(5, comma);
            const mimeType = header.split(';')[0] || 'image/jpeg';
            const data = frame.slice(comma + 1);
            if (data) {
              parts.push({ inlineData: { mimeType, data } });
            }
          }
        }
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: parts,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trailerTagline: { type: Type.STRING },
            highlightBadge: { type: Type.STRING },
            teaserSummary: { type: Type.STRING },
            clips: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  startSec: { type: Type.INTEGER },
                  endSec: { type: Type.INTEGER },
                  note: { type: Type.STRING }
                },
                required: ['name', 'startSec', 'endSec', 'note']
              }
            }
          },
          required: ['trailerTagline', 'highlightBadge', 'teaserSummary', 'clips']
        }
      }
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return res.status(502).json({ error: 'AI returned an empty trailer response.' });
    }

    const parsed = JSON.parse(rawText);
    const clips = Array.isArray(parsed.clips)
      ? parsed.clips.slice(0, 5).map((clip, idx) => {
          const rawStart = Math.max(0, Math.min(totalSecs - 3, Math.floor(Number(clip.startSec) || 0)));
          const fallbackEnd = Math.min(totalSecs, rawStart + Math.max(5, Math.min(20, Math.floor(totalSecs / 3))));
          const rawEnd = Math.max(rawStart + 2, Math.min(totalSecs, Math.floor(Number(clip.endSec) || fallbackEnd)));
          return {
            name: String(clip.name || `Highlight ${idx + 1}`).trim(),
            startSec: rawStart,
            endSec: rawEnd,
            note: String(clip.note || '').trim()
          };
        })
      : [];

    return res.json({
      trailerTagline: String(parsed.trailerTagline || '').trim(),
      highlightBadge: String(parsed.highlightBadge || '').trim(),
      teaserSummary: String(parsed.teaserSummary || '').trim(),
      clips,
      durationSeconds: totalSecs,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Gemini trailer generation error:', err);
    return res.status(500).json({
      error: err?.message || 'Failed to generate trailer highlights with Gemini.'
    });
  }
});

const VIDEO_UPLOAD_DIR = path.resolve(__dirname, 'assets', 'video', 'uploads');
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogg', '.mkv']);

app.post(
  '/api/upload-video',
  express.raw({ type: () => true, limit: '20mb' }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Empty video file received.' });
      }
      let rawHeaderName = String(req.headers['x-filename'] || 'video.mp4');
      try {
        rawHeaderName = decodeURIComponent(rawHeaderName);
      } catch {
        // Keep raw filename if not percent-encoded
      }
      const rawName = path.basename(rawHeaderName);
      const ext = path.extname(rawName).toLowerCase();
      if (!ALLOWED_VIDEO_EXTS.has(ext)) {
        return res.status(400).json({ error: 'Unsupported video format. Please upload MP4, WebM, MOV, M4V, OGG, or MKV.' });
      }
      const baseSlug = path
        .basename(rawName, ext)
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'video';

      await fs.mkdir(VIDEO_UPLOAD_DIR, { recursive: true });

      const rawUploadId = String(req.headers['x-upload-id'] || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const totalChunks = Math.max(1, Math.min(500, Number(req.headers['x-total-chunks']) || 1));
      const chunkIndex = Math.max(0, Number(req.headers['x-chunk-index']) || 0);

      if (rawUploadId && totalChunks > 1) {
        if (chunkIndex >= totalChunks) {
          return res.status(400).json({ error: 'Invalid upload chunk index.' });
        }
        const tmpName = `.tmp-${rawUploadId}${ext}`;
        const tmpPath = path.resolve(VIDEO_UPLOAD_DIR, tmpName);
        if (!tmpPath.startsWith(VIDEO_UPLOAD_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid temporary upload path.' });
        }
        if (chunkIndex === 0) {
          await fs.writeFile(tmpPath, req.body);
        } else {
          await fs.appendFile(tmpPath, req.body);
        }
        if (chunkIndex < totalChunks - 1) {
          return res.json({ ok: true, chunkIndex, totalChunks, received: req.body.length });
        }
        const uniqueName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseSlug}${ext}`;
        const targetPath = path.resolve(VIDEO_UPLOAD_DIR, uniqueName);
        if (!targetPath.startsWith(VIDEO_UPLOAD_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid upload path.' });
        }
        await fs.rename(tmpPath, targetPath);
        const stat = await fs.stat(targetPath);
        return res.json({
          url: `assets/video/uploads/${uniqueName}`,
          size: stat.size
        });
      }

      const uniqueName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseSlug}${ext}`;
      const targetPath = path.resolve(VIDEO_UPLOAD_DIR, uniqueName);
      if (!targetPath.startsWith(VIDEO_UPLOAD_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload path.' });
      }
      await fs.writeFile(targetPath, req.body);
      return res.json({
        url: `assets/video/uploads/${uniqueName}`,
        size: req.body.length
      });
    } catch (err) {
      console.error('Video upload error:', err);
      return res.status(500).json({ error: err?.message || 'Failed to save video file.' });
    }
  }
);

app.use(express.static(__dirname, {
  index: 'index.html',
  redirect: true,
}));

app.listen(PORT, HOST, () => {
  console.log(`Continuum Academy running at http://${HOST}:${PORT}`);
});

