import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PRIORITIES, ensureUrlProtocol, formatDate } from '../types/constants';
import NotebookEditor from '../Components/ui/NotebookEditor';
import CollapsibleSection from '../Components/ui/CollapsibleSection';
import StatusBadge from '../Components/ui/StatusBadge';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import { IconArrowLeft, IconExternal, IconPlus, IconTrash, IconStar, IconEdit } from '../Components/ui/Icons';

export default function CompanyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { companies, jobs, dreamJobs, updateCompany, deleteCompany, openQuickAdd, openEdit, confirm, pushToast } = useArchive();
  const [roleDraft, setRoleDraft] = useState('');

  const company = useMemo(
    () => companies.find((c) => c._id === id || c.slug === id),
    [companies, id]
  );

  const linkedJobs = useMemo(() => {
    if (!company) return [];
    return jobs.filter((j) => j.companyId === company._id || (j.company && j.company.toLowerCase() === company.name.toLowerCase()));
  }, [jobs, company]);

  const linkedDreamJobs = useMemo(() => {
    if (!company) return [];
    return dreamJobs.filter((d) => d.companyId === company._id || (d.companyName && d.companyName.toLowerCase() === company.name.toLowerCase()));
  }, [dreamJobs, company]);

  if (!company) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-3">
        <h1 className="text-lg font-semibold text-[#1c1c1a]">Company not found</h1>
        <Link to="/jobs?tab=companies" className="nb-btn-secondary"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Companies</Link>
      </div>
    );
  }

  const saveField = (field, value) => {
    updateCompany(company._id, { [field]: value });
  };

  const addTargetRole = (e) => {
    e.preventDefault();
    const r = roleDraft.trim();
    if (!r) return;
    const next = [...new Set([...(company.targetRoles || []), r])];
    saveField('targetRoles', next);
    setRoleDraft('');
  };

  const handleDelete = async () => {
    if (await confirm({ title: `Delete "${company.name}"?`, message: 'Removes this permanent company research profile.', confirmLabel: 'Delete' })) {
      await deleteCompany(company._id);
      navigate('/jobs?tab=companies');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-8">
      {/* Slim Breadcrumb */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ece9e1]">
        <div className="flex items-center gap-2 text-[13px] text-[#777570] min-w-0">
          <Link to="/jobs?tab=companies" className="hover:text-[#252525] inline-flex items-center gap-1 shrink-0">
            <IconArrowLeft className="w-3.5 h-3.5" /> Companies
          </Link>
          <span className="text-[#a09d97]">/</span>
          <span className="text-[#252525] font-medium truncate">{company.name}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => openEdit('company', company)} className="nb-btn-butter">
            <IconEdit className="w-3.5 h-3.5" /> Edit
          </button>
          <button
            type="button"
            onClick={() => openQuickAdd('job')}
            className="nb-btn-blue"
          >
            <IconPlus className="w-3.5 h-3.5" /> Add Application
          </button>
          <button type="button" onClick={handleDelete} className="nb-btn-danger" aria-label="Delete company">
            <IconTrash className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Header + Inline Editable Title & Description */}
      <header key={`${company._id}-${company.updatedAt || ''}`} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { saveField('dreamCompany', !company.dreamCompany); pushToast(company.dreamCompany ? 'Removed from Dream Companies' : 'Marked as Dream Company', 'info'); }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border text-[12px] font-medium transition-colors cursor-pointer ${
              company.dreamCompany ? 'bg-[var(--accent-orange-tint)] border-[var(--accent-orange-border)] text-[var(--accent-orange-ink)]' : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <IconStar className="w-3 h-3" /> Dream Company
          </button>
          <button
            type="button"
            onClick={() => saveField('eligibleNow', !company.eligibleNow)}
            className={`px-2.5 py-1 rounded-[6px] border text-[12px] font-medium transition-colors cursor-pointer ${company.eligibleNow ? 'bg-[var(--accent-periwinkle-tint)] border-[var(--accent-periwinkle-border)] text-[var(--accent-periwinkle-ink)]' : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'}`}
          >
            Eligible Now
          </button>
          <button
            type="button"
            onClick={() => saveField('watchlist2027', !company.watchlist2027)}
            className={`px-2.5 py-1 rounded-[6px] border text-[12px] font-medium transition-colors cursor-pointer ${company.watchlist2027 ? 'bg-[var(--accent-orange-tint)] border-[var(--accent-orange-border)] text-[var(--accent-orange-ink)]' : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'}`}
          >
            2027 Watchlist
          </button>
          <button
            type="button"
            onClick={() => saveField('remoteIndia', !company.remoteIndia)}
            className={`px-2.5 py-1 rounded-[6px] border text-[12px] font-medium transition-colors cursor-pointer ${company.remoteIndia ? 'bg-[var(--accent-sage-tint)] border-[var(--accent-sage-border)] text-[var(--accent-sage-ink)]' : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'}`}
          >
            Remote India
          </button>
        </div>

        <input
          type="text"
          defaultValue={company.name}
          onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== company.name) saveField('name', v); }}
          className="w-full bg-transparent text-[26px] sm:text-[32px] font-bold text-[#252525] tracking-[-0.03em] leading-tight focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5"
        />
        <textarea
          rows={2}
          defaultValue={company.description}
          onBlur={(e) => { if (e.target.value !== company.description) saveField('description', e.target.value); }}
          placeholder="Brief company overview..."
          className="w-full bg-transparent text-[14.5px] text-[#777570] leading-relaxed resize-none focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5"
        />

        {/* Complete 16-field Notion-style Properties Grid */}
        <div className="ed-card divide-y divide-[var(--border-light)] text-[13px] overflow-hidden">
          <Prop label="Industry">
            <input type="text" defaultValue={company.industry || ''} onBlur={(e) => saveField('industry', e.target.value)} placeholder="Add industry..." className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Priority">
            <select value={company.priority || 'Medium'} onChange={(e) => saveField('priority', e.target.value)} className="nb-select-inline">
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Prop>
          <Prop label="Official Website">
            <div className="flex items-center gap-2">
              <input type="text" defaultValue={company.website || ''} onBlur={(e) => saveField('website', ensureUrlProtocol(e.target.value.trim()))} placeholder="https://..." className="flex-1 bg-transparent text-[#1c1c1a] focus:outline-none" />
              {company.website && <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-[#2563eb]"><IconExternal className="w-3.5 h-3.5" /></a>}
            </div>
          </Prop>
          <Prop label="Careers Page">
            <div className="flex items-center gap-2">
              <input type="text" defaultValue={company.careersUrl || ''} onBlur={(e) => saveField('careersUrl', ensureUrlProtocol(e.target.value.trim()))} placeholder="https://.../careers" className="flex-1 bg-transparent text-[#1c1c1a] focus:outline-none" />
              {company.careersUrl && <a href={company.careersUrl} target="_blank" rel="noopener noreferrer" className="text-[#2563eb]"><IconExternal className="w-3.5 h-3.5" /></a>}
            </div>
          </Prop>
          <Prop label="Location">
            <input type="text" defaultValue={company.location || ''} onBlur={(e) => saveField('location', e.target.value)} placeholder="City / Remote..." className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Graduation Eligibility">
            <input type="text" defaultValue={company.graduationEligibility || ''} onBlur={(e) => saveField('graduationEligibility', e.target.value)} placeholder="e.g., 2027–2028 Cohort" className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Application Opens">
            <input type="text" defaultValue={company.applicationOpens || ''} onBlur={(e) => saveField('applicationOpens', e.target.value)} placeholder="Rolling or date..." className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Hiring Cycle">
            <input type="text" defaultValue={company.hiringCycle || ''} onBlur={(e) => saveField('hiringCycle', e.target.value)} placeholder="Annual Aug–Nov / Continuous" className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" />
          </Prop>
          <Prop label="Last Verified Date">
            <div className="flex items-center gap-3">
              <input type="date" value={company.lastVerifiedDate || ''} onChange={(e) => saveField('lastVerifiedDate', e.target.value)} className="nb-select-inline" />
              <button
                type="button"
                onClick={() => { saveField('lastVerifiedDate', new Date().toISOString().split('T')[0]); pushToast('Marked verified today', 'success'); }}
                className="text-[11px] font-medium text-[#2563eb] hover:underline cursor-pointer"
              >
                Verify today
              </button>
            </div>
          </Prop>
          <Prop label="Target Roles">
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1">
                {(company.targetRoles || []).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => saveField('targetRoles', company.targetRoles.filter((x) => x !== r))}
                    className="px-2 py-0.5 rounded bg-white border border-[#e3e3de] text-[11px] text-[#33332f] hover:border-[#fecdd3] hover:text-[#9f1239] cursor-pointer"
                    title="Click to remove"
                  >
                    {r} ×
                  </button>
                ))}
              </div>
              <form onSubmit={addTargetRole} className="flex gap-1.5">
                <input type="text" value={roleDraft} onChange={(e) => setRoleDraft(e.target.value)} placeholder="Add target role + Enter..." className="flex-1 bg-transparent text-xs text-[#1c1c1a] focus:outline-none" />
              </form>
            </div>
          </Prop>
        </div>
      </header>

      {/* Linked Dream Roles (1 Company -> Many Dream Jobs) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#242424] tracking-[-0.015em]">
            Dream Roles <span className="text-[#96958F] font-normal text-[14px]">({linkedDreamJobs.length})</span>
          </h2>
          <Link to="/jobs?tab=dream-jobs" className="text-[12.5px] font-medium text-[#7A4A12] hover:underline">Manage Dream Jobs →</Link>
        </div>
        {linkedDreamJobs.length === 0 ? (
          <div className="p-4 rounded-[12px] bg-[#F8F8F6] border border-[#E8E7E3] text-[13px] text-[#5D5D59]">
            No dream roles linked to {company.name} yet.
          </div>
        ) : (
          <div className="ed-card divide-y divide-[#E8E7E3] overflow-hidden">
            {linkedDreamJobs.map((d) => (
              <Link key={d._id} to="/jobs?tab=dream-jobs" className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#F8F8F6] transition-colors">
                <div>
                  <div className="text-[14px] font-semibold text-[#242424]">{d.title}</div>
                  <div className="text-[12px] text-[#777777]">
                    {d.location || 'Location flexible'}{d.graduationYear ? ` · Class of ${d.graduationYear}` : ''}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-[5px] bg-[#FEF3C7] border border-[#F0D58C] text-[11px] font-semibold text-[#5A3E0A]">
                  {d.priority || 'Medium'}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Linked Job Applications (1 Company -> Many Roles) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">
            Associated Applications &amp; Roles <span className="text-[#a09d97] font-normal text-[14px]">({linkedJobs.length})</span>
          </h2>
          <Link to="/jobs" className="text-[12.5px] font-medium text-[#354c61] hover:underline">Open Tracker →</Link>
        </div>
        {linkedJobs.length === 0 ? (
          <div className="p-5 rounded-[18px] bg-[#f5e8dd]/45 text-[13px] text-[#664830]">
            No roles tracked for {company.name} yet. Click &ldquo;Add Application&rdquo; above to link a position.
          </div>
        ) : (
          <div className="ed-card divide-y divide-[#ece9e1] overflow-hidden">
            {linkedJobs.map((j) => (
              <Link key={j._id} to={`/jobs/${j._id}`} className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 hover:bg-[#faf9f6] transition-colors">
                <div>
                  <div className="text-[14.5px] font-semibold text-[#252525]">{j.title}</div>
                  <div className="text-[12px] text-[#777570]">{j.roleCategory || j.workMode}{j.dateApplied ? ` · Applied ${formatDate(j.dateApplied)}` : ''}</div>
                </div>
                <div className="flex items-center gap-2">
                  {j.deadline && <DeadlineBadge date={j.deadline} compact />}
                  <StatusBadge status={j.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Permanent Company Research Notebook Sections */}
      <section className="space-y-2.5">
        <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Permanent Research Notes</h2>
        <CollapsibleSection title="Research Notes" defaultOpen>
          <NotebookEditor value={company.researchNotes || ''} onSave={(v) => saveField('researchNotes', v)} placeholder="Product thesis, recent engineering posts, business model..." />
        </CollapsibleSection>
        <CollapsibleSection title="Technical Requirements" defaultOpen={Boolean(company.technicalRequirements)}>
          <NotebookEditor value={company.technicalRequirements || ''} onSave={(v) => saveField('technicalRequirements', v)} placeholder="Common tech stack, system design expectations, DSA bar..." />
        </CollapsibleSection>
        <CollapsibleSection title="Company Culture Notes" defaultOpen={Boolean(company.cultureNotes)}>
          <NotebookEditor value={company.cultureNotes || ''} onSave={(v) => saveField('cultureNotes', v)} placeholder="Engineering culture, meetings, mentorship, async habits..." />
        </CollapsibleSection>
      </section>
    </div>
  );
}

function Prop({ label, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center px-4 py-3 sm:py-2.5 gap-1 sm:gap-3">
      <span className="sm:col-span-3 text-[12px] font-medium text-[#777570]">{label}</span>
      <div className="sm:col-span-9 min-w-0">{children}</div>
    </div>
  );
}
