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
const Activity = require('./src/models/Activity');

const {
  escapeRegex,
  isValidObjectId,
  stripOwnershipAndMeta,
  serializeDoc,
  generateUniqueSlug,
  logActivity,
  getUserWorkspace,
  exportUserWorkspace,
  importUserWorkspace,
  loadSampleWorkspaceForUser,
} = require('./src/services/workspaceService');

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
      userAgent: summarizeUserAgent(req.headers['user-agent']),
      lastActiveAt: new Date(),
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

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      const rememberMe = req.body?.rememberMe !== false;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
      }

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const ok = await user.matchPassword(password);
      if (!ok) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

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

      session.lastActiveAt = now;
      session.userAgent = summarizeUserAgent(req.headers['user-agent']);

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

  // Active device sessions management (real MongoDB-backed per-user sessions)
  app.get('/api/auth/sessions', requireAuth, async (req, res) => {
    try {
      const sessions = await Session.find({
        userId: req.user._id,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
        .sort({ lastActiveAt: -1 })
        .select('_id userAgent rememberMe createdAt lastActiveAt expiresAt')
        .lean();

      return res.json({
        sessions: sessions.map((s) => ({
          _id: s._id.toString(),
          userAgent: s.userAgent || 'Unknown device',
          rememberMe: Boolean(s.rememberMe),
          createdAt: s.createdAt,
          lastActiveAt: s.lastActiveAt,
          expiresAt: s.expiresAt,
          current: Boolean(req.sessionId && s._id.toString() === req.sessionId),
        })),
      });
    } catch (err) {
      console.error('[Auth] Sessions list error:', err.message);
      return res.status(500).json({ message: 'Failed to load active sessions.' });
    }
  });

  app.delete('/api/auth/sessions/:id', requireAuth, async (req, res) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid session ID.' });
      }
      const updated = await Session.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
        { returnDocument: 'after' }
      );
      if (!updated) {
        return res.status(404).json({ message: 'Session not found.' });
      }
      if (req.sessionId && updated._id.toString() === req.sessionId) {
        clearRefreshCookie(res);
      }
      return res.json({ message: 'Session revoked.', _id: updated._id.toString() });
    } catch (err) {
      console.error('[Auth] Session revoke error:', err.message);
      return res.status(500).json({ message: 'Failed to revoke session.' });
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
        await logActivity(
          req.user._id,
          entityType,
          created._id,
          displayName,
          'created',
          `Added ${label.toLowerCase()}: ${displayName}`
        );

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

        const displayName = existing[nameField] || existing.name || existing.title || label;
        const statusChanged = patch.status && patch.status !== prevStatus;
        await logActivity(
          req.user._id,
          entityType,
          existing._id,
          displayName,
          statusChanged ? 'status_changed' : 'updated',
          statusChanged ? `Status moved to ${patch.status}` : `Updated ${label.toLowerCase()}`
        );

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
          await logActivity(req.user._id, 'project', project._id, project.name, 'status_changed', 'Archived project');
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

        await logActivity(
          req.user._id,
          entityType,
          removed._id,
          removed[nameField] || label,
          'deleted',
          `Removed ${label.toLowerCase()}`
        );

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

  // Per-user activity log
  app.get('/api/activities', requireAuth, async (req, res) => {
    try {
      const items = await Activity.find({ userId: req.user._id })
        .sort({ timestamp: -1, createdAt: -1 })
        .limit(150)
        .lean();
      return res.json(items.map(serializeDoc));
    } catch (err) {
      return res.status(500).json({ message: 'Failed to load activity log.' });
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
