/* TokTools — Frontend Application */
'use strict';

// ─── Toast Notification System ────────────────────────────────────────────────

const ToastSystem = (() => {
  const container = document.getElementById('toast-container');

  const ICONS = { success: '✓', error: '✕', info: 'ℹ' };

  function show(message, type = 'info', duration = 3500) {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `<span>${ICONS[type] || 'ℹ'}</span><span>${message}</span>`;
    container.appendChild(el);

    const remove = () => {
      el.classList.add('toast-out');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    };

    const timer = setTimeout(remove, duration);
    el.addEventListener('click', () => { clearTimeout(timer); remove(); });
  }

  return { success: (m) => show(m, 'success'), error: (m) => show(m, 'error', 4500), info: (m) => show(m, 'info') };
})();

// ─── Loading State Manager ────────────────────────────────────────────────────

function setButtonLoading(btn, loading) {
  const text = btn.querySelector('.btn-text');
  const spinner = btn.querySelector('.btn-spinner');
  btn.disabled = loading;
  if (text) text.hidden = loading;
  if (spinner) spinner.hidden = !loading;
}

// ─── API Client ───────────────────────────────────────────────────────────────

async function apiPost(endpoint, body) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

// ─── Tab System ───────────────────────────────────────────────────────────────

function initTabs(selector, onSwitch) {
  const tabs = document.querySelectorAll(selector);
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      onSwitch(tab.dataset.tab || tab.dataset.aiTab);
    });
  });
}

// ─── Downloader ───────────────────────────────────────────────────────────────

const downloaderState = {
  currentTab: 'video',
  result: null,
};

function initDownloader() {
  const urlInput = document.getElementById('tiktok-url');
  const downloadBtn = document.getElementById('download-btn');
  const resultArea = document.getElementById('result-area');

  // Tab switching
  initTabs('[data-tab]', (tab) => {
    downloaderState.currentTab = tab;
    syncDownloadActions();
  });

  // Paste from clipboard button (keyboard shortcut hint)
  urlInput.addEventListener('paste', () => {
    setTimeout(() => {
      if (urlInput.value.trim()) downloadBtn.focus();
    }, 50);
  });

  // Download on Enter
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') downloadBtn.click();
  });

  // Main download action
  downloadBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    if (!url) {
      ToastSystem.error('Please paste a TikTok URL.');
      urlInput.focus();
      return;
    }

    setButtonLoading(downloadBtn, true);
    resultArea.hidden = true;

    try {
      const data = await apiPost('/api/download', { url });
      downloaderState.result = data.data;
      renderResult(data.data);
      ToastSystem.success('Video fetched successfully!');
    } catch (err) {
      ToastSystem.error(err.message || 'Download failed. Please try again.');
    } finally {
      setButtonLoading(downloadBtn, false);
    }
  });
}

function renderResult(data) {
  const resultArea = document.getElementById('result-area');
  const thumb = document.getElementById('video-thumb');
  const placeholder = document.getElementById('preview-placeholder');
  const title = document.getElementById('video-title');
  const dlVideoBtn = document.getElementById('dl-video-btn');
  const dlAudioBtn = document.getElementById('dl-audio-btn');

  // Thumbnail
  if (data.thumbnail) {
    thumb.src = data.thumbnail;
    thumb.hidden = false;
    placeholder.hidden = true;
    thumb.onerror = () => { thumb.hidden = true; placeholder.hidden = false; };
  } else {
    thumb.hidden = true;
    placeholder.hidden = false;
  }

  // Title
  title.textContent = data.title || 'TikTok Video';

  // Video link
  dlVideoBtn.href = data.videoUrl || '#';
  dlVideoBtn.setAttribute('download', 'tiktok-video.mp4');

  // Audio link
  if (data.audioUrl) {
    dlAudioBtn.href = data.audioUrl;
    dlAudioBtn.setAttribute('download', 'tiktok-audio.mp3');
    document.getElementById('no-audio-note').hidden = true;
  } else {
    document.getElementById('no-audio-note').hidden = false;
  }

  resultArea.hidden = false;
  syncDownloadActions();

  // Scroll to result
  resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function syncDownloadActions() {
  const videoActions = document.getElementById('download-actions-video');
  const audioActions = document.getElementById('download-actions-audio');
  const noAudioNote = document.getElementById('no-audio-note');
  const result = downloaderState.result;

  const isVideo = downloaderState.currentTab === 'video';
  videoActions.hidden = !isVideo;

  if (!isVideo) {
    const hasAudio = result && result.audioUrl;
    audioActions.hidden = !hasAudio;
    noAudioNote.hidden = hasAudio;
  } else {
    audioActions.hidden = true;
    noAudioNote.hidden = true;
  }
}

// ─── AI Tools ─────────────────────────────────────────────────────────────────

function initAITools() {
  const panels = {
    caption: document.getElementById('panel-caption'),
    hashtags: document.getElementById('panel-hashtags'),
  };

  // Tab switching
  initTabs('[data-ai-tab]', (tab) => {
    Object.entries(panels).forEach(([key, el]) => { el.hidden = key !== tab; });
  });

  // Caption generator
  const captionBtn = document.getElementById('gen-caption-btn');
  const captionInput = document.getElementById('caption-input');
  const captionResult = document.getElementById('caption-result');
  const captionOutput = document.getElementById('caption-output');

  captionBtn.addEventListener('click', async () => {
    const text = captionInput.value.trim();
    if (!text) { ToastSystem.error('Please describe your video first.'); captionInput.focus(); return; }

    setButtonLoading(captionBtn, true);
    captionResult.hidden = true;

    try {
      const data = await apiPost('/api/ai/caption', { text });
      captionOutput.textContent = data.caption;
      captionResult.hidden = false;
      ToastSystem.success('Caption generated!');
    } catch (err) {
      ToastSystem.error(err.message || 'Caption generation failed.');
    } finally {
      setButtonLoading(captionBtn, false);
    }
  });

  // Hashtag generator
  const hashtagBtn = document.getElementById('gen-hashtag-btn');
  const hashtagInput = document.getElementById('hashtag-input');
  const hashtagResult = document.getElementById('hashtag-result');
  const hashtagOutput = document.getElementById('hashtag-output');

  hashtagBtn.addEventListener('click', async () => {
    const text = hashtagInput.value.trim();
    if (!text) { ToastSystem.error('Please describe your content first.'); hashtagInput.focus(); return; }

    setButtonLoading(hashtagBtn, true);
    hashtagResult.hidden = true;

    try {
      const data = await apiPost('/api/ai/hashtags', { text });
      renderHashtags(hashtagOutput, data.hashtags);
      hashtagResult.hidden = false;
      ToastSystem.success(`${data.hashtags.length} hashtags generated!`);
    } catch (err) {
      ToastSystem.error(err.message || 'Hashtag generation failed.');
    } finally {
      setButtonLoading(hashtagBtn, false);
    }
  });
}

function renderHashtags(container, hashtags) {
  container.innerHTML = '';
  hashtags.forEach((tag, i) => {
    const span = document.createElement('span');
    span.className = 'hashtag-tag';
    span.textContent = tag;
    span.style.animationDelay = `${i * 0.04}s`;
    span.title = 'Click to copy';
    span.addEventListener('click', () => {
      copyToClipboard(tag);
      ToastSystem.info(`Copied ${tag}`);
    });
    container.appendChild(span);
  });
}

// ─── Copy to Clipboard ────────────────────────────────────────────────────────

function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  // Fallback
  const el = document.createElement('textarea');
  el.value = text;
  el.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  el.remove();
  return Promise.resolve();
}

function initCopyButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;

    const targetId = btn.dataset.copy;
    const target = document.getElementById(targetId);
    if (!target) return;

    const text = targetId === 'hashtag-output'
      ? Array.from(target.querySelectorAll('.hashtag-tag')).map((el) => el.textContent).join(' ')
      : (target.textContent || '');

    copyToClipboard(text).then(() => {
      btn.textContent = '✓ Copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = 'Copy';
        btn.classList.remove('copied');
      }, 2000);
      ToastSystem.success('Copied to clipboard!');
    }).catch(() => ToastSystem.error('Copy failed. Please select and copy manually.'));
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  initDownloader();
  initAITools();
  initCopyButtons();

  // Autofocus URL input on desktop
  if (window.innerWidth > 680) {
    document.getElementById('tiktok-url').focus();
  }
});
