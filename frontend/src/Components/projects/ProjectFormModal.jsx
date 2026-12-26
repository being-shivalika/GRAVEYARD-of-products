import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import SkillPicker from '../ui/SkillPicker';
import CollapsibleSection from '../ui/CollapsibleSection';
import {
  PROJECT_STATUSES,
  PROJECT_CATEGORIES,
  PROJECT_DOC_SECTIONS,
  isValidUrl,
  ensureUrlProtocol,
} from '../../types/constants';

const EMPTY_DOCS = Object.fromEntries(PROJECT_DOC_SECTIONS.map((s) => [s.key, '']));

export default function ProjectFormModal({ open, onClose, initialProject, onSave }) {
  const isEdit = Boolean(initialProject?._id);

  const [form, setForm] = useState({
    name: '',
    shortDescription: '',
    category: 'Product',
    status: 'In Development',
    startDate: '',
    endDate: '',
    githubUrl: '',
    liveUrl: '',
    coverImage: '',
    tagsText: '',
    skillLinks: [],
    docs: { ...EMPTY_DOCS },
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProject) {
      setForm({
        name: initialProject.name || '',
        shortDescription: initialProject.shortDescription || '',
        category: initialProject.category || initialProject.type || 'Product',
        status: initialProject.status || 'In Development',
        startDate: initialProject.startDate || '',
        endDate: initialProject.endDate || '',
        githubUrl: initialProject.githubUrl || '',
        liveUrl: initialProject.liveUrl || '',
        coverImage: initialProject.coverImage || '',
        tagsText: (initialProject.tags || []).join(', '),
        skillLinks: initialProject.skillLinks || [],
        docs: { ...EMPTY_DOCS, ...(initialProject.docs || {}) },
      });
    } else {
      setForm({
        name: '',
        shortDescription: '',
        category: 'Product',
        status: 'In Development',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        githubUrl: '',
        liveUrl: '',
        coverImage: '',
        tagsText: '',
        skillLinks: [],
        docs: { ...EMPTY_DOCS },
      });
    }
    setErrors({});
  }, [open, initialProject]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Project name is required.';
    if (!form.shortDescription.trim()) e.shortDescription = 'A short description is required.';
    if (form.githubUrl && !isValidUrl(form.githubUrl)) e.githubUrl = 'Enter a valid GitHub URL.';
    if (form.liveUrl && !isValidUrl(form.liveUrl)) e.liveUrl = 'Enter a valid deployment URL.';
    if (form.coverImage && !isValidUrl(form.coverImage)) e.coverImage = 'Enter a valid image URL.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const year = form.startDate
        ? new Date(form.startDate).getFullYear()
        : initialProject?.year || new Date().getFullYear();

      const payload = {
        name: form.name.trim(),
        shortDescription: form.shortDescription.trim(),
        category: form.category,
        type: form.category,
        status: form.status,
        year,
        startDate: form.startDate,
        endDate: form.endDate,
        githubUrl: ensureUrlProtocol(form.githubUrl.trim()),
        liveUrl: ensureUrlProtocol(form.liveUrl.trim()),
        coverImage: ensureUrlProtocol(form.coverImage.trim()),
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        skillLinks: form.skillLinks,
        technologies: form.skillLinks.map((s) => s.name),
        docs: form.docs,
      };
      await onSave(payload);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit "${initialProject.name}"` : 'New Project Record'}
      subtitle="Capture the essentials now; expand the 9-section documentation gradually as you build."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Quick Essentials */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="archive-label">Project Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., VeriTrail"
              className="archive-input"
              autoFocus
            />
            {errors.name && <p className="text-[11px] text-[#e08b97] mt-1">{errors.name}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="archive-label">Short Description *</label>
            <input
              type="text"
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              placeholder="One crisp sentence explaining what this project does."
              className="archive-input"
            />
            {errors.shortDescription && (
              <p className="text-[11px] text-[#e08b97] mt-1">{errors.shortDescription}</p>
            )}
          </div>

          <div>
            <label className="archive-label">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="archive-input"
            >
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="archive-label">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="archive-input"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="archive-label">Start Date</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">Completion / Abandonment Date</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="archive-input"
            />
          </div>

          <div>
            <label className="archive-label">GitHub Repository URL</label>
            <input
              type="text"
              value={form.githubUrl}
              onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
              placeholder="https://github.com/..."
              className="archive-input"
            />
            {errors.githubUrl && <p className="text-[11px] text-[#e08b97] mt-1">{errors.githubUrl}</p>}
          </div>

          <div>
            <label className="archive-label">Live Deployment URL</label>
            <input
              type="text"
              value={form.liveUrl}
              onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
              placeholder="https://..."
              className="archive-input"
            />
            {errors.liveUrl && <p className="text-[11px] text-[#e08b97] mt-1">{errors.liveUrl}</p>}
          </div>

          <div>
            <label className="archive-label">Cover Image URL (Optional)</label>
            <input
              type="text"
              value={form.coverImage}
              onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
              placeholder="https://.../thumbnail.png"
              className="archive-input"
            />
            {errors.coverImage && <p className="text-[11px] text-[#e08b97] mt-1">{errors.coverImage}</p>}
          </div>

          <div>
            <label className="archive-label">Tags (comma separated)</label>
            <input
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="fullstack, ai, hackathon"
              className="archive-input"
            />
          </div>
        </div>

        {/* Interactive Skill Picker with Before / After */}
        <div className="pt-4 border-t border-[#1d1d27]">
          <SkillPicker
            label="Skills Used & Proficiency Growth (Before → After)"
            accent="sage"
            withProgression
            links={form.skillLinks}
            onChangeLinks={(next) => setForm({ ...form, skillLinks: next })}
          />
        </div>

        {/* Optional Expandable 9-section documentation */}
        <div className="pt-4 border-t border-[#1d1d27] space-y-2.5">
          <div className="archive-label mb-2">Structured Documentation (Optional — fill over time)</div>
          {PROJECT_DOC_SECTIONS.map((sec, idx) => (
            <CollapsibleSection
              key={sec.key}
              number={sec.number}
              title={sec.label}
              subtitle={form.docs[sec.key] ? `${form.docs[sec.key].slice(0, 70)}...` : sec.hint}
              defaultOpen={idx === 0 && !isEdit}
              badge={
                form.docs[sec.key]?.trim() ? (
                  <span className="text-[9px] font-mono uppercase tracking-wider text-[#84b59f]">Filled</span>
                ) : null
              }
            >
              <textarea
                rows={3}
                value={form.docs[sec.key] || ''}
                onChange={(e) =>
                  setForm({ ...form, docs: { ...form.docs, [sec.key]: e.target.value } })
                }
                placeholder={sec.hint}
                className="archive-input mt-2 resize-y"
              />
            </CollapsibleSection>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#1d1d27]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-[#2a2a38] text-xs font-mono uppercase tracking-wider text-[#a8a8b8] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded bg-[#84b59f] text-[#07100c] text-xs font-mono uppercase tracking-wider font-semibold hover:bg-[#99c8b3] transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Inscribe Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
