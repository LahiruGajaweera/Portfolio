import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Public from './pages/Public';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import TimelinePage from './pages/TimelinePage';
import Login from './pages/Login';
import PageViewCounter from './components/PageViewCounter';

// Admin Imports
import AdminLayout from './pages/admin/AdminLayout';
import DashboardHome from './pages/admin/DashboardHome';
import ManageProjects from './pages/admin/ManageProjects';
import ManageEducation from './pages/admin/ManageEducation';
import ManageExperience from './pages/admin/ManageExperience';
import ManageSkills from './pages/admin/ManageSkills';
import ManageCertifications from './pages/admin/ManageCertifications';
import ManageAchievements from './pages/admin/ManageAchievements';
import ManageTimeline from './pages/admin/ManageTimeline';
import ManageMessages from './pages/admin/ManageMessages';
import Settings from './pages/admin/Settings';
import RecycleBin from './pages/admin/RecycleBin';

export default function App() {
  return (
    <BrowserRouter>
      <PageViewCounter />
      <Routes>
        <Route path="/" element={<Public />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:slug" element={<ProjectDetailPage />} />
        <Route path="/timeline" element={<TimelinePage />} />
        <Route path="/login" element={<Login />} />
        
        {/* Admin Nested Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="projects" element={<ManageProjects />} />
          <Route path="experience" element={<ManageExperience />} />
          <Route path="education" element={<ManageEducation />} />
          <Route path="skills" element={<ManageSkills />} />
          <Route path="certifications" element={<ManageCertifications />} />
          <Route path="achievements" element={<ManageAchievements />} />
          <Route path="timeline" element={<ManageTimeline />} />
          <Route path="messages" element={<ManageMessages />} />
          <Route path="settings" element={<Settings />} />
          <Route path="recycle-bin" element={<RecycleBin />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}