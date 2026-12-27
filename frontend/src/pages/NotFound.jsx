import { Link } from 'react-router';
import { IconArrowLeft } from '../Components/ui/Icons';

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto py-24 px-4">
      <div className="ed-card p-8 text-center space-y-3">
        <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-[#eee7f7] text-[#4a3f5c] font-mono text-[12px] font-medium">
          404
        </div>
        <h1 className="text-[22px] font-bold text-[#252525] tracking-tight">Page not found</h1>
        <p className="text-[14px] text-[#777570]">This record does not exist in your workspace.</p>
        <div className="pt-2">
          <Link to="/" className="nb-btn-secondary"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Overview</Link>
        </div>
      </div>
    </div>
  );
}
