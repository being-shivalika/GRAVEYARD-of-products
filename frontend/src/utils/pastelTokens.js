/**
 * Graveyard — Five-Accent Soft Pastel Editorial Design Tokens
 * Signature muted pastels paired with #252525 ink, #777570 muted ink, and #FAF9F6 canvas.
 */

export const SIGNATURE_PALETTE = {
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    base: '#DCCCF2',
    soft: '#F0EAF9',
    hover: '#CBB3EA',
    active: '#BC9FE4',
    border: '#C5AEE5',
    ink: '#3A2E4D',
    dot: '#8668B3',
    btnClass: 'nb-btn-lavender',
    toneClass: 'tone-lavender',
  },
  sage: {
    id: 'sage',
    name: 'Sage Green',
    base: '#D3E5D0',
    soft: '#EDF4EB',
    hover: '#BDD7B8',
    active: '#ABCBA5',
    border: '#B4CFB0',
    ink: '#2E442A',
    dot: '#658E5D',
    btnClass: 'nb-btn-sage',
    toneClass: 'tone-sage',
  },
  butter: {
    id: 'butter',
    name: 'Butter Yellow',
    base: '#F2E4AE',
    soft: '#F9F3DE',
    hover: '#E9D58C',
    active: '#E0C871',
    border: '#DECB86',
    ink: '#4D401E',
    dot: '#B9973B',
    btnClass: 'nb-btn-butter',
    toneClass: 'tone-butter',
  },
  rose: {
    id: 'rose',
    name: 'Dusty Rose',
    base: '#EBCFD7',
    soft: '#F6EBEE',
    hover: '#E0B8C4',
    active: '#D6A4B3',
    border: '#DAB4C0',
    ink: '#562C37',
    dot: '#AD6878',
    btnClass: 'nb-btn-rose',
    toneClass: 'tone-rose',
  },
  blue: {
    id: 'blue',
    name: 'Powder Blue',
    base: '#D0E2F2',
    soft: '#EBF2F9',
    hover: '#B8D2EA',
    active: '#A2C4E3',
    border: '#B0CAE2',
    ink: '#263D52',
    dot: '#5C87AF',
    btnClass: 'nb-btn-blue',
    toneClass: 'tone-blue',
  },
};

export const CATEGORY_TONE = {
  overview: 'lavender',
  project: 'lavender',
  projects: 'lavender',
  records: 'lavender',
  job: 'blue',
  jobs: 'blue',
  applications: 'blue',
  company: 'blue',
  companies: 'blue',
  opportunity: 'sage',
  opportunities: 'sage',
  skill: 'butter',
  skills: 'butter',
  deadline: 'butter',
  deadlines: 'butter',
  settings: 'butter',
  archive: 'rose',
  graveyard: 'rose',
  idea: 'rose',
  ideas: 'rose',
  learning: 'rose',
};

const TONE_ALIAS = {
  periwinkle: 'lavender',
  lavender: 'lavender',
  blue: 'blue',
  sage: 'sage',
  butter: 'butter',
  orange: 'butter',
  peach: 'butter',
  rose: 'rose',
  neutral: 'lavender',
};

export function normalizeTone(tone) {
  if (!tone) return 'lavender';
  if (TONE_ALIAS[tone]) return TONE_ALIAS[tone];
  if (CATEGORY_TONE[tone]) return CATEGORY_TONE[tone];
  return 'lavender';
}

export function getToneMeta(tone) {
  return SIGNATURE_PALETTE[normalizeTone(tone)];
}

export function getToneClass(tone) {
  return getToneMeta(tone).toneClass;
}

export function getButtonClass(tone = 'lavender') {
  if (tone === 'danger' || tone === 'destructive') return 'nb-btn-danger';
  if (tone === 'secondary') return 'nb-btn-secondary';
  if (tone === 'ghost' || tone === 'tertiary') return 'nb-btn-ghost';
  if (tone === 'save' || tone === 'confirm' || tone === 'submit') return 'nb-btn-butter';
  if (tone === 'search') return 'nb-btn-blue';
  if (tone === 'restore') return 'nb-btn-sage';
  return getToneMeta(tone).btnClass;
}

export const TONE_BADGE_CLASSES = {
  lavender: 'bg-[#DCCCF2] text-[#252525] border border-[#C5AEE5]/80',
  periwinkle: 'bg-[#DCCCF2] text-[#252525] border border-[#C5AEE5]/80',
  sage: 'bg-[#D3E5D0] text-[#252525] border border-[#B4CFB0]/80',
  butter: 'bg-[#F2E4AE] text-[#252525] border border-[#DECB86]/80',
  orange: 'bg-[#F2E4AE] text-[#252525] border border-[#DECB86]/80',
  peach: 'bg-[#F2E4AE] text-[#252525] border border-[#DECB86]/80',
  rose: 'bg-[#EBCFD7] text-[#252525] border border-[#DAB4C0]/80',
  blue: 'bg-[#D0E2F2] text-[#252525] border border-[#B0CAE2]/80',
  neutral: 'bg-[#F1EFE9] text-[#55534E] border border-[#DDD8CC]/70',
  surface: 'bg-white/90 text-[#252525] border border-black/8',
};
