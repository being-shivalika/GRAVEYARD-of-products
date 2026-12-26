require('dotenv').config();
const assert = require('assert');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./src/config/db');
const { createApp } = require('./app');
const User = require('./src/models/User');
const Project = require('./src/models/Project');
const Session = require('./src/models/Session');

async function http(baseUrl, method, path, { token, cookie, body, rawBody, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body !== undefined || rawBody !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  const setCookie = res.headers.get('set-cookie') || '';
  const cookiePair = setCookie ? setCookie.split(';')[0] : '';
  return { status: res.status, data, headers: res.headers, setCookie, cookiePair };
}

(async () => {
  const testDbName = `graveyard_pwa_test_${Date.now()}`;
  const allowedOrigin = 'http://localhost:5173';
  const testJwtSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16
    ? process.env.JWT_SECRET
    : 'test-only-random-secret-key-1234567890';

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in server/.env');
  }

  let server;
  let baseUrl;
  let dbConnected = false;

  try {
    await connectDB(process.env.MONGODB_URI, { dbName: testDbName });
    dbConnected = true;

    const { app } = createApp({
      jwtSecret: testJwtSecret,
      expiresIn: '15m',
      frontendOrigin: allowedOrigin,
      cookieSecure: false,
      cookieSameSite: 'lax',
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });

    // 1. Health & CORS & unauthenticated rejection
    const health = await http(baseUrl, 'GET', '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.storage, 'mongodb');
    assert.strictEqual(health.data.dbConnected, true);

    const goodCors = await http(baseUrl, 'GET', '/api/health', { headers: { Origin: allowedOrigin } });
    assert.strictEqual(goodCors.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.strictEqual(goodCors.headers.get('access-control-allow-credentials'), 'true');
    const badCors = await http(baseUrl, 'GET', '/api/health', { headers: { Origin: 'https://evil.example.com' } });
    assert.strictEqual(badCors.status, 403);

    for (const ep of ['/api/archive', '/api/projects', '/api/jobs', '/api/opportunities', '/api/archive/export', '/api/auth/sessions']) {
      assert.strictEqual((await http(baseUrl, 'GET', ep)).status, 401, `Unauthenticated ${ep} must return 401`);
    }

    // 2. Account A registers with rememberMe: true -> HttpOnly persistent cookie
    const regA = await http(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Account A', email: 'account-a@pwa.test', password: 'StrongPasswordA1!', rememberMe: true },
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0 Mobile' },
    });
    assert.strictEqual(regA.status, 201);
    assert.ok(regA.setCookie.includes('HttpOnly'), 'Refresh cookie must be HttpOnly');
    assert.ok(regA.setCookie.includes('SameSite=Lax'), 'Refresh cookie must set SameSite');
    assert.ok(regA.setCookie.includes('Path=/api/auth'), 'Refresh cookie must be scoped to /api/auth');
    assert.ok(/Max-Age=/i.test(regA.setCookie), 'rememberMe=true must set persistent Max-Age');

    const userAId = regA.data.user._id;
    const tokenADevice1 = regA.data.token;
    const cookieADevice1 = regA.cookiePair;
    const sessionADevice1 = regA.data.sessionId;

    // Confirm raw refresh token is NOT stored in MongoDB (only SHA-256 hash)
    const rawRefreshVal = cookieADevice1.split('=')[1];
    const dbSession = await Session.findById(sessionADevice1).lean();
    assert.ok(dbSession.refreshTokenHash && dbSession.refreshTokenHash !== rawRefreshVal);

    // 3. Refresh token rotation & replay rejection
    const refresh1 = await http(baseUrl, 'POST', '/api/auth/refresh', {
      cookie: cookieADevice1,
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0 Mobile' },
    });
    assert.strictEqual(refresh1.status, 200);
    assert.ok(refresh1.data.token);
    assert.notStrictEqual(refresh1.cookiePair, cookieADevice1, 'Refresh token must rotate on renewal');
    const rotatedCookieA1 = refresh1.cookiePair;
    const rotatedTokenA1 = refresh1.data.token;

    // Replaying old pre-rotation cookie MUST fail
    const replay = await http(baseUrl, 'POST', '/api/auth/refresh', { cookie: cookieADevice1 });
    assert.strictEqual(replay.status, 401, 'Replayed pre-rotation refresh cookie must be rejected');

    // 4. Device 2 logs in with rememberMe: false -> session-scoped cookie (no Max-Age)
    const loginADevice2 = await http(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'account-a@pwa.test', password: 'StrongPasswordA1!', rememberMe: false },
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/126.0' },
    });
    assert.strictEqual(loginADevice2.status, 200);
    assert.ok(loginADevice2.setCookie.includes('HttpOnly'));
    assert.ok(!/Max-Age=/i.test(loginADevice2.setCookie), 'rememberMe=false must issue session-scoped cookie without Max-Age');
    const tokenADevice2 = loginADevice2.data.token;
    const cookieADevice2 = loginADevice2.cookiePair;
    const sessionADevice2 = loginADevice2.data.sessionId;

    // Active sessions list returns both devices, never exposes hashes
    const sessionsA = await http(baseUrl, 'GET', '/api/auth/sessions', { token: rotatedTokenA1 });
    assert.strictEqual(sessionsA.status, 200);
    assert.strictEqual(sessionsA.data.sessions.length, 2);
    assert.strictEqual(sessionsA.data.sessions[0].refreshTokenHash, undefined);
    assert.strictEqual(sessionsA.data.sessions.filter((s) => s.current).length, 1);

    // 5. Logout Device 1 revokes ONLY Device 1; Device 2 stays authenticated
    const logoutD1 = await http(baseUrl, 'POST', '/api/auth/logout', { token: rotatedTokenA1, cookie: rotatedCookieA1 });
    assert.strictEqual(logoutD1.status, 200);
    assert.strictEqual((await http(baseUrl, 'POST', '/api/auth/refresh', { cookie: rotatedCookieA1 })).status, 401);
    assert.strictEqual((await http(baseUrl, 'GET', '/api/auth/me', { token: rotatedTokenA1 })).status, 401);
    assert.strictEqual((await http(baseUrl, 'GET', '/api/auth/me', { token: tokenADevice2 })).status, 200, 'Device 2 must stay signed in');

    // Account A creates private records via Device 2
    const p1 = await http(baseUrl, 'POST', '/api/projects', {
      token: tokenADevice2,
      body: { name: 'Mobile Archive Project', shortDescription: 'Private to A', status: 'In Development' },
    });
    assert.strictEqual(p1.status, 201);

    // 6. Account B registers -> completely isolated, cannot revoke Account A's session
    const regB = await http(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Account B', email: 'account-b@pwa.test', password: 'StrongPasswordB1!' },
    });
    assert.strictEqual(regB.status, 201);
    const tokenB = regB.data.token;

    const archB = await http(baseUrl, 'GET', '/api/archive', { token: tokenB });
    assert.strictEqual(archB.data.projects.length, 0);
    assert.strictEqual((await http(baseUrl, 'GET', `/api/projects/${p1.data._id}`, { token: tokenB })).status, 404);
    assert.strictEqual((await http(baseUrl, 'DELETE', `/api/auth/sessions/${sessionADevice2}`, { token: tokenB })).status, 404, 'Account B must not revoke Account A session');

    // 7. Account A revokes Device 2 session explicitly -> both access token & refresh cookie die immediately
    const revokeD2 = await http(baseUrl, 'DELETE', `/api/auth/sessions/${sessionADevice2}`, { token: tokenADevice2 });
    assert.strictEqual(revokeD2.status, 200);
    assert.strictEqual((await http(baseUrl, 'GET', '/api/auth/me', { token: tokenADevice2 })).status, 401);
    assert.strictEqual((await http(baseUrl, 'POST', '/api/auth/refresh', { cookie: cookieADevice2 })).status, 401);

    // 8. Account A logs back in & verifies data persisted
    const loginA3 = await http(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'account-a@pwa.test', password: 'StrongPasswordA1!', rememberMe: true },
    });
    assert.strictEqual(loginA3.status, 200);
    const archA = await http(baseUrl, 'GET', '/api/archive', { token: loginA3.data.token });
    assert.strictEqual(archA.data.projects.length, 1);
    assert.strictEqual(archA.data.projects[0].name, 'Mobile Archive Project');

    console.log('ALL HTTPONLY SESSION, ROTATION, MULTI-DEVICE LOGOUT, ISOLATION & PERSISTENCE TESTS PASSED!');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (dbConnected) {
      await mongoose.connection.dropDatabase();
      await disconnectDB();
    }
  }
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
