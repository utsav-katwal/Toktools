'use strict';

const { aiCache } = require('../utils/cache');

// ─── Caption templates ────────────────────────────────────────────────────────

const CAPTION_HOOKS = [
  'POV: {topic} just changed everything 👀',
  'Nobody talks about this side of {topic}...',
  'Wait for it... {topic} will blow your mind 🤯',
  'The secret about {topic} that nobody tells you',
  'I tried {topic} so you don\'t have to 😅',
  'This {topic} trend is taking over and here\'s why',
  'Hot take: {topic} is actually underrated 🔥',
  'Day {n} of {topic} and I\'m obsessed',
  'Things I wish I knew before starting {topic}',
  'Tell me you love {topic} without telling me 👇',
];

const CAPTION_CTAS = [
  'Drop a 🔥 if you agree!',
  'Save this for later! 📌',
  'Follow for more {topic} content!',
  'Tag someone who needs to see this!',
  'Comment your thoughts below 👇',
  'Link in bio for more!',
  'Share this with your bestie! 💕',
  'What do you think? Tell me below!',
];

const CAPTION_EMOJIS = ['✨', '🔥', '💯', '👀', '🎯', '💪', '🌟', '🚀', '💡', '🎉'];

function extractKeywords(text) {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'shall', 'can', 'this', 'that', 'these',
    'those', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'i', 'me',
  ]);

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w))
    .slice(0, 10);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function titleCase(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ─── Caption Generator ────────────────────────────────────────────────────────

function generateCaption(text) {
  const cacheKey = `caption:${text}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const keywords = extractKeywords(text);
  const topic = keywords.length > 0 ? keywords[0] : text.split(' ')[0] || 'this';
  const topicDisplay = titleCase(topic);

  // Build caption sections
  const hook = pickRandom(CAPTION_HOOKS)
    .replace('{topic}', topicDisplay)
    .replace('{n}', Math.floor(Math.random() * 30) + 1);

  const body = buildBody(text, keywords);
  const cta = pickRandom(CAPTION_CTAS).replace('{topic}', topicDisplay);

  // Pick 2–3 accent emojis
  const accentEmojis = Array.from(
    { length: 2 + Math.floor(Math.random() * 2) },
    () => pickRandom(CAPTION_EMOJIS)
  ).join(' ');

  const caption = `${hook}\n\n${body}\n\n${cta} ${accentEmojis}`;

  aiCache.set(cacheKey, caption);
  return caption;
}

function buildBody(text, keywords) {
  // Use the first 1–2 sentences of the input as context
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 5)
    .slice(0, 2);

  if (sentences.length > 0) {
    return sentences.join('. ') + '.';
  }

  // Fallback: generate from keywords
  if (keywords.length >= 2) {
    return `Everything you need to know about ${keywords[0]} and ${keywords[1]} in one video!`;
  }

  return `This is the content you didn't know you needed. Watch till the end!`;
}

// ─── Hashtag Generator ────────────────────────────────────────────────────────

const TRENDING_HASHTAGS = [
  'fyp', 'foryou', 'foryoupage', 'viral', 'trending', 'tiktok',
  'explore', 'xyzbca', 'fypシ', 'blowthisup',
];

const NICHE_HASHTAG_SEEDS = {
  food: ['foodtok', 'foodie', 'recipe', 'cooking', 'easyrecipe', 'homecook', 'foodlover'],
  fitness: ['fitness', 'gym', 'workout', 'fitnessmotivation', 'gains', 'healthylifestyle', 'bodybuilding'],
  fashion: ['fashion', 'style', 'ootd', 'outfitinspo', 'fashiontok', 'streetwear', 'grwm'],
  travel: ['travel', 'wanderlust', 'traveltok', 'explore', 'adventure', 'travelvibes', 'traveler'],
  tech: ['tech', 'technology', 'coding', 'programming', 'software', 'developer', 'techtok'],
  beauty: ['beauty', 'makeup', 'skincare', 'glam', 'beautylovers', 'makeupartist', 'skincareroutine'],
  music: ['music', 'musician', 'musictok', 'singer', 'songwriter', 'newmusic', 'musiclover'],
  comedy: ['funny', 'comedy', 'humor', 'laugh', 'memes', 'relatable', 'comedytok'],
  education: ['learnontiktok', 'didyouknow', 'education', 'facts', 'knowledge', 'studytok', 'learning'],
  lifestyle: ['lifestyle', 'dayinmylife', 'vlog', 'life', 'livingmybestlife', 'selflove', 'wellbeing'],
};

function detectNiche(keywords) {
  const nicheScores = {};
  const keywordSet = new Set(keywords);

  for (const [niche, seeds] of Object.entries(NICHE_HASHTAG_SEEDS)) {
    nicheScores[niche] = seeds.filter((s) => keywordSet.has(s) || keywords.some((k) => s.includes(k) || k.includes(s))).length;
  }

  const topNiche = Object.entries(nicheScores).sort(([, a], [, b]) => b - a)[0];
  return topNiche && topNiche[1] > 0 ? topNiche[0] : null;
}

function generateHashtags(text) {
  const cacheKey = `hashtags:${text}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const keywords = extractKeywords(text);
  const niche = detectNiche(keywords);

  // Build hashtag pool
  const pool = new Set();

  // 1. Trending always-use tags (3–4)
  const trendingPicks = TRENDING_HASHTAGS.slice().sort(() => Math.random() - 0.5).slice(0, 4);
  trendingPicks.forEach((t) => pool.add(t));

  // 2. Niche-specific tags (4–5)
  if (niche) {
    const nicheTags = NICHE_HASHTAG_SEEDS[niche]
      .sort(() => Math.random() - 0.5)
      .slice(0, 5);
    nicheTags.forEach((t) => pool.add(t));
  }

  // 3. Keyword-derived tags
  keywords.slice(0, 6).forEach((kw) => {
    pool.add(kw);
    // Compound variations
    if (kw.length > 4) {
      pool.add(`${kw}tok`);
      pool.add(`${kw}lover`);
    }
  });

  // Deduplicate, clean, format
  const hashtags = Array.from(pool)
    .map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length > 1 && t.length <= 30)
    .slice(0, 20)
    .map((t) => `#${t}`);

  aiCache.set(cacheKey, hashtags);
  return hashtags;
}

module.exports = { generateCaption, generateHashtags };
