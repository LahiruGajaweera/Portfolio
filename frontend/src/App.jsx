import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Public from './pages/Public';
import ProjectsPage from './pages/ProjectsPage';
import Login from './pages/Login';

// Admin Imports
import AdminLayout from './pages/admin/AdminLayout';
import DashboardHome from './pages/admin/DashboardHome';
import ManageProjects from './pages/admin/ManageProjects';
import ManageSkills from './pages/admin/ManageSkills';
import ManageCertifications from './pages/admin/ManageCertifications';
import ManageAchievements from './pages/admin/ManageAchievements';
import ManageMessages from './pages/admin/ManageMessages';
import Settings from './pages/admin/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Public />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/login" element={<Login />} />
        
        {/* Admin Nested Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="projects" element={<ManageProjects />} />
          <Route path="skills" element={<ManageSkills />} />
          <Route path="certifications" element={<ManageCertifications />} />
          <Route path="achievements" element={<ManageAchievements />} />
          <Route path="messages" element={<ManageMessages />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}