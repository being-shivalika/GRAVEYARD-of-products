import { Link } from 'react-router';
import { IconArrowLeft } from '../Components/ui/Icons';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-28 px-6 text-center space-y-3">
      <div className="font-mono text-xs text-[#8c8c84]">404</div>
      <h1 className="text-xl font-semibold text-[#1c1c1a]">Page not found</h1>
      <p className="text-xs text-[#787870]">This record does not exist in your workspace.</p>
      <Link to="/" className="nb-btn-secondary mt-2"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Overview</Link>
    </div>
  );
}
