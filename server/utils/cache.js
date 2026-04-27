'use strict';

/**
 * Simple in-memory LRU-ish cache with TTL expiry.
 * Entries are removed on read if expired, and periodically via GC.
 */

const DEFAULT_TTL = parseInt(process.env.CACHE_TTL_MS, 10) || 3_600_000; // 1 hour

class Cache {
  constructor(ttl = DEFAULT_TTL, maxSize = 500) {
    this.ttl = ttl;
    this.maxSize = maxSize;
    this.store = new Map();

    // GC every 10 minutes
    this._gcTimer = setInterval(() => this._gc(), 10 * 60 * 1000);
    if (this._gcTimer.unref) this._gcTimer.unref();
  }

  _isExpired(entry) {
    return Date.now() > entry.expiresAt;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (this._isExpired(entry)) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttl = this.ttl) {
    // Evict oldest entry if at capacity
    if (this.store.size >= this.maxSize && !this.store.has(key)) {
      const firstKey = this.store.keys().next().value;
      this.store.delete(firstKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttl,
    });
  }

  has(key) {
    return this.get(key) !== null;
  }

  delete(key) {
    return this.store.delete(key);
  }

  _gc() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) this.store.delete(key);
    }
  }

  get size() {
    return this.store.size;
  }

  clear() {
    this.store.clear();
  }
}

// Singleton instances
const videoCache = new Cache();
const aiCache = new Cache(30 * 60 * 1000); // 30 min for AI results

module.exports = { Cache, videoCache, aiCache };
