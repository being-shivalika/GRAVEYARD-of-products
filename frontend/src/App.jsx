import { Routes, Route, Navigate } from 'react-router';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';

// Public Pages
import Home from './pages/Home';
import Graveyard from './pages/Graveyard';
import ProjectDetails from './pages/ProjectDetails';
import Heaven from './pages/Heaven';
import Limbo from './pages/Limbo';
import Ideas from './pages/Ideas';
import About from './pages/About';
import NotFound from './pages/NotFound';

// Admin Pages
import AdminLogin from './pages/admin/Login';
import AdminDashboard from './pages/admin/Dashboard';
import AdminProjectList from './pages/admin/ProjectList';
import AdminProjectForm from './pages/admin/ProjectForm';
import AdminIdeaList from './pages/admin/IdeaList';
import { getAuthToken } from './utils/api';

const ProtectedRoute = ({ children }) => {
  const token = getAuthToken();
  if (!token) return <Navigate to="/admin/login" replace />;
  return children;
};

export default function App() {
  return (
    <div className="min-h-screen bg-[#050505] text-[#e2e8f0] font-sans selection:bg-[#262626] selection:text-white pb-10">
      <Navbar />
      <main>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/graveyard" element={<Graveyard />} />
          <Route path="/project/:slug" element={<ProjectDetails />} />
          <Route path="/heaven" element={<Heaven />} />
          <Route path="/limbo" element={<Limbo />} />
          <Route path="/ideas" element={<Ideas />} />
          <Route path="/about" element={<About />} />
          
          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/projects" element={<ProtectedRoute><AdminProjectList /></ProtectedRoute>} />
          <Route path="/admin/projects/new" element={<ProtectedRoute><AdminProjectForm /></ProtectedRoute>} />
          <Route path="/admin/projects/:id/edit" element={<ProtectedRoute><AdminProjectForm /></ProtectedRoute>} />
          <Route path="/admin/ideas" element={<ProtectedRoute><AdminIdeaList /></ProtectedRoute>} />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
