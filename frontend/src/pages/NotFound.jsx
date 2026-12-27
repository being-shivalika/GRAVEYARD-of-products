import { Link } from 'react-router';
import { IconArrowLeft } from '../Components/ui/Icons';

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto py-24 px-4">
      <div className="ed-card p-8 text-center space-y-3">
        <div className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-[6px] bg-[#EBCFD7] border border-[#DAB4C0] text-[#562C37] font-mono text-[11.5px] font-semibold">
          404
        </div>
        <h1 className="text-[20px] font-semibold text-[var(--ink-primary)] tracking-[-0.02em]">Page not found</h1>
        <p className="text-[13.5px] text-[var(--ink-muted)]">This record does not exist in your workspace.</p>
        <div className="pt-2">
          <Link to="/" className="nb-btn-lavender"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Overview</Link>
        </div>
      </div>
    </div>
  );
}
