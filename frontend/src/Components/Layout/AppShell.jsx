import { useState } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router";
import { useArchive } from "../../data/archiveStore";
import { getToneClass } from "../../utils/pastelTokens";
import {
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
  IconSearch,
  IconSidebar,
  IconMenu,
  IconX,
  IconLogOut,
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
    primary: true,
    items: [
      { to: "/", label: "Overview", icon: IconEye, tone: "lavender", end: true },
      { to: "/projects", label: "Projects", icon: IconGrave, tone: "lavender", countKey: "projects" },
      { to: "/jobs", label: "Jobs", icon: IconVampire, tone: "blue", countKey: "jobs" },
      { to: "/opportunities", label: "Opportunities", icon: IconLantern, tone: "sage", countKey: "opportunities" },
      { to: "/companies", label: "Companies", icon: IconBuilding, tone: "blue", countKey: "companies" },
    ],
  },
  {
    label: "Development",
    primary: false,
    items: [
      { to: "/toolbox", label: "Skills", icon: IconToolbox, tone: "butter", countKey: "skills" },
      { to: "/learning", label: "Learning Log", icon: IconBook, tone: "rose", countKey: "learning" },
    ],
  },
  {
    label: "System",
    primary: false,
    items: [
      { to: "/records", label: "All Records", icon: IconLayers, tone: "lavender" },
      { to: "/archive", label: "Archive", icon: IconArchiveBox, tone: "rose", countKey: "archived" },
      { to: "/settings", label: "Settings", icon: IconSettings, tone: "butter" },
    ],
  },
];

const BOTTOM_NAV = [
  { to: "/", label: "Home", icon: IconEye, tone: "lavender", end: true },
  { to: "/projects", label: "Projects", icon: IconGrave, tone: "lavender" },
  { to: "/jobs", label: "Jobs", icon: IconVampire, tone: "blue" },
  { to: "/opportunities", label: "Opps", icon: IconLantern, tone: "sage" },
];

export default function AppShell({ children }) {
  const {
    user,
    logout,
    companies,
    projects,
    jobs,
    opportunities,
    skills,
    learningLogs,
    settings,
    updateSettings,
    setCommandOpen,
    openQuickAdd,
  } = useArchive();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = Boolean(settings.sidebarCollapsed);

  const counts = {
    companies: companies.length,
    projects: projects.filter(
      (p) => !["Abandoned", "Archived"].includes(p.status),
    ).length,
    jobs: jobs.filter(
      (j) => !["Rejected", "Ghosted", "Withdrawn"].includes(j.status),
    ).length,
    opportunities: opportunities.filter(
      (o) => !["Rejected", "Expired", "Withdrawn"].includes(o.status),
    ).length,
    skills: skills.length,
    learning: learningLogs.length,
    archived:
      projects.filter((p) => ["Abandoned", "Archived"].includes(p.status))
        .length +
      jobs.filter((j) =>
        ["Rejected", "Ghosted", "Withdrawn"].includes(j.status),
      ).length +
      opportunities.filter((o) =>
        ["Rejected", "Expired", "Withdrawn"].includes(o.status),
      ).length,
  };

  const moreTone = location.pathname.startsWith("/companies")
    ? "blue"
    : location.pathname.startsWith("/toolbox") || location.pathname.startsWith("/settings")
    ? "butter"
    : location.pathname.startsWith("/learning") || location.pathname.startsWith("/archive")
    ? "rose"
    : "lavender";

  const isMoreActive = [
    "/companies",
    "/toolbox",
    "/learning",
    "/records",
    "/archive",
    "/settings",
  ].some((p) => location.pathname.startsWith(p));

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login");
  };

  const renderSidebar = (isCollapsed, onNavigate) => (
    <div
      className={`flex flex-col h-full select-none safe-pt safe-pb bg-[var(--bg-sidebar)] ${
        isCollapsed ? "w-[60px]" : "w-full"
      }`}
    >
      {/* Brand header */}
      <div
        className={`h-13 px-3 border-b border-[var(--border-default)] flex items-center ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        {isCollapsed ? (
          <Link
            to="/"
            onClick={onNavigate}
            title={settings.archiveTitle || "Graveyard"}
          >
            <img
              src="/icons/logo.png"
              alt="Graveyard"
              className="w-6 h-6 rounded-[5px] shrink-0"
            />
          </Link>
        ) : (
          <Link
            to="/"
            onClick={onNavigate}
            className="flex items-center gap-2 min-w-0 pl-0.5"
          >
            <img
              src="/icons/logo.png"
              alt=""
              className="w-6 h-6 rounded-[5px] shrink-0"
            />
            <span className="text-[13.5px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] truncate">
              {settings.archiveTitle || "Graveyard"}
            </span>
          </Link>
        )}
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            className="hidden lg:flex w-7 h-7 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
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
          className="hidden lg:flex w-9 h-7 mx-auto mt-2 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
          title="Expand sidebar"
          aria-label="Expand sidebar"
        >
          <IconSidebar className="w-4 h-4" />
        </button>
      )}

      {/* Search & Quick Add */}
      <div
        className={`px-2.5 pt-3 pb-2 space-y-2 ${isCollapsed ? "flex flex-col items-center px-2" : ""}`}
      >
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setCommandOpen(true);
          }}
          className={`tone-blue flex items-center ${
            isCollapsed
              ? "justify-center w-9 h-9"
              : "justify-between w-full min-h-[40px] lg:min-h-0 lg:h-[36px] px-2"
          } rounded-[9px] border border-[#B0CAE2] bg-[#EBF2F9] text-[13px] font-medium text-[#252525] hover:bg-[#D0E2F2] hover:border-[#5C87AF] hover:shadow-[0_4px_10px_-4px_rgba(92,135,175,0.28)] active:scale-[0.985] transition-all duration-200 cursor-pointer`}
          title="Search (Ctrl+K)"
        >
          <span className="flex items-center gap-2">
            <span className="nb-icon-chip nb-icon-chip-surface w-[22px] h-[22px] rounded-[6px]">
              <IconSearch className="w-3.5 h-3.5 shrink-0" />
            </span>
            {!isCollapsed && <span>Search...</span>}
          </span>
          {!isCollapsed && (
            <kbd className="hidden lg:inline font-mono text-[10px] px-1.5 py-0.5 rounded-[5px] bg-white/85 text-[#263D52] border border-[#B0CAE2] leading-none">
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
          className={`nb-btn-lavender ${
            isCollapsed ? "w-9 h-9 min-h-[36px] px-0" : "w-full justify-start px-2.5"
          }`}
          title="Quick Add"
        >
          <IconPlus className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Quick Add</span>}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Sidebar navigation"
        className={`flex-1 overflow-y-auto py-2 space-y-5 ${
          isCollapsed ? "px-2" : "px-2.5"
        }`}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                {group.label}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.countKey ? counts[item.countKey] : undefined;
                const toneClass = getToneClass(item.tone);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `nb-nav-item ${toneClass} ${
                        isCollapsed
                          ? "nb-nav-item-collapsed justify-center h-9 w-9 mx-auto"
                          : "justify-between px-2 py-1.5 min-h-[40px] lg:min-h-0 lg:h-[38px]"
                      } ${isActive ? "nb-nav-active" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`nb-icon-chip w-[26px] h-[26px] rounded-[7px] ${
                              isActive ? "nb-icon-chip-surface" : ""
                            }`}
                          >
                            <Icon className="w-[14px] h-[14px]" />
                          </span>
                          {!isCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!isCollapsed && badge !== undefined && badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-[5px] font-mono text-[10.5px] tabular-nums shrink-0 ${
                              isActive
                                ? "bg-white/75 text-[#252525] font-semibold"
                                : "text-[var(--ink-secondary)]"
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-2.5 border-t border-[var(--border-default)]">
        {isCollapsed ? (
          <button
            type="button"
            onClick={handleLogout}
            className="w-9 h-9 mx-auto flex items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:bg-[#EBCFD7] hover:text-[#562C37] transition-colors cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <IconLogOut className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[9px] hover:bg-[#F0EAF9]/70 transition-colors">
            <Link
              to="/settings"
              onClick={onNavigate}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-7 h-7 rounded-[7px] bg-[#DCCCF2] border border-[#C5AEE5] text-[#252525] text-[11px] font-semibold flex items-center justify-center shrink-0">
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate leading-tight">
                  {user?.name || "User"}
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)] truncate leading-tight">
                  {user?.email}
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-7 h-7 flex items-center justify-center rounded-[7px] text-[var(--ink-secondary)] hover:text-[#562C37] hover:bg-[#EBCFD7] cursor-pointer shrink-0 transition-colors"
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
    <div className="min-h-full bg-[var(--bg-page)] text-[var(--ink-primary)] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] sticky top-0 h-screen transition-[width] duration-180 ${
          collapsed ? "w-[60px]" : "w-[236px]"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#252525]/28 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] h-full shadow-[var(--shadow-popover)] animate-slide-in-right">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 z-20 w-8 h-8 flex items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
              aria-label="Close navigation"
            >
              <IconX className="w-4 h-4" />
            </button>
            {renderSidebar(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen bg-[var(--bg-page)]">
        {/* Compact Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 safe-pt bg-[var(--bg-surface)]/95 backdrop-blur-sm border-b border-[var(--border-default)]">
          <div className="h-13 px-4 flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2 min-w-0">
              <img
                src="/icons/logo.png"
                alt="Graveyard"
                className="w-6 h-6 rounded-[5px] shrink-0"
              />
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] truncate">
                {settings.archiveTitle || "Graveyard"}
              </span>
            </Link>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-[9px] border border-[#B0CAE2] bg-[#D0E2F2] text-[#252525] hover:bg-[#B8D2EA] active:scale-[0.96] transition-all cursor-pointer"
                aria-label="Search"
              >
                <IconSearch className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openQuickAdd("project")}
                className="nb-btn-lavender h-9 min-h-[36px] px-3 text-[13px]"
                aria-label="Quick add"
              >
                <IconPlus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>
          </div>
        </header>

        <InstallPrompt />

        {/* Page Container */}
        <main className="flex-1 w-full pb-[calc(76px+var(--safe-bottom))] lg:pb-12">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Primary navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F5F3ED]/96 backdrop-blur-md border-t border-[var(--border-default)] safe-pb"
        >
          <div className="grid grid-cols-5 h-[62px] max-w-lg mx-auto px-1">
            {BOTTOM_NAV.map((item) => {
              const Icon = item.icon;
              const toneClass = getToneClass(item.tone);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `${toneClass} relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10.5px] transition-colors ${
                      isActive
                        ? "nb-bottom-nav-active"
                        : "text-[var(--ink-secondary)] font-medium"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-10 h-7 rounded-[9px] flex items-center justify-center transition-all duration-200 ${
                          isActive
                            ? "nb-bottom-nav-pill"
                            : "bg-transparent hover:bg-[var(--tone-soft)]"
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
              className={`${getToneClass(moreTone)} relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10.5px] transition-colors cursor-pointer ${
                isMoreActive || mobileOpen
                  ? "nb-bottom-nav-active"
                  : "text-[var(--ink-secondary)] font-medium"
              }`}
              aria-label="More sections"
            >
              <span
                className={`w-10 h-7 rounded-[9px] flex items-center justify-center transition-all duration-200 ${
                  isMoreActive || mobileOpen
                    ? "nb-bottom-nav-pill"
                    : "bg-transparent hover:bg-[var(--tone-soft)]"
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
