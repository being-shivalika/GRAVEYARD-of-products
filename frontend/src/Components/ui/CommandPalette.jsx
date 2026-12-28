import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import { useArchive } from "../../data/archiveStore";
import {
  IconSearch,
  IconEye,
  IconGrave,
  IconBuilding,
  IconVampire,
  IconLantern,
  IconToolbox,
  IconBook,
  IconLayers,
  IconArchiveBox,
  IconSettings,
  IconPlus,
  IconStar,
  IconCheckSquare,
} from "./Icons";

import { getToneClass } from "../../utils/pastelTokens";

const TONE_MAP = {
  lavender: "lavender",
  periwinkle: "lavender",
  blue: "blue",
  sage: "sage",
  butter: "butter",
  orange: "butter",
  rose: "rose",
  neutral: "lavender",
};

export default function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    openQuickAdd,
    companies,
    projects,
    jobs,
    dreamJobs,
    opportunities,
    skills,
    learningLogs,
    achievements,
  } = useArchive();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [commandOpen]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nav = [
      {
        id: "n-over",
        group: "Pages",
        tone: "amber",
        label: "Overview",
        hint: "Home",
        icon: IconEye,
        run: () => navigate("/"),
      },
      {
        id: "n-tasks",
        group: "Pages",
        tone: "amber",
        label: "Tasks History",
        hint: "Completed tasks",
        icon: IconCheckSquare,
        run: () => navigate("/tasks"),
      },
      {
        id: "n-notes",
        group: "Pages",
        tone: "neutral",
        label: "Notes History",
        hint: "Daily notes",
        icon: IconBook,
        run: () => navigate("/tasks?tab=notes"),
      },
      {
        id: "n-rewards",
        group: "Pages",
        tone: "amber",
        label: "Collected Rewards",
        hint: "Consistency chest",
        icon: IconStar,
        run: () => navigate("/tasks#rewards"),
      },
      {
        id: "n-proj",
        group: "Pages",
        tone: "amber",
        label: "Projects",
        hint: "Builds",
        icon: IconGrave,
        run: () => navigate("/projects"),
      },
      {
        id: "n-comp",
        group: "Pages",
        tone: "neutral",
        label: "Companies",
        hint: "Career",
        icon: IconBuilding,
        run: () => navigate("/jobs?tab=companies"),
      },
      {
        id: "n-jobs",
        group: "Pages",
        tone: "neutral",
        label: "Applications",
        hint: "Career",
        icon: IconVampire,
        run: () => navigate("/jobs"),
      },
      {
        id: "n-dream",
        group: "Pages",
        tone: "amber",
        label: "Dream Jobs",
        hint: "Career",
        icon: IconStar,
        run: () => navigate("/jobs?tab=dream-jobs"),
      },
      {
        id: "n-opp",
        group: "Pages",
        tone: "amber",
        label: "Opportunities",
        hint: "Career",
        icon: IconLantern,
        run: () => navigate("/jobs?tab=opportunities"),
      },
      {
        id: "n-skill",
        group: "Pages",
        tone: "amber",
        label: "Skills",
        hint: "Growth",
        icon: IconToolbox,
        run: () => navigate("/toolbox"),
      },
      {
        id: "n-learn",
        group: "Pages",
        tone: "neutral",
        label: "Learning Log",
        hint: "Notes",
        icon: IconBook,
        run: () => navigate("/learning"),
      },
      {
        id: "n-all",
        group: "Pages",
        tone: "neutral",
        label: "All Records",
        hint: "Index",
        icon: IconLayers,
        run: () => navigate("/records"),
      },
      {
        id: "n-arch",
        group: "Pages",
        tone: "neutral",
        label: "Discontinued",
        hint: "Graveyard",
        icon: IconArchiveBox,
        run: () => navigate("/archive?tab=discontinued"),
      },
      {
        id: "n-ach",
        group: "Pages",
        tone: "amber",
        label: "Achievements",
        hint: "Graveyard",
        icon: IconStar,
        run: () => navigate("/archive?tab=achievements"),
      },
      {
        id: "n-set",
        group: "Pages",
        tone: "neutral",
        label: "Settings",
        hint: "Preferences",
        icon: IconSettings,
        run: () => navigate("/settings"),
      },
      {
        id: "n-sec",
        group: "Pages",
        tone: "neutral",
        label: "Security",
        hint: "Sign-in protection",
        icon: IconSettings,
        run: () => navigate("/security"),
      },
    ];
    const actions = [
      {
        id: "a-proj",
        group: "Add",
        tone: "amber",
        label: "New Project",
        hint: "Project",
        icon: IconPlus,
        run: () => openQuickAdd("project"),
      },
      {
        id: "a-idea",
        group: "Add",
        tone: "amber",
        label: "New Idea",
        hint: "Idea",
        icon: IconPlus,
        run: () => openQuickAdd("idea"),
      },
      {
        id: "a-job",
        group: "Add",
        tone: "neutral",
        label: "New Application",
        hint: "Job",
        icon: IconPlus,
        run: () => openQuickAdd("job"),
      },
      {
        id: "a-comp",
        group: "Add",
        tone: "neutral",
        label: "New Company",
        hint: "Wishlist",
        icon: IconPlus,
        run: () => openQuickAdd("company"),
      },
      {
        id: "a-opp",
        group: "Add",
        tone: "amber",
        label: "New Opportunity",
        hint: "Saved",
        icon: IconPlus,
        run: () => openQuickAdd("opportunity"),
      },
      {
        id: "a-learn",
        group: "Add",
        tone: "neutral",
        label: "New Note",
        hint: "Learning",
        icon: IconPlus,
        run: () => openQuickAdd("learning"),
      },
      {
        id: "a-skill",
        group: "Add",
        tone: "amber",
        label: "New Skill",
        hint: "Skill",
        icon: IconPlus,
        run: () => openQuickAdd("skill"),
      },
    ];
    const records = [
      ...companies.map((c) => ({
        id: `c-${c._id}`,
        group: "Companies",
        tone: "blue",
        label: c.name,
        hint: c.industry || "Company",
        icon: IconBuilding,
        run: () => navigate(`/companies/${c._id}`),
      })),
      ...jobs.map((j) => ({
        id: `j-${j._id}`,
        group: "Applications",
        tone: "blue",
        label: `${j.company} — ${j.title}`,
        hint: j.status,
        icon: IconVampire,
        run: () => navigate(`/jobs/${j._id}`),
      })),
      ...dreamJobs.map((d) => ({
        id: `d-${d._id}`,
        group: "Dream Jobs",
        tone: "amber",
        label: `${d.title}${d.companyName ? ` — ${d.companyName}` : ""}`,
        hint: d.priority || "Role",
        icon: IconStar,
        run: () => navigate("/jobs?tab=dream-jobs"),
      })),
      ...projects.map((p) => ({
        id: `p-${p._id}`,
        group: "Projects",
        tone: "lavender",
        label: p.name,
        hint: p.status,
        icon: IconGrave,
        run: () => navigate(`/project/${p.slug}`),
      })),
      ...opportunities.map((o) => ({
        id: `o-${o._id}`,
        group: "Opportunities",
        tone: "sage",
        label: o.name,
        hint: o.status,
        icon: IconLantern,
        run: () => navigate(`/opportunities/${o._id}`),
      })),
      ...skills.map((s) => ({
        id: `s-${s._id}`,
        group: "Skills",
        tone: "butter",
        label: s.name,
        hint: s.proficiency,
        icon: IconToolbox,
        run: () => navigate(`/toolbox?skill=${encodeURIComponent(s._id)}`),
      })),
      ...learningLogs.map((l) => ({
        id: `l-${l._id}`,
        group: "Learning Log",
        tone: "rose",
        label: l.title,
        hint: l.type,
        icon: IconBook,
        run: () => navigate("/learning"),
      })),
      ...achievements.map((a) => ({
        id: `ach-${a._id}`,
        group: "Achievements",
        tone: "amber",
        label: a.title,
        hint: a.category,
        icon: IconStar,
        run: () => navigate("/archive?tab=achievements"),
      })),
    ];

    const match = (x) =>
      !q ||
      x.label.toLowerCase().includes(q) ||
      x.hint.toLowerCase().includes(q) ||
      x.group.toLowerCase().includes(q);
    return [
      ...(q ? records.filter(match).slice(0, 12) : records.slice(0, 5)),
      ...actions.filter(match),
      ...nav.filter(match),
    ];
  }, [
    query,
    companies,
    projects,
    jobs,
    dreamJobs,
    opportunities,
    skills,
    learningLogs,
    achievements,
    navigate,
    openQuickAdd,
  ]);

  const execute = (item) => {
    setCommandOpen(false);
    item.run();
  };

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setCommandOpen(false);
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, items.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && items[selectedIndex]) {
        e.preventDefault();
        execute(items[selectedIndex]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!commandOpen) return null;

  const groups = [];
  items.forEach((item, idx) => {
    let g = groups.find((x) => x.name === item.group);
    if (!g) {
      g = { name: item.group, items: [] };
      groups.push(g);
    }
    g.items.push({ ...item, flatIndex: idx });
  });

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center pt-[10vh] px-4 bg-[#252525]/26 backdrop-blur-[1px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false);
      }}
    >
      <div className="w-full max-w-lg rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-popover)] overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 h-13 border-b border-[var(--border-default)] bg-[var(--bg-sidebar)]">
          <span className="tone-blue nb-icon-chip w-7 h-7 rounded-[7px]">
            <IconSearch className="w-3.5 h-3.5" />
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search your notebook..."
            className="flex-1 bg-transparent text-[14px] text-[var(--ink-primary)] placeholder-[var(--ink-faint)] focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded-[5px] bg-white border border-[var(--border-default)] font-mono text-[10px] text-[var(--ink-muted)] shrink-0">
            ESC
          </kbd>
        </div>
        <div className="max-h-[56vh] overflow-y-auto p-1.5 space-y-2">
          {groups.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                No matching records
              </div>
              <div className="text-[12px] text-[var(--ink-muted)]">
                Try another keyword or clear your search.
              </div>
            </div>
          ) : (
            groups.map((g) => (
              <div key={g.name}>
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                  {g.name}
                </div>
                {g.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.flatIndex === selectedIndex;
                  const toneClass = getToneClass(
                    TONE_MAP[item.tone] || item.tone,
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(item.flatIndex)}
                      onClick={() => execute(item)}
                      className={`${toneClass} w-full px-2.5 py-2 rounded-[9px] flex items-center justify-between gap-3 text-left text-[13.5px] cursor-pointer transition-all duration-150 ${
                        active
                          ? "bg-[var(--tone-bg)] text-[#252525] shadow-[0_1px_4px_-1px_var(--tone-shadow)]"
                          : "text-[var(--ink-primary)] hover:bg-[var(--tone-soft)]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`nb-icon-chip w-6 h-6 rounded-[6px] ${active ? "nb-icon-chip-surface" : ""}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span
                          className={`truncate ${active ? "font-semibold" : ""}`}
                        >
                          {item.label}
                        </span>
                      </span>
                      <span
                        className={`text-[11.5px] shrink-0 ${active ? "text-[#252525]/70" : "text-[var(--ink-faint)]"}`}
                      >
                        {item.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
        <div className="px-3.5 py-2 border-t border-[var(--border-light)] bg-[var(--bg-sidebar)] flex items-center gap-4 text-[11px] text-[var(--ink-secondary)]">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>ESC Close</span>
        </div>
      </div>
    </div>
  );
}
