import { Link } from 'react-router';

export default function About() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 sm:py-16 space-y-10">
      <header className="border-b border-[#191922] pb-6">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#84b59f] mb-2">
          Manifesto
        </div>
        <h1 className="font-stalinist text-2xl sm:text-4xl text-white tracking-wide">
          WHAT IS GRAVEYARD?
        </h1>
      </header>

      <div className="space-y-5 text-sm sm:text-base text-[#b8b8c8] leading-relaxed">
        <p>
          <strong className="text-white">Graveyard</strong> began as a dark little shelf for unfinished hackathon builds.
          It has evolved into a personal command center for documenting, managing, and measuring engineering growth.
        </p>
        <p className="font-mono text-xs sm:text-sm bg-[#0b0b10] border-l-2 border-[#84b59f] p-5 text-[#c8d4ce] leading-loose">
          Every project has a history.<br />
          Every failure has a lesson.<br />
          Every job application has a record.<br />
          Every opportunity has a preparation strategy.<br />
          Every skill has evidence of development.
        </p>
        <p>
          The cemetery atmosphere is only the personality. Underneath the moss and moonlight, this is a living ledger of how you build, hunt, learn, and improve.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <Link to="/projects" className="p-4 rounded-lg border border-[#22352c] bg-[#0d1411] hover:border-[#3e6e59]">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#84b59f] mb-1">01</div>
          <div className="text-sm font-semibold text-white">Project Graveyard</div>
          <p className="text-xs text-[#8f9e98] mt-1">9-section documentation & skill deltas.</p>
        </Link>
        <Link to="/jobs" className="p-4 rounded-lg border border-[#3a2026] bg-[#140b0e] hover:border-[#6e3240]">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#c45464] mb-1">02</div>
          <div className="text-sm font-semibold text-white">Vampire Archive</div>
          <p className="text-xs text-[#9e8e93] mt-1">Pipeline tracking & gap discovery.</p>
        </Link>
        <Link to="/opportunities" className="p-4 rounded-lg border border-[#3a2f1d] bg-[#141009] hover:border-[#6e542e]">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#c99a4a] mb-1">03</div>
          <div className="text-sm font-semibold text-white">Haunted Hunt</div>
          <p className="text-xs text-[#9e9482] mt-1">Deadlines, checklists & roadmaps.</p>
        </Link>
      </div>
    </div>
  );
}
