/**
 * Rate limiting for the contact/hire relay (docs/blueprint.md §6, Phase 6:
 * "5 messages/hour/IP"). Same real-Upstash-in-production/in-memory-in-dev
 * shape as lib/rate-limit/verify-limiter.ts — see that file's header comment
 * for the full reasoning (production-only gate, fail-open wrapper). Kept as
 * its own module rather than reusing verify-limiter.ts directly since the
 * two protect different actions with different thresholds and shouldn't
 * share a bucket.
 */
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import type { RateLimiter, RateLimitResult } from './verify-limiter';

const WINDOW_MS = 60 * 60_000; // 1 hour
const MAX_REQUESTS_PER_WINDOW = 5; // docs/blueprint.md §6: "e.g. 5 messages/hour/IP"

class InMemoryRateLimiter implements RateLimiter {
  private hits = new Map<string, number[]>();

  async limit(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - WINDOW_MS;
    const existing = (this.hits.get(key) ?? []).filter((t) => t > windowStart);

    if (existing.length >= MAX_REQUESTS_PER_WINDOW) {
      this.hits.set(key, existing);
      return { success: false, remaining: 0, resetMs: existing[0] + WINDOW_MS - now };
    }

    existing.push(now);
    this.hits.set(key, existing);
    return { success: true, remaining: MAX_REQUESTS_PER_WINDOW - existing.length, resetMs: WINDOW_MS };
  }
}

class UpstashRateLimiter implements RateLimiter {
  constructor(private ratelimit: Ratelimit) {}

  async limit(key: string): Promise<RateLimitResult> {
    const { success, remaining, reset } = await this.ratelimit.limit(key);
    return { success, remaining, resetMs: Math.max(0, reset - Date.now()) };
  }
}

/** Fails OPEN on any limiter-backend error — see verify-limiter.ts's `failOpen` for the full reasoning. */
function failOpen(inner: RateLimiter): RateLimiter {
  return {
    async limit(key: string): Promise<RateLimitResult> {
      try {
        return await inner.limit(key);
      } catch (err) {
        console.error('[rate-limit] limiter backend failed, allowing request through:', err);
        return { success: true, remaining: MAX_REQUESTS_PER_WINDOW, resetMs: WINDOW_MS };
      }
    },
  };
}

let limiter: RateLimiter | null = null;

export function getContactRateLimiter(): RateLimiter {
  if (limiter) return limiter;

  if (process.env.NODE_ENV === 'production' && process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(MAX_REQUESTS_PER_WINDOW, '1 h'),
      prefix: 'ratelimit:contact',
    });
    limiter = failOpen(new UpstashRateLimiter(ratelimit));
  } else {
    limiter = failOpen(new InMemoryRateLimiter());
  }

  return limiter;
}
