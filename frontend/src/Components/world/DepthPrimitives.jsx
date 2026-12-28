import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Mouse-responsive multi-layer parallax container.
 * Sets CSS custom properties `--px` and `--py` in range [-1, 1] with smooth damping.
 */
export function ParallaxStage({ children, className = '', style }) {
  const ref = useRef(null);
  const frameRef = useRef(null);

  const handleMove = (e) => {
    if (!ref.current || prefersReducedMotion()) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const rect = ref.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      if (!ref.current) return;
      ref.current.style.setProperty('--px', nx.toFixed(3));
      ref.current.style.setProperty('--py', ny.toFixed(3));
    });
  };

  const handleLeave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty('--px', '0');
    ref.current.style.setProperty('--py', '0');
  };

  useEffect(() => () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
  }, []);

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative ${className}`}
      style={{ '--px': 0, '--py': 0, ...style }}
    >
      {children}
    </div>
  );
}

/**
 * Depth layer inside a ParallaxStage.
 * Positive `depth` moves with the pointer (foreground); negative moves opposite (sky/background).
 */
export function ParallaxLayer({ depth = 12, className = '', children, style }) {
  return (
    <div
      className={`transition-transform duration-300 ease-out will-change-transform ${className}`}
      style={{
        transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${Math.round(depth * 0.65)}px), 0)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Subtle 3D perspective card on desktop hover. Kept gentle (~3 deg) for clean legibility.
 */
export function TiltCard({ children, className = '', maxTilt = 3.2, as: Tag = 'div', ...props }) {
  const ref = useRef(null);

  const handleMove = (e) => {
    if (!ref.current || prefersReducedMotion()) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rx = ((0.5 - y) * maxTilt * 2).toFixed(2);
    const ry = ((x - 0.5) * maxTilt * 2).toFixed(2);
    ref.current.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
  };

  const handleLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = '';
  };

  return (
    <Tag
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`gy-depth-card ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

/**
 * Scroll-triggered subtle reveal using IntersectionObserver.
 */
export function ScrollReveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (visible || !ref.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            obs.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`${visible ? 'animate-reveal-up' : 'opacity-0 translate-y-3'} ${className}`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
