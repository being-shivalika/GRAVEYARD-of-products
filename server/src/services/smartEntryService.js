/**
 * Smart Entry — Server-side AI structured extraction service.
 *
 * Uses native fetch (zero extra dependencies) and keeps API keys strictly on the server.
 * Supports whichever provider key is configured in server/.env:
 *   1. GEMINI_API_KEY     (default model: gemini-flash-lite-latest)
 *   2. OPENAI_API_KEY     (default model: gpt-4o-mini)
 *   3. ANTHROPIC_API_KEY  (default model: claude-3-5-haiku-latest)
 *
 * Never invents missing facts. Never falls back to hardcoded/fake extraction.
 */

const MAX_INPUT_CHARS = 8000;
const MIN_INPUT_CHARS = 12;

const ALLOWED_TYPES = new Set([
  'project',
  'idea',
  'skill',
  'company',
  'job',
  'opportunity',
  'learning',
]);

const PROJECT_STATUSES = ['Planning', 'In Development', 'On Hold', 'Completed', 'Abandoned', 'Archived'];
const JOB_STATUSES = ['Not Researched', 'Tracking', 'Open', 'Preparing', 'Applied', 'Assessment', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn', 'Ghosted'];
const OPP_STATUSES = ['Discovered', 'Shortlisted', 'Preparing', 'Applied', 'Under Review', 'Selected', 'Rejected', 'Expired', 'Withdrawn'];
const LEARNING_STATUSES = ['Queued', 'In Progress', 'Completed'];
const PROFICIENCIES = ['Learning', 'Practicing', 'Intermediate', 'Strong'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const JOB_MODES = ['Remote', 'Hybrid', 'On-site'];
const OPP_MODES = ['Remote', 'In-person', 'Hybrid'];

const TECH_BUCKETS = ['languages', 'frameworks', 'libraries', 'runtime', 'databases', 'tools', 'cloud', 'aiMl'];

function getConfiguredProvider() {
  if (process.env.GEMINI_API_KEY?.trim()) {
    return {
      provider: 'gemini',
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest',
      apiKey: process.env.GEMINI_API_KEY.trim(),
    };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    return {
      provider: 'openai',
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
      apiKey: process.env.OPENAI_API_KEY.trim(),
    };
  }
  if (process.env.ANTHROPIC_API_KEY?.trim()) {
    return {
      provider: 'anthropic',
      model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-haiku-latest',
      apiKey: process.env.ANTHROPIC_API_KEY.trim(),
    };
  }
  return null;
}

function getSmartEntryStatus() {
  const cfg = getConfiguredProvider();
  return {
    configured: Boolean(cfg),
    provider: cfg ? cfg.provider : null,
  };
}

function cleanStr(val, max = 600) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
}

function cleanUrl(val) {
  const raw = cleanStr(val, 400);
  if (!raw) return '';
  try {
    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const u = new URL(candidate);
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    return u.toString();
  } catch {
    return '';
  }
}

function cleanDate(val) {
  const raw = cleanStr(val, 40);
  if (!raw) return '';
  // Accept YYYY-MM-DD directly
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  // Accept YYYY-MM -> keep YYYY-MM-01 only if month+year clearly given
  if (/^\d{4}-\d{2}$/.test(raw)) return `${raw}-01`;
  // Accept Month YYYY (e.g. "February 2027")
  const d = new Date(`${raw} 1`);
  if (!Number.isNaN(d.getTime()) && /\d{4}/.test(raw)) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}-01`;
  }
  return '';
}

function cleanStringList(val, maxItems = 25, maxLen = 100) {
  if (!Array.isArray(val)) return [];
  const seen = new Set();
  const out = [];
  for (const item of val) {
    const s = cleanStr(typeof item === 'string' ? item : String(item || ''), maxLen);
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

function cleanTechBreakdown(rawTech) {
  const empty = {
    languages: [],
    frameworks: [],
    libraries: [],
    runtime: [],
    databases: [],
    tools: [],
    cloud: [],
    aiMl: [],
  };
  if (!rawTech || typeof rawTech !== 'object' || Array.isArray(rawTech)) return empty;
  for (const bucket of TECH_BUCKETS) {
    empty[bucket] = cleanStringList(rawTech[bucket], 15, 60);
  }
  return empty;
}

function flattenTechBreakdown(breakdown) {
  const all = [];
  const seen = new Set();
  for (const bucket of TECH_BUCKETS) {
    for (const item of breakdown[bucket] || []) {
      const k = item.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        all.push(item);
      }
    }
  }
  return all;
}

function sanitizeResources(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r) => r && typeof r === 'object' && (r.title || r.url))
    .slice(0, 10)
    .map((r) => ({
      title: cleanStr(r.title || r.url, 120),
      url: cleanUrl(r.url),
      type: cleanStr(r.type || 'Docs', 40) || 'Docs',
    }))
    .filter((r) => r.title);
}

const SCHEMA_GUIDE = {
  project: `{
  "name": "string or empty",
  "shortDescription": "concise 1-2 sentence AI summary or empty",
  "category": "e.g. Product, EdTech, SaaS, Tool, AI/ML, Research, Experiment, Mobile, Web, or empty",
  "status": "one of [${PROJECT_STATUSES.join(', ')}] or empty if unclear",
  "priority": "one of [${PRIORITIES.join(', ')}] or empty if unclear",
  "startDate": "YYYY-MM-DD or empty",
  "deadline": "YYYY-MM-DD (target launch/completion date) or empty",
  "targetDateLabel": "original date wording like 'February 2027' or empty",
  "problem": "string or empty",
  "solution": "string or empty",
  "features": ["string"],
  "currentProgress": ["string"],
  "goals": "string or empty",
  "links": { "githubUrl": "", "liveUrl": "", "figmaUrl": "", "demoUrl": "", "documentationUrl": "" },
  "notes": "string or empty",
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": ["list of field names that were summarized rather than verbatim"]
}`,
  idea: `{
  "name": "idea title or empty",
  "shortDescription": "concise AI summary or empty",
  "category": "string or empty",
  "status": "one of [Planning, Abandoned, Archived, On Hold] or empty",
  "problem": "string or empty",
  "solution": "string or empty",
  "targetAudience": ["string"],
  "features": ["string"],
  "feasibilityNotes": "string or empty",
  "abandonmentReason": "string or empty (only if mentioned)",
  "revivalPotential": "string or empty (only if mentioned)",
  "notes": "string or empty",
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": ["shortDescription"]
}`,
  skill: `{
  "name": "skill name or empty",
  "category": "e.g. Frontend, Backend, Databases, Languages, AI/ML, DevOps, Design, Mobile, Systems, or empty",
  "proficiency": "one of [${PROFICIENCIES.join(', ')}] ONLY if explicitly mentioned, else empty",
  "learningObjectives": ["string"],
  "progress": "string or empty",
  "resources": [{ "title": "", "url": "", "type": "Docs|Article|Course|Video|Book" }],
  "notes": "string or empty",
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": []
}`,
  company: `{
  "name": "company name or empty",
  "industry": "string or empty",
  "website": "URL or empty",
  "careersUrl": "URL or empty",
  "location": "string or empty",
  "shortDescription": "concise summary or empty",
  "targetRoles": ["string"],
  "whyInteresting": "string or empty",
  "researchNotes": "string or empty",
  "dreamCompany": "boolean or null",
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": []
}`,
  job: `{
  "company": "company name or empty",
  "title": "job title/role or empty",
  "roleCategory": "e.g. Full-Stack, Frontend, Backend, Mobile, AI/ML, Data, DevOps, Product, or empty",
  "description": "concise role summary or empty",
  "status": "one of [${JOB_STATUSES.join(', ')}] or empty if unclear",
  "workMode": "one of [${JOB_MODES.join(', ')}] or empty",
  "location": "string or empty",
  "salaryRange": "salary or stipend text or empty",
  "deadline": "YYYY-MM-DD or empty",
  "dateApplied": "YYYY-MM-DD or empty",
  "postingUrl": "URL or empty",
  "requiredSkills": ["string"],
  "notes": "string or empty",
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": []
}`,
  opportunity: `{
  "name": "opportunity name or empty",
  "organization": "host organization or empty",
  "category": "e.g. Scholarship, Internship, Fellowship, Hackathon, Grant, Research, Competition, Program, or empty",
  "status": "one of [${OPP_STATUSES.join(', ')}] or empty if unclear",
  "workMode": "one of [${OPP_MODES.join(', ')}] or empty",
  "location": "string or empty",
  "reward": "stipend/prize/funding or empty",
  "eligibility": "string or empty",
  "openingDate": "YYYY-MM-DD or empty",
  "deadline": "YYYY-MM-DD or empty",
  "importantDates": "string with any other dates mentioned or empty",
  "url": "URL or empty",
  "description": "concise summary or empty",
  "requiredSkills": ["string"],
  "requirements": "application requirements or empty",
  "notes": "string or empty",
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": []
}`,
  learning: `{
  "title": "concise title or empty",
  "type": "e.g. Article, Course, Paper, Video, Book, Docs, Note, Post-mortem, Tutorial, or empty",
  "status": "one of [${LEARNING_STATUSES.join(', ')}] or empty if unclear",
  "date": "YYYY-MM-DD or empty",
  "url": "URL or empty",
  "skills": ["string"],
  "summary": "concise summary or empty",
  "takeaways": "key takeaways or empty",
  "notes": "string or empty",
  "resources": [{ "title": "", "url": "", "type": "Docs|Article|Course|Video|Book" }],
  "technologies": { "languages": [], "frameworks": [], "libraries": [], "runtime": [], "databases": [], "tools": [], "cloud": [], "aiMl": [] },
  "aiSummaryFields": []
}`,
};

function buildPrompt(type, text) {
  const schema = SCHEMA_GUIDE[type];
  const system = [
    'You are a careful structured-data extraction assistant for a personal engineering notebook called Graveyard.',
    'Extract information ONLY from the user text and return ONLY valid JSON matching the exact requested schema. No markdown fences, no commentary.',
    '',
    'STRICT ANTI-HALLUCINATION RULES:',
    '- NEVER invent, guess, or assume information that is not explicitly stated or directly implied by the text.',
    '- Do NOT assume React just because JavaScript is mentioned. Do NOT invent deadlines, URLs, salaries, locations, or organizations.',
    '- Do NOT assign a skill proficiency level unless the user explicitly states their level (e.g., "beginner", "learning", "strong at", "comfortable with").',
    '- Do NOT assign a status unless the text gives clear evidence (e.g., "I\'m building" -> "In Development", "abandoned" -> "Abandoned", "I applied" -> "Applied"). Otherwise leave it empty "".',
    '- If a field is not mentioned, return "" for strings, [] for arrays, and null for unknown booleans.',
    '- Classify technologies accurately into distinct buckets:',
    '  * languages: programming languages (TypeScript, JavaScript, Python, Go, Rust, SQL, C++, etc.)',
    '  * frameworks: application/UI/backend frameworks (React, React Native, Expo, Next.js, Express, Django, etc.)',
    '  * libraries: focused helper libraries (Tailwind CSS, Zustand, Zod, Prisma, etc.)',
    '  * runtime: JS/server runtimes (Node.js, Deno, Bun)',
    '  * databases: databases & data stores (PostgreSQL, MongoDB, Redis, MySQL, SQLite, etc.)',
    '  * tools: dev tools (Git, Docker, Vite, ESLint, Figma, Postman, etc.)',
    '  * cloud: hosting/cloud/deployment (Vercel, AWS, Render, Netlify, GCP, Cloudflare, etc.)',
    '  * aiMl: AI/ML tools, models, frameworks (OpenAI, Gemini, PyTorch, LangChain, scikit-learn, etc.)',
    '- Keep shortDescription / summary concise and natural (1-2 sentences) without repeating feature lists verbatim.',
    '- List any summarized field names in "aiSummaryFields" so the UI can distinguish AI summaries from direct facts.',
  ].join('\n');

  const user = `Record type: ${type}\n\nTarget JSON schema:\n${schema}\n\nUser text:\n"""\n${text}\n"""`;
  return { system, user };
}

function parseJsonFromModelText(raw = '') {
  const trimmed = String(raw || '').trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(unfenced);
}

async function callProvider(cfg, system, user) {
  if (cfg.provider === 'gemini') {
    const models = process.env.GEMINI_MODEL?.trim()
      ? [process.env.GEMINI_MODEL.trim()]
      : ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-lite-latest'];
    let lastError = null;
    for (const modelName of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1400,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('AI returned an empty response.');
        cfg.model = modelName;
        return text;
      }
      const body = await resp.text().catch(() => '');
      lastError = new Error(`AI provider error (${resp.status}): ${body.slice(0, 140)}`);
      // Retry fallback model only on transient load / retired model errors
      if (![404, 429, 503].includes(resp.status)) break;
    }
    throw lastError || new Error('AI provider unavailable.');
  }

  if (cfg.provider === 'openai') {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.1,
        max_tokens: 1400,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!resp.ok) {
      const body = await resp.text().catch(() => '');
      throw new Error(`AI provider error (${resp.status}): ${body.slice(0, 140)}`);
    }
    const json = await resp.json();
    const text = json?.choices?.[0]?.message?.content;
    if (!text) throw new Error('AI returned an empty response.');
    return text;
  }

  if (cfg.provider === 'anthropic') {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 1400,
        temperature: 0.1,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });
    if (!resp.ok) {
      const body = await resp.text().catch(() => '');
      throw new Error(`AI provider error (${resp.status}): ${body.slice(0, 140)}`);
    }
    const json = await resp.json();
    const text = json?.content?.[0]?.text;
    if (!text) throw new Error('AI returned an empty response.');
    return text;
  }

  throw new Error('Unsupported AI provider.');
}

function pickEnum(val, allowed) {
  const s = cleanStr(val, 60);
  if (!s) return '';
  const match = allowed.find((a) => a.toLowerCase() === s.toLowerCase());
  return match || '';
}

function sanitizeExtracted(type, raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Model returned invalid structure.');
  }

  const techBreakdown = cleanTechBreakdown(raw.technologies);
  const flatTechnologies = flattenTechBreakdown(techBreakdown);
  const aiSummaryFields = cleanStringList(raw.aiSummaryFields, 10, 40);

  if (type === 'project') {
    const links = raw.links && typeof raw.links === 'object' ? raw.links : {};
    return {
      name: cleanStr(raw.name, 180),
      shortDescription: cleanStr(raw.shortDescription, 500),
      category: cleanStr(raw.category, 60),
      status: pickEnum(raw.status, PROJECT_STATUSES),
      priority: pickEnum(raw.priority, PRIORITIES),
      startDate: cleanDate(raw.startDate),
      deadline: cleanDate(raw.deadline || raw.targetDateLabel),
      targetDateLabel: cleanStr(raw.targetDateLabel, 60),
      problem: cleanStr(raw.problem, 1200),
      solution: cleanStr(raw.solution, 1200),
      features: cleanStringList(raw.features, 25, 140),
      currentProgress: cleanStringList(raw.currentProgress, 20, 160),
      goals: cleanStr(raw.goals, 800),
      githubUrl: cleanUrl(links.githubUrl || raw.githubUrl),
      liveUrl: cleanUrl(links.liveUrl || raw.liveUrl),
      figmaUrl: cleanUrl(links.figmaUrl || raw.figmaUrl),
      demoUrl: cleanUrl(links.demoUrl || raw.demoUrl),
      documentationUrl: cleanUrl(links.documentationUrl || raw.documentationUrl),
      notes: cleanStr(raw.notes, 2000),
      techBreakdown,
      technologies: flatTechnologies,
      aiSummaryFields,
    };
  }

  if (type === 'idea') {
    return {
      name: cleanStr(raw.name, 180),
      shortDescription: cleanStr(raw.shortDescription, 500),
      category: cleanStr(raw.category, 60),
      status: pickEnum(raw.status, ['Planning', 'Abandoned', 'Archived', 'On Hold']),
      problem: cleanStr(raw.problem, 1200),
      solution: cleanStr(raw.solution, 1200),
      targetAudience: cleanStringList(raw.targetAudience, 12, 80),
      features: cleanStringList(raw.features, 25, 140),
      feasibilityNotes: cleanStr(raw.feasibilityNotes, 1000),
      abandonmentReason: cleanStr(raw.abandonmentReason, 800),
      revivalPotential: cleanStr(raw.revivalPotential, 800),
      notes: cleanStr(raw.notes, 2000),
      techBreakdown,
      technologies: flatTechnologies,
      aiSummaryFields,
    };
  }

  if (type === 'skill') {
    return {
      name: cleanStr(raw.name, 100),
      category: cleanStr(raw.category, 60),
      proficiency: pickEnum(raw.proficiency, PROFICIENCIES),
      learningObjectives: cleanStringList(raw.learningObjectives, 15, 140),
      progress: cleanStr(raw.progress, 400),
      resources: sanitizeResources(raw.resources),
      notes: cleanStr(raw.notes, 2000),
      techBreakdown,
      technologies: flatTechnologies,
      aiSummaryFields,
    };
  }

  if (type === 'company') {
    return {
      name: cleanStr(raw.name, 160),
      industry: cleanStr(raw.industry, 80),
      website: cleanUrl(raw.website),
      careersUrl: cleanUrl(raw.careersUrl),
      location: cleanStr(raw.location, 120),
      shortDescription: cleanStr(raw.shortDescription, 500),
      targetRoles: cleanStringList(raw.targetRoles, 15, 80),
      whyInteresting: cleanStr(raw.whyInteresting, 1000),
      researchNotes: cleanStr(raw.researchNotes, 2000),
      dreamCompany: typeof raw.dreamCompany === 'boolean' ? raw.dreamCompany : null,
      techBreakdown,
      technologies: flatTechnologies,
      aiSummaryFields,
    };
  }

  if (type === 'job') {
    return {
      company: cleanStr(raw.company, 160),
      title: cleanStr(raw.title, 180),
      roleCategory: cleanStr(raw.roleCategory, 60),
      description: cleanStr(raw.description, 1500),
      status: pickEnum(raw.status, JOB_STATUSES),
      workMode: pickEnum(raw.workMode, JOB_MODES),
      location: cleanStr(raw.location, 120),
      salaryRange: cleanStr(raw.salaryRange, 100),
      deadline: cleanDate(raw.deadline || raw.targetDateLabel),
      dateApplied: cleanDate(raw.dateApplied),
      postingUrl: cleanUrl(raw.postingUrl),
      requiredSkills: cleanStringList(raw.requiredSkills, 25, 80),
      notes: cleanStr(raw.notes, 2000),
      techBreakdown,
      technologies: flatTechnologies,
      aiSummaryFields,
    };
  }

  if (type === 'opportunity') {
    return {
      name: cleanStr(raw.name, 180),
      organization: cleanStr(raw.organization, 160),
      category: cleanStr(raw.category, 60),
      status: pickEnum(raw.status, OPP_STATUSES),
      workMode: pickEnum(raw.workMode, OPP_MODES),
      location: cleanStr(raw.location, 120),
      reward: cleanStr(raw.reward, 140),
      eligibility: cleanStr(raw.eligibility, 600),
      openingDate: cleanDate(raw.openingDate),
      deadline: cleanDate(raw.deadline || raw.targetDateLabel),
      importantDates: cleanStr(raw.importantDates, 400),
      url: cleanUrl(raw.url),
      description: cleanStr(raw.description, 1500),
      requiredSkills: cleanStringList(raw.requiredSkills, 25, 80),
      requirements: cleanStr(raw.requirements, 1000),
      notes: cleanStr(raw.notes, 2000),
      techBreakdown,
      technologies: flatTechnologies,
      aiSummaryFields,
    };
  }

  return {
    title: cleanStr(raw.title, 200),
    type: cleanStr(raw.type, 60),
    status: pickEnum(raw.status, LEARNING_STATUSES),
    date: cleanDate(raw.date),
    url: cleanUrl(raw.url),
    skills: cleanStringList(raw.skills, 20, 80),
    summary: cleanStr(raw.summary, 600),
    takeaways: cleanStr(raw.takeaways, 1500),
    notes: cleanStr(raw.notes, 2000),
    resources: sanitizeResources(raw.resources),
    techBreakdown,
    technologies: flatTechnologies,
    aiSummaryFields,
  };
}

async function extractSmartEntry({ type, text }) {
  const cleanType = String(type || '').trim().toLowerCase();
  if (!ALLOWED_TYPES.has(cleanType)) {
    const err = new Error('Unsupported record type.');
    err.statusCode = 400;
    throw err;
  }

  const input = String(text || '').trim();
  if (input.length < MIN_INPUT_CHARS) {
    const err = new Error('Write at least a sentence so there is enough context to organize.');
    err.statusCode = 400;
    throw err;
  }
  if (input.length > MAX_INPUT_CHARS) {
    const err = new Error(`Input is too long (max ${MAX_INPUT_CHARS.toLocaleString()} characters).`);
    err.statusCode = 400;
    throw err;
  }

  const cfg = getConfiguredProvider();
  if (!cfg) {
    const err = new Error('AI extraction is not configured on the server yet. Add GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY to server/.env.');
    err.statusCode = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const { system, user } = buildPrompt(cleanType, input);
  const rawText = await callProvider(cfg, system, user);

  let parsed;
  try {
    parsed = parseJsonFromModelText(rawText);
  } catch {
    const err = new Error('AI returned malformed JSON. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  let data;
  try {
    data = sanitizeExtracted(cleanType, parsed);
  } catch {
    const err = new Error('AI returned an unexpected format. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  return {
    type: cleanType,
    provider: cfg.provider,
    model: cfg.model,
    extracted: data,
  };
}

module.exports = {
  ALLOWED_TYPES,
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
  getSmartEntryStatus,
  sanitizeExtracted,
  parseJsonFromModelText,
  extractSmartEntry,
};
