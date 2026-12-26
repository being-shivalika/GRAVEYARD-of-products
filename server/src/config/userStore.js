const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { buildStarterWorkspace, initialSkillCategories } = require('./seedPayload');

const DEFAULT_DATA_DIR = path.join(__dirname, '..', '..', 'data');
const makeId = () => crypto.randomBytes(6).toString('hex');

function slugify(str = '') {
  return (
    str
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || makeId()
  );
}

const COLLECTIONS = [
  'companies',
  'projects',
  'jobs',
  'opportunities',
  'skills',
  'skillCategories',
  'ideas',
  'learningLogs',
  'activities',
];

function createDataStore(options = {}) {
  const dataFile = options.dataFile || path.join(DEFAULT_DATA_DIR, 'graveyard-db.json');
  const legacyFile = options.legacyFile || path.join(DEFAULT_DATA_DIR, 'archive-store.json');
  let db = null;

  function ensureDir() {
    const dir = path.dirname(dataFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }

  function emptyDB() {
    const base = { users: [], revokedTokens: [] };
    for (const c of COLLECTIONS) base[c] = [];
    return base;
  }

  function save() {
    if (options.ephemeral) return;
    ensureDir();
    fs.writeFileSync(dataFile, JSON.stringify(db, null, 2), 'utf-8');
  }

  function load() {
    if (db) return db;
    if (!options.ephemeral && fs.existsSync(dataFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
        db = { ...emptyDB(), ...parsed };
        for (const c of COLLECTIONS) {
          if (!Array.isArray(db[c])) db[c] = [];
        }
        return db;
      } catch (err) {
        console.error('Failed to read graveyard-db.json:', err.message);
      }
    }

    db = emptyDB();

    // Migrate legacy single-user archive-store.json if present (under a dedicated demo account)
    if (!options.ephemeral && fs.existsSync(legacyFile)) {
      try {
        const legacy = JSON.parse(fs.readFileSync(legacyFile, 'utf-8'));
        const demoId = `user-${makeId()}`;
        const demoHash = bcrypt.hashSync('Graveyard2027!', 10);
        db.users.push({
          _id: demoId,
          name: 'Archive Owner',
          email: 'demo@graveyard.local',
          passwordHash: demoHash,
          createdAt: new Date().toISOString(),
          settings: { archiveTitle: 'Graveyard', ownerLabel: 'Engineering Career Radar' },
        });
        const starter = buildStarterWorkspace(demoId, makeId);
        // Keep migrated projects/opportunities/skills, plus add Career Radar companies/jobs
        db.companies.push(...starter.companies);
        db.projects.push(...(legacy.projects || starter.projects).map((p) => ({ ...p, ownerId: demoId, priority: p.priority || 'Medium' })));
        db.jobs.push(...starter.jobs);
        db.opportunities.push(...(legacy.opportunities || starter.opportunities).map((o) => ({ ...o, ownerId: demoId, priority: o.priority || 'Medium' })));
        db.skills.push(...(legacy.skills || starter.skills).map((s) => ({ ...s, ownerId: demoId })));
        const cats = Array.isArray(legacy.skillCategories) ? legacy.skillCategories : initialSkillCategories;
        db.skillCategories.push(...cats.map((name) => ({ _id: `cat-${makeId()}`, ownerId: demoId, name })));
        db.ideas.push(...(legacy.ideas || []).map((i) => ({ ...i, ownerId: demoId })));
        db.learningLogs.push(...(legacy.learningLogs || starter.learningLogs).map((l) => ({ ...l, ownerId: demoId })));
        db.activities.push(...(legacy.activities || starter.activities).map((a) => ({ ...a, ownerId: demoId })));
        save();
        console.log('Migrated legacy archive-store.json into demo@graveyard.local account.');
        return db;
      } catch (err) {
        console.warn('Legacy migration skipped:', err.message);
      }
    }

    save();
    return db;
  }

  function sanitizeUser(user) {
    if (!user) return null;
    const { passwordHash, ...safe } = user;
    return safe;
  }

  function uniqueSlug(collectionName, ownerId, baseName, excludeId = null) {
    const store = load();
    const base = slugify(baseName);
    let candidate = base;
    let n = 2;
    while (
      store[collectionName].some(
        (item) => item.ownerId === ownerId && item.slug === candidate && item._id !== excludeId
      )
    ) {
      candidate = `${base}-${n++}`;
    }
    return candidate;
  }

  function logActivity(ownerId, entityType, entityId, entityName, action, summary) {
    const store = load();
    store.activities.unshift({
      _id: `act-${makeId()}`,
      ownerId,
      entityType,
      entityId,
      entityName,
      action,
      summary,
      timestamp: new Date().toISOString(),
    });
    // Keep last 120 activities per user
    const userActs = [];
    const others = [];
    for (const a of store.activities) {
      if (a.ownerId === ownerId) {
        if (userActs.length < 120) userActs.push(a);
      } else {
        others.push(a);
      }
    }
    store.activities = [...userActs, ...others];
    save();
  }

  function seedForUser(ownerId) {
    const store = load();
    const starter = buildStarterWorkspace(ownerId, makeId);
    for (const c of COLLECTIONS) {
      store[c].push(...(starter[c] || []));
    }
    save();
    return starter;
  }

  function ensureDefaultCategories(ownerId) {
    const store = load();
    const has = store.skillCategories.some((c) => c.ownerId === ownerId);
    if (!has) {
      for (const name of initialSkillCategories) {
        store.skillCategories.push({ _id: `cat-${makeId()}`, ownerId, name });
      }
      save();
    }
  }

  function replaceUserWorkspace(ownerId, payload = {}) {
    const store = load();
    for (const c of COLLECTIONS) {
      if (c === 'skillCategories') {
        if (Array.isArray(payload.skillCategories)) {
          store.skillCategories = store.skillCategories.filter((x) => x.ownerId !== ownerId);
          for (const cat of payload.skillCategories) {
            const name = typeof cat === 'string' ? cat : cat?.name;
            if (name) store.skillCategories.push({ _id: `cat-${makeId()}`, ownerId, name });
          }
        }
        continue;
      }
      if (Array.isArray(payload[c])) {
        store[c] = store[c].filter((x) => x.ownerId !== ownerId);
        for (const item of payload[c]) {
          store[c].push({ ...item, _id: item._id || `${c.slice(0, 4)}-${makeId()}`, ownerId });
        }
      }
    }
    save();
  }

  function getUserWorkspace(ownerId) {
    const store = load();
    return {
      companies: store.companies.filter((x) => x.ownerId === ownerId),
      projects: store.projects.filter((x) => x.ownerId === ownerId),
      jobs: store.jobs.filter((x) => x.ownerId === ownerId),
      opportunities: store.opportunities.filter((x) => x.ownerId === ownerId),
      skills: store.skills.filter((x) => x.ownerId === ownerId),
      skillCategories: store.skillCategories.filter((x) => x.ownerId === ownerId).map((x) => x.name),
      ideas: store.ideas.filter((x) => x.ownerId === ownerId),
      learningLogs: store.learningLogs.filter((x) => x.ownerId === ownerId),
      activities: store.activities
        .filter((x) => x.ownerId === ownerId)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
    };
  }

  function clearUserWorkspace(ownerId) {
    const store = load();
    for (const c of COLLECTIONS) {
      store[c] = store[c].filter((x) => x.ownerId !== ownerId);
    }
    save();
  }

  return {
    load,
    save,
    makeId,
    sanitizeUser,
    uniqueSlug,
    logActivity,
    seedForUser,
    ensureDefaultCategories,
    getUserWorkspace,
    replaceUserWorkspace,
    clearUserWorkspace,
  };
}

module.exports = { createDataStore, COLLECTIONS };
