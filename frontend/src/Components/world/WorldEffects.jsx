import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import CharacterSprite from './CharacterSprite';

const WorldContext = createContext({
  triggerBatFlyby: () => {},
  celebrate: () => {},
});

const MAJOR_ROUTES = new Set(['/', '/projects', '/jobs', '/opportunities', '/companies', '/toolbox', '/learning', '/archive', '/records']);

export function WorldProvider({ children }) {
  const location = useLocation();
  const [batKey, setBatKey] = useState(0);
  const [batVariant, setBatVariant] = useState('bat');
  const [celebration, setCelebration] = useState(null);
  const lastFlyRef = useRef(0);
  const navCountRef = useRef(0);
  const prevPathRef = useRef(location.pathname);
  const timerRef = useRef(null);
  const batTimerRef = useRef(null);

  const triggerBatFlyby = useCallback((variant = 'bat') => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    setBatVariant(variant);
    setBatKey((k) => k + 1);
    if (batTimerRef.current) clearTimeout(batTimerRef.current);
    batTimerRef.current = setTimeout(() => setBatKey(0), 2550);
  }, []);

  const celebrate = useCallback(({ character = 'disappearing', title, subtitle, xp } = {}) => {
    const id = Date.now();
    setCelebration({ id, character, title, subtitle, xp });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCelebration((cur) => (cur?.id === id ? null : cur));
    }, 3200);
  }, []);

  // Occasional small bat flies across major route transitions (tasteful & rare)
  useEffect(() => {
    if (location.pathname === prevPathRef.current) return;
    prevPathRef.current = location.pathname;
    navCountRef.current += 1;

    const now = Date.now();
    const isMajor = MAJOR_ROUTES.has(location.pathname);
    const goingToArchive = location.pathname === '/archive';

    // Always occasional: first trip to Archive OR every ~3rd major route change with cooldown
    if (goingToArchive && now - lastFlyRef.current > 8000) {
      lastFlyRef.current = now;
      triggerBatFlyby('batGothic');
    } else if (isMajor && navCountRef.current % 3 === 0 && now - lastFlyRef.current > 18000) {
      lastFlyRef.current = now;
      triggerBatFlyby('bat');
    }
  }, [location.pathname, triggerBatFlyby]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (batTimerRef.current) clearTimeout(batTimerRef.current);
  }, []);

  return (
    <WorldContext.Provider value={{ triggerBatFlyby, celebrate }}>
      {children}

      {/* Occasional Navigation Bat Flyby */}
      {batKey > 0 && (
        <div
          key={batKey}
          aria-hidden="true"
          className="fixed inset-x-0 top-[14vh] z-[70] pointer-events-none overflow-hidden h-28"
        >
          <CharacterSprite
            name={batVariant}
            className="w-16 h-12 sm:w-20 sm:h-14 animate-bat-fly"
            softShadow
          />
        </div>
      )}

      {/* Contextual Milestone / Action Celebration Card */}
      {celebration && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[82px] lg:bottom-6 right-4 sm:right-6 z-[75] pointer-events-auto animate-slide-in-bottom"
        >
          <div className="flex items-center gap-3.5 bg-white border border-[#242424] rounded-[12px] p-4 shadow-[0_18px_40px_-14px_rgba(36,36,36,0.22)] max-w-[332px]">
            <div className="w-12 h-12 shrink-0 flex items-center justify-center rounded-[10px] bg-[#FEF3C7] border border-[#F0D58C]">
              <CharacterSprite
                name={celebration.character}
                className="w-10 h-10"
                animation={celebration.character.startsWith('gravestone') ? 'gravestone' : 'enter'}
                softShadow
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-display text-[15px] font-semibold text-[#242424] leading-tight truncate">
                  {celebration.title || 'Saved.'}
                </span>
              </div>
              {celebration.subtitle && (
                <p className="text-[12.5px] text-[#5D5D59] leading-snug mt-0.5">
                  {celebration.subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </WorldContext.Provider>
  );
}

export function useWorld() {
  return useContext(WorldContext);
}
