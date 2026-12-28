import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { useWorld } from '../world/WorldEffects';
import CharacterSprite from '../world/CharacterSprite';
import Modal from './Modal';
import SkillPicker from './SkillPicker';
import {
  IconBuilding,
  IconVampire,
  IconGrave,
  IconLantern,
  IconToolbox,
  IconBook,
  IconPlus,
} from './Icons';
import { getButtonClass, getToneClass } from '../../utils/pastelTokens';
import {
  PROJECT_STATUSES,
  PROJECT_CATEGORIES,
  JOB_STATUSES,
  JOB_ROLE_CATEGORIES,
  JOB_WORK_MODES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_WORK_MODES,
  PROFICIENCY_LEVELS,
  LEARNING_TYPES,
  PRIORITIES,
  ensureUrlProtocol,
} from '../../types/constants';

const TYPES = [
  { id: 'project', label: 'Project', tone: 'amber', icon: IconGrave },
  { id: 'idea', label: 'Idea', tone: 'amber', icon: IconLantern },
  { id: 'skill', label: 'Skill', tone: 'amber', icon: IconToolbox },
  { id: 'opportunity', label: 'Opportunity', tone: 'amber', icon: IconLantern },
  { id: 'company', label: 'Dream Company', tone: 'neutral', icon: IconBuilding },
  { id: 'job', label: 'Job Application', tone: 'neutral', icon: IconVampire },
  { id: 'learning', label: 'Learning Note', tone: 'neutral', icon: IconBook },
];

export default function QuickAddModal() {
  const {
    quickAddState,
    closeQuickAdd,
    companies,
    skillCategories,
    skills,
    addCompany,
    addProject,
    addJob,
    addOpportunity,
    addSkill,
    addLearningLog,
  } = useArchive();
  const { celebrate } = useWorld();
  const navigate = useNavigate();

  const [type, setType] = useState('job');
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [date, setDate] = useState('');
  const [url, setUrl] = useState('');
  const [extra, setExtra] = useState('');
  const [workMode, setWorkMode] = useState('Remote');
  const [remoteIndia, setRemoteIndia] = useState(false);
  const [dreamCompany, setDreamCompany] = useState(false);
  const [eligibleNow, setEligibleNow] = useState(false);
  const [watchlist2027, setWatchlist2027] = useState(true);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [skillLinks, setSkillLinks] = useState([]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!quickAddState.open) return;
    const t = quickAddState.type || 'job';
    setType(t);
    setStep(1);
    setError('');
    setTitle('');
    setSubtitle('');
    setCompanyId(quickAddState.companyId || '');
    setDescription('');
    setPriority('Medium');
    setDate(t === 'learning' ? new Date().toISOString().split('T')[0] : '');
    setUrl('');
    setExtra('');
    setWorkMode('Remote');
    setRemoteIndia(false);
    setDreamCompany(false);
    setEligibleNow(false);
    setWatchlist2027(true);
    setSelectedSkills([]);
    setSkillLinks([]);
    setNotes('');
    if (t === 'company') { setCategory('Developer Tools'); setStatus(''); }
    if (t === 'project') { setCategory('Product'); setStatus('In Development'); }
    if (t === 'idea') { setCategory('Experiment'); setStatus('Planning'); }
    if (t === 'job') { setCategory('Full-Stack'); setStatus('Tracking'); }
    if (t === 'opportunity') { setCategory('Hackathon'); setStatus('Discovered'); }
    if (t === 'skill') { setCategory(skillCategories[0] || 'Frontend'); setStatus('Learning'); }
    if (t === 'learning') { setCategory('Article'); setStatus('In Progress'); }
  }, [quickAddState.open, quickAddState.type, quickAddState.companyId, skillCategories]);

  const switchType = (t) => {
    setType(t);
    setError('');
    if (t === 'company') { setCategory('Developer Tools'); setStatus(''); }
    if (t === 'project') { setCategory('Product'); setStatus('In Development'); }
    if (t === 'idea') { setCategory('Experiment'); setStatus('Planning'); }
    if (t === 'job') { setCategory('Full-Stack'); setStatus('Tracking'); }
    if (t === 'opportunity') { setCategory('Hackathon'); setStatus('Discovered'); }
    if (t === 'skill') { setCategory(skillCategories[0] || 'Frontend'); setStatus('Learning'); }
    if (t === 'learning') { setCategory('Article'); setStatus('In Progress'); }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!title.trim()) { setError('Please enter a name or title.'); setStep(1); return; }

    const cleanUrl = ensureUrlProtocol(url.trim());

    try {
    if (type === 'company') {
      const created = await addCompany({
        name: title.trim(),
        industry: category || 'Technology',
        description: description.trim() || subtitle.trim(),
        location: extra.trim(),
        website: cleanUrl,
        careersUrl: '',
        targetRoles: [],
        graduationEligibility: '2027–2028',
        remoteIndia,
        dreamCompany,
        eligibleNow,
        watchlist2027,
        priority,
        researchNotes: notes.trim(),
        lastVerifiedDate: new Date().toISOString().split('T')[0],
      });
      closeQuickAdd();
      celebrate({ character: 'pumpkin', title: 'Added to watchlist.', subtitle: `${title.trim()} is on your radar.`, xp: 15 });
      if (created?._id) navigate(`/companies/${created._id}`);
    } else if (type === 'job') {
      const linkedComp = companies.find((c) => c._id === companyId);
      const compName = linkedComp ? linkedComp.name : subtitle.trim();
      if (!compName) { setError('Select or enter a company.'); setStep(1); return; }
      const owned = new Set(skills.filter((s) => s.proficiency !== 'Learning').map((s) => s.name.toLowerCase()));
      const created = await addJob({
        companyId: linkedComp?._id || '',
        company: compName,
        title: title.trim(),
        roleCategory: category || 'Full-Stack',
        description: description.trim(),
        status: status || 'Tracking',
        priority,
        workMode,
        salaryRange: extra.trim(),
        deadline: date,
        postingUrl: cleanUrl,
        prep: {
          requiredSkills: selectedSkills,
          matchingSkills: selectedSkills.filter((s) => owned.has(s.toLowerCase())),
          missingSkills: selectedSkills.filter((s) => !owned.has(s.toLowerCase())),
          relevantProjectIds: [],
        },
        prepSections: notes.trim() ? { companyResearch: notes.trim() } : {},
        activities: [{ id: `ja-${Date.now()}`, date: new Date().toISOString().split('T')[0], type: 'Discovered', title: `Created as ${status || 'Tracking'}`, notes: '', outcome: '', followUpDate: '' }],
      });
      closeQuickAdd();
      celebrate({ character: 'disappearing', title: 'Application tracked.', subtitle: `${compName} — ${title.trim()}`, xp: 25 });
      if (created?._id) navigate(`/jobs/${created._id}`);
    } else if (type === 'project' || type === 'idea') {
      const isIdea = type === 'idea';
      const created = await addProject({
        name: title.trim(),
        shortDescription: subtitle.trim() || description.trim() || 'Notes in progress.',
        category: category || (isIdea ? 'Experiment' : 'Product'),
        type: category || (isIdea ? 'Experiment' : 'Product'),
        status: isIdea ? 'Planning' : (status || 'In Development'),
        priority,
        startDate: date || new Date().toISOString().split('T')[0],
        year: date ? new Date(date).getFullYear() : new Date().getFullYear(),
        githubUrl: cleanUrl,
        skillLinks,
        technologies: skillLinks.map((s) => s.name),
        docs: { originalIdea: notes.trim() || description.trim() },
      });
      closeQuickAdd();
      celebrate({
        character: isIdea ? 'friendly' : 'pumpkin',
        title: isIdea ? 'Idea saved.' : 'Project added.',
        subtitle: `${title.trim()} is in your notebook.`,
      });
      if (created?.slug) navigate(`/project/${created.slug}`);
    } else if (type === 'opportunity') {
      if (!subtitle.trim()) { setError('Please enter the organization.'); setStep(1); return; }
      const owned = new Set(skills.filter((s) => s.proficiency !== 'Learning').map((s) => s.name.toLowerCase()));
      const created = await addOpportunity({
        name: title.trim(),
        organization: subtitle.trim(),
        category: category || 'Hackathon',
        status: status || 'Discovered',
        priority,
        workMode,
        reward: extra.trim(),
        deadline: date,
        url: cleanUrl,
        description: description.trim(),
        prep: { requiredSkills: selectedSkills, matchingSkills: selectedSkills.filter((s) => owned.has(s.toLowerCase())), missingSkills: selectedSkills.filter((s) => !owned.has(s.toLowerCase())), notes: notes.trim(), eligibilityChecklist: [] },
      });
      closeQuickAdd();
      celebrate({ character: 'lantern', title: 'Door opened.', subtitle: `Tracking ${title.trim()}.`, xp: 15 });
      if (created?._id) navigate(`/opportunities/${created._id}`);
    } else if (type === 'skill') {
      await addSkill({ name: title.trim(), category: category || 'General', proficiency: status || 'Learning', notes: notes.trim(), resources: cleanUrl ? [{ id: `res-${Date.now()}`, title: 'Reference', url: cleanUrl, type: 'Docs' }] : [] });
      closeQuickAdd();
      celebrate({ character: 'spiderweb', title: 'Skill added.', subtitle: `${title.trim()} linked to your toolbox.`, xp: 10 });
      navigate('/toolbox');
    } else if (type === 'learning') {
      await addLearningLog({ title: title.trim(), type: category || 'Article', status: status || 'In Progress', priority, date: date || new Date().toISOString().split('T')[0], url: cleanUrl, skills: selectedSkills, summary: description.trim(), takeaways: notes.trim() });
      closeQuickAdd();
      celebrate({ character: 'cat', title: 'Knowledge captured.', subtitle: title.trim(), xp: status === 'Completed' ? 45 : 15 });
      navigate('/learning');
    }
    } catch (err) {
      setError(err.message || 'Failed to save record.');
    }
  };

  const activeTypeMeta = TYPES.find((t) => t.id === type) || TYPES[0];

  return (
    <Modal
      open={quickAddState.open}
      onClose={closeQuickAdd}
      title="Quick Add"
      subtitle="Start with the basics — add details later."
      icon={activeTypeMeta.icon}
      tone={activeTypeMeta.tone}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[10px] bg-[#FAF8F4] border border-[var(--border-default)]">
          <div className="flex items-center gap-3 min-w-0">
            <CharacterSprite
              name={type === 'learning' ? 'cat' : type === 'opportunity' ? 'lantern' : type === 'skill' ? 'spiderweb' : 'pumpkin'}
              className="w-11 h-11 shrink-0"
              animation="enter"
              softShadow
            />
            <div className="min-w-0">
              <div className="font-display text-[15px] font-semibold text-[var(--ink-primary)] leading-tight">
                {type === 'project' ? 'New Project' : type === 'idea' ? 'New Idea' : type === 'opportunity' ? 'New Opportunity' : type === 'learning' ? 'New Note' : type === 'company' ? 'New Company' : type === 'skill' ? 'New Skill' : 'New Application'}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-[10px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)]">
          {TYPES.map((t) => {
            const Icon = t.icon;
            const active = type === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchType(t.id)}
                className={`${getToneClass(t.tone)} nb-pill h-8 px-2.5 text-[12.5px] ${active ? 'nb-pill-active' : ''}`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className={`${getToneClass(activeTypeMeta.tone)} flex items-center gap-1.5 text-[12px] border-b border-[var(--border-light)] pb-2.5`}>
          {[{ id: 1, label: '1. Basic info' }, { id: 2, label: '2. Details' }, { id: 3, label: '3. Skills & Notes' }].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-2.5 py-1 rounded-[6px] cursor-pointer transition-colors ${
                step === s.id
                  ? 'bg-[var(--tone-soft)] border border-[var(--tone-border)] text-[var(--ink-primary)] font-semibold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {error && <div className="px-3 py-2 rounded-[7px] border border-[var(--danger-border)] bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-ink)]">{error}</div>}

        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <div className="sm:col-span-2">
              <label className="nb-label">
                {type === 'company' ? 'Company Name *' : type === 'job' ? 'Position / Role *' : type === 'idea' ? 'Idea Title *' : type === 'project' ? 'Project Name *' : type === 'opportunity' ? 'Opportunity Name *' : type === 'skill' ? 'Skill Name *' : 'Title *'}
              </label>
              <input type="text" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} className="nb-input" autoFocus />
            </div>

            {type === 'job' && (
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="nb-label">Link Existing Company</label>
                  <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="nb-input">
                    <option value="">— Select company —</option>
                    {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="nb-label">Or new company name</label>
                  <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} disabled={Boolean(companyId)} placeholder="e.g., Anthropic" className="nb-input disabled:bg-[#f7f7f4]" />
                </div>
              </div>
            )}

            {(type === 'project' || type === 'idea' || type === 'opportunity' || type === 'company') && (
              <div className="sm:col-span-2">
                <label className="nb-label">{type === 'opportunity' ? 'Organization *' : type === 'company' ? 'One-line description' : 'Short description'}</label>
                <input type="text" value={subtitle} onChange={(e) => { setSubtitle(e.target.value); setError(''); }} className="nb-input" />
              </div>
            )}

            {type === 'company' && (
              <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs text-[#44443f] pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={dreamCompany} onChange={(e) => setDreamCompany(e.target.checked)} className="accent-[#D99543]" /> Dream Company</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={eligibleNow} onChange={(e) => setEligibleNow(e.target.checked)} className="accent-[#242424]" /> Eligible Now</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={watchlist2027} onChange={(e) => setWatchlist2027(e.target.checked)} className="accent-[#D99543]" /> 2027 Watchlist</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={remoteIndia} onChange={(e) => setRemoteIndia(e.target.checked)} className="accent-[#A5B49D]" /> Remote India</label>
              </div>
            )}

            {type !== 'company' && (
              <div>
                <label className="nb-label">{type === 'skill' ? 'Proficiency' : 'Status'}</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="nb-input">
                  {(type === 'project' || type === 'idea' ? PROJECT_STATUSES : type === 'job' ? JOB_STATUSES : type === 'opportunity' ? OPPORTUNITY_STATUSES : type === 'skill' ? PROFICIENCY_LEVELS : ['Queued', 'In Progress', 'Completed']).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            )}

            {type !== 'skill' && (
              <div>
                <label className="nb-label">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="nb-input">
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            )}

            {type === 'company' ? (
              <div>
                <label className="nb-label">Industry</label>
                <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Developer Tools, Fintech..." className="nb-input" />
              </div>
            ) : (
              <div>
                <label className="nb-label">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="nb-input">
                  {(type === 'project' || type === 'idea' ? PROJECT_CATEGORIES : type === 'job' ? JOB_ROLE_CATEGORIES : type === 'opportunity' ? OPPORTUNITY_CATEGORIES : type === 'skill' ? [...skillCategories, 'General'] : LEARNING_TYPES).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            {type !== 'company' && (
              <div>
                <label className="nb-label">{type === 'project' ? 'Start Date' : type === 'learning' ? 'Date' : 'Deadline'}</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="nb-input" />
              </div>
            )}
            <div>
              <label className="nb-label">{type === 'company' ? 'Website URL' : 'URL / Link'}</label>
              <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="nb-input" />
            </div>
            {(type === 'job' || type === 'opportunity') && (
              <>
                <div>
                  <label className="nb-label">Work Mode</label>
                  <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="nb-input">
                    {(type === 'job' ? JOB_WORK_MODES : OPPORTUNITY_WORK_MODES).map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="nb-label">{type === 'job' ? 'Salary / Stipend' : 'Reward / Funding'}</label>
                  <input type="text" value={extra} onChange={(e) => setExtra(e.target.value)} className="nb-input" />
                </div>
              </>
            )}
            {type === 'company' && (
              <div>
                <label className="nb-label">Location</label>
                <input type="text" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Bengaluru / Global Remote" className="nb-input" />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="nb-label">Description</label>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="nb-input" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 animate-fade-in">
            {type === 'project' ? (
              <SkillPicker label="Skills Used (Before → After)" withProgression links={skillLinks} onChangeLinks={setSkillLinks} />
            ) : type !== 'skill' && type !== 'company' ? (
              <SkillPicker label="Skills" selected={selectedSkills} onChange={setSelectedSkills} />
            ) : null}
            <div>
              <label className="nb-label">{type === 'learning' ? 'Key Takeaways' : 'Initial Notes'}</label>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="nb-input" />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-light)]">
          <div className="flex gap-1.5">
            {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="nb-btn-secondary">Back</button>}
            {step < 3 && <button type="button" onClick={() => setStep(step + 1)} className="nb-btn-secondary">More details →</button>}
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={closeQuickAdd} className="nb-btn-ghost">Cancel</button>
            <button type="submit" className={getButtonClass(activeTypeMeta.tone)}>
              <IconPlus className="w-3.5 h-3.5" />
              Create {activeTypeMeta.label}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
