require('dotenv').config();
const assert = require('assert');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./src/config/db');
const { createApp } = require('./app');
const User = require('./src/models/User');
const Project = require('./src/models/Project');

async function http(baseUrl, method, path, { token, body, rawBody, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
  return { status: res.status, data, headers: res.headers };
}

(async () => {
  const testDbName = `graveyard_test_${Date.now()}`;
  const allowedOrigin = 'http://localhost:5173';
  const testJwtSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16
    ? process.env.JWT_SECRET
    : 'test-only-random-secret-key-1234567890';

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in server/.env to run integration isolation tests.');
  }

  let server;
  let baseUrl;
  let dbConnected = false;

  try {
    // Connect to isolated temporary database on MongoDB Atlas (never touches live "graveyard" DB)
    await connectDB(process.env.MONGODB_URI, { dbName: testDbName });
    dbConnected = true;

    const { app } = createApp({
      jwtSecret: testJwtSecret,
      expiresIn: '1h',
      frontendOrigin: allowedOrigin,
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    // 1. Health check & unauthenticated rejection
    const health = await http(baseUrl, 'GET', '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.storage, 'mongodb');
    assert.strictEqual(health.data.dbConnected, true);
    assert.strictEqual(health.data.users, undefined);

    for (const ep of ['/api/archive', '/api/projects', '/api/jobs', '/api/opportunities', '/api/archive/export', '/api/dashboard/stats']) {
      const r = await http(baseUrl, 'GET', ep);
      assert.strictEqual(r.status, 401, `Unauthenticated ${ep} must return 401`);
    }

    // 2. CORS check
    const goodCors = await http(baseUrl, 'GET', '/api/health', { headers: { Origin: allowedOrigin } });
    assert.strictEqual(goodCors.headers.get('access-control-allow-origin'), allowedOrigin);
    const badCors = await http(baseUrl, 'GET', '/api/health', { headers: { Origin: 'https://evil.example.com' } });
    assert.strictEqual(badCors.status, 403, 'Disallowed CORS origin must be rejected');

    // 3. Validation checks
    const badEmail = await http(baseUrl, 'POST', '/api/auth/register', { body: { name: 'Al', email: 'not-an-email', password: 'Password123!' } });
    assert.strictEqual(badEmail.status, 400);
    const shortPw = await http(baseUrl, 'POST', '/api/auth/register', { body: { name: 'Alice', email: 'alice@test.dev', password: '123' } });
    assert.strictEqual(shortPw.status, 400);
    const badJson = await http(baseUrl, 'POST', '/api/auth/login', { rawBody: '{invalid-json' });
    assert.strictEqual(badJson.status, 400);

    // 4. Register Account A (even passing includeSampleData: true must STILL yield empty workspace)
    const regA = await http(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Account A', email: 'account-a@isolation.test', password: 'StrongPasswordA1!', includeSampleData: true },
    });
    assert.strictEqual(regA.status, 201);
    assert.ok(regA.data.token);
    assert.strictEqual(regA.data.user.passwordHash, undefined);
    const tokenA = regA.data.token;
    const userAId = regA.data.user._id;

    // Verify bcrypt hash persisted in MongoDB
    const rawUserA = await User.findById(userAId).select('+passwordHash').lean();
    assert.ok(rawUserA.passwordHash.startsWith('$2'), 'Password must be bcrypt hashed');
    assert.notStrictEqual(rawUserA.passwordHash, 'StrongPasswordA1!');

    // Duplicate email & wrong password
    const dupA = await http(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Dup A', email: 'account-a@isolation.test', password: 'AnotherPassword1!' },
    });
    assert.strictEqual(dupA.status, 409);
    const wrongPw = await http(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'account-a@isolation.test', password: 'WrongPassword!' },
    });
    assert.strictEqual(wrongPw.status, 401);

    // Verify Account A starts COMPLETELY EMPTY
    const initA = await http(baseUrl, 'GET', '/api/archive', { token: tokenA });
    assert.strictEqual(initA.status, 200);
    for (const k of ['companies', 'projects', 'jobs', 'opportunities', 'skills', 'skillCategories', 'ideas', 'learningLogs', 'activities']) {
      assert.strictEqual(initA.data[k].length, 0, `New user Account A must start with 0 ${k}`);
    }

    // 5. Account A creates: 1 company, 1 skill, 3 projects, 2 job applications, 1 opportunity
    const compA = await http(baseUrl, 'POST', '/api/companies', {
      token: tokenA,
      body: { name: 'Alpha Robotics', industry: 'Robotics', priority: 'High', userId: '000000000000000000000000' },
    });
    assert.strictEqual(compA.status, 201);

    const skillA = await http(baseUrl, 'POST', '/api/skills', {
      token: tokenA,
      body: { name: 'Node.js', category: 'Backend', proficiency: 'Strong' },
    });
    assert.strictEqual(skillA.status, 201);

    const p1 = await http(baseUrl, 'POST', '/api/projects', {
      token: tokenA,
      body: {
        name: 'Alpha Project One',
        shortDescription: 'First private project for A',
        status: 'In Development',
        skillLinks: [{ skillId: skillA.data._id, name: 'Node.js', beforeLevel: 'Learning', afterLevel: 'Strong' }],
      },
    });
    const p2 = await http(baseUrl, 'POST', '/api/projects', {
      token: tokenA,
      body: { name: 'Alpha Project Two', shortDescription: 'Second private project for A', status: 'Completed' },
    });
    const p3 = await http(baseUrl, 'POST', '/api/projects', {
      token: tokenA,
      body: { name: 'Alpha Project Three', shortDescription: 'Third private project for A', status: 'Planning' },
    });
    assert.strictEqual(p1.status, 201);
    assert.strictEqual(p2.status, 201);
    assert.strictEqual(p3.status, 201);

    // Confirm server ignored client-supplied fake userId
    const compDocInDb = await Project.findById(p1.data._id).lean();
    assert.strictEqual(compDocInDb.userId.toString(), userAId, 'Server must derive userId from JWT');

    const j1 = await http(baseUrl, 'POST', '/api/jobs', {
      token: tokenA,
      body: {
        title: 'Backend Engineer',
        companyId: compA.data._id,
        status: 'Interviewing',
        prep: { relevantProjectIds: [p1.data._id] },
      },
    });
    const j2 = await http(baseUrl, 'POST', '/api/jobs', {
      token: tokenA,
      body: { title: 'Platform Intern', companyId: compA.data._id, status: 'Applied' },
    });
    assert.strictEqual(j1.status, 201);
    assert.strictEqual(j2.status, 201);
    assert.strictEqual(j1.data.company, 'Alpha Robotics');

    const opp1 = await http(baseUrl, 'POST', '/api/opportunities', {
      token: tokenA,
      body: { name: 'Alpha AI Hackathon', organization: 'Alpha Org', category: 'Hackathon', status: 'Preparing' },
    });
    assert.strictEqual(opp1.status, 201);

    // Verify Account A dashboard stats & search
    const statsA = await http(baseUrl, 'GET', '/api/dashboard/stats', { token: tokenA });
    assert.strictEqual(statsA.data.projects, 3);
    assert.strictEqual(statsA.data.jobs, 2);
    assert.strictEqual(statsA.data.opportunities, 1);
    assert.strictEqual(statsA.data.companies, 1);

    const searchA = await http(baseUrl, 'GET', '/api/projects?search=Two', { token: tokenA });
    assert.strictEqual(searchA.data.length, 1);
    assert.strictEqual(searchA.data[0].name, 'Alpha Project Two');

    // 6. Register Account B — must start COMPLETELY EMPTY and see ZERO of Account A's records
    const regB = await http(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Account B', email: 'account-b@isolation.test', password: 'StrongPasswordB1!' },
    });
    assert.strictEqual(regB.status, 201);
    const tokenB = regB.data.token;
    const userBId = regB.data.user._id;

    const archB = await http(baseUrl, 'GET', '/api/archive', { token: tokenB });
    assert.strictEqual(archB.status, 200);
    for (const k of ['companies', 'projects', 'jobs', 'opportunities', 'skills', 'skillCategories', 'ideas', 'learningLogs', 'activities']) {
      assert.strictEqual(archB.data[k].length, 0, `New user Account B must have 0 ${k}`);
    }

    const statsB = await http(baseUrl, 'GET', '/api/dashboard/stats', { token: tokenB });
    assert.strictEqual(statsB.data.projects, 0);
    assert.strictEqual(statsB.data.jobs, 0);
    assert.strictEqual(statsB.data.opportunities, 0);

    // 7. Cross-account security checks (authenticated as Account B)
    assert.strictEqual((await http(baseUrl, 'GET', `/api/projects/${p1.data._id}`, { token: tokenB })).status, 404);
    assert.strictEqual((await http(baseUrl, 'GET', `/api/projects/${p1.data.slug}`, { token: tokenB })).status, 404);
    assert.strictEqual((await http(baseUrl, 'PATCH', `/api/projects/${p1.data._id}`, { token: tokenB, body: { name: 'Hacked' } })).status, 404);
    assert.strictEqual((await http(baseUrl, 'PUT', `/api/projects/${p1.data._id}`, { token: tokenB, body: { name: 'Hacked' } })).status, 404);
    assert.strictEqual((await http(baseUrl, 'PATCH', `/api/projects/${p1.data._id}/archive`, { token: tokenB })).status, 404);
    assert.strictEqual((await http(baseUrl, 'DELETE', `/api/projects/${p1.data._id}`, { token: tokenB })).status, 404);

    assert.strictEqual((await http(baseUrl, 'GET', `/api/jobs/${j1.data._id}`, { token: tokenB })).status, 404);
    assert.strictEqual((await http(baseUrl, 'PATCH', `/api/jobs/${j1.data._id}`, { token: tokenB, body: { status: 'Offer' } })).status, 404);
    assert.strictEqual((await http(baseUrl, 'DELETE', `/api/jobs/${j1.data._id}`, { token: tokenB })).status, 404);
    assert.strictEqual((await http(baseUrl, 'GET', `/api/opportunities/${opp1.data._id}`, { token: tokenB })).status, 404);

    // Related-resource isolation
    const filterByAComp = await http(baseUrl, 'GET', `/api/jobs?companyId=${compA.data._id}`, { token: tokenB });
    assert.strictEqual(filterByAComp.status, 200);
    assert.strictEqual(filterByAComp.data.length, 0);

    const crossCompanyJob = await http(baseUrl, 'POST', '/api/jobs', {
      token: tokenB,
      body: { title: 'Sneaky Job', companyId: compA.data._id },
    });
    assert.strictEqual(crossCompanyJob.status, 400, 'Cross-account companyId link must be rejected');

    const crossProjectJob = await http(baseUrl, 'POST', '/api/jobs', {
      token: tokenB,
      body: { title: 'Sneaky Job 2', prep: { relevantProjectIds: [p1.data._id] } },
    });
    assert.strictEqual(crossProjectJob.status, 400, 'Cross-account relevantProjectIds link must be rejected');

    // Cross-account export spoofing attempt
    const exportSpoofB = await http(baseUrl, 'GET', `/api/archive/export?userId=${userAId}`, { token: tokenB });
    assert.strictEqual(exportSpoofB.status, 200);
    assert.strictEqual(exportSpoofB.data.projects.length, 0, 'Export must ignore userId query param');
    assert.strictEqual(exportSpoofB.data.jobs.length, 0);
    assert.strictEqual(exportSpoofB.data.opportunities.length, 0);

    // Invalid IDs handled cleanly (no 500s)
    assert.strictEqual((await http(baseUrl, 'DELETE', '/api/projects/not-a-valid-id', { token: tokenB })).status, 400);
    assert.strictEqual((await http(baseUrl, 'GET', '/api/projects/507f1f77bcf86cd799439011', { token: tokenB })).status, 404);

    // 8. Export & Import validation + ownership reassignment + duplicate detection
    const exportA = await http(baseUrl, 'GET', '/api/archive/export', { token: tokenA });
    assert.strictEqual(exportA.status, 200);
    assert.strictEqual(exportA.data.schemaVersion, 1);
    assert.strictEqual(exportA.data.projects.length, 3);
    assert.strictEqual(exportA.data.jobs.length, 2);
    assert.strictEqual(exportA.data.opportunities.length, 1);
    // Export must never contain userId
    assert.strictEqual(exportA.data.projects[0].userId, undefined);

    // Malformed import rejected
    const badImport = await http(baseUrl, 'POST', '/api/archive/import', {
      token: tokenB,
      body: { projects: 'not-an-array' },
    });
    assert.strictEqual(badImport.status, 400);

    const emptyImport = await http(baseUrl, 'POST', '/api/archive/import', {
      token: tokenB,
      body: { foo: 'bar' },
    });
    assert.strictEqual(emptyImport.status, 400);

    // Import Account A's export into Account B with spoofed ownerId/userId
    const tamperedBackup = JSON.parse(JSON.stringify(exportA.data));
    tamperedBackup.projects = tamperedBackup.projects.map((p) => ({ ...p, userId: userAId, ownerId: userAId }));
    const impB = await http(baseUrl, 'POST', '/api/archive/import', { token: tokenB, body: tamperedBackup });
    assert.strictEqual(impB.status, 200);
    assert.strictEqual(impB.data.imported.projects, 3);
    assert.strictEqual(impB.data.imported.jobs, 2);
    assert.strictEqual(impB.data.imported.opportunities, 1);

    // Confirm imported project in MongoDB belongs to Account B with a DIFFERENT _id
    const bProjInDb = await Project.findOne({ userId: userBId, name: 'Alpha Project One' }).lean();
    assert.ok(bProjInDb, 'Imported project must be owned by Account B');
    assert.notStrictEqual(bProjInDb._id.toString(), p1.data._id, 'Imported project must have a new _id');

    // Confirm relationships were remapped inside Account B's workspace
    const bJobs = await http(baseUrl, 'GET', '/api/jobs', { token: tokenB });
    const bBackendJob = bJobs.data.find((j) => j.title === 'Backend Engineer');
    assert.ok(bBackendJob.companyId && bBackendJob.companyId !== compA.data._id, 'Imported job companyId must be remapped');
    assert.strictEqual(bBackendJob.prep.relevantProjectIds[0], bProjInDb._id.toString(), 'Imported job relevantProjectIds must be remapped');

    // Duplicate detection on re-import
    const reImpB = await http(baseUrl, 'POST', '/api/archive/import', { token: tokenB, body: tamperedBackup });
    assert.strictEqual(reImpB.status, 200);
    assert.strictEqual(reImpB.data.imported.projects, 0, 'Duplicate projects must be skipped');
    assert.strictEqual(reImpB.data.skipped.projects, 3);

    // 9. Account A logout, revocation, re-login, and data integrity check
    const logoutA = await http(baseUrl, 'POST', '/api/auth/logout', { token: tokenA });
    assert.strictEqual(logoutA.status, 200);
    const revokedCheck = await http(baseUrl, 'GET', '/api/auth/me', { token: tokenA });
    assert.strictEqual(revokedCheck.status, 401, 'Logged-out token must be rejected immediately');

    const loginA2 = await http(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'account-a@isolation.test', password: 'StrongPasswordA1!' },
    });
    assert.strictEqual(loginA2.status, 200);
    const afterA = await http(baseUrl, 'GET', '/api/archive', { token: loginA2.data.token });
    assert.strictEqual(afterA.data.projects.length, 3);
    assert.strictEqual(afterA.data.jobs.length, 2);
    assert.strictEqual(afterA.data.opportunities.length, 1);
    assert.strictEqual(afterA.data.companies.length, 1);
    assert.ok(afterA.data.projects.some((p) => p._id === p1.data._id && p.name === 'Alpha Project One'));

    // 10. Database disconnect returns 503 cleanly
    await disconnectDB();
    dbConnected = false;
    const degradedHealth = await http(baseUrl, 'GET', '/api/health');
    assert.strictEqual(degradedHealth.status, 503);
    assert.strictEqual(degradedHealth.data.dbConnected, false);
    const degradedApi = await http(baseUrl, 'GET', '/api/projects', { token: loginA2.data.token });
    assert.strictEqual(degradedApi.status, 503);

    console.log('ALL MULTI-ACCOUNT ISOLATION, OWNERSHIP, BACKUP/IMPORT, CORS, REVOCATION & DB FAILURE TESTS PASSED!');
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
