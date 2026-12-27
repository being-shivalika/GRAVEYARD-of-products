import { useState, useEffect, useMemo, useCallback } from 'react';
import { useArchive } from '../../data/archiveStore';
import Modal from './Modal';
import SkillPicker from './SkillPicker';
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
  RESOURCE_TYPES,
  PRIORITIES,
  isValidUrl,
  ensureUrlProtocol,
  makeClientId,
} from '../../types/constants';
import {
  IconEdit,
  IconPlus,
  IconTrash,
  IconCheck,
  IconGrave,
  IconVampire,
  IconLantern,
  IconBuilding,
  IconBook,
  IconToolbox,
} from './Icons';

import { getToneClass } from '../../utils/pastelTokens';

const TYPE_META = {
  project: { label: 'Project', tone: 'lavender', icon: IconGrave },
  job: { label: 'Job Application', tone: 'blue', icon: IconVampire },
  opportunity: { label: 'Opportunity', tone: 'sage', icon: IconLantern },
  company: { label: 'Company', tone: 'blue', icon: IconBuilding },
  learning: { label: 'Learning Log', tone: 'rose', icon: IconBook },
  skill: { label: 'Skill', tone: 'butter', icon: IconToolbox },
  idea: { label: 'Archived Idea', tone: 'rose', icon: IconGrave },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildInitialDraft(type, rec) {
  if (!rec) return {};
  if (type === 'project') {
    return {
      name: rec.name || '',
      shortDescription: rec.shortDescription || '',
      category: rec.category || rec.type || 'Product',
      status: rec.status || 'In Development',
      priority: rec.priority || 'Medium',
      progress: Number.isFinite(Number(rec.progress)) ? Number(rec.progress) : 0,
      techStackText: (rec.technologies || []).join(', '),
      tagsText: (rec.tags || []).join(', '),
      startDate: rec.startDate || '',
      deadline: rec.deadline || '',
      endDate: rec.endDate || '',
      goals: rec.goals || '',
      notes: rec.notes || '',
      githubUrl: rec.githubUrl || '',
      liveUrl: rec.liveUrl || '',
      demoUrl: rec.demoUrl || '',
      documentationUrl: rec.documentationUrl || '',
      figmaUrl: rec.figmaUrl || '',
      // Graveyard / Concept / Post-mortem fields
      originalIdea: rec.docs?.originalIdea || rec.idea || '',
      problem: rec.problem || '',
      solution: rec.solution || '',
      abandonmentReason: rec.abandonmentReason || '',
      finalOutcome: rec.docs?.finalOutcome || rec.outcome || '',
      learned: rec.docs?.learned || rec.lessonsLearned || '',
      futureResurrection: rec.docs?.futureResurrection || '',
    };
  }
  if (type === 'job') {
    return {
      companyId: rec.companyId || '',
      company: rec.company || '',
      title: rec.title || '',
      description: rec.description || '',
      status: rec.status || 'Tracking',
      workMode: rec.workMode || 'Remote',
      roleCategory: rec.roleCategory || 'Full-Stack',
      priority: rec.priority || 'Medium',
      salaryRange: rec.salaryRange || '',
      location: rec.location || '',
      applicationOpens: rec.applicationOpens || '',
      deadline: rec.deadline || '',
      dateApplied: rec.dateApplied || '',
      recruiterName: rec.recruiterName || '',
      recruiterEmail: rec.recruiterEmail || '',
      recruiterNotes: rec.recruiterNotes || '',
      postingUrl: rec.postingUrl || '',
      companyWebsite: rec.companyWebsite || '',
      source: rec.source || '',
      resumeVersion: rec.resumeVersion || rec.prep?.resumeVersion || '',
      outcome: rec.outcome || '',
      personalNotes: rec.personalNotes || rec.researchNotes || '',
    };
  }
  if (type === 'opportunity') {
    return {
      name: rec.name || '',
      organization: rec.organization || '',
      category: rec.category || 'Hackathon',
      status: rec.status || 'Discovered',
      priority: rec.priority || 'Medium',
      workMode: rec.workMode || 'Remote',
      location: rec.location || '',
      reward: rec.reward || '',
      commitment: rec.commitment || '',
      description: rec.description || '',
      eligibility: rec.eligibility || '',
      openingDate: rec.openingDate || '',
      deadline: rec.deadline || '',
      importantDates: rec.importantDates || '',
      url: rec.url || '',
      notes: rec.notes || rec.prep?.notes || '',
    };
  }
  if (type === 'company') {
    return {
      name: rec.name || '',
      industry: rec.industry || '',
      priority: rec.priority || 'Medium',
      description: rec.description || '',
      location: rec.location || '',
      website: rec.website || '',
      careersUrl: rec.careersUrl || '',
      graduationEligibility: rec.graduationEligibility || '',
      hiringCycle: rec.hiringCycle || '',
      applicationOpens: rec.applicationOpens || '',
      targetRolesText: (rec.targetRoles || []).join(', '),
      dreamCompany: Boolean(rec.dreamCompany),
      eligibleNow: Boolean(rec.eligibleNow),
      watchlist2027: Boolean(rec.watchlist2027),
      remoteIndia: Boolean(rec.remoteIndia),
      researchNotes: rec.researchNotes || '',
    };
  }
  if (type === 'learning') {
    return {
      title: rec.title || '',
      type: rec.type || 'Note',
      status: rec.status || 'In Progress',
      priority: rec.priority || 'Medium',
      progress: Number.isFinite(Number(rec.progress)) ? Number(rec.progress) : 0,
      date: rec.date || '',
      url: rec.url || '',
      associatedProjectId: rec.associatedProjectId || '',
      associatedSkill: rec.associatedSkill || '',
      skills: Array.isArray(rec.skills) ? [...rec.skills] : [],
      summary: rec.summary || '',
      takeaways: rec.takeaways || '',
      notes: rec.notes || '',
      resources: Array.isArray(rec.resources) ? rec.resources.map((r) => ({ ...r })) : [],
    };
  }
  if (type === 'skill') {
    return {
      name: rec.name || '',
      category: rec.category || 'General',
      proficiency: rec.proficiency || 'Learning',
      priority: rec.priority || 'Medium',
      notes: rec.notes || '',
      resources: Array.isArray(rec.resources) ? rec.resources.map((r) => ({ ...r })) : [],
    };
  }
  if (type === 'idea') {
    return {
      title: rec.title || '',
      status: rec.status || 'Exploring',
      priority: rec.priority || 'Medium',
      description: rec.description || '',
      problem: rec.problem || '',
      initialSolution: rec.initialSolution || '',
      potentialStackText: (rec.potentialStack || []).join(', '),
      notes: rec.notes || '',
    };
  }
  return {};
}

export default function EditRecordModal() {
  const {
    editRecordState,
    closeEdit,
    companies,
    projects,
    jobs,
    opportunities,
    skills,
    skillCategories,
    learningLogs,
    ideas,
    updateProject,
    updateJob,
    updateOpportunity,
    updateCompany,
    updateLearningLog,
    updateSkill,
    updateIdea,
    confirm,
    pushToast,
  } = useArchive();

  const { open, type, id, record: fallbackRecord } = editRecordState;

  // Always resolve the latest record from live store state so edits stay fresh
  const liveRecord = useMemo(() => {
    if (!open || !type) return null;
    const collections = {
      project: projects,
      job: jobs,
      opportunity: opportunities,
      company: companies,
      learning: learningLogs,
      skill: skills,
      idea: ideas,
    };
    const found = (collections[type] || []).find((x) => x._id === id);
    return found || fallbackRecord || null;
  }, [open, type, id, fallbackRecord, projects, jobs, opportunities, companies, learningLogs, skills, ideas]);

  const [draft, setDraft] = useState({});
  const [initialJson, setInitialJson] = useState('');
  const [tab, setTab] = useState('general');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  // Resource mini-form for Learning Log & Skill
  const [newResTitle, setNewResTitle] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [newResType, setNewResType] = useState('Docs');

  useEffect(() => {
    if (!open || !type || !liveRecord) return;
    const initial = buildInitialDraft(type, liveRecord);
    setDraft(initial);
    setInitialJson(JSON.stringify(initial));
    setTab('general');
    setErrors({});
    setSubmitError('');
    setNewResTitle('');
    setNewResUrl('');
    setNewResType('Docs');
    // Reset only when opening a new record target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type, id]);

  const isDirty = useMemo(
    () => Boolean(open && initialJson && JSON.stringify(draft) !== initialJson),
    [open, draft, initialJson]
  );

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));
    setSubmitError('');
  };

  const handleRequestClose = useCallback(async () => {
    if (saving) return;
    if (isDirty) {
      const ok = await confirm({
        title: 'Discard unsaved changes?',
        message: 'You have unsaved edits in this form. If you close now, your changes will be lost.',
        confirmLabel: 'Discard changes',
        tone: 'danger',
      });
      if (!ok) return;
    }
    closeEdit();
  }, [saving, isDirty, confirm, closeEdit]);

  const addResource = () => {
    const title = newResTitle.trim();
    if (!title) return;
    if (newResUrl.trim() && !isValidUrl(newResUrl.trim())) {
      setErrors((prev) => ({ ...prev, resourceUrl: 'Enter a valid resource URL.' }));
      return;
    }
    const nextRes = {
      id: makeClientId('res'),
      title,
      url: ensureUrlProtocol(newResUrl.trim()),
      type: newResType,
    };
    setField('resources', [...(draft.resources || []), nextRes]);
    setNewResTitle('');
    setNewResUrl('');
    setErrors((prev) => ({ ...prev, resourceUrl: '' }));
  };

  const removeResource = (resId) => {
    setField('resources', (draft.resources || []).filter((r) => r.id !== resId));
  };

  const validate = () => {
    const e = {};
    if (type === 'project') {
      if (!draft.name?.trim()) e.name = 'Project name is required.';
      if (draft.githubUrl && !isValidUrl(draft.githubUrl)) e.githubUrl = 'Enter a valid URL.';
      if (draft.liveUrl && !isValidUrl(draft.liveUrl)) e.liveUrl = 'Enter a valid URL.';
      if (draft.demoUrl && !isValidUrl(draft.demoUrl)) e.demoUrl = 'Enter a valid URL.';
      if (draft.documentationUrl && !isValidUrl(draft.documentationUrl)) e.documentationUrl = 'Enter a valid URL.';
      if (draft.figmaUrl && !isValidUrl(draft.figmaUrl)) e.figmaUrl = 'Enter a valid URL.';
      const prog = Number(draft.progress);
      if (Number.isNaN(prog) || prog < 0 || prog > 100) e.progress = 'Progress must be between 0 and 100.';
    } else if (type === 'job') {
      if (!draft.title?.trim()) e.title = 'Job title is required.';
      if (!draft.companyId && !draft.company?.trim()) e.company = 'Company name or linked company is required.';
      if (draft.postingUrl && !isValidUrl(draft.postingUrl)) e.postingUrl = 'Enter a valid URL.';
      if (draft.companyWebsite && !isValidUrl(draft.companyWebsite)) e.companyWebsite = 'Enter a valid URL.';
      if (draft.recruiterEmail && !EMAIL_RE.test(draft.recruiterEmail.trim())) e.recruiterEmail = 'Enter a valid email address.';
    } else if (type === 'opportunity') {
      if (!draft.name?.trim()) e.name = 'Opportunity name is required.';
      if (!draft.organization?.trim()) e.organization = 'Organization is required.';
      if (draft.url && !isValidUrl(draft.url)) e.url = 'Enter a valid URL.';
    } else if (type === 'company') {
      if (!draft.name?.trim()) e.name = 'Company name is required.';
      if (draft.website && !isValidUrl(draft.website)) e.website = 'Enter a valid URL.';
      if (draft.careersUrl && !isValidUrl(draft.careersUrl)) e.careersUrl = 'Enter a valid URL.';
    } else if (type === 'learning') {
      if (!draft.title?.trim()) e.title = 'Learning topic/title is required.';
      if (draft.url && !isValidUrl(draft.url)) e.url = 'Enter a valid URL.';
      const prog = Number(draft.progress);
      if (Number.isNaN(prog) || prog < 0 || prog > 100) e.progress = 'Progress must be between 0 and 100.';
    } else if (type === 'skill') {
      if (!draft.name?.trim()) e.name = 'Skill name is required.';
    } else if (type === 'idea') {
      if (!draft.title?.trim()) e.title = 'Idea title is required.';
    }
    setErrors(e);
    if (Object.keys(e).length > 0) {
      // Jump back to general tab if error is on a general field
      setTab('general');
      return false;
    }
    return true;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!liveRecord?._id) return;
    if (!validate()) return;

    setSaving(true);
    setSubmitError('');
    try {
      const recordId = liveRecord._id;
      if (type === 'project') {
        const technologies = (draft.techStackText || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        const tags = (draft.tagsText || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        await updateProject(recordId, {
          name: draft.name.trim(),
          shortDescription: draft.shortDescription.trim(),
          category: draft.category,
          type: draft.category,
          status: draft.status,
          priority: draft.priority,
          progress: Math.max(0, Math.min(100, Number(draft.progress) || 0)),
          technologies,
          tags,
          startDate: draft.startDate,
          deadline: draft.deadline,
          endDate: draft.endDate,
          year: draft.startDate ? new Date(draft.startDate).getFullYear() : liveRecord.year,
          goals: draft.goals,
          notes: draft.notes,
          githubUrl: ensureUrlProtocol(draft.githubUrl.trim()),
          liveUrl: ensureUrlProtocol(draft.liveUrl.trim()),
          demoUrl: ensureUrlProtocol(draft.demoUrl.trim()),
          documentationUrl: ensureUrlProtocol(draft.documentationUrl.trim()),
          figmaUrl: ensureUrlProtocol(draft.figmaUrl.trim()),
          problem: draft.problem,
          solution: draft.solution,
          abandonmentReason: draft.abandonmentReason,
          outcome: draft.finalOutcome,
          lessonsLearned: draft.learned,
          docs: {
            originalIdea: draft.originalIdea,
            finalOutcome: draft.finalOutcome,
            learned: draft.learned,
            futureResurrection: draft.futureResurrection,
          },
        });
      } else if (type === 'job') {
        const linked = companies.find((c) => c._id === draft.companyId);
        await updateJob(recordId, {
          companyId: linked ? linked._id : draft.companyId || '',
          company: linked ? linked.name : draft.company.trim(),
          title: draft.title.trim(),
          description: draft.description,
          status: draft.status,
          workMode: draft.workMode,
          roleCategory: draft.roleCategory,
          priority: draft.priority,
          salaryRange: draft.salaryRange.trim(),
          location: draft.location.trim(),
          applicationOpens: draft.applicationOpens,
          deadline: draft.deadline,
          dateApplied: draft.dateApplied,
          recruiterName: draft.recruiterName.trim(),
          recruiterEmail: draft.recruiterEmail.trim(),
          recruiterNotes: draft.recruiterNotes,
          postingUrl: ensureUrlProtocol(draft.postingUrl.trim()),
          companyWebsite: ensureUrlProtocol(draft.companyWebsite.trim()),
          source: draft.source.trim(),
          resumeVersion: draft.resumeVersion.trim(),
          outcome: draft.outcome,
          personalNotes: draft.personalNotes,
          researchNotes: draft.personalNotes,
        });
      } else if (type === 'opportunity') {
        await updateOpportunity(recordId, {
          name: draft.name.trim(),
          organization: draft.organization.trim(),
          category: draft.category,
          status: draft.status,
          priority: draft.priority,
          workMode: draft.workMode,
          location: draft.location.trim(),
          reward: draft.reward.trim(),
          commitment: draft.commitment.trim(),
          description: draft.description,
          eligibility: draft.eligibility,
          openingDate: draft.openingDate,
          deadline: draft.deadline,
          importantDates: draft.importantDates,
          url: ensureUrlProtocol(draft.url.trim()),
          notes: draft.notes,
          prep: {
            notes: draft.notes,
          },
        });
      } else if (type === 'company') {
        const targetRoles = (draft.targetRolesText || '')
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean);
        await updateCompany(recordId, {
          name: draft.name.trim(),
          industry: draft.industry.trim(),
          priority: draft.priority,
          description: draft.description,
          location: draft.location.trim(),
          website: ensureUrlProtocol(draft.website.trim()),
          careersUrl: ensureUrlProtocol(draft.careersUrl.trim()),
          graduationEligibility: draft.graduationEligibility.trim(),
          hiringCycle: draft.hiringCycle.trim(),
          applicationOpens: draft.applicationOpens.trim(),
          targetRoles,
          dreamCompany: Boolean(draft.dreamCompany),
          eligibleNow: Boolean(draft.eligibleNow),
          watchlist2027: Boolean(draft.watchlist2027),
          remoteIndia: Boolean(draft.remoteIndia),
          researchNotes: draft.researchNotes,
        });
      } else if (type === 'learning') {
        await updateLearningLog(recordId, {
          title: draft.title.trim(),
          type: draft.type,
          status: draft.status,
          priority: draft.priority,
          progress: Math.max(0, Math.min(100, Number(draft.progress) || 0)),
          date: draft.date,
          url: ensureUrlProtocol(draft.url.trim()),
          associatedProjectId: draft.associatedProjectId,
          associatedSkill: draft.associatedSkill.trim(),
          skills: draft.skills || [],
          summary: draft.summary,
          takeaways: draft.takeaways,
          notes: draft.notes,
          resources: draft.resources || [],
        });
      } else if (type === 'skill') {
        await updateSkill(recordId, {
          name: draft.name.trim(),
          category: draft.category.trim() || 'General',
          proficiency: draft.proficiency,
          priority: draft.priority,
          notes: draft.notes,
          resources: draft.resources || [],
        });
      } else if (type === 'idea') {
        const potentialStack = (draft.potentialStackText || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        await updateIdea(recordId, {
          title: draft.title.trim(),
          status: draft.status,
          priority: draft.priority,
          description: draft.description,
          problem: draft.problem,
          initialSolution: draft.initialSolution,
          potentialStack,
          notes: draft.notes,
        });
      }

      pushToast(`${TYPE_META[type]?.label || 'Record'} updated`, 'success');
      closeEdit();
    } catch (err) {
      setSubmitError(err?.message || 'Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!open || !liveRecord) return null;

  const meta = TYPE_META[type] || { label: 'Record', tone: 'lavender', icon: IconEdit };
  const toneClass = getToneClass(meta.tone);
  const tabsForType =
    type === 'project'
      ? [
          { id: 'general', label: 'Details & Progress' },
          { id: 'links', label: 'Links & Notes' },
          { id: 'graveyard', label: 'Concept & Archive' },
        ]
      : type === 'job'
      ? [
          { id: 'general', label: 'Role & Status' },
          { id: 'recruiter', label: 'Recruiter & Links' },
          { id: 'notes', label: 'Notes & Outcome' },
        ]
      : type === 'learning'
      ? [
          { id: 'general', label: 'Details & Progress' },
          { id: 'resources', label: 'Resources & Links' },
        ]
      : [];

  return (
    <Modal
      open={open}
      onRequestClose={handleRequestClose}
      title={`Edit ${meta.label}`}
      subtitle={`Updating "${liveRecord.name || liveRecord.title || 'record'}"${isDirty ? ' · Unsaved changes' : ''}`}
      icon={meta.icon}
      tone={meta.tone}
      size={type === 'skill' ? 'md' : 'lg'}
    >
      <form onSubmit={handleSave} className={`${toneClass} space-y-4`}>
        {tabsForType.length > 0 && (
          <div className="flex items-center gap-1 border-b border-[var(--border-default)] overflow-x-auto no-scrollbar">
            {tabsForType.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-2 text-[12.5px] whitespace-nowrap border-b-2 -mb-px rounded-t-[7px] transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'border-[var(--tone-dot)] bg-[var(--tone-soft)] text-[var(--ink-primary)] font-semibold'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)]/60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {submitError && (
          <div className="px-3 py-2 rounded-[7px] border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[12.5px] text-[var(--danger-ink)]">
            {submitError}
          </div>
        )}

        {/* ===== PROJECT ===== */}
        {type === 'project' && tab === 'general' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Project Name *" error={errors.name} span2>
              <input type="text" value={draft.name || ''} onChange={(e) => setField('name', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <Field label="Description" span2>
              <textarea rows={2} value={draft.shortDescription || ''} onChange={(e) => setField('shortDescription', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Category">
              <select value={draft.category || 'Product'} onChange={(e) => setField('category', e.target.value)} className="nb-input">
                {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={draft.status || 'In Development'} onChange={(e) => setField('status', e.target.value)} className="nb-input">
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label={`Progress (${draft.progress ?? 0}%)`} error={errors.progress}>
              <div className="flex items-center gap-2.5 h-[36px]">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.progress ?? 0}
                  onChange={(e) => setField('progress', Number(e.target.value))}
                  className="flex-1 accent-[#8668B3]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.progress ?? 0}
                  onChange={(e) => setField('progress', Number(e.target.value))}
                  className="nb-input w-16 text-center font-mono text-xs"
                />
              </div>
            </Field>
            <Field label="Start Date">
              <input type="date" value={draft.startDate || ''} onChange={(e) => setField('startDate', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Deadline">
              <input type="date" value={draft.deadline || ''} onChange={(e) => setField('deadline', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Completion / Archive Date">
              <input type="date" value={draft.endDate || ''} onChange={(e) => setField('endDate', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Tags (comma separated)">
              <input type="text" value={draft.tagsText || ''} onChange={(e) => setField('tagsText', e.target.value)} placeholder="saas, ai, open-source" className="nb-input" />
            </Field>
            <Field label="Tech Stack (comma separated)" span2>
              <input type="text" value={draft.techStackText || ''} onChange={(e) => setField('techStackText', e.target.value)} placeholder="React, Node.js, MongoDB, Tailwind" className="nb-input" />
            </Field>
          </div>
        )}

        {type === 'project' && tab === 'links' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Goals" span2>
              <textarea rows={3} value={draft.goals || ''} onChange={(e) => setField('goals', e.target.value)} placeholder="Key milestones, target outcomes..." className="nb-input" />
            </Field>
            <Field label="Notes" span2>
              <textarea rows={3} value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} placeholder="Working notes, context, reminders..." className="nb-input" />
            </Field>
            <Field label="GitHub URL" error={errors.githubUrl}>
              <input type="text" value={draft.githubUrl || ''} onChange={(e) => setField('githubUrl', e.target.value)} placeholder="https://github.com/..." className="nb-input" />
            </Field>
            <Field label="Live URL" error={errors.liveUrl}>
              <input type="text" value={draft.liveUrl || ''} onChange={(e) => setField('liveUrl', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Demo URL" error={errors.demoUrl}>
              <input type="text" value={draft.demoUrl || ''} onChange={(e) => setField('demoUrl', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Documentation URL" error={errors.documentationUrl}>
              <input type="text" value={draft.documentationUrl || ''} onChange={(e) => setField('documentationUrl', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Design / Figma URL" error={errors.figmaUrl} span2>
              <input type="text" value={draft.figmaUrl || ''} onChange={(e) => setField('figmaUrl', e.target.value)} placeholder="https://figma.com/..." className="nb-input" />
            </Field>
          </div>
        )}

        {type === 'project' && tab === 'graveyard' && (
          <div className="space-y-3.5 animate-fade-in">
            <Field label="Original Concept">
              <textarea rows={2} value={draft.originalIdea || ''} onChange={(e) => setField('originalIdea', e.target.value)} className="nb-input" />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Field label="Problem Statement">
                <textarea rows={2} value={draft.problem || ''} onChange={(e) => setField('problem', e.target.value)} className="nb-input" />
              </Field>
              <Field label="Proposed Solution">
                <textarea rows={2} value={draft.solution || ''} onChange={(e) => setField('solution', e.target.value)} className="nb-input" />
              </Field>
            </div>
            <Field label="Reason for Abandonment">
              <textarea rows={2} value={draft.abandonmentReason || ''} onChange={(e) => setField('abandonmentReason', e.target.value)} placeholder="Why was this paused or archived?" className="nb-input" />
            </Field>
            <Field label="Final Outcome">
              <textarea rows={2} value={draft.finalOutcome || ''} onChange={(e) => setField('finalOutcome', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Lessons Learned">
              <textarea rows={2} value={draft.learned || ''} onChange={(e) => setField('learned', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Revival Potential">
              <textarea rows={2} value={draft.futureResurrection || ''} onChange={(e) => setField('futureResurrection', e.target.value)} placeholder="What would make this worth revisiting?" className="nb-input" />
            </Field>
          </div>
        )}

        {/* ===== JOB ===== */}
        {type === 'job' && tab === 'general' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Job Title *" error={errors.title} span2>
              <input type="text" value={draft.title || ''} onChange={(e) => setField('title', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <Field label="Linked Company">
              <select value={draft.companyId || ''} onChange={(e) => {
                const c = companies.find((x) => x._id === e.target.value);
                setDraft((prev) => ({ ...prev, companyId: e.target.value, company: c ? c.name : prev.company }));
                setErrors((prev) => ({ ...prev, company: '' }));
              }} className="nb-input">
                <option value="">— Unlinked / Manual —</option>
                {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Company Name *" error={errors.company}>
              <input type="text" value={draft.company || ''} onChange={(e) => setField('company', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Application Status">
              <select value={draft.status || 'Tracking'} onChange={(e) => setField('status', e.target.value)} className="nb-input">
                {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Job Type / Work Mode">
              <select value={draft.workMode || 'Remote'} onChange={(e) => setField('workMode', e.target.value)} className="nb-input">
                {JOB_WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Role Category">
              <select value={draft.roleCategory || 'Full-Stack'} onChange={(e) => setField('roleCategory', e.target.value)} className="nb-input">
                {JOB_ROLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Salary / Stipend">
              <input type="text" value={draft.salaryRange || ''} onChange={(e) => setField('salaryRange', e.target.value)} placeholder="e.g., $120k – $150k" className="nb-input" />
            </Field>
            <Field label="Location">
              <input type="text" value={draft.location || ''} onChange={(e) => setField('location', e.target.value)} placeholder="Global / Bengaluru" className="nb-input" />
            </Field>
            <Field label="Application Deadline">
              <input type="date" value={draft.deadline || ''} onChange={(e) => setField('deadline', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Date Applied">
              <input type="date" value={draft.dateApplied || ''} onChange={(e) => setField('dateApplied', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Job Description" span2>
              <textarea rows={3} value={draft.description || ''} onChange={(e) => setField('description', e.target.value)} className="nb-input" />
            </Field>
          </div>
        )}

        {type === 'job' && tab === 'recruiter' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Recruiter Name">
              <input type="text" value={draft.recruiterName || ''} onChange={(e) => setField('recruiterName', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Recruiter Email" error={errors.recruiterEmail}>
              <input type="email" value={draft.recruiterEmail || ''} onChange={(e) => setField('recruiterEmail', e.target.value)} placeholder="recruiter@company.com" className="nb-input" />
            </Field>
            <Field label="Recruiter Notes" span2>
              <textarea rows={2} value={draft.recruiterNotes || ''} onChange={(e) => setField('recruiterNotes', e.target.value)} placeholder="Conversation summary, referrals, follow-up window..." className="nb-input" />
            </Field>
            <Field label="Job Posting URL" error={errors.postingUrl}>
              <input type="text" value={draft.postingUrl || ''} onChange={(e) => setField('postingUrl', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Company Website" error={errors.companyWebsite}>
              <input type="text" value={draft.companyWebsite || ''} onChange={(e) => setField('companyWebsite', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Source">
              <input type="text" value={draft.source || ''} onChange={(e) => setField('source', e.target.value)} placeholder="Referral, LinkedIn, Careers page" className="nb-input" />
            </Field>
            <Field label="Resume Version">
              <input type="text" value={draft.resumeVersion || ''} onChange={(e) => setField('resumeVersion', e.target.value)} placeholder="Resume_v4.pdf" className="nb-input" />
            </Field>
          </div>
        )}

        {type === 'job' && tab === 'notes' && (
          <div className="space-y-3.5 animate-fade-in">
            <Field label="Application Opens">
              <input type="date" value={draft.applicationOpens || ''} onChange={(e) => setField('applicationOpens', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Final Outcome">
              <input type="text" value={draft.outcome || ''} onChange={(e) => setField('outcome', e.target.value)} placeholder="Pending / Offer / Feedback summary" className="nb-input" />
            </Field>
            <Field label="Personal Notes">
              <textarea rows={5} value={draft.personalNotes || ''} onChange={(e) => setField('personalNotes', e.target.value)} placeholder="Role takeaways, preparation thoughts, follow-up reminders..." className="nb-input" />
            </Field>
          </div>
        )}

        {/* ===== OPPORTUNITY ===== */}
        {type === 'opportunity' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Opportunity Name *" error={errors.name} span2>
              <input type="text" value={draft.name || ''} onChange={(e) => setField('name', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <Field label="Organization *" error={errors.organization}>
              <input type="text" value={draft.organization || ''} onChange={(e) => setField('organization', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Category">
              <select value={draft.category || 'Hackathon'} onChange={(e) => setField('category', e.target.value)} className="nb-input">
                {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={draft.status || 'Discovered'} onChange={(e) => setField('status', e.target.value)} className="nb-input">
                {OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Format">
              <select value={draft.workMode || 'Remote'} onChange={(e) => setField('workMode', e.target.value)} className="nb-input">
                {OPPORTUNITY_WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Reward / Funding">
              <input type="text" value={draft.reward || ''} onChange={(e) => setField('reward', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Opening Date">
              <input type="date" value={draft.openingDate || ''} onChange={(e) => setField('openingDate', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Application Deadline">
              <input type="date" value={draft.deadline || ''} onChange={(e) => setField('deadline', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Official URL" error={errors.url} span2>
              <input type="text" value={draft.url || ''} onChange={(e) => setField('url', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Eligibility" span2>
              <input type="text" value={draft.eligibility || ''} onChange={(e) => setField('eligibility', e.target.value)} placeholder="Students, graduates, regions..." className="nb-input" />
            </Field>
            <Field label="Important Dates" span2>
              <input type="text" value={draft.importantDates || ''} onChange={(e) => setField('importantDates', e.target.value)} placeholder="Results, interviews, demo day..." className="nb-input" />
            </Field>
            <Field label="Description" span2>
              <textarea rows={2} value={draft.description || ''} onChange={(e) => setField('description', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Notes" span2>
              <textarea rows={3} value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} className="nb-input" />
            </Field>
          </div>
        )}

        {/* ===== COMPANY ===== */}
        {type === 'company' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Company Name *" error={errors.name} span2>
              <input type="text" value={draft.name || ''} onChange={(e) => setField('name', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <Field label="Industry">
              <input type="text" value={draft.industry || ''} onChange={(e) => setField('industry', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Priority">
              <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Location">
              <input type="text" value={draft.location || ''} onChange={(e) => setField('location', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Graduation Eligibility">
              <input type="text" value={draft.graduationEligibility || ''} onChange={(e) => setField('graduationEligibility', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Website URL" error={errors.website}>
              <input type="text" value={draft.website || ''} onChange={(e) => setField('website', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Careers URL" error={errors.careersUrl}>
              <input type="text" value={draft.careersUrl || ''} onChange={(e) => setField('careersUrl', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>
            <Field label="Hiring Cycle">
              <input type="text" value={draft.hiringCycle || ''} onChange={(e) => setField('hiringCycle', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Target Roles (comma separated)">
              <input type="text" value={draft.targetRolesText || ''} onChange={(e) => setField('targetRolesText', e.target.value)} className="nb-input" />
            </Field>
            <div className="sm:col-span-2 flex flex-wrap gap-4 text-[12.5px] text-[var(--ink-secondary)] pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={Boolean(draft.dreamCompany)} onChange={(e) => setField('dreamCompany', e.target.checked)} className="accent-[#5C87AF]" /> Dream Company</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={Boolean(draft.eligibleNow)} onChange={(e) => setField('eligibleNow', e.target.checked)} className="accent-[#5C87AF]" /> Eligible Now</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={Boolean(draft.watchlist2027)} onChange={(e) => setField('watchlist2027', e.target.checked)} className="accent-[#5C87AF]" /> 2027 Watchlist</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={Boolean(draft.remoteIndia)} onChange={(e) => setField('remoteIndia', e.target.checked)} className="accent-[#5C87AF]" /> Remote India</label>
            </div>
            <Field label="Description" span2>
              <textarea rows={2} value={draft.description || ''} onChange={(e) => setField('description', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Research Notes" span2>
              <textarea rows={3} value={draft.researchNotes || ''} onChange={(e) => setField('researchNotes', e.target.value)} className="nb-input" />
            </Field>
          </div>
        )}

        {/* ===== LEARNING LOG ===== */}
        {type === 'learning' && tab === 'general' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Learning Topic / Title *" error={errors.title} span2>
              <input type="text" value={draft.title || ''} onChange={(e) => setField('title', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <Field label="Type">
              <select value={draft.type || 'Note'} onChange={(e) => setField('type', e.target.value)} className="nb-input">
                {LEARNING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Completion Status">
              <select value={draft.status || 'In Progress'} onChange={(e) => setField('status', e.target.value)} className="nb-input">
                <option value="Queued">Queued</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </Field>
            <Field label="Priority">
              <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label={`Progress (${draft.progress ?? 0}%)`} error={errors.progress}>
              <div className="flex items-center gap-2.5 h-[36px]">
                <input type="range" min={0} max={100} value={draft.progress ?? 0} onChange={(e) => setField('progress', Number(e.target.value))} className="flex-1 accent-[#8668B3]" />
                <input type="number" min={0} max={100} value={draft.progress ?? 0} onChange={(e) => setField('progress', Number(e.target.value))} className="nb-input w-16 text-center font-mono text-xs" />
              </div>
            </Field>
            <Field label="Date">
              <input type="date" value={draft.date || ''} onChange={(e) => setField('date', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Associated Project">
              <select value={draft.associatedProjectId || ''} onChange={(e) => setField('associatedProjectId', e.target.value)} className="nb-input">
                <option value="">— None —</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Associated Skill" span2>
              <input type="text" value={draft.associatedSkill || ''} onChange={(e) => setField('associatedSkill', e.target.value)} list="edit-skill-options" placeholder="e.g., System Design, React" className="nb-input" />
              <datalist id="edit-skill-options">
                {skills.map((s) => <option key={s._id} value={s.name} />)}
              </datalist>
            </Field>
            <Field label="Description / Summary" span2>
              <textarea rows={2} value={draft.summary || ''} onChange={(e) => setField('summary', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Key Takeaways" span2>
              <textarea rows={2} value={draft.takeaways || ''} onChange={(e) => setField('takeaways', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Notes" span2>
              <textarea rows={2} value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} className="nb-input" />
            </Field>
          </div>
        )}

        {type === 'learning' && tab === 'resources' && (
          <div className="space-y-4 animate-fade-in">
            <Field label="Primary URL" error={errors.url}>
              <input type="text" value={draft.url || ''} onChange={(e) => setField('url', e.target.value)} placeholder="https://..." className="nb-input" />
            </Field>

            <SkillPicker label="Linked Skills" selected={draft.skills || []} onChange={(next) => setField('skills', next)} compact />

            <ResourceListEditor
              resources={draft.resources || []}
              newTitle={newResTitle}
              newUrl={newResUrl}
              newType={newResType}
              error={errors.resourceUrl}
              onChangeTitle={setNewResTitle}
              onChangeUrl={setNewResUrl}
              onChangeType={setNewResType}
              onAdd={addResource}
              onRemove={removeResource}
            />
          </div>
        )}

        {/* ===== SKILL ===== */}
        {type === 'skill' && (
          <div className="space-y-3.5 animate-fade-in">
            <Field label="Skill Name *" error={errors.name}>
              <input type="text" value={draft.name || ''} onChange={(e) => setField('name', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Category">
                <select value={draft.category || 'General'} onChange={(e) => setField('category', e.target.value)} className="nb-input">
                  {skillCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                  <option value="General">General</option>
                </select>
              </Field>
              <Field label="Proficiency">
                <select value={draft.proficiency || 'Learning'} onChange={(e) => setField('proficiency', e.target.value)} className="nb-input">
                  {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Priority">
                <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Notes">
              <textarea rows={3} value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} className="nb-input" />
            </Field>
            <ResourceListEditor
              resources={draft.resources || []}
              newTitle={newResTitle}
              newUrl={newResUrl}
              newType={newResType}
              error={errors.resourceUrl}
              onChangeTitle={setNewResTitle}
              onChangeUrl={setNewResUrl}
              onChangeType={setNewResType}
              onAdd={addResource}
              onRemove={removeResource}
            />
          </div>
        )}

        {/* ===== IDEA ===== */}
        {type === 'idea' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-fade-in">
            <Field label="Idea Name *" error={errors.title} span2>
              <input type="text" value={draft.title || ''} onChange={(e) => setField('title', e.target.value)} className="nb-input" autoFocus />
            </Field>
            <Field label="Status">
              <input type="text" value={draft.status || ''} onChange={(e) => setField('status', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Priority">
              <select value={draft.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)} className="nb-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Description" span2>
              <textarea rows={2} value={draft.description || ''} onChange={(e) => setField('description', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Problem Statement" span2>
              <textarea rows={2} value={draft.problem || ''} onChange={(e) => setField('problem', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Proposed Solution" span2>
              <textarea rows={2} value={draft.initialSolution || ''} onChange={(e) => setField('initialSolution', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Tech Stack (comma separated)" span2>
              <input type="text" value={draft.potentialStackText || ''} onChange={(e) => setField('potentialStackText', e.target.value)} className="nb-input" />
            </Field>
            <Field label="Notes" span2>
              <textarea rows={2} value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} className="nb-input" />
            </Field>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-default)]">
          <div className="text-[12px] text-[var(--ink-faint)]">
            {isDirty ? 'Unsaved changes' : 'All changes saved'}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleRequestClose} disabled={saving} className="nb-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving || !isDirty} className="nb-btn-butter">
              <IconCheck className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, error, span2 = false, children }) {
  return (
    <div className={span2 ? 'sm:col-span-2' : ''}>
      <label className="nb-label">{label}</label>
      {children}
      {error && <p className="text-[11.5px] text-[var(--danger-ink)] mt-1">{error}</p>}
    </div>
  );
}

function ResourceListEditor({
  resources,
  newTitle,
  newUrl,
  newType,
  error,
  onChangeTitle,
  onChangeUrl,
  onChangeType,
  onAdd,
  onRemove,
}) {
  return (
    <div className="space-y-2 pt-2 border-t border-[var(--border-light)]">
      <div className="nb-label mb-1">Resources</div>
      {resources.length > 0 && (
        <div className="space-y-1.5">
          {resources.map((r) => (
            <div key={r.id || r.title} className="flex items-center justify-between gap-2 px-3 py-2 rounded-[7px] bg-[var(--bg-surface-alt)] text-[12.5px]">
              <div className="min-w-0 flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[var(--border-default)] font-mono text-[10px] text-[var(--ink-secondary)] shrink-0">
                  {r.type}
                </span>
                <span className="font-medium text-[var(--ink-primary)] truncate">{r.title}</span>
                {r.url && <span className="text-[var(--ink-faint)] truncate hidden sm:inline">{r.url}</span>}
              </div>
              <button
                type="button"
                onClick={() => onRemove(r.id)}
                className="text-[var(--ink-faint)] hover:text-[var(--danger-ink)] cursor-pointer shrink-0"
                aria-label="Remove resource"
              >
                <IconTrash className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Resource title..."
          className="nb-input flex-1 min-w-[140px]"
        />
        <select value={newType} onChange={(e) => onChangeType(e.target.value)} className="nb-input w-24">
          {RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input
          type="text"
          value={newUrl}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder="https://..."
          className="nb-input flex-1 min-w-[160px]"
        />
        <button type="button" onClick={onAdd} className="nb-btn-secondary">
          <IconPlus className="w-3.5 h-3.5" /> Add
        </button>
      </div>
      {error && <p className="text-[11.5px] text-[var(--danger-ink)]">{error}</p>}
    </div>
  );
}
