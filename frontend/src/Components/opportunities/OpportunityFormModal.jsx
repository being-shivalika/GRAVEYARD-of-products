import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import SkillPicker from '../ui/SkillPicker';
import CollapsibleSection from '../ui/CollapsibleSection';
import { useArchive } from '../../data/archiveStore';
import {
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_WORK_MODES,
  isValidUrl,
  ensureUrlProtocol,
  makeClientId,
} from '../../types/constants';
import { IconPlus, IconX } from '../ui/Icons';

export default function OpportunityFormModal({ open, onClose, initialOpp, onSave }) {
  const { skills } = useArchive();
  const isEdit = Boolean(initialOpp?._id);

  const [form, setForm] = useState({
    name: '',
    organization: '',
    category: 'Hackathon',
    description: '',
    url: '',
    eligibility: '',
    location: 'Global',
    workMode: 'Remote',
    openingDate: '',
    deadline: '',
    commitment: '',
    reward: '',
    status: 'Discovered',
    whyWorthPursuing: '',
    eligibilityChecklist: [],
    requiredSkills: [],
    matchingSkills: [],
    missingSkills: [],
    roadmap: '',
    requiredDocuments: '',
    submissionRequirements: '',
    notes: '',
  });
  const [newCheckLabel, setNewCheckLabel] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initialOpp) {
      setForm({
        name: initialOpp.name || '',
        organization: initialOpp.organization || '',
        category: initialOpp.category || 'Hackathon',
        description: initialOpp.description || '',
        url: initialOpp.url || '',
        eligibility: initialOpp.eligibility || '',
        location: initialOpp.location || '',
        workMode: initialOpp.workMode || 'Remote',
        openingDate: initialOpp.openingDate || '',
        deadline: initialOpp.deadline || '',
        commitment: initialOpp.commitment || '',
        reward: initialOpp.reward || '',
        status: initialOpp.status || 'Discovered',
        whyWorthPursuing: initialOpp.prep?.whyWorthPursuing || '',
        eligibilityChecklist: initialOpp.prep?.eligibilityChecklist || [],
        requiredSkills: initialOpp.prep?.requiredSkills || [],
        matchingSkills: initialOpp.prep?.matchingSkills || [],
        missingSkills: initialOpp.prep?.missingSkills || [],
        roadmap: initialOpp.prep?.roadmap || '',
        requiredDocuments: initialOpp.prep?.requiredDocuments || '',
        submissionRequirements: initialOpp.prep?.submissionRequirements || '',
        notes: initialOpp.prep?.notes || '',
      });
    } else {
      setForm({
        name: '',
        organization: '',
        category: 'Hackathon',
        description: '',
        url: '',
        eligibility: '',
        location: 'Global',
        workMode: 'Remote',
        openingDate: '',
        deadline: '',
        commitment: '',
        reward: '',
        status: 'Discovered',
        whyWorthPursuing: '',
        eligibilityChecklist: [],
        requiredSkills: [],
        matchingSkills: [],
        missingSkills: [],
        roadmap: '',
        requiredDocuments: '',
        submissionRequirements: '',
        notes: '',
      });
    }
    setNewCheckLabel('');
    setErrors({});
  }, [open, initialOpp]);

  const handleRequiredChange = (nextRequired) => {
    const owned = new Set(
      skills
        .filter((s) => ['Intermediate', 'Strong', 'Practicing'].includes(s.proficiency))
        .map((s) => s.name.toLowerCase())
    );
    setForm((prev) => ({
      ...prev,
      requiredSkills: nextRequired,
      matchingSkills: nextRequired.filter((s) => owned.has(s.toLowerCase())),
      missingSkills: nextRequired.filter((s) => !owned.has(s.toLowerCase())),
    }));
  };

  const addChecklistItem = () => {
    const label = newCheckLabel.trim();
    if (!label) return;
    setForm((prev) => ({
      ...prev,
      eligibilityChecklist: [...prev.eligibilityChecklist, { id: makeClientId('ec'), label, met: false }],
    }));
    setNewCheckLabel('');
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Opportunity name is required.';
    if (!form.organization.trim()) e.organization = 'Organization is required.';
    if (form.url && !isValidUrl(form.url)) e.url = 'Enter a valid official URL.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onSave({
      name: form.name.trim(),
      organization: form.organization.trim(),
      category: form.category,
      description: form.description.trim(),
      url: ensureUrlProtocol(form.url.trim()),
      eligibility: form.eligibility.trim(),
      location: form.location.trim(),
      workMode: form.workMode,
      openingDate: form.openingDate,
      deadline: form.deadline,
      commitment: form.commitment.trim(),
      reward: form.reward.trim(),
      status: form.status,
      prep: {
        whyWorthPursuing: form.whyWorthPursuing,
        eligibilityChecklist: form.eligibilityChecklist,
        requiredSkills: form.requiredSkills,
        matchingSkills: form.matchingSkills,
        missingSkills: form.missingSkills,
        roadmap: form.roadmap,
        requiredDocuments: form.requiredDocuments,
        submissionRequirements: form.submissionRequirements,
        notes: form.notes,
      },
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit "${initialOpp.name}"` : 'New Opportunity Record'}
      subtitle="Track hackathons, fellowships, grants, research internships, and competitions."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="archive-label">Opportunity Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Google Summer of Code" className="archive-input" autoFocus />
            {errors.name && <p className="text-[11px] text-[#e08b97] mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="archive-label">Organization *</label>
            <input type="text" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} placeholder="e.g., Google Open Source" className="archive-input" />
            {errors.organization && <p className="text-[11px] text-[#e08b97] mt-1">{errors.organization}</p>}
          </div>

          <div>
            <label className="archive-label">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="archive-input">
              {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="archive-label">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="archive-input">
              {OPPORTUNITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="archive-label">Format</label>
            <select value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })} className="archive-input">
              {OPPORTUNITY_WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div>
            <label className="archive-label">Opening Date</label>
            <input type="date" value={form.openingDate} onChange={(e) => setForm({ ...form, openingDate: e.target.value })} className="archive-input" />
          </div>

          <div>
            <label className="archive-label">Submission Deadline</label>
            <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="archive-input" />
          </div>

          <div>
            <label className="archive-label">Location</label>
            <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="archive-input" />
          </div>

          <div>
            <label className="archive-label">Prize / Stipend / Funding</label>
            <input type="text" value={form.reward} onChange={(e) => setForm({ ...form, reward: e.target.value })} placeholder="e.g., $5,000 stipend" className="archive-input" />
          </div>

          <div>
            <label className="archive-label">Expected Commitment</label>
            <input type="text" value={form.commitment} onChange={(e) => setForm({ ...form, commitment: e.target.value })} placeholder="e.g., 48 hours / 10 weeks" className="archive-input" />
          </div>

          <div>
            <label className="archive-label">Official Application URL</label>
            <input type="text" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." className="archive-input" />
            {errors.url && <p className="text-[11px] text-[#e08b97] mt-1">{errors.url}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="archive-label">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="archive-input" />
          </div>

          <div className="sm:col-span-2">
            <label className="archive-label">Eligibility Requirements</label>
            <input type="text" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} className="archive-input" />
          </div>
        </div>

        <div className="pt-4 border-t border-[#1d1d27]">
          <SkillPicker
            label="Required Skills"
            accent="amber"
            selected={form.requiredSkills}
            onChange={handleRequiredChange}
          />
        </div>

        <CollapsibleSection title="Preparation & Eligibility Checklist" subtitle="Why pursue, checklist items, roadmap, required documents">
          <div className="space-y-4 pt-2">
            <div>
              <label className="archive-label">Why is this worth pursuing?</label>
              <textarea rows={2} value={form.whyWorthPursuing} onChange={(e) => setForm({ ...form, whyWorthPursuing: e.target.value })} className="archive-input" />
            </div>

            <div>
              <label className="archive-label">Eligibility Checklist</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newCheckLabel}
                  onChange={(e) => setNewCheckLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addChecklistItem();
                    }
                  }}
                  placeholder="Add checklist item..."
                  className="archive-input text-xs"
                />
                <button type="button" onClick={addChecklistItem} className="px-3 py-1.5 rounded border border-[#4a3a1f] bg-[#1f190e] text-[#e0bd7b] text-xs font-mono cursor-pointer">
                  <IconPlus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1.5">
                {form.eligibilityChecklist.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded border border-[#24201a] bg-[#110f0b] text-xs">
                    <span className="text-[#dcd4c6]">{item.label}</span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, eligibilityChecklist: form.eligibilityChecklist.filter((x) => x.id !== item.id) })}
                      className="text-[#7d7262] hover:text-[#e08b97] cursor-pointer"
                    >
                      <IconX className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="archive-label">Preparation Roadmap</label>
              <textarea rows={3} value={form.roadmap} onChange={(e) => setForm({ ...form, roadmap: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Required Documents</label>
              <textarea rows={2} value={form.requiredDocuments} onChange={(e) => setForm({ ...form, requiredDocuments: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Submission Requirements</label>
              <textarea rows={2} value={form.submissionRequirements} onChange={(e) => setForm({ ...form, submissionRequirements: e.target.value })} className="archive-input" />
            </div>
            <div>
              <label className="archive-label">Personal Notes</label>
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="archive-input" />
            </div>
          </div>
        </CollapsibleSection>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#1d1d27]">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded border border-[#2a2a38] text-xs font-mono uppercase text-[#a8a8b8] hover:text-white cursor-pointer">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 rounded bg-[#c99a4a] text-[#140e04] text-xs font-mono uppercase tracking-wider font-semibold hover:bg-[#dbae60] cursor-pointer">
            {isEdit ? 'Save Changes' : 'Track Opportunity'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
