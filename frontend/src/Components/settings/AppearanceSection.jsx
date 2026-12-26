import { useState, useEffect, useMemo, useRef } from 'react';
import { useArchive } from '../../data/archiveStore';
import {
  ACCENT_PRESETS,
  DEFAULT_APPEARANCE,
  isValidHex,
  normalizeHex,
  resolveThemeMode,
  computeAccentTokens,
  applyAppearance,
} from '../../utils/theme';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', desc: 'Warm paper white & dark ink' },
  { id: 'dark', label: 'Dark', desc: 'Deep charcoal & soft white' },
  { id: 'system', label: 'System', desc: 'Follows device preference' },
];

const CONTRAST_OPTIONS = [
  { id: 'standard', label: 'Standard Contrast', desc: 'Calm subtle borders and restrained ink' },
  { id: 'high', label: 'High Contrast', desc: 'Crisper borders, sharper text, stronger focus rings' },
];

export default function AppearanceSection() {
  const { settings, updateSettings, pushToast } = useArchive();

  const currentTheme = settings.theme || DEFAULT_APPEARANCE.theme;
  const currentAccent = normalizeHex(settings.accentColor, DEFAULT_APPEARANCE.accentColor);
  const currentContrast = settings.contrast || DEFAULT_APPEARANCE.contrast;

  const [hexDraft, setHexDraft] = useState(currentAccent);
  const debounceRef = useRef(null);

  useEffect(() => {
    setHexDraft(currentAccent);
  }, [currentAccent]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const resolvedMode = resolveThemeMode(currentTheme);
  const previewTokens = useMemo(
    () => computeAccentTokens(currentAccent, resolvedMode),
    [currentAccent, resolvedMode]
  );

  const commitPatch = (patch) => {
    const next = {
      theme: patch.theme ?? currentTheme,
      accentColor: patch.accentColor ?? currentAccent,
      contrast: patch.contrast ?? currentContrast,
    };
    applyAppearance(next, { persistHint: true });
    updateSettings(patch);
  };

  const handleAccentDrag = (hex) => {
    const clean = hex.toLowerCase();
    setHexDraft(clean);
    applyAppearance({ theme: currentTheme, accentColor: clean, contrast: currentContrast }, { persistHint: true });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateSettings({ accentColor: clean });
    }, 300);
  };

  const handleHexInput = (val) => {
    setHexDraft(val);
    if (isValidHex(val)) {
      handleAccentDrag(val.trim());
    }
  };

  const handleReset = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setHexDraft(DEFAULT_APPEARANCE.accentColor);
    commitPatch({ ...DEFAULT_APPEARANCE });
    pushToast('Appearance reset to default', 'info');
  };

  const isDefault =
    currentTheme === DEFAULT_APPEARANCE.theme &&
    currentAccent === DEFAULT_APPEARANCE.accentColor &&
    currentContrast === DEFAULT_APPEARANCE.contrast;

  return (
    <section className="p-4 sm:p-5 rounded-xl sm:rounded-lg border border-[#e8e8e3] bg-white space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#1c1c1a]">Appearance &amp; Accessibility</h2>
          <p className="text-xs text-[#787870] mt-0.5">
            Saved to your account · synced across your devices
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={isDefault}
          className="nb-btn-ghost text-xs disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Reset to default
        </button>
      </div>

      {/* 1. Theme Selection with Visual Previews */}
      <div className="space-y-2.5">
        <label className="nb-label mb-0">Theme</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {THEME_OPTIONS.map((opt) => {
            const active = currentTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => commitPatch({ theme: opt.id })}
                aria-pressed={active}
                className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent-ring)] bg-[var(--bg-surface-alt)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <ThemeMiniPreview mode={opt.id} accent={previewTokens.accent} />
                <div className="flex items-center justify-between gap-1 mt-2">
                  <span className="text-xs font-medium text-[#1c1c1a]">{opt.label}</span>
                  {active && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </div>
                <p className="text-[11px] text-[#787870] mt-0.5 leading-snug">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Accent Color Presets + 3. Custom Color Picker */}
      <div className="space-y-2.5 pt-4 border-t border-[#f0f0ec]">
        <div className="flex items-center justify-between gap-2">
          <label className="nb-label mb-0">Accent Color</label>
          <span className="font-mono text-[11px] text-[#787870] uppercase">{currentAccent}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {ACCENT_PRESETS.map((preset) => {
            const active = currentAccent === preset.hex;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setHexDraft(preset.hex);
                  commitPatch({ accentColor: preset.hex });
                }}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 h-9 sm:h-8 px-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-text)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: preset.hex }}
                />
                <span>{preset.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-[#52524c] cursor-pointer">
            <input
              type="color"
              value={isValidHex(hexDraft) ? hexDraft : currentAccent}
              onChange={(e) => handleAccentDrag(e.target.value)}
              aria-label="Pick custom accent color"
              className="w-9 h-9 rounded-md border border-[var(--border-default)] bg-transparent p-0.5 cursor-pointer"
            />
            <span>Custom color</span>
          </label>
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => handleHexInput(e.target.value)}
            placeholder="#1c1c1a"
            maxLength={7}
            spellCheck={false}
            aria-label="Custom accent hex value"
            className="nb-input w-28 font-mono text-xs uppercase"
          />
          <span className="text-[11px] text-[#787870]">
            Button contrast: <strong className="font-mono text-[#1c1c1a]">{previewTokens.fgRatio.toFixed(1)}:1</strong>
          </span>
        </div>

        {previewTokens.warning && (
          <div className="px-3 py-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] text-[11px] text-[#92400e]">
            {previewTokens.warning}
          </div>
        )}
      </div>

      {/* 4. Contrast Preference */}
      <div className="space-y-2.5 pt-4 border-t border-[#f0f0ec]">
        <label className="nb-label mb-0">Contrast</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CONTRAST_OPTIONS.map((opt) => {
            const active = currentContrast === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => commitPatch({ contrast: opt.id })}
                aria-pressed={active}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1c1c1a]">{opt.label}</span>
                  <span
                    className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                      active ? 'border-[var(--accent)]' : 'border-[var(--border-strong)]'
                    }`}
                  >
                    {active && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-[#787870] mt-1">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Live Appearance Preview */}
      <div className="space-y-2.5 pt-4 border-t border-[#f0f0ec]">
        <label className="nb-label mb-0">Live Preview</label>
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-alt)] overflow-hidden grid grid-cols-1 sm:grid-cols-12">
          {/* Mini sidebar nav */}
          <div className="sm:col-span-4 p-3 border-b sm:border-b-0 sm:border-r border-[var(--border-light)] space-y-1">
            <div className="px-2 py-1.5 rounded-md text-xs nb-nav-active">Projects</div>
            <div className="px-2 py-1.5 rounded-md text-xs text-[var(--ink-secondary)]">Applications</div>
            <div className="px-2 py-1.5 rounded-md text-xs text-[var(--ink-secondary)]">Archive</div>
          </div>

          {/* Mini content area */}
          <div className="sm:col-span-8 p-3.5 space-y-3 bg-[var(--bg-surface)]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">Sample Archive Entry</div>
                <div className="text-[11px] text-[var(--ink-muted)]">Updated 2m ago · <span style={{ color: 'var(--accent-text)' }}>View details</span></div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-mono border shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent-text)',
                }}
              >
                Active
              </span>
            </div>

            <input
              type="text"
              readOnly
              value="Search projects..."
              aria-label="Preview search input"
              className="nb-input text-xs pointer-events-none"
            />

            <div className="flex flex-wrap gap-2">
              <button type="button" className="nb-btn-primary text-xs pointer-events-none">
                Primary Action
              </button>
              <button type="button" className="nb-btn-secondary text-xs pointer-events-none">
                Secondary
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ThemeMiniPreview({ mode, accent }) {
  if (mode === 'system') {
    return (
      <div className="h-12 rounded-md border border-[var(--border-default)] overflow-hidden grid grid-cols-2">
        <div className="bg-[#ffffff] p-1.5 flex flex-col justify-between">
          <div className="w-6 h-1 rounded-full bg-[#1c1c1a]/25" />
          <div className="flex gap-1 items-center">
            <div className="w-3 h-2 rounded-sm" style={{ backgroundColor: accent }} />
            <div className="flex-1 h-1.5 rounded-sm bg-[#efefec]" />
          </div>
        </div>
        <div className="bg-[#141413] p-1.5 flex flex-col justify-between border-l border-[#2a2a26]">
          <div className="w-6 h-1 rounded-full bg-white/30" />
          <div className="flex gap-1 items-center">
            <div className="w-3 h-2 rounded-sm bg-[#f0f0ec]" />
            <div className="flex-1 h-1.5 rounded-sm bg-[#262622]" />
          </div>
        </div>
      </div>
    );
  }
  const dark = mode === 'dark';
  return (
    <div
      className={`h-12 rounded-md border p-1.5 flex gap-1.5 ${
        dark ? 'bg-[#111110] border-[#2e2e2a]' : 'bg-[#ffffff] border-[#dcdcd6]'
      }`}
    >
      <div
        className={`w-6 rounded-sm flex flex-col gap-1 p-0.5 ${
          dark ? 'bg-[#1a1a18]' : 'bg-[#f4f4f1]'
        }`}
      >
        <div className="h-1.5 rounded-sm" style={{ backgroundColor: dark && accent === '#1c1c1a' ? '#f0f0ec' : accent }} />
        <div className={`h-1 rounded-sm ${dark ? 'bg-white/15' : 'bg-black/15'}`} />
        <div className={`h-1 rounded-sm ${dark ? 'bg-white/10' : 'bg-black/10'}`} />
      </div>
      <div className="flex-1 flex flex-col justify-between py-0.5">
        <div className={`w-12 h-1.5 rounded-sm ${dark ? 'bg-white/75' : 'bg-[#1c1c1a]/80'}`} />
        <div className={`w-full h-3 rounded-sm border ${dark ? 'bg-[#181816] border-[#2a2a26]' : 'bg-[#fafaf8] border-[#e8e8e3]'}`} />
      </div>
    </div>
  );
}
