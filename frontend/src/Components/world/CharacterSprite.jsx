import { getCharacter } from './characterAssets';

const ANIM_CLASS = {
  none: '',
  enter: 'animate-ghost-enter',
  float: 'animate-float-gentle',
  'float-slow': 'animate-float-slow',
  glow: 'animate-lantern-glow',
  gravestone: 'animate-gravestone-settle',
  mist: 'animate-mist-drift',
  celebrate: 'animate-celebrate',
};

/**
 * Reusable transparent sticker illustration component.
 * Always lazy-loaded (unless priority={true} for above-the-fold heroes).
 */
export default function CharacterSprite({
  name = 'friendly',
  alt = '',
  className = '',
  animation = 'none',
  softShadow = false,
  priority = false,
  style,
}) {
  const char = getCharacter(name);
  const animCls = ANIM_CLASS[animation] || '';
  const shadowCls = animation === 'glow'
    ? ''
    : softShadow
      ? 'gy-character-img-soft'
      : 'gy-character-img';

  return (
    <img
      src={char.src}
      alt={alt}
      aria-hidden={alt === '' ? 'true' : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      draggable="false"
      style={style}
      className={`object-contain select-none pointer-events-none ${shadowCls} ${animCls} ${className}`}
    />
  );
}
