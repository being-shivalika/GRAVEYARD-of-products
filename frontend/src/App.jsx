import { Routes, Route, Navigate } from 'react-router';
import { ArchiveProvider, useArchive } from './data/archiveStore';
import { WorldProvider } from './Components/world/WorldEffects';
import CharacterSprite from './Components/world/CharacterSprite';
import AppShell from './Components/Layout/AppShell';

import AuthPage from './pages/AuthPage';
import Overview from './pages/Overview';
import CompanyDetail from './pages/CompanyDetail';
import ProjectGraveyard from './pages/ProjectGraveyard';
import ProjectDetails from './pages/ProjectDetails';
import JobsHub from './pages/JobsHub';
import JobDetail from './pages/JobDetail';
import OpportunityDetail from './pages/OpportunityDetail';
import SkillToolbox from './pages/SkillToolbox';
import LearningLog from './pages/LearningLog';
import AllRecords from './pages/AllRecords';
import ArchiveView from './pages/ArchiveView';
import TasksHistory from './pages/TasksHistory';
import Settings from './pages/Settings';
import SecuritySettings from './pages/SecuritySettings';
import NotFound from './pages/NotFound';

function SessionSplash({ message }) {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-page)] flex flex-col items-center justify-center gap-3 px-4 text-center">
      <CharacterSprite name="friendly" className="w-20 h-20" animation="float" priority />
      <p className="font-display text-[20px] font-medium text-[var(--ink-primary)] tracking-[-0.02em]">
        Loading your workspace...
      </p>
      <span className="text-[13px] font-medium text-[var(--ink-muted)] max-w-xs">{message}</span>
    </div>
  );
}

function NetworkErrorState({ message, onRetry }) {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-page)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm ed-card p-7 text-center space-y-3.5 border-[var(--border-default)]">
        <CharacterSprite name="cloudEyes" className="w-24 h-20 mx-auto" animation="float-slow" priority />
        <h1 className="font-display text-[22px] font-semibold text-[var(--ink-primary)] leading-tight">
          Couldn&apos;t reach your workspace.
        </h1>
        <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
          {message || 'Cannot reach the server right now. Your session is safe — please retry.'}
        </p>
        <button type="button" onClick={onRetry} className="nb-btn-primary w-full min-h-[42px]">
          Retry connection
        </button>
      </div>
    </div>
  );
}

function ProtectedWorkspace({ children }) {
  const { user, authStatus, serverError, retryConnection } = useArchive();
  if (authStatus === 'checking_session') {
    return <SessionSplash message="Everything you're working towards, in one place." />;
  }
  if (authStatus === 'network_error') {
    return <NetworkErrorState message={serverError} onRetry={retryConnection} />;
  }
  if (authStatus !== 'authenticated' || !user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

function PublicAuthRoute({ mode }) {
  const { user, authStatus, serverError, retryConnection } = useArchive();
  if (authStatus === 'checking_session') {
    return <SessionSplash message="Preparing your workspace..." />;
  }
  if (authStatus === 'network_error') {
    return <NetworkErrorState message={serverError} onRetry={retryConnection} />;
  }
  if (authStatus === 'authenticated' && user) return <Navigate to="/" replace />;
  return <AuthPage initialMode={mode} />;
}

export default function App() {
  return (
    <ArchiveProvider>
      <WorldProvider>
        <Routes>
        {/* Authentication */}
        <Route path="/login" element={<PublicAuthRoute mode="login" />} />
        <Route path="/register" element={<PublicAuthRoute mode="register" />} />

        {/* Protected Workspace */}
        <Route path="/" element={<ProtectedWorkspace><Overview /></ProtectedWorkspace>} />
        <Route path="/tasks" element={<ProtectedWorkspace><TasksHistory /></ProtectedWorkspace>} />
        <Route path="/companies" element={<ProtectedWorkspace><JobsHub defaultTab="companies" /></ProtectedWorkspace>} />
        <Route path="/companies/:id" element={<ProtectedWorkspace><CompanyDetail /></ProtectedWorkspace>} />
        <Route path="/projects" element={<ProtectedWorkspace><ProjectGraveyard /></ProtectedWorkspace>} />
        <Route path="/graveyard" element={<ProtectedWorkspace><ArchiveView defaultTab="discontinued" /></ProtectedWorkspace>} />
        <Route path="/graveyard/discontinued" element={<ProtectedWorkspace><ArchiveView defaultTab="discontinued" /></ProtectedWorkspace>} />
        <Route path="/graveyard/achievements" element={<ProtectedWorkspace><ArchiveView defaultTab="achievements" /></ProtectedWorkspace>} />
        <Route path="/project/:slug" element={<ProtectedWorkspace><ProjectDetails /></ProtectedWorkspace>} />
        <Route path="/projects/:slug" element={<ProtectedWorkspace><ProjectDetails /></ProtectedWorkspace>} />
        <Route path="/jobs" element={<ProtectedWorkspace><JobsHub defaultTab="applications" /></ProtectedWorkspace>} />
        <Route path="/jobs/:id" element={<ProtectedWorkspace><JobDetail /></ProtectedWorkspace>} />
        <Route path="/opportunities" element={<ProtectedWorkspace><JobsHub defaultTab="opportunities" /></ProtectedWorkspace>} />
        <Route path="/opportunities/:id" element={<ProtectedWorkspace><OpportunityDetail /></ProtectedWorkspace>} />
        <Route path="/toolbox" element={<ProtectedWorkspace><SkillToolbox /></ProtectedWorkspace>} />
        <Route path="/learning" element={<ProtectedWorkspace><LearningLog /></ProtectedWorkspace>} />
        <Route path="/records" element={<ProtectedWorkspace><AllRecords /></ProtectedWorkspace>} />
        <Route path="/archive" element={<ProtectedWorkspace><ArchiveView defaultTab="discontinued" /></ProtectedWorkspace>} />
        <Route path="/settings" element={<ProtectedWorkspace><Settings /></ProtectedWorkspace>} />
        <Route path="/security" element={<ProtectedWorkspace><SecuritySettings /></ProtectedWorkspace>} />

        {/* Legacy redirects */}
        <Route path="/admin/*" element={<Navigate to="/" replace />} />
        <Route path="*" element={<ProtectedWorkspace><NotFound /></ProtectedWorkspace>} />
        </Routes>
      </WorldProvider>
    </ArchiveProvider>
  );
}
