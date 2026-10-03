import { NavLink } from 'react-router';

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-[#050505] border-b border-[#1a1a1a] py-6 px-6 font-sans">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
        <NavLink to="/" className="text-xl font-stalinist text-[#e2e8f0] hover:text-white flex items-center gap-2">
          PROJECT AFTERLIFE
        </NavLink>
        
        <div className="flex flex-wrap gap-6 text-xs uppercase tracking-[0.2em] font-medium">
          <NavLink to="/graveyard" className={({isActive}) => isActive ? "text-white" : "text-[#737373] hover:text-[#a3a3a3]"}>Graveyard</NavLink>
          <NavLink to="/heaven" className={({isActive}) => isActive ? "text-[#facc15]" : "text-[#737373] hover:text-[#a3a3a3]"}>Heaven</NavLink>
          <NavLink to="/limbo" className={({isActive}) => isActive ? "text-[#60a5fa]" : "text-[#737373] hover:text-[#a3a3a3]"}>Limbo</NavLink>
          <NavLink to="/ideas" className={({isActive}) => isActive ? "text-white" : "text-[#737373] hover:text-[#a3a3a3]"}>Ideas</NavLink>
        </div>
      </div>
    </nav>
  );
}
