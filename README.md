# TokTools 🎬

**TikTok Creator Toolkit** — Download TikTok videos without watermarks, extract MP3 audio, and generate AI-powered captions & hashtags.

---

## Features

- ✅ **TikTok Video Downloader** — No watermark, HD quality
- ✅ **MP3 Audio Extractor** — Save TikTok audio
- ✅ **AI Caption Generator** — Viral-ready captions
- ✅ **AI Hashtag Generator** — Smart niche-aware hashtags
- ✅ **In-memory caching** — 1-hour TTL, fast repeated requests
- ✅ **Rate limiting** — 60 requests/min per IP
- ✅ **Concurrency control** — Max 5 parallel scrape jobs
- ✅ **SEO pages** — robots.txt, sitemap.xml, landing pages
- ✅ **Layered scraping** — 3-tier fallback (tiklydown → tikwm → Puppeteer)

---

## Quick Start

### Prerequisites

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0

### Install

```bash
git clone https://github.com/youruser/toktools.git
cd toktools
npm install
```

> ⚠️ First install may take a few minutes — Puppeteer downloads Chromium (~170MB).

### Configure

Edit `.env` if needed (defaults work out of the box):

```env
PORT=3000
NODE_ENV=production
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=60
CACHE_TTL_MS=3600000
MAX_CONCURRENT_JOBS=5
```

### Run

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000)

### Development (auto-restart)

```bash
npm run dev
```

---

## Project Structure

```
toktools/
├── client/                   # Static frontend
│   ├── index.html            # SPA entry point
│   ├── app.js                # Frontend logic
│   ├── styles.css            # All styles
│   ├── robots.txt            # SEO crawl directives
│   └── sitemap.xml           # SEO sitemap
├── server/
│   ├── index.js              # Express app entry point
│   ├── routes/
│   │   ├── download.js       # POST /api/download
│   │   └── ai.js             # POST /api/ai/caption, /api/ai/hashtags
│   ├── services/
│   │   ├── tiktokScraper.js  # Layered TikTok scraping logic
│   │   └── aiTools.js        # Caption & hashtag generators
│   └── utils/
│       └── cache.js          # In-memory TTL cache
├── package.json
├── .env
└── README.md
```

---

## API Reference

### `POST /api/download`

Download a TikTok video.

**Request:**
```json
{ "url": "https://www.tiktok.com/@user/video/123456789" }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "videoUrl": "https://...",
    "audioUrl": "https://...",
    "thumbnail": "https://...",
    "title": "Video title",
    "source": "tiklydown",
    "cached": false
  }
}
```

---

### `POST /api/ai/caption`

Generate a viral TikTok caption.

**Request:**
```json
{ "text": "Cooking tutorial for spicy ramen at home" }
```

**Response:**
```json
{
  "success": true,
  "caption": "POV: Cooking just changed everything 👀\n\nCooking tutorial for spicy ramen...\n\nDrop a 🔥 if you agree! ✨ 🔥"
}
```

---

### `POST /api/ai/hashtags`

Generate hashtags for a TikTok video.

**Request:**
```json
{ "text": "Home workout fitness beginners no equipment" }
```

**Response:**
```json
{
  "success": true,
  "hashtags": ["#fyp", "#fitness", "#workout", "#homeworkout", ...]
}
```

---

### `GET /download/:id`

Dynamic download share page.

---

## SEO Routes

| Route | Purpose |
|-------|---------|
| `/tiktok-downloader` | Main SEO landing page |
| `/download-tiktok-video` | No-watermark video download page |
| `/tiktok-mp3-downloader` | MP3 extraction landing page |
| `/remove-watermark` | Watermark removal landing page |
| `/download/:id` | Dynamic download page |

---

## Deployment

### Render (Recommended)

1. Push to GitHub
2. Create a new **Web Service** on [render.com](https://render.com)
3. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Node Version:** 18+
4. Add environment variables from `.env`
5. Deploy!

### Railway

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

### Heroku

```bash
heroku create toktools-app
git push heroku main
```

### VPS (Ubuntu/Debian)

```bash
# Install Node
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Clone and setup
git clone https://github.com/youruser/toktools.git
cd toktools
npm install

# Run with PM2
npm install -g pm2
pm2 start server/index.js --name toktools
pm2 save
pm2 startup
```

---

## Performance Notes

- **Caching:** Video results cached 1 hour. AI results cached 30 minutes. Identical URLs served instantly.
- **Rate limiting:** 60 requests/minute per IP (configurable via `.env`).
- **Concurrency:** Max 5 parallel Puppeteer/fetch scrape jobs at once to prevent overload.
- **Layered scraping:** tiklydown API tried first (~1s), tikwm second (~1.5s), Puppeteer fallback (~8–15s).

---

## Legal Notice

TokTools is an independent tool not affiliated with TikTok or ByteDance. Only download content you have rights to. Respect creator copyrights.

---

## License

MIT © 2025 TokTools
