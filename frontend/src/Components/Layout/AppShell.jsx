import { useState } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router";
import { useArchive } from "../../data/archiveStore";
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
import RecordPeekDrawer from "../ui/RecordPeekDrawer";
import InstallPrompt from "../ui/InstallPrompt";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "Overview", icon: IconEye, end: true },
      {
        to: "/projects",
        label: "Projects",
        icon: IconGrave,
        countKey: "projects",
      },
      {
        to: "/companies",
        label: "Companies",
        icon: IconBuilding,
        countKey: "companies",
      },
      {
        to: "/jobs",
        label: "Job Applications",
        icon: IconVampire,
        countKey: "jobs",
      },
      {
        to: "/opportunities",
        label: "Opportunities",
        icon: IconLantern,
        countKey: "opportunities",
      },
    ],
  },
  {
    label: "Development",
    items: [
      {
        to: "/toolbox",
        label: "Skills",
        icon: IconToolbox,
        countKey: "skills",
      },
      {
        to: "/learning",
        label: "Learning Log",
        icon: IconBook,
        countKey: "learning",
      },
    ],
  },
  {
    label: "Management",
    items: [
      { to: "/records", label: "All Records", icon: IconLayers },
      {
        to: "/archive",
        label: "Archive",
        icon: IconArchiveBox,
        countKey: "archived",
      },
      { to: "/settings", label: "Settings", icon: IconSettings },
    ],
  },
];

const BOTTOM_NAV = [
  { to: "/", label: "Home", icon: IconEye, end: true },
  { to: "/projects", label: "Projects", icon: IconGrave },
  { to: "/jobs", label: "Jobs", icon: IconVampire },
  { to: "/opportunities", label: "Opps", icon: IconLantern },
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
    <div className="flex flex-col h-full select-none safe-pt safe-pb fixed ">
      {/* Brand + collapse toggle */}
      <div
        className={`h-14 lg:h-12 px-3 border-b border-[#ecece7] flex items-center ${isCollapsed ? "justify-center gap-1" : "justify-between"}`}
      >
        {isCollapsed ? (
          <Link
            to="/"
            onClick={onNavigate}
            title={settings.archiveTitle || "Graveyard of Ideas"}
          >
            <img
              src="/icons/logo.png"
              alt="Graveyard"
              className="w-7 h-7 rounded-[7px] shrink-0"
            />
          </Link>
        ) : (
          <Link
            to="/"
            onClick={onNavigate}
            className="flex items-center gap-2.5 min-w-0 pl-0.5"
          >
            <img
              src="/icons/logo.png"
              alt=""
              className="w-7 h-7 rounded-[7px] shrink-0"
            />
            <span className="text-[13px] font-semibold tracking-tight text-[#111110] truncate">
              {settings.archiveTitle || "Graveyard"}
            </span>
          </Link>
        )}
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            className="hidden lg:flex w-7 h-7 items-center justify-center rounded text-[#7c7c74] hover:text-[#111110] hover:bg-[#efefec] cursor-pointer"
            title="Collapse sidebar"
          >
            <IconSidebar className="w-4 h-4" />
          </button>
        )}
      </div>
      {isCollapsed && (
        <button
          type="button"
          onClick={() => updateSettings({ sidebarCollapsed: false })}
          className="hidden lg:flex w-9 h-7 mx-auto mt-2 items-center justify-center rounded text-[#7c7c74] hover:text-[#111110] hover:bg-[#efefec] cursor-pointer"
          title="Expand sidebar"
        >
          <IconSidebar className="w-4 h-4" />
        </button>
      )}

      {/* Global Search + Quick Add */}
      <div
        className={`px-2.5 pt-3 pb-2 space-y-1.5 ${isCollapsed ? "flex flex-col items-center" : ""}`}
      >
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setCommandOpen(true);
          }}
          className={`flex items-center ${isCollapsed ? "justify-center w-9 h-8" : "justify-between w-full min-h-[40px] lg:min-h-0 lg:h-8 px-2.5"} rounded-md border border-[#e3e3de] bg-white text-xs text-[#7c7c74] hover:text-[#1c1c1a] hover:border-[#cfcfc8] cursor-pointer`}
          title="Search (Ctrl+K)"
        >
          <span className="flex items-center gap-2">
            <IconSearch className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Search</span>}
          </span>
          {!isCollapsed && (
            <kbd className="hidden lg:inline font-mono text-[10px] px-1 rounded bg-[#f4f4f1] text-[#8c8c84]">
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
          className={`nb-btn-primary ${isCollapsed ? "w-9 px-0" : "w-full"}`}
          title="Quick Add"
        >
          <IconPlus className="w-3.5 h-3.5 shrink-0" />
          {!isCollapsed && <span>Quick Add</span>}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <div className="px-2.5 mb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8f8f87]">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.countKey ? counts[item.countKey] : undefined;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center ${isCollapsed ? "justify-center h-8 w-9 mx-auto" : "justify-between px-2.5 min-h-[42px] lg:min-h-0 lg:h-8"} rounded-md text-[13px] transition-colors ${
                        isActive
                          ? "nb-nav-active"
                          : "text-[#5c5c56] hover:text-[#1c1c1a] hover:bg-[#efefec]"
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 opacity-80" />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!isCollapsed && badge !== undefined && badge > 0 && (
                      <span className="font-mono text-[10px] text-[#8a8a82]">
                        {badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User profile & Logout */}
      <div className="p-2.5 border-t border-[#ecece7]">
        {isCollapsed ? (
          <button
            type="button"
            onClick={handleLogout}
            className="w-9 h-8 mx-auto flex items-center justify-center rounded-md text-[#6c6c65] hover:bg-[#efefec] hover:text-[#9f1239] cursor-pointer"
            title="Sign out"
          >
            <IconLogOut className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 px-2 py-2 lg:py-1.5 rounded-md bg-white border border-[#e8e8e3]">
            <Link
              to="/settings"
              onClick={onNavigate}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-7 h-7 lg:w-6 lg:h-6 rounded-full bg-[#1c1c1a] text-white text-[11px] lg:text-[10px] font-semibold flex items-center justify-center shrink-0">
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#1c1c1a] truncate">
                  {user?.name || "User"}
                </div>
                <div className="text-[10px] text-[#84847c] truncate">
                  {user?.email}
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-9 h-9 lg:w-7 lg:h-7 flex items-center justify-center rounded text-[#7c7c74] hover:text-[#9f1239] hover:bg-[#fff1f2] cursor-pointer shrink-0"
              title="Sign out"
              aria-label="Sign out"
            >
              <IconLogOut className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-full bg-white text-[#1c1c1a] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[#f7f7f5] border-r border-[#e8e8e3] sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? "w-[60px]" : "w-[240px]"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Secondary Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#f7f7f5] border-r border-[#e5e5e0] h-full shadow-2xl animate-slide-in-right">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-2.5 right-2.5 w-10 h-10 flex items-center justify-center rounded-md text-[#7c7c74] hover:text-[#1c1c1a] hover:bg-[#efefec]"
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
        {/* Compact Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-30 safe-pt bg-[var(--bg-page)]/95 backdrop-blur-sm border-b border-[var(--border-light)]/70">
          <div className="h-14 px-4 flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/icons/logo.png"
                alt="Graveyard"
                className="w-8 h-8 rounded-[9px] shrink-0"
              />
              <span className="text-[16px] font-semibold tracking-tight text-[var(--ink-primary)] truncate">
                {settings.archiveTitle || "Graveyard"}
              </span>
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] active:scale-95 transition"
                aria-label="Search"
              >
                <IconSearch className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => openQuickAdd("project")}
                className="h-10 px-3.5 flex items-center gap-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium hover:bg-[var(--accent-hover)] active:scale-95 transition"
                aria-label="Quick add"
              >
                <IconPlus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </header>

        {/* Subtle Mobile PWA Install Banner */}
        <InstallPrompt />

        {/* Page Container (extra bottom padding on mobile for bottom navigation bar) */}
        <main className="flex-1 w-full pb-[calc(82px+var(--safe-bottom))] lg:pb-10">
          {children}
        </main>

        {/* Compact Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-sm border-t border-[var(--border-light)] safe-pb"
        >
          <div className="grid grid-cols-5 h-[66px] max-w-lg mx-auto px-1">
            {BOTTOM_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium transition-colors ${
                      isActive
                        ? "text-[var(--ink-primary)]"
                        : "text-[var(--ink-faint)] active:text-[var(--ink-primary)]"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex items-center justify-center w-12 h-7 rounded-full transition-colors ${
                          isActive
                            ? "nb-bottom-nav-pill text-[var(--pastel-lavender-ink)]"
                            : ""
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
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
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                isMoreActive || mobileOpen
                  ? "text-[var(--ink-primary)]"
                  : "text-[var(--ink-faint)] active:text-[var(--ink-primary)]"
              }`}
              aria-label="More sections"
            >
              <span
                className={`flex items-center justify-center w-12 h-7 rounded-full transition-colors ${
                  isMoreActive || mobileOpen
                    ? "nb-bottom-nav-pill text-[var(--pastel-lavender-ink)]"
                    : ""
                }`}
              >
                <IconMenu className="w-[18px] h-[18px]" />
              </span>
              <span className="leading-none">More</span>
            </button>
          </div>
        </nav>
      </div>

      <CommandPalette />
      <QuickAddModal />
      <RecordPeekDrawer />
      <ConfirmModal />
      <ToastContainer />
    </div>
  );
}
