import { useState, useMemo } from "react";
import { Link } from "react-router";
import { useArchive } from "../data/archiveStore";
import { useWorld } from "../Components/world/WorldEffects";
import {
  PROJECT_STATUSES,
  PROJECT_LIFECYCLE_TABS,
  PROJECT_CATEGORIES,
  PRIORITIES,
  getPriorityRank,
  normalizeProjectStatus,
  formatDate,
  relativeTime,
} from "../types/constants";
import PageHeader from "../Components/ui/PageHeader";
import CategoryBadge from "../Components/ui/CategoryBadge";
import StatusBadge from "../Components/ui/StatusBadge";
import PriorityBadge from "../Components/ui/PriorityBadge";
import EmptyState from "../Components/ui/EmptyState";
import SearchInput from "../Components/ui/SearchInput";
import { ViewSwitcher, ColumnToggle } from "../Components/ui/TableControls";
import {
  IconPlus,
  IconTable,
  IconGrid,
  IconBoard,
  IconGrave,
  IconSort,
  IconArrowUpRight,
  IconTrash,
  IconEdit,
} from "../Components/ui/Icons";

const COLUMNS = [
  { id: "name", label: "Project", locked: true },
  { id: "category", label: "Category" },
  { id: "status", label: "Status" },
  { id: "priority", label: "Priority" },
  { id: "date", label: "Start Date" },
  { id: "skills", label: "Skills" },
  { id: "updated", label: "Updated" },
];

export default function ProjectGraveyard() {
  const {
    projects,
    viewPrefs,
    saveViewPref,
    openQuickAdd,
    openEdit,
    setPeekRecord,
    updateProject,
    deleteProject,
    confirm,
    pushToast,
  } = useArchive();
  const { celebrate } = useWorld();
  const view = viewPrefs.projects || "table";
  const setView = (v) => saveViewPref("projects", v);

  const [search, setSearch] = useState("");
  const [stageTab, setStageTab] = useState("all");
  const [statusFilter, setStatusFilter] = useState("All");
  const [catFilter, setCatFilter] = useState("All");
  const [sortField, setSortField] = useState("updated");
  const [sortDir, setSortDir] = useState("desc");
  const [visibleCols, setVisibleCols] = useState({});

  const toggleSort = (f) => {
    if (sortField === f) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(f);
      setSortDir("asc");
    }
  };

  const normalizedProjects = useMemo(
    () =>
      projects.map((p) => ({
        ...p,
        status: normalizeProjectStatus(p.status),
        priority: p.priority || "Medium",
      })),
    [projects],
  );

  const stageCounts = useMemo(() => {
    const map = { all: normalizedProjects.length };
    PROJECT_LIFECYCLE_TABS.forEach((t) => {
      if (t.statuses) {
        map[t.id] = normalizedProjects.filter((p) =>
          t.statuses.includes(p.status),
        ).length;
      }
    });
    return map;
  }, [normalizedProjects]);

  const filtered = useMemo(() => {
    let list = normalizedProjects;
    const activeTabObj = PROJECT_LIFECYCLE_TABS.find((t) => t.id === stageTab);
    if (activeTabObj?.statuses)
      list = list.filter((p) => activeTabObj.statuses.includes(p.status));
    if (statusFilter !== "All")
      list = list.filter((p) => p.status === statusFilter);
    if (catFilter !== "All")
      list = list.filter((p) => (p.category || p.type) === catFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.shortDescription?.toLowerCase().includes(q) ||
          (p.skillLinks || []).some((s) => s.name.toLowerCase().includes(q)),
      );
    }
    const dir = sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sortField === "name") return a.name.localeCompare(b.name) * dir;
      if (sortField === "status")
        return (
          (PROJECT_STATUSES.indexOf(a.status) -
            PROJECT_STATUSES.indexOf(b.status)) *
          dir
        );
      if (sortField === "priority")
        return (
          (getPriorityRank(a.priority) - getPriorityRank(b.priority)) * dir
        );
      if (sortField === "date")
        return (a.startDate || "").localeCompare(b.startDate || "") * dir;
      return (
        (new Date(a.updatedAt || a.createdAt || 0) -
          new Date(b.updatedAt || b.createdAt || 0)) *
        dir
      );
    });
    return list;
  }, [
    normalizedProjects,
    stageTab,
    statusFilter,
    catFilter,
    search,
    sortField,
    sortDir,
  ]);

  const colVisible = (id) => visibleCols[id] !== false;

  const handleDelete = async (e, p) => {
    e.stopPropagation();
    if (
      await confirm({
        title: `Delete "${p.name}"?`,
        message: "Remove this project permanently.",
        confirmLabel: "Delete",
        tone: "danger",
      })
    )
      await deleteProject(p._id);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-5">
      <PageHeader
        icon={IconGrave}
        eyebrow="Projects"
        character="friendly"
        title="Things I'm building."
        count={filtered.length}
        countTone="amber"
        subtitle="Experiments, active builds and finished projects."
        actions={
          <>
            <ViewSwitcher
              tone="amber"
              views={[
                { id: "table", label: "Table", icon: IconTable },
                { id: "grid", label: "Grid", icon: IconGrid },
                { id: "board", label: "Board", icon: IconBoard },
              ]}
              active={view}
              onChange={setView}
            />
            {view === "table" && (
              <ColumnToggle
                tone="amber"
                columns={COLUMNS}
                visible={visibleCols}
                onToggle={(id) =>
                  setVisibleCols((p) => ({
                    ...p,
                    [id]: p[id] === false ? true : false,
                  }))
                }
              />
            )}
            <button
              type="button"
              onClick={() => openQuickAdd("project")}
              className="nb-btn-primary"
            >
              <IconPlus className="w-3.5 h-3.5" /> Add Project
            </button>
          </>
        }
      />

      {/* Lifecycle Stage Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-[10px] bg-[#F0F0ED] border border-[#E8E7E3] w-fit">
        {PROJECT_LIFECYCLE_TABS.map((t) => {
          const active = stageTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setStageTab(t.id);
                setStatusFilter("All");
              }}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[7px] text-[13px] cursor-pointer transition-colors ${
                active
                  ? "bg-[#242424] text-white font-semibold"
                  : "text-[#5D5D59] font-medium hover:text-[#242424]"
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`font-mono text-[10.5px] tabular-nums ${active ? "text-[#FCD34D]" : "text-[#96958F]"}`}
              >
                {stageCounts[t.id] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filter projects..."
          className="flex-1 min-w-[200px] max-w-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="nb-input w-auto"
        >
          <option value="All">Status: All</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="nb-input w-auto"
        >
          <option value="All">Category: All</option>
          {PROJECT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          character="friendly"
          actionTone="primary"
          title={
            projects.length > 0 && (search.trim() || statusFilter !== "All" || catFilter !== "All" || stageTab !== "all")
              ? "No projects matched your filters."
              : "Every project starts somewhere."
          }
          message={
            projects.length > 0 && (search.trim() || statusFilter !== "All" || catFilter !== "All" || stageTab !== "all")
              ? "Try a different keyword or reset your filters."
              : "Save your next idea, experiment, or active build."
          }
          actionLabel={
            projects.length > 0 && (search.trim() || statusFilter !== "All" || catFilter !== "All" || stageTab !== "all")
              ? "Reset filters"
              : "Add Project"
          }
          actionIcon={
            projects.length > 0 && (search.trim() || statusFilter !== "All" || catFilter !== "All" || stageTab !== "all")
              ? null
              : undefined
          }
          onAction={() => {
            if (projects.length > 0 && (search.trim() || statusFilter !== "All" || catFilter !== "All" || stageTab !== "all")) {
              setSearch("");
              setStatusFilter("All");
              setCatFilter("All");
              setStageTab("all");
            } else {
              openQuickAdd("project");
            }
          }}
        />
      ) : view === "table" ? (
        <>
          <div className="md:hidden ed-card divide-y divide-[var(--border-light)] overflow-hidden">
            {filtered.map((p) => {
              const skillsList = p.skillLinks?.length
                ? p.skillLinks.map((s) => s.name)
                : p.technologies || [];
              return (
                <div
                  key={p._id}
                  onClick={() => setPeekRecord({ type: "project", id: p._id })}
                  className="p-4 space-y-2.5 hover:bg-[#FAFAF8] cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)] truncate">
                        {p.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-[12px] text-[var(--ink-muted)]">
                        <span>{p.category || p.type}</span>
                        <span>·</span>
                        <span className="font-mono">
                          {p.startDate
                            ? formatDate(p.startDate)
                            : p.year || "—"}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  {p.shortDescription && (
                    <p className="text-[13.5px] text-[var(--ink-muted)] leading-relaxed line-clamp-2">
                      {p.shortDescription}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                      <PriorityBadge priority={p.priority} />
                      {skillsList.slice(0, 2).map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-[5px] bg-[var(--bg-surface-alt)] text-[11px] text-[var(--ink-secondary)] truncate"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <div
                      className="inline-flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEdit("project", p)}
                        className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
                        aria-label="Edit project"
                        title="Edit"
                      >
                        <IconEdit className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        to={`/project/${p.slug}`}
                        className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-alt)]"
                      >
                        <IconArrowUpRight className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, p)}
                        className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]"
                        aria-label="Delete project"
                      >
                        <IconTrash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block ed-card overflow-x-auto">
            <table className="nb-table">
              <thead>
                <tr>
                  <th
                    onClick={() => toggleSort("name")}
                    className="cursor-pointer hover:text-[var(--ink-primary)]"
                  >
                    <span className="inline-flex items-center gap-1">
                      Project <IconSort className="w-3 h-3" />
                    </span>
                  </th>
                  {colVisible("category") && <th>Category</th>}
                  {colVisible("status") && (
                    <th
                      onClick={() => toggleSort("status")}
                      className="cursor-pointer hover:text-[var(--ink-primary)]"
                    >
                      Status
                    </th>
                  )}
                  {colVisible("priority") && (
                    <th
                      onClick={() => toggleSort("priority")}
                      className="cursor-pointer hover:text-[var(--ink-primary)]"
                    >
                      Priority
                    </th>
                  )}
                  {colVisible("date") && (
                    <th
                      onClick={() => toggleSort("date")}
                      className="cursor-pointer hover:text-[var(--ink-primary)]"
                    >
                      Start Date
                    </th>
                  )}
                  {colVisible("skills") && <th>Skills</th>}
                  {colVisible("updated") && (
                    <th
                      onClick={() => toggleSort("updated")}
                      className="cursor-pointer hover:text-[var(--ink-primary)]"
                    >
                      Updated
                    </th>
                  )}
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const skillsList = p.skillLinks?.length
                    ? p.skillLinks.map((s) => s.name)
                    : p.technologies || [];
                  return (
                    <tr
                      key={p._id}
                      onClick={() =>
                        setPeekRecord({ type: "project", id: p._id })
                      }
                      className="cursor-pointer"
                    >
                      <td>
                        <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                          {p.name}
                        </div>
                        <div className="text-[12.5px] text-[var(--ink-muted)] truncate max-w-[300px]">
                          {p.shortDescription}
                        </div>
                      </td>
                      {colVisible("category") && (
                        <td className="whitespace-nowrap">
                          <CategoryBadge tone="neutral">
                            {p.category || p.type}
                          </CategoryBadge>
                        </td>
                      )}
                      {colVisible("status") && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <select
                            value={p.status}
                            onChange={(e) => {
                              const next = e.target.value;
                              updateProject(p._id, { status: next });
                              pushToast(`${p.name} → ${next}`, "success");
                              if (next === "Completed") {
                                celebrate({
                                  character: "disappearing",
                                  title: "Brought to life.",
                                  subtitle: `${p.name} is completed!`,
                                  xp: 120,
                                });
                              } else if (
                                ["Abandoned", "Archived"].includes(next)
                              ) {
                                celebrate({
                                  character: "gravestoneRip",
                                  title: "Laid to rest.",
                                  subtitle: `${p.name} moved to the graveyard.`,
                                });
                              }
                            }}
                            className="nb-select-inline"
                          >
                            {PROJECT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      {colVisible("priority") && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <select
                            value={p.priority}
                            onChange={(e) =>
                              updateProject(p._id, { priority: e.target.value })
                            }
                            className="nb-select-inline"
                          >
                            {PRIORITIES.map((pr) => (
                              <option key={pr} value={pr}>
                                {pr}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      {colVisible("date") && (
                        <td className="font-mono text-[12px] text-[var(--ink-muted)] whitespace-nowrap">
                          {p.startDate
                            ? formatDate(p.startDate)
                            : p.year || "—"}
                        </td>
                      )}
                      {colVisible("skills") && (
                        <td>
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {skillsList.slice(0, 2).map((s) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 rounded-[5px] bg-[var(--bg-surface-alt)] text-[11px] text-[var(--ink-secondary)]"
                              >
                                {s}
                              </span>
                            ))}
                            {skillsList.length > 2 && (
                              <span className="text-[11px] font-mono text-[var(--ink-faint)]">
                                +{skillsList.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                      {colVisible("updated") && (
                        <td className="font-mono text-[12px] text-[var(--ink-faint)] whitespace-nowrap">
                          {relativeTime(p.updatedAt || p.createdAt)}
                        </td>
                      )}
                      <td
                        className="text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit("project", p)}
                            className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"
                            title="Edit project"
                            aria-label="Edit project"
                          >
                            <IconEdit className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            to={`/project/${p.slug}`}
                            className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0"
                            title="Open page"
                          >
                            <IconArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, p)}
                            className="nb-btn-ghost w-7 h-7 min-h-[28px] px-0 hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)]"
                          >
                            <IconTrash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const filled = Object.values(p.docs || {}).filter((v) =>
              v?.trim(),
            ).length;
            const pct =
              Number(p.progress) > 0
                ? Number(p.progress)
                : Math.round((filled / 9) * 100);
            const cardTone = ["Abandoned", "Archived"].includes(p.status)
              ? "tone-rose"
              : p.status === "Completed"
                ? "tone-sage"
                : "tone-amber";
            const barColor = ["Abandoned", "Archived"].includes(p.status)
              ? "bg-[#AD6878]"
              : p.status === "Completed"
                ? "bg-[#658E5D]"
                : "bg-[#D99543]";
            return (
              <div
                key={p._id}
                className={`${cardTone} ed-pastel-card p-5 flex flex-col gap-3 group`}
              >
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/project/${p.slug}`} className="min-w-0 flex-1">
                    <h3 className="text-[16px] font-semibold text-[#252525] leading-snug truncate hover:underline decoration-[var(--tone-dot)] underline-offset-4">
                      {p.name}
                    </h3>
                    <div className="text-[12px] text-[var(--ink-secondary)] mt-0.5">
                      {p.category} · {p.year || "—"}
                    </div>
                  </Link>
                  <div className="flex items-center gap-1 shrink-0">
                    <StatusBadge status={p.status} />
                    <button
                      type="button"
                      onClick={() => openEdit("project", p)}
                      className="w-7 h-7 flex items-center justify-center rounded-[7px] bg-white/70 text-[#252525] hover:bg-[#F2E4AE] cursor-pointer transition-colors"
                      title="Edit project"
                      aria-label="Edit project"
                    >
                      <IconEdit className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <Link
                  to={`/project/${p.slug}`}
                  className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed line-clamp-2 flex-1"
                >
                  {p.shortDescription}
                </Link>
                <div className="space-y-2 pt-3 border-t border-[var(--tone-border)]/70">
                  <div className="flex items-center justify-between text-[12px] text-[var(--ink-secondary)]">
                    <PriorityBadge priority={p.priority} />
                    <span className="font-mono tabular-nums">
                      {Number(p.progress) > 0
                        ? `${p.progress}%`
                        : `${filled}/9 sections`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-white/75 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto pb-4 no-scrollbar">
          <div className="flex gap-3 min-w-max items-start">
            {PROJECT_STATUSES.map((st) => {
              const items = filtered.filter((p) => p.status === st);
              return (
                <div
                  key={st}
                  className="w-64 shrink-0 rounded-[10px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between px-1 py-0.5">
                    <StatusBadge status={st} />
                    <span className="font-mono text-[11px] text-[var(--ink-faint)] tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  {items.map((p) => (
                    <div
                      key={p._id}
                      onClick={() =>
                        setPeekRecord({ type: "project", id: p._id })
                      }
                      className="ed-card-interactive p-3 cursor-pointer space-y-1.5 group"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="text-[14px] font-semibold text-[var(--ink-primary)] leading-snug">
                          {p.name}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit("project", p);
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded-[4px] text-[var(--ink-faint)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface-alt)] shrink-0 cursor-pointer"
                          title="Edit project"
                          aria-label="Edit project"
                        >
                          <IconEdit className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[12.5px] text-[var(--ink-muted)] line-clamp-2">
                        {p.shortDescription}
                      </p>
                      <PriorityBadge priority={p.priority} />
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="py-5 text-center text-[12px] text-[var(--ink-faint)]">
                      Empty
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
