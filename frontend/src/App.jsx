import { Routes, Route, Navigate } from 'react-router';
import { ArchiveProvider, useArchive } from './data/archiveStore';
import AppShell from './Components/Layout/AppShell';

import AuthPage from './pages/AuthPage';
import Overview from './pages/Overview';
import CompaniesDirectory from './pages/CompaniesDirectory';
import CompanyDetail from './pages/CompanyDetail';
import ProjectGraveyard from './pages/ProjectGraveyard';
import ProjectDetails from './pages/ProjectDetails';
import JobArchive from './pages/JobArchive';
import JobDetail from './pages/JobDetail';
import OpportunityHunt from './pages/OpportunityHunt';
import OpportunityDetail from './pages/OpportunityDetail';
import SkillToolbox from './pages/SkillToolbox';
import LearningLog from './pages/LearningLog';
import AllRecords from './pages/AllRecords';
import ArchiveView from './pages/ArchiveView';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

function SessionSplash({ message }) {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-surface-alt)] flex flex-col items-center justify-center gap-3 px-4 text-center">
      <img src="/icons/logo.png" alt="Graveyard of Ideas" className="w-11 h-11 rounded-xl" />
      <span className="text-xs font-mono text-[var(--ink-muted)]">{message}</span>
    </div>
  );
}

function NetworkErrorState({ message, onRetry }) {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-surface-alt)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 text-center space-y-3">
        <img src="/icons/logo.png" alt="Graveyard of Ideas" className="w-11 h-11 rounded-xl mx-auto" />
        <h1 className="text-base font-semibold text-[var(--ink-primary)]">Connection interrupted</h1>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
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
    return <SessionSplash message="Restoring workspace..." />;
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
    return <SessionSplash message="Checking session..." />;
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
      <Routes>
        {/* Authentication */}
        <Route path="/login" element={<PublicAuthRoute mode="login" />} />
        <Route path="/register" element={<PublicAuthRoute mode="register" />} />

        {/* Protected Workspace */}
        <Route path="/" element={<ProtectedWorkspace><Overview /></ProtectedWorkspace>} />
        <Route path="/companies" element={<ProtectedWorkspace><CompaniesDirectory /></ProtectedWorkspace>} />
        <Route path="/companies/:id" element={<ProtectedWorkspace><CompanyDetail /></ProtectedWorkspace>} />
        <Route path="/projects" element={<ProtectedWorkspace><ProjectGraveyard /></ProtectedWorkspace>} />
        <Route path="/graveyard" element={<Navigate to="/projects" replace />} />
        <Route path="/project/:slug" element={<ProtectedWorkspace><ProjectDetails /></ProtectedWorkspace>} />
        <Route path="/projects/:slug" element={<ProtectedWorkspace><ProjectDetails /></ProtectedWorkspace>} />
        <Route path="/jobs" element={<ProtectedWorkspace><JobArchive /></ProtectedWorkspace>} />
        <Route path="/jobs/:id" element={<ProtectedWorkspace><JobDetail /></ProtectedWorkspace>} />
        <Route path="/opportunities" element={<ProtectedWorkspace><OpportunityHunt /></ProtectedWorkspace>} />
        <Route path="/opportunities/:id" element={<ProtectedWorkspace><OpportunityDetail /></ProtectedWorkspace>} />
        <Route path="/toolbox" element={<ProtectedWorkspace><SkillToolbox /></ProtectedWorkspace>} />
        <Route path="/learning" element={<ProtectedWorkspace><LearningLog /></ProtectedWorkspace>} />
        <Route path="/records" element={<ProtectedWorkspace><AllRecords /></ProtectedWorkspace>} />
        <Route path="/archive" element={<ProtectedWorkspace><ArchiveView /></ProtectedWorkspace>} />
        <Route path="/settings" element={<ProtectedWorkspace><Settings /></ProtectedWorkspace>} />

        {/* Legacy redirects */}
        <Route path="/admin/*" element={<Navigate to="/" replace />} />
        <Route path="*" element={<ProtectedWorkspace><NotFound /></ProtectedWorkspace>} />
      </Routes>
    </ArchiveProvider>
  );
}
