'use strict';

const express = require('express');
const { scrapeVideo } = require('../services/tiktokScraper');

const router = express.Router();

// ─── Validation ───────────────────────────────────────────────────────────────

const TIKTOK_URL_PATTERN =
  /https?:\/\/(www\.|vm\.|m\.|vt\.)?tiktok\.com\/([@a-zA-Z0-9._\-/]+|t\/[a-zA-Z0-9]+)/i;

function isValidTikTokUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return TIKTOK_URL_PATTERN.test(url.trim());
}

// ─── POST /api/download ────────────────────────────────────────────────────────

router.post('/', async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ success: false, error: 'URL is required.' });
  }

  if (!isValidTikTokUrl(url)) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid TikTok URL.',
    });
  }

  try {
    const result = await scrapeVideo(url);

    return res.json({
      success: true,
      data: {
        videoUrl: result.videoUrl,
        audioUrl: result.audioUrl || null,
        thumbnail: result.thumb || null,
        title: result.title || 'TikTok Video',
        source: result.source,
        cached: result.cached || false,
      },
    });
  } catch (err) {
    console.error('[download route] Error:', err.message);
    return res.status(502).json({
      success: false,
      error: 'Failed to fetch TikTok video. The video may be private or the URL is invalid.',
      detail: process.env.NODE_ENV !== 'production' ? err.message : undefined,
    });
  }
});

// ─── GET /download/:id — dynamic share link ────────────────────────────────────

router.get('/:id', (req, res) => {
  const { id } = req.params;
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Download TikTok Video — TokTools</title>
      <meta name="description" content="Download TikTok video without watermark using TokTools." />
      <meta property="og:title" content="TokTools — TikTok Video Downloader" />
      <meta property="og:description" content="Free TikTok downloader. No watermark. No signup." />
      <style>
        body { font-family: sans-serif; display: flex; flex-direction: column; align-items: center;
               justify-content: center; min-height: 100vh; background: #0a0a0a; color: #fff; }
        a { color: #fe2c55; font-size: 1.2rem; text-decoration: none; }
        a:hover { text-decoration: underline; }
        p { color: #aaa; }
      </style>
    </head>
    <body>
      <h1>TokTools</h1>
      <p>Download ID: <code>${id}</code></p>
      <p>Paste your TikTok URL on our homepage to download videos without watermarks.</p>
      <a href="/">← Go to TokTools</a>
    </body>
    </html>
  `);
});

module.exports = router;
