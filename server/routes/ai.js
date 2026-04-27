'use strict';

const express = require('express');
const { generateCaption, generateHashtags } = require('../services/aiTools');

const router = express.Router();

// ─── Input validation ─────────────────────────────────────────────────────────

function validateText(text, maxLen = 1000) {
  if (!text || typeof text !== 'string') return 'Text input is required.';
  const trimmed = text.trim();
  if (trimmed.length < 2) return 'Text is too short.';
  if (trimmed.length > maxLen) return `Text exceeds maximum length of ${maxLen} characters.`;
  return null;
}

// ─── POST /api/ai/caption ─────────────────────────────────────────────────────

router.post('/caption', (req, res) => {
  const { text } = req.body;

  const err = validateText(text);
  if (err) return res.status(400).json({ success: false, error: err });

  try {
    const caption = generateCaption(text.trim());
    return res.json({ success: true, caption });
  } catch (e) {
    console.error('[ai/caption]', e.message);
    return res.status(500).json({ success: false, error: 'Caption generation failed.' });
  }
});

// ─── POST /api/ai/hashtags ────────────────────────────────────────────────────

router.post('/hashtags', (req, res) => {
  const { text } = req.body;

  const err = validateText(text);
  if (err) return res.status(400).json({ success: false, error: err });

  try {
    const hashtags = generateHashtags(text.trim());
    return res.json({ success: true, hashtags });
  } catch (e) {
    console.error('[ai/hashtags]', e.message);
    return res.status(500).json({ success: false, error: 'Hashtag generation failed.' });
  }
});

module.exports = router;
