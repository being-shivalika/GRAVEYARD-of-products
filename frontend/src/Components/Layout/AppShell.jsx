import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router";
import { useArchive } from "../../data/archiveStore";
import CharacterSprite from "../world/CharacterSprite";
import {
  IconEye,
  IconGrave,
  IconBuilding,
  IconVampire,
  IconLantern,
  IconToolbox,
  IconBook,
  IconArchiveBox,
  IconSettings,
  IconPlus,
  IconSearch,
  IconSidebar,
  IconMenu,
  IconX,
  IconLogOut,
  IconStar,
  IconCheckSquare,
} from "../ui/Icons";
import ConfirmModal from "../ui/ConfirmModal";
import ToastContainer from "../ui/Toast";
import CommandPalette from "../ui/CommandPalette";
import QuickAddModal from "../ui/QuickAddModal";
import EditRecordModal from "../ui/EditRecordModal";
import RecordPeekDrawer from "../ui/RecordPeekDrawer";
import InstallPrompt from "../ui/InstallPrompt";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "Overview", icon: IconEye, end: true },
      { to: "/tasks", label: "Tasks", icon: IconCheckSquare, countKey: "completedTasks" },
      { to: "/projects", label: "Projects", icon: IconGrave, countKey: "projects" },
    ],
  },
  {
    label: "Career",
    items: [
      {
        to: "/jobs",
        label: "Jobs",
        icon: IconVampire,
        countKey: "jobs",
        match: (loc) =>
          loc.pathname.startsWith("/jobs") ||
          loc.pathname.startsWith("/companies") ||
          loc.pathname.startsWith("/opportunities"),
        children: [
          {
            to: "/jobs",
            label: "Applications",
            icon: IconVampire,
            countKey: "jobs",
            match: (loc) => loc.pathname.startsWith("/jobs") && !loc.search.includes("tab="),
          },
          {
            to: "/jobs?tab=companies",
            label: "Companies",
            icon: IconBuilding,
            countKey: "companies",
            match: (loc) => loc.pathname.startsWith("/companies") || (loc.pathname === "/jobs" && loc.search.includes("tab=companies")),
          },
          {
            to: "/jobs?tab=dream-jobs",
            label: "Dream Jobs",
            icon: IconStar,
            countKey: "dreamJobs",
            match: (loc) => loc.pathname === "/jobs" && loc.search.includes("tab=dream-jobs"),
          },
          {
            to: "/jobs?tab=opportunities",
            label: "Opportunities",
            icon: IconLantern,
            countKey: "opportunities",
            match: (loc) => loc.pathname.startsWith("/opportunities") || (loc.pathname === "/jobs" && loc.search.includes("tab=opportunities")),
          },
        ],
      },
    ],
  },
  {
    label: "Development",
    items: [
      { to: "/toolbox", label: "Skills ", icon: IconToolbox, countKey: "skills" },
      { to: "/learning", label: "Learning Log", icon: IconBook, countKey: "learning" },
    ],
  },
  {
    label: "Graveyard",
    items: [
      {
        to: "/archive?tab=discontinued",
        label: "Discontinued",
        icon: IconArchiveBox,
        countKey: "archived",
        match: (loc) =>
          (loc.pathname.startsWith("/archive") || loc.pathname.startsWith("/graveyard")) &&
          !loc.search.includes("tab=achievements") &&
          !loc.pathname.endsWith("/achievements"),
      },
      {
        to: "/archive?tab=achievements",
        label: "Achievements",
        icon: IconStar,
        countKey: "achievements",
        match: (loc) =>
          loc.search.includes("tab=achievements") || loc.pathname.endsWith("/achievements"),
      },
    ],
  },
  {
    label: "Other",
    items: [
      { to: "/settings", label: "Settings", icon: IconSettings },
    ],
  },
];

const BOTTOM_NAV = [
  { to: "/", label: "Home", icon: IconEye, end: true },
  { to: "/projects", label: "Projects", icon: IconGrave },
  { to: "/jobs", label: "Jobs", icon: IconVampire },
  { to: "/archive", label: "Graveyard", icon: IconArchiveBox },
];

export default function AppShell({ children }) {
  const {
    user,
    logout,
    companies,
    projects,
    jobs,
    dreamJobs,
    opportunities,
    skills,
    learningLogs,
    tasks,
    achievements,
    settings,
    updateSettings,
    setCommandOpen,
    openQuickAdd,
  } = useArchive();
  const navigate = useNavigate();
  const location = useLocation();
  const mainScrollRef = useRef(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = Boolean(settings.sidebarCollapsed);

  // Reset main content scroll cleanly when changing routes (while sidebar stays put!)
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0 });
    }
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const counts = {
    companies: companies.length,
    projects: projects.filter((p) => !["Abandoned", "Archived"].includes(p.status)).length,
    jobs: jobs.filter((j) => !["Rejected", "Ghosted", "Withdrawn"].includes(j.status)).length,
    dreamJobs: dreamJobs.length,
    opportunities: opportunities.filter((o) => !["Rejected", "Expired", "Withdrawn", "Closed"].includes(o.status)).length,
    skills: skills.length,
    learning: learningLogs.length,
    completedTasks: tasks.filter((t) => Boolean(t.completed)).length,
    achievements: achievements.length,
    archived:
      projects.filter((p) => ["Abandoned", "Archived"].includes(p.status)).length +
      skills.filter((s) => s.learningStatus === "Discontinued").length +
      jobs.filter((j) => ["Rejected", "Ghosted", "Withdrawn"].includes(j.status)).length +
      opportunities.filter((o) => ["Rejected", "Expired", "Withdrawn", "Closed"].includes(o.status)).length,
  };

  const goals = Array.isArray(settings.goals) ? settings.goals : [];
  const totalMilestones = goals.reduce((acc, g) => acc + (g.milestones?.length || 0), 0);
  const doneMilestones = goals.reduce(
    (acc, g) => acc + (g.milestones?.filter((m) => m.completed).length || 0),
    0,
  );

  const isMoreActive = ["/tasks", "/companies", "/opportunities", "/toolbox", "/learning", "/records", "/settings"].some((p) =>
    location.pathname.startsWith(p),
  );

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login");
  };

  const renderSidebar = (isCollapsed, onNavigate) => (
    <div
      className={`flex flex-col h-full min-h-0 select-none safe-pt safe-pb bg-[var(--bg-sidebar)] ${
        isCollapsed ? "w-[68px]" : "w-full"
      }`}
    >
      {/* Brand header — Ghost + Tombstone pair */}
      <div
        className={`shrink-0 h-16 px-4 border-b border-[var(--border-default)] flex items-center ${
          isCollapsed ? "justify-center px-2" : "justify-between"
        }`}
      >
        {isCollapsed ? (
          <Link
            to="/"
            onClick={onNavigate}
            title={settings.archiveTitle || "Graveyard"}
            className="flex items-center justify-center"
          >
            <CharacterSprite name="friendly" className="w-8 h-8" softShadow priority />
          </Link>
        ) : (
          <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 min-w-0 group">
            <div className="relative w-10 h-9 shrink-0 flex items-end justify-center">
              <CharacterSprite
                name="gravestoneRip"
                className="w-6 h-7 -mr-2.5 opacity-90"
                softShadow
                priority
              />
              <CharacterSprite
                name="friendly"
                className="w-7 h-7 transition-transform duration-200 group-hover:-translate-y-0.5"
                softShadow
                priority
              />
            </div>
            <div className="min-w-0 leading-none">
              <div className="font-display text-[18px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] truncate">
                {settings.archiveTitle || "Graveyard"}
              </div>
              <div className="text-[10.5px] font-medium text-[var(--ink-muted)] mt-1 truncate">
                Personal Notebook
              </div>
            </div>
          </Link>
        )}
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            className="hidden lg:flex w-8 h-8 items-center justify-center rounded-[7px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <IconSidebar className="w-4 h-4" />
          </button>
        )}
      </div>

      {isCollapsed && (
        <button
          type="button"
          onClick={() => updateSettings({ sidebarCollapsed: false })}
          className="hidden lg:flex shrink-0 w-9 h-8 mx-auto mt-2.5 items-center justify-center rounded-[7px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
          title="Expand sidebar"
          aria-label="Expand sidebar"
        >
          <IconSidebar className="w-4 h-4" />
        </button>
      )}

      {/* Search & Primary Quick Add */}
      <div className={`shrink-0 px-3.5 pt-4 pb-3 space-y-2.5 ${isCollapsed ? "flex flex-col items-center px-2" : ""}`}>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setCommandOpen(true);
          }}
          className={`flex items-center ${
            isCollapsed
              ? "justify-center w-10 h-10"
              : "justify-between w-full min-h-[42px] lg:min-h-0 lg:h-[38px] px-3"
          } rounded-[8px] border border-[var(--border-default)] bg-white text-[13px] font-medium text-[var(--ink-secondary)] hover:border-[var(--gy-orange)] hover:text-[var(--ink-primary)] transition-all duration-180 cursor-pointer`}
          title="Search (Ctrl+K)"
        >
          <span className="flex items-center gap-2">
            <IconSearch className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Search...</span>}
          </span>
          {!isCollapsed && (
            <kbd className="hidden lg:inline font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] bg-[var(--bg-surface-alt)] text-[var(--ink-muted)] border border-[var(--border-default)] leading-none">
              ⌘K
            </kbd>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openQuickAdd("project");
          }}
          className={`nb-btn-primary ${
            isCollapsed ? "w-10 h-10 min-h-[40px] px-0" : "w-full justify-between px-3.5"
          }`}
          title="Quick Add"
        >
          <span className="flex items-center gap-2">
            <IconPlus className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Quick Add</span>}
          </span>
          {!isCollapsed && (
            <span className="w-2 h-2 rounded-full bg-[#FCD34D]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Independently scrollable Navigation */}
      <nav
        aria-label="Sidebar navigation"
        className={`flex-1 min-h-0 overflow-y-auto py-3 space-y-5 ${isCollapsed ? "px-2" : "px-3.5"}`}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <div className="px-2.5 mb-2 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-faint)]">
                {group.label}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.countKey ? counts[item.countKey] : undefined;
                const customActive = item.match ? item.match(location) : undefined;
                const renderLink = (entry, activeFlag) => (
                  <>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="nb-icon-chip w-[26px] h-[26px] rounded-[7px]">
                        <Icon className="w-[14px] h-[14px]" />
                      </span>
                      {!isCollapsed && <span className="truncate">{entry.label}</span>}
                    </span>
                    {!isCollapsed && badge !== undefined && badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-[5px] font-mono text-[10.5px] tabular-nums shrink-0 ${
                          activeFlag
                            ? "bg-[#FCD34D]/25 text-[#FCD34D] font-semibold"
                            : "text-[var(--ink-faint)]"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </>
                );
                return (
                  <div key={item.to} className="space-y-1">
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      title={isCollapsed ? item.label : undefined}
                      className={({ isActive }) => {
                        const active = customActive !== undefined ? customActive : isActive;
                        return `nb-nav-item ${
                          isCollapsed
                            ? "justify-center h-10 w-10 mx-auto"
                            : "justify-between px-2.5 py-2 min-h-[40px] lg:min-h-0 lg:h-[38px]"
                        } ${active ? "nb-nav-active" : ""}`;
                      }}
                    >
                      {({ isActive }) => renderLink(item, customActive !== undefined ? customActive : isActive)}
                    </NavLink>

                    {!isCollapsed && Array.isArray(item.children) && (
                      <div className="ml-4 pl-2.5 border-l border-[var(--border-default)] space-y-0.5">
                        {item.children.map((sub) => {
                          const SubIcon = sub.icon;
                          const subActive = sub.match ? sub.match(location) : false;
                          const subCount = sub.countKey ? counts[sub.countKey] : undefined;
                          return (
                            <Link
                              key={sub.to}
                              to={sub.to}
                              onClick={onNavigate}
                              className={`flex items-center justify-between px-2.5 py-1.5 rounded-[7px] text-[12.5px] transition-colors ${
                                subActive
                                  ? "bg-[#FEF3C7] text-[#5A3E0A] font-semibold"
                                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <SubIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                <span className="truncate">{sub.label}</span>
                              </span>
                              {subCount !== undefined && subCount > 0 && (
                                <span className="font-mono text-[10.5px] tabular-nums opacity-70">{subCount}</span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Subtle Milestones Status Chip */}
      {!isCollapsed && totalMilestones > 0 && (
        <div className="shrink-0 px-3.5 pb-2.5">
          <Link
            to="/#milestones"
            onClick={onNavigate}
            className="block rounded-[10px] bg-white border border-[var(--border-default)] p-3 hover:border-[var(--gy-orange)] transition-colors"
          >
            <div className="flex items-center justify-between text-[11.5px] mb-1.5">
              <span className="font-semibold text-[var(--ink-primary)]">Milestones</span>
              <span className="font-mono text-[11px] text-[#7A4A12] font-semibold tabular-nums">
                {doneMilestones} / {totalMilestones}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D99543] transition-all duration-500"
                style={{ width: `${Math.round((doneMilestones / totalMilestones) * 100)}%` }}
              />
            </div>
          </Link>
        </div>
      )}

      {/* Account Footer — always pinned at bottom of viewport */}
      <div className="shrink-0 p-3.5 border-t border-[var(--border-default)] bg-[var(--bg-sidebar)]">
        {isCollapsed ? (
          <button
            type="button"
            onClick={handleLogout}
            className="w-10 h-10 mx-auto flex items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)] transition-colors cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <IconLogOut className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-[9px] hover:bg-[var(--bg-hover)] transition-colors">
            <Link to="/settings" onClick={onNavigate} className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-[8px] bg-[#242424] text-[#FCD34D] text-[12px] font-semibold flex items-center justify-center shrink-0">
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate leading-tight">
                  {user?.name || "User"}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate leading-tight mt-0.5">
                  {user?.email}
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-8 h-8 flex items-center justify-center rounded-[7px] text-[var(--ink-secondary)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] cursor-pointer shrink-0 transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <IconLogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    /* Locked viewport height on desktop ensures sidebar NEVER scrolls away with the page */
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden bg-[var(--bg-page)] text-[var(--ink-primary)] flex">
      {/* Desktop Fixed-Height Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] h-[100dvh] overflow-hidden transition-[width] duration-200 ${
          collapsed ? "w-[68px]" : "w-[254px]"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#242424]/30 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[286px] max-w-[85vw] bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] h-full shadow-[var(--shadow-popover)] animate-slide-in-right">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3.5 z-20 w-8 h-8 flex items-center justify-center rounded-[7px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
              aria-label="Close navigation"
            >
              <IconX className="w-4 h-4" />
            </button>
            {renderSidebar(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Independently Scrolling Main Content Area */}
      <div
        ref={mainScrollRef}
        className="flex-1 min-w-0 flex flex-col min-h-[100dvh] lg:h-[100dvh] lg:overflow-y-auto overflow-x-hidden bg-[var(--bg-page)]"
      >
        {/* Compact Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 safe-pt bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-default)]">
          <div className="h-14 px-4 flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2 min-w-0">
              <CharacterSprite name="friendly" className="w-7 h-7 shrink-0" softShadow priority />
              <span className="font-display text-[18px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] truncate">
                {settings.archiveTitle || "Graveyard"}
              </span>
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-[8px] border border-[var(--border-default)] bg-white text-[var(--ink-primary)] cursor-pointer"
                aria-label="Search"
              >
                <IconSearch className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openQuickAdd("project")}
                className="nb-btn-primary h-9 min-h-[36px] px-3.5 text-[13px]"
                aria-label="Quick add"
              >
                <IconPlus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </header>

        <InstallPrompt />

        <main className="flex-1 w-full pb-[calc(88px+var(--safe-bottom))] lg:pb-16">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Primary navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F8F6]/96 backdrop-blur-md border-t border-[var(--border-default)] safe-pb"
        >
          <div className="grid grid-cols-5 h-[64px] max-w-lg mx-auto px-1.5">
            {BOTTOM_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center gap-1 min-h-[44px] text-[10.5px] transition-colors ${
                      isActive ? "nb-bottom-nav-active" : "text-[var(--ink-secondary)] font-medium"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-10 h-7 rounded-[8px] flex items-center justify-center transition-all duration-200 ${
                          isActive ? "nb-bottom-nav-pill" : "bg-transparent"
                        }`}
                      >
                        <Icon className="w-[17px] h-[17px]" />
                      </span>
                      <span className="leading-none">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] text-[10.5px] transition-colors cursor-pointer ${
                isMoreActive || mobileOpen ? "nb-bottom-nav-active" : "text-[var(--ink-secondary)] font-medium"
              }`}
              aria-label="More sections"
            >
              <span
                className={`w-10 h-7 rounded-[8px] flex items-center justify-center transition-all duration-200 ${
                  isMoreActive || mobileOpen ? "nb-bottom-nav-pill" : "bg-transparent"
                }`}
              >
                <IconMenu className="w-[17px] h-[17px]" />
              </span>
              <span className="leading-none">More</span>
            </button>
          </div>
        </nav>
      </div>

      <CommandPalette />
      <QuickAddModal />
      <EditRecordModal />
      <RecordPeekDrawer />
      <ConfirmModal />
      <ToastContainer />
    </div>
  );
}
