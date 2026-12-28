import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { OPPORTUNITY_STATUSES, PRIORITIES, formatDate, makeClientId, ensureUrlProtocol } from '../types/constants';
import { getLocalDateKey } from '../utils/dateUtils';
import DeadlineBadge from '../Components/ui/DeadlineBadge';
import CollapsibleSection from '../Components/ui/CollapsibleSection';
import NotebookEditor from '../Components/ui/NotebookEditor';
import { IconArrowLeft, IconTrash, IconExternal, IconCheck, IconPlus, IconX, IconEdit, IconVampire } from '../Components/ui/Icons';

export default function OpportunityDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { opportunities, jobs, addJob, updateOpportunity, deleteOpportunity, openEdit, confirm, pushToast } = useArchive();
  const [newCheck, setNewCheck] = useState('');

  const opp = useMemo(() => opportunities.find((o) => o._id === id || o.slug === id), [opportunities, id]);
  const linkedJob = useMemo(
    () => (opp ? jobs.find((j) => j.opportunityId === opp._id) : null),
    [jobs, opp]
  );

  if (!opp) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-3">
        <h1 className="text-lg font-semibold text-[#1c1c1a]">Opportunity not found</h1>
        <Link to="/jobs?tab=opportunities" className="nb-btn-secondary"><IconArrowLeft className="w-3.5 h-3.5" /> Back to Opportunities</Link>
      </div>
    );
  }

  const checklist = opp.prep?.eligibilityChecklist || [];
  const metCount = checklist.filter((i) => i.met).length;
  const save = (patch) => updateOpportunity(opp._id, patch);

  const handleMarkApplied = async () => {
    if (linkedJob) {
      navigate(`/jobs/${linkedJob._id}`);
      return;
    }
    const confirmed = await confirm({
      title: `Create application for "${opp.name}"?`,
      message: 'Adds a linked application under Jobs → Applications and updates this status to Applied.',
      confirmLabel: 'Mark as Applied',
    });
    if (!confirmed) return;
    const created = await addJob({
      company: opp.organization || opp.name,
      title: opp.name,
      status: 'Applied',
      priority: opp.priority || 'Medium',
      opportunityId: opp._id,
      dateApplied: getLocalDateKey(),
      deadline: opp.deadline || '',
      roleCategory: opp.category || 'Opportunity',
      url: opp.url || '',
      description: opp.description || '',
    });
    await save({ status: 'Applied' });
    pushToast('Application created', 'success');
    if (created?._id) navigate(`/jobs/${created._id}`);
  };

  const toggleCheck = (itemId) => {
    save({ prep: { ...opp.prep, eligibilityChecklist: checklist.map((i) => (i.id === itemId ? { ...i, met: !i.met } : i)) } });
  };
  const addCheckItem = (e) => {
    e.preventDefault();
    if (!newCheck.trim()) return;
    save({ prep: { ...opp.prep, eligibilityChecklist: [...checklist, { id: makeClientId('ec'), label: newCheck.trim(), met: false }] } });
    setNewCheck('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-8">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ece9e1]">
        <div className="flex items-center gap-2 text-[13px] text-[#777570] min-w-0">
          <Link to="/jobs?tab=opportunities" className="hover:text-[#252525] inline-flex items-center gap-1 shrink-0"><IconArrowLeft className="w-3.5 h-3.5" /> Opportunities</Link>
          <span className="text-[#a09d97]">/</span>
          <span className="text-[#252525] font-medium truncate">{opp.name}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button type="button" onClick={handleMarkApplied} className="nb-btn-primary h-9 min-h-[36px] text-[12.5px]">
            <IconVampire className="w-3.5 h-3.5" />
            {linkedJob ? 'View Application' : 'Mark as Applied'}
          </button>
          <button type="button" onClick={() => openEdit('opportunity', opp)} className="nb-btn-butter h-9 min-h-[36px]"><IconEdit className="w-3.5 h-3.5" /> Edit</button>
          {opp.url && <a href={opp.url} target="_blank" rel="noopener noreferrer" className="nb-btn-secondary h-9 min-h-[36px]">Portal <IconExternal className="w-3 h-3" /></a>}
          <button type="button" onClick={async () => { if (await confirm({ title: `Delete "${opp.name}"?`, message: 'Remove permanently.', confirmLabel: 'Delete', tone: 'danger' })) { await deleteOpportunity(opp._id); navigate('/jobs?tab=opportunities'); } }} className="nb-btn-danger" aria-label="Delete opportunity"><IconTrash className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      <header key={`${opp._id}-${opp.updatedAt || ''}`} className="space-y-4">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] bg-[var(--accent-sage-tint)] border border-[var(--accent-sage-border)] text-[12px] font-medium text-[var(--accent-sage-ink)]">{opp.category} · {opp.organization}</div>
        <input type="text" defaultValue={opp.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== opp.name) save({ name: v }); }} className="w-full bg-transparent text-[26px] sm:text-[32px] font-bold text-[#252525] tracking-[-0.03em] leading-tight focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5" />
        <textarea rows={2} defaultValue={opp.description} onBlur={(e) => { if (e.target.value !== opp.description) save({ description: e.target.value }); }} className="w-full bg-transparent text-[14.5px] text-[#777570] leading-relaxed resize-none focus:outline-none focus:bg-[#f4f2ec] rounded-[10px] px-1.5 -mx-1.5" />

        <div className="ed-card divide-y divide-[var(--border-light)] text-[13px] overflow-hidden">
          <Prop label="Status"><select value={opp.status} onChange={(e) => { save({ status: e.target.value }); pushToast(`Status → ${e.target.value}`, 'success'); }} className="nb-select-inline">{OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></Prop>
          <Prop label="Priority"><select value={opp.priority || 'Medium'} onChange={(e) => save({ priority: e.target.value })} className="nb-select-inline">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></Prop>
          <Prop label="Deadline"><div className="flex flex-wrap items-center gap-3">{opp.deadline ? <DeadlineBadge date={opp.deadline} /> : '—'}<input type="date" value={opp.deadline || ''} onChange={(e) => save({ deadline: e.target.value })} className="nb-select-inline" /></div></Prop>
          <Prop label="Reward / Commitment"><span className="font-mono text-[#5c5c56]">{opp.reward || '—'} · {opp.commitment || '—'}</span></Prop>
          <Prop label="Official URL"><input type="text" defaultValue={opp.url || ''} onBlur={(e) => save({ url: ensureUrlProtocol(e.target.value.trim()) })} className="w-full bg-transparent text-[#1c1c1a] focus:outline-none" /></Prop>
          <Prop label="Opening Date"><span className="font-mono text-[#5c5c56]">{formatDate(opp.openingDate)}</span></Prop>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-[16px] font-semibold text-[#252525] tracking-[-0.015em]">Eligibility Checklist <span className="text-[#a09d97] font-normal text-[14px]">({metCount}/{checklist.length})</span></h2>
        <div className="ed-card divide-y divide-[#ece9e1] overflow-hidden">
          {checklist.map((item) => (
            <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-2">
              <button type="button" onClick={() => toggleCheck(item.id)} className="flex items-center gap-2.5 text-left flex-1 cursor-pointer">
                <span className={`w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${item.met ? 'bg-[#D3E5D0] border-[#658E5D] text-[#252525]' : 'border-[var(--border-strong)] bg-white'}`}>{item.met && <IconCheck className="w-3 h-3" />}</span>
                <span className={`text-[14px] ${item.met ? 'line-through text-[#a09d97]' : 'text-[#252525]'}`}>{item.label}</span>
              </button>
              <button type="button" onClick={() => save({ prep: { ...opp.prep, eligibilityChecklist: checklist.filter((x) => x.id !== item.id) } })} className="text-[#a09d97] hover:text-[#6b3b45] cursor-pointer"><IconX className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          <form onSubmit={addCheckItem} className="p-2.5 flex gap-2 bg-[#faf9f6]/60">
            <input type="text" value={newCheck} onChange={(e) => setNewCheck(e.target.value)} placeholder="Add requirement..." className="nb-input h-9 text-xs" />
            <button type="submit" className="nb-btn-sage h-9"><IconPlus className="w-3.5 h-3.5" /> Add</button>
          </form>
        </div>
      </section>

      <section className="space-y-2">
        <CollapsibleSection tone="sage" title="Why Worth Pursuing" defaultOpen>
          <NotebookEditor value={opp.prep?.whyWorthPursuing || ''} onSave={(v) => save({ prep: { ...opp.prep, whyWorthPursuing: v } })} />
        </CollapsibleSection>
        <CollapsibleSection tone="sage" title="Preparation Roadmap" defaultOpen={Boolean(opp.prep?.roadmap)}>
          <NotebookEditor value={opp.prep?.roadmap || ''} onSave={(v) => save({ prep: { ...opp.prep, roadmap: v } })} />
        </CollapsibleSection>
        <CollapsibleSection tone="sage" title="Required Documents">
          <NotebookEditor value={opp.prep?.requiredDocuments || ''} onSave={(v) => save({ prep: { ...opp.prep, requiredDocuments: v } })} />
        </CollapsibleSection>
        <CollapsibleSection tone="sage" title="Submission Requirements & Notes">
          <NotebookEditor value={opp.prep?.notes || ''} onSave={(v) => save({ prep: { ...opp.prep, notes: v } })} />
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
