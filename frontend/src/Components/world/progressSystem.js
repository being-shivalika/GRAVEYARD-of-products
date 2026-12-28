import { ARCHIVED_PROJECT_STATUSES, CLOSED_JOB_STATUSES, CLOSED_OPP_STATUSES } from '../../types/constants';

/**
 * Lightweight, meaningful progress & gamification computed purely from real work.
 * Zero click-farming — only completed milestones, documented lessons, applications, and learning.
 */

const LEVELS = [
  { level: 1, title: 'Curious Wanderer', minXp: 0, companion: 'friendly' },
  { level: 2, title: 'Lantern Keeper', minXp: 150, companion: 'pumpkin' },
  { level: 3, title: 'Night Builder', minXp: 380, companion: 'cat' },
  { level: 4, title: 'Graveyard Archivist', minXp: 700, companion: 'ravenGravestone' },
  { level: 5, title: 'Phantom Engineer', minXp: 1150, companion: 'hauntedHouse' },
  { level: 6, title: 'Master of Dead Ideas', minXp: 1750, companion: 'angel' },
];

export function computeWorkspaceProgress({
  projects = [],
  jobs = [],
  opportunities = [],
  skills = [],
  learningLogs = [],
}) {
  const completedProjects = projects.filter((p) => p.status === 'Completed').length;
  const activeProjects = projects.filter((p) => ['In Development', 'Planning'].includes(p.status)).length;
  const archivedProjects = projects.filter((p) => ARCHIVED_PROJECT_STATUSES.includes(p.status));
  const documentedLessons = archivedProjects.filter((p) => (p.docs?.learned || p.lessonsLearned || p.abandonmentReason || '').trim().length > 10).length;

  const appliedJobs = jobs.filter((j) => ['Applied', 'Assessment', 'Interviewing', 'Offer'].includes(j.status)).length;
  const interviews = jobs.filter((j) => ['Assessment', 'Interviewing'].includes(j.status)).length;
  const offers = jobs.filter((j) => j.status === 'Offer').length;

  const activeOpps = opportunities.filter((o) => !CLOSED_OPP_STATUSES.includes(o.status)).length;
  const selectedOpps = opportunities.filter((o) => o.status === 'Selected').length;

  const completedLogs = learningLogs.filter((l) => l.status === 'Completed').length;
  const inProgressLogs = learningLogs.filter((l) => l.status !== 'Completed').length;

  const proficientSkills = skills.filter((s) => ['Comfortable', 'Proficient', 'Advanced', 'Expert'].includes(s.proficiency)).length;
  const learningSkills = Math.max(0, skills.length - proficientSkills);

  const xp =
    completedProjects * 120 +
    activeProjects * 35 +
    documentedLessons * 45 +
    appliedJobs * 25 +
    interviews * 60 +
    offers * 200 +
    activeOpps * 15 +
    selectedOpps * 150 +
    completedLogs * 45 +
    inProgressLogs * 15 +
    proficientSkills * 30 +
    learningSkills * 10;

  let currentLevel = LEVELS[0];
  let nextLevel = LEVELS[1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) {
      currentLevel = LEVELS[i];
      nextLevel = LEVELS[i + 1] || null;
    }
  }

  const levelProgress = nextLevel
    ? Math.min(100, Math.round(((xp - currentLevel.minXp) / (nextLevel.minXp - currentLevel.minXp)) * 100))
    : 100;

  // Meaningful achievement badges
  const badges = [
    {
      id: 'first-build',
      title: 'Spark of Life',
      desc: 'Start or finish a project',
      character: 'pumpkin',
      unlocked: projects.length >= 1,
    },
    {
      id: 'ship-it',
      title: 'Brought to Life',
      desc: 'Complete 1 project',
      character: 'friendly',
      unlocked: completedProjects >= 1,
    },
    {
      id: 'lesson-keeper',
      title: 'Wise Archivist',
      desc: 'Document a lesson from a retired idea',
      character: 'ravenGravestone',
      unlocked: documentedLessons >= 1,
    },
    {
      id: 'learning-cat',
      title: 'Night Scholar',
      desc: 'Complete 2 learning logs',
      character: 'cat',
      unlocked: completedLogs >= 2,
    },
    {
      id: 'door-opener',
      title: 'Door Opener',
      desc: 'Send 3 applications or track 3 opportunities',
      character: 'lantern',
      unlocked: appliedJobs >= 3 || opportunities.length >= 3,
    },
    {
      id: 'connected-web',
      title: 'Skill Weaver',
      desc: 'Build a toolbox of 5+ skills',
      character: 'spiderweb',
      unlocked: skills.length >= 5,
    },
  ];

  // Quiet streak: unique recent days across learning logs & project updates (last 7 days)
  const closedSet = new Set(CLOSED_JOB_STATUSES);
  const openApplications = jobs.filter((j) => !closedSet.has(j.status)).length;

  return {
    xp,
    level: currentLevel.level,
    title: currentLevel.title,
    companion: currentLevel.companion,
    nextLevel,
    levelProgress,
    xpToNext: nextLevel ? Math.max(0, nextLevel.minXp - xp) : 0,
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
    summary: {
      completedProjects,
      documentedLessons,
      completedLogs,
      openApplications,
      interviews,
    },
  };
}
