'use strict';

const fetch = require('node-fetch');
const pLimit = require('p-limit');
const { videoCache } = require('../utils/cache');

const MAX_CONCURRENT = parseInt(process.env.MAX_CONCURRENT_JOBS, 10) || 5;
const limiter = pLimit(MAX_CONCURRENT);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizeUrl(raw) {
  try {
    // Expand short links by returning as-is; real expansion happens via fetch redirect
    return raw.trim();
  } catch {
    return raw.trim();
  }
}

function cacheKey(url) {
  return `video:${url}`;
}

// ─── API 1: tiklydown ─────────────────────────────────────────────────────────

async function tryTiklyDown(url) {
  const endpoint = `https://api.tiklydown.eu.org/api/download/v2?url=${encodeURIComponent(url)}`;
  const res = await fetch(endpoint, {
    headers: { 'User-Agent': 'TokTools/1.0' },
    timeout: 10000,
  });
  if (!res.ok) throw new Error(`tiklydown HTTP ${res.status}`);
  const json = await res.json();

  // Shape: { video: { noWatermark, watermark }, music: { play_url }, ... }
  const videoUrl =
    json?.video?.noWatermark ||
    json?.video?.no_watermark ||
    json?.data?.play ||
    null;

  const audioUrl =
    json?.music?.play_url ||
    json?.data?.music ||
    null;

  const thumb =
    json?.cover ||
    json?.data?.cover ||
    null;

  const title =
    json?.title ||
    json?.data?.title ||
    'TikTok Video';

  if (!videoUrl) throw new Error('tiklydown: no video URL in response');

  return { videoUrl, audioUrl, thumb, title, source: 'tiklydown' };
}

// ─── API 2: tikwm ────────────────────────────────────────────────────────────

async function tryTikwm(url) {
  const endpoint = `https://tikwm.com/api/?url=${encodeURIComponent(url)}`;
  const res = await fetch(endpoint, {
    headers: { 'User-Agent': 'TokTools/1.0' },
    timeout: 10000,
  });
  if (!res.ok) throw new Error(`tikwm HTTP ${res.status}`);
  const json = await res.json();

  if (json.code !== 0) throw new Error(`tikwm error: ${json.msg}`);

  const data = json.data;
  const videoUrl = data?.play || data?.hdplay || null;
  const audioUrl = data?.music || data?.music_info?.play || null;
  const thumb = data?.cover || data?.origin_cover || null;
  const title = data?.title || 'TikTok Video';

  if (!videoUrl) throw new Error('tikwm: no video URL in response');

  return { videoUrl, audioUrl, thumb, title, source: 'tikwm' };
}

// ─── Fallback: Puppeteer stealth ─────────────────────────────────────────────

async function tryPuppeteer(url) {
  // Lazy-load puppeteer to avoid startup cost when not needed
  let puppeteer;
  try {
    const puppeteerExtra = require('puppeteer-extra');
    const StealthPlugin = require('puppeteer-extra-plugin-stealth');
    puppeteerExtra.use(StealthPlugin());
    puppeteer = puppeteerExtra;
  } catch {
    throw new Error('Puppeteer not available');
  }

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    // Intercept network requests to find video URLs
    const videoUrls = [];
    page.on('response', async (response) => {
      const resUrl = response.url();
      if (resUrl.includes('.mp4') || resUrl.includes('video/tos')) {
        videoUrls.push(resUrl);
      }
    });

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.waitForTimeout(3000);

    // Extract metadata from page
    const title = await page.title().catch(() => 'TikTok Video');

    const thumb = await page.evaluate(() => {
      const meta = document.querySelector('meta[property="og:image"]');
      return meta ? meta.getAttribute('content') : null;
    });

    if (!videoUrls.length) {
      throw new Error('Puppeteer: no video URLs intercepted');
    }

    // Pick the largest/best quality URL (usually the last one or longest URL)
    const videoUrl = videoUrls[videoUrls.length - 1];

    return { videoUrl, audioUrl: null, thumb, title, source: 'puppeteer' };
  } finally {
    await browser.close();
  }
}

// ─── Main scraper with layered fallback ──────────────────────────────────────

async function scrapeVideo(rawUrl) {
  const url = normalizeUrl(rawUrl);
  const key = cacheKey(url);

  // Cache hit
  const cached = videoCache.get(key);
  if (cached) {
    return { ...cached, cached: true };
  }

  const result = await limiter(async () => {
    const strategies = [
      { name: 'tiklydown', fn: tryTiklyDown },
      { name: 'tikwm', fn: tryTikwm },
      { name: 'puppeteer', fn: tryPuppeteer },
    ];

    const errors = [];

    for (const strategy of strategies) {
      try {
        console.log(`[scraper] Trying ${strategy.name} for: ${url}`);
        const res = await strategy.fn(url);
        console.log(`[scraper] Success via ${strategy.name}`);
        return res;
      } catch (err) {
        console.warn(`[scraper] ${strategy.name} failed: ${err.message}`);
        errors.push(`${strategy.name}: ${err.message}`);
      }
    }

    throw new Error(`All scraping strategies failed:\n${errors.join('\n')}`);
  });

  // Store in cache
  videoCache.set(key, result);
  return result;
}

module.exports = { scrapeVideo };
