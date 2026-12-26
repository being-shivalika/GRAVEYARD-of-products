const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const seed = require('./seedPayload');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'archive-store.json');

const makeId = (prefix = 'id') => `${prefix}-${crypto.randomBytes(6).toString('hex')}`;

const defaultState = () => ({
  projects: structuredClone(seed.initialProjects),
  jobs: structuredClone(seed.initialJobs),
  opportunities: structuredClone(seed.initialOpportunities),
  skills: structuredClone(seed.initialSkills),
  skillCategories: [...seed.initialSkillCategories],
  ideas: structuredClone(seed.initialIdeas),
  learningLogs: structuredClone(seed.initialLearningLogs || []),
  activities: structuredClone(seed.initialActivities),
});

let cache = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore() {
  if (cache) return cache;
  ensureDir();
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      cache = JSON.parse(raw);
      // Ensure new collections exist if upgrading an older file
      const defaults = defaultState();
      for (const key of Object.keys(defaults)) {
        if (!Array.isArray(cache[key])) cache[key] = defaults[key];
      }
      return cache;
    } catch (err) {
      console.error('Failed to read archive-store.json, resetting:', err.message);
    }
  }
  cache = defaultState();
  saveStore();
  return cache;
}

function saveStore() {
  ensureDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(cache, null, 2), 'utf-8');
}

function logActivity(entityType, entityId, entityName, action, summary) {
  const store = loadStore();
  store.activities.unshift({
    _id: makeId('act'),
    entityType,
    entityId,
    entityName,
    action,
    summary,
    timestamp: new Date().toISOString(),
  });
  store.activities = store.activities.slice(0, 80);
  saveStore();
}

function slugify(str = '') {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || makeId('item');
}

function uniqueSlug(collection, baseName, excludeId = null) {
  const base = slugify(baseName);
  let candidate = base;
  let counter = 2;
  while (collection.some((item) => item.slug === candidate && item._id !== excludeId)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

function replaceStore(payload) {
  const defaults = defaultState();
  cache = {
    projects: Array.isArray(payload.projects) ? payload.projects : defaults.projects,
    jobs: Array.isArray(payload.jobs) ? payload.jobs : defaults.jobs,
    opportunities: Array.isArray(payload.opportunities) ? payload.opportunities : defaults.opportunities,
    skills: Array.isArray(payload.skills) ? payload.skills : defaults.skills,
    skillCategories: Array.isArray(payload.skillCategories) ? payload.skillCategories : defaults.skillCategories,
    ideas: Array.isArray(payload.ideas) ? payload.ideas : defaults.ideas,
    learningLogs: Array.isArray(payload.learningLogs) ? payload.learningLogs : defaults.learningLogs,
    activities: Array.isArray(payload.activities) ? payload.activities : defaults.activities,
  };
  saveStore();
  return cache;
}

function resetStore() {
  cache = defaultState();
  saveStore();
  return cache;
}

module.exports = {
  loadStore,
  saveStore,
  logActivity,
  makeId,
  uniqueSlug,
  replaceStore,
  resetStore,
};
