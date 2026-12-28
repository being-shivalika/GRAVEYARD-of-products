const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const { isDBConnected, getDBStatus } = require('./src/config/db');
const User = require('./src/models/User');
const Session = require('./src/models/Session');
const RevokedToken = require('./src/models/RevokedToken');
const Company = require('./src/models/Company');
const Project = require('./src/models/Project');
const Job = require('./src/models/Job');
const Opportunity = require('./src/models/Opportunity');
const Skill = require('./src/models/Skill');
const SkillCategory = require('./src/models/SkillCategory');
const Idea = require('./src/models/Idea');
const LearningLog = require('./src/models/LearningLog');
const Task = require('./src/models/Task');
const DailyNote = require('./src/models/DailyNote');
const DreamJob = require('./src/models/DreamJob');
const Achievement = require('./src/models/Achievement');
const { syncRewardsForUser, formatLocalDate } = require('./src/services/rewardService');

const {
  escapeRegex,
  isValidObjectId,
  stripOwnershipAndMeta,
  serializeDoc,
  generateUniqueSlug,
  getUserWorkspace,
  exportUserWorkspace,
  importUserWorkspace,
  loadSampleWorkspaceForUser,
} = require('./src/services/workspaceService');

const {
  FAILED_LOGIN_THRESHOLD,
  VERIFICATION_CODE_TTL_MS,
  MAX_VERIFICATION_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  DUMMY_PASSWORD_HASH,
  hashSecuritySecret,
  timingSafeHexEqual,
  generateVerificationCode,
  createRateLimiter,
  sendSecurityVerificationEmail,
  getClientIp,
} = require('./src/services/loginSecurity');

const {
  getSmartEntryStatus,
  extractSmartEntry,
} = require('./src/services/smartEntryService');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REFRESH_COOKIE_NAME = 'gy_refresh';
const REMEMBER_ME_MS = 14 * 24 * 60 * 60 * 1000; // 14 days persistent session
const SHORT_SESSION_MS = 24 * 60 * 60 * 1000; // 24 hours browser-session cookie
const ROTATION_GRACE_MS = 15 * 1000; // 15s grace window for interrupted/concurrent refresh requests

function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function parseCookies(cookieHeader = '') {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function summarizeUserAgent(ua = '') {
  const clean = String(ua || '').trim().slice(0, 240);
  if (!clean) return 'Unknown device';
  return clean;
}

const DEFAULT_LIVE_FRONTEND_ORIGIN = 'https://graveyard-of-products.vercel.app';
const DEFAULT_LOCAL_FRONTEND_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

function normalizeOrigin(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

function parseAllowedOrigins(raw) {
  if (raw) {
    return [
      ...new Set(
        String(raw)
          .split(',')
          .map(normalizeOrigin)
          .filter(Boolean)
      ),
    ];
  }
  const sources = [
    DEFAULT_LIVE_FRONTEND_ORIGIN,
    ...DEFAULT_LOCAL_FRONTEND_ORIGINS,
    process.env.FRONTEND_ORIGIN || '',
    process.env.FRONTEND_LIVE_ORIGIN || '',
    process.env.FRONTEND_DEV_ORIGIN || '',
  ];
  return [
    ...new Set(
      sources
        .flatMap((src) => String(src).split(','))
        .map(normalizeOrigin)
        .filter(Boolean)
    ),
  ];
}

function createApp(options = {}) {
  const jwtSecret = options.jwtSecret || process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 16) {
    throw new Error(
      'JWT_SECRET is missing or too short (minimum 16 characters). Configure JWT_SECRET in server/.env.'
    );
  }

  const isHostedProduction =
    process.env.NODE_ENV === 'production' || process.env.RENDER === 'true' || Boolean(process.env.RENDER_EXTERNAL_URL);
  const accessTokenExpiresIn = options.expiresIn || process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
  const cookieSecure =
    options.cookieSecure !== undefined
      ? Boolean(options.cookieSecure)
      : process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isHostedProduction;
  const rawSameSite = String(
    options.cookieSameSite || process.env.COOKIE_SAMESITE || 'lax'
  ).toLowerCase();
  const cookieSameSite = ['lax', 'strict', 'none'].includes(rawSameSite) ? rawSameSite : 'lax';
  if (cookieSameSite === 'none' && !cookieSecure) {
    console.warn('[Auth] COOKIE_SAMESITE=none requires COOKIE_SECURE=true; browsers will reject cross-site cookies without Secure.');
  }
  const allowedOrigins = parseAllowedOrigins(options.frontendOrigin);
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests with no Origin header (curl, native apps, server-to-server)
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized)) return callback(null, true);
        return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '5mb' }));

  const signAccessToken = (userId, sessionId) =>
    jwt.sign(
      {
        sub: userId.toString(),
        sid: sessionId ? sessionId.toString() : undefined,
        jti: crypto.randomBytes(16).toString('hex'),
      },
      jwtSecret,
      { expiresIn: accessTokenExpiresIn }
    );

  const setRefreshCookie = (res, rawToken, rememberMe) => {
    const opts = {
      httpOnly: true,
      secure: cookieSecure,
      sameSite: cookieSameSite,
      path: '/api/auth',
    };
    if (rememberMe) {
      opts.maxAge = REMEMBER_ME_MS;
    }
    res.cookie(REFRESH_COOKIE_NAME, rawToken, opts);
  };

  const clearRefreshCookie = (res) => {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: cookieSecure,
      sameSite: cookieSameSite,
      path: '/api/auth',
    });
  };

  const createSessionForUser = async (req, res, userId, rememberMe = true) => {
    const rawRefreshToken = crypto.randomBytes(48).toString('hex');
    const refreshTokenHash = hashRefreshToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + (rememberMe ? REMEMBER_ME_MS : SHORT_SESSION_MS));

    const session = await Session.create({
      userId,
      refreshTokenHash,
      rememberMe: Boolean(rememberMe),
      expiresAt,
      revokedAt: null,
    });

    setRefreshCookie(res, rawRefreshToken, Boolean(rememberMe));
    const token = signAccessToken(userId, session._id);
    return { token, sessionId: session._id.toString() };
  };

  // Public health endpoint (exposes zero private data or secrets)
  app.get('/api/health', (req, res) => {
    const db = getDBStatus();
    res.status(db.connected ? 200 : 503).json({
      status: db.connected ? 'ok' : 'degraded',
      auth: 'enabled',
      storage: 'mongodb',
      dbConnected: db.connected,
      dbState: db.state,
      timestamp: new Date().toISOString(),
    });
  });

  // Guard all remaining API routes if MongoDB is temporarily disconnected
  app.use('/api', (req, res, next) => {
    if (!isDBConnected()) {
      return res.status(503).json({
        message: 'Database is currently unavailable. Please try again shortly.',
      });
    }
    return next();
  });

  // Authentication middleware: derives identity solely from verified JWT + MongoDB
  const requireAuth = async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Authentication required.' });
      }
      const token = authHeader.slice(7).trim();
      if (!token) {
        return res.status(401).json({ message: 'Authentication required.' });
      }

      const payload = jwt.verify(token, jwtSecret);
      if (!payload?.sub || !isValidObjectId(String(payload.sub))) {
        return res.status(401).json({ message: 'Invalid session token.' });
      }

      if (payload.jti) {
        const revoked = await RevokedToken.exists({ jti: payload.jti });
        if (revoked) {
          return res.status(401).json({ message: 'Session has been logged out.' });
        }
      }

      if (payload.sid) {
        if (!isValidObjectId(String(payload.sid))) {
          return res.status(401).json({ message: 'Invalid session reference.' });
        }
        const session = await Session.findOne({
          _id: payload.sid,
          userId: payload.sub,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        }).lean();
        if (!session) {
          return res.status(401).json({ message: 'Session expired or revoked. Please sign in again.' });
        }
      }

      const user = await User.findById(payload.sub);
      if (!user) {
        return res.status(401).json({ message: 'User account not found.' });
      }

      req.user = user;
      req.sessionId = payload.sid ? String(payload.sid) : null;
      req.tokenJti = payload.jti || null;
      req.tokenExp = payload.exp || null;
      return next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Session expired. Please sign in again.' });
      }
      if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
        return res.status(401).json({ message: 'Invalid session token.' });
      }
      console.error('[Auth] Middleware error:', err.message);
      return res.status(500).json({ message: 'Authentication check failed.' });
    }
  };

  // ===== AUTH ROUTES =====
  // Every new user ALWAYS starts with a completely empty workspace.
  app.post('/api/auth/register', async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (name.length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters.' });
      }
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ message: 'Enter a valid email address.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters.' });
      }

      const existing = await User.exists({ email });
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        name,
        email,
        passwordHash,
        settings: {
          archiveTitle: 'Graveyard',
          ownerLabel: 'Engineering Career Radar',
          sidebarCollapsed: false,
        },
      });

      const rememberMe = req.body?.rememberMe !== false;
      const { token, sessionId } = await createSessionForUser(req, res, user._id, rememberMe);
      return res.status(201).json({
        user: user.toSafeObject(),
        token,
        sessionId,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }
      console.error('[Auth] Register error:', err.message);
      return res.status(500).json({ message: 'Registration failed.' });
    }
  });

  // Security-only rate limiters (no routine user activity tracking)
  const loginIpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });
  const verifyIpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });
  const resendIpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
  // Anti-enumeration counter for unknown email+IP pairs
  const unknownEmailFailures = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 1000 });

  const USER_SECURITY_SELECT =
    '+passwordHash +security.failedLoginAttempts +security.verificationRequired +security.verificationCodeHash +security.verificationCodeExpiresAt +security.verificationAttempts +security.lastCodeSentAt';

  const issueVerificationChallenge = async (user, { forceSend = false } = {}) => {
    const now = Date.now();
    user.security = user.security || {};
    user.security.verificationRequired = true;

    const lastSentMs = user.security.lastCodeSentAt ? new Date(user.security.lastCodeSentAt).getTime() : 0;
    const activeCodeExists =
      user.security.verificationCodeHash &&
      user.security.verificationCodeExpiresAt &&
      new Date(user.security.verificationCodeExpiresAt).getTime() > now;

    if (!forceSend && activeCodeExists && now - lastSentMs < RESEND_COOLDOWN_MS) {
      await user.save();
      return;
    }

    const code = generateVerificationCode();
    user.security.verificationCodeHash = hashSecuritySecret(jwtSecret, `verify:${user._id}`, code);
    user.security.verificationCodeExpiresAt = new Date(now + VERIFICATION_CODE_TTL_MS);
    user.security.verificationAttempts = 0;
    user.security.lastCodeSentAt = new Date(now);
    await user.save();

    try {
      await sendSecurityVerificationEmail({ email: user.email, code });
    } catch (mailErr) {
      console.error('[Security] Verification email delivery failed:', mailErr.message);
    }
  };

  const verificationRequiredResponse = (res) =>
    res.status(403).json({
      code: 'VERIFICATION_REQUIRED',
      message:
        'Unusual login activity was detected. If this account exists, a 6-digit verification code has been sent to its registered email address.',
    });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      const rate = loginIpLimiter.hit(`login:${clientIp}`);
      if (!rate.allowed) {
        return res.status(429).json({
          message: `Too many sign-in attempts. Please wait ${rate.retryAfterSec} seconds and try again.`,
        });
      }

      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      const rememberMe = req.body?.rememberMe !== false;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
      }

      const user = await User.findOne({ email }).select(USER_SECURITY_SELECT);
      if (!user) {
        // Equalize timing and mirror threshold behavior to avoid email enumeration
        await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
        const fakeState = unknownEmailFailures.hit(`unknown:${clientIp}:${email}`);
        if (fakeState.count >= FAILED_LOGIN_THRESHOLD) {
          return verificationRequiredResponse(res);
        }
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      user.security = user.security || {};
      const alreadyNeedsVerification =
        Boolean(user.security.verificationRequired) ||
        (user.security.failedLoginAttempts || 0) >= FAILED_LOGIN_THRESHOLD;

      if (alreadyNeedsVerification) {
        // Verify password timing neutrally, keep verification gate active until verified
        await user.matchPassword(password);
        await issueVerificationChallenge(user);
        return verificationRequiredResponse(res);
      }

      const ok = await user.matchPassword(password);
      if (!ok) {
        const nextCount = (user.security.failedLoginAttempts || 0) + 1;
        user.security.failedLoginAttempts = nextCount;
        if (nextCount >= FAILED_LOGIN_THRESHOLD) {
          await issueVerificationChallenge(user, { forceSend: true });
          return verificationRequiredResponse(res);
        }
        await user.save();
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      // Successful login resets failed login counter
      user.security.failedLoginAttempts = 0;
      user.security.verificationRequired = false;
      user.security.verificationCodeHash = null;
      user.security.verificationCodeExpiresAt = null;
      user.security.verificationAttempts = 0;
      await user.save();
      unknownEmailFailures.reset(`unknown:${clientIp}:${email}`);

      const { token, sessionId } = await createSessionForUser(req, res, user._id, rememberMe);
      return res.json({
        user: user.toSafeObject(),
        token,
        sessionId,
      });
    } catch (err) {
      console.error('[Auth] Login error:', err.message);
      return res.status(500).json({ message: 'Login failed.' });
    }
  });

  // Verify identity after 6 consecutive failed sign-in attempts
  app.post('/api/auth/verify-login', async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      const rate = verifyIpLimiter.hit(`verify:${clientIp}`);
      if (!rate.allowed) {
        return res.status(429).json({
          message: `Too many verification attempts. Please wait ${rate.retryAfterSec} seconds.`,
        });
      }

      const email = String(req.body?.email || '').trim().toLowerCase();
      const code = String(req.body?.code || '').trim();
      const rememberMe = req.body?.rememberMe !== false;

      if (!email || !/^\d{6}$/.test(code)) {
        return res.status(400).json({ message: 'Enter your email and the 6-digit verification code.' });
      }

      const user = await User.findOne({ email }).select(USER_SECURITY_SELECT);
      if (!user || !user.security?.verificationRequired || !user.security?.verificationCodeHash) {
        return res.status(401).json({ message: 'Invalid or expired verification code.' });
      }

      const now = Date.now();
      const expiresAt = user.security.verificationCodeExpiresAt
        ? new Date(user.security.verificationCodeExpiresAt).getTime()
        : 0;

      if (!expiresAt || now > expiresAt) {
        user.security.verificationCodeHash = null;
        user.security.verificationCodeExpiresAt = null;
        user.security.verificationAttempts = 0;
        await user.save();
        return res.status(401).json({ message: 'Invalid or expired verification code.' });
      }

      if ((user.security.verificationAttempts || 0) >= MAX_VERIFICATION_ATTEMPTS) {
        user.security.verificationCodeHash = null;
        user.security.verificationCodeExpiresAt = null;
        user.security.verificationAttempts = 0;
        await user.save();
        return res.status(401).json({
          message: 'Too many incorrect codes. Please request a new verification code.',
        });
      }

      const candidateHash = hashSecuritySecret(jwtSecret, `verify:${user._id}`, code);
      const matched = timingSafeHexEqual(candidateHash, user.security.verificationCodeHash);

      if (!matched) {
        user.security.verificationAttempts = (user.security.verificationAttempts || 0) + 1;
        if (user.security.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
          user.security.verificationCodeHash = null;
          user.security.verificationCodeExpiresAt = null;
        }
        await user.save();
        return res.status(401).json({ message: 'Invalid or expired verification code.' });
      }

      // Identity verified — clear suspicious-login state and issue fresh session
      user.security.failedLoginAttempts = 0;
      user.security.verificationRequired = false;
      user.security.verificationCodeHash = null;
      user.security.verificationCodeExpiresAt = null;
      user.security.verificationAttempts = 0;
      await user.save();
      unknownEmailFailures.reset(`unknown:${clientIp}:${email}`);

      const { token, sessionId } = await createSessionForUser(req, res, user._id, rememberMe);
      return res.json({
        user: user.toSafeObject(),
        token,
        sessionId,
      });
    } catch (err) {
      console.error('[Auth] Verify login error:', err.message);
      return res.status(500).json({ message: 'Verification failed.' });
    }
  });

  // Resend verification code (cooldown-enforced, anti-enumeration)
  app.post('/api/auth/resend-verification', async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      const rate = resendIpLimiter.hit(`resend:${clientIp}`);
      if (!rate.allowed) {
        return res.status(429).json({
          message: `Please wait ${rate.retryAfterSec} seconds before requesting another code.`,
        });
      }

      const email = String(req.body?.email || '').trim().toLowerCase();
      if (!email) {
        return res.status(400).json({ message: 'Email address is required.' });
      }

      const user = await User.findOne({ email }).select(USER_SECURITY_SELECT);
      if (user && user.security?.verificationRequired) {
        await issueVerificationChallenge(user, { forceSend: false });
      }

      return res.json({
        message: 'If verification is pending for this account, a new code has been sent.',
      });
    } catch (err) {
      console.error('[Auth] Resend verification error:', err.message);
      return res.status(500).json({ message: 'Failed to resend verification code.' });
    }
  });

  // Secure account if user does not recognize failed login attempts:
  // requires valid verification code, revokes ALL active sessions, and optionally sets a new password.
  app.post('/api/auth/secure-account', async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      const rate = verifyIpLimiter.hit(`secure:${clientIp}`);
      if (!rate.allowed) {
        return res.status(429).json({
          message: `Too many requests. Please wait ${rate.retryAfterSec} seconds.`,
        });
      }

      const email = String(req.body?.email || '').trim().toLowerCase();
      const code = String(req.body?.code || '').trim();
      const newPassword = String(req.body?.newPassword || '');

      if (!email || !/^\d{6}$/.test(code)) {
        return res.status(400).json({ message: 'Enter your email and the 6-digit verification code.' });
      }
      if (newPassword && newPassword.length < 8) {
        return res.status(400).json({ message: 'New password must be at least 8 characters.' });
      }

      const user = await User.findOne({ email }).select(USER_SECURITY_SELECT);
      if (!user || !user.security?.verificationRequired || !user.security?.verificationCodeHash) {
        return res.status(401).json({ message: 'Invalid or expired verification code.' });
      }

      const expiresAt = user.security.verificationCodeExpiresAt
        ? new Date(user.security.verificationCodeExpiresAt).getTime()
        : 0;
      if (!expiresAt || Date.now() > expiresAt) {
        return res.status(401).json({ message: 'Invalid or expired verification code.' });
      }

      const candidateHash = hashSecuritySecret(jwtSecret, `verify:${user._id}`, code);
      if (!timingSafeHexEqual(candidateHash, user.security.verificationCodeHash)) {
        user.security.verificationAttempts = (user.security.verificationAttempts || 0) + 1;
        await user.save();
        return res.status(401).json({ message: 'Invalid or expired verification code.' });
      }

      // Revoke ALL active sessions for this user
      await Session.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date(), previousRefreshTokenHash: null, previousTokenGraceUntil: null } }
      );

      if (newPassword) {
        user.passwordHash = await bcrypt.hash(newPassword, 10);
      }
      user.security.failedLoginAttempts = 0;
      user.security.verificationRequired = false;
      user.security.verificationCodeHash = null;
      user.security.verificationCodeExpiresAt = null;
      user.security.verificationAttempts = 0;
      await user.save();
      clearRefreshCookie(res);

      return res.json({
        message: newPassword
          ? 'Your account has been secured. All previous sessions were signed out and your password was updated.'
          : 'Your account has been secured and all active sessions were signed out.',
      });
    } catch (err) {
      console.error('[Auth] Secure account error:', err.message);
      return res.status(500).json({ message: 'Failed to secure account.' });
    }
  });

  // Refresh short-lived access token using HttpOnly rotating refresh cookie
  app.post('/api/auth/refresh', async (req, res) => {
    try {
      const cookies = parseCookies(req.headers.cookie || '');
      const rawRefresh = cookies[REFRESH_COOKIE_NAME];
      if (!rawRefresh) {
        return res.status(401).json({ message: 'No active session cookie.' });
      }

      const now = new Date();
      const refreshHash = hashRefreshToken(rawRefresh);

      // 1. Primary lookup by current active refresh hash
      let session = await Session.findOne({
        refreshTokenHash: refreshHash,
        revokedAt: null,
        expiresAt: { $gt: now },
      });

      let usedGraceToken = false;

      // 2. Check if this is a recently rotated token inside the 15s concurrency grace window
      if (!session) {
        const prevSession = await Session.findOne({
          previousRefreshTokenHash: refreshHash,
          revokedAt: null,
          expiresAt: { $gt: now },
        });

        if (prevSession) {
          if (prevSession.previousTokenGraceUntil && prevSession.previousTokenGraceUntil > now) {
            // Legitimate overlapping/interrupted refresh inside grace window
            session = prevSession;
            usedGraceToken = true;
          } else {
            // Replay of an old rotated refresh token AFTER grace window -> revoke compromised session
            prevSession.revokedAt = now;
            prevSession.previousRefreshTokenHash = null;
            prevSession.previousTokenGraceUntil = null;
            await prevSession.save();
            clearRefreshCookie(res);
            return res.status(401).json({ message: 'Refresh token reuse detected. Session revoked.' });
          }
        }
      }

      if (!session) {
        clearRefreshCookie(res);
        return res.status(401).json({ message: 'Session expired or revoked. Please sign in again.' });
      }

      const user = await User.findById(session.userId);
      if (!user) {
        session.revokedAt = now;
        await session.save();
        clearRefreshCookie(res);
        return res.status(401).json({ message: 'User account not found.' });
      }

      // Rolling 14-day expiration kept consistent in BOTH MongoDB and cookie
      if (session.rememberMe) {
        session.expiresAt = new Date(now.getTime() + REMEMBER_ME_MS);
      }

      if (usedGraceToken) {
        // Issue a fresh access token without destroying the newer rotated token hash
        await session.save();
        const token = signAccessToken(user._id, session._id);
        return res.json({
          user: user.toSafeObject(),
          token,
          sessionId: session._id.toString(),
        });
      }

      // Standard refresh-token rotation with 15s grace window for previous hash
      const nextRawRefresh = crypto.randomBytes(48).toString('hex');
      session.previousRefreshTokenHash = session.refreshTokenHash;
      session.previousTokenGraceUntil = new Date(now.getTime() + ROTATION_GRACE_MS);
      session.refreshTokenHash = hashRefreshToken(nextRawRefresh);
      await session.save();

      setRefreshCookie(res, nextRawRefresh, session.rememberMe);
      const token = signAccessToken(user._id, session._id);
      return res.json({
        user: user.toSafeObject(),
        token,
        sessionId: session._id.toString(),
      });
    } catch (err) {
      console.error('[Auth] Refresh error:', err.message);
      return res.status(500).json({ message: 'Session renewal failed.' });
    }
  });

  // Logout revokes ONLY the current device's session (other devices stay signed in)
  app.post('/api/auth/logout', async (req, res) => {
    try {
      const cookies = parseCookies(req.headers.cookie || '');
      const rawRefresh = cookies[REFRESH_COOKIE_NAME];
      if (rawRefresh) {
        const refreshHash = hashRefreshToken(rawRefresh);
        await Session.updateOne(
          {
            $or: [{ refreshTokenHash: refreshHash }, { previousRefreshTokenHash: refreshHash }],
            revokedAt: null,
          },
          {
            $set: {
              revokedAt: new Date(),
              previousRefreshTokenHash: null,
              previousTokenGraceUntil: null,
            },
          }
        );
      }

      const authHeader = req.headers.authorization || '';
      if (authHeader.startsWith('Bearer ')) {
        const token = authHeader.slice(7).trim();
        if (token) {
          try {
            const payload = jwt.verify(token, jwtSecret, { ignoreExpiration: true });
            if (payload?.sid && isValidObjectId(String(payload.sid)) && payload?.sub && isValidObjectId(String(payload.sub))) {
              await Session.updateOne(
                { _id: payload.sid, userId: payload.sub, revokedAt: null },
                { $set: { revokedAt: new Date() } }
              );
            }
            if (payload?.jti && payload?.sub && isValidObjectId(String(payload.sub))) {
              const expiresAt = payload.exp
                ? new Date(payload.exp * 1000)
                : new Date(Date.now() + 24 * 60 * 60 * 1000);
              await RevokedToken.updateOne(
                { jti: payload.jti },
                { $setOnInsert: { jti: payload.jti, userId: payload.sub, expiresAt } },
                { upsert: true }
              );
            }
          } catch {
            // Invalid bearer token — still clear cookie and return ok
          }
        }
      }

      clearRefreshCookie(res);
      return res.json({ message: 'Logged out successfully.' });
    } catch (err) {
      console.error('[Auth] Logout error:', err.message);
      clearRefreshCookie(res);
      return res.status(500).json({ message: 'Logout failed.' });
    }
  });

  // Real-world account security endpoints (no routine activity tracking)
  app.post('/api/auth/change-password', requireAuth, async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      const rate = verifyIpLimiter.hit(`pwchange:${req.user._id}:${clientIp}`);
      if (!rate.allowed) {
        return res.status(429).json({
          message: `Too many requests. Please wait ${rate.retryAfterSec} seconds.`,
        });
      }

      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');
      const signOutOthers = req.body?.signOutOthers !== false;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Current and new passwords are required.' });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({ message: 'New password must be at least 8 characters.' });
      }
      if (newPassword === currentPassword) {
        return res.status(400).json({ message: 'New password must be different from your current password.' });
      }

      const user = await User.findById(req.user._id).select(USER_SECURITY_SELECT);
      if (!user) return res.status(404).json({ message: 'Account not found.' });

      const matches = await user.matchPassword(currentPassword);
      if (!matches) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }

      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.security = user.security || {};
      user.security.failedLoginAttempts = 0;
      user.security.verificationRequired = false;
      user.security.verificationCodeHash = null;
      user.security.verificationCodeExpiresAt = null;
      user.security.verificationAttempts = 0;
      await user.save();

      if (signOutOthers) {
        const filter = { userId: user._id, revokedAt: null };
        if (req.sessionId && isValidObjectId(String(req.sessionId))) {
          filter._id = { $ne: req.sessionId };
        }
        await Session.updateMany(filter, {
          $set: { revokedAt: new Date(), previousRefreshTokenHash: null, previousTokenGraceUntil: null },
        });
      }

      return res.json({
        message: signOutOthers
          ? 'Password updated and other devices signed out.'
          : 'Password updated.',
      });
    } catch (err) {
      console.error('[Auth] Change password error:', err.message);
      return res.status(500).json({ message: 'Failed to update password.' });
    }
  });

  app.post('/api/auth/sign-out-all', requireAuth, async (req, res) => {
    try {
      const includeCurrent = Boolean(req.body?.includeCurrent);
      const filter = { userId: req.user._id, revokedAt: null };
      if (!includeCurrent && req.sessionId && isValidObjectId(String(req.sessionId))) {
        filter._id = { $ne: req.sessionId };
      }

      await Session.updateMany(filter, {
        $set: { revokedAt: new Date(), previousRefreshTokenHash: null, previousTokenGraceUntil: null },
      });

      if (includeCurrent) {
        clearRefreshCookie(res);
      }

      return res.json({
        message: includeCurrent ? 'Signed out of all devices.' : 'Signed out of all other devices.',
      });
    } catch (err) {
      console.error('[Auth] Sign out all error:', err.message);
      return res.status(500).json({ message: 'Failed to sign out devices.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    return res.json({ user: req.user.toSafeObject() });
  });

  app.patch('/api/auth/me', requireAuth, async (req, res) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found.' });

      if (typeof req.body?.name === 'string') {
        const trimmed = req.body.name.trim();
        if (trimmed.length < 2) {
          return res.status(400).json({ message: 'Name must be at least 2 characters.' });
        }
        user.name = trimmed.slice(0, 100);
      }

      if (req.body?.settings && typeof req.body.settings === 'object' && !Array.isArray(req.body.settings)) {
        if (typeof req.body.settings.archiveTitle === 'string') {
          user.settings.archiveTitle = req.body.settings.archiveTitle.trim().slice(0, 60) || 'Graveyard';
        }
        if (typeof req.body.settings.ownerLabel === 'string') {
          user.settings.ownerLabel = req.body.settings.ownerLabel.trim().slice(0, 60);
        }
        if (typeof req.body.settings.sidebarCollapsed === 'boolean') {
          user.settings.sidebarCollapsed = req.body.settings.sidebarCollapsed;
        }
        if (req.body.settings.theme !== undefined) {
          if (!['light', 'dark', 'system'].includes(req.body.settings.theme)) {
            return res.status(400).json({ message: 'Invalid theme preference.' });
          }
          user.settings.theme = req.body.settings.theme;
        }
        if (req.body.settings.accentColor !== undefined) {
          const hex = String(req.body.settings.accentColor).trim().toLowerCase();
          if (!/^#[0-9a-f]{6}$/.test(hex)) {
            return res.status(400).json({ message: 'Accent color must be a valid 6-digit hex color (e.g. #1c1c1a).' });
          }
          user.settings.accentColor = hex;
        }
        if (req.body.settings.contrast !== undefined) {
          if (!['standard', 'high'].includes(req.body.settings.contrast)) {
            return res.status(400).json({ message: 'Invalid contrast preference.' });
          }
          user.settings.contrast = req.body.settings.contrast;
        }
        if (req.body.settings.planningCycle !== undefined) {
          if (!['daily', 'weekly', 'monthly'].includes(req.body.settings.planningCycle)) {
            return res.status(400).json({ message: 'Invalid planning cycle.' });
          }
          user.settings.planningCycle = req.body.settings.planningCycle;
        }
        if (Array.isArray(req.body.settings.goals)) {
          user.settings.goals = req.body.settings.goals.slice(0, 30).map((g) => ({
            id: String(g?.id || `goal-${Date.now()}`).slice(0, 64),
            title: String(g?.title || '').trim().slice(0, 120),
            description: String(g?.description || '').trim().slice(0, 400),
            targetDate: String(g?.targetDate || '').trim().slice(0, 20),
            milestones: Array.isArray(g?.milestones)
              ? g.milestones.slice(0, 40).map((m) => ({
                  id: String(m?.id || `ms-${Date.now()}`).slice(0, 64),
                  title: String(m?.title || '').trim().slice(0, 140),
                  description: String(m?.description || '').trim().slice(0, 300),
                  targetDate: String(m?.targetDate || '').trim().slice(0, 20),
                  completed: Boolean(m?.completed),
                  completedAt: String(m?.completedAt || '').trim().slice(0, 30),
                })).filter((m) => m.title)
              : [],
          })).filter((g) => g.title);
          user.markModified('settings.goals');
        }
      }

      await user.save();
      return res.json({ user: user.toSafeObject() });
    } catch (err) {
      console.error('[Auth] Profile update error:', err.message);
      return res.status(500).json({ message: 'Failed to update profile.' });
    }
  });

  // ===== PROTECTED WORKSPACE & BACKUP ENDPOINTS =====
  app.get('/api/archive', requireAuth, async (req, res) => {
    try {
      const workspace = await getUserWorkspace(req.user._id);
      return res.json({
        ...workspace,
        user: req.user.toSafeObject(),
        storage: 'mongodb',
      });
    } catch (err) {
      console.error('[Archive] Load error:', err.message);
      return res.status(500).json({ message: 'Failed to load workspace.' });
    }
  });

  app.get('/api/archive/export', requireAuth, async (req, res) => {
    try {
      // Strictly export ONLY the authenticated user's data; ignore any userId query params
      const backup = await exportUserWorkspace(req.user._id);
      const dateStr = new Date().toISOString().split('T')[0];
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="graveyard-workspace-backup-${dateStr}.json"`);
      return res.status(200).send(JSON.stringify(backup, null, 2));
    } catch (err) {
      console.error('[Archive] Export error:', err.message);
      return res.status(500).json({ message: 'Failed to export workspace.' });
    }
  });

  app.post('/api/archive/import', requireAuth, async (req, res) => {
    try {
      const result = await importUserWorkspace(req.user._id, req.body);
      return res.json({
        message: result.message,
        imported: result.imported,
        skipped: result.skipped,
        errors: result.errors,
        ...result.workspace,
      });
    } catch (err) {
      const status = err.statusCode || 400;
      return res.status(status).json({
        message: err.message || 'Import failed.',
        errors: err.details || [err.message || 'Import failed.'],
      });
    }
  });

  // Optional, explicitly user-initiated starter template loader (never runs on signup)
  app.post('/api/archive/load-sample', requireAuth, async (req, res) => {
    try {
      const result = await loadSampleWorkspaceForUser(req.user._id);
      return res.json({
        message: 'Sample template records loaded into your workspace.',
        imported: result.imported,
        skipped: result.skipped,
        errors: result.errors,
        ...result.workspace,
      });
    } catch (err) {
      console.error('[Archive] Load sample error:', err.message);
      return res.status(500).json({ message: 'Failed to load sample template.' });
    }
  });

  // Dashboard summary computed exclusively from the authenticated user's MongoDB records
  app.get('/api/dashboard/stats', requireAuth, async (req, res) => {
    try {
      const userId = req.user._id;
      const [companies, projects, jobs, opportunities, skills, learningLogs, ideas] = await Promise.all([
        Company.countDocuments({ userId }),
        Project.countDocuments({ userId }),
        Job.countDocuments({ userId }),
        Opportunity.countDocuments({ userId }),
        Skill.countDocuments({ userId }),
        LearningLog.countDocuments({ userId }),
        Idea.countDocuments({ userId }),
      ]);
      return res.json({ companies, projects, jobs, opportunities, skills, learningLogs, ideas });
    } catch (err) {
      console.error('[Dashboard] Stats error:', err.message);
      return res.status(500).json({ message: 'Failed to compute dashboard statistics.' });
    }
  });

  // ===== USER-ISOLATED COLLECTION ROUTER FACTORY =====
  function createMongoCollectionRouter(Model, config) {
    const {
      entityType,
      nameField,
      label,
      hasSlug = true,
      requiredFields = [],
      searchFields = [],
      allowedSortFields = ['updatedAt', 'createdAt', 'priority', 'status'],
      extraFilterFields = [],
    } = config;

    const router = express.Router();
    router.use(requireAuth);

    const buildOwnerLookup = (idOrSlug, userId) => {
      if (isValidObjectId(idOrSlug)) {
        return { _id: idOrSlug, userId };
      }
      if (hasSlug) {
        return { slug: idOrSlug, userId };
      }
      return null;
    };

    const validateJobRelations = async (body, userId) => {
      if (body.companyId !== undefined && body.companyId !== null && body.companyId !== '') {
        if (!isValidObjectId(String(body.companyId))) {
          return { error: 'Invalid companyId format.' };
        }
        const comp = await Company.findOne({ _id: body.companyId, userId }).lean();
        if (!comp) {
          return { error: 'Referenced company not found in your workspace.' };
        }
        body.companyId = comp._id;
        body.company = comp.name;
      } else if (body.companyId === '') {
        body.companyId = null;
      }

      if (body.prep && Array.isArray(body.prep.relevantProjectIds) && body.prep.relevantProjectIds.length > 0) {
        const requestedIds = [...new Set(body.prep.relevantProjectIds.map(String))];
        for (const pid of requestedIds) {
          if (!isValidObjectId(pid)) {
            return { error: `Invalid project reference ID: ${pid}` };
          }
        }
        const ownedCount = await Project.countDocuments({ _id: { $in: requestedIds }, userId });
        if (ownedCount !== requestedIds.length) {
          return { error: 'One or more referenced projects do not belong to your workspace.' };
        }
        body.prep.relevantProjectIds = requestedIds;
      }

      return { error: null };
    };

    const validateProjectRelations = async (body, userId) => {
      if (Array.isArray(body.skillLinks) && body.skillLinks.length > 0) {
        const linkedIds = body.skillLinks
          .map((l) => (l?.skillId ? String(l.skillId) : null))
          .filter(Boolean);
        if (linkedIds.length > 0) {
          const validObjectIds = linkedIds.filter(isValidObjectId);
          if (validObjectIds.length !== linkedIds.length) {
            return { error: 'Invalid skill reference ID.' };
          }
          const uniqueIds = [...new Set(validObjectIds)];
          const ownedCount = await Skill.countDocuments({ _id: { $in: uniqueIds }, userId });
          if (ownedCount !== uniqueIds.length) {
            return { error: 'One or more referenced skills do not belong to your workspace.' };
          }
        }
      }
      return { error: null };
    };

    // GET list (strictly userId-scoped)
    router.get('/', async (req, res) => {
      try {
        const filter = { userId: req.user._id };

        if (req.query.status && req.query.status !== 'all' && req.query.status !== 'All') {
          filter.status = new RegExp(`^${escapeRegex(String(req.query.status))}$`, 'i');
        }

        if (entityType === 'job' && req.query.companyId) {
          if (!isValidObjectId(String(req.query.companyId))) {
            return res.status(400).json({ message: 'Invalid companyId filter.' });
          }
          filter.companyId = req.query.companyId;
        }

        for (const f of extraFilterFields) {
          if (req.query[f] && req.query[f] !== 'all' && req.query[f] !== 'All') {
            filter[f] = new RegExp(`^${escapeRegex(String(req.query[f]))}$`, 'i');
          }
        }

        if (req.query.search && searchFields.length > 0) {
          const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
          filter.$or = searchFields.map((field) => ({ [field]: rx }));
        }

        const sortBy = allowedSortFields.includes(String(req.query.sortBy))
          ? String(req.query.sortBy)
          : 'updatedAt';
        const sortDir = String(req.query.sortDir).toLowerCase() === 'asc' ? 1 : -1;

        const items = await Model.find(filter)
          .sort({ [sortBy]: sortDir })
          .lean();

        return res.json(items.map(serializeDoc));
      } catch (err) {
        console.error(`[${label}] List error:`, err.message);
        return res.status(500).json({ message: `Failed to fetch ${label.toLowerCase()} records.` });
      }
    });

    // GET single record (by ID or slug, strictly userId-scoped)
    router.get('/:idOrSlug', async (req, res) => {
      try {
        const query = buildOwnerLookup(req.params.idOrSlug, req.user._id);
        if (!query) {
          return res.status(400).json({ message: `Invalid ${label.toLowerCase()} ID.` });
        }
        const item = await Model.findOne(query).lean();
        if (!item) return res.status(404).json({ message: `${label} not found.` });
        return res.json(serializeDoc(item));
      } catch (err) {
        console.error(`[${label}] Read error:`, err.message);
        return res.status(500).json({ message: `Failed to load ${label.toLowerCase()}.` });
      }
    });

    // POST create (always sets userId from authenticated session)
    router.post('/', async (req, res) => {
      try {
        const body = stripOwnershipAndMeta(req.body);

        for (const field of requiredFields) {
          if (!String(body[field] || '').trim()) {
            return res.status(400).json({ message: `${label} ${field} is required.` });
          }
        }

        if (entityType === 'job') {
          const { error } = await validateJobRelations(body, req.user._id);
          if (error) return res.status(400).json({ message: error });
        }
        if (entityType === 'project') {
          const { error } = await validateProjectRelations(body, req.user._id);
          if (error) return res.status(400).json({ message: error });
        }

        if (entityType === 'skill') {
          const lower = String(body.name).trim().toLowerCase();
          const existing = await Skill.findOne({ userId: req.user._id, nameLower: lower }).lean();
          if (existing) {
            return res.status(200).json(serializeDoc(existing));
          }
          body.nameLower = lower;
        }

        const displayName = String(body[nameField] || body.name || body.title || label).trim();
        if (hasSlug) {
          body.slug = await generateUniqueSlug(Model, req.user._id, body.slug || displayName);
        }

        body.userId = req.user._id;
        body.priority = body.priority || 'Medium';

        const created = await Model.create(body);
        return res.status(201).json(serializeDoc(created));
      } catch (err) {
        if (err.code === 11000) {
          return res.status(409).json({ message: `${label} with that identifier already exists.` });
        }
        if (err.name === 'ValidationError' || err.name === 'CastError') {
          return res.status(400).json({ message: err.message });
        }
        console.error(`[${label}] Create error:`, err.message);
        return res.status(500).json({ message: `Failed to create ${label.toLowerCase()}.` });
      }
    });

    // PATCH / PUT update (strictly userId-scoped)
    const handleUpdate = async (req, res) => {
      try {
        const query = buildOwnerLookup(req.params.id, req.user._id);
        if (!query) {
          return res.status(400).json({ message: `Invalid ${label.toLowerCase()} ID.` });
        }

        const existing = await Model.findOne(query);
        if (!existing) {
          return res.status(404).json({ message: `${label} not found.` });
        }

        const prevStatus = existing.status;
        const prevName = existing[nameField];
        const patch = stripOwnershipAndMeta(req.body);

        if (entityType === 'job') {
          const { error } = await validateJobRelations(patch, req.user._id);
          if (error) return res.status(400).json({ message: error });
        }
        if (entityType === 'project') {
          const { error } = await validateProjectRelations(patch, req.user._id);
          if (error) return res.status(400).json({ message: error });
        }

        if (hasSlug && patch.slug && patch.slug !== existing.slug) {
          patch.slug = await generateUniqueSlug(Model, req.user._id, patch.slug, existing._id);
        }

        if (entityType === 'skill' && typeof patch.name === 'string') {
          patch.nameLower = patch.name.trim().toLowerCase();
        }

        // Safely merge nested objects so partial edits preserve unchanged fields
        const NESTED_MERGE_KEYS = ['docs', 'prep', 'prepSections'];
        for (const [key, val] of Object.entries(patch)) {
          if (
            NESTED_MERGE_KEYS.includes(key) &&
            val &&
            typeof val === 'object' &&
            !Array.isArray(val)
          ) {
            const currentVal = existing.get(key);
            const baseObj =
              currentVal && typeof currentVal.toObject === 'function'
                ? currentVal.toObject({ flattenMaps: true })
                : currentVal && typeof currentVal === 'object'
                ? { ...currentVal }
                : {};
            existing.set(key, { ...baseObj, ...val });
            if (key === 'prepSections') existing.markModified('prepSections');
          } else {
            existing.set(key, val);
          }
        }
        existing.userId = req.user._id; // enforce ownership immutability
        await existing.save();

        // Propagate renamed company name to linked job applications owned by the same user
        if (entityType === 'company' && existing.name && existing.name !== prevName) {
          await Job.updateMany(
            { userId: req.user._id, companyId: existing._id },
            { $set: { company: existing.name } }
          );
        }

        return res.json(serializeDoc(existing));
      } catch (err) {
        if (err.code === 11000) {
          return res.status(409).json({ message: `Duplicate ${label.toLowerCase()} identifier.` });
        }
        if (err.name === 'ValidationError' || err.name === 'CastError') {
          return res.status(400).json({ message: err.message });
        }
        console.error(`[${label}] Update error:`, err.message);
        return res.status(500).json({ message: `Failed to update ${label.toLowerCase()}.` });
      }
    };

    router.patch('/:id', handleUpdate);
    router.put('/:id', handleUpdate);

    // Optional project archive shortcut
    if (entityType === 'project') {
      router.patch('/:id/archive', async (req, res) => {
        try {
          if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid project ID.' });
          }
          const project = await Model.findOne({ _id: req.params.id, userId: req.user._id });
          if (!project) return res.status(404).json({ message: 'Project not found.' });
          project.status = 'Archived';
          project.archivedAt = new Date();
          await project.save();
          return res.json(serializeDoc(project));
        } catch (err) {
          console.error('[Project] Archive error:', err.message);
          return res.status(500).json({ message: 'Failed to archive project.' });
        }
      });
    }

    // DELETE (strictly userId-scoped)
    router.delete('/:id', async (req, res) => {
      try {
        if (!isValidObjectId(req.params.id)) {
          return res.status(400).json({ message: `Invalid ${label.toLowerCase()} ID.` });
        }
        const removed = await Model.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!removed) return res.status(404).json({ message: `${label} not found.` });

        return res.json({ message: `${label} removed.`, _id: removed._id.toString() });
      } catch (err) {
        console.error(`[${label}] Delete error:`, err.message);
        return res.status(500).json({ message: `Failed to delete ${label.toLowerCase()}.` });
      }
    });

    return router;
  }

  app.use(
    '/api/companies',
    createMongoCollectionRouter(Company, {
      entityType: 'company',
      nameField: 'name',
      label: 'Company',
      hasSlug: true,
      requiredFields: ['name'],
      searchFields: ['name', 'industry', 'location', 'researchNotes'],
      allowedSortFields: ['updatedAt', 'createdAt', 'name', 'priority'],
    })
  );

  app.use(
    '/api/projects',
    createMongoCollectionRouter(Project, {
      entityType: 'project',
      nameField: 'name',
      label: 'Project',
      hasSlug: true,
      requiredFields: ['name'],
      searchFields: ['name', 'shortDescription', 'category', 'technologies', 'tags'],
      allowedSortFields: ['updatedAt', 'createdAt', 'name', 'status', 'priority', 'startDate'],
      extraFilterFields: ['category', 'type'],
    })
  );

  app.use(
    '/api/jobs',
    createMongoCollectionRouter(Job, {
      entityType: 'job',
      nameField: 'title',
      label: 'Application',
      hasSlug: true,
      requiredFields: ['title'],
      searchFields: ['title', 'company', 'roleCategory', 'location', 'description'],
      allowedSortFields: ['updatedAt', 'createdAt', 'title', 'status', 'priority', 'deadline'],
      extraFilterFields: ['workMode'],
    })
  );

  app.use(
    '/api/opportunities',
    createMongoCollectionRouter(Opportunity, {
      entityType: 'opportunity',
      nameField: 'name',
      label: 'Opportunity',
      hasSlug: true,
      requiredFields: ['name'],
      searchFields: ['name', 'organization', 'category', 'description'],
      allowedSortFields: ['updatedAt', 'createdAt', 'name', 'status', 'priority', 'deadline'],
      extraFilterFields: ['category', 'workMode'],
    })
  );

  app.use(
    '/api/skills',
    createMongoCollectionRouter(Skill, {
      entityType: 'skill',
      nameField: 'name',
      label: 'Skill',
      hasSlug: false,
      requiredFields: ['name'],
      searchFields: ['name', 'category', 'notes'],
      allowedSortFields: ['updatedAt', 'createdAt', 'name', 'category', 'proficiency'],
      extraFilterFields: ['category', 'proficiency'],
    })
  );

  app.use(
    '/api/ideas',
    createMongoCollectionRouter(Idea, {
      entityType: 'idea',
      nameField: 'title',
      label: 'Idea',
      hasSlug: true,
      requiredFields: ['title'],
      searchFields: ['title', 'problem', 'description', 'notes'],
      allowedSortFields: ['updatedAt', 'createdAt', 'title', 'status', 'priority'],
    })
  );

  app.use(
    '/api/learningLogs',
    createMongoCollectionRouter(LearningLog, {
      entityType: 'learning',
      nameField: 'title',
      label: 'Learning Record',
      hasSlug: false,
      requiredFields: ['title'],
      searchFields: ['title', 'summary', 'takeaways', 'type'],
      allowedSortFields: ['updatedAt', 'createdAt', 'title', 'status', 'priority', 'date'],
      extraFilterFields: ['type'],
    })
  );

  // Per-user skill categories
  app.get('/api/skill-categories', requireAuth, async (req, res) => {
    try {
      const cats = await SkillCategory.find({ userId: req.user._id }).sort({ name: 1 }).lean();
      return res.json(cats.map((c) => c.name));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load skill categories.' });
    }
  });

  app.post('/api/skill-categories', requireAuth, async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim().slice(0, 80);
      if (!name) return res.status(400).json({ message: 'Category name is required.' });
      const lower = name.toLowerCase();
      await SkillCategory.updateOne(
        { userId: req.user._id, nameLower: lower },
        { $setOnInsert: { userId: req.user._id, name, nameLower: lower } },
        { upsert: true }
      );
      const cats = await SkillCategory.find({ userId: req.user._id }).sort({ name: 1 }).lean();
      return res.status(201).json(cats.map((c) => c.name));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to add skill category.' });
    }
  });

  app.delete('/api/skill-categories/:name', requireAuth, async (req, res) => {
    try {
      const target = decodeURIComponent(req.params.name).trim().toLowerCase();
      await SkillCategory.deleteOne({ userId: req.user._id, nameLower: target });
      const cats = await SkillCategory.find({ userId: req.user._id }).sort({ name: 1 }).lean();
      return res.json(cats.map((c) => c.name));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to delete skill category.' });
    }
  });

  app.use(
    '/api/dream-jobs',
    createMongoCollectionRouter(DreamJob, {
      entityType: 'dreamJob',
      nameField: 'title',
      label: 'Dream Job',
      hasSlug: false,
      requiredFields: ['title'],
      searchFields: ['title', 'companyName', 'description', 'location'],
      allowedSortFields: ['updatedAt', 'createdAt', 'title', 'priority'],
    })
  );

  app.use(
    '/api/achievements',
    createMongoCollectionRouter(Achievement, {
      entityType: 'achievement',
      nameField: 'title',
      label: 'Achievement',
      hasSlug: false,
      requiredFields: ['title'],
      searchFields: ['title', 'description', 'category', 'reflection'],
      allowedSortFields: ['updatedAt', 'createdAt', 'completedAt', 'title'],
    })
  );

  // ===== TASKS (Daily / Weekly / Monthly Quests & Project Tasks) =====
  app.get('/api/tasks', requireAuth, async (req, res) => {
    try {
      const filter = { userId: req.user._id };
      if (req.query.projectId && isValidObjectId(String(req.query.projectId))) {
        filter.projectId = String(req.query.projectId);
      }
      if (req.query.completed === 'true') filter.completed = true;
      if (req.query.completed === 'false') filter.completed = false;
      const tasks = await Task.find(filter).sort({ order: 1, createdAt: 1 }).lean();
      return res.json(tasks.map(serializeDoc));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load tasks.' });
    }
  });

  app.get('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid task ID.' });
      }
      const task = await Task.findOne({ _id: req.params.id, userId: req.user._id }).lean();
      if (!task) return res.status(404).json({ message: 'Task not found.' });
      return res.json(serializeDoc(task));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load task.' });
    }
  });

  app.post('/api/tasks', requireAuth, async (req, res) => {
    try {
      const title = String(req.body?.title || '').trim().slice(0, 200);
      if (!title) return res.status(400).json({ message: 'Task title is required.' });

      const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.todayKey || '')
        ? req.body.todayKey
        : formatLocalDate();
      const plannedDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.plannedDate || '')
        ? req.body.plannedDate
        : todayKey;

      let projectId = null;
      if (req.body?.projectId && isValidObjectId(String(req.body.projectId))) {
        const ownsProj = await Project.exists({ _id: req.body.projectId, userId: req.user._id });
        if (!ownsProj) return res.status(400).json({ message: 'Linked project not found.' });
        projectId = req.body.projectId;
      }

      const maxOrderDoc = await Task.findOne({ userId: req.user._id }).sort({ order: -1 }).select('order').lean();
      const nextOrder = (maxOrderDoc?.order ?? -1) + 1;

      const task = await Task.create({
        userId: req.user._id,
        title,
        description: String(req.body?.description || '').trim().slice(0, 1000),
        skillNames: Array.isArray(req.body?.skillNames)
          ? [...new Set(req.body.skillNames.map((s) => String(s || '').trim()).filter(Boolean))].slice(0, 15)
          : [],
        projectId,
        plannedDate,
        periodEndDate: /^\d{4}-\d{2}-\d{2}$/.test(req.body?.periodEndDate || '') ? req.body.periodEndDate : '',
        order: nextOrder,
        completed: false,
        completedAt: null,
        completedDate: '',
      });

      return res.status(201).json({ task: serializeDoc(task) });
    } catch (err) {
      return res.status(500).json({ message: 'Failed to create task.' });
    }
  });

  app.post('/api/tasks/reorder', requireAuth, async (req, res) => {
    try {
      const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
      const validIds = orderedIds.filter((id) => isValidObjectId(String(id))).slice(0, 500);
      await Promise.all(
        validIds.map((id, idx) =>
          Task.updateOne({ _id: id, userId: req.user._id }, { $set: { order: idx } })
        )
      );
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({ message: 'Failed to reorder tasks.' });
    }
  });

  app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid task ID.' });
      }
      const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
      if (!task) return res.status(404).json({ message: 'Task not found.' });

      if (typeof req.body?.title === 'string') {
        const trimmed = req.body.title.trim().slice(0, 200);
        if (!trimmed) return res.status(400).json({ message: 'Task title cannot be empty.' });
        task.title = trimmed;
      }
      if (typeof req.body?.description === 'string') {
        task.description = req.body.description.trim().slice(0, 1000);
      }
      if (Array.isArray(req.body?.skillNames)) {
        task.skillNames = [...new Set(req.body.skillNames.map((s) => String(s || '').trim()).filter(Boolean))].slice(0, 15);
      }
      if (req.body?.projectId !== undefined) {
        if (!req.body.projectId) {
          task.projectId = null;
        } else if (isValidObjectId(String(req.body.projectId))) {
          const ownsProj = await Project.exists({ _id: req.body.projectId, userId: req.user._id });
          if (!ownsProj) return res.status(400).json({ message: 'Linked project not found.' });
          task.projectId = req.body.projectId;
        }
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(req.body?.plannedDate || '')) {
        task.plannedDate = req.body.plannedDate;
      }
      if (req.body?.periodEndDate !== undefined) {
        task.periodEndDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body.periodEndDate || '') ? req.body.periodEndDate : '';
      }

      const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.todayKey || '')
        ? req.body.todayKey
        : formatLocalDate();

      if (typeof req.body?.completed === 'boolean' && req.body.completed !== task.completed) {
        task.completed = req.body.completed;
        if (!Array.isArray(task.completionHistory)) task.completionHistory = [];
        if (task.completed) {
          const completedAt = new Date();
          task.completedAt = completedAt;
          task.completedDate = todayKey;
          task.completionHistory.push({
            completedAt,
            completedDate: todayKey,
            reopenedAt: null,
          });
          // Keep history bounded to avoid unbounded doc growth while preserving records
          if (task.completionHistory.length > 50) {
            task.completionHistory = task.completionHistory.slice(-50);
          }
          // Update lastPracticedAt on linked skills (NEVER alters proficiency)
          if (task.skillNames?.length) {
            await Skill.updateMany(
              { userId: req.user._id, nameLower: { $in: task.skillNames.map((s) => s.toLowerCase()) } },
              { $set: { lastPracticedAt: todayKey } }
            );
          }
        } else {
          // Preserve prior completion record before returning task to active state
          const reopenedAt = new Date();
          const lastEntry = task.completionHistory[task.completionHistory.length - 1];
          if (lastEntry && !lastEntry.reopenedAt) {
            lastEntry.reopenedAt = reopenedAt;
          } else if (task.completedAt) {
            task.completionHistory.push({
              completedAt: task.completedAt,
              completedDate: task.completedDate || formatLocalDate(new Date(task.completedAt)),
              reopenedAt,
            });
          }
          task.completedAt = null;
          task.completedDate = '';
        }
        task.markModified('completionHistory');
      }

      await task.save();
      const rewardData = await syncRewardsForUser(req.user._id, todayKey);
      return res.json({
        task: serializeDoc(task),
        rewards: rewardData.rewards,
        rewardStats: rewardData.stats,
        newlyUnlocked: rewardData.newlyUnlocked,
      });
    } catch (err) {
      return res.status(500).json({ message: 'Failed to update task.' });
    }
  });

  app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid task ID.' });
      }
      const deleted = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
      if (!deleted) return res.status(404).json({ message: 'Task not found.' });
      const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(req.query?.todayKey || '')
        ? String(req.query.todayKey)
        : formatLocalDate();
      const rewardData = await syncRewardsForUser(req.user._id, todayKey);
      return res.json({
        _id: deleted._id.toString(),
        rewards: rewardData.rewards,
        rewardStats: rewardData.stats,
      });
    } catch (err) {
      return res.status(500).json({ message: 'Failed to delete task.' });
    }
  });

  // ===== REWARDS (Consistency Chests — read-only recalculated from completed tasks) =====
  app.get('/api/rewards', requireAuth, async (req, res) => {
    try {
      const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(req.query?.todayKey || '')
        ? String(req.query.todayKey)
        : formatLocalDate();
      const rewardData = await syncRewardsForUser(req.user._id, todayKey);
      return res.json(rewardData);
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load rewards.' });
    }
  });

  // ===== DAILY NOTES (One permanent reflection per user per local calendar date) =====
  app.get('/api/daily-notes', requireAuth, async (req, res) => {
    try {
      const filter = { userId: req.user._id };
      const dateParam = typeof req.query?.date === 'string' ? req.query.date.trim() : '';
      const fromParam = typeof req.query?.from === 'string' ? req.query.from.trim() : '';
      const toParam = typeof req.query?.to === 'string' ? req.query.to.trim() : '';

      if (dateParam) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
          return res.status(400).json({ message: 'Date must be YYYY-MM-DD.' });
        }
        filter.date = dateParam;
      } else if (fromParam || toParam) {
        const range = {};
        if (fromParam) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fromParam)) {
            return res.status(400).json({ message: 'Start date must be YYYY-MM-DD.' });
          }
          range.$gte = fromParam;
        }
        if (toParam) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
            return res.status(400).json({ message: 'End date must be YYYY-MM-DD.' });
          }
          range.$lte = toParam;
        }
        filter.date = range;
      }

      const notes = await DailyNote.find(filter).sort({ date: -1 }).lean();
      return res.json(notes.map(serializeDoc));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load daily notes.' });
    }
  });

  app.get('/api/daily-notes/:date', requireAuth, async (req, res) => {
    try {
      const date = String(req.params.date || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: 'Date must be YYYY-MM-DD.' });
      }
      const note = await DailyNote.findOne({ userId: req.user._id, date }).lean();
      if (!note) return res.status(404).json({ message: 'Daily note not found.' });
      return res.json(serializeDoc(note));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load daily note.' });
    }
  });

  app.put('/api/daily-notes/:date', requireAuth, async (req, res) => {
    try {
      const date = String(req.params.date || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: 'Date must be YYYY-MM-DD.' });
      }
      const content = String(req.body?.content || '').slice(0, 8000);
      if (!content.trim()) {
        const existing = await DailyNote.findOne({ userId: req.user._id, date });
        if (!existing) {
          // Avoid creating empty phantom history entries when nothing was written
          return res.json({ date, content: '', empty: true });
        }
        existing.content = content;
        await existing.save();
        return res.json(serializeDoc(existing));
      }

      let note;
      try {
        note = await DailyNote.findOneAndUpdate(
          { userId: req.user._id, date },
          { $set: { content } },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
      } catch (upsertErr) {
        // Guard against concurrent autosave upsert race on the unique (userId, date) index
        if (upsertErr.code === 11000) {
          note = await DailyNote.findOneAndUpdate(
            { userId: req.user._id, date },
            { $set: { content } },
            { returnDocument: 'after' }
          );
        } else {
          throw upsertErr;
        }
      }
      return res.json(serializeDoc(note));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to save daily note.' });
    }
  });

  app.delete('/api/daily-notes/:date', requireAuth, async (req, res) => {
    try {
      const date = String(req.params.date || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: 'Date must be YYYY-MM-DD.' });
      }
      await DailyNote.deleteOne({ userId: req.user._id, date });
      return res.json({ date });
    } catch (err) {
      return res.status(500).json({ message: 'Failed to delete daily note.' });
    }
  });

  // ===== AI SMART ENTRY (server-side LLM extraction, rate-limited) =====
  const smartEntryLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

  app.get('/api/smart-entry/status', requireAuth, (req, res) => {
    return res.json(getSmartEntryStatus());
  });

  app.post('/api/smart-entry/extract', requireAuth, async (req, res) => {
    try {
      const rate = smartEntryLimiter.hit(`smart:${req.user._id}`);
      if (!rate.allowed) {
        return res.status(429).json({
          message: `Too many Smart Entry requests. Wait ${rate.retryAfterSec} seconds and try again.`,
        });
      }

      const result = await extractSmartEntry({
        type: req.body?.type,
        text: req.body?.text,
      });
      return res.json(result);
    } catch (err) {
      const status = err.statusCode || 502;
      if (status >= 500 && err.code !== 'AI_NOT_CONFIGURED') {
        console.error('[Smart Entry] Extraction error:', err.message);
      }
      return res.status(status).json({
        message: err.message || 'Smart Entry extraction failed.',
        ...(err.code ? { code: err.code } : {}),
      });
    }
  });

  // 404 & global error handler (never leaks stack traces in responses)
  app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
  app.use((err, req, res, next) => {
    if (err?.message && err.message.includes('CORS')) {
      return res.status(403).json({ message: err.message });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Malformed JSON request body.' });
    }
    console.error('[Server Error]', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  });

  return { app };
}

module.exports = { createApp };
