import { Link } from 'react-router';
import { IconArrowLeft } from '../Components/ui/Icons';
import CharacterSprite from '../Components/world/CharacterSprite';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto py-20 px-4">
      <div className="bg-white border border-[var(--border-default)] rounded-[14px] p-9 text-center space-y-3.5 shadow-[var(--shadow-depth-sm)]">
        <CharacterSprite name="spooky" className="w-28 h-28 mx-auto" animation="float" priority />
        <div className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-[6px] bg-[#FEF3C7] border border-[#F0D58C] text-[#5A3E0A] font-mono text-[11px] font-semibold">
          404
        </div>
        <h1 className="font-display text-[26px] font-semibold text-[var(--ink-primary)] tracking-[-0.025em] leading-tight">
          Well, that didn&apos;t work. What did we learn?
        </h1>
        <p className="text-[14px] text-[var(--ink-secondary)]">
          This corner of the graveyard doesn&apos;t have a headstone yet.
        </p>
        <div className="pt-2">
          <Link to="/" className="nb-btn-primary">
            <IconArrowLeft className="w-3.5 h-3.5" /> Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
