const Task = require('../models/Task');
const Reward = require('../models/Reward');

const REWARD_STEP = 5;

// Graveyard-themed collectible relics earned purely for consistency (never alters skill mastery)
const COLLECTIBLE_RELICS = [
  { key: 'lantern', name: 'Amber Lantern', description: 'Lit through steady, small steps.' },
  { key: 'friendly', name: 'Quiet Companion', description: 'A loyal ghost watching over your desk.' },
  { key: 'cat', name: 'Night Scholar Cat', description: 'Found after another stretch of focused work.' },
  { key: 'ravenGravestone', name: 'Ink Raven', description: 'Perches beside thoughtful retrospectives.' },
  { key: 'spiderweb', name: 'Silver Web', description: 'Marks connections built over time.' },
  { key: 'moon', name: 'Harvest Moon', description: 'A calm milestone on the horizon.' },
  { key: 'hauntedHouse', name: 'Keepers Manor', description: 'Built stone by stone, five tasks at a time.' },
  { key: 'rose', name: 'Pressed Rose', description: 'Kept between pages of your notebook.' },
  { key: 'shovel', name: 'Field Shovel', description: 'For turning rough ideas into real builds.' },
  { key: 'angel', name: 'Stone Sentinel', description: 'Rare relic for enduring consistency.' },
];

function formatLocalDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Computes timezone-safe consistency stats from YYYY-MM-DD completedDate values.
 */
function computeStreakAndMonthly(completedDates = [], todayKey = formatLocalDate()) {
  const uniqueDays = new Set(completedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '')));
  const monthPrefix = todayKey.slice(0, 7);
  const completedThisMonth = completedDates.filter((d) => (d || '').startsWith(monthPrefix)).length;

  let streak = 0;
  // Allow streak to continue if user hasn't completed today yet but completed yesterday
  let cursor = uniqueDays.has(todayKey)
    ? todayKey
    : uniqueDays.has(shiftDateKey(todayKey, -1))
      ? shiftDateKey(todayKey, -1)
      : null;

  if (cursor) {
    while (uniqueDays.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    }
  }

  return { streak, completedThisMonth };
}

/**
 * Safely recalculates and unlocks any newly earned rewards (idempotent via unique index).
 * Historical rewards are preserved even if a task is later uncompleted.
 */
async function syncRewardsForUser(userId, todayKey = formatLocalDate()) {
  const completedTasks = await Task.find({ userId, completed: true })
    .select('completedDate completedAt')
    .lean();

  const totalCompleted = completedTasks.length;
  const earnedMilestones = Math.floor(totalCompleted / REWARD_STEP);
  const newlyUnlocked = [];

  for (let i = 1; i <= earnedMilestones; i++) {
    const milestoneNumber = i * REWARD_STEP;
    const relic = COLLECTIBLE_RELICS[(i - 1) % COLLECTIBLE_RELICS.length];
    const existing = await Reward.findOne({ userId, milestoneNumber }).lean();
    if (!existing) {
      try {
        const created = await Reward.create({
          userId,
          milestoneNumber,
          itemKey: relic.key,
          itemName: relic.name,
          description: relic.description,
          unlockedAt: new Date(),
        });
        newlyUnlocked.push({
          _id: created._id.toString(),
          milestoneNumber: created.milestoneNumber,
          itemKey: created.itemKey,
          itemName: created.itemName,
          description: created.description,
          unlockedAt: created.unlockedAt,
        });
      } catch (err) {
        // Ignore duplicate key race safely
        if (err.code !== 11000) throw err;
      }
    }
  }

  const rewards = await Reward.find({ userId }).sort({ milestoneNumber: -1 }).lean();
  const completedDates = completedTasks.map(
    (t) => t.completedDate || (t.completedAt ? formatLocalDate(new Date(t.completedAt)) : '')
  );
  const { streak, completedThisMonth } = computeStreakAndMonthly(completedDates, todayKey);

  const remainder = totalCompleted % REWARD_STEP;
  const nextMilestone = (Math.floor(totalCompleted / REWARD_STEP) + 1) * REWARD_STEP;

  return {
    rewards: rewards.map((r) => ({
      _id: r._id.toString(),
      milestoneNumber: r.milestoneNumber,
      itemKey: r.itemKey,
      itemName: r.itemName,
      description: r.description,
      unlockedAt: r.unlockedAt,
    })),
    newlyUnlocked,
    stats: {
      totalCompleted,
      streak,
      completedThisMonth,
      rewardStep: REWARD_STEP,
      progressToNext: remainder,
      remainingToNext: REWARD_STEP - remainder,
      nextMilestone,
    },
  };
}

module.exports = {
  REWARD_STEP,
  COLLECTIBLE_RELICS,
  formatLocalDate,
  computeStreakAndMonthly,
  syncRewardsForUser,
};
