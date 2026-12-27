import { TONE_BADGE_CLASSES } from '../../utils/pastelTokens';

export default function CategoryBadge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium whitespace-nowrap ${
        TONE_BADGE_CLASSES[tone] || TONE_BADGE_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
