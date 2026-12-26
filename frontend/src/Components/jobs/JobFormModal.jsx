import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import SkillPicker from '../ui/SkillPicker';
import CollapsibleSection from '../ui/CollapsibleSection';
import { useArchive } from '../../data/archiveStore';
import {
  JOB_STATUSES,
  JOB_WORK_MODES,
  isValidUrl,
  ensureUrlProtocol,
} from '../../types/constants';

export default function JobFormModal({ open, onClose, initialJob, onSave }) {
  const { projects, skills } = useArchive();
  const isEdit = Boolean(initialJob?._id);

  const [form, setForm] = useState({
    company: '',
    title: '',
    description: '',
    postingUrl: '',
    companyWebsite: '',
    location: '',
    workMode: 'Remote',
    salaryRange: '',
    deadline: '',
    dateApplied: '',
    source: '',
    status: 'Discovered',
    tagsText: '',
    whyCompany: '',
    whyRole: '',
    requiredSkills: [],
    matchingSkills: [],
    missingSkills: [],
    reviseTopics: '',
    resumeVersion: '',
    relevantProjectIds: [],
    interviewNotes: '',
    recruiterQuestions: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initialJob) {
      setForm({
        company: initialJob.company || '',
        title: initialJob.title || '',
        description: initialJob.description || '',
        postingUrl: initialJob.postingUrl || '',
        companyWebsite: initialJob.companyWebsite || '',
        location: initialJob.location || '',
        workMode: initialJob.workMode || 'Remote',
        salaryRange: initialJob.salaryRange || '',
        deadline: initialJob.deadline || '',
        dateApplied: initialJob.dateApplied || '',
        source: initialJob.source || '',
        status: initialJob.status || 'Discovered',
        tagsText: (initialJob.tags || []).join(', '),
        whyCompany: initialJob.prep?.whyCompany || '',
        whyRole: initialJob.prep?.whyRole || '',
        requiredSkills: initialJob.prep?.requiredSkills || [],
        matchingSkills: initialJob.prep?.matchingSkills || [],
        missingSkills: initialJob.prep?.missingSkills || [],
        reviseTopics: initialJob.prep?.reviseTopics || '',
        resumeVersion: initialJob.prep?.resumeVersion || '',
        relevantProjectIds: initialJob.prep?.relevantProjectIds || [],
        interviewNotes: initialJob.prep?.interviewNotes || '',
        recruiterQuestions: initialJob.prep?.recruiterQuestions || '',
      });
    } else {
      setForm({
        company: '',
        title: '',
        description: '',
        postingUrl: '',
        companyWebsite: '',
        location: '',
        workMode: 'Remote',
        salaryRange: '',
        deadline: '',
        dateApplied: '',
        source: '',
        status: 'Discovered',
        tagsText: '',
        whyCompany: '',
        whyRole: '',
        requiredSkills: [],
        matchingSkills: [],
        missingSkills: [],
        reviseTopics: '',
        resumeVersion: '',
        relevantProjectIds: [],
        interviewNotes: '',
        recruiterQuestions: '',
      });
    }
    setErrors({});
  }, [open, initialJob]);

  // Auto-classify required skills into matching vs missing based on Toolbox proficiency
  const handleRequiredChange = (nextRequired) => {
    const ownedStrong = new Set(
      skills
        .filter((s) => ['Intermediate', 'Strong', 'Practicing'].includes(s.proficiency))
        .map((s) => s.name.toLowerCase())
    );
    const matching = nextRequired.filter((n) => ownedStrong.has(n.toLowerCase()));
    const missing = nextRequired.filter((n) => !ownedStrong.has(n.toLowerCase()));
    setForm((prev) => ({
      ...prev,
      requiredSkills: nextRequired,
      matchingSkills: matching,
      missingSkills: missing,
    }));
  };

  const toggleProject = (id) => {
    setForm((prev) => ({
      ...prev,
      relevantProjectIds: prev.relevantProjectIds.includes(id)
        ? prev.relevantProjectIds.filter((x) => x !== id)
        : [...prev.relevantProjectIds, id],
    }));
  };

  const validate = () => {
    const e = {};
    if (!form.company.trim()) e.company = 'Company name is required.';
    if (!form.title.trim()) e.title = 'Position/title is required.';
    if (form.postingUrl && !isValidUrl(form.postingUrl)) e.postingUrl = 'Enter a valid URL.';
    if (form.companyWebsite && !isValidUrl(form.companyWebsite)) e.companyWebsite = 'Enter a valid URL.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    await onSave({
      company: form.company.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      postingUrl: ensureUrlProtocol(form.postingUrl.trim()),
      companyWebsite: ensureUrlProtocol(form.companyWebsite.trim()),
      location: form.location.trim(),
      workMode: form.workMode,
      salaryRange: form.salaryRange.trim(),
      deadline: form.deadline,
      dateApplied: form.dateApplied,
      source: form.source.trim(),
      status: form.status,
      tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      prep: {
        whyCompany: form.whyCompany,
        whyRole: form.whyRole,
        requiredSkills: form.requiredSkills,
        matchingSkills: form.matchingSkills,
        missingSkills: form.missingSkills,
        reviseTopics: form.reviseTopics,
        resumeVersion: form.resumeVersion,
        relevantProjectIds: form.relevantProjectIds,
        interviewNotes: form.interviewNotes,
        recruiterQuestions: form.recruiterQuestions,
      },
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Dossier: ${initialJob.company}` : 'New Job Dossier'}
      subtitle="Track the application, map required skills against your Toolbox, and log prep notes."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="archive-label">Company *</label>
            <input
              type="text"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="e.g., Linear"
              className="archive-input"
              autoFocus
            />
            {errors.company && <p className="text-[11px] text-[#e08b97] mt-1">{errors.company}</p>}
          </div>

          <div>
            <label className="archive-label">Position / Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Full-Stack Engineer"
              className="archive-input"
            />
            {errors.title && <p className="text-[11px] text-[#e08b97] mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className="archive-label">Pipeline Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="archive-input"
            >
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="archive-label">Work Mode</label>
            <select
              value={form.workMode}
              onChange={(e) => setForm({ ...form, workMode: e.target.value })}
              className="archive-input"
            >
              {JOB_WORK_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="archive-label">Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Global / Bengaluru"
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Salary / Stipend Range</label>
            <input
              type="text"
              value={form.salaryRange}
              onChange={(e) => setForm({ ...form, salaryRange: e.target.value })}
              placeholder="e.g., $120k – $150k"
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Application Deadline</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Date Applied</label>
            <input
              type="date"
              value={form.dateApplied}
              onChange={(e) => setForm({ ...form, dateApplied: e.target.value })}
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Job Posting URL</label>
            <input
              type="text"
              value={form.postingUrl}
              onChange={(e) => setForm({ ...form, postingUrl: e.target.value })}
              placeholder="https://..."
              className="archive-input"
            />
            {errors.postingUrl && <p className="text-[11px] text-[#e08b97] mt-1">{errors.postingUrl}</p>}
          </div>

          <div>
            <label className="archive-label">Company Website</label>
            <input
              type="text"
              value={form.companyWebsite}
              onChange={(e) => setForm({ ...form, companyWebsite: e.target.value })}
              placeholder="https://..."
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Source</label>
            <input
              type="text"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              placeholder="Referral, LinkedIn, HN..."
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Resume Version Used</label>
            <input
              type="text"
              value={form.resumeVersion}
              onChange={(e) => setForm({ ...form, resumeVersion: e.target.value })}
              placeholder="e.g., Resume_v4_Fullstack.pdf"
              className="archive-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="archive-label">Role Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Key responsibilities or summary..."
              className="archive-input"
            />
          </div>
        </div>

        {/* Skills mapping */}
        <div className="pt-4 border-t border-[#1d1d27] space-y-4">
          <SkillPicker
            label="Required Skills (auto-matched against your Toolbox)"
            accent="crimson"
            selected={form.requiredSkills}
            onChange={handleRequiredChange}
          />
          {form.requiredSkills.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded border border-[#223d31] bg-[#0e1713]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#84b59f] mb-1.5">
                  Matching ({form.matchingSkills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.matchingSkills.length ? form.matchingSkills.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-full bg-[#13261d] text-[#9ed1ba] text-[11px]">{s}</span>
                  )) : <span className="text-[#6a6a7c]">None yet</span>}
                </div>
              </div>
              <div className="p-3 rounded border border-[#452229] bg-[#1a0f12]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#df8491] mb-1.5">
                  Gaps / Missing ({form.missingSkills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.missingSkills.length ? form.missingSkills.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-full bg-[#291318] text-[#e89ea8] text-[11px]">{s}</span>
                  )) : <span className="text-[#6a6a7c]">Zero gaps!</span>}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Prep notes */}
        <CollapsibleSection title="Application Preparation Notes" subtitle="Why this company, why this role, topics to revise, interview notes">
          <div className="space-y-4 pt-2">
            <div>
              <label className="archive-label">Why this company?</label>
              <textarea rows={2} value={form.whyCompany} onChange={(e) => setForm({ ...form, whyCompany: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Why this role?</label>
              <textarea rows={2} value={form.whyRole} onChange={(e) => setForm({ ...form, whyRole: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Technologies to revise</label>
              <textarea rows={2} value={form.reviseTopics} onChange={(e) => setForm({ ...form, reviseTopics: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Interview preparation notes</label>
              <textarea rows={2} value={form.interviewNotes} onChange={(e) => setForm({ ...form, interviewNotes: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Questions to ask recruiters</label>
              <textarea rows={2} value={form.recruiterQuestions} onChange={(e) => setForm({ ...form, recruiterQuestions: e.target.value })} className="archive-input" />
            </div>
            {projects.length > 0 && (
              <div>
                <label className="archive-label">Relevant Portfolio Projects</label>
                <div className="flex flex-wrap gap-2">
                  {projects.map((p) => {
                    const active = form.relevantProjectIds.includes(p._id);
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => toggleProject(p._id)}
                        className={`px-3 py-1 rounded-full border text-xs cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#13221c] border-[#3d6e59] text-[#9ed1ba]'
                            : 'border-[#252532] bg-[#0e0e14] text-[#9696a8] hover:text-white'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </CollapsibleSection>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#1d1d27]">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded border border-[#2a2a38] text-xs font-mono uppercase tracking-wider text-[#a8a8b8] hover:text-white cursor-pointer">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 rounded bg-[#c45464] text-white text-xs font-mono uppercase tracking-wider font-semibold hover:bg-[#d66474] cursor-pointer">
            {isEdit ? 'Save Dossier' : 'Add to Archive'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
