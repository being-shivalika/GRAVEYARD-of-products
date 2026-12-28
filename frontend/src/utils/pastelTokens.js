/**
 * Graveyard — Warm Paper, Charcoal & Amber Accent Tokens
 * Main background: #F8F8F6 · Surface: #FFFFFF · Secondary: #F0F0ED
 * Text: #242424 / #777777 · Borders: #E8E7E3
 * Accents: Amber 300 (#FCD34D), Warm Orange (#D99543), Dark CTA (#242424), Muted Success (#A5B49D)
 *
 * Exports preserve full compatibility across all existing components.
 */

export const SIGNATURE_PALETTE = {
  amber: {
    id: 'amber',
    name: 'Amber',
    base: '#FEF3C7',
    soft: '#FFFBEB',
    hover: '#FDE68A',
    active: '#FCD34D',
    border: '#F0D58C',
    ink: '#5A3E0A',
    dot: '#D99543',
    btnClass: 'nb-btn-primary',
    toneClass: 'tone-amber',
  },
  charcoal: {
    id: 'charcoal',
    name: 'Warm Neutral',
    base: '#F0F0ED',
    soft: '#F8F8F6',
    hover: '#E6E5E0',
    active: '#DCDAD4',
    border: '#E8E7E3',
    ink: '#242424',
    dot: '#777777',
    btnClass: 'nb-btn-primary',
    toneClass: 'tone-neutral',
  },
  success: {
    id: 'success',
    name: 'Muted Sage',
    base: '#ECF0E9',
    soft: '#F4F6F2',
    hover: '#DFE6DB',
    active: '#CFD8C9',
    border: '#C6D1BF',
    ink: '#364430',
    dot: '#A5B49D',
    btnClass: 'nb-btn-primary',
    toneClass: 'tone-success',
  },
};

export const CATEGORY_TONE = {
  overview: 'amber',
  project: 'amber',
  projects: 'amber',
  records: 'charcoal',
  job: 'charcoal',
  jobs: 'charcoal',
  applications: 'charcoal',
  company: 'charcoal',
  companies: 'charcoal',
  opportunity: 'amber',
  opportunities: 'amber',
  skill: 'amber',
  skills: 'amber',
  deadline: 'amber',
  deadlines: 'amber',
  settings: 'charcoal',
  archive: 'charcoal',
  graveyard: 'charcoal',
  idea: 'amber',
  ideas: 'amber',
  learning: 'charcoal',
};

const TONE_ALIAS = {
  amber: 'amber',
  yellow: 'amber',
  butter: 'amber',
  orange: 'amber',
  peach: 'amber',
  sage: 'success',
  success: 'success',
  blue: 'charcoal',
  rose: 'charcoal',
  neutral: 'charcoal',
  charcoal: 'charcoal',
  // Legacy keys remapped cleanly away from purple
  lavender: 'amber',
  periwinkle: 'amber',
  purple: 'amber',
};

export function normalizeTone(tone) {
  if (!tone) return 'charcoal';
  if (TONE_ALIAS[tone]) return TONE_ALIAS[tone];
  if (CATEGORY_TONE[tone]) return CATEGORY_TONE[tone];
  return 'charcoal';
}

export function getToneMeta(tone) {
  return SIGNATURE_PALETTE[normalizeTone(tone)] || SIGNATURE_PALETTE.charcoal;
}

export function getToneClass(tone) {
  return getToneMeta(tone).toneClass;
}

export function getButtonClass(tone = 'primary') {
  if (tone === 'danger' || tone === 'destructive') return 'nb-btn-danger';
  if (tone === 'secondary' || tone === 'blue' || tone === 'rose') return 'nb-btn-secondary';
  if (tone === 'ghost' || tone === 'tertiary') return 'nb-btn-ghost';
  if (tone === 'search') return 'nb-btn-secondary';
  if (tone === 'amber' || tone === 'yellow' || tone === 'butter' || tone === 'save' || tone === 'confirm') return 'nb-btn-amber';
  return 'nb-btn-primary';
}

export const TONE_BADGE_CLASSES = {
  amber: 'bg-[#FEF3C7] text-[#5A3E0A] border border-[#F0D58C]',
  yellow: 'bg-[#FEF3C7] text-[#5A3E0A] border border-[#F0D58C]',
  butter: 'bg-[#FEF3C7] text-[#5A3E0A] border border-[#F0D58C]',
  orange: 'bg-[#FDF1E0] text-[#7A4A12] border border-[#EAC69A]',
  peach: 'bg-[#FDF1E0] text-[#7A4A12] border border-[#EAC69A]',
  lavender: 'bg-[#FEF3C7] text-[#5A3E0A] border border-[#F0D58C]',
  periwinkle: 'bg-[#FEF3C7] text-[#5A3E0A] border border-[#F0D58C]',
  purple: 'bg-[#FEF3C7] text-[#5A3E0A] border border-[#F0D58C]',
  sage: 'bg-[#ECF0E9] text-[#364430] border border-[#C6D1BF]',
  success: 'bg-[#ECF0E9] text-[#364430] border border-[#C6D1BF]',
  rose: 'bg-[#F0F0ED] text-[#4A4A46] border border-[#DCDAD3]',
  blue: 'bg-[#F0F0ED] text-[#3A3A38] border border-[#DCDAD3]',
  neutral: 'bg-[#F0F0ED] text-[#555550] border border-[#E2E0D9]',
  charcoal: 'bg-[#F0F0ED] text-[#3A3A38] border border-[#DCDAD3]',
  surface: 'bg-white text-[#242424] border border-[#E8E7E3]',
};
