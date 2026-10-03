import { Link } from 'react-router';
import Button from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-32 px-6 text-center">
      <div className="text-8xl mb-6">🪦</div>
      <h1 className="text-4xl font-mono font-bold text-slate-200 mb-4 tracking-tighter">404: NOT FOUND</h1>
      <p className="text-slate-400 font-mono mb-8">This project doesn't exist, not even in the graveyard.</p>
      <Link to="/graveyard">
        <Button variant="primary">RETURN TO GRAVEYARD</Button>
      </Link>
    </div>
  );
}
