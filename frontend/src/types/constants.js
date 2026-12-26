export const PROJECT_STATUSES = [
  'Idea',
  'Planning',
  'In Development',
  'Completed',
  'Abandoned',
  'Archived',
];

export const PROJECT_CATEGORIES = [
  'Product',
  'Experiment',
  'Hackathon',
  'Research',
  'Open Source',
  'Developer Tool',
  'Concept',
  'Client / Freelance',
];

export const PROJECT_DOC_SECTIONS = [
  { key: 'originalIdea', number: '01', label: 'The Original Idea', hint: 'What problem were you trying to solve?' },
  { key: 'whyBuilt', number: '02', label: 'Why I Built It', hint: 'Motivation, context, and intended users.' },
  { key: 'architecture', number: '03', label: 'Technical Architecture', hint: 'Frontend, backend, database, APIs, infrastructure, and key decisions.' },
  { key: 'challenges', number: '04', label: 'Challenges & Tradeoffs', hint: 'Technical problems, unexpected bugs, and limitations.' },
  { key: 'solutions', number: '05', label: 'Solutions & Experiments', hint: 'Approaches tried — what worked and what failed.' },
  { key: 'learned', number: '06', label: 'What I Learned', hint: 'Concepts, tools, and engineering practices learned.' },
  { key: 'skillsDeveloped', number: '07', label: 'Skills Developed', hint: 'Specific abilities sharpened during the build.' },
  { key: 'finalOutcome', number: '08', label: 'Final Outcome', hint: 'What actually works, what shipped, and what remains unfinished.' },
  { key: 'futureResurrection', number: '09', label: 'Future Improvements', hint: 'What you would change or build if you revived this project.' },
];

// Engineering Career Radar 2027-2029 exact 11-stage pipeline
export const JOB_STATUSES = [
  'Not Researched',
  'Tracking',
  'Open',
  'Preparing',
  'Applied',
  'Assessment',
  'Interviewing',
  'Offer',
  'Rejected',
  'Withdrawn',
  'Ghosted',
];

export const JOB_ROLE_CATEGORIES = [
  'Full-Stack',
  'Frontend',
  'Backend',
  'Frontend / DX',
  'Product Engineering',
  'Internship',
  'AI / ML',
  'Infrastructure',
  'Security',
  'Research',
];

export const JOB_WORK_MODES = ['Remote', 'Hybrid', 'On-site'];

export const JOB_ACTIVITY_TYPES = [
  'Discovered',
  'Research',
  'Applied',
  'Recruiter Call',
  'Communication',
  'Assessment',
  'Interview',
  'Follow-up',
  'Feedback',
  'Offer',
  'Outcome',
];

// Exact 14-section Application Preparation structure
export const JOB_PREP_SECTIONS = [
  { key: 'companyResearch', number: '01', label: 'Company Research', hint: 'Business model, products, engineering blog, recent launches.' },
  { key: 'whyCompany', number: '02', label: 'Why This Company?', hint: 'Specific reasons this team, product, or culture appeals to you.' },
  { key: 'whyRole', number: '03', label: 'Why This Role?', hint: 'How this position aligns with your trajectory and strengths.' },
  { key: 'jdAnalysis', number: '04', label: 'Job Description Analysis', hint: 'Key responsibilities, signals, and hidden expectations.' },
  { key: 'technicalRequirements', number: '05', label: 'Technical Requirements', hint: 'Languages, frameworks, systems concepts, or code snippets.' },
  { key: 'matchingSkills', number: '06', label: 'Matching Skills', hint: 'Evidence from your projects/experience matching the role.' },
  { key: 'missingSkills', number: '07', label: 'Missing Skills', hint: 'Gaps to close before applying or interviewing.' },
  { key: 'prepRoadmap', number: '08', label: 'Preparation Roadmap', hint: 'Action checklist (`- [ ] task`) for getting ready.' },
  { key: 'relevantProjects', number: '09', label: 'Relevant Projects', hint: 'Talking points linking your builds to their problems.' },
  { key: 'resumeUsed', number: '10', label: 'Resume Used', hint: 'Filename, version, and customizations made for this role.' },
  { key: 'interviewPrep', number: '11', label: 'Interview Preparation', hint: 'Round structure, technical topics, behavioral stories.' },
  { key: 'recruiterQuestions', number: '12', label: 'Questions for Recruiters', hint: 'Thoughtful questions about team, roadmap, and growth.' },
  { key: 'communicationHistory', number: '13', label: 'Communication History', hint: 'Summary of emails, referrals, and recruiter threads.' },
  { key: 'finalReflection', number: '14', label: 'Final Outcome and Reflection', hint: 'What went well, what to improve next cycle.' },
];

export const OPPORTUNITY_STATUSES = [
  'Discovered',
  'Shortlisted',
  'Preparing',
  'Applied',
  'Under Review',
  'Selected',
  'Rejected',
  'Expired',
  'Withdrawn',
];

export const OPPORTUNITY_CATEGORIES = [
  'Hackathon',
  'Research Program',
  'Internship',
  'Open Source Program',
  'Fellowship',
  'Scholarship',
  'Competition',
  'Grant',
  'Conference',
];

export const OPPORTUNITY_WORK_MODES = ['Remote', 'In-person', 'Hybrid'];
export const PROFICIENCY_LEVELS = ['Learning', 'Practicing', 'Intermediate', 'Strong'];
export const PROFICIENCY_SCORE = { Learning: 1, Practicing: 2, Intermediate: 3, Strong: 4 };
export const RESOURCE_TYPES = ['Docs', 'Guide', 'Course', 'Video', 'Repo', 'Article', 'Book'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const LEARNING_TYPES = ['Article', 'Course', 'Book', 'Bug Post-Mortem', 'Paper', 'Experiment', 'Video', 'Note'];

export const ARCHIVED_PROJECT_STATUSES = ['Abandoned', 'Archived'];
export const CLOSED_JOB_STATUSES = ['Rejected', 'Ghosted', 'Withdrawn'];
export const CLOSED_OPP_STATUSES = ['Rejected', 'Expired', 'Withdrawn'];

export function normalizeProjectStatus(status) {
  const s = (status || '').toLowerCase();
  if (s === 'heaven' || s === 'completed') return 'Completed';
  if (s === 'building' || s === 'in development' || s === 'in progress') return 'In Development';
  if (s === 'limbo' || s === 'planning') return 'Planning';
  if (s === 'idea') return 'Idea';
  if (s === 'abandoned') return 'Abandoned';
  if (s === 'archived') return 'Archived';
  return status || 'Idea';
}

// Restrained monochrome-first engineering archive status palette
export function getStatusStyle(status = '') {
  const map = {
    // Projects (restrained black / charcoal / stone hierarchy)
    'Idea': 'text-[#52524c] bg-[#fafaf8] border-[#dcdcd6]',
    'Planning': 'text-[#3f3f46] bg-[#f4f4f5] border-[#d4d4d8]',
    'In Development': 'text-[#111110] bg-white border-[#1c1c1a]/45 font-medium',
    'Completed': 'text-white bg-[#1c1c1a] border-[#1c1c1a]',
    'Abandoned': 'text-[#7f2d38] bg-[#faf5f6] border-[#e5cfd3]',
    'Archived': 'text-[#73736c] bg-[#f4f4f1] border-[#e3e3de]',
    // Jobs (11-stage Career Radar pipeline — muted, readable)
    'Not Researched': 'text-[#66665f] bg-[#f7f7f5] border-[#e5e5e0]',
    'Tracking': 'text-[#474742] bg-[#f4f4f1] border-[#deded8]',
    'Open': 'text-[#2c2c28] bg-[#f7f7f4] border-[#cfcfc8]',
    'Preparing': 'text-[#6b5222] bg-[#fbf8f1] border-[#e6dcc3]',
    'Applied': 'text-[#1e3a5f] bg-[#f3f6fa] border-[#cfdbe8]',
    'Assessment': 'text-[#3f3f46] bg-[#f4f4f5] border-[#c8c8cf]',
    'Interviewing': 'text-[#7f2d38] bg-[#fcf4f5] border-[#e6c4ca]',
    'Interview': 'text-[#7f2d38] bg-[#fcf4f5] border-[#e6c4ca]',
    'Offer': 'text-white bg-[#1c1c1a] border-[#1c1c1a]',
    'Rejected': 'text-[#787870] bg-[#f6f6f3] border-[#e3e3de]',
    'Withdrawn': 'text-[#787870] bg-[#f6f6f3] border-[#e3e3de]',
    'Ghosted': 'text-[#84847c] bg-[#f7f7f5] border-[#e7e7e2]',
    // Opportunities
    'Discovered': 'text-[#52524c] bg-[#f7f7f5] border-[#e3e3de]',
    'Shortlisted': 'text-[#6b5222] bg-[#fbf8f1] border-[#e6dcc3]',
    'Under Review': 'text-[#1e3a5f] bg-[#f3f6fa] border-[#cfdbe8]',
    'Selected': 'text-white bg-[#1c1c1a] border-[#1c1c1a]',
    'Expired': 'text-[#787870] bg-[#f6f6f3] border-[#e3e3de]',
    // Proficiency & Learning
    'Learning': 'text-[#5c5c56] bg-[#f7f7f5] border-[#e3e3de]',
    'Practicing': 'text-[#3f3f46] bg-[#f4f4f5] border-[#d4d4d8]',
    'Intermediate': 'text-[#111110] bg-white border-[#1c1c1a]/35',
    'Strong': 'text-white bg-[#1c1c1a] border-[#1c1c1a]',
    'Queued': 'text-[#5c5c56] bg-[#f7f7f5] border-[#e3e3de]',
    'In Progress': 'text-[#111110] bg-white border-[#1c1c1a]/45',
  };
  return map[status] || map[normalizeProjectStatus(status)] || 'text-[#52524c] bg-[#f4f4f1] border-[#e3e3de]';
}

export function getPriorityStyle(priority = 'Medium') {
  const map = {
    Low: 'text-[#73736c] bg-[#f7f7f5] border-[#e5e5e0]',
    Medium: 'text-[#3f3f46] bg-[#f4f4f1] border-[#dcdcd6]',
    High: 'text-[#1c1c1a] bg-white border-[#a8a8a0]',
    Critical: 'text-white bg-[#1c1c1a] border-[#1c1c1a]',
  };
  return map[priority] || map.Medium;
}

export function getPriorityRank(priority = 'Medium') {
  return { Critical: 4, High: 3, Medium: 2, Low: 1 }[priority] || 2;
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + (dateStr.length === 10 ? 'T23:59:59' : ''));
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function relativeTime(isoStr) {
  if (!isoStr) return '';
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(isoStr);
}

export function slugify(text = '') {
  return text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function isValidUrl(url) {
  if (!url) return true;
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ensureUrlProtocol(url) {
  if (!url) return '';
  return url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
}

export function makeClientId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
