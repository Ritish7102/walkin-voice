/**
 * LPU DSR — Walk-In Feedback  ·  voice proxy
 * ------------------------------------------
 * The browser sends audio here; this server calls Groq with the API key
 * and returns plain text. The key lives only in Render's environment
 * variables, so the public GitHub repo never contains a secret.
 *
 * Node 20+ (global fetch, FormData and Blob are built in).
 */

import express from 'express';
import cors from 'cors';

const app = express();

/* ── Who is allowed to call this server ──────────────────────────────
   Set ALLOWED_ORIGINS in Render to your GitHub Pages URL, e.g.
   https://yourname.github.io
   Comma-separate if you have more than one. Leave unset to allow all
   (fine while testing, tighten before go-live).                      */
const ALLOWED = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!ALLOWED.length) return cb(null, true);        // no list = allow all
    if (!origin) return cb(null, true);                // curl / same-origin
    cb(null, ALLOWED.includes(origin));
  }
}));

// audio arrives base64-encoded inside JSON, so allow a generous body
app.use(express.json({ limit: '25mb' }));
app.use(express.text({ limit: '25mb', type: 'text/plain' }));

/* Body may arrive as text/plain (the form posts a plain string to avoid
   a CORS preflight), so parse it if Express handed us a string. */
function readBody(req) {
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body || {};
}

/* ── Health check — open this URL in a browser ─────────────────────── */
app.get('/', (_req, res) => {
  res.type('text/plain').send('Walk-In voice endpoint OK');
});

/* ── Voice: audio in, English text out ─────────────────────────────── */
async function handleVoice(req, res) {
  try {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY is not set on the server');

    const { audio, mime } = readBody(req);
    if (!audio) throw new Error('No audio received');
    if (audio.length > 12_000_000) throw new Error('Recording too long');

    const bytes = Buffer.from(audio, 'base64');
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: mime || 'audio/webm' }), 'audio.webm');
    form.append('model', 'whisper-large-v3');
    form.append('response_format', 'text');

    // "translations" (not "transcriptions") returns English whatever the
    // spoken language — Hindi, Punjabi, Tamil all come back as English.
    const r = await fetch('https://api.groq.com/openai/v1/audio/translations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form
    });

    if (!r.ok) {
      console.error('Groq error', r.status, await r.text().catch(() => ''));
      throw new Error('Transcription failed');
    }

    res.json({ status: 'ok', text: (await r.text()).trim() });

  } catch (err) {
    console.error(err);
    res.status(200).json({ status: 'error', message: String(err.message || err) });
  }
}

// same handler on both paths, so either URL works from the form
app.post('/voice', handleVoice);
app.post('/', handleVoice);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Voice proxy listening on ${PORT}`));
