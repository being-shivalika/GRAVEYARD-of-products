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

// Five-accent Soft Pastel Editorial status palette (dark charcoal ink for readability)
export function getStatusStyle(status = '') {
  const map = {
    // Projects
    'Idea': 'text-[#4D401E] bg-[#F2E4AE] border-[#DECB86]/80',
    'Planning': 'text-[#263D52] bg-[#D0E2F2] border-[#B0CAE2]/80',
    'In Development': 'text-[#3A2E4D] bg-[#DCCCF2] border-[#C5AEE5]/80',
    'Completed': 'text-[#2E442A] bg-[#D3E5D0] border-[#B4CFB0]/80',
    'Abandoned': 'text-[#562C37] bg-[#EBCFD7] border-[#DAB4C0]/80',
    'Archived': 'text-[#562C37] bg-[#F6EBEE] border-[#DAB4C0]/70',
    // Jobs (11-stage Career Radar pipeline)
    'Not Researched': 'text-[#55534E] bg-[#F1EFE9] border-[#DDD8CC]/70',
    'Tracking': 'text-[#263D52] bg-[#EBF2F9] border-[#B0CAE2]/70',
    'Open': 'text-[#263D52] bg-[#D0E2F2] border-[#B0CAE2]/80',
    'Preparing': 'text-[#4D401E] bg-[#F2E4AE] border-[#DECB86]/80',
    'Applied': 'text-[#3A2E4D] bg-[#DCCCF2] border-[#C5AEE5]/80',
    'Assessment': 'text-[#4D401E] bg-[#F9F3DE] border-[#DECB86]/70',
    'Interviewing': 'text-[#562C37] bg-[#EBCFD7] border-[#DAB4C0]/80',
    'Interview': 'text-[#562C37] bg-[#EBCFD7] border-[#DAB4C0]/80',
    'Offer': 'text-[#2E442A] bg-[#D3E5D0] border-[#B4CFB0]/80',
    'Rejected': 'text-[#562C37] bg-[#F6EBEE] border-[#DAB4C0]/70',
    'Withdrawn': 'text-[#55534E] bg-[#EFEDE8] border-[#DDD8CC]/70',
    'Ghosted': 'text-[#55534E] bg-[#EFEDE8] border-[#DDD8CC]/70',
    // Opportunities
    'Discovered': 'text-[#263D52] bg-[#D0E2F2] border-[#B0CAE2]/80',
    'Shortlisted': 'text-[#4D401E] bg-[#F2E4AE] border-[#DECB86]/80',
    'Under Review': 'text-[#3A2E4D] bg-[#DCCCF2] border-[#C5AEE5]/80',
    'Selected': 'text-[#2E442A] bg-[#D3E5D0] border-[#B4CFB0]/80',
    'Expired': 'text-[#562C37] bg-[#F6EBEE] border-[#DAB4C0]/70',
    // Companies / Proficiency / Learning
    'Dream': 'text-[#4D401E] bg-[#F2E4AE] border-[#DECB86]/80',
    'Tracked': 'text-[#263D52] bg-[#D0E2F2] border-[#B0CAE2]/80',
    'Learning': 'text-[#4D401E] bg-[#F2E4AE] border-[#DECB86]/80',
    'Practicing': 'text-[#3A2E4D] bg-[#F0EAF9] border-[#C5AEE5]/70',
    'Intermediate': 'text-[#263D52] bg-[#D0E2F2] border-[#B0CAE2]/80',
    'Strong': 'text-[#2E442A] bg-[#D3E5D0] border-[#B4CFB0]/80',
    'Queued': 'text-[#55534E] bg-[#F1EFE9] border-[#DDD8CC]/70',
    'In Progress': 'text-[#3A2E4D] bg-[#DCCCF2] border-[#C5AEE5]/80',
  };
  return map[status] || map[normalizeProjectStatus(status)] || 'text-[#55534E] bg-[#F1EFE9] border-[#DDD8CC]/70';
}

export function getPriorityStyle(priority = 'Medium') {
  const map = {
    Low: 'text-[#55534E] bg-[#F1EFE9] border-[#DDD8CC]/70',
    Medium: 'text-[#263D52] bg-[#D0E2F2] border-[#B0CAE2]/80',
    High: 'text-[#4D401E] bg-[#F2E4AE] border-[#DECB86]/80',
    Critical: 'text-[#562C37] bg-[#EBCFD7] border-[#DAB4C0]/80',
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
