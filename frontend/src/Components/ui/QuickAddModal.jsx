import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useArchive } from '../../data/archiveStore';
import { useWorld } from '../world/WorldEffects';
import CharacterSprite from '../world/CharacterSprite';
import TechBreakdownView from './TechBreakdownView';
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
  IconSpark,
  IconX,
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
    extractSmartEntry,
  } = useArchive();
  const { celebrate } = useWorld();
  const navigate = useNavigate();

  const [entryMode, setEntryMode] = useState('smart'); // 'smart' | 'manual'
  const [smartText, setSmartText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [smartMeta, setSmartMeta] = useState(null); // { techBreakdown, aiSummaryFields, features, currentProgress, problem, solution, targetDateLabel, eligibility, requirements, importantDates, abandonmentReason, revivalPotential, resources, targetRoles, location, careersUrl, githubUrl, liveUrl, figmaUrl, demoUrl, documentationUrl, openingDate, dateApplied }

  const [type, setType] = useState('project');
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
  const [deadline, setDeadline] = useState('');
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
    const t = quickAddState.type || 'project';
    setEntryMode('smart');
    setSmartText('');
    setExtracting(false);
    setSmartMeta(null);
    setType(t);
    setStep(1);
    setError('');
    setTitle('');
    setSubtitle('');
    setCompanyId(quickAddState.companyId || '');
    setDescription('');
    setPriority('Medium');
    setDate(t === 'learning' ? new Date().toISOString().split('T')[0] : '');
    setDeadline('');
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
    setSmartMeta(null);
    if (t === 'company') { setCategory('Developer Tools'); setStatus(''); }
    if (t === 'project') { setCategory('Product'); setStatus('In Development'); }
    if (t === 'idea') { setCategory('Experiment'); setStatus('Planning'); }
    if (t === 'job') { setCategory('Full-Stack'); setStatus('Tracking'); }
    if (t === 'opportunity') { setCategory('Hackathon'); setStatus('Discovered'); }
    if (t === 'skill') { setCategory(skillCategories[0] || 'Frontend'); setStatus('Learning'); }
    if (t === 'learning') { setCategory('Article'); setStatus('In Progress'); }
  };

  const applyExtractedToForm = (ex) => {
    if (!ex) return;
    setSmartMeta({
      techBreakdown: ex.techBreakdown || null,
      aiSummaryFields: Array.isArray(ex.aiSummaryFields) ? ex.aiSummaryFields : [],
      features: Array.isArray(ex.features) ? ex.features : [],
      currentProgress: Array.isArray(ex.currentProgress) ? ex.currentProgress : [],
      problem: ex.problem || '',
      solution: ex.solution || '',
      goals: ex.goals || '',
      targetDateLabel: ex.targetDateLabel || '',
      targetAudience: Array.isArray(ex.targetAudience) ? ex.targetAudience : [],
      feasibilityNotes: ex.feasibilityNotes || '',
      abandonmentReason: ex.abandonmentReason || '',
      revivalPotential: ex.revivalPotential || '',
      eligibility: ex.eligibility || '',
      requirements: ex.requirements || '',
      importantDates: ex.importantDates || '',
      openingDate: ex.openingDate || '',
      dateApplied: ex.dateApplied || '',
      location: ex.location || '',
      careersUrl: ex.careersUrl || '',
      targetRoles: Array.isArray(ex.targetRoles) ? ex.targetRoles : [],
      whyInteresting: ex.whyInteresting || '',
      githubUrl: ex.githubUrl || '',
      liveUrl: ex.liveUrl || '',
      figmaUrl: ex.figmaUrl || '',
      demoUrl: ex.demoUrl || '',
      documentationUrl: ex.documentationUrl || '',
      resources: Array.isArray(ex.resources) ? ex.resources : [],
      learningObjectives: Array.isArray(ex.learningObjectives) ? ex.learningObjectives : [],
      progress: ex.progress || '',
      technologies: Array.isArray(ex.technologies) ? ex.technologies : [],
    });

    if (type === 'project' || type === 'idea') {
      if (ex.name) setTitle(ex.name);
      if (ex.shortDescription) {
        setSubtitle(ex.shortDescription);
        setDescription(ex.shortDescription);
      }
      if (ex.category) setCategory(ex.category);
      if (ex.status) setStatus(ex.status);
      if (ex.priority) setPriority(ex.priority);
      if (ex.startDate) setDate(ex.startDate);
      if (ex.deadline) setDeadline(ex.deadline);
      if (ex.githubUrl || ex.liveUrl || ex.demoUrl) setUrl(ex.githubUrl || ex.liveUrl || ex.demoUrl);
      if (ex.notes) setNotes(ex.notes);
      if (Array.isArray(ex.technologies) && ex.technologies.length) {
        setSelectedSkills(ex.technologies);
      }
    } else if (type === 'skill') {
      if (ex.name) setTitle(ex.name);
      if (ex.category) setCategory(ex.category);
      if (ex.proficiency) setStatus(ex.proficiency);
      const combinedNotes = [
        ex.progress ? `Progress: ${ex.progress}` : '',
        ex.learningObjectives?.length ? `Goals:\n${ex.learningObjectives.map((g) => `- ${g}`).join('\n')}` : '',
        ex.notes || '',
      ].filter(Boolean).join('\n\n');
      if (combinedNotes) setNotes(combinedNotes);
      if (ex.resources?.[0]?.url) setUrl(ex.resources[0].url);
    } else if (type === 'company') {
      if (ex.name) setTitle(ex.name);
      if (ex.industry) setCategory(ex.industry);
      if (ex.shortDescription) setSubtitle(ex.shortDescription);
      if (ex.location) setExtra(ex.location);
      if (ex.website) setUrl(ex.website);
      if (typeof ex.dreamCompany === 'boolean') setDreamCompany(ex.dreamCompany);
      const combinedNotes = [
        ex.whyInteresting ? `Why interesting: ${ex.whyInteresting}` : '',
        ex.targetRoles?.length ? `Roles: ${ex.targetRoles.join(', ')}` : '',
        ex.researchNotes || '',
      ].filter(Boolean).join('\n\n');
      if (combinedNotes) setNotes(combinedNotes);
    } else if (type === 'job') {
      if (ex.title) setTitle(ex.title);
      if (ex.company) {
        const existing = companies.find((c) => c.name.toLowerCase() === ex.company.toLowerCase());
        if (existing) setCompanyId(existing._id);
        else setSubtitle(ex.company);
      }
      if (ex.roleCategory) setCategory(ex.roleCategory);
      if (ex.status) setStatus(ex.status);
      if (ex.workMode) setWorkMode(ex.workMode);
      if (ex.salaryRange) setExtra(ex.salaryRange);
      if (ex.deadline) setDate(ex.deadline);
      if (ex.postingUrl) setUrl(ex.postingUrl);
      if (ex.description) setDescription(ex.description);
      const reqs = [...new Set([...(ex.requiredSkills || []), ...(ex.technologies || [])])];
      if (reqs.length) setSelectedSkills(reqs);
      if (ex.notes) setNotes(ex.notes);
    } else if (type === 'opportunity') {
      if (ex.name) setTitle(ex.name);
      if (ex.organization) setSubtitle(ex.organization);
      if (ex.category) setCategory(ex.category);
      if (ex.status) setStatus(ex.status);
      if (ex.workMode) setWorkMode(ex.workMode);
      if (ex.reward) setExtra(ex.reward);
      if (ex.deadline) setDate(ex.deadline);
      if (ex.url) setUrl(ex.url);
      if (ex.description) setDescription(ex.description);
      if (ex.requiredSkills?.length) setSelectedSkills(ex.requiredSkills);
      const combinedNotes = [
        ex.eligibility ? `Eligibility: ${ex.eligibility}` : '',
        ex.requirements ? `Requirements: ${ex.requirements}` : '',
        ex.importantDates ? `Dates: ${ex.importantDates}` : '',
        ex.notes || '',
      ].filter(Boolean).join('\n\n');
      if (combinedNotes) setNotes(combinedNotes);
    } else if (type === 'learning') {
      if (ex.title) setTitle(ex.title);
      if (ex.type) setCategory(ex.type);
      if (ex.status) setStatus(ex.status);
      if (ex.date) setDate(ex.date);
      if (ex.url) setUrl(ex.url);
      if (ex.summary) setDescription(ex.summary);
      if (ex.takeaways || ex.notes) setNotes([ex.takeaways, ex.notes].filter(Boolean).join('\n\n'));
      const skillsList = [...new Set([...(ex.skills || []), ...(ex.technologies || [])])];
      if (skillsList.length) setSelectedSkills(skillsList);
    }

    setEntryMode('manual');
    setStep(1);
  };

  const handleOrganizeWithAI = async () => {
    setError('');
    if (smartText.trim().length < 12) {
      setError('Write at least a sentence so I can organize the details.');
      return;
    }
    setExtracting(true);
    try {
      const result = await extractSmartEntry({ type, text: smartText.trim() });
      applyExtractedToForm(result.extracted);
    } catch (err) {
      setError(err.message || 'Could not organize your note right now.');
    } finally {
      setExtracting(false);
    }
  };

  const handleRemoveTech = (bucket, item) => {
    setSmartMeta((prev) => {
      if (!prev?.techBreakdown) return prev;
      const nextBucket = (prev.techBreakdown[bucket] || []).filter((t) => t !== item);
      const nextBreakdown = { ...prev.techBreakdown, [bucket]: nextBucket };
      return {
        ...prev,
        techBreakdown: nextBreakdown,
        technologies: Object.values(nextBreakdown).flat(),
      };
    });
    setSelectedSkills((prev) => prev.filter((s) => s !== item));
  };

  const handleRemoveListItem = (field, item) => {
    setSmartMeta((prev) => {
      if (!prev || !Array.isArray(prev[field])) return prev;
      return { ...prev, [field]: prev[field].filter((x) => x !== item) };
    });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!title.trim()) { setError('Please enter a name or title.'); setStep(1); return; }

    const cleanUrl = ensureUrlProtocol(url.trim());
    const techList = [
      ...new Set([
        ...(skillLinks.map((s) => s.name)),
        ...(smartMeta?.technologies || []),
        ...selectedSkills,
      ]),
    ].filter(Boolean);

    try {
      if (type === 'company') {
        const created = await addCompany({
          name: title.trim(),
          industry: category || 'Technology',
          description: description.trim() || subtitle.trim(),
          location: extra.trim() || smartMeta?.location || '',
          website: cleanUrl,
          careersUrl: smartMeta?.careersUrl || '',
          targetRoles: smartMeta?.targetRoles || [],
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
        celebrate({ character: 'pumpkin', title: 'Company saved.', subtitle: title.trim() });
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
          location: smartMeta?.location || '',
          salaryRange: extra.trim(),
          deadline: date,
          dateApplied: smartMeta?.dateApplied || '',
          postingUrl: cleanUrl,
          prep: {
            requiredSkills: selectedSkills,
            matchingSkills: selectedSkills.filter((s) => owned.has(s.toLowerCase())),
            missingSkills: selectedSkills.filter((s) => !owned.has(s.toLowerCase())),
            relevantProjectIds: [],
          },
          prepSections: notes.trim() ? { companyResearch: notes.trim() } : {},
          activities: [{ id: `ja-${Date.now()}`, date: new Date().toISOString().split('T')[0], type: 'Discovered', title: `Added as ${status || 'Tracking'}`, notes: '', outcome: '', followUpDate: '' }],
        });
        closeQuickAdd();
        celebrate({ character: 'disappearing', title: 'Application saved.', subtitle: `${compName} — ${title.trim()}` });
        if (created?._id) navigate(`/jobs/${created._id}`);
      } else if (type === 'project' || type === 'idea') {
        const isIdea = type === 'idea';
        const progressText = smartMeta?.currentProgress?.length
          ? smartMeta.currentProgress.join(', ')
          : '';
        const created = await addProject({
          name: title.trim(),
          shortDescription: subtitle.trim() || description.trim() || 'Notes in progress.',
          category: category || (isIdea ? 'Experiment' : 'Product'),
          type: category || (isIdea ? 'Experiment' : 'Product'),
          status: isIdea ? (status || 'Planning') : (status || 'In Development'),
          priority,
          startDate: date || new Date().toISOString().split('T')[0],
          deadline: deadline || '',
          year: date ? new Date(date).getFullYear() : new Date().getFullYear(),
          goals: smartMeta?.goals || (smartMeta?.targetDateLabel ? `Target: ${smartMeta.targetDateLabel}` : ''),
          problem: smartMeta?.problem || '',
          solution: smartMeta?.solution || '',
          features: smartMeta?.features || [],
          currentState: progressText,
          abandonmentReason: smartMeta?.abandonmentReason || '',
          githubUrl: smartMeta?.githubUrl || cleanUrl,
          liveUrl: smartMeta?.liveUrl || '',
          figmaUrl: smartMeta?.figmaUrl || '',
          demoUrl: smartMeta?.demoUrl || '',
          documentationUrl: smartMeta?.documentationUrl || '',
          skillLinks,
          technologies: techList,
          notes: notes.trim(),
          docs: {
            originalIdea: notes.trim() || description.trim(),
            futureResurrection: smartMeta?.revivalPotential || '',
          },
        });
        closeQuickAdd();
        celebrate({
          character: isIdea ? 'friendly' : 'pumpkin',
          title: isIdea ? 'Idea saved.' : 'Project added.',
          subtitle: title.trim(),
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
          location: smartMeta?.location || '',
          reward: extra.trim(),
          eligibility: smartMeta?.eligibility || '',
          openingDate: smartMeta?.openingDate || '',
          deadline: date,
          importantDates: smartMeta?.importantDates || '',
          url: cleanUrl,
          description: description.trim(),
          prep: {
            requiredSkills: selectedSkills,
            matchingSkills: selectedSkills.filter((s) => owned.has(s.toLowerCase())),
            missingSkills: selectedSkills.filter((s) => !owned.has(s.toLowerCase())),
            submissionRequirements: smartMeta?.requirements || '',
            notes: notes.trim(),
            eligibilityChecklist: [],
          },
        });
        closeQuickAdd();
        celebrate({ character: 'lantern', title: 'Opportunity saved.', subtitle: title.trim() });
        if (created?._id) navigate(`/opportunities/${created._id}`);
      } else if (type === 'skill') {
        const resItems = smartMeta?.resources?.length
          ? smartMeta.resources.map((r, idx) => ({ id: `res-${Date.now()}-${idx}`, ...r }))
          : cleanUrl
            ? [{ id: `res-${Date.now()}`, title: 'Reference', url: cleanUrl, type: 'Docs' }]
            : [];
        await addSkill({
          name: title.trim(),
          category: category || 'General',
          proficiency: status || 'Learning',
          notes: notes.trim(),
          resources: resItems,
        });
        closeQuickAdd();
        celebrate({ character: 'spiderweb', title: 'Skill added.', subtitle: title.trim() });
        navigate('/toolbox');
      } else if (type === 'learning') {
        const resItems = smartMeta?.resources?.length
          ? smartMeta.resources.map((r, idx) => ({ id: `res-${Date.now()}-${idx}`, ...r }))
          : [];
        await addLearningLog({
          title: title.trim(),
          type: category || 'Article',
          status: status || 'In Progress',
          priority,
          date: date || new Date().toISOString().split('T')[0],
          url: cleanUrl,
          skills: selectedSkills,
          summary: description.trim(),
          takeaways: notes.trim(),
          resources: resItems,
        });
        closeQuickAdd();
        celebrate({ character: 'cat', title: 'Note saved.', subtitle: title.trim() });
        navigate('/learning');
      }
    } catch (err) {
      setError(err.message || 'Failed to save entry.');
    }
  };

  const activeTypeMeta = TYPES.find((t) => t.id === type) || TYPES[0];
  const isSummaryField = (name) => smartMeta?.aiSummaryFields?.includes(name);

  return (
    <Modal
      open={quickAddState.open}
      onClose={closeQuickAdd}
      title="Quick Add"
      subtitle="Write naturally or fill fields directly."
      icon={activeTypeMeta.icon}
      tone={activeTypeMeta.tone}
      size="lg"
    >
      <div className="space-y-4">
        {/* Record Type Picker */}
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

        {/* Mode Switcher: Smart Entry vs Manual Form */}
        <div className="grid grid-cols-2 p-1 gap-1 rounded-[9px] bg-[#F0F0ED] border border-[#E8E7E3]">
          <button
            type="button"
            onClick={() => { setEntryMode('smart'); setError(''); }}
            className={`h-8 rounded-[7px] text-[12.5px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              entryMode === 'smart'
                ? 'bg-[#242424] text-white font-semibold'
                : 'text-[#5D5D59] font-medium hover:text-[#242424]'
            }`}
          >
            <IconSpark className="w-3.5 h-3.5" />
            <span>Smart Entry</span>
          </button>
          <button
            type="button"
            onClick={() => { setEntryMode('manual'); setError(''); }}
            className={`h-8 rounded-[7px] text-[12.5px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              entryMode === 'manual'
                ? 'bg-[#242424] text-white font-semibold'
                : 'text-[#5D5D59] font-medium hover:text-[#242424]'
            }`}
          >
            <span>Manual form</span>
          </button>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 rounded-[8px] border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[12.5px] font-medium text-[var(--danger-ink)]">
            {error}
          </div>
        )}

        {/* ===== STEP 1 & 2: SMART ENTRY WRITING & ORGANIZING ===== */}
        {entryMode === 'smart' ? (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] bg-[#FFFBEB] border border-[#F0D58C]">
              <CharacterSprite
                name={type === 'learning' ? 'cat' : type === 'opportunity' ? 'lantern' : type === 'skill' ? 'spiderweb' : 'pumpkin'}
                className="w-10 h-10 shrink-0"
                softShadow
              />
              <div className="min-w-0">
                <div className="font-display text-[15px] font-semibold text-[#242424] leading-tight">
                  New {activeTypeMeta.label}
                </div>
                <div className="text-[12px] text-[#5A3E0A]">
                  Write a paragraph — review every field before saving.
                </div>
              </div>
            </div>

            <div>
              <textarea
                rows={7}
                value={smartText}
                onChange={(e) => { setSmartText(e.target.value); if (error) setError(''); }}
                placeholder="Just tell me about it. I'll organize the details for you..."
                className="nb-input min-h-[176px] resize-y text-[14.5px] leading-relaxed"
                maxLength={8000}
                autoFocus
              />
              <div className="flex items-center justify-between text-[11px] text-[#96958F] mt-1.5">
                <span>Paste notes, paragraphs, or descriptions.</span>
                <span className="font-mono tabular-nums">{smartText.length} / 8,000</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)]">
              <button type="button" onClick={closeQuickAdd} className="nb-btn-ghost">
                Cancel
              </button>
              <button
                type="button"
                disabled={extracting || smartText.trim().length < 12}
                onClick={handleOrganizeWithAI}
                className="nb-btn-primary"
              >
                <IconSpark className={`w-3.5 h-3.5 ${extracting ? 'animate-pulse' : ''}`} />
                <span>{extracting ? 'Organizing...' : 'Organize with AI'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* ===== STEP 3 & 4: REVIEW & SAVE IN EXISTING EDITABLE FORM ===== */
          <form onSubmit={handleSubmit} className="space-y-4">
            {smartMeta && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[9px] bg-[#ECF0E9] border border-[#C6D1BF] text-[12.5px] text-[#364430]">
                <span>Extracted for review — edit anything before saving.</span>
                <button
                  type="button"
                  onClick={() => setEntryMode('smart')}
                  className="underline font-semibold shrink-0 cursor-pointer"
                >
                  Edit text
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[12px] border-b border-[var(--border-light)] pb-2.5">
              {[{ id: 1, label: '1. Basics' }, { id: 2, label: '2. Details' }, { id: 3, label: '3. Tech & Notes' }].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`px-2.5 py-1 rounded-[6px] cursor-pointer transition-colors ${
                    step === s.id
                      ? 'bg-[#242424] text-white font-semibold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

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
                    <div className="flex items-center justify-between mb-1">
                      <label className="nb-label mb-0">
                        {type === 'opportunity' ? 'Organization *' : type === 'company' ? 'One-line description' : 'Short description'}
                      </label>
                      {isSummaryField('shortDescription') && (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF3C7] border border-[#F0D58C] text-[10px] font-semibold text-[#5A3E0A]">
                          AI summary
                        </span>
                      )}
                    </div>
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
                      {[
                        ...(category && !(type === 'project' || type === 'idea' ? PROJECT_CATEGORIES : type === 'job' ? JOB_ROLE_CATEGORIES : type === 'opportunity' ? OPPORTUNITY_CATEGORIES : type === 'skill' ? [...skillCategories, 'General'] : LEARNING_TYPES).includes(category) ? [category] : []),
                        ...(type === 'project' || type === 'idea' ? PROJECT_CATEGORIES : type === 'job' ? JOB_ROLE_CATEGORIES : type === 'opportunity' ? OPPORTUNITY_CATEGORIES : type === 'skill' ? [...skillCategories, 'General'] : LEARNING_TYPES),
                      ].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                )}

                {/* Structured tech breakdown preview directly in Step 1 after Smart Entry */}
                {smartMeta?.techBreakdown && (
                  <div className="sm:col-span-2">
                    <TechBreakdownView breakdown={smartMeta.techBreakdown} onRemove={handleRemoveTech} />
                  </div>
                )}

                {/* Extracted features / current progress chips */}
                {smartMeta?.features?.length > 0 && (
                  <div className="sm:col-span-2 space-y-1.5">
                    <div className="text-[11.5px] font-medium text-[#5D5D59]">Extracted features</div>
                    <div className="flex flex-wrap gap-1.5">
                      {smartMeta.features.map((f) => (
                        <span key={f} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#F8F8F6] border border-[#E8E7E3] text-[12px] text-[#242424]">
                          {f}
                          <button type="button" onClick={() => handleRemoveListItem('features', f)} className="text-[#96958F] hover:text-[#242424] cursor-pointer" aria-label={`Remove ${f}`}>
                            <IconX className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {smartMeta?.currentProgress?.length > 0 && (
                  <div className="sm:col-span-2 space-y-1.5">
                    <div className="text-[11.5px] font-medium text-[#5D5D59]">Current progress</div>
                    <div className="flex flex-wrap gap-1.5">
                      {smartMeta.currentProgress.map((p) => (
                        <span key={p} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#FEF3C7] border border-[#F0D58C] text-[12px] text-[#5A3E0A]">
                          {p}
                          <button type="button" onClick={() => handleRemoveListItem('currentProgress', p)} className="text-[#7A4A12] hover:text-[#242424] cursor-pointer" aria-label={`Remove ${p}`}>
                            <IconX className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
                {type !== 'company' && (
                  <div>
                    <label className="nb-label">{type === 'project' || type === 'idea' ? 'Start Date' : type === 'learning' ? 'Date' : 'Deadline'}</label>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="nb-input" />
                  </div>
                )}
                {(type === 'project' || type === 'idea') && (
                  <div>
                    <label className="nb-label">Target Date {smartMeta?.targetDateLabel ? `(${smartMeta.targetDateLabel})` : ''}</label>
                    <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="nb-input" />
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="nb-label mb-0">Description</label>
                    {(isSummaryField('summary') || isSummaryField('description')) && (
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF3C7] border border-[#F0D58C] text-[10px] font-semibold text-[#5A3E0A]">
                        AI summary
                      </span>
                    )}
                  </div>
                  <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="nb-input" />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 animate-fade-in">
                {type === 'project' || type === 'idea' ? (
                  <SkillPicker label="Skills Used (Before → After)" withProgression links={skillLinks} onChangeLinks={setSkillLinks} />
                ) : type !== 'skill' && type !== 'company' ? (
                  <SkillPicker label="Skills" selected={selectedSkills} onChange={setSelectedSkills} />
                ) : null}
                <div>
                  <label className="nb-label">{type === 'learning' ? 'Key Takeaways' : 'Notes'}</label>
                  <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="nb-input" />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-light)]">
              <div className="flex gap-1.5">
                {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="nb-btn-secondary">Back</button>}
                {step < 3 && <button type="button" onClick={() => setStep(step + 1)} className="nb-btn-secondary">More →</button>}
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={closeQuickAdd} className="nb-btn-ghost">Cancel</button>
                <button type="submit" className={getButtonClass(activeTypeMeta.tone)}>
                  <IconPlus className="w-3.5 h-3.5" />
                  Save {activeTypeMeta.label}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
