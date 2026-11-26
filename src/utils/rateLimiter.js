/**
 * Client-side Sliding-Window Action Rate Limiter for Seenly Social
 * Prevents spam clicks, brute-force auth retries, and API flooding across the whole app.
 */

const ACTION_BUCKETS = new Map();

export const RATE_LIMIT_RULES = {
  auth_attempt: { limit: 6, windowMs: 60 * 1000, label: 'Login / OTP' },
  pyq_upload: { limit: 5, windowMs: 60 * 1000, label: 'PYQ Upload' },
  pyq_download: { limit: 20, windowMs: 60 * 1000, label: 'PYQ Download' },
  pyq_save: { limit: 25, windowMs: 60 * 1000, label: 'PYQ Save' },
  api_mutation: { limit: 45, windowMs: 60 * 1000, label: 'Action' }
};

export function checkClientRateLimit(actionKey, customRule = null) {
  const rule = customRule || RATE_LIMIT_RULES[actionKey] || RATE_LIMIT_RULES.api_mutation;
  const now = Date.now();
  const prev = ACTION_BUCKETS.get(actionKey) || [];
  const recent = prev.filter((ts) => now - ts < rule.windowMs);

  if (recent.length >= rule.limit) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((rule.windowMs - (now - oldest)) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      message: `Too many ${rule.label} requests. Please wait ${retryAfterSec}s before trying again.`
    };
  }

  recent.push(now);
  ACTION_BUCKETS.set(actionKey, recent);
  return { allowed: true, remaining: rule.limit - recent.length };
}
