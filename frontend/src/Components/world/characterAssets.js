/**
 * Graveyard — Contextual Character Asset Registry
 * Every asset is cropped directly from the uploaded hand-drawn sticker sheets,
 * background-removed to transparent PNG, and stored under /characters/*.
 */

export const CHARACTERS = {
  friendly: {
    src: '/characters/ghost-friendly.png',
    label: 'Friendly Ghost',
    role: 'Welcome, onboarding, empty projects, hints',
  },
  pumpkin: {
    src: '/characters/ghost-pumpkin.png',
    label: 'Pumpkin Ghost',
    role: 'Quick Add, creating new projects & opportunities',
  },
  sleeping: {
    src: '/characters/ghost-shy.png',
    label: 'Resting Ghost',
    role: 'Empty activity, no deadlines, no search results',
  },
  disappearing: {
    src: '/characters/ghosts-trio.png',
    label: 'Disappearing Ghosts',
    role: 'Completed tasks, archive confirmations, success moments',
  },
  spooky: {
    src: '/characters/ghost-spooky.png',
    label: 'Wavy Ghost',
    role: 'Not found states and playful surprises',
  },
  bat: {
    src: '/characters/bat-cute.png',
    label: 'Friendly Bat',
    role: 'Navigation transitions and subtle hover accents',
  },
  batGothic: {
    src: '/characters/bat-gothic.png',
    label: 'Gothic Bat',
    role: 'Archive transitions and nocturnal ambience',
  },
  batsTrio: {
    src: '/characters/bats-trio.png',
    label: 'Bat Trio',
    role: 'Overview and opportunities sky layer',
  },
  cat: {
    src: '/characters/cat-ghost.png',
    label: 'Ghost Cat',
    role: 'Learning achievements, milestones, completed goals',
  },
  gravestoneRip: {
    src: '/characters/gravestone-rip.png',
    label: 'Wildflower Gravestone',
    role: 'Archived ideas and abandoned products',
  },
  gravestoneCross: {
    src: '/characters/gravestone-cross.png',
    label: 'Weathered Gravestone',
    role: 'Project retrospectives and retired builds',
  },
  gravestoneSkull: {
    src: '/characters/gravestone-skull.png',
    label: 'Skull Gravestone',
    role: 'Graveyard archive centerpiece',
  },
  ravenGravestone: {
    src: '/characters/raven-gravestone.png',
    label: 'Raven on Gravestone',
    role: 'Post-mortems and lessons learned',
  },
  hauntedHouse: {
    src: '/characters/haunted-house.png',
    label: 'Haunted House',
    role: 'Graveyard identity, Overview and Archive landmark',
  },
  cemeteryGate: {
    src: '/characters/cemetery-gate.png',
    label: 'Iron Cemetery Gate',
    role: 'Entryway, authentication and Archive header',
  },
  lantern: {
    src: '/characters/lantern-vintage.png',
    label: 'Vintage Lantern',
    role: 'Upcoming deadlines, events and reminders',
  },
  lanternGothic: {
    src: '/characters/lantern-gothic.png',
    label: 'Gothic Lantern',
    role: 'Urgent deadlines and focus highlights',
  },
  spiderweb: {
    src: '/characters/spiderweb.png',
    label: 'Spiderweb',
    role: 'Related projects, connected skills and knowledge graph',
  },
  moon: {
    src: '/characters/moon-clouds.png',
    label: 'Full Moon',
    role: 'Sky parallax backdrop layer',
  },
  moonGothic: {
    src: '/characters/moon-gothic.png',
    label: 'Gothic Moon',
    role: 'Archive atmospheric sky layer',
  },
  deadTree: {
    src: '/characters/dead-tree.png',
    label: 'Gnarled Tree',
    role: 'Depth framing element',
  },
  mistPurple: {
    src: '/characters/mist-purple.png',
    label: 'Purple Mist',
    role: 'Subtle atmospheric mist layer',
  },
  mistGrey: {
    src: '/characters/mist-grey.png',
    label: 'Grey Mist',
    role: 'Archive atmospheric fog layer',
  },
  boo: {
    src: '/characters/boo-bubble.png',
    label: 'Boo Bubble',
    role: 'Playful milestone popup accent',
  },
  cloudEyes: {
    src: '/characters/cloud-eyes.png',
    label: 'Watchful Cloud',
    role: 'No search results and company watching',
  },
  rose: {
    src: '/characters/gothic-rose.png',
    label: 'Gothic Rose',
    role: 'Thoughtful remembrance accent',
  },
  skull: {
    src: '/characters/skull-mound.png',
    label: 'Skull Mound',
    role: 'Abandoned experiment marker',
  },
  shovel: {
    src: '/characters/shovel.png',
    label: 'Digging Shovel',
    role: 'Unpacking ideas and starting new experiments',
  },
  angel: {
    src: '/characters/stone-angel.png',
    label: 'Stone Angel',
    role: 'Completed milestones memorial',
  },
  deadGrass: {
    src: '/characters/dead-grass.png',
    label: 'Dry Grass',
    role: 'Foreground grounding layer',
  },
  graveMound: {
    src: '/characters/grave-mound.png',
    label: 'Grave Mound',
    role: 'Archive depth accent',
  },
  woodenCross: {
    src: '/characters/wooden-cross.png',
    label: 'Vine Cross',
    role: 'Archived marker',
  },
};

export function getCharacter(key) {
  return CHARACTERS[key] || CHARACTERS.friendly;
}
