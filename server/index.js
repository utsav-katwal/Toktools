'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const downloadRoutes = require('./routes/download');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static frontend
app.use(express.static(path.join(__dirname, '../client')));

// ─── Rate Limiting ────────────────────────────────────────────────────────────

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 60_000,
  max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please wait a moment before trying again.',
  },
});

app.use('/api/', limiter);

// ─── API Routes ───────────────────────────────────────────────────────────────

app.use('/api/download', downloadRoutes);
app.use('/api/ai', aiRoutes);

// Dynamic download link route
app.use('/download', downloadRoutes);

// ─── SEO Routes ──────────────────────────────────────────────────────────────

const SEO_PAGES = {
  '/tiktok-downloader': {
    title: 'TikTok Downloader — Download TikTok Videos Free | TokTools',
    heading: 'TikTok Downloader',
    description:
      'Download TikTok videos for free without watermarks. Fast, simple, and no account required. TokTools is the #1 TikTok downloader.',
    body: 'TokTools lets you save any TikTok video directly to your device in HD quality, completely free and without any watermark.',
  },
  '/download-tiktok-video': {
    title: 'Download TikTok Video — No Watermark, HD Quality | TokTools',
    heading: 'Download TikTok Video Without Watermark',
    description:
      'Save TikTok videos in HD without watermarks instantly. Paste the URL, click download, and your video is ready.',
    body: 'With TokTools you can download any public TikTok video in full HD. No registration, no app install, just paste and download.',
  },
  '/tiktok-mp3-downloader': {
    title: 'TikTok MP3 Downloader — Extract Audio From TikTok | TokTools',
    heading: 'TikTok MP3 Downloader',
    description:
      'Extract audio and music from any TikTok video as MP3. Free TikTok to MP3 converter — no watermark, instant download.',
    body: 'Want just the audio from a TikTok? TokTools extracts the original audio track as an MP3 file so you can listen offline.',
  },
  '/remove-watermark': {
    title: 'Remove TikTok Watermark — Download Without Watermark | TokTools',
    heading: 'Remove TikTok Watermark',
    description:
      'Remove the TikTok watermark from any video for free. Download clean, watermark-free TikTok videos instantly with TokTools.',
    body: 'TokTools fetches the original source video before TikTok adds its watermark, giving you a perfectly clean download every time.',
  },
};

function renderSeoPage(meta) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${meta.title}</title>
  <meta name="description" content="${meta.description}" />
  <meta property="og:title" content="${meta.title}" />
  <meta property="og:description" content="${meta.description}" />
  <meta property="og:type" content="website" />
  <link rel="canonical" href="https://toktools.app${meta.path}" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0a0a0a; color: #fff;
           display: flex; flex-direction: column; align-items: center; min-height: 100vh; padding: 2rem; }
    nav { width: 100%; max-width: 900px; display: flex; justify-content: space-between;
          align-items: center; margin-bottom: 3rem; }
    .logo { font-size: 1.5rem; font-weight: 800; color: #fe2c55; text-decoration: none; }
    .back { color: #aaa; text-decoration: none; font-size: 0.9rem; }
    .back:hover { color: #fff; }
    main { max-width: 900px; width: 100%; }
    h1 { font-size: 2.5rem; font-weight: 800; margin-bottom: 1rem;
         background: linear-gradient(135deg, #fe2c55, #ff0050); -webkit-background-clip: text;
         -webkit-text-fill-color: transparent; background-clip: text; }
    p { color: #aaa; line-height: 1.7; font-size: 1.05rem; margin-bottom: 1.5rem; max-width: 700px; }
    .cta { display: inline-block; background: #fe2c55; color: #fff; padding: 0.85rem 2rem;
           border-radius: 8px; text-decoration: none; font-weight: 700; margin-top: 1rem; }
    .cta:hover { background: #ff0050; }
  </style>
</head>
<body>
  <nav>
    <a class="logo" href="/">TokTools</a>
    <a class="back" href="/">← Back to app</a>
  </nav>
  <main>
    <h1>${meta.heading}</h1>
    <p>${meta.description}</p>
    <p>${meta.body}</p>
    <a class="cta" href="/">Try TokTools Free →</a>
  </main>
</body>
</html>`;
}

for (const [route, meta] of Object.entries(SEO_PAGES)) {
  app.get(route, (_req, res) => {
    res.set('Content-Type', 'text/html');
    res.send(renderSeoPage({ ...meta, path: route }));
  });
}

// ─── Health check ─────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── SPA catch-all ────────────────────────────────────────────────────────────

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// ─── Error handler ────────────────────────────────────────────────────────────

app.use((err, _req, res, _next) => {
  console.error('[server error]', err);
  res.status(500).json({ success: false, error: 'Internal server error.' });
});

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀 TokTools running on http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = app;
