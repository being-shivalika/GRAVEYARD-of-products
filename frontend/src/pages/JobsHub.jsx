import { useSearchParams } from 'react-router';
import { useArchive } from '../data/archiveStore';
import JobArchive from './JobArchive';
import CompaniesDirectory from './CompaniesDirectory';
import OpportunityHunt from './OpportunityHunt';
import DreamJobsView from './DreamJobsView';
import PageHeader from '../Components/ui/PageHeader';
import { IconVampire, IconBuilding, IconLantern, IconStar } from '../Components/ui/Icons';

const TABS = [
  { id: 'applications', label: 'Applications', icon: IconVampire },
  { id: 'companies', label: 'Companies', icon: IconBuilding },
  { id: 'dream-jobs', label: 'Dream Jobs', icon: IconStar },
  { id: 'opportunities', label: 'Opportunities', icon: IconLantern },
];

export default function JobsHub({ defaultTab = 'applications' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { jobs, companies, dreamJobs, opportunities } = useArchive();
  const activeTab = searchParams.get('tab') || defaultTab;

  const counts = {
    applications: jobs.length,
    companies: companies.length,
    'dream-jobs': dreamJobs.length,
    opportunities: opportunities.length,
  };

  return (
    <div className="space-y-0">
      {/* Shared Jobs parent tab bar */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-7 lg:px-8 pt-6">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-[10px] bg-[#F0F0ED] border border-[#E8E7E3] w-fit">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams(tab.id === 'applications' ? {} : { tab: tab.id })}
                className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#242424] text-white font-semibold'
                    : 'text-[#5D5D59] font-medium hover:text-[#242424]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className={`font-mono text-[10.5px] tabular-nums ${active ? 'text-[#FCD34D]' : 'text-[#96958F]'}`}>
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'companies' ? (
        <CompaniesDirectory />
      ) : activeTab === 'opportunities' ? (
        <OpportunityHunt />
      ) : activeTab === 'dream-jobs' ? (
        <div className="max-w-[1400px] mx-auto px-5 sm:px-7 lg:px-8 pt-6 pb-10 space-y-6">
          <PageHeader
            icon={IconStar}
            eyebrow="Career"
            character="lantern"
            title="Dream Jobs."
            count={dreamJobs.length}
            countTone="amber"
            subtitle="Aspirational roles linked to companies."
          />
          <DreamJobsView />
        </div>
      ) : (
        <JobArchive />
      )}
    </div>
  );
}
