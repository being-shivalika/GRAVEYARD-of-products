export const DEFAULT_APPEARANCE = {
  theme: 'light', // 'light' | 'dark' | 'system'
  accentColor: '#1c1c1a',
  contrast: 'standard', // 'standard' | 'high'
};

export const THEME_CACHE_KEY = 'graveyard_appearance_hint_v1';

export const ACCENT_PRESETS = [
  { id: 'charcoal', name: 'Charcoal', hex: '#1c1c1a' },
  { id: 'slate-blue', name: 'Slate Blue', hex: '#334e68' },
  { id: 'muted-purple', name: 'Muted Purple', hex: '#554569' },
  { id: 'forest-green', name: 'Forest Green', hex: '#2d5442' },
  { id: 'burgundy', name: 'Burgundy', hex: '#7a2e3a' },
  { id: 'warm-amber', name: 'Warm Amber', hex: '#8a5a19' },
  { id: 'teal', name: 'Teal', hex: '#1f5f66' },
];

export function isValidHex(hex) {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

export function normalizeHex(hex, fallback = DEFAULT_APPEARANCE.accentColor) {
  return isValidHex(hex) ? hex.trim().toLowerCase() : fallback;
}

export function hexToRgb(hex) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

function mixHex(hexA, hexB, amount) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex({
    r: a.r + (b.r - a.r) * amount,
    g: a.g + (b.g - a.g) * amount,
    b: a.b + (b.b - a.b) * amount,
  });
}

export function getAccessibleForeground(bgHex) {
  const whiteRatio = contrastRatio(bgHex, '#ffffff');
  const darkRatio = contrastRatio(bgHex, '#111110');
  return whiteRatio >= darkRatio ? '#ffffff' : '#111110';
}

export function resolveThemeMode(themePref = 'light') {
  if (themePref === 'dark') return 'dark';
  if (themePref === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }
  return 'light';
}

/**
 * Computes WCAG-safe accent tokens for both Light and Dark surfaces.
 * Returns { accent, accentHover, accentFg, accentText, accentSoft, accentBorder, accentRing, contrastOnSurface, warning }
 */
export function computeAccentTokens(rawHex, resolvedMode = 'light') {
  const isDark = resolvedMode === 'dark';
  const baseHex = normalizeHex(rawHex);
  const surfaceBg = isDark ? '#141413' : '#ffffff';
  const isDefaultCharcoal = baseHex === '#1c1c1a';

  // In Dark Mode, default Charcoal lifts cleanly to soft paper white for primary controls
  let accent = isDark && isDefaultCharcoal ? '#f0f0ec' : baseHex;
  let warning = null;

  // Compute readable button foreground
  const accentFg = getAccessibleForeground(accent);
  const fgRatio = contrastRatio(accent, accentFg);

  // Ensure text/links using the accent remain legible against the active background
  let accentText = accent;
  const rawSurfaceRatio = contrastRatio(baseHex, surfaceBg);
  if (contrastRatio(accentText, surfaceBg) < 4.5) {
    // Gently lighten on dark mode or darken on light mode until readable
    const target = isDark ? '#ffffff' : '#111110';
    for (let step = 1; step <= 10; step++) {
      const candidate = mixHex(accentText, target, step * 0.1);
      if (contrastRatio(candidate, surfaceBg) >= 4.6) {
        accentText = candidate;
        break;
      }
    }
    if (!isDefaultCharcoal && rawSurfaceRatio < 3.0) {
      warning = `This accent has low contrast (${rawSurfaceRatio.toFixed(1)}:1) on ${isDark ? 'dark' : 'light'} backgrounds. Foreground text and links were automatically adjusted for readability.`;
    }
  }

  // Hover shifts subtly lighter in dark mode or darker in light mode
  const accentHover = isDark
    ? mixHex(accent, '#ffffff', isDefaultCharcoal ? 0.25 : 0.14)
    : mixHex(accent, contrastRatio(accent, '#ffffff') > 3 ? '#ffffff' : '#000000', 0.14);

  const { r, g, b } = hexToRgb(accentText);
  const accentSoft = isDefaultCharcoal
    ? (isDark ? '#25202e' : '#eee7f7')
    : isDark
    ? `rgba(${r}, ${g}, ${b}, 0.16)`
    : `rgba(${r}, ${g}, ${b}, 0.09)`;
  const accentBorder = isDefaultCharcoal
    ? (isDark ? '#3c344a' : '#dcd1eb')
    : isDark
    ? `rgba(${r}, ${g}, ${b}, 0.42)`
    : `rgba(${r}, ${g}, ${b}, 0.30)`;
  const accentRing = isDark ? `rgba(${r}, ${g}, ${b}, 0.40)` : `rgba(${r}, ${g}, ${b}, 0.22)`;

  return {
    accent,
    accentHover,
    accentFg,
    accentText,
    accentSoft,
    accentBorder,
    accentRing,
    fgRatio,
    warning,
  };
}

export function applyAppearance(settings = {}, { persistHint = true } = {}) {
  if (typeof document === 'undefined') return null;

  const theme = ['light', 'dark', 'system'].includes(settings.theme) ? settings.theme : DEFAULT_APPEARANCE.theme;
  const accentColor = normalizeHex(settings.accentColor, DEFAULT_APPEARANCE.accentColor);
  const contrast = ['standard', 'high'].includes(settings.contrast) ? settings.contrast : DEFAULT_APPEARANCE.contrast;
  const resolved = resolveThemeMode(theme);
  const tokens = computeAccentTokens(accentColor, resolved);

  const root = document.documentElement;
  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-theme-pref', theme);
  root.setAttribute('data-contrast', contrast);
  root.style.colorScheme = resolved;

  root.style.setProperty('--accent', tokens.accent);
  root.style.setProperty('--accent-hover', tokens.accentHover);
  root.style.setProperty('--accent-fg', tokens.accentFg);
  root.style.setProperty('--accent-text', tokens.accentText);
  root.style.setProperty('--accent-soft', tokens.accentSoft);
  root.style.setProperty('--accent-border', tokens.accentBorder);
  root.style.setProperty('--accent-ring', tokens.accentRing);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#0e0e0d' : '#000000');
  }

  if (persistHint) {
    try {
      localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({ theme, accentColor, contrast }));
    } catch {}
  }

  return { resolved, tokens };
}

export function clearThemeHint() {
  try {
    localStorage.removeItem(THEME_CACHE_KEY);
  } catch {}
  applyAppearance(DEFAULT_APPEARANCE, { persistHint: false });
}
