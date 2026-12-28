import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { PRIORITIES, ensureUrlProtocol } from '../types/constants';
import PriorityBadge from '../Components/ui/PriorityBadge';
import EmptyState from '../Components/ui/EmptyState';
import Modal from '../Components/ui/Modal';
import { IconPlus, IconSearch, IconTrash, IconExternal, IconCheck, IconBuilding } from '../Components/ui/Icons';

export default function DreamJobsView() {
  const { dreamJobs, companies, addDreamJob, updateDreamJob, deleteDreamJob, confirm } = useArchive();
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [preferredSkills, setPreferredSkills] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [location, setLocation] = useState('');
  const [careersUrl, setCareersUrl] = useState('');
  const [priority, setPriority] = useState('High');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dreamJobs.filter((d) => {
      if (companyFilter !== 'All' && d.companyId !== companyFilter) return false;
      if (q && !`${d.title} ${d.companyName} ${d.description || ''} ${(d.requiredSkills || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [dreamJobs, search, companyFilter]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const linked = companies.find((c) => c._id === companyId);
    await addDreamJob({
      title: title.trim(),
      companyId: linked?._id || null,
      companyName: linked ? linked.name : companyName.trim(),
      description: description.trim(),
      requiredSkills: requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      preferredSkills: preferredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      eligibility: eligibility.trim(),
      graduationYear: graduationYear.trim(),
      location: location.trim(),
      careersUrl: ensureUrlProtocol(careersUrl.trim()),
      priority,
      notes: notes.trim(),
      checklist: [],
    });
    setTitle(''); setCompanyId(''); setCompanyName(''); setDescription('');
    setRequiredSkills(''); setPreferredSkills(''); setEligibility('');
    setGraduationYear(''); setLocation(''); setCareersUrl(''); setNotes('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <IconSearch className="w-3.5 h-3.5 text-[#96958F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dream roles..." className="nb-input pl-8" />
          </div>
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} className="nb-input w-auto">
            <option value="All">All companies</option>
            {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <button type="button" onClick={() => setAddOpen(true)} className="nb-btn-primary">
          <IconPlus className="w-3.5 h-3.5" /> Add Dream Role
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          character="lantern"
          actionTone="primary"
          title="No dream roles saved."
          message="Link aspirational roles directly to companies."
          actionLabel="Add Dream Role"
          onAction={() => setAddOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((role) => (
            <article key={role._id} className="ed-card p-6 space-y-4 hover:border-[#D99543] transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {role.companyId ? (
                      <Link to={`/companies/${role.companyId}`} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A4A12] hover:underline">
                        <IconBuilding className="w-3 h-3" /> {role.companyName || 'Company'}
                      </Link>
                    ) : (
                      <span className="text-[12px] font-medium text-[#777777]">{role.companyName || 'Unlinked'}</span>
                    )}
                    <PriorityBadge priority={role.priority || 'Medium'} />
                  </div>
                  <h3 className="font-display text-[20px] font-semibold text-[#242424] leading-snug">{role.title}</h3>
                  {(role.location || role.graduationYear) && (
                    <p className="text-[12px] text-[#777777]">
                      {[role.location, role.graduationYear ? `Class of ${role.graduationYear}` : ''].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {role.careersUrl && (
                    <a href={role.careersUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#5D5D59] hover:bg-[#F0F0ED]">
                      <IconExternal className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (await confirm({ title: `Delete "${role.title}"?`, message: '', confirmLabel: 'Delete', tone: 'danger' })) {
                        await deleteDreamJob(role._id);
                      }
                    }}
                    className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#96958F] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
                  >
                    <IconTrash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {role.description && <p className="text-[13px] text-[#5D5D59] leading-relaxed">{role.description}</p>}

              {(role.requiredSkills?.length > 0 || role.preferredSkills?.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {(role.requiredSkills || []).map((s) => (
                    <span key={`req-${s}`} className="px-2 py-0.5 rounded-[5px] bg-[#FEF3C7] border border-[#F0D58C] text-[11.5px] text-[#5A3E0A]">{s}</span>
                  ))}
                  {(role.preferredSkills || []).map((s) => (
                    <span key={`pref-${s}`} className="px-2 py-0.5 rounded-[5px] bg-[#F8F8F6] border border-[#E8E7E3] text-[11.5px] text-[#5D5D59]">{s}</span>
                  ))}
                </div>
              )}

              {role.eligibility && (
                <div className="text-[12px] text-[#777777]">
                  <span className="font-semibold text-[#242424]">Eligibility:</span> {role.eligibility}
                </div>
              )}

              {/* Simple preparation checklist toggle */}
              <div className="pt-2 border-t border-[var(--border-light)] space-y-2">
                {(role.checklist || []).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateDreamJob(role._id, {
                      checklist: role.checklist.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c)),
                    })}
                    className="flex items-center gap-2 text-[12.5px] w-full text-left cursor-pointer"
                  >
                    <span className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${item.done ? 'bg-[#A5B49D] border-[#8FA086] text-white' : 'bg-white border-[#D0CEC7]'}`}>
                      {item.done && <IconCheck className="w-3 h-3" />}
                    </span>
                    <span className={item.done ? 'line-through text-[#777777]' : 'text-[#242424]'}>{item.label}</span>
                  </button>
                ))}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const inp = e.currentTarget.elements.step;
                    const label = String(inp?.value || '').trim();
                    if (!label) return;
                    await updateDreamJob(role._id, {
                      checklist: [...(role.checklist || []), { id: `chk-${Date.now()}`, label, done: false }],
                    });
                    inp.value = '';
                  }}
                  className="flex gap-2 pt-1"
                >
                  <input name="step" type="text" placeholder="Add prep step..." className="nb-input h-8 min-h-[32px] text-[12.5px]" />
                  <button type="submit" className="nb-btn-secondary h-8 min-h-[32px] px-3 text-[12px]">Add</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Dream Role" icon={IconBuilding} tone="amber" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="nb-label">Role title *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., GPU Software Engineer" className="nb-input" required autoFocus />
            </div>
            <div>
              <label className="nb-label">Link Company</label>
              <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="nb-input">
                <option value="">— Select —</option>
                {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="nb-label">Or company name</label>
              <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} disabled={Boolean(companyId)} placeholder="e.g., NVIDIA" className="nb-input" />
            </div>
            <div>
              <label className="nb-label">Location</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="nb-input" />
            </div>
            <div>
              <label className="nb-label">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="nb-label">Graduation year</label>
              <input type="text" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="2027" className="nb-input" />
            </div>
            <div>
              <label className="nb-label">Careers URL</label>
              <input type="text" value={careersUrl} onChange={(e) => setCareersUrl(e.target.value)} placeholder="https://..." className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Required skills (comma-separated)</label>
              <input type="text" value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} placeholder="C++, CUDA, Systems" className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Preferred skills (comma-separated)</label>
              <input type="text" value={preferredSkills} onChange={(e) => setPreferredSkills(e.target.value)} className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Eligibility</label>
              <input type="text" value={eligibility} onChange={(e) => setEligibility(e.target.value)} className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Description</label>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Notes</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="nb-input" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="nb-btn-secondary">Cancel</button>
            <button type="submit" className="nb-btn-primary">Save Role</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
