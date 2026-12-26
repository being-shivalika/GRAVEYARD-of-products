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

function ProtectedWorkspace({ children }) {
  const { user, authReady } = useArchive();
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#fafaf8] flex flex-col items-center justify-center gap-3">
        <img src="/icons/icon-192.png" alt="Graveyard of Projects" className="w-10 h-10 rounded-xl opacity-90" />
        <span className="text-xs font-mono text-[#7c7c74]">Restoring workspace...</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

function PublicAuthRoute({ mode }) {
  const { user, authReady } = useArchive();
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#fafaf8] flex flex-col items-center justify-center gap-3">
        <img src="/icons/icon-192.png" alt="Graveyard of Projects" className="w-10 h-10 rounded-xl opacity-90" />
        <span className="text-xs font-mono text-[#7c7c74]">Checking session...</span>
      </div>
    );
  }
  if (user) return <Navigate to="/" replace />;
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
