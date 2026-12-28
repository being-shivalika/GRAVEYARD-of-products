const mongoose = require('mongoose');
const crypto = require('crypto');

const User = require('../models/User');
const Company = require('../models/Company');
const Project = require('../models/Project');
const Job = require('../models/Job');
const Opportunity = require('../models/Opportunity');
const Skill = require('../models/Skill');
const SkillCategory = require('../models/SkillCategory');
const Idea = require('../models/Idea');
const LearningLog = require('../models/LearningLog');
const Task = require('../models/Task');
const Reward = require('../models/Reward');
const DailyNote = require('../models/DailyNote');
const DreamJob = require('../models/DreamJob');
const Achievement = require('../models/Achievement');
const { syncRewardsForUser } = require('./rewardService');
const { buildStarterWorkspace } = require('../config/seedPayload');

const SCHEMA_VERSION = 1;
const MAX_ITEMS_PER_COLLECTION = 2000;
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Critical']);
const VALID_PROFICIENCIES = new Set(['Learning', 'Practicing', 'Intermediate', 'Strong']);
const VALID_JOB_MODES = new Set(['Remote', 'Hybrid', 'On-site']);
const VALID_OPP_MODES = new Set(['Remote', 'In-person', 'Hybrid']);

const EXPORT_COLLECTIONS = [
  'companies',
  'projects',
  'jobs',
  'opportunities',
  'skills',
  'skillCategories',
  'ideas',
  'learningLogs',
];

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function slugify(str = '') {
  return (
    String(str)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || crypto.randomBytes(4).toString('hex')
  );
}

function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && new mongoose.Types.ObjectId(id).toString() === id;
}

function stripOwnershipAndMeta(obj) {
  if (!isPlainObject(obj)) return {};
  const copy = { ...obj };
  delete copy._id;
  delete copy.id;
  delete copy.userId;
  delete copy.ownerId;
  delete copy.__v;
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy;
}

function serializeDoc(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject({ flattenMaps: true }) : { ...doc };
  delete raw.__v;
  delete raw.nameLower;
  delete raw.userId;
  delete raw.ownerId;
  if (raw._id != null) raw._id = raw._id.toString();
  if (raw.companyId != null) raw.companyId = raw.companyId.toString();
  if (raw.projectId != null) raw.projectId = raw.projectId.toString();
  if (raw.opportunityId != null) raw.opportunityId = raw.opportunityId.toString();
  return raw;
}

async function generateUniqueSlug(Model, userId, baseName, excludeId = null) {
  const base = slugify(baseName);
  let candidate = base;
  let counter = 2;
  // Limit iterations to avoid infinite loop
  for (let i = 0; i < 500; i++) {
    const query = { userId, slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Model.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${counter++}`;
  }
  return `${base}-${crypto.randomBytes(4).toString('hex')}`;
}

async function getUserWorkspace(userId) {
  const [
    companies,
    projects,
    jobs,
    opportunities,
    skills,
    skillCategories,
    ideas,
    learningLogs,
    tasks,
    dailyNotes,
    dreamJobs,
    achievements,
    rewardData,
  ] = await Promise.all([
    Company.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Project.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Job.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Opportunity.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Skill.find({ userId }).sort({ pinned: -1, updatedAt: -1 }).lean(),
    SkillCategory.find({ userId }).sort({ name: 1 }).lean(),
    Idea.find({ userId }).sort({ updatedAt: -1 }).lean(),
    LearningLog.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Task.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    DailyNote.find({ userId }).sort({ date: -1 }).limit(180).lean(),
    DreamJob.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Achievement.find({ userId }).sort({ completedAt: -1, updatedAt: -1 }).lean(),
    syncRewardsForUser(userId),
  ]);

  return {
    companies: companies.map(serializeDoc),
    projects: projects.map(serializeDoc),
    jobs: jobs.map(serializeDoc),
    opportunities: opportunities.map(serializeDoc),
    skills: skills.map(serializeDoc),
    skillCategories: skillCategories.map((c) => c.name),
    ideas: ideas.map(serializeDoc),
    learningLogs: learningLogs.map(serializeDoc),
    tasks: tasks.map(serializeDoc),
    dailyNotes: dailyNotes.map(serializeDoc),
    dreamJobs: dreamJobs.map(serializeDoc),
    achievements: achievements.map(serializeDoc),
    rewards: rewardData.rewards,
    rewardStats: rewardData.stats,
  };
}

async function exportUserWorkspace(userId) {
  const [user, workspace] = await Promise.all([
    User.findById(userId).lean(),
    getUserWorkspace(userId),
  ]);

  return {
    app: 'graveyard',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    settings: {
      archiveTitle: user?.settings?.archiveTitle || 'Graveyard',
      ownerLabel: user?.settings?.ownerLabel || 'Engineering Career Radar',
      sidebarCollapsed: Boolean(user?.settings?.sidebarCollapsed),
      theme: ['light', 'dark', 'system'].includes(user?.settings?.theme) ? user.settings.theme : 'light',
      accentColor: /^#[0-9a-fA-F]{6}$/.test(user?.settings?.accentColor || '') ? user.settings.accentColor.toLowerCase() : '#1c1c1a',
      contrast: ['standard', 'high'].includes(user?.settings?.contrast) ? user.settings.contrast : 'standard',
    },
    counts: {
      companies: workspace.companies.length,
      projects: workspace.projects.length,
      jobs: workspace.jobs.length,
      dreamJobs: workspace.dreamJobs.length,
      opportunities: workspace.opportunities.length,
      skills: workspace.skills.length,
      skillCategories: workspace.skillCategories.length,
      ideas: workspace.ideas.length,
      learningLogs: workspace.learningLogs.length,
      tasks: workspace.tasks.length,
      dailyNotes: workspace.dailyNotes.length,
      achievements: workspace.achievements.length,
      rewards: workspace.rewards.length,
    },
    ...workspace,
  };
}

function validateImportPayload(payload) {
  const errors = [];
  if (!isPlainObject(payload)) {
    return { valid: false, errors: ['Import payload must be a JSON object.'] };
  }

  if (payload.schemaVersion !== undefined && (!Number.isInteger(payload.schemaVersion) || payload.schemaVersion < 1 || payload.schemaVersion > SCHEMA_VERSION)) {
    errors.push(`Unsupported schemaVersion: ${String(payload.schemaVersion)}. Expected version 1.`);
  }

  let hasAnyCollection = false;
  for (const key of EXPORT_COLLECTIONS) {
    if (payload[key] === undefined) continue;
    hasAnyCollection = true;
    if (!Array.isArray(payload[key])) {
      errors.push(`Field "${key}" must be an array.`);
      continue;
    }
    if (payload[key].length > MAX_ITEMS_PER_COLLECTION) {
      errors.push(`Field "${key}" exceeds maximum limit of ${MAX_ITEMS_PER_COLLECTION} records.`);
    }
  }

  if (!hasAnyCollection) {
    errors.push('Import file does not contain any recognized workspace collections.');
  }

  return { valid: errors.length === 0, errors };
}

function sanitizePriority(value) {
  return VALID_PRIORITIES.has(value) ? value : 'Medium';
}

function sanitizeProficiency(value) {
  return VALID_PROFICIENCIES.has(value) ? value : 'Learning';
}

function sanitizeStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim());
}

/**
 * Safely imports user workspace records with:
 * - Format & schema validation
 * - Duplicate detection (never blindly overwrites existing records)
 * - Ownership reassignment to authenticated `userId` (never trusts imported userId/ownerId)
 * - Relationship validation & ID remapping (companyId, relevantProjectIds, skillId)
 * - Detailed per-collection reporting
 */
async function importUserWorkspace(userId, payload) {
  const validation = validateImportPayload(payload);
  if (!validation.valid) {
    const err = new Error(validation.errors[0]);
    err.statusCode = 400;
    err.details = validation.errors;
    throw err;
  }

  const imported = {};
  const skipped = {};
  const errors = [];

  for (const key of EXPORT_COLLECTIONS) {
    imported[key] = 0;
    skipped[key] = 0;
  }

  const skillIdMap = new Map();
  const companyIdMap = new Map();
  const companyByName = new Map();
  const projectIdMap = new Map();

  // Pre-load existing user records for duplicate detection & relationship resolution
  const [existingCats, existingSkills, existingCompanies, existingProjects, existingJobs, existingOpps, existingIdeas, existingLogs] = await Promise.all([
    SkillCategory.find({ userId }).lean(),
    Skill.find({ userId }).lean(),
    Company.find({ userId }).lean(),
    Project.find({ userId }).lean(),
    Job.find({ userId }).lean(),
    Opportunity.find({ userId }).lean(),
    Idea.find({ userId }).lean(),
    LearningLog.find({ userId }).lean(),
  ]);

  const catSet = new Set(existingCats.map((c) => c.nameLower));
  const skillByName = new Map(existingSkills.map((s) => [s.nameLower, s]));
  for (const c of existingCompanies) {
    companyByName.set(c.name.toLowerCase(), c._id.toString());
  }
  const projectByName = new Map(existingProjects.map((p) => [p.name.toLowerCase(), p._id.toString()]));
  const jobKeySet = new Set(existingJobs.map((j) => `${(j.company || '').toLowerCase()}::${j.title.toLowerCase()}`));
  const oppKeySet = new Set(existingOpps.map((o) => `${(o.organization || '').toLowerCase()}::${o.name.toLowerCase()}`));
  const ideaNameSet = new Set(existingIdeas.map((i) => i.title.toLowerCase()));
  const logKeySet = new Set(existingLogs.map((l) => `${l.title.toLowerCase()}::${l.date || ''}`));

  // 1. Skill Categories
  if (Array.isArray(payload.skillCategories)) {
    for (let i = 0; i < payload.skillCategories.length; i++) {
      const raw = payload.skillCategories[i];
      const name = typeof raw === 'string' ? raw.trim() : typeof raw?.name === 'string' ? raw.name.trim() : '';
      if (!name) {
        errors.push(`skillCategories[${i}]: missing category name.`);
        skipped.skillCategories++;
        continue;
      }
      const lower = name.toLowerCase();
      if (catSet.has(lower)) {
        skipped.skillCategories++;
        continue;
      }
      try {
        await SkillCategory.create({ userId, name: name.slice(0, 80), nameLower: lower });
        catSet.add(lower);
        imported.skillCategories++;
      } catch (e) {
        skipped.skillCategories++;
        errors.push(`skillCategories[${i}]: ${e.message}`);
      }
    }
  }

  // 2. Skills (must run before Projects so skillId references can be remapped)
  if (Array.isArray(payload.skills)) {
    for (let i = 0; i < payload.skills.length; i++) {
      const raw = payload.skills[i];
      if (!isPlainObject(raw) || typeof raw.name !== 'string' || !raw.name.trim()) {
        errors.push(`skills[${i}]: missing valid "name".`);
        skipped.skills++;
        continue;
      }
      const oldId = raw._id ? String(raw._id) : null;
      const lower = raw.name.trim().toLowerCase();
      if (skillByName.has(lower)) {
        if (oldId) skillIdMap.set(oldId, skillByName.get(lower)._id.toString());
        skipped.skills++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);
      try {
        const doc = await Skill.create({
          userId,
          name: clean.name.trim().slice(0, 100),
          nameLower: lower,
          category: typeof clean.category === 'string' && clean.category.trim() ? clean.category.trim() : 'General',
          proficiency: sanitizeProficiency(clean.proficiency),
          priority: sanitizePriority(clean.priority),
          notes: typeof clean.notes === 'string' ? clean.notes : '',
          resources: Array.isArray(clean.resources)
            ? clean.resources
                .filter((r) => isPlainObject(r) && typeof r.title === 'string' && r.title.trim())
                .map((r) => ({
                  id: typeof r.id === 'string' ? r.id : crypto.randomBytes(4).toString('hex'),
                  title: r.title.trim(),
                  url: typeof r.url === 'string' ? r.url : '',
                  type: typeof r.type === 'string' ? r.type : 'Docs',
                }))
            : [],
        });
        skillByName.set(lower, doc);
        if (oldId) skillIdMap.set(oldId, doc._id.toString());
        imported.skills++;
      } catch (e) {
        skipped.skills++;
        errors.push(`skills[${i}]: ${e.message}`);
      }
    }
  }

  // 3. Companies (must run before Jobs so companyId references can be remapped)
  if (Array.isArray(payload.companies)) {
    for (let i = 0; i < payload.companies.length; i++) {
      const raw = payload.companies[i];
      if (!isPlainObject(raw) || typeof raw.name !== 'string' || !raw.name.trim()) {
        errors.push(`companies[${i}]: missing valid "name".`);
        skipped.companies++;
        continue;
      }
      const oldId = raw._id ? String(raw._id) : null;
      const lower = raw.name.trim().toLowerCase();
      if (companyByName.has(lower)) {
        if (oldId) companyIdMap.set(oldId, companyByName.get(lower));
        skipped.companies++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);
      try {
        const slug = await generateUniqueSlug(Company, userId, clean.slug || clean.name);
        const doc = await Company.create({
          ...clean,
          userId,
          name: clean.name.trim().slice(0, 160),
          slug,
          priority: sanitizePriority(clean.priority),
          targetRoles: sanitizeStringArray(clean.targetRoles),
        });
        const newId = doc._id.toString();
        companyByName.set(lower, newId);
        if (oldId) companyIdMap.set(oldId, newId);
        imported.companies++;
      } catch (e) {
        skipped.companies++;
        errors.push(`companies[${i}]: ${e.message}`);
      }
    }
  }

  // 4. Projects (must run before Jobs so relevantProjectIds can be remapped)
  if (Array.isArray(payload.projects)) {
    for (let i = 0; i < payload.projects.length; i++) {
      const raw = payload.projects[i];
      if (!isPlainObject(raw) || typeof raw.name !== 'string' || !raw.name.trim()) {
        errors.push(`projects[${i}]: missing valid "name".`);
        skipped.projects++;
        continue;
      }
      const oldId = raw._id ? String(raw._id) : null;
      const lower = raw.name.trim().toLowerCase();
      if (projectByName.has(lower)) {
        if (oldId) projectIdMap.set(oldId, projectByName.get(lower));
        skipped.projects++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);
      // Validate & remap skillLinks strictly to current user's skills
      const safeSkillLinks = Array.isArray(clean.skillLinks)
        ? clean.skillLinks
            .filter((l) => isPlainObject(l) && typeof l.name === 'string' && l.name.trim())
            .map((l) => {
              let mappedSkillId = '';
              if (l.skillId && skillIdMap.has(String(l.skillId))) {
                mappedSkillId = skillIdMap.get(String(l.skillId));
              } else if (skillByName.has(l.name.trim().toLowerCase())) {
                mappedSkillId = skillByName.get(l.name.trim().toLowerCase())._id.toString();
              }
              return {
                skillId: mappedSkillId,
                name: l.name.trim(),
                beforeLevel: sanitizeProficiency(l.beforeLevel),
                afterLevel: sanitizeProficiency(l.afterLevel),
              };
            })
        : [];
      try {
        const slug = await generateUniqueSlug(Project, userId, clean.slug || clean.name);
        const doc = await Project.create({
          ...clean,
          userId,
          name: clean.name.trim().slice(0, 180),
          slug,
          priority: sanitizePriority(clean.priority),
          technologies: sanitizeStringArray(clean.technologies),
          tags: sanitizeStringArray(clean.tags),
          skillLinks: safeSkillLinks,
        });
        const newId = doc._id.toString();
        projectByName.set(lower, newId);
        if (oldId) projectIdMap.set(oldId, newId);
        imported.projects++;
      } catch (e) {
        skipped.projects++;
        errors.push(`projects[${i}]: ${e.message}`);
      }
    }
  }

  // 5. Jobs (validates & remaps companyId and prep.relevantProjectIds)
  if (Array.isArray(payload.jobs)) {
    for (let i = 0; i < payload.jobs.length; i++) {
      const raw = payload.jobs[i];
      if (!isPlainObject(raw) || typeof raw.title !== 'string' || !raw.title.trim()) {
        errors.push(`jobs[${i}]: missing valid "title".`);
        skipped.jobs++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);

      // Resolve companyId strictly within the current user's companies
      let resolvedCompanyId = null;
      let resolvedCompanyName = typeof clean.company === 'string' ? clean.company.trim() : '';
      if (clean.companyId && companyIdMap.has(String(clean.companyId))) {
        resolvedCompanyId = companyIdMap.get(String(clean.companyId));
      } else if (resolvedCompanyName && companyByName.has(resolvedCompanyName.toLowerCase())) {
        resolvedCompanyId = companyByName.get(resolvedCompanyName.toLowerCase());
      } else if (clean.companyId) {
        errors.push(`jobs[${i}]: referenced companyId "${clean.companyId}" was not found in your workspace; imported without company link.`);
      }

      const dupKey = `${resolvedCompanyName.toLowerCase()}::${clean.title.trim().toLowerCase()}`;
      if (jobKeySet.has(dupKey)) {
        skipped.jobs++;
        continue;
      }

      // Remap relevantProjectIds strictly to user-owned projects
      const prep = isPlainObject(clean.prep) ? { ...clean.prep } : {};
      if (Array.isArray(prep.relevantProjectIds)) {
        prep.relevantProjectIds = prep.relevantProjectIds
          .map((pid) => projectIdMap.get(String(pid)) || (existingProjects.some((ep) => ep._id.toString() === String(pid)) ? String(pid) : null))
          .filter(Boolean);
      } else {
        prep.relevantProjectIds = [];
      }

      try {
        const slug = await generateUniqueSlug(Job, userId, clean.slug || `${resolvedCompanyName}-${clean.title}`);
        await Job.create({
          ...clean,
          userId,
          companyId: resolvedCompanyId,
          company: resolvedCompanyName,
          title: clean.title.trim().slice(0, 180),
          slug,
          workMode: VALID_JOB_MODES.has(clean.workMode) ? clean.workMode : 'Remote',
          priority: sanitizePriority(clean.priority),
          tags: sanitizeStringArray(clean.tags),
          prep,
          prepSections: isPlainObject(clean.prepSections) ? clean.prepSections : {},
          activities: Array.isArray(clean.activities)
            ? clean.activities.filter((a) => isPlainObject(a) && typeof a.title === 'string' && a.title.trim() && typeof a.date === 'string')
            : [],
        });
        jobKeySet.add(dupKey);
        imported.jobs++;
      } catch (e) {
        skipped.jobs++;
        errors.push(`jobs[${i}]: ${e.message}`);
      }
    }
  }

  // 6. Opportunities
  if (Array.isArray(payload.opportunities)) {
    for (let i = 0; i < payload.opportunities.length; i++) {
      const raw = payload.opportunities[i];
      if (!isPlainObject(raw) || typeof raw.name !== 'string' || !raw.name.trim()) {
        errors.push(`opportunities[${i}]: missing valid "name".`);
        skipped.opportunities++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);
      const org = typeof clean.organization === 'string' ? clean.organization.trim() : '';
      const dupKey = `${org.toLowerCase()}::${clean.name.trim().toLowerCase()}`;
      if (oppKeySet.has(dupKey)) {
        skipped.opportunities++;
        continue;
      }
      try {
        const slug = await generateUniqueSlug(Opportunity, userId, clean.slug || clean.name);
        await Opportunity.create({
          ...clean,
          userId,
          name: clean.name.trim().slice(0, 180),
          organization: org,
          slug,
          workMode: VALID_OPP_MODES.has(clean.workMode) ? clean.workMode : 'Remote',
          priority: sanitizePriority(clean.priority),
          tags: sanitizeStringArray(clean.tags),
        });
        oppKeySet.add(dupKey);
        imported.opportunities++;
      } catch (e) {
        skipped.opportunities++;
        errors.push(`opportunities[${i}]: ${e.message}`);
      }
    }
  }

  // 7. Ideas
  if (Array.isArray(payload.ideas)) {
    for (let i = 0; i < payload.ideas.length; i++) {
      const raw = payload.ideas[i];
      if (!isPlainObject(raw) || typeof raw.title !== 'string' || !raw.title.trim()) {
        errors.push(`ideas[${i}]: missing valid "title".`);
        skipped.ideas++;
        continue;
      }
      const lower = raw.title.trim().toLowerCase();
      if (ideaNameSet.has(lower)) {
        skipped.ideas++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);
      try {
        const slug = await generateUniqueSlug(Idea, userId, clean.slug || clean.title);
        await Idea.create({
          ...clean,
          userId,
          title: clean.title.trim().slice(0, 180),
          slug,
          priority: sanitizePriority(clean.priority),
          targetUsers: sanitizeStringArray(clean.targetUsers),
          potentialStack: sanitizeStringArray(clean.potentialStack),
        });
        ideaNameSet.add(lower);
        imported.ideas++;
      } catch (e) {
        skipped.ideas++;
        errors.push(`ideas[${i}]: ${e.message}`);
      }
    }
  }

  // 8. Learning Logs
  if (Array.isArray(payload.learningLogs)) {
    for (let i = 0; i < payload.learningLogs.length; i++) {
      const raw = payload.learningLogs[i];
      if (!isPlainObject(raw) || typeof raw.title !== 'string' || !raw.title.trim()) {
        errors.push(`learningLogs[${i}]: missing valid "title".`);
        skipped.learningLogs++;
        continue;
      }
      const clean = stripOwnershipAndMeta(raw);
      const dupKey = `${clean.title.trim().toLowerCase()}::${clean.date || ''}`;
      if (logKeySet.has(dupKey)) {
        skipped.learningLogs++;
        continue;
      }
      try {
        await LearningLog.create({
          ...clean,
          userId,
          title: clean.title.trim().slice(0, 200),
          priority: sanitizePriority(clean.priority),
          skills: sanitizeStringArray(clean.skills),
        });
        logKeySet.add(dupKey);
        imported.learningLogs++;
      } catch (e) {
        skipped.learningLogs++;
        errors.push(`learningLogs[${i}]: ${e.message}`);
      }
    }
  }

  // 9. Optional user settings update (non-destructive)
  if (isPlainObject(payload.settings)) {
    const user = await User.findById(userId);
    if (user) {
      if (typeof payload.settings.archiveTitle === 'string' && payload.settings.archiveTitle.trim()) {
        user.settings.archiveTitle = payload.settings.archiveTitle.trim().slice(0, 60);
      }
      if (typeof payload.settings.ownerLabel === 'string' && payload.settings.ownerLabel.trim()) {
        user.settings.ownerLabel = payload.settings.ownerLabel.trim().slice(0, 60);
      }
      if (['light', 'dark', 'system'].includes(payload.settings.theme)) {
        user.settings.theme = payload.settings.theme;
      }
      if (typeof payload.settings.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(payload.settings.accentColor.trim())) {
        user.settings.accentColor = payload.settings.accentColor.trim().toLowerCase();
      }
      if (['standard', 'high'].includes(payload.settings.contrast)) {
        user.settings.contrast = payload.settings.contrast;
      }
      await user.save();
    }
  }

  const totalImported = Object.values(imported).reduce((a, b) => a + b, 0);

  const workspace = await getUserWorkspace(userId);
  return {
    message: totalImported > 0 ? `Imported ${totalImported} record(s).` : 'No new records were imported (duplicates skipped).',
    imported,
    skipped,
    errors,
    workspace,
  };
}

/**
 * Optional, explicitly user-initiated starter template loader.
 * NEVER called automatically on registration or startup.
 */
async function loadSampleWorkspaceForUser(userId) {
  const starter = buildStarterWorkspace(userId.toString(), () => crypto.randomBytes(6).toString('hex'));
  return importUserWorkspace(userId, {
    schemaVersion: SCHEMA_VERSION,
    companies: starter.companies,
    projects: starter.projects,
    jobs: starter.jobs,
    opportunities: starter.opportunities,
    skills: starter.skills,
    skillCategories: starter.skillCategories.map((c) => c.name),
    ideas: starter.ideas,
    learningLogs: starter.learningLogs,
  });
}

module.exports = {
  SCHEMA_VERSION,
  EXPORT_COLLECTIONS,
  isPlainObject,
  slugify,
  escapeRegex,
  isValidObjectId,
  stripOwnershipAndMeta,
  serializeDoc,
  generateUniqueSlug,
  getUserWorkspace,
  exportUserWorkspace,
  importUserWorkspace,
  loadSampleWorkspaceForUser,
};
