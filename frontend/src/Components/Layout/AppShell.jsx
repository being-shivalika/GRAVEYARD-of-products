import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router';
import { useArchive } from '../../data/archiveStore';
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
} from '../ui/Icons';
import ConfirmModal from '../ui/ConfirmModal';
import ToastContainer from '../ui/Toast';
import CommandPalette from '../ui/CommandPalette';
import QuickAddModal from '../ui/QuickAddModal';
import RecordPeekDrawer from '../ui/RecordPeekDrawer';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Overview', icon: IconEye, end: true },
      { to: '/projects', label: 'Projects', icon: IconGrave, countKey: 'projects' },
      { to: '/companies', label: 'Companies', icon: IconBuilding, countKey: 'companies' },
      { to: '/jobs', label: 'Job Applications', icon: IconVampire, countKey: 'jobs' },
      { to: '/opportunities', label: 'Opportunities', icon: IconLantern, countKey: 'opportunities' },
    ],
  },
  {
    label: 'Development',
    items: [
      { to: '/toolbox', label: 'Skills', icon: IconToolbox, countKey: 'skills' },
      { to: '/learning', label: 'Learning Log', icon: IconBook, countKey: 'learning' },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/records', label: 'All Records', icon: IconLayers },
      { to: '/archive', label: 'Archive', icon: IconArchiveBox, countKey: 'archived' },
      { to: '/settings', label: 'Settings', icon: IconSettings },
    ],
  },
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

  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = Boolean(settings.sidebarCollapsed);

  const counts = {
    companies: companies.length,
    projects: projects.filter((p) => !['Abandoned', 'Archived'].includes(p.status)).length,
    jobs: jobs.filter((j) => !['Rejected', 'Ghosted', 'Withdrawn'].includes(j.status)).length,
    opportunities: opportunities.filter((o) => !['Rejected', 'Expired', 'Withdrawn'].includes(o.status)).length,
    skills: skills.length,
    learning: learningLogs.length,
    archived:
      projects.filter((p) => ['Abandoned', 'Archived'].includes(p.status)).length +
      jobs.filter((j) => ['Rejected', 'Ghosted', 'Withdrawn'].includes(j.status)).length +
      opportunities.filter((o) => ['Rejected', 'Expired', 'Withdrawn'].includes(o.status)).length,
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebar = (isCollapsed, onNavigate) => (
    <div className="flex flex-col h-full select-none">
      {/* Brand + collapse toggle */}
      <div className={`h-12 px-3 border-b border-[#ecece7] flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
        {!isCollapsed && (
          <Link to="/" onClick={onNavigate} className="flex items-center gap-2 min-w-0 pl-1">
            <IconGrave className="w-4 h-4 text-[#1c1c1a] shrink-0" />
            <span className="text-[13px] font-semibold tracking-tight text-[#1c1c1a] truncate">
              {settings.archiveTitle || 'Graveyard'}
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
          className="hidden lg:flex w-7 h-7 items-center justify-center rounded text-[#7c7c74] hover:text-[#1c1c1a] hover:bg-[#efefec] cursor-pointer"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <IconSidebar className="w-4 h-4" />
        </button>
      </div>

      {/* Global Search + Quick Add */}
      <div className={`px-2.5 pt-3 pb-2 space-y-1.5 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
        <button
          type="button"
          onClick={() => { onNavigate?.(); setCommandOpen(true); }}
          className={`flex items-center ${isCollapsed ? 'justify-center w-9 h-8' : 'justify-between w-full h-8 px-2.5'} rounded-md border border-[#e3e3de] bg-white text-xs text-[#7c7c74] hover:text-[#1c1c1a] hover:border-[#cfcfc8] cursor-pointer`}
          title="Search (Ctrl+K)"
        >
          <span className="flex items-center gap-2">
            <IconSearch className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Search</span>}
          </span>
          {!isCollapsed && <kbd className="font-mono text-[10px] px-1 rounded bg-[#f4f4f1] text-[#8c8c84]">⌘K</kbd>}
        </button>

        <button
          type="button"
          onClick={() => { onNavigate?.(); openQuickAdd('job'); }}
          className={`nb-btn-primary ${isCollapsed ? 'w-9 px-0' : 'w-full'}`}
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
                      `flex items-center ${isCollapsed ? 'justify-center h-8 w-9 mx-auto' : 'justify-between px-2.5 h-8'} rounded-md text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#eaeae5] text-[#1c1c1a] font-medium'
                          : 'text-[#5c5c56] hover:text-[#1c1c1a] hover:bg-[#efefec]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 opacity-80" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isCollapsed && badge !== undefined && badge > 0 && (
                      <span className="font-mono text-[10px] text-[#8a8a82]">{badge}</span>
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
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-white border border-[#e8e8e3]">
            <Link to="/settings" onClick={onNavigate} className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-[#1c1c1a] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                {(user?.name || 'U').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#1c1c1a] truncate">{user?.name || 'User'}</div>
                <div className="text-[10px] text-[#84847c] truncate">{user?.email}</div>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded text-[#7c7c74] hover:text-[#9f1239] hover:bg-[#fff1f2] cursor-pointer shrink-0"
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
    <div className="min-h-screen bg-white text-[#1c1c1a] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[#f7f7f5] border-r border-[#e8e8e3] sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[60px]' : 'w-[240px]'
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/25" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#f7f7f5] border-r border-[#e5e5e0] h-full shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded text-[#7c7c74] hover:text-[#1c1c1a]"
            >
              <IconX className="w-4 h-4" />
            </button>
            {renderSidebar(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen bg-white">
        <header className="lg:hidden sticky top-0 z-30 h-12 px-3 bg-white/95 backdrop-blur border-b border-[#e8e8e3] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMobileOpen(true)} className="p-1.5 rounded text-[#52524c]" aria-label="Menu">
              <IconMenu className="w-4 h-4" />
            </button>
            <Link to="/" className="text-sm font-semibold text-[#1c1c1a]">{settings.archiveTitle || 'Graveyard'}</Link>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setCommandOpen(true)} className="nb-btn-secondary h-7 px-2"><IconSearch className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => openQuickAdd('job')} className="nb-btn-primary h-7 px-2.5"><IconPlus className="w-3 h-3" /> Add</button>
          </div>
        </header>

        <main className="flex-1 w-full">{children}</main>
      </div>

      <CommandPalette />
      <QuickAddModal />
      <RecordPeekDrawer />
      <ConfirmModal />
      <ToastContainer />
    </div>
  );
}
