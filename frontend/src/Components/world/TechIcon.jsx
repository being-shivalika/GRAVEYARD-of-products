import { IconToolbox } from '../ui/Icons';

/**
 * Restrained technology mark inside a neutral container (zero noisy brand rainbow).
 * Falls back to subtle Graveyard monograms / icons for abstract skills.
 */
const TECH_MARKS = {
  react: { code: 'Re', label: 'React' },
  'react native': { code: 'RN', label: 'React Native' },
  typescript: { code: 'TS', label: 'TypeScript' },
  javascript: { code: 'JS', label: 'JavaScript' },
  python: { code: 'Py', label: 'Python' },
  java: { code: 'Jv', label: 'Java' },
  'c++': { code: 'C+', label: 'C++' },
  c: { code: 'C', label: 'C' },
  'node.js': { code: 'Nd', label: 'Node.js' },
  nodejs: { code: 'Nd', label: 'Node.js' },
  postgresql: { code: 'PG', label: 'PostgreSQL' },
  postgres: { code: 'PG', label: 'PostgreSQL' },
  mongodb: { code: 'Mg', label: 'MongoDB' },
  docker: { code: 'Dk', label: 'Docker' },
  'next.js': { code: 'Nx', label: 'Next.js' },
  nextjs: { code: 'Nx', label: 'Next.js' },
  express: { code: 'Ex', label: 'Express' },
  go: { code: 'Go', label: 'Go' },
  rust: { code: 'Rs', label: 'Rust' },
  sql: { code: 'SQL', label: 'SQL' },
  git: { code: 'Git', label: 'Git' },
  expo: { code: 'Ex', label: 'Expo' },
  tailwind: { code: 'Tw', label: 'Tailwind' },
  'tailwind css': { code: 'Tw', label: 'Tailwind CSS' },
  redis: { code: 'Rd', label: 'Redis' },
  linux: { code: 'Lx', label: 'Linux' },
};

export default function TechIcon({ name = '', size = 'md' }) {
  const key = String(name || '').trim().toLowerCase();
  const mark = TECH_MARKS[key];
  const dims = size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-[11px]';

  if (key === 'react' || key === 'react native') {
    return (
      <span className={`${dims} rounded-[8px] bg-[#F8F8F6] border border-[#E8E7E3] text-[#242424] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none" stroke="currentColor" strokeWidth="1.5">
          <ellipse cx="12" cy="12" rx="9" ry="3.6" />
          <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        </svg>
      </span>
    );
  }

  if (key === 'postgresql' || key === 'postgres' || key === 'mongodb' || key === 'sql' || key === 'redis') {
    return (
      <span className={`${dims} rounded-[8px] bg-[#F8F8F6] border border-[#E8E7E3] text-[#242424] flex items-center justify-center shrink-0 font-mono font-bold`}>
        {mark?.code || 'DB'}
      </span>
    );
  }

  if (key === 'docker') {
    return (
      <span className={`${dims} rounded-[8px] bg-[#F8F8F6] border border-[#E8E7E3] text-[#242424] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="4" y="10" width="3" height="3" /><rect x="8" y="10" width="3" height="3" /><rect x="12" y="10" width="3" height="3" />
          <rect x="8" y="6" width="3" height="3" /><rect x="12" y="6" width="3" height="3" />
          <path d="M2 14h18c-.5 3.5-3.2 6-8 6s-8.5-2-10-6Z" />
        </svg>
      </span>
    );
  }

  if (mark) {
    return (
      <span className={`${dims} rounded-[8px] bg-[#F8F8F6] border border-[#E8E7E3] text-[#242424] flex items-center justify-center shrink-0 font-mono font-bold tracking-tight`}>
        {mark.code}
      </span>
    );
  }

  return (
    <span className={`${dims} rounded-[8px] bg-[#FEF3C7]/70 border border-[#F0D58C] text-[#5A3E0A] flex items-center justify-center shrink-0`}>
      <IconToolbox className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
    </span>
  );
}
