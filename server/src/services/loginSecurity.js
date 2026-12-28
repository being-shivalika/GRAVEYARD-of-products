const crypto = require('crypto');

const FAILED_LOGIN_THRESHOLD = 6;
const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SECURE_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_VERIFICATION_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

// Pre-computed dummy hash for constant-time comparison when email does not exist
const DUMMY_PASSWORD_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

function hashSecuritySecret(secret, scope, value) {
  return crypto
    .createHmac('sha256', String(secret))
    .update(`${scope}:${String(value)}`)
    .digest('hex');
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function generateVerificationCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function generateSecureActionToken() {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * Lightweight bounded in-memory sliding-window rate limiter & anti-enumeration tracker.
 * Stores only transient hashed keys in memory with automatic TTL cleanup.
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 20, maxEntries = 5000 } = {}) {
  const buckets = new Map();

  const prune = (now) => {
    if (buckets.size < maxEntries) return;
    for (const [k, entry] of buckets.entries()) {
      if (now >= entry.resetAt) buckets.delete(k);
    }
    if (buckets.size >= maxEntries) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
  };

  return {
    hit(rawKey) {
      const now = Date.now();
      prune(now);
      const key = crypto.createHash('sha256').update(String(rawKey)).digest('hex');
      const existing = buckets.get(key);
      if (!existing || now >= existing.resetAt) {
        const entry = { count: 1, resetAt: now + windowMs };
        buckets.set(key, entry);
        return { allowed: true, count: 1, retryAfterSec: 0 };
      }
      existing.count += 1;
      const allowed = existing.count <= max;
      return {
        allowed,
        count: existing.count,
        retryAfterSec: allowed ? 0 : Math.ceil((existing.resetAt - now) / 1000),
      };
    },
    getCount(rawKey) {
      const now = Date.now();
      const key = crypto.createHash('sha256').update(String(rawKey)).digest('hex');
      const existing = buckets.get(key);
      if (!existing || now >= existing.resetAt) return 0;
      return existing.count;
    },
    reset(rawKey) {
      const key = crypto.createHash('sha256').update(String(rawKey)).digest('hex');
      buckets.delete(key);
    },
  };
}

/**
 * Dispatches the suspicious-login verification email.
 * Uses Resend HTTPS API when RESEND_API_KEY is configured (zero extra dependencies).
 * In local non-production dev environments without email credentials, logs cleanly
 * to the server terminal (never returned in HTTP responses).
 */
async function sendSecurityVerificationEmail({ email, code }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.SECURITY_EMAIL_FROM || 'Graveyard Security <onboarding@resend.dev>';

  if (apiKey && typeof fetch === 'function') {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Unusual login activity detected — Verification code',
        text: [
          'Unusual login activity was detected on your Graveyard account after 6 consecutive failed sign-in attempts.',
          '',
          `Your one-time verification code is: ${code}`,
          'This code expires in 10 minutes.',
          '',
          'If this was you, enter the code on the sign-in screen to verify your identity.',
          'If you do NOT recognize these attempts, choose "Secure my account" on the verification screen to revoke all active sessions and reset your password.',
        ].join('\n'),
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`Email provider rejected request (${resp.status}): ${errText.slice(0, 120)}`);
    }
    return { delivered: true, mode: 'email' };
  }

  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `[Security Email — Dev Fallback] Verification code generated for account (expires in 10m): ${code}`
    );
    return { delivered: true, mode: 'dev_console' };
  }

  console.error('[Security Email] RESEND_API_KEY is not configured in production.');
  return { delivered: false, mode: 'unconfigured' };
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

module.exports = {
  FAILED_LOGIN_THRESHOLD,
  VERIFICATION_CODE_TTL_MS,
  SECURE_TOKEN_TTL_MS,
  MAX_VERIFICATION_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  DUMMY_PASSWORD_HASH,
  hashSecuritySecret,
  timingSafeHexEqual,
  generateVerificationCode,
  generateSecureActionToken,
  createRateLimiter,
  sendSecurityVerificationEmail,
  getClientIp,
};
