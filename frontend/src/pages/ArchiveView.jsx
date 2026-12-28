import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useArchive } from '../data/archiveStore';
import { ARCHIVED_PROJECT_STATUSES, CLOSED_JOB_STATUSES, CLOSED_OPP_STATUSES, relativeTime } from '../types/constants';
import { formatReadableDate, getLocalDateKey } from '../utils/dateUtils';
import CategoryBadge from '../Components/ui/CategoryBadge';
import StatusBadge from '../Components/ui/StatusBadge';
import EmptyState from '../Components/ui/EmptyState';
import Modal from '../Components/ui/Modal';
import CharacterSprite from '../Components/world/CharacterSprite';
import { ParallaxStage, ParallaxLayer, ScrollReveal } from '../Components/world/DepthPrimitives';
import { useWorld } from '../Components/world/WorldEffects';
import { IconRestore, IconArrowUpRight, IconEdit, IconPlus, IconTrash, IconExternal, IconStar } from '../Components/ui/Icons';

const GRAVESTONE_VARIANTS = ['gravestoneRip', 'gravestoneCross', 'ravenGravestone', 'gravestoneSkull', 'woodenCross'];
const ACHIEVEMENT_CATEGORIES = ['Project', 'Skill', 'Career', 'Hackathon', 'Open Source', 'Research', 'Learning', 'Other'];

export default function ArchiveView({ defaultTab = 'discontinued' }) {
  const {
    projects,
    skills,
    jobs,
    opportunities,
    achievements,
    updateProject,
    updateSkill,
    updateJob,
    updateOpportunity,
    addAchievement,
    deleteAchievement,
    openEdit,
    confirm,
    pushToast,
  } = useArchive();
  const { celebrate } = useWorld();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || defaultTab; // 'discontinued' | 'achievements'

  const [achOpen, setAchOpen] = useState(false);
  const [achTitle, setAchTitle] = useState('');
  const [achDesc, setAchDesc] = useState('');
  const [achCat, setAchCat] = useState('Project');
  const [achSkills, setAchSkills] = useState('');
  const [achProjectId, setAchProjectId] = useState('');
  const [achDate, setAchDate] = useState(() => getLocalDateKey());
  const [achUrl, setAchUrl] = useState('');
  const [achReflection, setAchReflection] = useState('');

  const discontinued = useMemo(() => [
    ...projects.filter((p) => ARCHIVED_PROJECT_STATUSES.includes(p.status)).map((p) => ({
      id: p._id,
      type: 'project',
      raw: p,
      label: 'Project',
      name: p.name,
      status: p.status,
      reason: p.abandonmentReason || p.docs?.finalOutcome || p.shortDescription || '',
      whatWorked: p.whatWorked || '',
      whatFailed: p.whatFailed || '',
      lesson: p.docs?.learned || p.lessonsLearned || '',
      revisit: p.shouldRevisit || '',
      revival: p.docs?.futureResurrection || '',
      updatedAt: p.discontinuedAt || p.updatedAt,
      to: `/project/${p.slug}`,
      restore: () => {
        updateProject(p._id, { status: p.previousStatus || 'In Development' });
        pushToast(`Restored "${p.name}"`, 'success');
        celebrate({ character: 'friendly', title: 'Restored.', subtitle: p.name });
      },
    })),
    ...skills.filter((s) => s.learningStatus === 'Discontinued').map((s) => ({
      id: s._id,
      type: 'skill',
      raw: s,
      label: 'Skill',
      name: s.name,
      status: 'Discontinued',
      reason: s.description || s.notes || '',
      lesson: '',
      updatedAt: s.updatedAt,
      to: `/toolbox?skill=${encodeURIComponent(s._id)}`,
      restore: () => {
        updateSkill(s._id, { learningStatus: 'Active' });
        pushToast(`Restored "${s.name}"`, 'success');
      },
    })),
    ...jobs.filter((j) => CLOSED_JOB_STATUSES.includes(j.status)).map((j) => ({
      id: j._id,
      type: 'job',
      raw: j,
      label: 'Application',
      name: `${j.company} — ${j.title}`,
      status: j.status,
      reason: j.outcome || 'Closed application.',
      lesson: j.prepSections?.finalReflection || '',
      updatedAt: j.updatedAt,
      to: `/jobs/${j._id}`,
      restore: () => {
        updateJob(j._id, { status: 'Tracking' });
        pushToast(`Restored "${j.company}"`, 'success');
      },
    })),
    ...opportunities.filter((o) => CLOSED_OPP_STATUSES.includes(o.status)).map((o) => ({
      id: o._id,
      type: 'opportunity',
      raw: o,
      label: 'Opportunity',
      name: o.name,
      status: o.status,
      reason: o.organization || '',
      lesson: o.notes || o.prep?.notes || '',
      updatedAt: o.updatedAt,
      to: `/opportunities/${o._id}`,
      restore: () => {
        updateOpportunity(o._id, { status: 'Shortlisted' });
        pushToast(`Restored "${o.name}"`, 'success');
      },
    })),
  ].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)), [projects, skills, jobs, opportunities, updateProject, updateSkill, updateJob, updateOpportunity, pushToast, celebrate]);

  const handleSaveAchievement = async (e) => {
    e.preventDefault();
    if (!achTitle.trim()) return;
    await addAchievement({
      title: achTitle.trim(),
      description: achDesc.trim(),
      category: achCat,
      skills: achSkills.split(',').map((s) => s.trim()).filter(Boolean),
      projectId: achProjectId || null,
      completedAt: achDate || getLocalDateKey(),
      evidenceUrl: achUrl.trim(),
      reflection: achReflection.trim(),
    });
    setAchTitle(''); setAchDesc(''); setAchSkills(''); setAchProjectId(''); setAchUrl(''); setAchReflection('');
    setAchOpen(false);
    celebrate({ character: 'cat', title: 'Achievement saved.', subtitle: achTitle.trim() });
  };

  return (
    <div className="max-w-[1140px] mx-auto px-5 sm:px-7 lg:px-8 pt-7 pb-10 space-y-6">
      {/* Atmospheric Header */}
      <ParallaxStage className="rounded-[16px] bg-white border border-[var(--border-default)] overflow-hidden shadow-[var(--shadow-depth-sm)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 80% 20%, rgba(252,211,77,0.14), transparent 45%), linear-gradient(180deg, rgba(248,248,246,0.2) 0%, rgba(240,240,237,0.6) 100%)',
          }}
        />
        <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-4 p-7 sm:p-9 min-h-[192px]">
          <div className="relative z-20 md:col-span-7 space-y-2.5">
            <h1 className="font-display text-[30px] sm:text-[38px] font-semibold text-[#242424] tracking-[-0.028em] leading-[1.08]">
              {activeTab === 'achievements' ? 'Collected Achievements.' : 'Not every idea makes it.'}
            </h1>
            <p className="text-[14.5px] text-[#5D5D59] leading-relaxed max-w-lg">
              {activeTab === 'achievements'
                ? 'Meaningful milestones you finished and want to preserve.'
                : 'Paused, archived and closed work — preserved with what it taught you.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="inline-flex p-1 gap-1 rounded-[9px] bg-[#F0F0ED] border border-[#E8E7E3]">
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'discontinued' })}
                  className={`h-8 px-3.5 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                    activeTab === 'discontinued' ? 'bg-[#242424] text-white font-semibold' : 'text-[#5D5D59] hover:text-[#242424]'
                  }`}
                >
                  Discontinued <span className="font-mono text-[11px] opacity-75 ml-1">{discontinued.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'achievements' })}
                  className={`h-8 px-3.5 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                    activeTab === 'achievements' ? 'bg-[#242424] text-white font-semibold' : 'text-[#5D5D59] hover:text-[#242424]'
                  }`}
                >
                  Achievements <span className="font-mono text-[11px] opacity-75 ml-1">{achievements.length}</span>
                </button>
              </div>
              {activeTab === 'achievements' && (
                <button type="button" onClick={() => setAchOpen(true)} className="nb-btn-primary h-9 min-h-[36px]">
                  <IconPlus className="w-3.5 h-3.5" /> Add Achievement
                </button>
              )}
            </div>
          </div>

          <div aria-hidden="true" className="hidden md:block md:col-span-5 relative h-[168px] pointer-events-none select-none">
            <ParallaxLayer depth={-10} className="absolute right-[110px] top-[-6px] z-0">
              <CharacterSprite name="moonGothic" className="w-26 h-26 opacity-90" softShadow priority />
            </ParallaxLayer>
            <ParallaxLayer depth={12} className="absolute right-[16px] bottom-[-10px] z-20">
              <CharacterSprite name={activeTab === 'achievements' ? 'angel' : 'cemeteryGate'} className="w-36 h-36" priority />
            </ParallaxLayer>
            <ParallaxLayer depth={18} className="absolute right-[145px] bottom-[-4px] z-30">
              <CharacterSprite name={activeTab === 'achievements' ? 'cat' : 'ravenGravestone'} className="w-24 h-30" priority />
            </ParallaxLayer>
          </div>
        </div>
      </ParallaxStage>

      {activeTab === 'achievements' ? (
        achievements.length === 0 ? (
          <EmptyState
            character="cat"
            actionTone="primary"
            title="Your milestones will find a home here."
            message="Record finished projects, wins and meaningful steps you want to remember."
            actionLabel="Add Achievement"
            onAction={() => setAchOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievements.map((a) => (
              <article key={a._id} className="ed-card p-6 space-y-3.5 hover:border-[#D99543] transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#FEF3C7] border border-[#F0D58C] text-[11px] font-semibold text-[#5A3E0A]">
                        <IconStar className="w-3 h-3" /> {a.category}
                      </span>
                      {a.completedAt && <span className="font-mono text-[11px] text-[#777777]">{formatReadableDate(a.completedAt)}</span>}
                    </div>
                    <h2 className="font-display text-[20px] font-semibold text-[#242424] leading-snug">{a.title}</h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {a.evidenceUrl && (
                      <a href={a.evidenceUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#5D5D59] hover:bg-[#F0F0ED]">
                        <IconExternal className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (await confirm({ title: `Delete "${a.title}"?`, message: 'Permanent removal.', confirmLabel: 'Delete', tone: 'danger' })) {
                          await deleteAchievement(a._id);
                        }
                      }}
                      className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#96958F] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer"
                    >
                      <IconTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {a.description && <p className="text-[13.5px] text-[#5D5D59] leading-relaxed">{a.description}</p>}
                {a.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {a.skills.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded-[5px] bg-[#F8F8F6] border border-[#E8E7E3] text-[11.5px] text-[#242424]">{s}</span>
                    ))}
                  </div>
                )}
                {a.reflection && (
                  <div className="rounded-[9px] bg-[#F8F8F6] border border-[#E8E7E3] px-3.5 py-2.5 text-[12.5px] text-[#5D5D59]">
                    {a.reflection}
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      ) : discontinued.length === 0 ? (
        <EmptyState
          character="gravestoneRip"
          title="Unfinished work still teaches something."
          message="Archived projects, paused skills and closed applications rest here with their lessons."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {discontinued.map((item, idx) => {
            const stone = item.type === 'project'
              ? GRAVESTONE_VARIANTS[idx % GRAVESTONE_VARIANTS.length]
              : item.type === 'job'
                ? 'gravestoneCross'
                : 'rose';
            return (
              <ScrollReveal key={`${item.label}-${item.id}`} delay={Math.min(idx * 35, 180)}>
                <article className="h-full flex flex-col justify-between bg-white border border-[var(--border-default)] rounded-[12px] p-6 gap-4 hover:border-[#D99543] hover:shadow-[var(--shadow-card-hover)] transition-all duration-200 group">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-20 shrink-0 flex items-end justify-center">
                      <CharacterSprite name={stone} className="w-16 h-20 transition-transform duration-300 group-hover:-translate-y-1" softShadow />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CategoryBadge tone="neutral">{item.label}</CategoryBadge>
                        <StatusBadge status={item.status} />
                        <span className="font-mono text-[11px] text-[var(--ink-faint)]">{relativeTime(item.updatedAt)}</span>
                      </div>
                      <h2 className="font-display text-[20px] font-semibold text-[#242424] leading-snug">
                        <Link to={item.to} className="hover:underline decoration-[#D99543] underline-offset-4">
                          {item.name}
                        </Link>
                      </h2>
                      {item.reason && <p className="text-[13px] text-[#5D5D59] leading-relaxed line-clamp-2">{item.reason}</p>}
                    </div>
                  </div>

                  {(item.lesson || item.whatWorked || item.whatFailed) && (
                    <div className="rounded-[9px] bg-[#F8F8F6] border border-[#E8E7E3] px-3.5 py-2.5 text-[12.5px] text-[#5D5D59] space-y-1">
                      {item.whatWorked && <div><span className="font-semibold text-[#242424]">Worked: </span>{item.whatWorked}</div>}
                      {item.whatFailed && <div><span className="font-semibold text-[#242424]">Didn&apos;t work: </span>{item.whatFailed}</div>}
                      {item.lesson && <div><span className="font-semibold text-[#242424]">Learned: </span>{item.lesson}</div>}
                    </div>
                  )}

                  {item.revisit && (
                    <div className="rounded-[9px] bg-[#FFFBEB] border border-[#F0D58C] px-3.5 py-2 text-[12px] text-[#5A3E0A]">
                      <span className="font-semibold">Revisit? </span>{item.revisit}{item.revival ? ` — ${item.revival}` : ''}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[var(--border-light)]">
                    <button type="button" onClick={() => openEdit(item.type, item.raw)} className="nb-btn-ghost h-8 min-h-[32px] px-2.5 text-[12.5px]">
                      <IconEdit className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button type="button" onClick={item.restore} className="nb-btn-primary h-8 min-h-[32px] px-3 text-[12.5px]">
                      <IconRestore className="w-3.5 h-3.5" /> Restore
                    </button>
                    <Link to={item.to} className="nb-btn-secondary w-8 h-8 min-h-[32px] px-0" aria-label="Open details">
                      <IconArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      <Modal open={achOpen} onClose={() => setAchOpen(false)} title="Add Achievement" icon={IconStar} tone="amber" size="md">
        <form onSubmit={handleSaveAchievement} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="nb-label">Title *</label>
              <input type="text" value={achTitle} onChange={(e) => setAchTitle(e.target.value)} placeholder="e.g., Built a REST API with Node & PostgreSQL" className="nb-input" required autoFocus />
            </div>
            <div>
              <label className="nb-label">Category</label>
              <select value={achCat} onChange={(e) => setAchCat(e.target.value)} className="nb-input">
                {ACHIEVEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="nb-label">Completion date</label>
              <input type="date" value={achDate} onChange={(e) => setAchDate(e.target.value)} className="nb-input" />
            </div>
            <div>
              <label className="nb-label">Related project</label>
              <select value={achProjectId} onChange={(e) => setAchProjectId(e.target.value)} className="nb-input">
                <option value="">None</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="nb-label">Evidence URL</label>
              <input type="text" value={achUrl} onChange={(e) => setAchUrl(e.target.value)} placeholder="https://..." className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Skills (comma-separated)</label>
              <input type="text" value={achSkills} onChange={(e) => setAchSkills(e.target.value)} className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Description</label>
              <textarea rows={2} value={achDesc} onChange={(e) => setAchDesc(e.target.value)} className="nb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="nb-label">Reflection</label>
              <textarea rows={2} value={achReflection} onChange={(e) => setAchReflection(e.target.value)} className="nb-input" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAchOpen(false)} className="nb-btn-secondary">Cancel</button>
            <button type="submit" className="nb-btn-primary">Save Achievement</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
