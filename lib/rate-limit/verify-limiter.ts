/**
 * Rate limiting for /verify/[public_id] (docs/blueprint.md §3.4, §6;
 * CLAUDE.md rule #6: "must be rate-limited per IP"). Real Upstash Redis is
 * now configured (docs/session-handoff.md §2) — per CLAUDE.md's free-tier
 * discipline ("build and iterate against local/mock implementations behind
 * the same interface"), this only actually calls Upstash when NODE_ENV is
 * 'production' (same gate lib/email/send.ts uses for Resend); every local
 * dev/test request still uses the in-memory sliding-window limiter below,
 * so routine iteration never burns real Upstash command quota.
 *
 * Known limitation of the in-memory fallback, worth remembering: a Vercel
 * serverless deployment can run multiple isolated instances, each with its
 * own module-level Map, so that limiter's window is per-instance, not truly
 * global per IP. That's an acceptable gap for local dev/test — real Upstash
 * (a shared external store) is what closes it in production, per
 * docs/blueprint.md §8's tech-stack table.
 */
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export type RateLimitResult = { success: boolean; remaining: number; resetMs: number };

export interface RateLimiter {
  limit(key: string): Promise<RateLimitResult>;
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10; // matches docs/blueprint.md §6's "e.g. 10 lookups/min/IP"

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

/**
 * Fails OPEN on any error from the underlying limiter (Upstash quota
 * exhausted, network blip, outage) rather than letting it propagate. The
 * call sites in app/verify/[public_id]/page.tsx and lib/contact/actions.ts
 * never wrap `.limit()` in their own try/catch, and an uncaught throw there
 * would take down the whole page/action for every visitor, not just the one
 * IP the limiter was trying to throttle — a rate limiter's job is to throttle
 * abuse, not gate availability, so a limiter outage should degrade to
 * "unthrottled" rather than "broken."
 */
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

export function getVerifyRateLimiter(): RateLimiter {
  if (limiter) return limiter;

  if (process.env.NODE_ENV === 'production' && process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(MAX_REQUESTS_PER_WINDOW, '60 s'),
      prefix: 'ratelimit:verify',
    });
    limiter = failOpen(new UpstashRateLimiter(ratelimit));
  } else {
    limiter = failOpen(new InMemoryRateLimiter());
  }

  return limiter;
}
